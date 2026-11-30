import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { whatsappUrl } from './contacts'
import './StickyBar.css'

// Section id -> label in the menu. Ids are set on the sections themselves.
const LINKS = [
  { id: 'vacancies', label: 'Вакансии' },
  { id: 'tariffs', label: 'Тарифы' },
  { id: 'faq', label: 'Вопросы' },
  { id: 'contacts', label: 'Контакты' },
]

// The page is shrunk with transform: scale on laptops (App.css), and inside it
// position: fixed does not mean "on screen". Like the modal windows, the bar is
// rendered directly in <body>.
function StickyBar() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const goTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // The form lives in Hero; it listens for this event.
  const openResume = () => window.dispatchEvent(new Event('buysun:open-resume'))

  return createPortal(
    <div className={`sticky-bar${visible ? ' sticky-bar--visible' : ''}`} aria-hidden={!visible}>
      <div className="sticky-bar-inner">
        <button
          type="button"
          className="sticky-bar-brand"
          tabIndex={visible ? 0 : -1}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          BUY SUN
        </button>
        <nav className="sticky-bar-nav" aria-label="Разделы сайта">
          {LINKS.map((l) => (
            <button key={l.id} type="button" tabIndex={visible ? 0 : -1} onClick={() => goTo(l.id)}>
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
            tabIndex={visible ? 0 : -1}
          >
            <img src="/wa.png" alt="" />
          </a>
          <button type="button" className="sticky-bar-cta" tabIndex={visible ? 0 : -1} onClick={openResume}>
            Заполнить анкету
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default StickyBar
