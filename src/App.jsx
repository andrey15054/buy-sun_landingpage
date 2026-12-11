import Hero from './Hero'
import Section2 from './Section2'
import Section3 from './Section3'
import Section4 from './Section4'
import Section5 from './Section5'
import Section6 from './Section6'
import Section7 from './Section7'
import Section8 from './Section8'
import Gallery from './Gallery'
import Section9 from './Section9'
import PriceSplit from './PriceSplit'
import Faq from './Faq'
import Vacancies from './Vacancies'
import Footer from './Footer'
import StickyBar from './StickyBar'
import './App.css'

function App() {
  return (
    <div className="app">
      <StickyBar />
      <Hero />
      <Section2 />
      <Section3 />
      <Vacancies />
      <Section4 />
      <Section5 />
      <PriceSplit />
      <Section6 />
      <Section7 />
      <Section8 />
      <Faq />
      <Gallery />
      <Section9 />
      <Footer />
    </div>
  )
}

export default App