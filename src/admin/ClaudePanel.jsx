import { useState } from 'react'
import { api } from './api'
import { SECTIONS } from './anketaForm'

// Contacts are not sent to Claude (the server drops them too)
const PRIVATE = new Set(['phone', 'email', 'instagram'])
const YES_NO = [['true', 'Да'], ['false', 'Нет']]

const EXAMPLES = [
  'Переведи все поля «на англ.» на английский',
  'Найди ошибки и опечатки',
  'Исправь опыт работы: должности на английском, страны полностью',
]

const FIELDS = SECTIONS.flatMap((s) => s.fields).filter((f) => !PRIVATE.has(f.name))
const BY_NAME = new Map(FIELDS.map((f) => [f.name, f]))

// What the select shows instead of its code: «B1», «Официант»
const shown = (field, value) => {
  if (field.type === 'checkbox') return value === 'true' ? 'Да' : 'Нет'
  const option = field.options?.find(([code]) => code === value)
  return option ? option[1] : value
}

// The anketa as Claude reads it: each field with its label and choices
const describe = (answers) => FIELDS.map((f) => ({
  name: f.name,
  label: f.label,
  value: f.type === 'checkbox' ? String(Boolean(answers[f.name])) : String(answers[f.name] ?? ''),
  ...(f.type === 'checkbox' ? { options: YES_NO } : f.options ? { options: f.options.map(([c, l]) => [String(c), String(l)]) } : {}),
}))

function ClaudePanel({ leadId, answers, onApply, onError }) {
  const [instruction, setInstruction] = useState('')
  const [asking, setAsking] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [applied, setApplied] = useState(false)

  const ask = async (e) => {
    e.preventDefault()
    if (!instruction.trim()) return
    setAsking(true)
    setError('')
    setResult(null)
    setApplied(false)
    try {
      setResult(await api('POST', `/leads/${leadId}/claude`, { instruction, fields: describe(answers) }))
    } catch (err) {
      onError?.(err)
      setError(err.message || 'Claude не ответил, попробуйте ещё раз')
    } finally {
      setAsking(false)
    }
  }

  const apply = () => {
    const values = {}
    for (const { field, to } of result.changes) {
      if (!BY_NAME.has(field)) continue
      values[field] = BY_NAME.get(field).type === 'checkbox' ? to === 'true' : to
    }
    onApply(values)
    setApplied(true)
  }

  return (
    <section id="claude" className="cab-section cab-claude">
      <h2>Claude: правки анкеты</h2>
      <p className="cab-hint">
        Напишите, что поправить. Claude предложит изменения, вы их проверите и нажмёте «Применить»,
        потом «Сохранить и обновить PDF». Телефон, email и Instagram кандидата Claude не получает.
      </p>
      <form onSubmit={ask}>
        <div className="cab-field">
          <label htmlFor="claude-instruction">Что сделать</label>
          <textarea
            id="claude-instruction"
            rows={3}
            maxLength={2000}
            value={instruction}
            placeholder="Например: переведи опыт работы на английский"
            onChange={(e) => setInstruction(e.target.value)}
          />
        </div>
        <div className="cab-claude-examples">
          {EXAMPLES.map((text) => (
            <button key={text} type="button" className="cab-chip" onClick={() => setInstruction(text)}>{text}</button>
          ))}
        </div>
        <div className="cab-partner-actions">
          <button className="cab-btn" disabled={asking || !instruction.trim()}>
            {asking ? 'Claude думает…' : 'Спросить Claude'}
          </button>
          {asking && <span className="cab-partner-status">Обычно это занимает 10–30 секунд</span>}
          {error && <span className="cab-error">{error}</span>}
        </div>
      </form>

      {result && (
        <div className="cab-claude-result">
          {result.explanation && <p className="cab-claude-note">{result.explanation}</p>}
          {result.changes.length === 0 ? (
            <p className="cab-hint">Менять нечего.</p>
          ) : (
            <>
              <table className="cab-claude-table">
                <thead><tr><th>Поле</th><th>Было</th><th>Станет</th></tr></thead>
                <tbody>
                  {result.changes.map((c) => {
                    const field = BY_NAME.get(c.field)
                    return (
                      <tr key={c.field}>
                        <td>{c.label}</td>
                        <td className="was">{(field ? shown(field, c.from) : c.from) || '—'}</td>
                        <td className="will">{(field ? shown(field, c.to) : c.to) || '— (пусто)'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <div className="cab-partner-actions">
                <button type="button" className="cab-btn" onClick={apply} disabled={applied}>
                  {applied ? 'Применено' : `Применить (${result.changes.length})`}
                </button>
                {applied && <span className="cab-ok">Изменения в анкете. Проверьте и нажмите «Сохранить и обновить PDF».</span>}
                {!applied && <button type="button" className="cab-btn secondary" onClick={() => setResult(null)}>Не применять</button>}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}

export default ClaudePanel
