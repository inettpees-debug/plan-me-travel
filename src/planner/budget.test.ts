import { describe, expect, it } from 'vitest'
import { budgetSummary } from './budget'
import { buildQrPayload, QR_MAX_CHARS } from '../export/boardingPass'
import { buildPlan } from './plan'
import { estimateMinutes, haversineKm } from '../api/osrm'
import type { Poi, PlanResult, TransportMode, Trip, TravelMatrix, WeatherDay } from '../types'

function poi(
  id: string,
  name: string,
  lat: number,
  lng: number,
  category: Poi['category'],
  opts: Partial<Poi> = {},
): Poi {
  return {
    id,
    name,
    lat,
    lng,
    category,
    durationMin: opts.durationMin ?? 60,
    priority: opts.priority ?? 'nice',
    costEur: opts.costEur,
  }
}

function trip(pois: Poi[], over: Partial<Trip> = {}): Trip {
  return {
    id: 't1',
    name: 'Berlin-Trip',
    destination: 'Berlin',
    lat: 52.52,
    lng: 13.4,
    zoom: 12,
    startDate: '2026-11-28',
    endDate: '2026-11-28',
    dayStart: '09:00',
    dayEnd: '20:00',
    transport: ['transit'],
    pace: 'normal',
    pois,
    lunchMin: 45,
    coffeeBreakMin: 0,
    createdAt: 0,
    updatedAt: 0,
    ...over,
  }
}

function matrix(pois: Poi[], mode: TransportMode = 'foot'): TravelMatrix {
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
  { date: '2026-11-28', kind: 'nice', precipProb: 0, rainMm: 0, tempMax: 12, tempMin: 5, sunset: '17:00', code: 1 },
]

function plan(t: Trip): PlanResult {
  return buildPlan(t, NICE, matrix(t.pois, t.transport[0]))
}

describe('budgetSummary', () => {
  it('sums entry prices of planned stops and transit day passes', () => {
    const t = trip(
      [
        poi('a', 'Museum A', 52.5190, 13.4200, 'museum', { costEur: 18 }),
        poi('b', 'Museum B', 52.5192, 13.4202, 'museum', { costEur: 12 }),
        poi('c', 'Kostenlos', 52.5194, 13.4204, 'park'),
      ],
      { transport: ['transit'] },
    )
    const s = budgetSummary(t, plan(t))
    expect(s.stopsEur).toBe(30)
    expect(s.transitEur).toBeGreaterThan(0)
    expect(s.totalEur).toBe(s.transitEur + 30)
    expect(s.overBudgetEur).toBe(0)
  })

  it('detects exceeding the budget and reports the difference', () => {
    const t = trip([poi('a', 'Teuer', 52.519, 13.42, 'museum', { costEur: 120 })], {
      budgetEur: 50,
      transport: ['foot'],
    })
    const s = budgetSummary(t, plan(t))
    expect(s.overBudgetEur).toBe(70)
    expect(s.budgetEur).toBe(50)
  })

  it('treats undefined/zero budget as unlimited', () => {
    const t = trip([poi('a', 'Teuer', 52.519, 13.42, 'museum', { costEur: 500 })], {
      transport: ['foot'],
      budgetEur: 0,
    })
    const s = budgetSummary(t, plan(t))
    expect(s.budgetEur).toBeUndefined()
    expect(s.overBudgetEur).toBe(0)
  })

  it('counts only planned stops, never unplaced ones', () => {
    // two long museums: the second cannot fit into the single short day
    const t = trip(
      [
        poi('a', 'Museum A', 52.519, 13.42, 'museum', { costEur: 10, durationMin: 200 }),
        poi('b', 'Museum B', 52.54, 13.45, 'museum', { costEur: 99, durationMin: 200 }),
      ],
      { dayStart: '09:00', dayEnd: '13:00', transport: ['foot'], budgetEur: 100 },
    )
    const p = plan(t)
    expect(p.unplaced.length).toBeGreaterThan(0)
    const s = budgetSummary(t, p)
    expect(s.stopsEur).toBeLessThan(109)
    expect(s.stopsEur).toBeGreaterThanOrEqual(0)
  })

  it('ignores transit costs outside transit mode', () => {
    const t = trip([poi('a', 'Park', 52.519, 13.42, 'park')])
    const s = budgetSummary(t, plan(t))
    expect(s.transitEur).toBe(0)
    expect(s.totalEur).toBe(0)
  })
})

describe('buildQrPayload', () => {
  it('builds a header and one line per day', () => {
    const t = trip([poi('a', 'Museumsinsel', 52.52, 13.397, 'museum')])
    const p = plan(t)
    const payload = buildQrPayload(t, p, 'Vollständiger Plan im PDF')
    expect(payload).toContain('PLAN ME TRAVEL')
    expect(payload).toContain('Berlin')
    expect(payload).toContain('D1:')
    expect(payload).toContain('Museumsinsel')
  })

  it('truncates by shedding days when the plan is huge, never exceeding the cap', () => {
    const many: Poi[] = Array.from({ length: 120 }, (_, i) =>
      poi(`p${i}`, `Sehenswürdigkeit mit sehr langem Namen Nummer ${i}`, 52.5 + i * 0.001, 13.4 + i * 0.001, 'sightseeing', { durationMin: 30 }),
    )
    const t = trip(many, { endDate: '2026-12-06', dayStart: '08:00', dayEnd: '22:00' })
    const p = plan(t)
    const payload = buildQrPayload(t, p, 'Vollständiger Plan im PDF')
    expect(payload.length).toBeLessThanOrEqual(QR_MAX_CHARS)
    expect(payload).toContain('Vollständiger Plan im PDF')
  })
})

describe('accommodation anchor', () => {
  it('starts the day at the stop nearest the accommodation, not the city centre', () => {
    // accommodation far west; two clusters of museums, one near it
    const t = trip(
      [
        poi('near', 'West-Nah', 52.5000, 13.3100, 'museum'),
        poi('far', 'Ost-Weit', 52.5300, 13.5000, 'museum'),
      ],
      {
        accommodation: { name: 'Hotel West', lat: 52.5010, lng: 13.3080 },
        endDate: '2026-11-28',
      },
    )
    const p = plan(t)
    const day = p.days[0]
    const first = [...day.stops].sort((a, b) => a.start.localeCompare(b.start))[0]
    expect(first.poiId).toBe('near')
  })
})
