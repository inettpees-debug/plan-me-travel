import { useState } from 'react'
import { useStore } from '../store'
import { useT } from '../i18n'
import {
  FAR_RESULT_KM,
  resultDistanceKm,
  searchPlaces,
  type NominatimResult,
} from '../api/nominatim'
import NumberField from './NumberField'
import type { TransportMode, Trip } from '../types'

export default function SetupView({ trip }: { trip: Trip }) {
  const { t, lang } = useT()
  const updateTrip = useStore((s) => s.updateTrip)
  const setView = useStore((s) => s.setView)
  const resetPlan = useStore((s) => s.resetPlan)
  const setToast = useStore((s) => s.setToast)
  const prefs = useStore((s) => s.prefs)

  const [destQuery, setDestQuery] = useState('')
  const [destResults, setDestResults] = useState<NominatimResult[]>([])
  const [destSearching, setDestSearching] = useState(false)
  const [destWarning, setDestWarning] = useState<string | null>(null)

  const [accomQuery, setAccomQuery] = useState('')
  const [accomResults, setAccomResults] = useState<NominatimResult[]>([])
  const [accomSearching, setAccomSearching] = useState(false)
  /** far-away accommodation hit waiting for the explicit confirmation */
  const [confirmFarAccom, setConfirmFarAccom] = useState<NominatimResult | null>(null)

  async function searchAccom() {
    const q = accomQuery.trim()
    if (q.length < 3) {
      setAccomResults([])
      return
    }
    setAccomSearching(true)
    try {
      // bounded to the trip destination so "Hotel" finds local hotels
      const results = await searchPlaces(q, lang, undefined, {
        lat: trip.lat,
        lng: trip.lng,
      })
      setAccomResults(results)
    } catch {
      setAccomResults([])
      setToast(t('searchFailed'))
    } finally {
      setAccomSearching(false)
    }
  }

  /** Far hits ask first — the accommodation anchors every day route, a
   *  wrong city would silently bend the whole plan. */
  function pickAccom(r: NominatimResult) {
    if (resultDistanceKm(r, trip) > FAR_RESULT_KM) {
      setConfirmFarAccom(r)
      return
    }
    applyAccom(r)
  }

  function applyAccom(r: NominatimResult) {
    patch({ accommodation: { name: r.name, lat: r.lat, lng: r.lng } })
    setAccomQuery(r.name)
    setAccomResults([])
    setConfirmFarAccom(null)
  }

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
    setDestWarning(null)
    try {
      const results = await searchPlaces(q, lang)
      setDestResults(results)
      if (results.length === 0) setDestWarning(t('destUnresolved', { name: q.trim() }))
    } catch {
      setDestResults([])
      setDestWarning(t('searchFailed'))
    } finally {
      setDestSearching(false)
    }
  }

  /**
   * Auto-geocode on blur: typing a city name and leaving the field is enough
   * to set the trip's coordinates — no result picking required. The first
   * match wins; a miss shows a warning instead of silently staying in Berlin.
   */
  async function resolveDestOnBlur() {
    const q = destQuery.trim() || trip.destination
    if (!q || q === trip.destination) return
    setDestSearching(true)
    setDestWarning(null)
    try {
      const results = await searchPlaces(q, lang)
      if (results.length > 0) {
        const r = results[0]
        patch({ destination: r.name, lat: r.lat, lng: r.lng, zoom: 12 })
        setDestQuery(r.name)
        setToast(t('destResolved', { name: r.name }))
      } else {
        setDestWarning(t('destUnresolved', { name: q }))
      }
    } catch {
      setDestWarning(t('searchFailed'))
    } finally {
      setDestSearching(false)
    }
  }

  function pickDest(r: NominatimResult) {
    patch({ destination: r.name, lat: r.lat, lng: r.lng, zoom: 12 })
    setDestQuery(r.name)
    setDestResults([])
    setDestWarning(null)
  }

  const transports: Array<{ id: TransportMode; key: 'modeFoot' | 'modeBike' | 'modeTransit' | 'modeCar' }> = [
    { id: 'foot', key: 'modeFoot' },
    { id: 'bike', key: 'modeBike' },
    { id: 'transit', key: 'modeTransit' },
    { id: 'car', key: 'modeCar' },
  ]

  /** toggle a mode; at least one must stay selected */
  function toggleTransport(mode: TransportMode) {
    const current = trip.transport
    if (current.includes(mode)) {
      if (current.length === 1) return // never empty
      patch({ transport: current.filter((m) => m !== mode) })
    } else {
      patch({ transport: [...current, mode] })
    }
  }

  const complete = Boolean(trip.destination && trip.startDate && trip.endDate)

  return (
    <div className="setup">
      <div className="setup-wrap">
        <section className="setup-row">
          <div className="setup-label">
            <h2>{t('setupSecTrip')}</h2>
            <p>{t('setupSecTripHint')}</p>
          </div>
          <div className="setup-panel">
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
                onBlur={() => void resolveDestOnBlur()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') searchDest(destQuery)
                }}
              />
              <button type="button" className="link small" onClick={() => searchDest(destQuery)}>
                {t('searchBtn')}
              </button>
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
              {destWarning && <p className="small warning">{destWarning}</p>}
              <p className="small muted">{t('needsInternet')}</p>
            </div>
          </div>
        </section>

        <section className="setup-row">
          <div className="setup-label">
            <h2>{t('accomTitle')}</h2>
            <p>{t('accomHint')}</p>
          </div>
          <div className="setup-panel">
            <div className="field">
              <label htmlFor="accom">{t('accomTitle')}</label>
              <input
                id="accom"
                value={accomQuery || trip.accommodation?.name || ''}
                placeholder={t('destinationHint')}
                onChange={(e) => setAccomQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void searchAccom()
                }}
              />
              <button type="button" className="link small" onClick={() => void searchAccom()}>
                {t('searchBtn')}
              </button>
              {accomSearching && <p className="small muted">…</p>}
              {confirmFarAccom ? (
                <p className="small warning">
                  {t('farResultQuestion', {
                    place: confirmFarAccom.name,
                    km: resultDistanceKm(confirmFarAccom, trip).toFixed(0),
                    dest: trip.destination || t('destination'),
                  })}{' '}
                  <button className="btn btn-small" onClick={() => applyAccom(confirmFarAccom)}>
                    {t('farResultAddAnyway')}
                  </button>{' '}
                  <button className="btn btn-small" onClick={() => setConfirmFarAccom(null)}>
                    {t('cancel')}
                  </button>
                </p>
              ) : accomResults.length > 0 ? (
                <ul className="result-list">
                  {accomResults.map((r) => {
                    const km = resultDistanceKm(r, trip)
                    const far = km > FAR_RESULT_KM
                    return (
                      <li key={`${r.lat},${r.lng},${r.name}`}>
                        <button onClick={() => pickAccom(r)}>
                          <span>{r.name}</span>
                          <span className="small muted">
                            {r.lat.toFixed(3)}, {r.lng.toFixed(3)} · {km < 1 ? '<1' : km.toFixed(0)} km
                          </span>
                          {far && <span className="small warning">{t('farResultHint')}</span>}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : null}
              {trip.accommodation && (
                <button
                  type="button"
                  className="link small"
                  onClick={() => {
                    patch({ accommodation: undefined })
                    setAccomQuery('')
                  }}
                >
                  {t('accomRemove')}
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="setup-row">
          <div className="setup-label">
            <h2>{t('dates')}</h2>
            <p>{t('setupSecDatesHint')}</p>
          </div>
          <div className="setup-panel">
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
          </div>
        </section>

        <section className="setup-row">
          <div className="setup-label">
            <h2>{t('setupSecRhythm')}</h2>
            <p>{t('setupSecRhythmHint')}</p>
          </div>
          <div className="setup-panel">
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

            <div className="field-row">
              <div className="field">
                <label htmlFor="lunchMin">{t('lunchBreak')}</label>
                <NumberField
                  id="lunchMin"
                  min={0}
                  step={15}
                  emptyValue={0}
                  value={trip.lunchMin ?? 45}
                  onCommit={(v) => patch({ lunchMin: v ?? 0 })}
                />
              </div>
              <div className="field">
                <label htmlFor="coffeeMin">{t('coffeeBreak')}</label>
                <NumberField
                  id="coffeeMin"
                  min={0}
                  step={15}
                  emptyValue={0}
                  value={trip.coffeeBreakMin ?? 0}
                  onCommit={(v) => patch({ coffeeBreakMin: v ?? 0 })}
                />
              </div>
            </div>
            <p className="small muted">{t('breaksHint')}</p>
          </div>
        </section>

        <section className="setup-row">
          <div className="setup-label">
            <h2>{t('budgetTitle')}</h2>
            <p>
              {t('budgetHint')}
              {prefs?.typicalBudgetEur != null && trip.budgetEur == null && (
                <>
                  <br />
                  {t('budgetTypicalHint', { amount: prefs.typicalBudgetEur })}
                </>
              )}
            </p>
          </div>
          <div className="setup-panel">
            <div className="field">
              <label htmlFor="budget">{t('budgetTitle')}</label>
              <NumberField
                id="budget"
                min={0}
                step={10}
                placeholder="—"
                value={trip.budgetEur}
                onCommit={(v) => patch({ budgetEur: v })}
              />
            </div>
          </div>
        </section>

        <section className="setup-row">
          <div className="setup-label">
            <h2>{t('transport')}</h2>
            <p>{t('transportMultiHint')}</p>
          </div>
          <div className="setup-panel">
            <div className="segmented" role="group" aria-label={t('transport')}>
              {transports.map((tr) => (
                <button
                  key={tr.id}
                  role="checkbox"
                  aria-checked={trip.transport.includes(tr.id)}
                  className={trip.transport.includes(tr.id) ? 'active' : ''}
                  onClick={() => toggleTransport(tr.id)}
                >
                  {t(tr.key)}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="setup-row">
          <div className="setup-label">
            <h2>{t('restrictionsTitle')}</h2>
            <p>{t('restrictionsHint')}</p>
          </div>
          <div className="setup-panel">
            <div className="segmented" role="group" aria-label={t('restrictionsTitle')}>
              {(
                [
                  ['wheelchair', 'restrictWheelchair'],
                  ['slowPace', 'restrictSlow'],
                  ['quiet', 'restrictQuiet'],
                ] as Array<['wheelchair' | 'slowPace' | 'quiet', 'restrictWheelchair' | 'restrictSlow' | 'restrictQuiet']>
              ).map(([key, labelKey]) => (
                <button
                  key={key}
                  role="checkbox"
                  aria-checked={Boolean(trip.restrictions?.[key])}
                  className={trip.restrictions?.[key] ? 'active' : ''}
                  onClick={() =>
                    patch({
                      restrictions: {
                        wheelchair: key === 'wheelchair' ? !trip.restrictions?.wheelchair : Boolean(trip.restrictions?.wheelchair),
                        slowPace: key === 'slowPace' ? !trip.restrictions?.slowPace : Boolean(trip.restrictions?.slowPace),
                        quiet: key === 'quiet' ? !trip.restrictions?.quiet : Boolean(trip.restrictions?.quiet),
                      },
                    })
                  }
                >
                  {t(labelKey)}
                </button>
              ))}
            </div>
          </div>
        </section>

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
