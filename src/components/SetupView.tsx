import { useState } from 'react'
import { useStore } from '../store'
import { useT } from '../i18n'
import { searchPlaces, type NominatimResult } from '../api/nominatim'
import type { Trip } from '../types'

export default function SetupView({ trip }: { trip: Trip }) {
  const { t, lang } = useT()
  const updateTrip = useStore((s) => s.updateTrip)
  const setView = useStore((s) => s.setView)
  const resetPlan = useStore((s) => s.resetPlan)

  const [destQuery, setDestQuery] = useState('')
  const [destResults, setDestResults] = useState<NominatimResult[]>([])
  const [destSearching, setDestSearching] = useState(false)

  function patch(p: Partial<Trip>) {
    updateTrip(trip.id, p)
    resetPlan()
  }

  async function searchDest(q: string) {
    if (q.trim().length < 3) {
      setDestResults([])
      return
    }
    setDestSearching(true)
    try {
      const results = await searchPlaces(q, lang)
      setDestResults(results)
    } catch {
      setDestResults([])
    } finally {
      setDestSearching(false)
    }
  }

  function pickDest(r: NominatimResult) {
    patch({ destination: r.name, lat: r.lat, lng: r.lng, zoom: 12 })
    setDestQuery(r.name)
    setDestResults([])
  }

  const transports: Array<{ id: Trip['transport']; key: 'modeFoot' | 'modeBike' | 'modeTransit' | 'modeCar' }> = [
    { id: 'foot', key: 'modeFoot' },
    { id: 'bike', key: 'modeBike' },
    { id: 'transit', key: 'modeTransit' },
    { id: 'car', key: 'modeCar' },
  ]

  const complete = Boolean(trip.destination && trip.startDate && trip.endDate)

  return (
    <div className="setup">
      <div className="card setup-card">
        <div className="field">
          <label htmlFor="tripName">{t('tripName')}</label>
          <input
            id="tripName"
            value={trip.name}
            placeholder={trip.destination || 'Berlin'}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="dest">{t('destination')}</label>
          <input
            id="dest"
            value={destQuery || trip.destination}
            placeholder={t('destinationHint')}
            onChange={(e) => {
              setDestQuery(e.target.value)
              patch({ destination: e.target.value })
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') searchDest(destQuery)
            }}
          />
          {destQuery !== trip.destination && (
            <button className="link small" onClick={() => searchDest(destQuery)}>
              {t('searchHint')}
            </button>
          )}
          {destSearching && <p className="small muted">…</p>}
          {destResults.length > 0 && (
            <ul className="result-list">
              {destResults.map((r) => (
                <li key={`${r.lat},${r.lng},${r.name}`}>
                  <button onClick={() => pickDest(r)}>
                    <span>{r.name}</span>
                    <span className="small muted">
                      {r.lat.toFixed(3)}, {r.lng.toFixed(3)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!trip.destination && <p className="small muted">{t('destinationMissing')}</p>}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="start">{t('dates')}</label>
            <input
              id="start"
              type="date"
              value={trip.startDate}
              onChange={(e) => patch({ startDate: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="end">→</label>
            <input
              id="end"
              type="date"
              value={trip.endDate}
              min={trip.startDate}
              onChange={(e) => patch({ endDate: e.target.value })}
            />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="dayStart">{t('dayWindow')}</label>
            <input
              id="dayStart"
              type="time"
              value={trip.dayStart}
              onChange={(e) => patch({ dayStart: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="dayEnd">→</label>
            <input
              id="dayEnd"
              type="time"
              value={trip.dayEnd}
              onChange={(e) => patch({ dayEnd: e.target.value })}
            />
          </div>
        </div>
        <p className="small muted">{t('dayWindowHint')}</p>

        <div className="field">
          <label>{t('transport')}</label>
          <div className="segmented" role="radiogroup" aria-label={t('transport')}>
            {transports.map((tr) => (
              <button
                key={tr.id}
                role="radio"
                aria-checked={trip.transport === tr.id}
                className={trip.transport === tr.id ? 'active' : ''}
                onClick={() => patch({ transport: tr.id })}
              >
                {t(tr.key)}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>{t('pace')}</label>
          <div className="segmented" role="radiogroup" aria-label={t('pace')}>
            <button
              role="radio"
              aria-checked={trip.pace === 'relaxed'}
              className={trip.pace === 'relaxed' ? 'active' : ''}
              onClick={() => patch({ pace: 'relaxed' })}
            >
              {t('paceRelaxed')}
            </button>
            <button
              role="radio"
              aria-checked={trip.pace === 'normal'}
              className={trip.pace === 'normal' ? 'active' : ''}
              onClick={() => patch({ pace: 'normal' })}
            >
              {t('paceNormal')}
            </button>
            <button
              role="radio"
              aria-checked={trip.pace === 'intense'}
              className={trip.pace === 'intense' ? 'active' : ''}
              onClick={() => patch({ pace: 'intense' })}
            >
              {t('paceIntense')}
            </button>
          </div>
          <p className="small muted">{t('paceHint')}</p>
        </div>

        <div className="setup-actions">
          <button className="btn btn-primary" disabled={!complete} onClick={() => setView('places')}>
            {t('toPlaces')}
          </button>
          {!complete && <span className="small muted">{t('setupIncomplete')}</span>}
        </div>
      </div>
    </div>
  )
}
