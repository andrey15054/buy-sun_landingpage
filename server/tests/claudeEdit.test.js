const { test } = require('node:test')
const assert = require('node:assert/strict')
const Anthropic = require('@anthropic-ai/sdk')
const { createClaudeEdit } = require('../src/services/claudeEdit')
const { errorHandler } = require('../src/middleware/errorHandler')

const fields = [
  { name: 'firstName', label: 'Имя (на англ.)', value: 'Айгерим' },
  { name: 'phone', label: 'Номер телефона', value: '+77001234567' },
  { name: 'email', label: 'Email', value: 'a@b.kz' },
  { name: 'english', label: 'Английский', value: 'B1', options: [['B2', 'B2'], ['B1', 'B1']] },
  { name: 'hobbies', label: 'Хобби', value: 'танцы' },
]

function fakeClient(reply, capture = {}) {
  return {
    beta: {
      messages: {
        create: async (params) => {
          capture.params = params
          if (reply instanceof Error) throw reply
          return reply
        },
      },
    },
  }
}

const answer = (json, stop_reason = 'end_turn') => ({ stop_reason, content: [{ type: 'text', text: JSON.stringify(json) }] })

test('sends no contacts and asks for the latest model with JSON output', async () => {
  const capture = {}
  const claude = createClaudeEdit({ model: 'claude-opus-5-5', client: fakeClient(answer({ explanation: 'ok', changes: [] }), capture) })
  await claude.suggest({ instruction: 'переведи на английский', fields })
  const { params } = capture
  assert.equal(params.model, 'claude-opus-5-5')
  assert.equal(params.fallbacks, 'default')
  assert.deepEqual(params.output_config.format.schema.properties.changes.items.properties.field.enum, ['firstName', 'english', 'hobbies'])
  const prompt = params.messages[0].content
  assert.ok(!prompt.includes('+77001234567'))
  assert.ok(!prompt.includes('a@b.kz'))
  assert.ok(prompt.includes('переведи на английский'))
})

test('keeps only real changes of fields that were sent', async () => {
  const claude = createClaudeEdit({
    model: 'm',
    client: fakeClient(answer({
      explanation: 'Перевёл имя',
      changes: [
        { field: 'firstName', value: 'Aigerim' },
        { field: 'firstName', value: 'Second' }, // twice
        { field: 'phone', value: '000' }, // contacts are not editable here
        { field: 'english', value: 'C7' }, // not one of the options
        { field: 'hobbies', value: 'танцы' }, // the same as now
        { field: 'unknown', value: 'x' },
      ],
    })),
  })
  const result = await claude.suggest({ instruction: 'x', fields })
  assert.equal(result.explanation, 'Перевёл имя')
  assert.deepEqual(result.changes, [{ field: 'firstName', label: 'Имя (на англ.)', from: 'Айгерим', to: 'Aigerim' }])
})

test('a refusal or a cut-off answer becomes a clear message', async () => {
  const refused = createClaudeEdit({ model: 'm', client: fakeClient({ stop_reason: 'refusal', content: [] }) })
  await assert.rejects(refused.suggest({ instruction: 'x', fields }), { status: 422, message: /отказался/ })
  const cut = createClaudeEdit({ model: 'm', client: fakeClient(answer({}, 'max_tokens')) })
  await assert.rejects(cut.suggest({ instruction: 'x', fields }), { status: 422 })
  const garbage = createClaudeEdit({ model: 'm', client: fakeClient({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'not json' }] }) })
  await assert.rejects(garbage.suggest({ instruction: 'x', fields }), { status: 502 })
})

test('a wrong key is reported to the manager', async () => {
  const err = new Anthropic.AuthenticationError(401, { type: 'error', error: { type: 'authentication_error', message: 'bad key' } }, 'bad key', new Headers())
  const claude = createClaudeEdit({ model: 'm', client: fakeClient(err) })
  await assert.rejects(claude.suggest({ instruction: 'x', fields }), { status: 503, message: /ANTHROPIC_API_KEY/ })
})

test('the error handler shows exposed 5xx messages but hides others', () => {
  const run = (err) => {
    const res = { code: 0, body: null, status(c) { this.code = c; return this }, json(b) { this.body = b; return this } }
    errorHandler(err, { path: '/x' }, res, () => {})
    return res
  }
  const exposed = run(Object.assign(new Error('Claude не подключён'), { status: 503, expose: true }))
  assert.equal(exposed.code, 503)
  assert.equal(exposed.body.error, 'Claude не подключён')
  const hidden = run(new Error('secret internals'))
  assert.equal(hidden.code, 500)
  assert.ok(!hidden.body.error.includes('secret'))
})

test('translate sends only free-text answers and keeps safe results', async () => {
  const capture = {}
  const claude = createClaudeEdit({
    model: 'm',
    client: fakeClient(answer({ position1: 'Waiter', city: 'Алматы', hobbies: 'dancing, swimming', courses: '-' }), capture),
  })
  const result = await claude.translate({
    firstName: 'Aigerim', phone: '+7700', manager: 'Dana', position1: 'oficiant', city: 'Almaty qalasy',
    hobbies: 'tancy, plavanie', courses: '-', workStart1: '2020',
  })
  const sent = JSON.parse(capture.params.messages[0].content)
  assert.deepEqual(Object.keys(sent).sort(), ['city', 'hobbies', 'position1'])
  assert.equal(capture.params.output_config.effort, 'low')
  // Cyrillic in the answer keeps the original; unchanged values are not returned
  assert.deepEqual(result, { position1: 'Waiter', hobbies: 'dancing, swimming' })
})

test('translate with nothing to translate does not call Claude', async () => {
  const capture = {}
  const claude = createClaudeEdit({ model: 'm', client: fakeClient(answer({}), capture) })
  assert.deepEqual(await claude.translate({ firstName: 'A', courses: '-' }), {})
  assert.equal(capture.params, undefined)
})
