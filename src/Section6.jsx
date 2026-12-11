import { motion } from 'framer-motion'
import './Section6.css'

function Section6() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1
      }
    }
  }

  const imageVariants = {
    hidden: { opacity: 0, x: -50, scale: 0.95 },
    visible: {
      opacity: 1,
      x: 0,
      scale: 1,
      transition: {
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1]
      }
    }
  }

  const textVariants = {
    hidden: { opacity: 0, x: 50 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1]
      }
    }
  }

  return (
    <section className="section6">
      <div className="section6-container">
        <div className="section6-content">
          <motion.div 
            className="section6-image"
            variants={imageVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
          >
            <motion.img 
              loading="lazy"
              decoding="async"
              src="/s6.webp" 
              alt="Ахмед Мусаев, основатель BUY SUN"
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.3 }}
            />
          </motion.div>
          <motion.div 
            className="section6-text"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
          >
            <motion.h2
              className="section6-title"
              variants={textVariants}
            >
              О компании BUY SUN
            </motion.h2>
            <motion.p
              className="section6-paragraph"
              variants={textVariants}
            >
              Мы трудоустраиваем кандидатов из разных стран в лучшие отели Турции и Персидского залива. Основатель компании — <strong>Ахмед Мусаев</strong>: <strong>7 лет</strong> он сам работал в отелях Турции, а сейчас команда BUY SUN уже <strong>6 лет</strong> в сфере трудоустройства.
            </motion.p>
            <motion.p
              className="section6-paragraph"
              variants={textVariants}
            >
              Мы знаем <strong>сложности</strong> поиска работы в Турции на собственном опыте, поэтому создали <strong>систему</strong>, в которой вам <strong>не нужно ни о чём думать</strong>: подбор работодателя, документы, виза и сопровождение на каждом этапе — вплоть до обратного вылета домой. Мы даём <strong>гарантию трудоустройства</strong> и поддержку на протяжении всего сезона.
            </motion.p>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default Section6