#!/usr/bin/env node
// Checks the amoCRM connection and prints what goes into server.env:
//
//   node scripts/amo.js
//
// Shows the account, the pipelines with their stages (AMO_PIPELINE_ID,
// AMO_STATUS_ID) and the users (AMO_RESPONSIBLE_USER_ID). Reads only, changes
// nothing in amoCRM.
// On the server: sudo -u buysun /opt/buysun/current/deploy/amo.sh
require('dotenv/config')
const { loadConfig } = require('../src/config')
const { createAmo } = require('../src/services/amo')

async function main() {
  const config = loadConfig()
  if (!config.amo) throw new Error('В server.env не заполнены AMO_URL и AMO_TOKEN')
  const amo = createAmo(config.amo)
  const api = (path) => amo.request(`${config.amo.baseUrl}/api/v4${path}`)

  const account = await api('/account')
  console.log(`Аккаунт: ${account.name} (${config.amo.baseUrl}), связь есть.\n`)

  const pipelines = (await api('/leads/pipelines'))?._embedded?.pipelines || []
  console.log('Воронки и этапы:')
  for (const p of pipelines) {
    const mark = p.id === config.amo.pipelineId ? '  ← AMO_PIPELINE_ID' : ''
    console.log(`  ${p.id}  ${p.name}${p.is_main ? ' (главная)' : ''}${mark}`)
    for (const s of p._embedded?.statuses || []) {
      const chosen = s.id === config.amo.statusId ? '  ← AMO_STATUS_ID' : ''
      console.log(`      ${s.id}  ${s.name}${chosen}`)
    }
  }

  try {
    const users = (await api('/users?limit=250'))?._embedded?.users || []
    console.log('\nПользователи:')
    for (const u of users) {
      const mark = u.id === config.amo.responsibleUserId ? '  ← AMO_RESPONSIBLE_USER_ID' : ''
      console.log(`  ${u.id}  ${u.name} <${u.email}>${u.rights?.is_active === false ? ' (отключён)' : ''}${mark}`)
    }
  } catch (err) {
    console.log(`\nПользователей не видно: токен не от администратора (${err.message})`)
  }
}

main().catch((err) => {
  console.error(`Ошибка: ${err.message}`)
  process.exit(1)
})
