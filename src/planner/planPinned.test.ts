import { describe, expect, it } from 'vitest'
import { buildPlan } from './plan'
import { estimateMinutes, haversineKm } from '../api/osrm'
import type { Poi, TransportMode, Trip, TravelMatrix, WeatherDay } from '../types'

function poi(
  id: string,
  name: string,
  lat: number,
  lng: number,
  category: Poi['category'],
  opts?: Partial<Poi>,
): Poi {
  return {
    id,
    name,
    lat,
    lng,
    category,
    durationMin: opts?.durationMin ?? 60,
    priority: opts?.priority ?? 'nice',
    ...(opts?.pinnedDay ? { pinnedDay: opts.pinnedDay } : {}),
    ...(opts?.pinnedOrder != null ? { pinnedOrder: opts.pinnedOrder } : {}),
  }
}

function trip(pois: Poi[], over: Partial<Trip> = {}): Trip {
  return {
    id: 't1',
    name: 'Test',
    destination: 'Berlin',
    lat: 52.52,
    lng: 13.4,
    zoom: 12,
    startDate: '2026-11-28',
    endDate: '2026-11-29',
    dayStart: '09:00',
    dayEnd: '20:00',
    transport: ['foot'],
    pace: 'normal',
    pois,
    createdAt: 0,
    updatedAt: 0,
    ...over,
  }
}

function fakeMatrix(pois: Poi[], mode: TransportMode = 'foot'): TravelMatrix {
  const km = (i: number, j: number) => haversineKm(pois[i], pois[j])
  return {
    modes: [mode],
    n: pois.length,
    minutes: (i, j) => estimateMinutes(km(i, j), mode),
    distanceKm: (i, j) => Math.round(km(i, j) * 10) / 10,
    legMode: () => mode,
    estimated: true,
  }
}

const NICE: WeatherDay[] = [
  { date: '2026-11-28', kind: 'nice', precipProb: 0, rainMm: 0, tempMax: 12, tempMin: 5, sunset: '16:30', code: 1 },
  { date: '2026-11-29', kind: 'nice', precipProb: 0, rainMm: 0, tempMax: 12, tempMin: 5, sunset: '16:30', code: 1 },
]

describe('buildPlan — user pins from the plan view', () => {
  it('sends a pinnedDay stop to exactly that day', () => {
    const t = trip([
      poi('a', 'A', 52.52, 13.42, 'museum', { pinnedDay: '2026-11-29' }),
      poi('b', 'B', 52.51, 13.39, 'museum'),
    ])
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(0)
    const aDay = plan.days.find((d) => d.stops.some((s) => s.poiId === 'a'))
    expect(aDay?.date).toBe('2026-11-29')
  })

  it('reports a pinnedDay outside the travel range as its own conflict', () => {
    const t = trip([poi('a', 'A', 52.52, 13.42, 'museum', { pinnedDay: '2027-01-01' })])
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(1)
    expect(plan.unplaced[0].reason).toBe('pinned-outside')
  })

  it('keeps pinned order: pinnedOrder 1 runs before pinnedOrder 2', () => {
    // b is closer to the city centre — the optimiser would pick it first
    // without pins; the pins force a before b (single-day trip so the
    // day assignment cannot split them)
    const t = trip(
      [
        poi('a', 'Fern', 52.60, 13.50, 'museum', { pinnedOrder: 1 }),
        poi('b', 'Zentral', 52.51, 13.39, 'museum', { pinnedOrder: 2 }),
      ],
      { endDate: '2026-11-28' },
    )
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const day = plan.days[0]
    expect(day.stops.map((s) => s.poiId)).toEqual(['a', 'b'])
    const a = day.stops[0]
    const b = day.stops[1]
    expect(a.pinned).toBe(true)
    expect(b.pinned).toBe(true)
    // b starts after a ends
    expect(b.start >= a.end).toBe(true)
  })

  it('flags pinned stops with the pinned marker and free stops without', () => {
    const t = trip([
      poi('a', 'Pin', 52.52, 13.42, 'museum', { pinnedOrder: 1 }),
      poi('b', 'Frei', 52.55, 13.45, 'museum'),
    ])
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const pinnedStop = plan.days[0].stops.find((s) => s.poiId === 'a')
    const freeStop = plan.days[0].stops.find((s) => s.poiId === 'b')
    expect(pinnedStop?.pinned).toBe(true)
    expect(pinnedStop?.fixed).toBe(false)
    expect(freeStop?.pinned).toBe(false)
  })

  it('plans free stops around a pin without breaking it', () => {
    const t = trip(
      [
        poi('p', 'Pin Mittag', 52.53, 13.43, 'museum', { pinnedOrder: 1, durationMin: 120 }),
        poi('f1', 'Früh', 52.50, 13.35, 'museum', { durationMin: 90 }),
      ],
      { endDate: '2026-11-28' },
    )
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const day = plan.days[0]
    expect(day.stops).toHaveLength(2)
    const pin = day.stops.find((s) => s.poiId === 'p')
    const early = day.stops.find((s) => s.poiId === 'f1')
    // the pin keeps its ASAP start (09:00); the free stop cannot push it
    expect(pin?.start).toBe('09:00')
    expect(early).toBeDefined()
  })
})
