// The planner: assigns places to days (weather, clustering, capacity),
// then builds each day's timeline with fixed events as the chronological
// backbone — free places fill the gaps around them, breaks (lunch/coffee)
// land in their natural windows, and night activities wait for sunset.

import type {
  PlanResult,
  PlannedBreak,
  PlannedDay,
  PlannedStop,
  Poi,
  TransitLeg,
  Trip,
  Unplaced,
  WeatherDay,
} from '../types'
import { dateRange, hhmmToMinutes, minutesToHHMM, weekdayOf } from '../utils/time'
import { classifyAll, isOutdoor, weatherPenalty } from './weather'
import { BUSY_THRESHOLD, crowdLevel, isNightCategory } from './crowds'
import { nearestNeighbour, twoOpt } from './sequence'
import { estimateMinutes, haversineKm } from '../api/osrm'

interface PaceProfile {
  durationFactor: number
  perLegBuffer: number
}

function paceProfile(trip: Trip): PaceProfile {
  // slow pace travels like a relaxed one, whatever the base tempo says
  if (trip.restrictions?.slowPace) return { durationFactor: 1.15, perLegBuffer: 10 }
  switch (trip.pace) {
    case 'relaxed':
      return { durationFactor: 1.15, perLegBuffer: 10 }
    case 'intense':
      return { durationFactor: 0.85, perLegBuffer: 0 }
    default:
      return { durationFactor: 1, perLegBuffer: 0 }
  }
}

function priorityRank(trip: Trip, poiIdx: number): number {
  const p = trip.pois[poiIdx].priority
  return p === 'must' ? 0 : p === 'nice' ? 1 : 2
}

/** How weather-sensitive a place is — parks first when days are contested. */
function maxWeatherPenalty(poi: Poi): number {
  const kinds: WeatherDay['kind'][] = ['nice', 'cloudy', 'rainy']
  return Math.max(...kinds.map((k) => weatherPenalty(poi.category, k)))
}

const LUNCH_WINDOW: [number, number] = [720, 870] // 12:00–14:30
const COFFEE_WINDOW: [number, number] = [900, 1020] // 15:00–17:00
const EST_TRAVEL = 20 // rough per-stop travel reserve during assignment

/**
 * Build the full plan. Pure given (trip, weather, matrix) — no network here.
 */
