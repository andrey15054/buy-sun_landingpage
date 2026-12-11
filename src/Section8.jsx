import { motion } from 'framer-motion'
import { HOTEL_REGIONS } from './hotels'
import './Section8.css'

// Partner hotels: a running line with logos of the premium hotels, the regions
// with hotel counts and, behind a button, the full list (hotels.js).
// Logos (public/hotels/) are from the hotels' own websites; on the dark line
// they are all shown white (Section8.css), whatever their original colour.
const PREMIUM = [
  { name: 'Maxx Royal', logo: '/hotels/maxx-royal.svg' },
  { name: 'Regnum Carya', logo: '/hotels/regnum-carya.svg' },
  { name: 'Cullinan', logo: '/hotels/cullinan.svg' },
  { name: 'Titanic Hotels', logo: '/hotels/titanic.svg' },
  { name: 'Susesi Luxury Resort', logo: '/hotels/susesi.svg' },
  { name: 'Güral Premier', logo: '/hotels/gural-premier.png' },
  { name: 'Lago Hotel', logo: '/hotels/lago.svg' },
  { name: 'Limak Hotels', logo: '/hotels/limak.svg' },
  { name: 'Paloma Hotels', logo: '/hotels/paloma.png' },
  { name: 'Papillon Hotels', logo: '/hotels/papillon.png' },
  { name: 'Cornelia', logo: '/hotels/cornelia.svg' },
]

const total = HOTEL_REGIONS.reduce((sum, r) => sum + r.hotels.length, 0)

// 171 отель, 172 отеля, 175 отелей
const hotelWord = (n) => {
  const d = n % 10, dd = n % 100
  if (d === 1 && dd !== 11) return 'отель'
  if (d >= 2 && d <= 4 && (dd < 12 || dd > 14)) return 'отеля'
  return 'отелей'
}

function LogoMarquee() {
  // The list is repeated twice: the line moves by half its length and starts over
  return (
    <div className="s8-band">
      <p className="s8-band-label">Премиальные отели</p>
      <div className="s8-marquee">
        <div className="s8-track">
          {[...PREMIUM, ...PREMIUM].map((h, i) => (
            <img
              key={i}
              src={h.logo}
              alt={i < PREMIUM.length ? h.name : ''}
              aria-hidden={i >= PREMIUM.length}
              className="s8-logo"
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function Section8() {
  return (
    <section className="section8" aria-labelledby="s8-title">
      <motion.div
        className="s8-head"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 0.6 }}
      >
        <h2 id="s8-title" className="s8-title">Отели-партнёры</h2>
        <p className="s8-subtitle">
          250+ отелей-партнёров в Турции и Персидском заливе. Ниже — {total} {hotelWord(total)} по {HOTEL_REGIONS.length} регионам Турции
        </p>
      </motion.div>

      <LogoMarquee />

      <div className="s8-container">
        <ul className="s8-regions">
          {HOTEL_REGIONS.map((r) => (
            <li key={r.region} className="s8-region">
              <span>{r.region}</span>
              <b>{r.hotels.length}</b>
            </li>
          ))}
        </ul>

        <details className="s8-all">
          <summary>Показать все отели</summary>
          <div className="s8-all-grid">
            {HOTEL_REGIONS.map((r) => (
              <div key={r.region} className="s8-all-region">
                <h3>{r.region} <span>{r.hotels.length}</span></h3>
                <ul>
                  {r.hotels.map((h) => <li key={h}>{h}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </details>
      </div>
    </section>
  )
}

export default Section8
