// Nominatim geocoding (search + reverse), rate-limited and debounced by callers.

import type { Category } from '../types'
import { haversineKm } from './osrm'

export interface NominatimResult {
  name: string
  lat: number
  lng: number
  category: Category
}

/** results farther than this from the trip destination look wrong for the
 *  trip (worldwide-fallback hit) and need an explicit confirmation */
export const FAR_RESULT_KM = 25

/** Pure: distance in km between a search result and the trip destination. */
export function resultDistanceKm(
  r: { lat: number; lng: number },
  center: { lat: number; lng: number },
): number {
  return haversineKm(center, r)
}

const BASE = 'https://nominatim.openstreetmap.org'

const MIN_QUERY_MS = 1100 // Nominatim asks for max 1 request/second
let lastRequest = 0

async function throttle(): Promise<void> {
  const wait = lastRequest + MIN_QUERY_MS - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  lastRequest = Date.now()
}

/** Pure: build the viewbox (left,top,right,bottom) around a point in degrees. */
export function viewboxAround(lat: number, lng: number, degLat = 0.35): string {
  const degLng = degLat / Math.max(0.25, Math.cos((lat * Math.PI) / 180))
  return `${(lng - degLng).toFixed(4)},${(lat + degLat).toFixed(4)},${(lng + degLng).toFixed(4)},${(lat - degLat).toFixed(4)}`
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

/**
 * Search places by name. When `near` is given, the search is bounded to a
 * box around the trip destination (finds "Park" in Berlin, not in Bolivia);
 * if that yields nothing, it automatically retries worldwide so events and
 * one-off venues are still findable.
 */
export async function searchPlaces(
  query: string,
  lang: string,
  signal?: AbortSignal,
  near?: { lat: number; lng: number },
): Promise<NominatimResult[]> {
  if (!query.trim()) return []
  const run = async (bounded: boolean): Promise<NominatimResult[]> => {
    await throttle()
    let url =
      `${BASE}/search?format=jsonv2&limit=12&addressdetails=0&accept-language=${lang}` +
      `&q=${encodeURIComponent(query)}`
    if (bounded && near) {
      url += `&viewbox=${encodeURIComponent(viewboxAround(near.lat, near.lng))}&bounded=1`
    }
    const res = await fetch(url, { signal })
    if (!res.ok) throw new Error(`nominatim ${res.status}`)
    return mapResults(await res.json())
  }
  if (near) {
    const local = await run(true)
    if (local.length > 0) return local
    return run(false)
  }
  return run(false)
}

function mapResults(json: Array<{
  display_name: string
  lat: string
  lon: string
  category?: string
  type?: string
}>): NominatimResult[] {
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
