import { motion } from 'framer-motion'
import './Section3.css'

function Section3() {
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

  const itemVariants = {
    hidden: { opacity: 0, x: -30 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1]
      }
    }
  }

  const imageVariants = {
    hidden: { opacity: 0, x: 50, scale: 0.95 },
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

  return (
    <section className="section3">
      <div className="section3-container">
        <div className="section3-content">
          <motion.div 
            className="section3-flag"
            variants={imageVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
          >
            <img loading="lazy" decoding="async" 
              src="/s3-1.webp" 
              alt="Флаг Турции"
            />
          </motion.div>
          <motion.div 
            className="section3-text"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
          >
            <motion.h2 
              className="section3-title"
              variants={itemVariants}
            >
              Надёжный подход к работе<br />в Турции
            </motion.h2>
            <motion.div 
              className="section3-paragraphs"
              variants={containerVariants}
            >
              <motion.p 
                className="section3-text-p"
                variants={itemVariants}
              >
                Наше главное преимущество — мы сами работали в Турции. Основатель компании 7 лет был отельным гидом в разных регионах и знает каждый отель изнутри, а у каждого сотрудника команды есть свой опыт работы в Турции. 6 лет в сфере трудоустройства научили нас точно понимать, что важно для кандидата.
              </motion.p>
              <motion.p 
                className="section3-text-p"
                variants={itemVariants}
              >
                Наша задача — чтобы каждому кандидату было комфортно и безопасно на работе в Турции. Весь сезон основатель и наши специалисты находятся в Турции и помогают в нужный момент.
              </motion.p>
            </motion.div>
          </motion.div>
          <motion.div 
            className="section3-image"
            variants={imageVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
          >
            <motion.img 
              loading="lazy"
              decoding="async"
              src="/s9-14.webp" 
              alt="Команда BUY SUN"
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.3 }}
            />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default Section3