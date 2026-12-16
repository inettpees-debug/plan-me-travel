import { HashRouter, Route, Routes } from 'react-router-dom'
import { LangProvider } from './i18n'
import SkyBackground from './components/SkyBackground'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Home from './pages/Home'
import Inspiration from './pages/Inspiration'
import Planen from './pages/Planen'
import Buchen from './pages/Buchen'
import Geschaeftsreisen from './pages/Geschaeftsreisen'
import Beta from './pages/Beta'
import Impressum from './pages/Impressum'
import Datenschutz from './pages/Datenschutz'

/** Pages render from slot lists (data/layout), components take data via props only. */
export default function App() {
  return (
    <LangProvider>
      <HashRouter>
        <div className="v-root">
          <SkyBackground />
          <div className="v-container">
            <Nav />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/inspiration" element={<Inspiration />} />
              <Route path="/planen" element={<Planen />} />
              <Route path="/buchen" element={<Buchen />} />
              <Route path="/geschaeftsreisen" element={<Geschaeftsreisen />} />
              <Route path="/beta" element={<Beta />} />
              <Route path="/impressum" element={<Impressum />} />
              <Route path="/datenschutz" element={<Datenschutz />} />
              <Route path="*" element={<Home />} />
            </Routes>
            <Footer />
          </div>
        </div>
      </HashRouter>
    </LangProvider>
  )
}
