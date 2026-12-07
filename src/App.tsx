import { useMemo, useRef } from 'react'
import { useStore, emptyTrip } from './store'
import { useT } from './i18n'
import { demoTrip } from './demo'
import type { Trip } from './types'
import SetupView from './components/SetupView'
import PlacesView from './components/PlacesView'
import PlanView from './components/PlanView'
import ExplorerView from './components/ExplorerView'
import InspoView from './components/InspoView'
import AuthPanel from './components/AuthPanel'

export default function App() {
  const { t } = useT()
  const lang = useStore((s) => s.lang)
  const trips = useStore((s) => s.trips)
  const activeTripId = useStore((s) => s.activeTripId)
  const view = useStore((s) => s.view)
  const setView = useStore((s) => s.setView)
  const setLang = useStore((s) => s.setLang)
  const setActiveTrip = useStore((s) => s.setActiveTrip)
  const deleteTrip = useStore((s) => s.deleteTrip)
  const createTrip = useStore((s) => s.createTrip)
  const upsertTrip = useStore((s) => s.upsertTrip)

  const trip = useMemo(
    () => trips.find((tr) => tr.id === activeTripId) ?? null,
    [trips, activeTripId],
  )

  const fileRef = useRef<HTMLInputElement>(null)

  function handleNewTrip() {
    createTrip({})
  }

  async function handleImport(file: File) {
    try {
      const parsed = JSON.parse(await file.text()) as Trip
      if (!parsed.name || !Array.isArray(parsed.pois)) throw new Error('bad shape')
      const imported: Trip = {
        ...emptyTrip(),
        ...parsed,
        id: parsed.id || Math.random().toString(36).slice(2),
        // pre-multi-select backups store a single mode — normalize it
        transport: Array.isArray(parsed.transport)
          ? parsed.transport
          : [parsed.transport ?? 'transit'],
        updatedAt: Date.now(),
      }
      upsertTrip(imported)
      setActiveTrip(imported.id)
    } catch {
      useStore.getState().setToast(t('errorGeneric'))
    }
  }

  const tabs: Array<{ id: typeof view; key: 'setup' | 'places' | 'explorer' | 'plan' | 'inspo' }> = [
    { id: 'setup', key: 'setup' },
    { id: 'places', key: 'places' },
    { id: 'explore', key: 'explorer' },
    { id: 'plan', key: 'plan' },
    { id: 'inspo', key: 'inspo' },
  ]

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="6" fill="currentColor" />
            <path d="M8 9h4l8 14h-4z" fill="#ffffff" />
            <path d="M16 9h-4l8 14h4z" fill="#1d5fbf" />
          </svg>
          <span>Voyiant</span>
        </div>

        <button className="btn btn-primary btn-block" onClick={handleNewTrip}>
          {t('newTrip')}
        </button>

        <nav className="trip-list" aria-label={t('trips')}>
          {trips.length === 0 && <p className="muted small">{t('emptyTrips')}</p>}
          {trips.map((tr) => (
            <div
              key={tr.id}
              className={`trip-item${tr.id === activeTripId ? ' active' : ''}`}
            >
              <button className="trip-open" onClick={() => setActiveTrip(tr.id)}>
                <span className="trip-name">{tr.name || tr.destination || t('newTrip')}</span>
                <span className="trip-meta small">
                  {tr.destination}
                  {tr.destination && ' · '}
                  {tr.startDate}
                </span>
              </button>
              <button
                className="trip-delete"
                aria-label={t('deleteTrip')}
                title={t('deleteTrip')}
                onClick={() => {
                  if (confirm(t('deleteTripConfirm', { name: tr.name || tr.destination }))) {
                    deleteTrip(tr.id)
                  }
                }}
              >
                ×
              </button>
            </div>
          ))}
        </nav>

        <AuthPanel />

        <div className="sidebar-foot">
          <button className="link" onClick={() => fileRef.current?.click()}>
            {t('importJson')}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleImport(f)
              e.target.value = ''
            }}
          />
          <div className="lang-switch" role="group" aria-label={t('language')}>
            <button
              className={lang === 'de' ? 'active' : ''}
              onClick={() => setLang('de')}
            >
              DE
            </button>
            <button
              className={lang === 'en' ? 'active' : ''}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>
        </div>
      </aside>

      <main className="canvas">
        {trip ? (
          <>
            <header className="canvas-head">
              <div className="head-title">
                <h1>{trip.name || trip.destination || t('newTrip')}</h1>
                <span className="small muted">
                  {trip.destination} · {trip.startDate} → {trip.endDate}
                </span>
              </div>
              <nav className="tabs" aria-label="views">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    className={`tab${view === tab.id ? ' active' : ''}`}
                    onClick={() => setView(tab.id)}
                  >
                    {t(tab.key)}
                  </button>
                ))}
              </nav>
            </header>
            {view === 'setup' && <SetupView trip={trip} />}
            {view === 'places' && <PlacesView trip={trip} />}
            {view === 'explore' && <ExplorerView trip={trip} />}
            {view === 'plan' && <PlanView trip={trip} />}
            {view === 'inspo' && <InspoView trip={trip} />}
          </>
        ) : (
          <Welcome />
        )}
      </main>
      <Toast />
    </div>
  )
}

function Welcome() {
  const { t } = useT()
  const createTrip = useStore((s) => s.createTrip)
  const upsertTrip = useStore((s) => s.upsertTrip)
  const setActiveTrip = useStore((s) => s.setActiveTrip)

  function demo() {
    const demo = demoTrip()
    upsertTrip(demo)
    setActiveTrip(demo.id)
  }

  return (
    <section className="welcome">
      <h1>Voyiant</h1>
      <p>{t('appTagline')}</p>
      <div className="welcome-actions">
        <button className="btn btn-primary" onClick={() => createTrip({})}>
          {t('newTrip')}
        </button>
        <button className="btn" onClick={demo}>
          {t('loadDemo')}
        </button>
      </div>
      <div className="welcome-steps">
        <div className="welcome-step">
          <h2>{t('how1t')}</h2>
          <p>{t('how1d')}</p>
        </div>
        <div className="welcome-step">
          <h2>{t('how2t')}</h2>
          <p>{t('how2d')}</p>
        </div>
        <div className="welcome-step">
          <h2>{t('how3t')}</h2>
          <p>{t('how3d')}</p>
        </div>
      </div>
    </section>
  )
}

function Toast() {
  const toast = useStore((s) => s.toast)
  if (!toast) return null
  return (
    <div className="toast" role="status">
      {toast}
    </div>
  )
}
