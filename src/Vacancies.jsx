import { motion } from 'framer-motion'
import { POSITIONS } from './positions'
import { whatsappUrl } from './contacts'
import './Vacancies.css'

// «Вакансии»: the same list as «Желаемая вакансия» in the anketa
// (src/positions.js), so the site and the form never disagree. Descriptions
// are here, by vacancy code; a vacancy without one shows just its name.
const VACANCIES = POSITIONS.filter(([code]) => code !== 'other')

const INFO = {
  bartender: ['🍹', 'Коктейли, напитки и кофе в барах отеля: у бассейна, в лобби и на пляже. Бариста — тоже сюда.'],
  waiter: ['🍽️', 'Обслуживание гостей в ресторанах шведской линии и а-ля карт, сервировка, работа с напитками.'],
  guest_relations: ['🤝', 'Гостевой менеджер: встречает гостей, решает их вопросы и следит, чтобы отдых прошёл идеально.'],
  kids_animator: ['🎈', 'Мини-клуб: игры, конкурсы, творчество и детская дискотека для маленьких гостей отеля.'],
  sport_animator: ['🏐', 'Утренняя зарядка, аквааэробика, волейбол, турниры и вечерние шоу. Фитнес-тренеры — тоже сюда.'],
  receptionist: ['🛎️', 'Заселение и выселение гостей, ответы на вопросы, бронирования. Ценится знание языков.'],
  cook: ['👨‍🍳', 'Приготовление блюд на горячем и холодном цехе, работа на шведской линии и в ресторанах.'],
  housekeeping: ['🧺', 'Уборка номеров и общих зон, порядок и уют для гостей. Подходит без опыта.'],
  dishwasher: ['🫧', 'Помощь на кухне: мойка посуды и инвентаря, порядок в рабочей зоне. Подходит без опыта.'],
  public_area: ['🌴', 'Чистота территории отеля: лобби, бассейны, пляж и общие зоны. Подходит без опыта.'],
}

const CONDITIONS = [
  ['💵', 'Зарплата от 800 $', 'в месяц и выше'],
  ['✈️', 'Перелёт', 'туда и обратно за счёт работодателя'],
  ['🏠', 'Проживание', 'в общежитии и трансфер до отеля'],
  ['🥗', 'Питание', '3 раза в день'],
  ['🩺', 'Медстраховка', 'на территории Турции'],
  ['⭐', 'Доп. заработок', 'чаевые, переработки, бонусы за языки'],
]

const REQUIREMENTS = [
  'Возраст от 18 до 50 лет',
  'Отсутствие судимости',
  'Опыт не обязателен для начальных позиций',
  'Главное — желание работать в отельной сфере',
]

const openResume = () => window.dispatchEvent(new Event('buysun:open-resume'))

function Vacancies() {
  return (
    <section id="vacancies" className="vacancies" aria-labelledby="vacancies-title">
      <div className="vacancies-container">
        <h2 id="vacancies-title" className="vacancies-title">Вакансии</h2>
        <p className="vacancies-lead">
          Работа в отелях Турции и Персидского залива на сезон. Выберите вакансию — нужную укажете в анкете.
        </p>

        <ul className="vacancies-grid">
          {VACANCIES.map(([code, ru, en], i) => {
            const [icon, text] = INFO[code] || ['🏨', '']
            return (
              <motion.li
                key={code}
                className="vacancy-card"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.45, delay: (i % 5) * 0.06 }}
              >
                <span className="vacancy-icon" aria-hidden="true">{icon}</span>
                <b className="vacancy-name">{ru}</b>
                {ru !== en && <span className="vacancy-en" lang="en">{en}</span>}
                {text && <p className="vacancy-text">{text}</p>}
                <button type="button" className="vacancy-btn" onClick={openResume}>Откликнуться →</button>
              </motion.li>
            )
          })}
        </ul>

        <div className="vacancies-info">
          <div className="vacancies-panel">
            <h3>Условия во всех отелях</h3>
            <ul className="vacancies-conditions">
              {CONDITIONS.map(([icon, title, sub]) => (
                <li key={title}>
                  <span aria-hidden="true">{icon}</span>
                  <div><b>{title}</b><small>{sub}</small></div>
                </li>
              ))}
            </ul>
          </div>
          <div className="vacancies-panel vacancies-panel--dark">
            <h3>Требования к кандидатам</h3>
            <ul className="vacancies-req">
              {REQUIREMENTS.map((r) => <li key={r}>{r}</li>)}
            </ul>
            <button type="button" className="vacancies-btn" onClick={openResume}>Заполнить анкету</button>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="vacancies-link">Спросить о вакансии в WhatsApp</a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Vacancies
