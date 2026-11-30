import { motion } from 'framer-motion'
import { HOTEL_REGIONS } from './hotels'
import './Section8.css'

// Partner hotels: two running lines with the best-known hotel brands, the
// regions with hotel counts and, behind a button, the full list (hotels.js).
// The brands are written as text: there are no logo images to show yet.
const BRANDS_TOP = [
  'MAXX ROYAL', 'RIXOS', 'VOYAGE', 'DELPHIN', 'LIMAK', 'TITANIC', 'PALOMA', 'SELECTUM',
  'BARUT COLLECTION', 'GÜRAL PREMIER', 'CULLINAN', 'REGNUM CARYA', 'SUSESI', 'KREMLIN PALACE',
]
const BRANDS_BOTTOM = [
  'ELA EXCELLENCE', 'SWANDOR', 'ALI BEY', 'TRENDY', 'SIDE STAR', 'SEASHELL', 'CORNELIA', 'XANADU',
  'PAPILLON', 'HILTON', 'JW MARRIOTT', 'SHERATON', 'CONCORDE', 'CORENDON', 'LIBERTY', 'THE NORM',
]

const total = HOTEL_REGIONS.reduce((sum, r) => sum + r.hotels.length, 0)

function Marquee({ items, reverse }) {
  // The list is repeated twice: the line moves by half its length and starts over
  return (
    <div className={`s8-marquee${reverse ? ' s8-marquee--reverse' : ''}`} aria-hidden="true">
      <div className="s8-track">
        {[...items, ...items].map((name, i) => (
          <span key={i} className={`s8-brand s8-brand--${i % 3}`}>{name}</span>
        ))}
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
        <h2 id="s8-title" className="s8-title">Отели-партнёры в Турции</h2>
        <p className="s8-subtitle">
          {total} отель в {HOTEL_REGIONS.length} регионах: от Белека и Кемера до Бодрума и Стамбула
        </p>
      </motion.div>

      <Marquee items={BRANDS_TOP} />
      <Marquee items={BRANDS_BOTTOM} reverse />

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
