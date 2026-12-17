// The anketa is read by employers in Turkey, so it is written in English
// letters only. Russian and Kazakh (Cyrillic) letters are dropped as typed in
// the form; answers typed in Latin letters ("oficiant", "kolledzh") are
// translated into English by the server right before the PDF is made.

export const CYRILLIC = /[\u0400-\u04FF]/
export const CYRILLIC_ALL = /[\u0400-\u04FF]/g

// The server translates only free-text answers (server/src/services/claudeEdit.js);
// names, contacts and the manager are not sent
const FIELDS = [
  'city', 'citizenship', 'additionalLanguage', 'institution', 'specialty',
  'company1', 'position1', 'company2', 'position2', 'company3', 'position3',
  'hobbies', 'courses',
]

// Translated answers by field; {} when there is nothing to translate, the
// server or Claude is unavailable, or it takes longer than 25 seconds
export async function translateAnswers(formData) {
  const answers = Object.fromEntries(
    FIELDS.filter((key) => typeof formData[key] === 'string' && /\p{L}/u.test(formData[key]))
      .map((key) => [key, formData[key]]),
  )
  if (Object.keys(answers).length === 0) return {}
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 25000)
  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
      signal: controller.signal,
    })
    if (!response.ok) return {}
    const data = await response.json()
    const result = {}
    for (const key of FIELDS) {
      const value = data?.answers?.[key]
      if (key in answers && typeof value === 'string' && value.trim() && !CYRILLIC.test(value)) result[key] = value.trim()
    }
    return result
  } catch {
    return {}
  } finally {
    clearTimeout(timer)
  }
}