export function buildPlan(
  trip: Trip,
  rawWeather: WeatherDay[],
  matrix: {
    modes: Trip['transport']
    n: number
    minutes(i: number, j: number): number
    distanceKm(i: number, j: number): number
    legMode(i: number, j: number): Trip['transport'][number]
    estimated: boolean
  },
): PlanResult {
  const weather = classifyAll(rawWeather)
  const dates = dateRange(trip.startDate, trip.endDate)
  const weatherByDate = new Map(weather.map((w) => [w.date, w]))
  const pace = paceProfile(trip)
  const dayStartMin = hhmmToMinutes(trip.dayStart)
  const dayEndMin = hhmmToMinutes(trip.dayEnd)
  const lunchMin = trip.lunchMin ?? 45
  const coffeeMin = trip.coffeeBreakMin ?? 0
  const pois = trip.pois

  const unplaced: Unplaced[] = []
  if (dates.length === 0) {
    pois.forEach((_, poiIdx) =>
      unplaced.push({ poiIdx, poiId: pois[poiIdx].id, reason: 'no-days' }),
    )
    return { days: [], unplaced, matrix, createdAt: Date.now() }
  }

  // -------- 1. day context --------
  interface DayCtx {
    date: string
    weather: WeatherDay
    sunsetMin: number | null
    windowMin: number
    assigned: number[]
    loadMin: number
  }
  const dayCtx: DayCtx[] = dates.map((date) => {
    const w = weatherByDate.get(date) ?? unknownDay(date)
    return {
      date,
      weather: w,
      sunsetMin: w.sunset ? hhmmToMinutes(w.sunset) : null,
      windowMin: dayEndMin - dayStartMin,
      assigned: [],
      loadMin: 0,
    }
  })

  // -------- 2. assignment order: fixed events first, then priority/weather --------
  const order = pois
    .map((_, i) => i)
    .sort((a, b) => {
      const fixedA = pois[a].fixedStart ? 0 : 1
      const fixedB = pois[b].fixedStart ? 0 : 1
      if (fixedA !== fixedB) return fixedA - fixedB
      const ra = priorityRank(trip, a)
      const rb = priorityRank(trip, b)
      if (ra !== rb) return ra - rb
      const pickA = maxWeatherPenalty(pois[a])
      const pickB = maxWeatherPenalty(pois[b])
      if (pickA !== pickB) return pickB - pickA
      return pois[b].durationMin - pois[a].durationMin
    })

  for (const poiIdx of order) {
    const poi = pois[poiIdx]
    const dur = Math.round(poi.durationMin * pace.durationFactor)
    const night = isNightCategory(poi.category)

    // restrictions exclude places for every day alike — honest conflicts,
    // never silent drops (unknown wheelchair data stays allowed: OSM's
    // coverage is spotty and a wrong exclusion is worse than a gap)
    if (trip.restrictions?.wheelchair && poi.wheelchair === 'no') {
      unplaced.push({ poiIdx, poiId: poi.id, reason: 'wheelchair' })
      continue
    }
    if (trip.restrictions?.quiet && night) {
      unplaced.push({ poiIdx, poiId: poi.id, reason: 'quiet' })
      continue
    }

    // a pinned day outside the travel range can never fit — honest conflict
    // (the plan view only offers real days, but imports can carry stale pins)
    if (poi.pinnedDay && !dates.includes(poi.pinnedDay)) {
      unplaced.push({ poiIdx, poiId: poi.id, reason: 'pinned-outside' })
      continue
    }

    const fixedStartMin = poi.fixedStart ? hhmmToMinutes(poi.fixedStart) : null
    const breaksReserve = lunchMin + (lunchMin > 0 && coffeeMin > 0 ? coffeeMin : 0)

    let bestDay = -1
    let bestScore = Infinity
    let blockedByWeather = false
    let blockedFixedWindow = false

    for (let d = 0; d < dayCtx.length; d++) {
      const ctx = dayCtx[d]
      // a fixed or pinned date pins the event to exactly that day
      if ((poi.fixedDate || poi.pinnedDay) && ctx.date !== (poi.fixedDate ?? poi.pinnedDay)) continue
      const kind = ctx.weather.kind
      if (isOutdoor(poi.category) && kind === 'rainy') {
        blockedByWeather = true
        continue
      }
      // fixed events must fit inside the day window at their anchor time
      if (fixedStartMin != null) {
        if (fixedStartMin < dayStartMin || fixedStartMin + dur > dayEndMin) {
          blockedFixedWindow = true
          continue
        }
      }
      if (night) {
        if (ctx.sunsetMin == null) continue
        if (ctx.sunsetMin + dur > dayEndMin) continue
      }
      const remaining =
        ctx.windowMin - ctx.loadMin - (ctx.assigned.length >= 1 ? breaksReserve : 0)
      if (dur + EST_TRAVEL > remaining) continue
      if (weatherPenalty(poi.category, kind) >= 100) continue

      // clustering: same area on the same day instead of crossing town daily.
      // Joining a day costs half the average travel minutes to its places —
      // cheaper than anchoring a new day at the accommodation (or city centre
      // when no accommodation is set) when the place fits the area.
      let geoPenalty: number
      if (ctx.assigned.length === 0) {
        const anchor = trip.accommodation ?? { lat: trip.lat, lng: trip.lng }
        geoPenalty = estimateMinutes(haversineKm(poi, anchor), matrix.modes[0]) * 0.5
      } else {
        const avg =
          ctx.assigned.reduce((sum, o) => sum + matrix.minutes(poiIdx, o), 0) /
          ctx.assigned.length
        geoPenalty = Math.min(30, avg * 0.5)
      }
      const score =
        weatherPenalty(poi.category, kind) * 2 + geoPenalty + ctx.loadMin / 90
      if (score < bestScore) {
        bestScore = score
        bestDay = d
      }
    }

    if (bestDay === -1) {
      if (fixedStartMin != null && blockedFixedWindow) {
        unplaced.push({ poiIdx, poiId: poi.id, reason: 'fixed-outside-window' })
      } else if (night) {
        const sunsets = dayCtx
          .map((c) => c.sunsetMin)
          .filter((s): s is number => s != null)
        unplaced.push({
          poiIdx,
          poiId: poi.id,
          reason: 'night-window',
          detail: sunsets.length ? minutesToHHMM(Math.min(...sunsets)) : undefined,
        })
      } else if (blockedByWeather) {
        unplaced.push({ poiIdx, poiId: poi.id, reason: 'weather', detail: 'rain' })
      } else {
        unplaced.push({ poiIdx, poiId: poi.id, reason: 'day-full' })
      }
      continue
    }
    const ctx = dayCtx[bestDay]
    ctx.assigned.push(poiIdx)
    ctx.loadMin += dur + EST_TRAVEL
  }

  // -------- 3. timeline per day --------
  const days: PlannedDay[] = dayCtx.map((ctx) => {
    const timeline = buildDayTimeline(ctx.assigned, {
      weekday: weekdayOf(ctx.date),
      sunsetMin: ctx.sunsetMin,
      dayStartMin,
      dayEndMin,
      pace,
      lunchMin,
      coffeeMin,
      home: trip.accommodation ?? null,
      matrix,
      pois,
    })
    // assigned places that did not fit any window are honest conflicts,
    // never silent losses: overlapping fixed events get their own reason
    for (const poiIdx of timeline.skipped) {
      ctx.assigned = ctx.assigned.filter((i) => i !== poiIdx)
      const isNight = isNightCategory(pois[poiIdx].category)
      const reason = pois[poiIdx].fixedStart
        ? 'fixed-overlap'
        : isNight
          ? 'night-window'
          : 'day-full'
      unplaced.push({
        poiIdx,
        poiId: pois[poiIdx].id,
        reason,
        detail: reason === 'night-window' && ctx.weather.sunset ? ctx.weather.sunset : undefined,
      })
    }
    return buildDayResult(timeline, ctx)
  })

  // -------- 4. shed overflow: free stops only, never fixed events --------
  for (let d = 0; d < days.length; d++) {
    const day = days[d]
    const ctx = dayCtx[d]
    while (day.overbooked && countSheddable(day, pois) > 0) {
      const worst = day.stops.reduce((worst, s) => {
        if (pois[s.poiIdx].fixedStart) return worst
        const w = priorityRank(trip, s.poiIdx)
        const cur = priorityRank(trip, worst.poiIdx)
        if (w > cur) return s
        if (w === cur && s.start > worst.start) return s
        return worst
      }, day.stops.find((s) => !pois[s.poiIdx].fixedStart)!)
      ctx.assigned = ctx.assigned.filter((i) => i !== worst.poiIdx)
      const rebuilt = buildDayTimeline(ctx.assigned, {
        weekday: weekdayOf(day.date),
        sunsetMin: ctx.sunsetMin,
        dayStartMin,
        dayEndMin,
        pace,
        lunchMin,
        coffeeMin,
        home: trip.accommodation ?? null,
        matrix,
        pois,
      })
      Object.assign(day, buildDayResult(rebuilt, ctx))
      unplaced.push({
        poiIdx: worst.poiIdx,
        poiId: pois[worst.poiIdx].id,
        reason: isNightCategory(pois[worst.poiIdx].category)
          ? 'night-window'
          : 'day-full',
        detail: isNightCategory(pois[worst.poiIdx].category) && day.weather.sunset
          ? day.weather.sunset
          : undefined,
      })
    }
  }

  return { days, unplaced, matrix, createdAt: Date.now() }
}

