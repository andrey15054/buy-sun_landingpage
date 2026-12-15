const { logger } = require('../utils/logger')
const { leadTitle, leadRows, TYPE_LABELS } = require('../utils/leadText')

const digits = (value) => String(value ?? '').replace(/\D/g, '')
// Last 10 digits: +7 701 123 45 67, 87011234567 and 7011234567 are one number
const phoneKey = (value) => digits(value).slice(-10)

// amoCRM REST API v4 with a long-lived token of a private integration
// (amoCRM → Настройки → Интеграции → integration → «Ключи и доступы»).
// The token is a secret: it is never logged.
//
// A lead from the site becomes a deal («сделка») with its contact. The answers go
// to a note, the PDF and photos to the deal's «Файлы». If the phone is already
// in amoCRM, the deal is linked to that contact instead of a new one.
function createAmo({ baseUrl, token, pipelineId, statusId, responsibleUserId, unsorted = false, siteUrl = '', cabinetUrl, shareUrl },
  { fetchImpl = fetch, timeoutMs = 30000 } = {}) {
  const auth = { Authorization: `Bearer ${token}` }

  async function request(url, { method = 'GET', json, body, headers = {} } = {}) {
    const response = await fetchImpl(url, {
      method,
      headers: { ...auth, ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : body,
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (response.status === 204) return null
    const text = await response.text()
    let data = null
    try { data = text ? JSON.parse(text) : null } catch { /* not JSON */ }
    if (!response.ok) {
      const what = { 401: 'токен неверный или истёк', 402: 'подписка amoCRM закончилась', 403: 'нет прав', 429: 'слишком много запросов' }[response.status]
      const detail = data?.title || data?.detail || ''
      const fields = data?.['validation-errors'] ? ` ${JSON.stringify(data['validation-errors']).slice(0, 300)}` : ''
      throw new Error(`amoCRM ${method} ${new URL(url).pathname}: HTTP ${response.status}${what ? ` (${what})` : ''} ${detail}${fields}`.trim())
    }
    return data
  }
  const api = (path, options) => request(`${baseUrl}/api/v4${path}`, options)

  // A contact with the same phone, or null. A failed search must not stop the lead.
  async function findContact(phone) {
    const key = phoneKey(phone)
    if (key.length < 10) return null
    try {
      const data = await api(`/contacts?query=${encodeURIComponent(key)}&limit=10`)
      const contacts = data?._embedded?.contacts || []
      // query searches every field, so check that it is really this phone
      return contacts.find((c) => (c.custom_fields_values || []).some((f) => f.field_code === 'PHONE'
        && (f.values || []).some((v) => phoneKey(v.value) === key))) || null
    } catch (err) {
      logger.warn('amoCRM contact search failed', { error: err.message })
      return null
    }
  }

  function noteText(lead, contact) {
    const lines = []
    if (contact) lines.push(`Этот телефон уже был в amoCRM: контакт «${contact.name || contact.id}». Сделка привязана к нему.`)
    if (lead.type === 'anketa') {
      if (cabinetUrl) lines.push(`Анкета в кабинете (исправить, PDF для партнёра): ${cabinetUrl(lead.id)}`)
      if (shareUrl && lead.share_token) lines.push(`PDF анкеты по ссылке: ${shareUrl(lead.share_token)}`)
    }
    if (lines.length) lines.push('')
    for (const [label, value] of leadRows(lead)) lines.push(`${label}: ${value}`)
    return lines.join('\n')
  }

  function dealBody(lead, contact) {
    const answers = lead.answers || {}
    const isAnketa = lead.type === 'anketa'
    const deal = {
      name: leadTitle(lead).slice(0, 250),
      tags_to_add: [{ name: 'buysun.kz' }, { name: TYPE_LABELS[lead.type] || lead.type }],
    }
    if (pipelineId) deal.pipeline_id = pipelineId
    if (statusId) deal.status_id = statusId
    if (responsibleUserId) deal.responsible_user_id = responsibleUserId

    if (contact) {
      deal._embedded = { contacts: [{ id: contact.id }] }
    } else {
      const fields = [{ field_code: 'PHONE', values: [{ value: lead.phone, enum_code: 'MOB' }] }]
      if (lead.email) fields.push({ field_code: 'EMAIL', values: [{ value: lead.email, enum_code: 'WORK' }] })
      const firstName = isAnketa ? answers.firstName : lead.name
      const newContact = {
        name: (isAnketa ? `${answers.firstName || ''} ${answers.lastName || ''}`.trim() : lead.name) || lead.phone,
        custom_fields_values: fields,
      }
      if (firstName) newContact.first_name = firstName
      if (isAnketa && answers.lastName) newContact.last_name = answers.lastName
      if (responsibleUserId) newContact.responsible_user_id = responsibleUserId
      deal._embedded = { contacts: [newContact] }
    }
    // «Неразобранное»: amoCRM puts a deal there only as a request from a form;
    // a manager then accepts or declines it
    if (unsorted) {
      deal._embedded.metadata = {
        category: 'forms',
        form_id: `buysun-${lead.type}`,
        form_name: TYPE_LABELS[lead.type] || lead.type,
        form_page: siteUrl,
        referer: siteUrl,
        form_sent_at: Math.floor(new Date(lead.created_at || Date.now()).getTime() / 1000),
      }
    }
    return deal
  }

  let driveUrl = null
  async function getDriveUrl() {
    if (!driveUrl) {
      const account = await api('/account?with=drive_url')
      if (!account?.drive_url) throw new Error('amoCRM не дал адрес хранилища файлов')
      driveUrl = account.drive_url.replace(/\/$/, '')
    }
    return driveUrl
  }

  // One file to the amoCRM file storage: a session, then the file in parts.
  // The answer to the last part is the stored file with its uuid.
  async function uploadFile(file) {
    const drive = await getDriveUrl()
    const session = await request(`${drive}/v1.0/sessions`, {
      method: 'POST',
      json: { file_name: file.name, file_size: file.buffer.length, content_type: file.mime },
    })
    const partSize = session?.max_part_size || 524288
    let url = session?.upload_url
    let answer = null
    for (let start = 0; start < file.buffer.length; start += partSize) {
      if (!url) throw new Error(`amoCRM: загрузка «${file.name}» прервалась`)
      answer = await request(url, {
        method: 'POST',
        body: file.buffer.subarray(start, start + partSize),
        headers: { 'Content-Type': 'application/octet-stream' },
      })
      url = answer?.next_url
    }
    if (!answer?.uuid) throw new Error(`amoCRM не подтвердил загрузку «${file.name}»`)
    return answer.uuid
  }

  return {
    request,

    // Deal with its contact; returns the deal id
    async createLead(lead) {
      const contact = await findContact(lead.phone)
      const [created] = await api('/leads/complex', { method: 'POST', json: [dealBody(lead, contact)] }) || []
      if (!created?.id) throw new Error('amoCRM не вернул номер сделки')
      return { leadId: Number(created.id), contact }
    },

    async addNote(amoLeadId, lead, contact = null) {
      const data = await api(`/leads/${amoLeadId}/notes`, {
        method: 'POST',
        json: [{ note_type: 'common', params: { text: noteText(lead, contact) } }],
      })
      return Number(data?._embedded?.notes?.[0]?.id) || null
    },

    // PDF and photos into the deal's «Файлы», one after another
    async attachFiles(amoLeadId, files) {
      if (files.length === 0) return
      const uuids = []
      for (const file of files) uuids.push(await uploadFile(file))
      await api(`/leads/${amoLeadId}/files`, { method: 'PUT', json: uuids.map((file_uuid) => ({ file_uuid })) })
    },

    leadUrl: (amoLeadId) => `${baseUrl}/leads/detail/${amoLeadId}`,
  }
}

module.exports = { createAmo, phoneKey }
