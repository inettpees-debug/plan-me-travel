import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store'
import { useT } from '../i18n'
import { generatePlan } from '../planner/orchestrate'
import { categoryLabelKey } from '../planner/categories'
import { busyWindowLabel } from '../planner/crowds'
import { dayPassAdvice } from '../planner/advice'
import { fetchTransitConnection, type TransitConnection } from '../api/transit'
import { localISOWithOffset } from '../utils/time'
import { budgetSummary } from '../planner/budget'
import MapView from './MapView'
import WeatherBadge from './WeatherBadge'
import ConflictDialog from './ConflictDialog'
import { downloadIcs, downloadJson } from '../export/ics'
import { buildPlanText, mailtoUrl, weatherLine } from '../export/share'
import BoardingPass from '../export/boardingPass'
import type { PlannedDay, Trip } from '../types'

export default function PlanView({ trip }: { trip: Trip }) {
  const { t, lang } = useT()
  const plan = useStore((s) => s.plan)
  const planning = useStore((s) => s.planning)
  const weatherError = useStore((s) => s.weatherError)
  const setToast = useStore((s) => s.setToast)
  const [activeDay, setActiveDay] = useState(0)
  const [conflictOpen, setConflictOpen] = useState(true)
  const [passOpen, setPassOpen] = useState(false)

  // (re)build the plan when opening the view without one
  useEffect(() => {
    if (!plan && trip.pois.length > 0 && !planning) {
      generatePlan().catch(() => setToast(t('errorGeneric')))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, trip.pois.length, planning])

  useEffect(() => {
    if (activeDay >= (plan?.days.length ?? 0)) setActiveDay(0)
  }, [plan, activeDay])

  const day = plan?.days[activeDay]

  const planText = useMemo(
    () => (plan ? buildPlanText(trip, plan, t, lang) : ''),
    [plan, trip, t, lang],
  )

  async function rebuild() {
    try {
      await generatePlan()
      setConflictOpen(true)
    } catch {
      setToast(t('errorGeneric'))
    }
  }

  function copyPlan() {
    navigator.clipboard?.writeText(planText).then(() => setToast(t('copied')))
  }

  const showConflict = plan && plan.unplaced.length > 0 && conflictOpen
  const budget = useMemo(
    () => (plan ? budgetSummary(trip, plan) : null),
    [plan, trip],
  )

  return (
    <div className="plan-view">
      <div className="plan-main">
        {weatherError && <p className="notice small">{t('weatherUnavailable')}</p>}

        {plan == null ? (
          <div className="card empty-plan">
            <p className="muted">{trip.pois.length === 0 ? t('poisEmpty') : t('noPlanYet')}</p>
            <button className="btn btn-primary" disabled={planning || trip.pois.length === 0} onClick={rebuild}>
              {planning ? t('planning') : t('planAction')}
            </button>
          </div>
        ) : (
          <>
            {budget && budget.totalEur > 0 && (
              <div className={`card budget-line${budget.overBudgetEur > 0 ? ' over' : ''}`}>
                <span>
                  {t('costsTotal')}: <strong>{fmtEur(budget.totalEur)}</strong>
                </span>
                <span className="small muted">
                  {t('costsTransit')} {fmtEur(budget.transitEur)} · {t('costsEntries')}{' '}
                  {fmtEur(budget.stopsEur)}
                </span>
                {budget.budgetEur != null && (
                  <span className={`small ${budget.overBudgetEur > 0 ? 'warning' : 'muted'}`}>
                    {t('budgetTitle')}: {fmtEur(budget.budgetEur)}
                    {budget.overBudgetEur > 0 &&
                      ` · ${fmtEur(budget.overBudgetEur)} ${t('costsOverBudget')}`}
                  </span>
                )}
              </div>
            )}

            <div className="day-tabs" role="tablist">
              {plan.days.map((d, i) => (
                <button
                  key={d.date}
                  role="tab"
                  aria-selected={i === activeDay}
                  className={i === activeDay ? 'active' : ''}
                  onClick={() => setActiveDay(i)}
                >
                  <span>
                    {t('day')} {i + 1}
                  </span>
                  <WeatherBadge w={d.weather} />
                </button>
              ))}
            </div>

            {day && (
              <>
                <DayTimeline trip={trip} day={day} dayIndex={activeDay} lang={lang} />
                <TransitAdviceCard trip={trip} day={day} />
              </>
            )}

            {showConflict && (
              <ConflictDialog
                trip={trip}
                plan={plan}
                onReplan={() => {
                  setConflictOpen(true)
                  void rebuild()
                }}
                onDismiss={() => setConflictOpen(false)}
              />
            )}
          </>
        )}
      </div>

      <div className="plan-side">
        <div className="export-panel card">
          <h2>{t('exportTitle')}</h2>
          <div className="export-actions">
            <button
              className="btn"
              disabled={!plan}
              onClick={() => plan && downloadIcs(trip, plan, t)}
            >
              {t('downloadIcs')}
            </button>
            <button className="btn" onClick={() => window.print()}>
              {t('printPlan')}
            </button>
            <button
              className="btn btn-primary no-print"
              disabled={!plan}
              onClick={() => setPassOpen(true)}
            >
              {t('boardingPass')}
            </button>
            <button className="btn" onClick={() => downloadJson(trip)}>
              {t('downloadJson')}
            </button>
            <a
              className="btn"
              href={plan ? mailtoUrl(t('planSubject', { name: trip.name || trip.destination }), planText) : '#'}
            >
              {t('emailPlan')}
            </a>
            <button className="btn" disabled={!plan} onClick={copyPlan}>
              {t('copyPlan')}
            </button>
          </div>
          <p className="small muted">{t('emailNote')}</p>
        </div>
      <MapView trip={trip} plan={plan} activeDay={activeDay} />
      </div>
      {plan && passOpen && (
        <BoardingPass trip={trip} plan={plan} onClose={() => setPassOpen(false)} />
      )}
    </div>
  )
}

function DayTimeline({
  trip,
  day,
  dayIndex,
  lang,
}: {
  trip: Trip
  day: PlannedDay
  dayIndex: number
  lang: string
}) {
  const { t } = useT()
  const stops = useMemo(
    () => [...day.stops].sort((a, b) => a.start.localeCompare(b.start)),
    [day.stops],
  )
  const wLine = weatherLine(day.weather, t, lang)

  // Real timetable connections for this day's legs (VBB via transport.rest;
  // sequential + cached to be gentle with the community server). Legs keep
  // the planner's estimate whenever no connection is found.
  const connections = useTransitConnections(trip, day)

  // one merged, chronological stream: stops and breaks by start time
  const items: Array<
    | { kind: 'stop'; start: string; stop: (typeof stops)[number]; index: number }
    | { kind: 'break'; start: string; label: string }
  > = [
    ...stops.map((stop, index) => ({ kind: 'stop' as const, start: stop.start, stop, index })),
    ...day.breaks.map((b) => ({
      kind: 'break' as const,
      start: b.start,
      label:
        b.kind === 'lunch'
          ? t('lunchBreak')
          : `${t('coffeeBreak')} (${b.minutes})`,
    })),
  ].sort((a, b) => a.start.localeCompare(b.start))

  return (
    <section className="card day-card">
      <header className="day-head">
        <h2>
          {t('day')} {dayIndex + 1} · {day.date}
        </h2>
        <span className="small muted">{wLine}</span>
        {day.weather.sunset && (
          <span className="small muted">
            {t('sunset')} {day.weather.sunset}
          </span>
        )}
        <span className="small muted">
          {t('freeTime')}: {day.freeMinutes} {t('minutes')}
        </span>
        {hasRealConnection(connections) && (
          <span className="small muted real-transit-flag">{t('transitRealNote')}</span>
        )}
      </header>
      <ol className="timeline">
        {items.map((item) => {
          if (item.kind === 'break') {
            return (
              <li key={`break-${item.start}-${item.label}`} className="timeline-item lunch">
                <div className="stop">
                  <span className="stop-time mono">{item.start}</span>
                  <span className="stop-name muted">{item.label}</span>
                </div>
              </li>
            )
          }
          const stop = item.stop
          const poi = trip.pois[stop.poiIdx]
          if (!poi) return null
          const leg = day.legs.find((l) => l.toIdx === stop.poiIdx)
          const busyWindow = busyWindowLabel(poi.category, lang)
          return (
            <li
              key={stop.poiId}
              className={`timeline-item${stop.night ? ' night' : ''}${stop.fixed ? ' fixed' : ''}`}
            >
              {leg && (
                <div className="leg small muted">
                  {connections[stop.poiIdx] ? (
                    t('transitReal', {
                      mode: modeLabel(t, trip.transport),
                      dep: connections[stop.poiIdx]!.dep,
                      lines: connections[stop.poiIdx]!.lines.join(' · ') || '—',
                      min: connections[stop.poiIdx]!.minutes,
                    })
                  ) : (
                    t('transitLeg', {
                      mode: modeLabel(t, trip.transport),
                      min: leg.minutes,
                      km: leg.distanceKm,
                    })
                  )}
                </div>
              )}
              <div className="stop">
                <span className="stop-index mono">{item.index + 1}</span>
                <span className="stop-time mono">
                  {stop.start}–{stop.end}
                </span>
                <span className="stop-name">
                  {poi.name}
                  <span className="small muted"> {t(categoryLabelKey(poi.category))}</span>
                </span>
                {stop.busy && busyWindow && (
                  <span
                    className="busy-pill"
                    title={t('busyWarning', {
                      window: `${busyWindow.weekday ?? ''} ${busyWindow.hours}`.trim(),
                    })}
                  >
                    {t('busyWarning', {
                      window: `${busyWindow.weekday ?? ''} ${busyWindow.hours}`.trim(),
                    })}
                  </span>
                )}
                {stop.night && <span className="night-pill">{t('nightStop')}</span>}
                {stop.fixed && <span className="fixed-pill">{t('fixedBadge')}</span>}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function modeLabel(t: ReturnType<typeof useT>['t'], mode: string): string {
  switch (mode) {
    case 'foot':
      return t('modeFoot')
    case 'bike':
      return t('modeBike')
    case 'transit':
      return t('modeTransit')
    default:
      return t('modeCar')
  }
}

/**
 * Real connections for each leg ending at a stop (keyed by the leg's target
 * poiIdx). Only active in transit mode; fetches run sequentially and the
 * cache in api/transit.ts deduplicates across day switches.
 */
function useTransitConnections(
  trip: Trip,
  day: PlannedDay,
): Record<number, TransitConnection> {
  const [connections, setConnections] = useState<Record<number, TransitConnection>>({})

  useEffect(() => {
    let cancelled = false
    setConnections({})
    if (trip.transport !== 'transit' || day.legs.length === 0) return

    async function run() {
      const tz = trip.tzOffsetSec ?? 3600 // fall back to Central Europe
      const stopsByPoiIdx = new Map(day.stops.map((s) => [s.poiIdx, s]))
      for (const leg of day.legs) {
        const from = trip.pois[leg.fromIdx]
        const to = trip.pois[leg.toIdx]
        const depStop = stopsByPoiIdx.get(leg.fromIdx)
        if (!from || !to || !depStop) continue
        const depISO = localISOWithOffset(day.date, depStop.end, tz)
        const conn = await fetchTransitConnection(from, to, depISO)
        if (cancelled) return
        if (conn) {
          setConnections((prev) => ({ ...prev, [leg.toIdx]: conn }))
        }
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [trip, day])

  return connections
}

function hasRealConnection(connections: Record<number, TransitConnection>): boolean {
  return Object.keys(connections).length > 0
}

function TransitAdviceCard({ trip, day }: { trip: Trip; day: PlannedDay }) {
  const { t } = useT()
  const advice = dayPassAdvice(trip, day)
  if (advice.rides === 0) return null
  return (
    <section className="card advice-card">
      <h2>{t('transitAdvice')}</h2>
      <p>
        {advice.recommended
          ? t('dayPassAdvice', {
              rides: advice.rides,
              price: `ca. ${fmtEur(advice.dayPassEur ?? 0)}`,
              n: advice.rides,
              single: fmtEur(advice.singleEur),
            })
          : t('dayPassNeutral', { rides: advice.rides })}
      </p>
      {advice.authority && (
        <p className="small muted">
          {t('transitProvider', { name: advice.authority.name })}{' '}
          <a href={advice.authority.url} target="_blank" rel="noreferrer">
            {t('openSite')} ↗
          </a>
        </p>
      )}
      {!advice.authority && <p className="small muted">{t('transitGeneric')}</p>}
    </section>
  )
}

function fmtEur(v: number): string {
  return v.toFixed(2).replace('.', ',') + ' €'
}