function countSheddable(day: PlannedDay, pois: Poi[]): number {
  return day.stops.filter((s) => !pois[s.poiIdx].fixedStart).length
}

interface TimelineInput {
  weekday: number
  sunsetMin: number | null
  dayStartMin: number
  dayEndMin: number
  pace: PaceProfile
  lunchMin: number
  coffeeMin: number
  /** home base (accommodation) — day routes start at its doorstep */
  home: { lat: number; lng: number } | null
  matrix: {
    modes: Trip['transport']
    n: number
    minutes(i: number, j: number): number
    distanceKm(i: number, j: number): number
    legMode(i: number, j: number): Trip['transport'][number]
    estimated: boolean
  }
  pois: Poi[]
}

interface TimelineResult {
  stops: PlannedStop[]
  legs: TransitLeg[]
  breaks: PlannedBreak[]
  freeMinutes: number
  overbooked: boolean
  /** assigned but not schedulable inside the windows — reported as conflicts */
  skipped: number[]
}

/** a gap between (or around) fixed events with a hard end */
interface Window {
  from: number
  to: number
  startIdx: number | null // anchor POI the window starts from
  endIdx: number | null // fixed POI at its end (null = day end)
}

/**
 * Insert the lunch/coffee break when the stop being placed reaches into the
 * break's natural window. The break starts at the window opening (or at the
 * cursor when already past it) and shifts the stop accordingly. No-op when
 * the break is disabled, already placed, or would push past the deadline.
 */
