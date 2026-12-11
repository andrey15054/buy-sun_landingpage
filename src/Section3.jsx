import { motion } from 'framer-motion'
import './Section3.css'

// «Надёжный подход к работе в Турции»: text on the left, photo on the right,
// three short facts under the text.
const POINTS = [
  ['7 лет', 'основатель работал отельным гидом в разных регионах Турции'],
  ['6 лет', 'в сфере трудоустройства: знаем, что важно кандидату'],
  ['Весь сезон', 'наша команда в Турции и помогает в нужный момент'],
]

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
}

function Section3() {
  return (
    <section className="section3" aria-labelledby="section3-title">
      <div className="section3-container">
        <motion.div
          className="section3-text"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          transition={{ staggerChildren: 0.12 }}
        >
          <motion.p className="section3-eyebrow" variants={fadeUp}>Почему нам доверяют</motion.p>
          <motion.h2 id="section3-title" className="section3-title" variants={fadeUp}>
            Надёжный подход к работе в Турции
          </motion.h2>
          <motion.p className="section3-lead" variants={fadeUp}>
            Наше главное преимущество — мы сами работали в Турции. У каждого сотрудника команды есть
            свой опыт работы в турецких отелях, поэтому мы знаем каждый отель изнутри.
          </motion.p>
          <motion.p className="section3-lead" variants={fadeUp}>
            Наша задача — чтобы каждому кандидату было комфортно и безопасно на работе в Турции.
          </motion.p>
          <motion.ul className="section3-points" variants={fadeUp}>
            {POINTS.map(([num, text]) => (
              <li key={num}>
                <b>{num}</b>
                <span>{text}</span>
              </li>
            ))}
          </motion.ul>
        </motion.div>

        <motion.div
          className="section3-image"
          initial={{ opacity: 0, x: 40, scale: 0.96 }}
          whileInView={{ opacity: 1, x: 0, scale: 1 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <img loading="lazy" decoding="async" src="/s9-14.webp" alt="Кандидаты BUY SUN в аэропорту Антальи" />
        </motion.div>
      </div>
    </section>
  )
}

export default Section3
