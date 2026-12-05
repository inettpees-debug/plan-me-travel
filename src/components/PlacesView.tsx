import { useState } from 'react'
import { useStore } from '../store'
import { useT } from '../i18n'
import { CATEGORIES, categoryLabelKey, DEFAULT_DURATION } from '../planner/categories'
import { removePoiFromTrip, updatePoiInTrip } from '../actions'
import MapView from './MapView'
import type { Category, Priority, Trip } from '../types'

export default function PlacesView({ trip }: { trip: Trip }) {
  const { t } = useT()
  const plan = useStore((s) => s.plan)
  const setView = useStore((s) => s.setView)
  const [activeDay, setActiveDay] = useState(0)

  return (
    <div className="places">
      <MapView trip={trip} plan={plan} activeDay={activeDay} />
      <div className="panel">
        <div className="panel-head">
          <h2>{t('poisTitle')}</h2>
          <span className="small muted">{t('poiCount', { n: trip.pois.length })}</span>
        </div>

        {plan && plan.days.length > 0 && (
          <div className="day-tabs compact">
            {plan.days.map((d, i) => (
              <button
                key={d.date}
                className={i === activeDay ? 'active' : ''}
                onClick={() => setActiveDay(i)}
              >
                {t('day')} {i + 1}
              </button>
            ))}
          </div>
        )}

        {trip.pois.length === 0 ? (
          <p className="muted poisEmpty">{t('poisEmpty')}</p>
        ) : (
          <ul className="poi-list">
            {trip.pois.map((poi) => (
              <li key={poi.id} className="poi-row">
                <div className="poi-main">
                  <input
                    className="poi-name"
                    value={poi.name}
                    onChange={(e) => updatePoiInTrip(trip.id, poi.id, { name: e.target.value })}
                    aria-label={t('tripName')}
                  />
                  <div className="poi-controls">
                    <label className="visually-hidden" htmlFor={`cat-${poi.id}`}>
                      {t('category')}
                    </label>
                    <select
                      id={`cat-${poi.id}`}
                      value={poi.category}
                      onChange={(e) => {
                        const cat = e.target.value as Category
                        updatePoiInTrip(trip.id, poi.id, {
                          category: cat,
                          durationMin: DEFAULT_DURATION[cat],
                        })
                      }}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {t(categoryLabelKey(c))}
                        </option>
                      ))}
                    </select>
                    <label className="visually-hidden" htmlFor={`dur-${poi.id}`}>
                      {t('duration')}
                    </label>
                    <input
                      id={`dur-${poi.id}`}
                      className="poi-duration"
                      type="number"
                      min={15}
                      step={15}
                      value={poi.durationMin}
                      onChange={(e) =>
                        updatePoiInTrip(trip.id, poi.id, {
                          durationMin: Math.max(15, Number(e.target.value) || 15),
                        })
                      }
                    />
                    <span className="small muted">{t('minutes')}</span>
                    <div className="segmented mini" role="radiogroup" aria-label={t('priority')}>
                      {(['must', 'nice', 'optional'] as Priority[]).map((p) => (
                        <button
                          key={p}
                          role="radio"
                          aria-checked={poi.priority === p}
                          className={poi.priority === p ? 'active' : ''}
                          onClick={() => updatePoiInTrip(trip.id, poi.id, { priority: p })}
                        >
                          {p === 'must' ? t('prioMust') : p === 'nice' ? t('prioNice') : t('prioOptional')}
                        </button>
                      ))}
                    </div>
                    <label className="small muted" htmlFor={`fx-${poi.id}`}>
                      {t('fixedTime')}
                    </label>
                    <input
                      id={`fx-${poi.id}`}
                      className="poi-fixed-time"
                      type="time"
                      value={poi.fixedStart ?? ''}
                      onChange={(e) =>
                        updatePoiInTrip(trip.id, poi.id, {
                          fixedStart: e.target.value || undefined,
                        })
                      }
                    />
                    <label className="small muted" htmlFor={`fd-${poi.id}`}>
                      {t('fixedDate')}
                    </label>
                    <input
                      id={`fd-${poi.id}`}
                      className="poi-fixed-date"
                      type="date"
                      min={trip.startDate}
                      max={trip.endDate}
                      value={poi.fixedDate ?? ''}
                      onChange={(e) =>
                        updatePoiInTrip(trip.id, poi.id, {
                          fixedDate: e.target.value || undefined,
                        })
                      }
                    />
                    <label className="small muted" htmlFor={`cost-${poi.id}`}>
                      {t('costField')}
                    </label>
                    <input
                      id={`cost-${poi.id}`}
                      className="poi-cost"
                      type="number"
                      min={0}
                      step={1}
                      value={poi.costEur ?? ''}
                      placeholder="—"
                      onChange={(e) =>
                        updatePoiInTrip(trip.id, poi.id, {
                          costEur:
                            e.target.value === '' ? undefined : Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                    />
                    <button
                      className="link danger"
                      onClick={() => removePoiFromTrip(trip.id, poi.id)}
                      aria-label={t('remove')}
                    >
                      {t('remove')}
                    </button>
                  </div>
                </div>
                {poi.name === t('locating') && <span className="small muted">{t('locating')}</span>}
              </li>
            ))}
          </ul>
        )}

        <div className="panel-foot">
          <button className="btn btn-primary" onClick={() => setView('plan')}>
            {plan ? t('replan') : t('planAction')} →
          </button>
        </div>
      </div>
    </div>
  )
}
