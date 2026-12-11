import { motion } from 'framer-motion'
import './Section7.css'

function Section7() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.1
      }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 50, scale: 0.8 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1]
      }
    }
  }

  return (
    <section className="section7-wrap" aria-label="Почему BUY SUN?">
    {/* The title «Почему BUY SUN?» is part of the background picture s7.webp */}
    <div className="section7">
      <div className="section7-container">
        <motion.div 
          className="section7-stats"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
        >
          <motion.div 
            className="stat-item"
            variants={itemVariants}
            whileHover={{ scale: 1.1, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <div className="stat-number">250+</div>
            <div className="stat-label">отелей-партнёров</div>
          </motion.div>
          <motion.div 
            className="stat-item"
            variants={itemVariants}
            whileHover={{ scale: 1.1, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <div className="stat-number">3000+</div>
            <div className="stat-label">клиентов</div>
          </motion.div>
          <motion.div 
            className="stat-item"
            variants={itemVariants}
            whileHover={{ scale: 1.1, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <div className="stat-number">6 лет</div>
            <div className="stat-label">в сфере трудоустройства</div>
          </motion.div>
        </motion.div>
      </div>
    </div>
    {/* About the company: the text that used to be the «О компании BUY SUN» block */}
    <motion.div
      className="section7-about"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <p>
        Мы трудоустраиваем кандидатов из разных стран в лучшие отели Турции и Персидского залива. Основатель компании — <strong>Ахмед Мусаев</strong>: <strong>7 лет</strong> он сам работал в отелях Турции, а сейчас команда BUY SUN уже <strong>6 лет</strong> в сфере трудоустройства.
      </p>
      <p>
        Мы знаем <strong>сложности</strong> поиска работы в Турции на собственном опыте, поэтому создали <strong>систему</strong>, в которой вам <strong>не нужно ни о чём думать</strong>: подбор работодателя, документы, виза и сопровождение на каждом этапе — вплоть до обратного вылета домой. Мы даём <strong>гарантию трудоустройства</strong> и поддержку на протяжении всего сезона.
      </p>
    </motion.div>
    </section>
  )
}

export default Section7