function shiftForBreak(
  kind: PlannedBreak['kind'],
  brkMin: number,
  window: [number, number],
  t: number,
  start: number,
  breaks: PlannedBreak[],
  win: Window,
  stopDur: number,
): { t: number; start: number } {
  if (brkMin <= 0 || breaks.some((b) => b.kind === kind)) return { t, start }
  const [w0, w1] = window
  // due when the next stop begins at/inside the window (or just before it)
  if (start < w0 - 60 || start > w1) return { t, start }
  const breakStart = Math.max(t, w0)
  const shifted = start + (breakStart + brkMin - t)
  if (shifted + stopDur > win.to) return { t, start }
  breaks.push({ kind, start: minutesToHHMM(breakStart), minutes: brkMin })
  return { t: breakStart + brkMin, start: shifted }
}

/**
 * Timeline v2: fixed events are the chronological backbone; free places fill
 * the windows before/between/after them; breaks land in their natural windows.
 * User-pinned stops (moved by hand in the plan view) are flexible anchors:
 * they keep their day and their relative order, their times are computed as
 * an as-soon-as-possible chain and free places plan around them.
 */
function buildDayTimeline(assigned: number[], ctx: TimelineInput): TimelineResult {
  const { matrix, pois, pace, dayStartMin, dayEndMin } = ctx
  const fixed = assigned
    .filter((i) => pois[i].fixedStart)
    .sort((a, b) => hhmmToMinutes(pois[a].fixedStart!) - hhmmToMinutes(pois[b].fixedStart!))
  const pinned = assigned
    .filter((i) => !pois[i].fixedStart && pois[i].pinnedOrder != null)
    .sort(
      (a, b) => (pois[a].pinnedOrder ?? 0) - (pois[b].pinnedOrder ?? 0) || a - b,
    )
  const free = assigned.filter((i) => !pois[i].fixedStart && pois[i].pinnedOrder == null)
  const nightFree = free.filter((i) => isNightCategory(pois[i].category))
  const dayFree = free.filter((i) => !isNightCategory(pois[i].category))

  // ASAP chain over the pinned anchors alone: their times may shift later
  // when free places fill the gaps before them, but their order never changes
  const anchorStart = new Map<number, number>()
  const pinnedIsFixed = new Set<number>(fixed)
  let pt = dayStartMin
  let pPrev: number | null = null
  for (const p of pinned) {
    if (pPrev != null) pt += matrix.minutes(pPrev, p) + pace.perLegBuffer
    anchorStart.set(p, pt)
    pt += Math.round(pois[p].durationMin * pace.durationFactor)
    pPrev = p
  }
  for (const f of fixed) anchorStart.set(f, hhmmToMinutes(pois[f].fixedStart!))

  // merged chronological boundaries; overlapping pins shift behind fixed
  // events (a user's fixed booking always wins over a dragged position)
  const boundaries = [...fixed, ...pinned].sort(
    (a, b) => anchorStart.get(a)! - anchorStart.get(b)! || a - b,
  )
  for (let b = 1; b < boundaries.length; b++) {
    const prev = boundaries[b - 1]
    const cur = boundaries[b]
    const prevEnd =
      anchorStart.get(prev)! + Math.round(pois[prev].durationMin * pace.durationFactor)
    if (!pinnedIsFixed.has(cur) && anchorStart.get(cur)! < prevEnd) {
      anchorStart.set(cur, prevEnd)
    }
  }

  const stops: PlannedStop[] = []
  const legs: TransitLeg[] = []
  const breaks: PlannedBreak[] = []
  const skipped: number[] = []
  let overbooked = false
  let freeMinutes = 0

  // windows between (and around) the boundaries; each ends at a hard deadline.
  // Every boundary gets its own window (even a gapless one), so it is always
  // the end anchor of exactly one window and never falls through.
  const windows: Window[] = []
  let prevEnd = dayStartMin
  let prevIdx: number | null = null
  for (const b of boundaries) {
    const bStart = anchorStart.get(b)!
    const bEnd = bStart + Math.round(pois[b].durationMin * pace.durationFactor)
    windows.push({ from: prevEnd, to: bStart, startIdx: prevIdx, endIdx: b })
    prevEnd = Math.max(prevEnd, bEnd)
    prevIdx = b
  }
  windows.push({ from: prevEnd, to: dayEndMin, startIdx: prevIdx, endIdx: null })

  const placed = new Set<number>(fixed)

  for (let w = 0; w < windows.length; w++) {
    const win = windows[w]
    const isLast = w === windows.length - 1
    // night categories wait for sunset: they come after all day stops in
    // the last window, whatever the route optimiser would prefer
    const remainingDay = dayFree.filter((i) => !placed.has(i))
    const remainingNight = nightFree.filter((i) => !placed.has(i))
    const capacity = win.to - win.from
    let t = win.from
    let cursor = win.startIdx
    if (capacity >= 15) {
      // order this window's stops: nearest neighbour from the anchor, then 2-opt.
      // Night stops are appended after the optimised day chain — they wait for
      // sunset anyway and must never be interleaved into the day route.
      const chosen = [
        ...orderWindow(remainingDay, cursor, matrix, ctx),
        ...remainingNight,
      ]
      for (const idx of chosen) {
        const dur = Math.round(pois[idx].durationMin * pace.durationFactor)
        const travel = cursor == null ? 0 : matrix.minutes(cursor, idx) + pace.perLegBuffer
        const isNight = isNightCategory(pois[idx].category)
        let start = t + travel
        if (isNight && ctx.sunsetMin != null) start = Math.max(start, ctx.sunsetMin)
        // a break is due when this next stop reaches into its natural window
        if (!isNight) {
          ;({ t, start } = shiftForBreak('lunch', ctx.lunchMin, LUNCH_WINDOW, t, start, breaks, win, dur))
          ;({ t, start } = shiftForBreak('coffee', ctx.coffeeMin, COFFEE_WINDOW, t, start, breaks, win, dur))
          // crowd dodge within slack, never past the window's deadline
          const room = win.to - start - dur
          const crowdNow = crowdLevel(pois[idx].category, ctx.weekday, Math.floor(start / 60))
          if (crowdNow >= 0.4 && room >= 30) {
            const s30 = crowdLevel(pois[idx].category, ctx.weekday, Math.floor((start + 30) / 60))
            const s60 = crowdLevel(pois[idx].category, ctx.weekday, Math.floor((start + 60) / 60))
            if (room >= 60 && s60 < crowdNow - 0.15 && s60 <= s30 + 0.05) start += 60
            else if (s30 < crowdNow - 0.15) start += 30
          }
        }
        if (start + dur > win.to) continue // does not fit before this deadline;
        // the stop stays a candidate for later windows and is reported once
        // at the end if no window ever took it
        if (cursor != null) {
          legs.push({
            fromIdx: cursor,
            toIdx: idx,
            mode: matrix.legMode(cursor, idx),
            minutes: matrix.minutes(cursor, idx) + pace.perLegBuffer,
            distanceKm: matrix.distanceKm(cursor, idx),
          })
        }
        stops.push({
          poiIdx: idx,
          poiId: pois[idx].id,
          start: minutesToHHMM(start),
          end: minutesToHHMM(start + dur),
          busy:
            crowdLevel(pois[idx].category, ctx.weekday, Math.floor(start / 60)) >=
            BUSY_THRESHOLD,
          night: isNight,
          fixed: false,
          pinned: false,
        })
        placed.add(idx)
        t = start + dur
        cursor = idx
      }
    }

    // the window's boundary event (fixed time or user pin), if any — placed
    // even through gapless windows; a boundary overlapping what came before
    // (two colliding fixed bookings) or outgrowing the day stays unplaced
    // and surfaces as an honest conflict
    if (win.endIdx != null) {
      const f = win.endIdx
      const dur = Math.round(pois[f].durationMin * pace.durationFactor)
      const fStart = anchorStart.get(f)!
      if (fStart >= win.from && fStart + dur <= dayEndMin) {
        const isFixedStop = pinnedIsFixed.has(f)
        // break squeezed right before a boundary is still useful
        if (ctx.lunchMin > 0 && !breaks.some((b) => b.kind === 'lunch')) {
          if (t >= LUNCH_WINDOW[0] && t <= LUNCH_WINDOW[1] && fStart - t >= ctx.lunchMin) {
            breaks.push({ kind: 'lunch', start: minutesToHHMM(t), minutes: ctx.lunchMin })
            t += ctx.lunchMin
          }
        }
        if (ctx.coffeeMin > 0 && !breaks.some((b) => b.kind === 'coffee')) {
          if (t >= COFFEE_WINDOW[0] && t <= COFFEE_WINDOW[1] && fStart - t >= ctx.coffeeMin) {
            breaks.push({ kind: 'coffee', start: minutesToHHMM(t), minutes: ctx.coffeeMin })
            t += ctx.coffeeMin
          }
        }
        if (cursor != null) {
          legs.push({
            fromIdx: cursor,
            toIdx: f,
            mode: matrix.legMode(cursor, f),
            minutes: matrix.minutes(cursor, f) + pace.perLegBuffer,
            distanceKm: matrix.distanceKm(cursor, f),
          })
        }
        stops.push({
          poiIdx: f,
          poiId: pois[f].id,
          start: minutesToHHMM(fStart),
          end: minutesToHHMM(fStart + dur),
          busy:
            crowdLevel(pois[f].category, ctx.weekday, Math.floor(fStart / 60)) >=
            BUSY_THRESHOLD,
          night: isNightCategory(pois[f].category),
          fixed: isFixedStop,
          pinned: !isFixedStop,
        })
        t = fStart + dur
      }
    }

    if (isLast) {
      const lastEnd = stops.length > 0 ? hhmmToMinutes(stops[stops.length - 1].end) : win.from
      freeMinutes += Math.max(0, dayEndMin - lastEnd)
      if (t > dayEndMin) overbooked = true
    }
  }

  // everything assigned but never scheduled is reported once: overlapping
  // fixed events (no window ever opened for them) and free stops that did
  // not fit any window — deduplicated by deriving from the stops we built
  const scheduled = new Set(stops.map((s) => s.poiIdx))
  for (const i of assigned) {
    if (!scheduled.has(i)) skipped.push(i)
  }

  stops.sort((a, b) => a.start.localeCompare(b.start))
  return { stops, legs, breaks, freeMinutes, overbooked, skipped }
}

