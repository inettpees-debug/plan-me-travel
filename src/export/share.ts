// Plan as plain text (email body, clipboard) and mailto wiring.

import type { PlanResult, Trip, WeatherDay } from '../types'
import type { TFunc } from '../i18n'
import { wmoText } from '../planner/weather'
import { hhmmToMinutes } from '../utils/time'

export function buildPlanText(trip: Trip, plan: PlanResult, t: TFunc, lang: string): string {
  const lines: string[] = []
  lines.push(t('planHeader', { name: trip.name || trip.destination }))
  lines.push(`${trip.startDate} – ${trip.endDate} · ${trip.destination}`)
  if (trip.accommodation) {
    lines.push(`${t('homeBase')}: ${trip.accommodation.name}`)
  }
  lines.push('')
  for (const day of plan.days) {
    lines.push(`${day.date} · ${weatherLine(day.weather, t, lang)}`)
    const stops = [...day.stops].sort((a, b) => hhmmToMinutes(a.start) - hhmmToMinutes(b.start))
    const breakLines = day.breaks.map((b) => ({
      start: b.start,
      text:
        b.kind === 'lunch'
          ? t('lunchBreak')
          : `${t('coffeeBreak')} (${b.minutes} ${t('minutes')})`,
    }))
    const stream: Array<{ start: string; line: string }> = [
      ...stops.map((stop) => {
        const poi = trip.pois[stop.poiIdx]
        const leg = day.legs.find((l) => l.toIdx === stop.poiIdx)
        const travel = leg ? ` (${t('travelBefore', { min: leg.minutes })})` : ''
        const fixed = stop.fixed ? ` [${t('fixedBadge')}]` : ''
        return {
          start: stop.start,
          line: `  ${stop.start}–${stop.end}  ${poi.name}${travel}${fixed}`,
        }
      }),
      ...breakLines.map((b) => ({ start: b.start, line: `  ${b.start}  ${b.text}` })),
    ].sort((a, b) => a.start.localeCompare(b.start))
    for (const item of stream) lines.push(item.line)
    if (day.freeMinutes > 0) lines.push(`  ${t('freeTime')}: ${day.freeMinutes} ${t('minutes')}`)
    lines.push('')
  }
  if (plan.unplaced.length > 0) {
    lines.push(t('unplacedTitle', { n: plan.unplaced.length }))
    for (const u of plan.unplaced) {
      lines.push(`  – ${trip.pois[u.poiIdx].name}`)
    }
  }
  return lines.join('\n')
}

export function weatherLine(w: WeatherDay, t: TFunc, lang: string): string {
  const kind =
    w.kind === 'nice'
      ? t('weatherNice')
      : w.kind === 'rainy'
        ? t('weatherRainy')
        : w.kind === 'cloudy'
          ? t('weatherCloudy')
          : t('weatherUnknown')
  // days without forecast data show no temperature — never an invented 0°
  const parts = [kind]
  if (w.tempMax != null && !w.noForecast) parts.push(`${w.tempMax}°`)
  if (w.code && !w.noForecast) parts.push(wmoText(w.code, lang))
  return parts.join(' · ')
}

export function mailtoUrl(subject: string, body: string): string {
  const b = body.length > 1700 ? `${body.slice(0, 1650)}\n…` : body
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(b)}`
}
