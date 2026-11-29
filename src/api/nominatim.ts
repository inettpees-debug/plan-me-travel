// Nominatim geocoding (search + reverse), rate-limited and debounced by callers.

import type { Category } from '../types'

export interface NominatimResult {
  name: string
  lat: number
  lng: number
  category: Category
}

const BASE = 'https://nominatim.openstreetmap.org'

const MIN_QUERY_MS = 1100 // Nominatim asks for max 1 request/second
let lastRequest = 0

async function throttle(): Promise<void> {
  const wait = lastRequest + MIN_QUERY_MS - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  lastRequest = Date.now()
}

function mapCategory(cat: string, type: string): Category {
  const c = `${cat}/${type}`
  if (/museum|aquarium|zoo|gallery|planetarium/.test(c)) return 'museum'
  if (/park|garden|forest|nature_reserve/.test(c)) return 'park'
  if (/attraction|monument|memorial|castle|ruins|stadium|city|town|village/.test(c))
    return 'sightseeing'
  if (/viewpoint|peak|hill/.test(c)) return 'viewpoint'
  if (/restaurant|cafe|bar|fast_food|pub|biergarten|food/.test(c)) return 'food'
  if (/shop|mall|marketplace|supermarket/.test(c)) return 'shopping'
  if (/nightclub|theatre|cinema/.test(c)) return 'nightlife'
  if (/events|venue/.test(c)) return 'event'
  return 'other'
}

export async function searchPlaces(
  query: string,
  lang: string,
  signal?: AbortSignal,
): Promise<NominatimResult[]> {
  if (!query.trim()) return []
  await throttle()
  const url =
    `${BASE}/search?format=jsonv2&limit=8&addressdetails=0&accept-language=${lang}` +
    `&q=${encodeURIComponent(query)}`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`nominatim ${res.status}`)
  const json = (await res.json()) as Array<{
    display_name: string
    lat: string
    lon: string
    category?: string
    type?: string
  }>
  return json.map((r) => ({
    name: r.display_name.split(',')[0],
    lat: Number(r.lat),
    lng: Number(r.lon),
    category: mapCategory(r.category ?? '', r.type ?? ''),
  }))
}

export async function reverseName(
  lat: number,
  lng: number,
  lang: string,
): Promise<{ name: string; category: string } | null> {
  await throttle()
  const url =
    `${BASE}/reverse?format=jsonv2&accept-language=${lang}` +
    `&lat=${lat}&lon=${lng}`
  const res = await fetch(url)
  if (!res.ok) return null
  const json = (await res.json()) as {
    name?: string
    display_name?: string
    category?: string
    type?: string
  }
  const name = json.name || json.display_name?.split(',')[0]
  if (!name) return null
  return { name, category: mapCategory(json.category ?? '', json.type ?? '') }
}
