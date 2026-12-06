// Explore places around the destination via the Overpass API (OpenStreetMap).
// Community-curated data: no ads, no paid rankings — the honest alternative to
// commercial map listings. The public servers are slow and often busy, so we
// try several mirrors, allow generous timeouts and surface errors clearly.

import type { Category } from '../types'

export interface ExplorerPlace {
  /** stable key: osm type + id */
  key: string
  name: string
  lat: number
  lng: number
  category: Category
  /** Wikidata Q-ID when the OSM object has one */
  wikidata?: string
  /** true for tourism=attraction or historic=* objects */
  classicTag: boolean
  /** metres from the trip destination */
  distanceM: number
  /** entry price in EUR when OSM carries a fee/charge tag */
  costEur?: number
  /** OSM wheelchair tag, when present (yes/limited/no) */
  wheelchair?: 'yes' | 'limited' | 'no'
}

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

/** OSM tag selectors per category we can explore. */
const CATEGORY_FILTERS: Record<Exclude<Category, 'event' | 'shopping' | 'other'>, string[]> = {
  museum: ['["tourism"="museum"]'],
  sightseeing: ['["tourism"="attraction"]', '["historic"~"^(monument|memorial|castle|ruins|fort|archaeological_site)$"]'],
  park: ['["leisure"~"^(park|garden)$"]'],
  viewpoint: ['["tourism"="viewpoint"]'],
  food: ['["amenity"~"^(restaurant|cafe)$"]'],
  nightlife: ['["amenity"~"^(bar|pub|nightclub)$"]'],
}

export const EXPLORABLE_CATEGORIES = Object.keys(CATEGORY_FILTERS) as Array<
  Exclude<Category, 'event' | 'shopping' | 'other'>
>

/** Pure: build the Overpass QL statement for a search around a point. */
export function buildOverpassQuery(
  center: { lat: number; lng: number },
  radiusM: number,
  categories: Array<Exclude<Category, 'event' | 'shopping' | 'other'>>,
  limit = 100,
): string {
  const selectors = categories.flatMap((c) => CATEGORY_FILTERS[c])
  const around = `(around:${radiusM},${center.lat},${center.lng})`
  const statements = selectors.flatMap((sel) => [`node${sel}${around}`, `way${sel}${around}`])
  return `[out:json][timeout:50];(${statements.join(';')};);out center ${limit};`
}

interface OverpassElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lng?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

/** Pure: turn a raw Overpass response into deduplicated, named places. */
export function parseOverpass(
  elements: OverpassElement[],
  center: { lat: number; lng: number },
): ExplorerPlace[] {
  const seen = new Set<string>()
  const out: ExplorerPlace[] = []
  for (const el of elements) {
    const tags = el.tags ?? {}
    const name = tags.name
    if (!name) continue
    const lat = el.lat ?? el.center?.lat
    const lng = el.lng ?? el.lon ?? el.center?.lon
    if (lat == null || lng == null) continue
    const key = `${el.type}/${el.id}`
    if (seen.has(key)) continue
    seen.add(key)
    const category = classify(tags)
    if (!category) continue
    const classicTag = tags.tourism === 'attraction' || 'historic' in tags
    const qid = tags.wikidata?.startsWith('Q') ? tags.wikidata : undefined
    // OSM often carries fee=yes/no; numeric charge tags are rare but used
    let costEur: number | undefined
    if (tags.charge) {
      const n = Number(tags.charge.replace(/[^\d.,]/g, '').replace(',', '.'))
      if (Number.isFinite(n) && n > 0) costEur = n
    }
    out.push({
      key,
      name,
      lat,
      lng,
      category,
      wikidata: qid,
      classicTag,
      distanceM: haversineM(center, { lat, lng }),
      costEur,
      ...(tags.wheelchair === 'yes' || tags.wheelchair === 'limited' || tags.wheelchair === 'no'
        ? { wheelchair: tags.wheelchair as 'yes' | 'limited' | 'no' }
        : {}),
    })
  }
  return out
}

function haversineM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371000
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const la1 = (a.lat * Math.PI) / 180
  const la2 = (b.lat * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(h)))
}

function classify(tags: Record<string, string>): Category | null {
  const { tourism, historic, leisure, amenity } = tags
  if (tourism === 'museum') return 'museum'
  if (tourism === 'viewpoint') return 'viewpoint'
  if (tourism === 'attraction') return 'sightseeing'
  if (historic) return 'sightseeing'
  if (leisure === 'park' || leisure === 'garden') return 'park'
  if (amenity === 'restaurant' || amenity === 'cafe') return 'food'
  if (amenity === 'bar' || amenity === 'pub' || amenity === 'nightclub') return 'nightlife'
  return null
}

/**
 * Query Overpass for places of the given categories around the trip center.
 * Throws when every mirror fails — the UI shows an honest error message.
 */
export async function exploreArea(
  center: { lat: number; lng: number },
  radiusM: number,
  categories: Array<Exclude<Category, 'event' | 'shopping' | 'other'>>,
): Promise<ExplorerPlace[]> {
  const query = buildOverpassQuery(center, radiusM, categories)
  let lastError: Error | null = null
  for (const base of MIRRORS) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 55000)
    try {
      const res = await fetch(`${base}?data=${encodeURIComponent(query)}`, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'plan-me-travel/0.2' },
      })
      if (!res.ok) {
        lastError = new Error(`overpass ${res.status}`)
        continue
      }
      const json = (await res.json()) as { elements?: OverpassElement[] }
      return parseOverpass(json.elements ?? [], center)
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))
    } finally {
      clearTimeout(timer)
    }
  }
  throw lastError ?? new Error('overpass unreachable')
}
