import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { initSync } from './sync/serverSync'
import 'leaflet/dist/leaflet.css'
import './styles/app.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// B1: restore a stored server session, then mirror trip mutations
initSync()
