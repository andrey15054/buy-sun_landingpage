import { useState } from 'react'
import { motion } from 'framer-motion'
import { sendLead, whatsappLink, honeypotProps } from './api'
import './ContactModal.css'

// Countries offered in the «Узнать цену» form (block «Тарифы», other countries)
export const PRICE_COUNTRIES = ['Узбекистан', 'Кыргызстан', 'Таджикистан', 'Азербайджан', 'Россия', 'Беларусь', 'Европа', 'Другая страна']

// askCountry: the «Другие страны» card in «Тарифы» opens this form to learn the
// price. The server has no country field, so the country goes after the name
// («Иван — Узбекистан, узнать цену»): managers see it in Bitrix24 and the email.
function ContactModal({ isOpen, onClose, askCountry = false }) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    country: ''
  })
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    const name = askCountry
      ? `${formData.name.trim().slice(0, 60)} — ${formData.country}, узнать цену`
      : formData.name
    try {
      await sendLead('quick', { name, phone: formData.phone, website: e.target.website.value })
      setStatus('sent')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleClose = () => {
    if (status === 'sent') {
      setFormData({ name: '', phone: '', country: '' })
      setStatus('idle')
    }
    onClose()
  }

  const whatsappText = askCountry
    ? `Здравствуйте! Меня зовут ${formData.name}, мой телефон: ${formData.phone}. Я из страны: ${formData.country}. Хочу узнать стоимость трудоустройства.`
    : `Здравствуйте! Меня зовут ${formData.name}, мой телефон: ${formData.phone}. Хочу узнать подробнее о трудоустройстве.`

  if (!isOpen) return null

  return (
    <motion.div
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={handleClose}
    >
      <motion.div
        className="modal-content contact-modal"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal-close" onClick={handleClose}>×</button>
        {status === 'sent' ? (
          <div className="contact-sent" role="status">
            <h2 className="modal-title">Спасибо!</h2>
            <p className="modal-subtitle">Заявка отправлена. Менеджер перезвонит вам в ближайшее время.</p>
            <button type="button" className="form-submit-btn" onClick={handleClose}>Закрыть</button>
          </div>
        ) : (
          <>
            <h2 className="modal-title">{askCountry ? 'Узнать стоимость' : 'Оставьте заявку'}</h2>
            <p className="modal-subtitle">
              {askCountry ? 'Менеджер рассчитает цену для вашей страны и перезвонит' : 'Наши менеджеры перезвонят Вам'}
            </p>
            <form className="contact-form" onSubmit={handleSubmit}>
              <input {...honeypotProps} />
              {askCountry && (
                <select
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  required
                  className="form-input"
                  aria-label="Страна"
                >
                  <option value="" disabled>Ваша страна</option>
                  {PRICE_COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              )}
              <input
                type="text"
                name="name"
                placeholder="Имя"
                value={formData.name}
                onChange={handleChange}
                required
                maxLength={100}
                className="form-input"
              />
              <input
                type="tel"
                name="phone"
                placeholder="Телефон"
                value={formData.phone}
                onChange={handleChange}
                required
                className="form-input"
              />
              <button type="submit" className="form-submit-btn" disabled={status === 'sending'}>
                {status === 'sending' ? 'Отправляем...' : 'Отправить'}
              </button>
              {status === 'error' && (
                <p className="form-error" role="alert">
                  {error}{' '}
                  <a href={whatsappLink(whatsappText)} target="_blank" rel="noopener noreferrer">Написать в WhatsApp</a>
                </p>
              )}
              <p className="form-consent">Нажимая «Отправить», вы соглашаетесь на обработку персональных данных.</p>
            </form>
          </>
        )}
      </motion.div>
    </motion.div>
  )
}

export default ContactModal
