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
import { updatePoiInTrip } from '../actions'
import MapView from './MapView'
import WeatherBadge from './WeatherBadge'
import ConflictDialog from './ConflictDialog'
import NumberField from './NumberField'
import { buildPlanText, mailtoUrl, weatherLine } from '../export/share'
import type { PlannedDay, Trip } from '../types'

export default function PlanView({ trip }: { trip: Trip }) {
  const { t, lang } = useT()
  const plan = useStore((s) => s.plan)
  const planning = useStore((s) => s.planning)
  const weatherError = useStore((s) => s.weatherError)
  const setToast = useStore((s) => s.setToast)
  const [activeDay, setActiveDay] = useState(0)
  const [conflictOpen, setConflictOpen] = useState(true)
  /** collapsed days, keyed by date (survives rebuilds) */
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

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

  function toggleDayCollapse(date: string) {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(date)) next.delete(date)
      else next.add(date)
      return next
    })
  }

  const allCollapsed =
    plan != null && plan.days.length > 0 && plan.days.every((d) => collapsed.has(d.date))

  function toggleAllDays() {
    if (!plan) return
    setCollapsed(allCollapsed ? new Set() : new Set(plan.days.map((d) => d.date)))
  }

  // ---- moving stops around: pins survive every rebuild ----

  /** Move one position up/down inside the day: both stops get a pinnedOrder. */
  function moveWithinDay(day: PlannedDay, pos: number, dir: -1 | 1) {
    const sorted = [...day.stops].sort((a, b) => a.start.localeCompare(b.start))
    const stop = sorted[pos]
    const target = sorted[pos + dir]
    if (!stop || !target) return
    updatePoiInTrip(trip.id, stop.poiId, { pinnedOrder: pos + 1 + dir })
    updatePoiInTrip(trip.id, target.poiId, { pinnedOrder: pos + 1 })
  }

  /** Move to the previous/next day: the stop gets that day pinned. */
  function moveToDay(dayIndex: number, day: PlannedDay, pos: number, dir: -1 | 1) {
    const targetDate = plan?.days[dayIndex + dir]?.date
    const sorted = [...day.stops].sort((a, b) => a.start.localeCompare(b.start))
    const stop = sorted[pos]
    if (!targetDate || !stop) return
    updatePoiInTrip(trip.id, stop.poiId, { pinnedDay: targetDate })
  }

  /** Drop the manual day/position pins (fixed times stay untouched). */
  function unpinStop(poiId: string) {
    updatePoiInTrip(trip.id, poiId, { pinnedDay: undefined, pinnedOrder: undefined })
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

            <div className="plan-days-toolbar no-print">
              <button className="link small" onClick={toggleAllDays}>
                {allCollapsed ? t('expandAll') : t('collapseAll')}
              </button>
            </div>

            {plan.days.map((day, i) => (
              <DayTimeline
                key={day.date}
                trip={trip}
                day={day}
                dayIndex={i}
                totalDays={plan.days.length}
                lang={lang}
                collapsed={collapsed.has(day.date)}
                isActive={i === activeDay}
                onToggle={() => {
                  setActiveDay(i)
                  toggleDayCollapse(day.date)
                }}
                onMoveWithin={moveWithinDay}
                onMoveToDay={moveToDay}
                onUnpin={unpinStop}
              />
            ))}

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
            <a
              className="btn btn-primary"
              href={plan ? mailtoUrl(t('planSubject', { name: trip.name || trip.destination }), planText) : '#'}
            >
              {t('emailPlan')}
            </a>
          </div>
          <p className="small muted">{t('emailNote')}</p>
        </div>
      <MapView trip={trip} plan={plan} activeDay={activeDay} />
      </div>
    </div>
  )
}

