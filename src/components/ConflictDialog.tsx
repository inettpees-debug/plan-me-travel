import { useStore } from '../store'
import { useT } from '../i18n'
import { removePoiFromTrip, updatePoiInTrip } from '../actions'
import { addDays } from '../utils/time'
import type { PlanResult, Trip, Unplaced } from '../types'

/**
 * What did not fit, why, and the levers to fix it. Each suggestion applies an
 * immediate mutation; "Rebuild" then reruns the planner.
 */
export default function ConflictDialog({
  trip,
  plan,
  onReplan,
  onDismiss,
}: {
  trip: Trip
  plan: PlanResult
  onReplan: () => void
  onDismiss: () => void
}) {
  const { t } = useT()
  const updateTrip = useStore((s) => s.updateTrip)
  const weather = useStore((s) => s.weatherError)

  function reasonText(u: Unplaced): string {
    switch (u.reason) {
      case 'day-full':
        return t('reasonDayFull')
      case 'weather':
        return t('reasonWeather', { detail: t('weatherRainy') })
      case 'night-window':
        return t('reasonNightWindow', { sunset: u.detail ?? '—' })
      case 'no-days':
        return t('reasonNoDays')
      case 'fixed-outside-window':
        return t('reasonFixedOutside')
      case 'fixed-overlap':
        return t('reasonFixedOverlap')
      case 'budget-over':
        return t('reasonBudgetOver', { amount: u.detail ?? '—' })
      case 'wheelchair':
        return t('reasonWheelchair')
      case 'quiet':
        return t('reasonQuiet')
      case 'pinned-outside':
        return t('reasonPinnedOutside')
    }
  }

  return (
    <section className="card conflict" aria-labelledby="conflict-title">
      <h2 id="conflict-title">{t('unplacedTitle', { n: plan.unplaced.length })}</h2>
      {weather && <p className="small muted">{t('weatherUnavailable')}</p>}
      <p className="small muted">{t('unplacedHint')}</p>
      <ul className="conflict-list">
        {plan.unplaced.map((u) => {
          const poi = trip.pois[u.poiIdx]
          if (!poi) return null
          return (
            <li key={u.poiId}>
              <div className="conflict-head">
                <span>{poi.name}</span>
                <span className="small muted">· {reasonText(u)}</span>
              </div>
              <div className="conflict-actions">
                <button
                  className="btn btn-small"
                  onClick={() => removePoiFromTrip(trip.id, u.poiId)}
                >
                  {t('fixDrop')}
                </button>
                <button
                  className="btn btn-small"
                  onClick={() =>
                    updatePoiInTrip(trip.id, u.poiId, {
                      durationMin: Math.max(15, poi.durationMin - 30),
                    })
                  }
                >
                  {t('fixShorter')}
                </button>
                <button
                  className="btn btn-small"
                  onClick={() => updateTrip(trip.id, { dayEnd: '22:00' })}
                >
                  {t('fixExtendDay')}
                </button>
                <button
                  className="btn btn-small"
                  onClick={() => updateTrip(trip.id, { endDate: addDays(trip.endDate, 1) })}
                >
                  {t('fixAddDay')}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="conflict-foot">
        <button className="btn btn-primary" onClick={onReplan}>
          {t('replanAfter')}
        </button>
        <button className="link" onClick={onDismiss}>
          {t('dismiss')}
        </button>
      </div>
    </section>
  )
}
