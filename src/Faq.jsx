import { CONTACTS, whatsappUrl } from './contacts'
import './Faq.css'

// «Вопросы и ответы». Answers repeat only what the site already says
// (tariffs, what is included, what the employer gives); change them here.
const offices = CONTACTS.offices.map((o) => `${o.city}: ${o.address}`).join('; ')

const FAQ = [
  ['Сколько стоит трудоустройство?',
    'Для граждан Казахстана: 240 000 ₸ для новых кандидатов и 170 000 ₸ для опытных. Отдельно оплачиваются консульский сбор (60 $) и услуги визового центра (85 000 ₸). При подаче документов в Актау: 325 000 ₸ для новых кандидатов и 255 000 ₸ для опытных, плюс консульский сбор (60 $). Для других стран цену рассчитает менеджер.'],
  ['Что входит в стоимость?',
    'Консультация, профессиональное резюме, юридическая поддержка в оформлении рабочей визы, собеседование, тренинг перед вылетом и постоянный русскоязычный куратор в Турции.'],
  ['Что оплачивает работодатель?',
    'Авиаперелёт туда и обратно, проживание в общежитии, трансфер от общежития до отеля, медицинскую страховку в Турции и униформу.'],
  ['Сколько можно заработать?',
    'Зарплата в отелях — от 800 $ в месяц и выше, плюс дополнительный заработок: переработки, чаевые, продажи услуг отеля, бонусы за знание языков.'],
  ['Где проходит собеседование?',
    `${CONTACTS.offices.length > 1 ? "В наших офисах" : "В нашем офисе"}. ${offices}.`],
  ['Кто поможет, если в Турции возникнут сложности?',
    'Постоянный русскоязычный куратор. Мы сопровождаем вас на каждом этапе, вплоть до обратного вылета на родину.'],
  ['Как оформляются документы?',
    'Строго по законодательству Казахстана и Турции: подписывается трудовой договор и другие нужные соглашения, мы помогаем собрать документы для рабочей визы.'],
  ['Я не из Казахстана. Можно к вам?',
    'Да. Работаем с кандидатами из Узбекистана, Таджикистана, Кыргызстана, Азербайджана, России, Беларуси и Европы. Стоимость для вашей страны рассчитает менеджер: нажмите «Узнать цену» в блоке «Тарифы».'],
  ['Как подать заявку?',
    'Нажмите «Заполнить анкету» вверху страницы. Подготовьте 5 фото и укажите 2–3 места работы. После отправки откроется WhatsApp, а менеджер свяжется с вами.'],
]

// The same questions for search engines (Google shows them under the site)
const structuredData = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
})

function Faq() {
  return (
    <section id="faq" className="faq" aria-labelledby="faq-title">
      <div className="faq-container">
        <h2 id="faq-title" className="faq-title">Вопросы и ответы</h2>
        <div className="faq-grid">
          {FAQ.map(([question, answer], i) => (
            <article key={question} className="faq-card">
              <span className="faq-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="faq-q">{question}</h3>
              <p className="faq-a">{answer}</p>
            </article>
          ))}
        </div>
        <div className="faq-cta">
          <p>Не нашли ответ? Спросите менеджера.</p>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="faq-btn">Задать вопрос в WhatsApp</a>
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
    </section>
  )
}

export default Faq