function DayTimeline({
  trip,
  day,
  dayIndex,
  totalDays,
  lang,
  collapsed,
  isActive,
  onToggle,
  onMoveWithin,
  onMoveToDay,
  onUnpin,
}: {
  trip: Trip
  day: PlannedDay
  dayIndex: number
  totalDays: number
  lang: string
  collapsed: boolean
  isActive: boolean
  onToggle: () => void
  onMoveWithin: (day: PlannedDay, pos: number, dir: -1 | 1) => void
  onMoveToDay: (dayIndex: number, day: PlannedDay, pos: number, dir: -1 | 1) => void
  onUnpin: (poiId: string) => void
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
    <section className={`card day-card${isActive ? ' day-active' : ''}`}>
      <header className="day-head day-toggle" onClick={onToggle} role="button" tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onToggle()
        }}
        aria-expanded={!collapsed}
      >
        <h2>
          {t('day')} {dayIndex + 1} · {day.date}
        </h2>
        <WeatherBadge w={day.weather} />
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
        <span className="chev small muted" aria-hidden="true">
          {collapsed ? '▸' : '▾'}
        </span>
      </header>
      {!collapsed && (
        <>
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
                          mode: modeLabel(t, leg.mode),
                          dep: connections[stop.poiIdx]!.dep,
                          lines: connections[stop.poiIdx]!.lines.join(' · ') || '—',
                          min: connections[stop.poiIdx]!.minutes,
                        })
                      ) : (
                        t('transitLeg', {
                          mode: modeLabel(t, leg.mode),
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
                    {stop.pinned && <span className="pinned-pill">{t('pinnedBadge')}</span>}
                    <div className="stop-actions no-print">
                      <button
                        className="btn btn-small"
                        title={t('moveUp')}
                        aria-label={t('moveUp')}
                        disabled={item.index === 0}
                        onClick={() => onMoveWithin(day, item.index, -1)}
                      >
                        ↑
                      </button>
                      <button
                        className="btn btn-small"
                        title={t('moveDown')}
                        aria-label={t('moveDown')}
                        disabled={item.index === stops.length - 1}
                        onClick={() => onMoveWithin(day, item.index, 1)}
                      >
                        ↓
                      </button>
                      <button
                        className="btn btn-small"
                        title={t('moveToPrevDay')}
                        aria-label={t('moveToPrevDay')}
                        disabled={dayIndex === 0}
                        onClick={() => onMoveToDay(dayIndex, day, item.index, -1)}
                      >
                        ◀
                      </button>
                      <button
                        className="btn btn-small"
                        title={t('moveToNextDay')}
                        aria-label={t('moveToNextDay')}
                        disabled={dayIndex === totalDays - 1}
                        onClick={() => onMoveToDay(dayIndex, day, item.index, 1)}
                      >
                        ▶
                      </button>
                      <NumberField
                        className="stop-duration"
                        min={15}
                        step={15}
                        emptyValue={15}
                        ariaLabel={t('duration')}
                        value={poi.durationMin}
                        onCommit={(v) =>
                          updatePoiInTrip(trip.id, stop.poiId, { durationMin: v ?? 15 })
                        }
                      />
                      <input
                        className="stop-fixed-time"
                        type="time"
                        aria-label={t('fixedTime')}
                        value={poi.fixedStart ?? ''}
                        onChange={(e) =>
                          updatePoiInTrip(trip.id, stop.poiId, {
                            fixedStart: e.target.value || undefined,
                          })
                        }
                      />
                      {(poi.pinnedDay != null || poi.pinnedOrder != null) && (
                        <button
                          className="btn btn-small"
                          title={t('unpinStop')}
                          aria-label={t('unpinStop')}
                          onClick={() => onUnpin(stop.poiId)}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
          <TransitAdviceCard trip={trip} day={day} />
        </>
      )}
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
 * Real connections for each transit leg ending at a stop (keyed by the leg's
 * target poiIdx). Only active when transit is among the selected modes;
 * fetches run sequentially and the cache in api/transit.ts deduplicates
 * across day switches.
 */
function useTransitConnections(
  trip: Trip,
  day: PlannedDay,
): Record<number, TransitConnection> {
  const [connections, setConnections] = useState<Record<number, TransitConnection>>({})

  useEffect(() => {
    let cancelled = false
    setConnections({})
    if (!trip.transport.includes('transit') || day.legs.length === 0) return

    async function run() {
      const tz = trip.tzOffsetSec ?? 3600 // fall back to Central Europe
      const stopsByPoiIdx = new Map(day.stops.map((s) => [s.poiIdx, s]))
      for (const leg of day.legs) {
        if (leg.mode !== 'transit') continue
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
