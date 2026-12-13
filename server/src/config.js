const path = require('path')
const { z } = require('zod')

const emptyToUndefined = (value) => (value === '' ? undefined : value)
const optionalString = z.preprocess(emptyToUndefined, z.string().optional())
const optionalInt = z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional())

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  // 127.0.0.1: only the web server on the same machine can reach the API.
  // In a container set 0.0.0.0 and publish the port to 127.0.0.1 only.
  HOST: z.string().default('127.0.0.1'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  UPLOAD_DIR: z.string().default('./uploads'),
  FRONTEND_URL: optionalString,
  BITRIX_WEBHOOK_URL: z.preprocess(emptyToUndefined, z.url().optional()),
  BITRIX_ASSIGNED_BY_ID: optionalInt,
  AMO_URL: z.preprocess(emptyToUndefined, z.url().optional()),
  AMO_TOKEN: optionalString,
  AMO_PIPELINE_ID: optionalInt,
  AMO_STATUS_ID: optionalInt,
  AMO_RESPONSIBLE_USER_ID: optionalInt,
  AMO_UNSORTED: z.preprocess(emptyToUndefined, z.enum(['true', 'false']).default('false')),
  SMTP_HOST: optionalString,
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z.preprocess(emptyToUndefined, z.enum(['true', 'false']).default('false')),
  SMTP_USER: optionalString,
  SMTP_PASS: optionalString,
  MAIL_FROM: optionalString,
  LEADS_EMAIL_TO: optionalString,
  RETENTION_DAYS: optionalInt,
  GOOGLE_CLIENT_ID: optionalString,
  GOOGLE_CLIENT_SECRET: optionalString,
  ANTHROPIC_API_KEY: optionalString,
  CLAUDE_MODEL: z.preprocess(emptyToUndefined, z.string().default('claude-opus-5-5')),
})

// Reads and checks the environment once at start, so a typo in .env stops the
// server with a clear message instead of failing on the first lead.
function loadConfig(env = process.env) {
  const parsed = envSchema.safeParse(env)
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    throw new Error(`Invalid configuration: ${problems}`)
  }
  const e = parsed.data
  const isProduction = e.NODE_ENV === 'production'
  const allowedOrigins = (e.FRONTEND_URL || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean)
  if (isProduction && allowedOrigins.length === 0) {
    throw new Error('Invalid configuration: FRONTEND_URL is required in production')
  }

  if (e.AMO_URL && !e.AMO_TOKEN) {
    throw new Error('Invalid configuration: AMO_TOKEN is required with AMO_URL')
  }
  const site = allowedOrigins[0] || 'http://localhost:5173'

  return {
    env: e.NODE_ENV,
    isProduction,
    port: e.PORT,
    host: e.HOST,
    databaseUrl: e.DATABASE_URL,
    uploadDir: path.resolve(e.UPLOAD_DIR),
    allowedOrigins: isProduction
      ? allowedOrigins
      : [...allowedOrigins, 'http://localhost:5173', 'http://localhost:4173'],
    // Public address of the site, for links to the cabinet in Bitrix24
    siteUrl: allowedOrigins[0] || 'http://localhost:5173',
    bitrix: e.BITRIX_WEBHOOK_URL
      ? {
          webhookUrl: e.BITRIX_WEBHOOK_URL.replace(/\/$/, ''),
          assignedById: e.BITRIX_ASSIGNED_BY_ID,
          cabinetUrl: (leadId) => `${allowedOrigins[0] || 'http://localhost:5173'}/admin/#/leads/${leadId}`,
        }
      : null,
    // amoCRM: deals with contact, answers in a note, PDF and photos in «Файлы»
    amo: e.AMO_URL
      ? {
          baseUrl: new URL(e.AMO_URL).origin,
          token: e.AMO_TOKEN,
          pipelineId: e.AMO_PIPELINE_ID,
          statusId: e.AMO_STATUS_ID,
          responsibleUserId: e.AMO_RESPONSIBLE_USER_ID,
          unsorted: e.AMO_UNSORTED === 'true',
          siteUrl: site,
          cabinetUrl: (leadId) => `${site}/admin/#/leads/${leadId}`,
          shareUrl: (token) => `${site}/api/a/${token}`,
        }
      : null,
    // With SMTP alone the server can still send problem alerts (ALERT_EMAIL_TO);
    // lead copies need LEADS_EMAIL_TO
    mail: e.SMTP_HOST
      ? {
          transport: {
            host: e.SMTP_HOST,
            port: e.SMTP_PORT,
            secure: e.SMTP_SECURE === 'true',
            auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASS } : undefined,
          },
          from: e.MAIL_FROM || e.SMTP_USER,
          to: e.LEADS_EMAIL_TO || null,
        }
      : null,
    retentionDays: e.RETENTION_DAYS ?? null,
    // Google Drive for anketa copies: the OAuth client of the site (Google
    // Cloud, "Web application", redirect URI below). Empty: no Drive button.
    google: e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET
      ? {
          clientId: e.GOOGLE_CLIENT_ID,
          clientSecret: e.GOOGLE_CLIENT_SECRET,
          redirectUri: `${allowedOrigins[0] || 'http://localhost:5173'}/api/admin/google/callback`,
        }
      : null,
    // Claude in the cabinet (anketa corrections). Empty key: the cabinet says
    // Claude is not connected
    claude: e.ANTHROPIC_API_KEY ? { apiKey: e.ANTHROPIC_API_KEY, model: e.CLAUDE_MODEL } : null,
  }
}

module.exports = { loadConfig }
