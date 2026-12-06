// Weather classification and category/weather fit for planning.

import type { Category, WeatherDay, WeatherKind } from '../types'

export function classifyDay(precipProb: number, rainMm: number): WeatherKind {
  if (precipProb >= 50 || rainMm >= 2.5) return 'rainy'
  if (precipProb >= 25 || rainMm >= 0.5) return 'cloudy'
  return 'nice'
}

/** Set `kind` on raw forecast days (idempotent, pure). Days the forecast
 *  had no data for (noForecast) stay 'unknown' — no invented classification. */
export function classifyAll(days: WeatherDay[]): WeatherDay[] {
  return days.map((d) =>
    d.kind === 'unknown' && !d.noForecast
      ? { ...d, kind: classifyDay(d.precipProb, d.rainMm) }
      : d,
  )
}

export function isOutdoor(category: Category): boolean {
  return category === 'park' || category === 'viewpoint' || category === 'sightseeing'
}

/**
 * Penalty points when planning `category` on a day of kind `kind`.
 * Outdoor places want nice days; rain hurts parks most (no shelter at all).
 */
export function weatherPenalty(category: Category, kind: WeatherKind): number {
  if (kind === 'unknown') return 0
  if (!isOutdoor(category)) return 0
  switch (category) {
    case 'park':
      return kind === 'nice' ? 0 : kind === 'cloudy' ? 15 : 100
    case 'viewpoint':
      return kind === 'nice' ? 0 : kind === 'cloudy' ? 10 : 80
    case 'sightseeing':
      return kind === 'nice' ? 0 : kind === 'cloudy' ? 8 : 60
    default:
      return 0
  }
}

/** WMO weather code → short human summary. */
export function wmoText(code: number, lang: string): string {
  const map: Record<number, [string, string]> = {
    0: ['Klar', 'Clear'],
    1: ['Überwiegend klar', 'Mainly clear'],
    2: ['Teils bewölkt', 'Partly cloudy'],
    3: ['Bedeckt', 'Overcast'],
    45: ['Nebel', 'Fog'],
    48: ['Reifnebel', 'Rime fog'],
    51: ['Leichter Sprühregen', 'Light drizzle'],
    53: ['Sprühregen', 'Drizzle'],
    55: ['Starker Sprühregen', 'Heavy drizzle'],
    61: ['Leichter Regen', 'Light rain'],
    63: ['Regen', 'Rain'],
    65: ['Starker Regen', 'Heavy rain'],
    66: ['Leichter Eisregen', 'Light freezing rain'],
    67: ['Eisregen', 'Freezing rain'],
    71: ['Leichter Schneefall', 'Light snow'],
    73: ['Schneefall', 'Snow'],
    75: ['Starker Schneefall', 'Heavy snow'],
    77: ['Schneegriesel', 'Snow grains'],
    80: ['Leichte Schauer', 'Light showers'],
    81: ['Schauer', 'Showers'],
    82: ['Heftige Schauer', 'Violent showers'],
    85: ['Schneeschauer', 'Snow showers'],
    86: ['Starke Schneeschauer', 'Heavy snow showers'],
    95: ['Gewitter', 'Thunderstorm'],
    96: ['Gewitter mit Hagel', 'Thunderstorm, hail'],
    99: ['Schweres Gewitter', 'Severe thunderstorm, hail'],
  }
  const entry = map[code]
  if (!entry) return lang === 'de' ? 'Wechselhaft' : 'Mixed'
  return lang === 'de' ? entry[0] : entry[1]
}
