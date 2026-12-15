export const TYPE_LABELS = {
  anketa: 'Анкета',
  callback: 'Обратный звонок',
  quick: 'Оставьте заявку',
}

// Advertising tags in words, as in amoCRM and the email
export const UTM_LABELS = {
  utm_source: 'Источник рекламы',
  utm_medium: 'Тип рекламы',
  utm_campaign: 'Кампания',
  utm_content: 'Объявление',
  utm_term: 'Ключевое слово',
}

export const formatDate = (iso) => new Date(iso).toLocaleString('ru-RU', {
  timeZone: 'Asia/Almaty', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

const AMO = {
  sent: ['ok', 'amoCRM'],
  failed: ['bad', 'Не дошла в amoCRM'],
  pending: ['wait', 'Отправляется в amoCRM'],
  skipped: ['off', 'Не отправлялась в amoCRM'],
}
const BITRIX = {
  sent: ['ok', 'Битрикс24'],
  failed: ['bad', 'Не дошла в Битрикс24'],
  pending: ['wait', 'Отправляется в Битрикс24'],
  skipped: ['off', 'Битрикс24 не подключён'],
}
const EMAIL = {
  sent: ['ok', 'Почта'],
  failed: ['bad', 'Не ушла на почту'],
  pending: ['wait', 'Отправляется на почту'],
  skipped: ['off', 'Почта не подключена'],
}

const DRIVE = {
  sent: ['ok', 'Google Диск'],
  failed: ['bad', 'Не сохранилась на Google Диск'],
  pending: ['wait', 'Сохраняется на Google Диск'],
  skipped: ['off', 'Google Диск не подключён'],
}

// Where the lead went: green when delivered, red when it did not reach
export function DeliveryBadges({ lead, compact = false }) {
  const items = [[AMO, lead.amo_status, lead.amo_error]]
  // Bitrix24 is no longer used: shown only for old leads that went there
  if (lead.bitrix_status && lead.bitrix_status !== 'skipped') items.push([BITRIX, lead.bitrix_status, lead.bitrix_error])
  items.push([EMAIL, lead.email_status])
  // Only anketas are copied to Google Drive
  if (lead.type === 'anketa' && lead.drive_status) items.push([DRIVE, lead.drive_status, lead.drive_error])
  return (
    <span className={`cab-badges${compact ? ' compact' : ''}`}>
      {items.map(([map, status, detail]) => {
        const [tone, label] = map[status] || ['off', status]
        if (compact && tone === 'off') return null
        return <span key={label} className={`cab-badge ${tone}`} title={detail || label}>{label}</span>
      })}
    </span>
  )
}
