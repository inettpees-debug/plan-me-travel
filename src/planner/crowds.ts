// Crowd heuristics: how busy a place of a category typically is at a
// weekday/hour. There is no free real-time source for popular times, so this
// model uses typical visitor patterns. Everything above BUSY is flagged in
// the plan, and the planner prefers quieter start times when it can shift.

import type { Category } from '../types'

export const BUSY_THRESHOLD = 0.6

/** weekday: 0=Sunday … 6=Saturday. hour: 0–23. Returns 0..1. */
export function crowdLevel(category: Category, weekday: number, hour: number): number {
  const weekend = weekday === 0 || weekday === 6
  const saturday = weekday === 6
  const sunday = weekday === 0

  switch (category) {
    case 'museum': {
      if (sunday) return inRange(hour, 11, 16) ? 0.85 : inRange(hour, 16, 18) ? 0.4 : 0.25
      if (saturday) return inRange(hour, 11, 16) ? 0.7 : inRange(hour, 16, 18) ? 0.35 : 0.3
      if (inRange(hour, 9, 11)) return 0.25
      if (inRange(hour, 11, 13)) return 0.45
      if (inRange(hour, 13, 16)) return 0.55
      if (inRange(hour, 16, 18)) return 0.3
      return 0.1
    }
    case 'sightseeing': {
      if (inRange(hour, 10, 16)) return weekend ? 0.8 : 0.7
      if (inRange(hour, 16, 20)) return 0.4
      if (inRange(hour, 8, 10)) return 0.3
      return 0.2
    }
    case 'park': {
      if (inRange(hour, 14, 18)) return weekend ? 0.65 : 0.5
      if (inRange(hour, 10, 14)) return 0.35
      if (hour < 10) return 0.15
      return 0.25
    }
    case 'viewpoint': {
      if (inRange(hour, 17, 21)) return 0.75 // sunset crowds
      if (inRange(hour, 10, 17)) return 0.5
      return 0.2
    }
    case 'food': {
      if (inRange(hour, 12, 14)) return 0.7
      if (inRange(hour, 18, 21)) return weekend ? 0.7 : 0.6
      if (inRange(hour, 14, 18)) return 0.2
      if (inRange(hour, 21, 23)) return 0.4
      return 0.1
    }
    case 'shopping': {
      if (saturday && inRange(hour, 11, 18)) return 0.7
      if (inRange(hour, 11, 19)) return 0.5
      return 0.15
    }
    case 'nightlife': {
      if (inRange(hour, 20, 24)) return 0.6
      if (inRange(hour, 18, 20)) return 0.35
      return 0.1
    }
    case 'event': {
      return inRange(hour, 14, 22) ? 0.55 : 0.25
    }
    case 'other':
      return 0.35
  }
}

function inRange(h: number, lo: number, hi: number): boolean {
  return h >= lo && h < hi
}

/** Categories that belong after sunset (light shows, night views). */
export function isNightCategory(category: Category): boolean {
  return category === 'nightlife'
}

/** Human-readable busy window for warnings, e.g. "So 11–16 Uhr". */
export function busyWindowLabel(
  category: Category,
  lang: string,
): { weekday?: string; hours: string } | null {
  const weekdaysDe = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
  const weekdaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const wd = lang === 'de' ? weekdaysDe : weekdaysEn
  switch (category) {
    case 'museum':
      return { weekday: wd[0], hours: '11–16' }
    case 'sightseeing':
      return { hours: '10–16' }
    case 'food':
      return { hours: '12–14' }
    case 'viewpoint':
      return { hours: lang === 'de' ? 'zur Sonnenuntergangszeit' : 'around sunset' }
    case 'shopping':
      return { weekday: wd[6], hours: '11–18' }
    case 'park':
      return { weekday: lang === 'de' ? 'am Wochenende' : 'on weekends', hours: '14–18' }
    default:
      return null
  }
}