/**
 * Nearest-neighbour order of a window's candidates from an anchor point.
 * With no fixed-event anchor (day start), the accommodation — or the trip
 * centre when no accommodation is set — decides the entry point, so the
 * day's route starts at the home base's doorstep.
 */
function orderWindow(
  candidates: number[],
  anchor: number | null,
  matrix: TimelineInput['matrix'],
  ctx: TimelineInput,
): number[] {
  if (candidates.length <= 1) return candidates
  const minutes = (i: number, j: number) => matrix.minutes(i, j)
  if (anchor == null) {
    const home = ctx.home
    const distHome = (idx: number) =>
      home == null ? 0 : estimateMinutes(haversineKm(ctx.pois[idx], home), matrix.modes[0])
    const entry = candidates.reduce(
      (best, c, i) => (distHome(c) < distHome(candidates[best]) ? i : best),
      0,
    )
    const rotated = [...candidates.slice(entry), ...candidates.slice(0, entry)]
    const ordered = nearestNeighbour(rotated.length, 0, (i, j) =>
      minutes(rotated[i], rotated[j]),
    ).map((i) => rotated[i])
    return twoOpt(ordered, (i, j) => minutes(i, j))
  }
  // pick the entry point nearest to the anchor, then chain and improve
  const start = candidates.reduce(
    (best, c, i) => (minutes(anchor, c) < minutes(anchor, candidates[best]) ? i : best),
    0,
  )
  const rotated = [...candidates.slice(start), ...candidates.slice(0, start)]
  const ordered = nearestNeighbour(rotated.length, 0, (i, j) =>
    minutes(rotated[i], rotated[j]),
  ).map((i) => rotated[i])
  return twoOpt(ordered, (i, j) => minutes(i, j))
}

function buildDayResult(timeline: TimelineResult, ctx: { date: string; weather: WeatherDay }): PlannedDay {
  return {
    date: ctx.date,
    stops: timeline.stops,
    legs: timeline.legs,
    breaks: timeline.breaks,
    freeMinutes: timeline.freeMinutes,
    overbooked: timeline.overbooked,
    weather: ctx.weather,
  }
}

function unknownDay(date: string): WeatherDay {
  return {
    date,
    kind: 'unknown',
    precipProb: 0,
    rainMm: 0,
    noForecast: true,
    sunset: '',
    code: 0,
  }
}
