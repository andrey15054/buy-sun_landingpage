import { useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import ContactModal from './ContactModal'
import './Section4.css'

// «Тарифы». Prices are for citizens of Kazakhstan; for other countries the
// manager calculates the price: the card opens a form to leave a request.
const TARIFFS = [
  {
    label: 'Новым кандидатам',
    price: '230 000 ₸',
    details: ['Консульский сбор 60 $', 'Услуги визового центра 80 000 ₸'],
  },
  {
    label: 'Опытным кандидатам',
    price: '170 000 ₸',
    details: ['Консульский сбор 60 $', 'Услуги визового центра 80 000 ₸'],
    accent: true,
  },
]

const INCLUDED = [
  ['/s4-1.png', 'Сертификаты и благодарственные письма'],
  ['/s4-2.png', 'Постоянный русскоязычный куратор в Турции'],
  ['/s4-3.png', 'Собеседование в Алматы и в Астане'],
  ['/s4-4.png', 'Организация проживания и подбор отеля от работодателя в Турции'],
  ['/s4-5.png', 'Консультация по всем вопросам трудоустройства и жилья'],
  ['/s4-6.png', 'Юридическая поддержка в оформлении рабочей визы'],
  ['/s4-7.png', 'Составление профессионального резюме'],
  ['/s4-8.png', 'Тренинги и подготовка к вылету от наших специалистов'],
  ['/s4-1.png', 'Тур на двоих на 7 дней с проживанием: Каппадокия, Памуккале, Каш, Капуташ, Демре, Мира, Кекова, Анталья'],
]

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
        </motion.div>

        {/* Что включено Section */}
        <motion.div
          className="section4-included"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
        >
          <motion.h2
            className="section4-title"
            variants={titleVariants}
          >
            Что включено?
          </motion.h2>
          <motion.div
            className="included-grid"
            variants={containerVariants}
          >
            {INCLUDED.map(([icon, text]) => (
              <motion.div
                key={text}
                className="included-card"
                variants={itemVariants}
                whileHover={{ y: -5 }}
                transition={{ duration: 0.3 }}
              >
                <div className="included-icon">
                  <img src={icon} alt={text} loading="lazy" />
                </div>
                <div className="included-text">{text}</div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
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
