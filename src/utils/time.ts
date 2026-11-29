// Local-time helpers. ISO dates are handled as plain "YYYY-MM-DD" strings and
// parsed manually to avoid UTC off-by-one bugs.

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

export function toISODate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function dateRange(startISO: string, endISO: string, maxDays = 21): string[] {
  const out: string[] = []
  const start = parseISODate(startISO)
  const end = parseISODate(endISO)
  for (let d = new Date(start); d <= end && out.length < maxDays; d.setDate(d.getDate() + 1)) {
    out.push(toISODate(d))
  }
  return out
}

export function minutesToHHMM(min: number): string {
  const m = Math.max(0, Math.round(min))
  const h = Math.floor(m / 60)
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

/** weekday: 0 = Sunday … 6 = Saturday */
export function weekdayOf(isoDate: string): number {
  return parseISODate(isoDate).getDay()
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso)
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

export function daysBetween(aISO: string, bISO: string): number {
  const a = parseISODate(aISO).getTime()
  const b = parseISODate(bISO).getTime()
  return Math.round((b - a) / 86400000)
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

/**
 * Build an ISO datetime with explicit offset, e.g.
 * ("2026-12-08", "11:15", 3600) → "2026-12-08T11:15:00+01:00".
 * HAFAS-style APIs read naive datetimes as UTC, so the offset must be explicit.
 * Falls back to "Z" for a zero offset.
 */
export function localISOWithOffset(date: string, hhmm: string, tzOffsetSec: number): string {
  const offsetStr = offsetString(tzOffsetSec)
  return `${date}T${hhmm}:00${offsetStr}`
}

export function offsetString(tzOffsetSec: number): string {
  const sign = tzOffsetSec < 0 ? '-' : '+'
  const abs = Math.abs(tzOffsetSec)
  const h = Math.floor(abs / 3600)
  const m = Math.floor((abs % 3600) / 60)
  if (h === 0 && m === 0) return 'Z'
  return `${sign}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
