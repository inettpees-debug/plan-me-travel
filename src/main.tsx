import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { initSync } from './sync/serverSync'
// Selbst gehostete Schriften (@fontsource) statt Google-Fonts-CDN – DSGVO.
// Manrope 400/500/600/700 (UI) + Newsreader 500 (der eine Serif-Gruß).
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/500.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/newsreader/500.css'
import 'leaflet/dist/leaflet.css'
import './styles/app.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// B1: restore a stored server session, then mirror trip mutations
initSync()
