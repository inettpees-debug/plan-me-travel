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
    ...(opts?.wheelchair ? { wheelchair: opts.wheelchair } : {}),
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
    endDate: '2026-11-28',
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
]

const WHEELCHAIR: Trip['restrictions'] = { wheelchair: true, slowPace: false, quiet: false }
const SLOW: Trip['restrictions'] = { wheelchair: false, slowPace: true, quiet: false }
const QUIET: Trip['restrictions'] = { wheelchair: false, slowPace: false, quiet: true }

describe('buildPlan — wheelchair restriction', () => {
  it('excludes wheelchair=no places as honest conflicts with their own reason', () => {
    const t = trip(
      [
        poi('a', 'Treppenhaus-Museum', 52.52, 13.42, 'museum', { wheelchair: 'no' }),
        poi('b', 'Anderes Museum', 52.51, 13.39, 'museum'),
      ],
      { restrictions: WHEELCHAIR },
    )
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(1)
    expect(plan.unplaced[0].reason).toBe('wheelchair')
    expect(plan.days[0].stops.map((s) => s.poiId)).toEqual(['b'])
  })

  it('keeps wheelchair=no places when the restriction is off', () => {
    const t = trip([poi('a', 'Museum', 52.52, 13.42, 'museum', { wheelchair: 'no' })])
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(0)
    expect(plan.days[0].stops).toHaveLength(1)
  })

  it('plans places with unknown wheelchair status (spotty OSM data)', () => {
    const t = trip([poi('a', 'Museum', 52.52, 13.42, 'museum')], { restrictions: WHEELCHAIR })
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(0)
  })

  it('plans wheelchair=limited and =yes places', () => {
    const t = trip(
      [
        poi('a', 'A', 52.52, 13.42, 'museum', { wheelchair: 'limited' }),
        poi('b', 'B', 52.51, 13.39, 'museum', { wheelchair: 'yes' }),
      ],
      { restrictions: WHEELCHAIR },
    )
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(0)
    expect(plan.days[0].stops).toHaveLength(2)
  })
})

describe('buildPlan — quiet restriction', () => {
  it('excludes nightlife but keeps museums', () => {
    const t = trip(
      [
        poi('n', 'Club', 52.52, 13.42, 'nightlife'),
        poi('m', 'Museum', 52.51, 13.39, 'museum'),
      ],
      { restrictions: QUIET },
    )
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(1)
    expect(plan.unplaced[0].reason).toBe('quiet')
    expect(plan.days[0].stops.map((s) => s.poiId)).toEqual(['m'])
  })

  it('keeps nightlife when quiet is off', () => {
    const t = trip(
      [
        poi('n', 'Club', 52.52, 13.42, 'nightlife'),
        poi('m', 'Museum', 52.51, 13.39, 'museum'),
      ],
      { dayStart: '09:00', dayEnd: '22:00' },
    )
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    expect(plan.unplaced).toHaveLength(0)
  })
})

describe('buildPlan — slow pace restriction', () => {
  it('stretches visit durations like a relaxed pace', () => {
    const t = trip([poi('a', 'Museum', 52.52, 13.42, 'museum', { durationMin: 100 })], {
      restrictions: SLOW,
    })
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const stop = plan.days[0].stops[0]
    // 100 min × 1.15 → 115 min between start and end
    const span =
      Number(stop.end.slice(0, 2)) * 60 +
      Number(stop.end.slice(3)) -
      (Number(stop.start.slice(0, 2)) * 60 + Number(stop.start.slice(3)))
    expect(span).toBe(115)
  })

  it('overrides an intense pace with the slow restriction', () => {
    const t = trip([poi('a', 'Museum', 52.52, 13.42, 'museum', { durationMin: 100 })], {
      pace: 'intense',
      restrictions: SLOW,
    })
    const plan = buildPlan(t, NICE, fakeMatrix(t.pois))
    const stop = plan.days[0].stops[0]
    const span =
      Number(stop.end.slice(0, 2)) * 60 +
      Number(stop.end.slice(3)) -
      (Number(stop.start.slice(0, 2)) * 60 + Number(stop.start.slice(3)))
    expect(span).toBe(115)
  })
})
