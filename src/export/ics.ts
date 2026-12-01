// RFC 5545 calendar export. Floating local times (no VTIMEZONE) keep the file
// simple and import correctly into Google/Apple/Outlook for typical trips.

import type { PlanResult, Trip } from '../types'
import type { TFunc } from '../i18n'
import { categoryLabelKey } from '../planner/categories'
import { hhmmToMinutes, minutesToHHMM } from '../utils/time'

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function icsDate(date: string, hhmm: string): string {
  return `${date.replaceAll('-', '')}T${hhmm.replaceAll(':', '')}00`
}

function escapeText(s: string): string {
  return s
    .replaceAll('\\', '\\\\')
    .replaceAll('\n', '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;')
}

/** Split lines to max ~75 chars to satisfy picky parsers. */
function foldLine(line: string): string {
  if (line.length <= 74) return line
  const parts: string[] = [line.slice(0, 74)]
  let rest = line.slice(74)
  while (rest.length > 0) {
    parts.push(` ${rest.slice(0, 73)}`)
    rest = rest.slice(73)
  }
  return parts.join('\r\n')
}

export function buildIcs(trip: Trip, plan: PlanResult, t: TFunc): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Plan me Travel//Trip Planner//DE',
    'CALSCALE:GREGORIAN',
  ]
  for (const day of plan.days) {
    const stops = [...day.stops].sort((a, b) => hhmmToMinutes(a.start) - hhmmToMinutes(b.start))
    for (const stop of stops) {
      const poi = trip.pois[stop.poiIdx]
      lines.push('BEGIN:VEVENT')
      lines.push(`UID:${trip.id}-${stop.poiId}@plan-me-travel`)
      lines.push(`DTSTAMP:${stamp()}`)
      lines.push(`DTSTART:${icsDate(day.date, stop.start)}`)
      lines.push(`DTEND:${icsDate(day.date, stop.end)}`)
      lines.push(foldLine(`SUMMARY:${escapeText(poi.name)}`))
      const leg = day.legs.find((l) => l.toIdx === stop.poiIdx)
      const descParts = [t(categoryLabelKey(poi.category))]
      if (poi.note) descParts.push(poi.note)
      if (leg) descParts.push(t('travelBefore', { min: leg.minutes }))
      lines.push(foldLine(`DESCRIPTION:${escapeText(descParts.join(' / '))}`))
      lines.push(foldLine(`LOCATION:${escapeText(`${poi.name}, ${trip.destination}`)}`))
      lines.push(`GEO:${poi.lat.toFixed(5)};${poi.lng.toFixed(5)}`)
      if (stop.fixed) lines.push(foldLine(`DESCRIPTION:${escapeText(t('fixedBadge'))}`))
      lines.push('END:VEVENT')
    }
    // breaks become their own calendar blocks
    for (const b of day.breaks) {
      const end = minutesToHHMM(hhmmToMinutes(b.start) + b.minutes)
      lines.push('BEGIN:VEVENT')
      lines.push(`UID:${trip.id}-${day.date}-break-${b.kind}@plan-me-travel`)
      lines.push(`DTSTAMP:${stamp()}`)
      lines.push(`DTSTART:${icsDate(day.date, b.start)}`)
      lines.push(`DTEND:${icsDate(day.date, end)}`)
      lines.push(
        foldLine(
          `SUMMARY:${escapeText(
            b.kind === 'lunch' ? t('lunchBreak') : t('coffeeBreak'),
          )}`,
        ),
      )
      lines.push('END:VEVENT')
    }
  }
  lines.push('END:VCALENDAR')
  return lines.map((l) => foldLine(l)).join('\r\n')
}

function stamp(): string {
  const d = new Date()
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  )
}

export function downloadIcs(trip: Trip, plan: PlanResult, t: TFunc): void {
  const ics = buildIcs(trip, plan, t)
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  triggerDownload(blob, `${safeName(trip)}.ics`)
}

export function downloadJson(trip: Trip): void {
  const blob = new Blob([JSON.stringify(trip, null, 2)], { type: 'application/json' })
  triggerDownload(blob, `${safeName(trip)}.json`)
}

function safeName(trip: Trip): string {
  const base = trip.name || trip.destination || 'trip'
  return base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
