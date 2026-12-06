import { describe, expect, it } from 'vitest'
import { buildPlan } from './plan'
import { estimateMinutes, haversineKm } from '../api/osrm'
import type { Poi, TransportMode, Trip, TravelMatrix, WeatherDay } from '../types'

function poi(id: string, name: string, lat: number, lng: number, category: Poi['category'], opts?: Partial<Poi>): Poi {
  return {
    id,
    name,
    lat,
    lng,
    category,
    durationMin: opts?.durationMin ?? 60,
    priority: opts?.priority ?? 'nice',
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

function weather(days: Array<[string, 'rainy' | 'nice' | 'cloudy', string]>): WeatherDay[] {
  return days.map(([date, kind, sunset]) => ({
    date,
    kind,
    precipProb: kind === 'rainy' ? 80 : 10,
    rainMm: kind === 'rainy' ? 5 : 0,
    tempMax: 12,
    tempMin: 5,
    sunset,
    code: kind === 'rainy' ? 63 : 1,
  }))
}

describe('buildPlan — weather assignment', () => {
  const rainThenNice = weather([
    ['2026-11-28', 'rainy', '16:10'],
    ['2026-11-29', 'nice', '16:10'],
  ])

  it('sends the park to the nice day and the museum to the rainy day', () => {
    const t = trip([
      poi('p', 'Park', 52.52, 13.42, 'park'),
      poi('m', 'Museum', 52.51, 13.39, 'museum'),
    ])
    const plan = buildPlan(t, rainThenNice, fakeMatrix(t.pois))
    const parkDay = plan.days.find((d) => d.stops.some((s) => s.poiId === 'p'))
    const museumDay = plan.days.find((d) => d.stops.some((s) => s.poiId === 'm'))
    expect(parkDay?.date).toBe('2026-11-29')
    expect(museumDay?.date).toBe('2026-11-28')
  })

  it('reports a park as unplaceable when every day is rainy', () => {
    const allRain = weather([
      ['2026-11-28', 'rainy', '16:10'],
      ['2026-11-29', 'rainy', '16:10'],
    ])
    const t = trip([poi('p', 'Park', 52.52, 13.42, 'park')])
    const plan = buildPlan(t, allRain, fakeMatrix(t.pois))
    expect(plan.days.every((d) => d.stops.length === 0)).toBe(true)
    expect(plan.unplaced).toHaveLength(1)
    expect(plan.unplaced[0].reason).toBe('weather')
  })
})

describe('buildPlan — night activities', () => {
  it('schedules nightlife after sunset when the window allows', () => {
    const w = weather([
      ['2026-11-28', 'nice', '17:00'],
      ['2026-11-29', 'nice', '17:00'],
    ])
    const t = trip(
      [poi('n', 'Lightshow', 52.52, 13.42, 'nightlife', { durationMin: 120 })],
      { dayStart: '12:00', dayEnd: '21:00', endDate: '2026-11-28' },
    )
    const plan = buildPlan(t, w, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(0)
    const stop = plan.days[0].stops[0]
    expect(stop.start >= '17:00').toBe(true)
    expect(stop.night).toBe(true)
  })

  it('rejects nightlife that does not fit before dayEnd', () => {
    const w = weather([['2026-11-28', 'nice', '19:00']])
    const t = trip(
      [poi('n', 'Lightshow', 52.52, 13.42, 'nightlife', { durationMin: 120 })],
      { dayStart: '09:00', dayEnd: '20:00', endDate: '2026-11-28' },
    )
    const plan = buildPlan(t, w, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(1)
    expect(plan.unplaced[0].reason).toBe('night-window')
    expect(plan.unplaced[0].detail).toBe('19:00')
  })

  it('keeps night stops last even when mixed with day stops', () => {
    const w = weather([['2026-11-28', 'nice', '17:00']])
    const t = trip(
      [
        poi('n', 'Show', 52.52, 13.42, 'nightlife', { durationMin: 120 }),
        poi('a', 'Alt', 52.53, 13.41, 'sightseeing'),
        poi('b', 'Tor', 52.51, 13.40, 'sightseeing'),
      ],
      { dayStart: '09:00', dayEnd: '21:00', endDate: '2026-11-28' },
    )
    const plan = buildPlan(t, w, fakeMatrix(t.pois))
    const day = plan.days[0]
    const ids = day.stops.map((s) => s.poiId)
    expect(ids.indexOf('n')).toBe(ids.length - 1)
  })
})

describe('buildPlan — capacity', () => {
  it('moves overflow to unplaced instead of overbooking', () => {
    const w = weather([['2026-11-28', 'nice', '17:00']])
    const pois = [
      poi('a', 'A', 52.51, 13.39, 'museum', { durationMin: 180 }),
      poi('b', 'B', 52.54, 13.42, 'museum', { durationMin: 180 }),
      poi('c', 'C', 52.52, 13.45, 'museum', { durationMin: 180 }),
    ]
    const t = trip(pois, { dayStart: '09:00', dayEnd: '13:00', endDate: '2026-11-28' })
    const plan = buildPlan(t, w, fakeMatrix(t.pois))
    expect(plan.unplaced.length).toBeGreaterThan(0)
    expect(plan.days[0].overbooked).toBe(false)
    for (const s of plan.days[0].stops) {
      expect(s.end <= '13:00').toBe(true)
    }
  })

  it('prioritises must-see places over optional ones', () => {
    const w = weather([['2026-11-28', 'nice', '17:00']])
    const pois = [
      poi('opt', 'Optional', 52.51, 13.39, 'museum', { durationMin: 200, priority: 'optional' }),
      poi('must', 'Must', 52.54, 13.42, 'museum', { durationMin: 200, priority: 'must' }),
    ]
    const t = trip(pois, { dayStart: '09:00', dayEnd: '13:30', endDate: '2026-11-28' })
    const plan = buildPlan(t, w, fakeMatrix(t.pois))
    const placed = plan.days.flatMap((d) => d.stops.map((s) => s.poiId))
    expect(placed).toContain('must')
    expect(placed).not.toContain('opt')
    expect(plan.unplaced.some((u) => u.poiId === 'opt')).toBe(true)
  })
})

describe('buildPlan — crowd flags', () => {
  it('flags a museum scheduled in the Sunday peak', () => {
    // 2026-11-29 is a Sunday
    const w = weather([['2026-11-29', 'cloudy', '16:30']])
    const t = trip([poi('m', 'Museum', 52.51, 13.39, 'museum')], {
      dayStart: '12:00',
      dayEnd: '18:00',
      endDate: '2026-11-29',
    })
    const plan = buildPlan(t, w, fakeMatrix(t.pois))
    const stop = plan.days[0].stops[0]
    expect(stop.busy).toBe(true)
  })
})
