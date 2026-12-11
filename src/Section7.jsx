import { motion } from 'framer-motion'
import './Section7.css'

// «Почему BUY SUN?»: the photo with the flag (the title is part of the picture
// s7.webp), and under it a low strip with the numbers and the text about the
// company in two wide columns. Nothing covers the flag.
const STATS = [
  ['250+', 'отелей-партнёров'],
  ['3000+', 'клиентов'],
  ['6 лет', 'в сфере трудоустройства'],
]

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
}

function Section7() {
  return (
    <section className="section7-wrap" aria-label="Почему BUY SUN?">
      <div className="section7" role="img" aria-label="Почему BUY SUN? Ахмед Мусаев с флагом BUY SUN"></div>
      <motion.div
        className="section7-about"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-60px' }}
        transition={{ staggerChildren: 0.12 }}
      >
        <motion.ul className="section7-stats" variants={fadeUp}>
          {STATS.map(([num, label]) => (
            <li key={label}><b>{num}</b><span>{label}</span></li>
          ))}
        </motion.ul>
        <motion.div className="section7-text" variants={fadeUp}>
          <p>
            Мы трудоустраиваем кандидатов из разных стран в лучшие отели Турции и Персидского залива. Основатель компании — <strong>Ахмед Мусаев</strong>: <strong>7 лет</strong> он сам работал в отелях Турции, а сейчас команда BUY SUN уже <strong>6 лет</strong> в сфере трудоустройства.
          </p>
          <p>
            Мы знаем <strong>сложности</strong> поиска работы в Турции на собственном опыте, поэтому создали <strong>систему</strong>, в которой вам <strong>не нужно ни о чём думать</strong>: подбор работодателя, документы, виза и сопровождение на каждом этапе — вплоть до обратного вылета домой. Мы даём <strong>гарантию трудоустройства</strong> и поддержку на протяжении всего сезона.
          </p>
        </motion.div>
      </motion.div>
    </section>
  )
}

export default Section7
