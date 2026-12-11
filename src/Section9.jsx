import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { sendLead, honeypotProps } from './api'
import { CONTACTS, whatsappUrl } from './contacts'
import './Section9.css'

// «Наши контакты» at the end of the site, styled like the contacts slide of
// the presentation: blue background, rows with yellow round icons, a sun at
// the bottom. All contacts come from contacts.js; the form asks for a call back.

// +77777599489 -> +7 777 759 94 89
const prettyPhone = (p) => {
  const d = p.replace(/\D/g, '')
  return d.length === 11 ? `+${d[0]} ${d.slice(1, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}` : p
}

// https://www.instagram.com/buysun.kz/ -> @buysun.kz
const handle = (url) => '@' + url.replace(/\/+$/, '').split('/').pop().replace(/^@/, '')

const ICONS = {
  phone: <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z" />,
  whatsapp: <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 13.9c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.7 1.2 1.6 1.9 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.4.2.5.3.1.1.1.6-.1 1.2z" />,
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="2.2">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </g>
  ),
  mail: <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />,
  telegram: <path d="M21.9 4.6l-3 14.2c-.2 1-.8 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.2.2-.5.5-1 .5l.3-4.7 8.6-7.8c.4-.3-.1-.5-.6-.2L7.1 12.8l-4.6-1.4c-1-.3-1-1 .2-1.5l17.9-6.9c.8-.3 1.6.2 1.3 1.6z" />,
  tiktok: <path d="M16 3c.3 2.2 1.8 3.9 4 4.2v3.1c-1.5 0-2.9-.4-4-1.2v6.4A5.5 5.5 0 1 1 10.5 10v3.2a2.4 2.4 0 1 0 2.4 2.3V3H16z" />,
  pin: <path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5c-1.4 0-2.5-1.1-2.5-2.5S10.6 6.5 12 6.5s2.5 1.1 2.5 2.5-1.1 2.5-2.5 2.5z" />,
}

const ROWS = [
  ...CONTACTS.phones.map((p) => ({ icon: 'phone', text: prettyPhone(p), href: `tel:${p}` })),
  { icon: 'whatsapp', text: `WhatsApp ${prettyPhone(CONTACTS.whatsapp)}`, href: whatsappUrl, external: true },
  { icon: 'instagram', text: handle(CONTACTS.instagram), href: CONTACTS.instagram, external: true },
  { icon: 'instagram', text: `${handle(CONTACTS.instagramReserve)} — резервный`, href: CONTACTS.instagramReserve, external: true },
  { icon: 'mail', text: CONTACTS.email, href: `mailto:${CONTACTS.email}` },
  { icon: 'telegram', text: CONTACTS.telegram.replace(/^https?:\/\//, ''), href: CONTACTS.telegram, external: true },
  { icon: 'tiktok', text: `TikTok ${handle(CONTACTS.tiktok)}`, href: CONTACTS.tiktok, external: true },
  ...CONTACTS.offices.map((o) => ({ icon: 'pin', text: `${o.city}, ${o.address}` })),
]

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
}

function Section9() {
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [error, setError] = useState('')
  const formRef = useRef(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const form = formRef.current
    if (!form.reportValidity() || status === 'sending') return
    setStatus('sending')
    try {
      await sendLead('callback', { phone, website: form.website.value })
      setStatus('sent')
      setPhone('')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }

  const subText = {
    sent: 'Спасибо! Менеджер скоро перезвонит.',
    error,
    sending: 'Отправляем...',
  }[status] || 'Оставьте номер — менеджер перезвонит и ответит на вопросы.'

  return (
    <section id="contacts" className="section9" aria-labelledby="contacts-title">
      <div className="s9-rays" aria-hidden="true"></div>
      <div className="s9-sun" aria-hidden="true"></div>
      <div className="s9-container">
        <motion.div
          className="s9-left"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          transition={{ staggerChildren: 0.1 }}
        >
          <motion.div className="s9-brand" variants={fadeUp}>BUY<br />SUN</motion.div>
          <motion.h2 id="contacts-title" className="s9-title" variants={fadeUp}>
            Наши <span>контакты</span>
          </motion.h2>
          <motion.p className="s9-dream" variants={fadeUp}>Сделаем вашу мечту реальностью!</motion.p>

          <motion.form className="s9-form" onSubmit={handleSubmit} ref={formRef} variants={fadeUp}>
            <b className="s9-form-title">Перезвоним вам</b>
            <p className={`s9-form-sub${status === 'error' ? ' error' : ''}`} role="status">{subText}</p>
            <input {...honeypotProps} />
            <div className="s9-form-row">
              <input
                type="tel"
                name="phone"
                className="s9-input"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); if (status !== 'sending') setStatus('idle') }}
                placeholder="+7 (777) 777 77 77"
                aria-label="Номер телефона"
                required
                minLength={10}
                title="Например, +7 777 123 45 67"
              />
              <button type="submit" className="s9-button" disabled={status === 'sending'}>Отправить</button>
            </div>
            <p className="s9-consent">Нажимая «Отправить», вы соглашаетесь на обработку персональных данных.</p>
          </motion.form>
        </motion.div>

        <motion.ul
          className="s9-list"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          transition={{ staggerChildren: 0.07 }}
        >
          {ROWS.map((r) => {
            const inner = (
              <>
                <span className="s9-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">{ICONS[r.icon]}</svg>
                </span>
                <span className="s9-text">{r.text}</span>
              </>
            )
            return (
              <motion.li key={r.text} variants={fadeUp}>
                {r.href ? (
                  <a
                    className="s9-row"
                    href={r.href}
                    {...(r.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    {inner}
                  </a>
                ) : (
                  <div className="s9-row">{inner}</div>
                )}
              </motion.li>
            )
          })}
        </motion.ul>
      </div>
    </section>
  )
}

export default Section9
