import { describe, expect, it } from 'vitest'
import { dayPassAdvice, findAuthority } from './advice'
import type { PlannedDay } from '../types'

function day(transitLegs: number): PlannedDay {
  return {
    date: '2026-11-28',
    stops: [],
    legs: Array.from({ length: transitLegs }, (_, i) => ({
      fromIdx: i - 1,
      toIdx: i,
      mode: 'transit',
      minutes: 15,
      distanceKm: 3,
    })),
    freeMinutes: 0,
    overbooked: false,
    lunchStart: '',
    weather: {
      date: '2026-11-28',
      kind: 'nice',
      precipProb: 0,
      rainMm: 0,
      tempMax: 12,
      tempMin: 5,
      sunset: '16:30',
      code: 1,
    },
  }
}

const berlinTrip = {
  destination: 'Berlin',
} as Parameters<typeof dayPassAdvice>[0]

describe('dayPassAdvice', () => {
  it('recommends the day pass from four rides in Berlin', () => {
    const a = dayPassAdvice(berlinTrip, day(4))
    expect(a.rides).toBe(4)
    expect(a.recommended).toBe(true)
    expect(a.authority?.name).toContain('BVG')
  })

  it('keeps single tickets for two rides', () => {
    const a = dayPassAdvice(berlinTrip, day(2))
    expect(a.recommended).toBe(false)
  })

  it('falls back to generic prices for an unknown town', () => {
    const a = dayPassAdvice({ destination: 'Bielefeld' } as Parameters<typeof dayPassAdvice>[0], day(4))
    expect(a.authority).toBeNull()
    expect(a.recommended).toBe(true) // 4 × 3.20 > 9.90
  })
})

describe('findAuthority', () => {
  it('matches common spellings', () => {
    expect(findAuthority('Wien')?.name).toContain('Wiener')
    expect(findAuthority('Vienna')?.name).toContain('Wiener')
    expect(findAuthority('New York City')?.name).toContain('MTA')
    expect(findAuthority('Köln')?.name).toContain('VRS')
  })
})
