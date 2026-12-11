import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import ContactModal from './ContactModal'
import ResumeModal from './ResumeModal'
import './Hero.css'

// Photo on the first screen. Replace the file name here to change it.
const HERO_PHOTO = '/hero-team-2027.webp'

const FACTS = [
  ['250+', 'отелей-партнёров'],
  ['3000+', 'клиентов'],
  ['6 лет', 'в сфере трудоустройства'],
]

function Hero() {
  const [isContactModalOpen, setIsContactModalOpen] = useState(false)
  const [isResumeModalOpen, setIsResumeModalOpen] = useState(false)

  // The buttons in the header (StickyBar.jsx) and in «Вакансии» open the same windows
  useEffect(() => {
    const openResume = () => setIsResumeModalOpen(true)
    const openContact = () => setIsContactModalOpen(true)
    window.addEventListener('buysun:open-resume', openResume)
    window.addEventListener('buysun:open-contact', openContact)
    return () => {
      window.removeEventListener('buysun:open-resume', openResume)
      window.removeEventListener('buysun:open-contact', openContact)
    }
  }, [])

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
  }

  return (
    <>
    <section className="hero">
      {/* 720p for screens, 540p for phones (21 MB -> 5 / 3 MB; the video is shown
          dimmed, so the difference is not visible). The poster shows at once. */}
      <video
        className="hero-video"
        autoPlay
        loop
        muted
        playsInline
        poster="/hero-poster.webp"
      >
        <source src="/hero-540.mp4" type="video/mp4" media="(max-width: 768px)" />
        <source src="/hero-720.mp4" type="video/mp4" />
      </video>
      <div className="hero-video-overlay"></div>
      <div className="hero-container">
        <div className="hero-content">
          <motion.div
            className="hero-text"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.p className="hero-announcement" variants={itemVariants}>
              <span className="hero-dot" aria-hidden="true"></span>
              ОТКРЫТ НАБОР НА СЕЗОН 2027!
            </motion.p>
            <motion.h1 className="hero-greeting" variants={itemVariants}>
              Работа в лучших отелях Турции и&nbsp;Персидского залива
            </motion.h1>
            <motion.p className="hero-service" variants={itemVariants}>
              Мы — компания BUY SUN. Официально трудоустраиваем в премиальные отели: от анкеты до вылета
              и поддержки на протяжении всего сезона.
            </motion.p>
            <motion.div className="hero-salary" variants={itemVariants}>
              Зарплата <b>от 800 $</b> в месяц · перелёт, жильё и питание от работодателя
            </motion.div>
            <motion.div className="hero-buttons" variants={itemVariants}>
              <motion.button
                className="hero-cta-btn"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setIsResumeModalOpen(true)}
              >
                ЗАПОЛНИТЬ АНКЕТУ
              </motion.button>
              <motion.button
                className="hero-secondary-btn"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setIsContactModalOpen(true)}
              >
                Связаться с нами
              </motion.button>
            </motion.div>
            <motion.ul className="hero-facts" variants={itemVariants}>
              {FACTS.map(([num, label]) => (
                <li key={label}><b>{num}</b><span>{label}</span></li>
              ))}
            </motion.ul>
          </motion.div>
          <motion.div
            className="hero-image"
            initial={{ opacity: 0, scale: 0.94, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          >
            <img src={HERO_PHOTO} alt="Команда BUY SUN с кандидатами в аэропорту перед вылетом" />
            <div className="hero-image-badge">
              <b>BUY SUN</b>
              <span>Команда и кандидаты перед вылетом</span>
            </div>
          </motion.div>
        </div>
      </div>
      </section>
      {/* On laptops and tablets the whole page is shrunk with transform: scale
          (App.css), and inside it position: fixed no longer means "on screen":
          the windows opened thousands of pixels down the page. Rendering them
          directly in <body> keeps them on screen at every width. */}
      {createPortal(
        <>
          <ContactModal
            isOpen={isContactModalOpen}
            onClose={() => setIsContactModalOpen(false)}
          />
          <ResumeModal
            isOpen={isResumeModalOpen}
            onClose={() => setIsResumeModalOpen(false)}
          />
        </>,
        document.body
      )}
    </>
  )
}

export default Hero
