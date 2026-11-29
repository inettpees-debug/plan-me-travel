// The planner: assigns places to days (weather, clustering, capacity),
// sequences each day, times every stop (avoiding crowd peaks where possible,
// moving night activities after sunset) and reports what does not fit.

import type {
  PlanResult,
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
import { sequenceDay } from './sequence'
import { estimateMinutes, haversineKm } from '../api/osrm'

interface PaceProfile {
  durationFactor: number
  perLegBuffer: number
  lunchMin: number
}

function paceProfile(trip: Trip): PaceProfile {
  switch (trip.pace) {
    case 'relaxed':
      return { durationFactor: 1.15, perLegBuffer: 10, lunchMin: 60 }
    case 'intense':
      return { durationFactor: 0.85, perLegBuffer: 0, lunchMin: 30 }
    default:
      return { durationFactor: 1, perLegBuffer: 0, lunchMin: 45 }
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

/**
 * Build the full plan. Pure given (trip, weather, matrix) — no network here.
 */
export function buildPlan(
  trip: Trip,
  rawWeather: WeatherDay[],
  matrix: { mode: Trip['transport']; n: number; minutes(i: number, j: number): number; distanceKm(i: number, j: number): number; estimated: boolean },
): PlanResult {
  const weather = classifyAll(rawWeather)
  const dates = dateRange(trip.startDate, trip.endDate)
  const weatherByDate = new Map(weather.map((w) => [w.date, w]))
  const pace = paceProfile(trip)
  const dayStartMin = hhmmToMinutes(trip.dayStart)
  const dayEndMin = hhmmToMinutes(trip.dayEnd)
  const pois = trip.pois

  const unplaced: Unplaced[] = []
  if (dates.length === 0) {
    pois.forEach((_, poiIdx) => unplaced.push({ poiIdx, poiId: pois[poiIdx].id, reason: 'no-days' }))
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
    const sunsetMin = w.sunset ? hhmmToMinutes(w.sunset) : null
    return {
      date,
      weather: w,
      sunsetMin,
      windowMin: dayEndMin - dayStartMin,
      assigned: [],
      loadMin: 0,
    }
  })

  // -------- 2. assignment order: priority, then weather-picky first --------
  const order = pois
    .map((_, i) => i)
    .sort((a, b) => {
      const ra = priorityRank(trip, a)
      const rb = priorityRank(trip, b)
      if (ra !== rb) return ra - rb
      const pickA = maxWeatherPenalty(trip.pois[a])
      const pickB = maxWeatherPenalty(trip.pois[b])
      if (pickA !== pickB) return pickB - pickA
      return trip.pois[b].durationMin - trip.pois[a].durationMin
    })

  const estTravel = 20 // rough per-stop travel reserve during assignment

  for (const poiIdx of order) {
    const poi = pois[poiIdx]
    const dur = Math.round(poi.durationMin * pace.durationFactor)
    const night = isNightCategory(poi.category)
    const outdoorRainyOnly = (kind: string) => isOutdoor(poi.category) && kind === 'rainy'

    let bestDay = -1
    let bestScore = Infinity
    let blockedByWeather = false

    for (let d = 0; d < dayCtx.length; d++) {
      const ctx = dayCtx[d]
      const kind = ctx.weather.kind
      // outdoor places are not scheduled on rainy days at all
      if (outdoorRainyOnly(kind)) {
        blockedByWeather = true
        continue
      }
      // night activities need a post-sunset window inside the day
      if (night) {
        if (ctx.sunsetMin == null) continue
        if (ctx.sunsetMin + dur > dayEndMin) continue
      }
      const remaining = ctx.windowMin - ctx.loadMin
      if (dur + estTravel > remaining) continue
      if (weatherPenalty(poi.category, kind) >= 100) continue

      let geoPenalty = 0
      if (ctx.assigned.length > 0) {
        let minMin = Infinity
        for (const other of ctx.assigned) {
          const m = matrix.minutes(poiIdx, other)
          if (m < minMin) minMin = m
        }
        geoPenalty = Math.min(30, minMin * 0.5)
      }
      const score = weatherPenalty(poi.category, kind) * 2 + geoPenalty + ctx.loadMin / 120
      if (score < bestScore) {
        bestScore = score
        bestDay = d
      }
    }

    if (bestDay === -1) {
      if (night) {
        const sunsets = dayCtx.map((c) => c.sunsetMin).filter((s): s is number => s != null)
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
    ctx.loadMin += dur + estTravel
  }

  // -------- 3. sequence + timeline per day --------
  const days: PlannedDay[] = dayCtx.map((ctx) => {
    const weekday = weekdayOf(ctx.date)
    const planned = buildDayTimeline(
      ctx.assigned,
      { weekday, sunsetMin: ctx.sunsetMin, dayStartMin, dayEndMin, pace },
      matrix,
      pois,
      trip,
    )
    return {
      date: ctx.date,
      stops: planned.stops,
      legs: planned.legs,
      freeMinutes: planned.freeMinutes,
      overbooked: planned.overbooked,
      lunchStart: planned.lunchStart,
      weather: ctx.weather,
    }
  })

  // -------- 4. shed overflow: move lowest-priority stops of overbooked days to unplaced --------
  for (let d = 0; d < days.length; d++) {
    const day = days[d]
    let spill: number[] = []
    while (day.overbooked && day.stops.length > 0) {
      // drop the least important, then the latest stop of that importance
      const worst = day.stops.reduce((worst, s) => {
        const w = priorityRank(trip, s.poiIdx)
        const cur = priorityRank(trip, worst.poiIdx)
        if (w > cur) return s
        if (w === cur && s.start > worst.start) return s
        return worst
      }, day.stops[0])
      spill.push(worst.poiIdx)
      const ctx = dayCtx[d]
      ctx.assigned = ctx.assigned.filter((i) => i !== worst.poiIdx)
      const weekday = weekdayOf(day.date)
      const rebuilt = buildDayTimeline(
        ctx.assigned,
        { weekday, sunsetMin: ctx.sunsetMin, dayStartMin, dayEndMin, pace },
        matrix,
        pois,
        trip,
      )
      day.stops = rebuilt.stops
      day.legs = rebuilt.legs
      day.freeMinutes = rebuilt.freeMinutes
      day.overbooked = rebuilt.overbooked
      day.lunchStart = rebuilt.lunchStart
    }
    spill.forEach((poiIdx) => {
      unplaced.push({
        poiIdx,
        poiId: pois[poiIdx].id,
        reason: isNightCategory(pois[poiIdx].category) ? 'night-window' : 'day-full',
        detail: isNightCategory(pois[poiIdx].category) && day.weather.sunset
          ? day.weather.sunset
          : undefined,
      })
    })
    spill = []
  }

  return { days, unplaced, matrix, createdAt: Date.now() }
}

interface TimelineInput {
  weekday: number
  sunsetMin: number | null
  dayStartMin: number
  dayEndMin: number
  pace: PaceProfile
}

function buildDayTimeline(
  assigned: number[],
  ctx: TimelineInput,
  matrix: { mode: Trip['transport']; n: number; minutes(i: number, j: number): number; distanceKm(i: number, j: number): number; estimated: boolean },
  pois: Poi[],
  trip: Trip,
): { stops: PlannedStop[]; legs: TransitLeg[]; freeMinutes: number; overbooked: boolean; lunchStart: string } {
  const nightIdxs = new Set(assigned.filter((i) => isNightCategory(pois[i].category)))
  const centerMinutes = (i: number) =>
    estimateMinutes(haversineKm(pois[i], { lat: trip.lat, lng: trip.lng }), matrix.mode)
  const order = sequenceDay(assigned, nightIdxs, (i, j) => matrix.minutes(i, j), centerMinutes)

  const stops: PlannedStop[] = []
  const legs: TransitLeg[] = []
  let t = ctx.dayStartMin
  let lunchUsed = false
  let lunchStart = ''
  let overbooked = false

  for (let k = 0; k < order.length; k++) {
    const poiIdx = order[k]
    const poi = pois[poiIdx]
    const dur = Math.round(poi.durationMin * ctx.pace.durationFactor)
    const isNight = nightIdxs.has(poiIdx)

    if (k > 0) {
      const prev = order[k - 1]
      const m = matrix.minutes(prev, poiIdx)
      legs.push({
        fromIdx: prev,
        toIdx: poiIdx,
        mode: matrix.mode,
        minutes: m + ctx.pace.perLegBuffer,
        distanceKm: matrix.distanceKm(prev, poiIdx),
      })
      t += m + ctx.pace.perLegBuffer
    }

    // lunch break once, when we are inside the midday window
    if (!lunchUsed && t >= 720 && t <= 870 && k < order.length - 1) {
      lunchStart = minutesToHHMM(t)
      t += ctx.pace.lunchMin
      lunchUsed = true
    }

    let start = t
    if (isNight) {
      if (ctx.sunsetMin == null) {
        // no sunset data: plan at the day end as best effort
        start = Math.max(t, ctx.dayEndMin - dur)
      } else {
        start = Math.max(t, ctx.sunsetMin)
      }
    } else if (poi.category !== 'nightlife') {
      // shift start up to 60 min to dodge a crowd peak when slack allows
      const crowdNow = crowdLevel(poi.category, ctx.weekday, Math.floor(start / 60))
      const room = ctx.dayEndMin - start - dur
      if (crowdNow >= 0.4 && room >= 30) {
        const shift30 = crowdLevel(poi.category, ctx.weekday, Math.floor((start + 30) / 60))
        const shift60 = crowdLevel(poi.category, ctx.weekday, Math.floor((start + 60) / 60))
        if (room >= 60 && crowd60Better(crowdNow, shift30, shift60)) start += 60
        else if (shift30 < crowdNow - 0.15) start += 30
      }
    }

    const end = start + dur
    const busy = crowdLevel(poi.category, ctx.weekday, Math.floor(start / 60)) >= BUSY_THRESHOLD
    stops.push({
      poiIdx,
      poiId: poi.id,
      start: minutesToHHMM(start),
      end: minutesToHHMM(end),
      busy,
      night: isNight,
    })
    t = end
  }

  if (t > ctx.dayEndMin) overbooked = true
  const freeMinutes = Math.max(0, ctx.dayEndMin - t)
  return { stops, legs, freeMinutes, overbooked, lunchStart }
}

function crowd60Better(now: number, s30: number, s60: number): boolean {
  return s60 < now - 0.15 && s60 <= s30 + 0.05
}

function unknownDay(date: string): WeatherDay {
  return {
    date,
    kind: 'unknown',
    precipProb: 0,
    rainMm: 0,
    tempMax: 0,
    tempMin: 0,
    sunset: '',
    code: 0,
  }
}
