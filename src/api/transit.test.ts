import { describe, expect, it } from 'vitest'
import { parseJourney } from './transit'

function leg(dep: string, arr: string, line?: string) {
  return {
    walking: line ? undefined : true,
    plannedDeparture: dep,
    plannedArrival: arr,
    line: line ? { name: line } : null,
  }
}

describe('parseJourney', () => {
  it('extracts departure, arrival, minutes and lines from a walk+transit journey', () => {
    const j = {
      legs: [
        leg('2026-11-30T10:00:00+01:00', '2026-11-30T10:05:00+01:00'),
        leg('2026-11-30T10:05:00+01:00', '2026-11-30T10:09:00+01:00', 'S7'),
        leg('2026-11-30T10:09:00+01:00', '2026-11-30T10:31:00+01:00'),
      ],
    }
    const c = parseJourney(j)
    expect(c).not.toBeNull()
    expect(c!.dep).toBe('10:00')
    expect(c!.arr).toBe('10:31')
    expect(c!.minutes).toBe(31)
    expect(c!.lines).toEqual(['S7'])
  })

  it('deduplicates repeated lines and caps at three', () => {
    const j = {
      legs: [
        leg('2026-11-30T10:00:00+01:00', '2026-11-30T10:10:00+01:00', 'U5'),
        leg('2026-11-30T10:10:00+01:00', '2026-11-30T10:20:00+01:00', 'U5'),
        leg('2026-11-30T10:20:00+01:00', '2026-11-30T10:30:00+01:00', 'M4'),
        leg('2026-11-30T10:30:00+01:00', '2026-11-30T10:40:00+01:00', 'S41'),
        leg('2026-11-30T10:40:00+01:00', '2026-11-30T10:50:00+01:00', '200'),
      ],
    }
    const c = parseJourney(j)!
    expect(c.minutes).toBe(50)
    expect(c.lines).toEqual(['U5', 'M4', 'S41'])
  })

  it('returns null for an empty journey', () => {
    expect(parseJourney({ legs: [] })).toBeNull()
    expect(parseJourney(undefined)).toBeNull()
  })

  it('returns null when a departure time is missing', () => {
    const j = { legs: [{ walking: true, plannedArrival: '2026-11-30T10:31:00+01:00' }] }
    expect(parseJourney(j)).toBeNull()
  })

  it('returns null for a non-positive duration', () => {
    const j = {
      legs: [leg('2026-11-30T10:31:00+01:00', '2026-11-30T10:31:00+01:00', 'S7')],
    }
    expect(parseJourney(j)).toBeNull()
  })
})
