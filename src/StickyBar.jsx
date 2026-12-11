import { createPortal } from 'react-dom'
import { whatsappUrl } from './contacts'
import './StickyBar.css'

// Section id -> label in the menu. Ids are set on the sections themselves.
const LINKS = [
  { id: 'vacancies', label: 'Вакансии' },
  { id: 'included', label: 'Что включено' },
  { id: 'tariffs', label: 'Тарифы' },
  { id: 'faq', label: 'Вопросы' },
  { id: 'contacts', label: 'Контакты' },
]

// Header always on top of the screen. The page is shrunk with transform: scale on
// laptops (App.css), and inside it position: fixed does not mean "on screen".
// Like the modal windows, the bar is rendered directly in <body>.
function StickyBar() {
  const goTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // The form lives in Hero; it listens for this event.
  const openResume = () => window.dispatchEvent(new Event('buysun:open-resume'))

  return createPortal(
    <header className="sticky-bar">
      <div className="sticky-bar-inner">
        <button
          type="button"
          className="sticky-bar-brand"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="BUY SUN — наверх"
        >
          {/* logo_anketa.png made smaller (logo-header.webp); it has a white background */}
          <img src="/logo-header.webp" alt="BUY SUN" width="207" height="96" />
        </button>
        <nav className="sticky-bar-nav" aria-label="Разделы сайта">
          {LINKS.map((l) => (
            <button key={l.id} type="button" onClick={() => goTo(l.id)}>
              {l.label}
            </button>
          ))}
        </nav>
        <div className="sticky-bar-actions">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sticky-bar-wa"
            aria-label="WhatsApp"
          >
            <img src="/wa.png" alt="" />
          </a>
          <button type="button" className="sticky-bar-cta" onClick={openResume}>
            Заполнить анкету
          </button>
        </div>
      </div>
    </header>,
    document.body
  )
}

export default StickyBar
