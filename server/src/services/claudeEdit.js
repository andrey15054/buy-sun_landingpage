const Anthropic = require('@anthropic-ai/sdk')

// Claude in the cabinet: the manager writes what to fix in an anketa
// ("переведи опыт работы на английский", "найди ошибки"), Claude answers with
// changes to single fields. Nothing is saved here: the cabinet shows the
// changes, the manager applies them and saves the anketa as usual.

// Contacts never leave the server: Claude does not need them to fix an anketa
const PRIVATE_FIELDS = new Set(['phone', 'email', 'instagram'])

const SYSTEM = `Ты помогаешь менеджеру агентства BUY SUN (трудоустройство в отели Турции) исправлять анкету кандидата.
Тебе дают поля анкеты (имя поля, подпись, текущее значение, иногда список допустимых вариантов) и просьбу менеджера.
Предложи изменения только тех полей, которые нужно поменять по просьбе. Не выдумывай факты о кандидате: если данных не хватает, не заполняй поле, а скажи об этом в пояснении.
Если у поля есть список вариантов, значением может быть только код одного из вариантов (или пустая строка).
Поля с пометкой «на англ.» пиши латиницей на английском.
Пояснение пиши по-русски, коротко и простыми словами: что изменил и почему, или почему ничего менять не нужно.`

const OUTPUT_SCHEMA = (names) => ({
  type: 'object',
  properties: {
    explanation: { type: 'string' },
    changes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          field: { type: 'string', enum: names },
          value: { type: 'string' },
        },
        required: ['field', 'value'],
        additionalProperties: false,
      },
    },
  },
  required: ['explanation', 'changes'],
  additionalProperties: false,
})

const fail = (status, message) => Object.assign(new Error(message), { status, expose: true })

function describe(field) {
  const options = field.options?.length
    ? `; варианты: ${field.options.map(([code, label]) => `${code} = ${label}`).join(', ')}`
    : ''
  return `- ${field.name} («${field.label}»): ${JSON.stringify(field.value)}${options}`
}

// client: an Anthropic client (tests pass a fake one)
function createClaudeEdit({ apiKey, model, client = null, logger = null }) {
  const anthropic = client || new Anthropic({ apiKey, maxRetries: 2, timeout: 120 * 1000 })

  async function suggest({ instruction, fields }) {
    const allowed = fields.filter((f) => !PRIVATE_FIELDS.has(f.name))
    if (allowed.length === 0) throw fail(400, 'Нет полей для правки')
    const byName = new Map(allowed.map((f) => [f.name, f]))

    let response
    try {
      response = await anthropic.beta.messages.create({
        model,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: {
          effort: 'medium',
          format: { type: 'json_schema', schema: OUTPUT_SCHEMA([...byName.keys()]) },
        },
        system: SYSTEM,
        messages: [{
          role: 'user',
          content: `Анкета:\n${allowed.map(describe).join('\n')}\n\nПросьба менеджера: ${instruction}`,
        }],
      })
    } catch (err) {
      logger?.error('Claude request failed', { status: err.status, message: err.message })
      if (err instanceof Anthropic.AuthenticationError) throw fail(503, 'Ключ Claude не подходит: проверьте ANTHROPIC_API_KEY на сервере')
      if (err instanceof Anthropic.RateLimitError) throw fail(503, 'Claude сейчас перегружен, попробуйте через минуту')
      if (err instanceof Anthropic.APIError && err.status === 400) throw fail(502, 'Claude не принял запрос: проверьте баланс и ключ на console.anthropic.com')
      throw fail(502, 'Claude не ответил, попробуйте ещё раз')
    }

    if (response.stop_reason === 'refusal') throw fail(422, 'Claude отказался выполнить эту просьбу. Сформулируйте её иначе.')
    if (response.stop_reason === 'max_tokens') throw fail(422, 'Ответ получился слишком длинным. Попросите поправить меньше полей за раз.')

    const text = response.content.find((b) => b.type === 'text')?.text
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      throw fail(502, 'Claude ответил непонятно, попробуйте ещё раз')
    }

    // Only fields that were sent, a value that actually differs, one change per field
    const seen = new Set()
    const changes = []
    for (const change of Array.isArray(parsed.changes) ? parsed.changes : []) {
      const field = byName.get(change?.field)
      if (!field || seen.has(field.name) || typeof change.value !== 'string') continue
      const value = change.value.trim().slice(0, 2000)
      if (field.options?.length && value && !field.options.some(([code]) => code === value)) continue
      if (value === String(field.value ?? '').trim()) continue
      seen.add(field.name)
      changes.push({ field: field.name, label: field.label, from: String(field.value ?? ''), to: value })
    }
    return { explanation: String(parsed.explanation || '').slice(0, 4000), changes }
  }

  return { suggest }
}

module.exports = { createClaudeEdit, PRIVATE_FIELDS }
