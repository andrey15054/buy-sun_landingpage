const { describe, it, before, after, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { startTestApp, anketaPayload, PDF } = require('./helpers')
const { loadConfig } = require('../src/config')
const { phoneKey } = require('../src/services/amo')

const callsTo = (t, method, test) => t.amoServer.calls.filter((c) => c.method === method && (typeof test === 'string' ? c.path === test : test.test(c.path)))

describe('amoCRM', () => {
  let t
  before(async () => { t = await startTestApp({ amoEnabled: true, bitrixEnabled: false }) })
  after(async () => { await t.close() })
  beforeEach(() => {
    t.amoServer.calls.length = 0
    t.amoServer.contacts.length = 0
    for (const key of Object.keys(t.amoServer.fail)) delete t.amoServer.fail[key]
  })

  it('makes a deal with a new contact and a note for a short form', async () => {
    const res = await t.post('/api/leads/quick', { name: 'Айгерим', phone: '8 (777) 123-45-67', consent: true, utm: { utm_source: 'tiktok' } })
    assert.equal(res.status, 201)
    await t.settle()

    const lead = await t.prisma.lead.findFirst({ where: { type: 'quick' } })
    assert.equal(lead.amo_status, 'sent')
    assert.equal(lead.amo_error, null)
    assert.ok(lead.amo_lead_id)
    assert.ok(lead.amo_note_id)
    assert.equal(lead.bitrix_status, 'skipped')

    for (const call of t.amoServer.calls) assert.equal(call.auth, 'Bearer amo-token')
    const search = callsTo(t, 'GET', '/api/v4/contacts')[0]
    assert.match(search.query, /query=7771234567/)

    const [deal] = callsTo(t, 'POST', '/api/v4/leads/complex')[0].body
    assert.equal(deal.name, 'Заявка с сайта: Айгерим')
    assert.deepEqual(deal.tags_to_add, [{ name: 'buysun.kz' }, { name: 'Заявка «Оставьте заявку»' }])
    assert.equal(deal._embedded.metadata, undefined) // not «Неразобранное» unless asked
    const contact = deal._embedded.contacts[0]
    assert.equal(contact.first_name, 'Айгерим')
    assert.deepEqual(contact.custom_fields_values, [{ field_code: 'PHONE', values: [{ value: '+77771234567', enum_code: 'MOB' }] }])

    const note = callsTo(t, 'POST', `/api/v4/leads/${lead.amo_lead_id}/notes`)[0].body[0]
    assert.equal(note.note_type, 'common')
    assert.match(note.params.text, /Имя: Айгерим/)
    assert.match(note.params.text, /Телефон: \+77771234567/)
    assert.match(note.params.text, /Источник рекламы: tiktok/)
    // a short form has no files: no upload, no attach
    assert.equal(callsTo(t, 'POST', '/drive/v1.0/sessions').length, 0)
    assert.equal(callsTo(t, 'PUT', /\/files$/).length, 0)
  })

  it('sends an anketa with its links in the note and the PDF and photos in parts', async () => {
    t.amoServer.state.partSize = 20
    const res = await t.post('/api/leads/anketa', anketaPayload({ answers: { phone: '+77770000101' } }))
    assert.equal(res.status, 201)
    await t.settle()
    t.amoServer.state.partSize = 1000

    const lead = await t.prisma.lead.findFirst({ where: { phone: '+77770000101' }, include: { files: true } })
    assert.equal(lead.amo_status, 'sent', lead.amo_error)

    const [deal] = callsTo(t, 'POST', '/api/v4/leads/complex')[0].body
    assert.equal(deal.name, 'Анкета: Ivan Petrov, Официант')
    assert.equal(deal._embedded.contacts[0].first_name, 'Ivan')
    assert.equal(deal._embedded.contacts[0].last_name, 'Petrov')
    assert.deepEqual(deal._embedded.contacts[0].custom_fields_values[1], { field_code: 'EMAIL', values: [{ value: 'ivan@example.com', enum_code: 'WORK' }] })

    const note = callsTo(t, 'POST', /\/notes$/)[0].body[0].params.text
    assert.ok(note.includes(`https://buysun.kz/admin/#/leads/${lead.id}`))
    assert.ok(note.includes(`https://buysun.kz/api/a/${lead.share_token}`))
    assert.match(note, /Город: Алматы/)

    // every file uploaded whole, in parts of 20 bytes, as raw bytes
    const sessions = callsTo(t, 'POST', '/drive/v1.0/sessions')
    assert.equal(sessions.length, 3)
    const pdfSession = sessions.find((s) => s.body.file_name === 'Анкета_Ivan_Petrov.pdf')
    assert.equal(pdfSession.body.content_type, 'application/pdf')
    assert.equal(pdfSession.body.file_size, PDF.length)
    const pdfUpload = [...t.amoServer.uploads.values()].find((u) => u.file_name === 'Анкета_Ivan_Petrov.pdf')
    assert.ok(pdfUpload.parts.length > 1)
    assert.deepEqual(Buffer.concat(pdfUpload.parts), PDF)
    for (const part of callsTo(t, 'POST', /^\/drive\/upload\//)) assert.equal(part.type, 'application/octet-stream')

    const attach = callsTo(t, 'PUT', `/api/v4/leads/${lead.amo_lead_id}/files`)[0]
    assert.equal(attach.body.length, 3)
    assert.ok(attach.body.every((f) => /^uuid-\d+$/.test(f.file_uuid)))
  })

  it('links the deal to a contact that already has this phone', async () => {
    t.amoServer.contacts.push(
      { id: 41, name: 'Другой', custom_fields_values: [{ field_code: 'PHONE', values: [{ value: '+7 701 000 0000' }] }] },
      { id: 42, name: 'Асель', custom_fields_values: [{ field_code: 'PHONE', values: [{ value: '8 (701) 555-44-33' }] }] },
    )
    await t.post('/api/leads/callback', { phone: '+7 701 555 44 33', consent: true })
    await t.settle()
    const [deal] = callsTo(t, 'POST', '/api/v4/leads/complex')[0].body
    assert.deepEqual(deal._embedded.contacts, [{ id: 42 }])
    const note = callsTo(t, 'POST', /\/notes$/)[0].body[0].params.text
    assert.match(note, /уже был в amoCRM: контакт «Асель»/)
  })

  it('makes a new contact when the search finds only other numbers', async () => {
    t.amoServer.contacts.push({ id: 43, name: 'Похожий', custom_fields_values: [{ field_code: 'PHONE', values: [{ value: '+77015554434' }] }] })
    await t.post('/api/leads/callback', { phone: '+7 701 555 44 35', consent: true })
    await t.settle()
    const [deal] = callsTo(t, 'POST', '/api/v4/leads/complex')[0].body
    assert.equal(deal._embedded.contacts[0].id, undefined)
    assert.equal(deal._embedded.contacts[0].name, '+77015554435')
  })

  it('keeps the deal and the note when the files fail, and a retry sends only the files', async () => {
    t.amoServer.fail['/drive/v1.0/sessions'] = 500
    await t.post('/api/leads/anketa', anketaPayload({ answers: { phone: '+77770000102' } }))
    await t.settle()
    let lead = await t.prisma.lead.findFirst({ where: { phone: '+77770000102' } })
    assert.equal(lead.amo_status, 'failed')
    assert.ok(lead.amo_lead_id)
    assert.ok(lead.amo_note_id)
    assert.match(lead.amo_error, new RegExp(`Сделка #${lead.amo_lead_id} создана, не дошло: файлы`))
    assert.equal(lead.email_status, 'sent') // the other channels do not wait for amoCRM

    delete t.amoServer.fail['/drive/v1.0/sessions']
    await t.delivery.deliver(lead.id, { retry: true })
    lead = await t.prisma.lead.findFirst({ where: { phone: '+77770000102' } })
    assert.equal(lead.amo_status, 'sent')
    assert.equal(lead.amo_error, null)
    assert.equal(callsTo(t, 'POST', '/api/v4/leads/complex').length, 1)
    assert.equal(callsTo(t, 'POST', /\/notes$/).length, 1)
    assert.equal(callsTo(t, 'PUT', `/api/v4/leads/${lead.amo_lead_id}/files`).length, 1)
  })

  it('says in words when the token is wrong, and makes no deal', async () => {
    t.amoServer.fail['/api/v4/leads/complex'] = 401
    await t.post('/api/leads/callback', { phone: '+7 701 555 44 36', consent: true })
    await t.settle()
    const lead = await t.prisma.lead.findFirst({ where: { phone: '+77015554436' } })
    assert.equal(lead.amo_status, 'failed')
    assert.equal(lead.amo_lead_id, null)
    assert.match(lead.amo_error, /HTTP 401 \(токен неверный или истёк\)/)
    assert.ok(!lead.amo_error.includes('amo-token'))
  })

  it('shows the deal link and the status in the cabinet', async () => {
    const lead = await t.prisma.lead.findFirst({ where: { amo_status: 'sent' }, orderBy: { id: 'asc' } })
    const { createLeadAdmin } = require('../src/services/leadAdmin')
    const admin = createLeadAdmin({ prisma: t.prisma, storage: t.storage, bitrixPortal: null, amoPortal: t.config.amo.baseUrl })
    const shown = await admin.get(lead.id)
    assert.equal(shown.amo_status, 'sent')
    assert.equal(shown.amo_url, `${t.amoServer.url}/leads/detail/${lead.amo_lead_id}`)
  })
})

describe('amoCRM «Неразобранное»', () => {
  let t
  before(async () => { t = await startTestApp({ amoEnabled: true, bitrixEnabled: false, env: { AMO_UNSORTED: 'true', AMO_PIPELINE_ID: '9086726', AMO_STATUS_ID: '73124026' } }) })
  after(async () => { await t.close() })

  it('sends the deal as a form request, still with its note and files', async () => {
    await t.post('/api/leads/anketa', anketaPayload({ answers: { phone: '+77770000201' } }))
    await t.settle()
    const lead = await t.prisma.lead.findFirst({ where: { phone: '+77770000201' } })
    assert.equal(lead.amo_status, 'sent', lead.amo_error)
    const [deal] = callsTo(t, 'POST', '/api/v4/leads/complex')[0].body
    assert.equal(deal.pipeline_id, 9086726)
    assert.equal(deal.status_id, 73124026)
    const meta = deal._embedded.metadata
    assert.equal(meta.category, 'forms')
    assert.equal(meta.form_id, 'buysun-anketa')
    assert.equal(meta.form_name, 'Анкета кандидата')
    assert.equal(meta.form_page, 'https://buysun.kz')
    assert.equal(meta.form_sent_at, Math.floor(lead.created_at.getTime() / 1000))
    assert.equal(callsTo(t, 'POST', /\/notes$/).length, 1)
    assert.equal(callsTo(t, 'PUT', /\/files$/).length, 1)
  })
})

describe('amoCRM settings', () => {
  const base = { NODE_ENV: 'test', DATABASE_URL: 'postgresql://x', FRONTEND_URL: 'https://buysun.kz' }

  it('is off without AMO_URL', () => {
    assert.equal(loadConfig(base).amo, null)
  })

  it('sends to the pipeline stage unless AMO_UNSORTED is true', () => {
    const on = { ...base, AMO_URL: 'https://buysun.amocrm.ru', AMO_TOKEN: 'x' }
    assert.equal(loadConfig(on).amo.unsorted, false)
    assert.equal(loadConfig({ ...on, AMO_UNSORTED: 'true' }).amo.unsorted, true)
    assert.throws(() => loadConfig({ ...on, AMO_UNSORTED: 'yes' }), /AMO_UNSORTED/)
  })

  it('needs the token and keeps only the address of the account', () => {
    assert.throws(() => loadConfig({ ...base, AMO_URL: 'https://buysun.amocrm.ru' }), /AMO_TOKEN is required/)
    const config = loadConfig({ ...base, AMO_URL: 'https://buysun.amocrm.ru/leads/pipeline/', AMO_TOKEN: 'x', AMO_PIPELINE_ID: '123', AMO_STATUS_ID: '' })
    assert.equal(config.amo.baseUrl, 'https://buysun.amocrm.ru')
    assert.equal(config.amo.pipelineId, 123)
    assert.equal(config.amo.statusId, undefined)
    assert.equal(config.amo.shareUrl('abc'), 'https://buysun.kz/api/a/abc')
  })

  it('compares phones by the last ten digits', () => {
    assert.equal(phoneKey('+7 (701) 123-45-67'), phoneKey('87011234567'))
  })
})
