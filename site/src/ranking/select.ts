// Auswahl- und Ranking-Funktionen – rein und getestet (wie buildPlan).
// Später steuert hier ein Algorithmus die Inhalte, ohne dass die UI angefasst
// wird. Eingeloggt liefern B1 (Trips) und B2 (GET /auth/me/preferences) und
// Open-Meteo dieselben Strukturen; ausgeloggt die Demo-Daten.
import type { EventItem, PixelAsset, UserContext } from '../data/types'

export interface AssetPrefs {
  /** B2-Form: normalisierte Kategorie-Scores (0..1) */
  categories?: Record<string, number>
  /** Demo-Profil-Form: Top-Kategorien in Reihenfolge */
  topCategories?: string[]
}

export interface AssetContext {
  kind?: PixelAsset['kind']
  city?: string
  limit?: number
}

/** Kategorie-Gewicht: B2-Scores wenn da, sonst Rang aus topCategories. */
function categoryWeights(prefs?: AssetPrefs): Map<string, number> {
  const weights = new Map<string, number>()
  if (prefs?.categories) {
    for (const [cat, score] of Object.entries(prefs.categories)) {
      if (typeof score === 'number') weights.set(cat, score)
    }
    return weights
  }
  if (prefs?.topCategories) {
    const n = prefs.topCategories.length
    prefs.topCategories.forEach((cat, i) => weights.set(cat, n - i))
  }
  return weights
}

/**
 * Rangliste der Bilder: nach Kontext gefiltert (kind/city), nach
 * Kategorie-Überlappung mit den Vorlieben sortiert. Ohne prefs gilt die
 * kuratierte Reihenfolge der Daten (fallback: curated). Stabil: gleiche
 * Scores behalten die Datenreihenfolge.
 */
export function rankAssets(
  assets: PixelAsset[],
  prefs?: AssetPrefs,
  context?: AssetContext,
): PixelAsset[] {
  let list = assets
  if (context?.kind) list = list.filter((a) => a.kind === context.kind)
  if (context?.city) list = list.filter((a) => a.city === context.city)
  if (context?.limit != null) list = list.slice(0, context.limit)

  const weights = categoryWeights(prefs)
  if (weights.size === 0) return [...list] // kuratiert

  const score = (a: PixelAsset): number =>
    a.categories.reduce((sum, cat) => sum + (weights.get(cat) ?? 0), 0)

  return [...list]
    .map((a, i) => ({ a, s: score(a), i }))
    .sort((x, y) => y.s - x.s || x.i - y.i)
    .map(({ a }) => a)
}

/** ISO-Datum-Strings vergleichen (YYYY-MM-DD). */
function byDate(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** Event ist noch nicht vorbei (end ?? start >= today). */
export function isUpcoming(event: EventItem, today: string): boolean {
  const last = event.end ?? event.start
  return byDate(last, today) >= 0
}

/** Kommende Events, chronologisch, gedeckelt. */
export function upcomingEvents(
  events: EventItem[],
  today: string,
  limit?: number,
  /** Regionen-Filter (z. B. Geschäftsreisen-Seite: DACH + Europa, aus den Daten) */
  regions?: string[],
): EventItem[] {
  const list = events
    .filter((e) => isUpcoming(e, today))
    .filter((e) => (regions ? regions.includes(e.region) : true))
    .sort((a, b) => byDate(a.start, b.start))
  return limit != null ? list.slice(0, limit) : list
}

/**
 * Das nächste passende Event für „Nächstes Event für dich“:
 * nur kommende; Region-Treffer und Interessen (Stadt-/Namensmatch) zählen,
 * dann Nähe zum Datum. Ohne Treffer null => Kachel wird ausgeblendet
 * (select.hideIfEmpty).
 */
export function pickNextEvent(
  events: EventItem[],
  user: UserContext,
  today: string,
): EventItem | null {
  const candidates = events.filter((e) => isUpcoming(e, today))
  if (candidates.length === 0) return null

  const interestHit = (e: EventItem): number => {
    const hay = `${e.name} ${e.city} ${e.country}`.toLowerCase()
    return user.interests.reduce(
      (n, tag) => n + (hay.includes(tag.toLowerCase()) ? 1 : 0),
      0,
    )
  }

  return [...candidates]
    .map((e) => ({
      e,
      score:
        (e.region === user.region ? 1000 : 0) +
        interestHit(e) * 100 -
        Math.max(0, byDate(e.start, today) > 0 ? daysBetween(today, e.start) : 0),
    }))
    .sort((a, b) => b.score - a.score || byDate(a.e.start, b.e.start))
    .map(({ e }) => e)[0] ?? null
}

/** Tagesdifferenz zwischen zwei ISO-Daten (nur fürs Ranking, grob ausreichend). */
function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00Z`).getTime()
  const to = new Date(`${toIso}T00:00:00Z`).getTime()
  return Math.round((to - from) / 86_400_000)
}

// ---------- reine Formatierer (Event-Datum) ----------

export interface EventDateParts {
  /** großer Tag der Pixelify-Zahl, z. B. "14" */
  big: string
  /** range-Zeile, z. B. "–16. Jan"; ohne end: Kurzmonat des Starts */
  range: string
  /** Jahr, z. B. "2027" */
  year: string
}

/** Datumsteile für die Event-Kachel; months = 12 kurze Monatsnamen. */
export function formatEventDate(event: EventItem, months: string[]): EventDateParts {
  const start = event.start
  const year = start.slice(0, 4)
  const startDay = String(Number(start.slice(8, 10)))
  if (!event.end || event.end === start) {
    return { big: startDay, range: months[Number(start.slice(5, 7)) - 1], year }
  }
  const end = event.end
  const endDay = String(Number(end.slice(8, 10)))
  const endMonth = months[Number(end.slice(5, 7)) - 1]
  return { big: startDay, range: `–${endDay}. ${endMonth}`, year }
}

/** Kurzer Event-Name: "DLD (Digital-Life-Design)" => "DLD". */
export function shortEventName(name: string): string {
  const cut = name.split(' (')[0]
  return cut.length > 0 ? cut : name
}

/** Kompaktes Datum für die Event-Liste: "14.–16.01.", eintägig "27.01.". */
export function formatEventCompact(event: EventItem): string {
  const startDay = String(Number(event.start.slice(8, 10)))
  const startMonth = event.start.slice(5, 7)
  if (!event.end || event.end === event.start) return `${startDay}.${startMonth}.`
  const endDay = String(Number(event.end.slice(8, 10)))
  const endMonth = event.end.slice(5, 7)
  if (endMonth === startMonth) return `${startDay}.–${endDay}.${endMonth}.`
  return `${startDay}.${startMonth}.–${endDay}.${endMonth}.`
}
