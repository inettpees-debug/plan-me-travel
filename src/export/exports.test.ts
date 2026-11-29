import { describe, expect, it } from 'vitest'
import { buildIcs } from './ics'
import { buildPlanText } from './share'
import { makeT } from '../i18n'
import { buildPlan } from '../planner/plan'
import { estimateMinutes, haversineKm } from '../api/osrm'
import type { Poi, Trip, PlanResult } from '../types'

function demoPoi(id: string, name: string, lat: number, lng: number, category: Poi['category']): Poi {
  return { id, name, lat, lng, category, durationMin: 60, priority: 'nice' }
}

const t = trip()

function trip(): Trip {
  return {
    id: 't1',
    name: 'Berlin-Wochenende',
    destination: 'Berlin',
    lat: 52.52,
    lng: 13.4,
    zoom: 12,
    startDate: '2026-11-28',
    endDate: '2026-11-28',
    dayStart: '09:00',
    dayEnd: '18:00',
    transport: 'foot',
    pace: 'normal',
    pois: [
      demoPoi('a', 'Brandenburger Tor', 52.5163, 13.3777, 'sightseeing'),
      demoPoi('b', 'Museumsinsel', 52.5201, 13.3972, 'museum'),
    ],
    createdAt: 0,
    updatedAt: 0,
  }
}

function plan(tr = trip()): PlanResult {
  const matrix = {
    mode: 'foot' as const,
    n: tr.pois.length,
    minutes: (i: number, j: number) =>
      estimateMinutes(haversineKm(tr.pois[i], tr.pois[j]), 'foot'),
    distanceKm: (i: number, j: number) => haversineKm(tr.pois[i], tr.pois[j]),
    estimated: true,
  }
  const rawWeather = [
    {
      date: '2026-11-28',
      kind: 'unknown' as const,
      precipProb: 0,
      rainMm: 0,
      tempMax: 12,
      tempMin: 5,
      sunset: '16:30',
      code: 1,
    },
  ]
  return buildPlan(tr, rawWeather, matrix)
}

describe('buildIcs', () => {
  it('produces a calendar with one event per stop', () => {
    const ics = buildIcs(t, plan(), makeT('de'))
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('END:VCALENDAR')
    const events = ics.match(/BEGIN:VEVENT/g)?.length ?? 0
    expect(events).toBe(2)
    expect(ics).toContain('SUMMARY:Brandenburger Tor')
    expect(ics).toMatch(/DTSTART:20261128T\d{6}/)
  })

  it('escapes commas and semicolons in names', () => {
    const tr = trip()
    tr.pois[0].name = 'Tor, der Große; Ost'
    const ics = buildIcs(tr, plan(tr), makeT('de'))
    expect(ics).toContain('SUMMARY:Tor\\, der Große\\; Ost')
  })
})

describe('buildPlanText', () => {
  it('writes a day with times', () => {
    const text = buildPlanText(t, plan(), makeT('de'), 'de')
    expect(text).toContain('Reiseplan für Berlin-Wochenende')
    expect(text).toMatch(/0[89]:00|09:00/) // first stop starts at 09:00
    expect(text).toContain('Brandenburger Tor')
  })

  it('mentions unplaced places', () => {
    const p = plan()
    p.unplaced = [{ poiIdx: 1, poiId: 'b', reason: 'day-full' }]
    const text = buildPlanText(t, p, makeT('de'), 'de')
    expect(text).toContain('Museumsinsel')
  })
})
