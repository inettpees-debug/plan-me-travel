import { describe, expect, it } from 'vitest'
import { buildPlan } from './plan'
import { estimateMinutes, haversineKm } from '../api/osrm'
import type { Poi, Trip, TravelMatrix, WeatherDay } from '../types'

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
    fixedStart: opts?.fixedStart,
    fixedDate: opts?.fixedDate,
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
    lunchMin: 45,
    coffeeBreakMin: 0,
    createdAt: 0,
    updatedAt: 0,
    ...over,
  }
}

function fakeMatrix(pois: Poi[]): TravelMatrix {
  const km = (i: number, j: number) => haversineKm(pois[i], pois[j])
  return {
    modes: ['foot'],
    n: pois.length,
    minutes: (i, j) => estimateMinutes(km(i, j), 'foot'),
    distanceKm: (i, j) => Math.round(km(i, j) * 10) / 10,
    legMode: () => 'foot',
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

const NICE = weather([
  ['2026-11-28', 'nice', '17:00'],
  ['2026-11-29', 'nice', '17:00'],
])

describe('buildPlan v2 — fixed events', () => {
  it('pins a fixed event to its fixed date only', () => {
    const t = trip([
      poi('f', 'Konzert', 52.52, 13.42, 'event', {
        fixedStart: '18:00',
        fixedDate: '2026-11-29',
        durationMin: 120,
      }),
    ])
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(0)
    const day = plan.days.find((d) => d.stops.some((s) => s.poiId === 'f'))
    expect(day?.date).toBe('2026-11-29')
    const stop = day?.stops[0]
    expect(stop?.start).toBe('18:00')
    expect(stop?.fixed).toBe(true)
  })

  it('fills free stops into the gap before a fixed event', () => {
    const t = trip([
      poi('f', 'Konzert', 52.5195, 13.4200, 'event', {
        fixedStart: '18:00',
        fixedDate: '2026-11-28',
        durationMin: 120,
      }),
      poi('a', 'Museum A', 52.5190, 13.4205, 'museum', { durationMin: 120 }),
      poi('b', 'Museum B', 52.5192, 13.4208, 'museum', { durationMin: 120 }),
    ], { endDate: '2026-11-28' }) // single day forces same-day assignment
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const day = plan.days[0]
    const fixedStop = day.stops.find((s) => s.poiId === 'f')!
    expect(fixedStop.start).toBe('18:00')
    // both museums are placed before 18:00 on the same day
    const before = day.stops.filter((s) => s.poiId !== 'f')
    expect(before.length).toBe(2)
    for (const s of before) {
      expect(s.end <= '18:00').toBe(true)
      expect(s.fixed).toBe(false)
    }
    // chronological order holds
    const sorted = [...day.stops].sort((x, y) => x.start.localeCompare(y.start))
    expect(sorted.map((s) => s.poiId)).toEqual(day.stops.map((s) => s.poiId))
  })

  it('reports a conflict when a fixed event does not fit the day window', () => {
    const t = trip([
      poi('f', 'Spätkonzert', 52.52, 13.42, 'event', {
        fixedStart: '19:30',
        durationMin: 120,
      }),
    ])
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(1)
    expect(plan.unplaced[0].poiId).toBe('f')
    expect(plan.unplaced[0].reason).toBe('fixed-outside-window')
  })

  it('reports overlapping fixed events instead of losing the second silently', () => {
    const t = trip([
      poi('f1', 'Konzert A', 52.52, 13.42, 'event', {
        fixedStart: '18:00',
        fixedDate: '2026-11-28',
        durationMin: 120,
      }),
      poi('f2', 'Konzert B', 52.52, 13.43, 'event', {
        fixedStart: '18:30',
        fixedDate: '2026-11-28',
        durationMin: 90,
      }),
    ])
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    // the earlier concert is planned, the overlapping one is an honest conflict
    const placedIds = plan.days.flatMap((d) => d.stops.map((s) => s.poiId))
    expect(placedIds).toContain('f1')
    expect(placedIds).not.toContain('f2')
    const conflict = plan.unplaced.find((u) => u.poiId === 'f2')
    expect(conflict).toBeDefined()
    expect(conflict!.reason).toBe('fixed-overlap')
  })

  it('never reports a fixed event as unplaced when free stops overflow', () => {
    // fixed concert at 11:00; two long museums cannot fit around it
    const t = trip(
      [
        poi('f', 'Konzert', 52.52, 13.42, 'event', {
          fixedStart: '11:00',
          fixedDate: '2026-11-28',
          durationMin: 90,
        }),
        poi('a', 'Museum A', 52.51, 13.39, 'museum', { durationMin: 200 }),
        poi('b', 'Museum B', 52.54, 13.42, 'museum', { durationMin: 200 }),
      ],
      { dayStart: '09:00', dayEnd: '13:00', endDate: '2026-11-28' },
    )
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const day = plan.days[0]
    const fixedKept = day.stops.some((s) => s.poiId === 'f')
    expect(fixedKept).toBe(true)
    expect(day.overbooked).toBe(false)
    expect(plan.unplaced.length).toBeGreaterThan(0)
    expect(plan.unplaced.every((u) => u.poiId !== 'f')).toBe(true)
  })
})

describe('buildPlan v2 — breaks', () => {
  it('places a lunch break between morning and afternoon stops', () => {
    const t = trip([
      poi('a', 'A', 52.5190, 13.4200, 'museum', { durationMin: 150 }),
      poi('b', 'B', 52.5192, 13.4202, 'museum', { durationMin: 150 }),
    ])
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const lunch = plan.days[0].breaks.find((br) => br.kind === 'lunch')
    expect(lunch).toBeDefined()
    expect(lunch!.minutes).toBe(45)
    expect(lunch!.start >= '12:00').toBe(true)
    expect(lunch!.start <= '14:30').toBe(true)
  })

  it('respects a custom lunch length', () => {
    const t = trip(
      [
        poi('a', 'A', 52.5190, 13.4200, 'museum', { durationMin: 150 }),
        poi('b', 'B', 52.5192, 13.4202, 'museum', { durationMin: 150 }),
      ],
      { lunchMin: 75 },
    )
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const lunch = plan.days[0].breaks.find((br) => br.kind === 'lunch')
    expect(lunch?.minutes).toBe(75)
  })

  it('places no lunch when it is disabled (0 minutes)', () => {
    const t = trip(
      [
        poi('a', 'A', 52.519, 13.42, 'museum', { durationMin: 150 }),
        poi('b', 'B', 52.5192, 13.4202, 'museum', { durationMin: 150 }),
      ],
      { lunchMin: 0 },
    )
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.days[0].breaks).toHaveLength(0)
  })

  it('adds a coffee break when configured', () => {
    const t = trip(
      [
        poi('a', 'A', 52.519, 13.42, 'museum', { durationMin: 150 }),
        poi('b', 'B', 52.5192, 13.4202, 'museum', { durationMin: 150 }),
        poi('c', 'C', 52.5194, 13.4204, 'museum', { durationMin: 90 }),
      ],
      { coffeeBreakMin: 30 },
    )
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const coffee = plan.days[0].breaks.find((br) => br.kind === 'coffee')
    expect(coffee).toBeDefined()
    expect(coffee!.minutes).toBe(30)
    expect(coffee!.start >= '15:00').toBe(true)
    expect(coffee!.start <= '17:00').toBe(true)
  })
})

describe('buildPlan v2 — area clustering', () => {
  it('keeps places from the same area on the same day', () => {
    // cluster 1: two museums close together in the west
    // cluster 2: two museums close together in the east
    const westA = poi('w1', 'West A', 52.5000, 13.3500, 'museum')
    const westB = poi('w2', 'West B', 52.5005, 13.3505, 'museum')
    const eastA = poi('e1', 'East A', 52.5200, 13.4500, 'museum')
    const eastB = poi('e2', 'East B', 52.5205, 13.4505, 'museum')
    const t = trip([westA, westB, eastA, eastB])
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const dayOf = (id: string) => plan.days.find((d) => d.stops.some((s) => s.poiId === id))!
    expect(dayOf('w1').date).toBe(dayOf('w2').date)
    expect(dayOf('e1').date).toBe(dayOf('e2').date)
    expect(dayOf('w1').date).not.toBe(dayOf('e1').date)
  })
})
