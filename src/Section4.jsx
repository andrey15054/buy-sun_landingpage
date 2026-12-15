import { useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import ContactModal from './ContactModal'
import Section2 from './Section2'
import './Section4.css'

// «Тарифы». Prices are for citizens of Kazakhstan; for other countries the
// manager calculates the price: the card opens a form to leave a request.
const TARIFFS = [
  {
    label: 'Новым кандидатам',
    price: '240 000 ₸',
    details: ['Консульский сбор 60 $', 'Услуги визового центра 85 000 ₸'],
  },
  {
    label: 'Опытным кандидатам',
    price: '170 000 ₸',
    details: ['Консульский сбор 60 $', 'Услуги визового центра 85 000 ₸'],
    accent: true,
  },
]

// Prices when documents are submitted in Aktau (shown under the main cards)
const AKTAU_TARIFFS = [
  {
    label: 'Новым кандидатам',
    price: '325 000 ₸',
    details: ['+ консульский сбор 60 $'],
  },
  {
    label: 'Опытным кандидатам',
    price: '255 000 ₸',
    details: ['+ консульский сбор 60 $'],
    accent: true,
  },
]

const INCLUDED = [
  ['/s4-2.png', 'Куратор в Турции', 'Постоянный русскоязычный менеджер-куратор рядом весь сезон'],
  ['/s4-3.png', 'Живые собеседования', 'Встречи с работодателями в Алматы и Астане'],
  ['/s4-7.png', 'Резюме и портфолио', 'Составим профессиональное резюме, которое заметят отели'],
  ['/s4-6.png', 'Рабочая виза', 'Юридическая поддержка при оформлении документов и визы'],
  ['/s4-4.png', 'Подбор отеля', 'Организация проживания и подбор отеля от работодателя'],
  ['/s4-8.png', 'Тренинги', 'Подготовка к собеседованию и к вылету от наших специалистов'],
  ['/s4-5.png', 'Консультации', 'Ответим на любые вопросы о работе и жилье в любое время'],
  ['/s4-1.png', 'Сертификаты', 'Рекомендательные и благодарственные письма от работодателя'],
]

// The 7-day tour: a big highlighted card, two cards wide (Section4.css)
const TOUR_ROUTE = ['Каппадокия', 'Памуккале', 'Каш', 'Капуташ', 'Демре', 'Мира', 'Кекова', 'Анталья']
// The tour card goes after this many ordinary cards, so the grid has no gaps
const TOUR_AFTER = 7

function Section4() {
  const [isPriceFormOpen, setIsPriceFormOpen] = useState(false)

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1
      }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1]
      }
    }
  }

  const titleVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1]
      }
    }
  }

  return (
    <section id="tariffs" className="section4">
      <div className="section4-container">
        {/* Тарифы Section */}
        <motion.div
          className="section4-tariffs"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
        >
          <motion.h2
            className="section4-title"
            variants={titleVariants}
          >
            Тарифы
          </motion.h2>
          <motion.p className="section4-lead" variants={titleVariants}>
            Стоимость услуг для граждан Казахстана
          </motion.p>
          <motion.div
            className="tariffs-grid"
            variants={containerVariants}
          >
            {TARIFFS.map((t) => (
              <motion.div
                key={t.label}
                className={`tariff-card${t.accent ? ' tariff-card--accent' : ''}`}
                variants={itemVariants}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.3 }}
              >
                <div className="tariff-country">Казахстан</div>
                <div className="tariff-client-type">{t.label}</div>
                <div className="tariff-price">{t.price}</div>
                <div className="tariff-details">
                  {t.details.map((d) => <div key={d}>{d}</div>)}
                </div>
              </motion.div>
            ))}

            <motion.div
              className="tariff-card tariff-card--other"
              variants={itemVariants}
              whileHover={{ y: -6 }}
              transition={{ duration: 0.3 }}
            >
              <div className="tariff-country">Другие страны</div>
              <div className="tariff-client-type">Узбекистан, Кыргызстан, Таджикистан, Азербайджан, Россия, Беларусь, Европа</div>
              <div className="tariff-price tariff-price--text">Цена по запросу</div>
              <div className="tariff-details">
                <div>Менеджер рассчитает стоимость для вашей страны</div>
              </div>
              <button type="button" className="tariff-btn" onClick={() => setIsPriceFormOpen(true)}>
                Узнать цену
              </button>
            </motion.div>
          </motion.div>

          <motion.h3 className="section4-subtitle" variants={titleVariants}>
            При подаче документов в Актау
          </motion.h3>
          <motion.div
            className="tariffs-grid tariffs-grid--two"
            variants={containerVariants}
          >
            {AKTAU_TARIFFS.map((t) => (
              <motion.div
                key={t.label}
                className={`tariff-card${t.accent ? ' tariff-card--accent' : ''}`}
                variants={itemVariants}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.3 }}
              >
                <div className="tariff-country">Актау</div>
                <div className="tariff-client-type">{t.label}</div>
                <div className="tariff-price">{t.price}</div>
                <div className="tariff-details">
                  {t.details.map((d) => <div key={d}>{d}</div>)}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        {/* Что включено Section */}
        <div id="included" className="section4-included">
          <motion.h2
            className="section4-title"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={titleVariants}
          >
            Что включено?
          </motion.h2>
          <div className="included-trust">
            <Section2 embedded />
          </div>
          <div className="included-grid">
            {INCLUDED.flatMap(([icon, title, text], i) => [
              i === TOUR_AFTER && (
                <motion.div
                  key="tour"
                  className="included-card included-tour"
                  initial={{ opacity: 0, y: 40, scale: 0.96 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -8 }}
                >
                  <span className="included-tour-tag">Включено в тариф</span>
                  <div className="included-tour-sun" aria-hidden="true">☀️</div>
                  <div className="included-tour-title">Тур по Турции на 7 дней</div>
                  <div className="included-tour-text">Путёвка на двоих по самым красивым местам страны</div>
                  <ul className="included-tour-route">
                    {TOUR_ROUTE.map((place) => <li key={place}>{place}</li>)}
                  </ul>
                </motion.div>
              ),
              <motion.div
                key={title}
                className="included-card"
                initial={{ opacity: 0, y: 40, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: (i % 3) * 0.12, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -8 }}
              >
                <span className="included-num">{String(i + 1).padStart(2, '0')}</span>
                <div className="included-icon" style={{ animationDelay: `${i * 0.4}s` }}>
                  <img src={icon} alt={title} loading="lazy" />
                </div>
                <div className="included-title">{title}</div>
                <div className="included-text">{text}</div>
              </motion.div>,
            ])}
          </div>
        </div>
      </div>
      {/* Rendered in <body>: the page is shrunk with transform on laptops (see Hero.jsx) */}
      {createPortal(
        <ContactModal askCountry isOpen={isPriceFormOpen} onClose={() => setIsPriceFormOpen(false)} />,
        document.body
      )}
    </section>
  )
}

export default Section4
