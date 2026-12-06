// Travel time matrix via OSRM table service, with honest haversine fallbacks.
// Demo servers are public infrastructure for light use; we cache aggressively
// and fall back silently so the app keeps working when they are unreachable.

import type { LegMode, Poi, TravelMatrix } from '../types'

const OSRM = {
  car: 'https://router.project-osrm.org/table/v1/driving',
  foot: 'https://routing.openstreetmap.de/routed-foot/table/v1/foot',
  bike: 'https://routing.openstreetmap.de/routed-bike/table/v1/bike',
}

const ROUTE = {
  car: 'https://router.project-osrm.org/route/v1/driving',
  foot: 'https://routing.openstreetmap.de/routed-foot/route/v1/foot',
  bike: 'https://routing.openstreetmap.de/routed-bike/route/v1/bike',
}

function profileOf(mode: LegMode): keyof typeof OSRM | null {
  if (mode === 'car') return 'car'
  if (mode === 'foot') return 'foot'
  if (mode === 'bike') return 'bike'
  return null // transit is estimated
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const la1 = (a.lat * Math.PI) / 180
  const la2 = (b.lat * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Straight-line estimate with mode-typical speed and overhead, rounded to 5 min. */
export function estimateMinutes(km: number, mode: LegMode): number {
  let speedKmh: number
  let overheadMin = 0
  switch (mode) {
    case 'foot':
      speedKmh = 4.5
      break
    case 'bike':
      speedKmh = 15
      break
    case 'car':
      speedKmh = 28
      overheadMin = 6
      break
    case 'transit':
      speedKmh = 20
      overheadMin = 9
      break
  }
  const m = (km / speedKmh) * 60 + overheadMin
  return Math.max(5, Math.ceil(m / 5) * 5)
}

const tableCache = new Map<string, { durations: number[][]; distances: number[][] } | null>()
const routeCache = new Map<string, Array<[number, number]> | null>()

function coordsString(pois: Poi[]): string {
  return pois.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(';')
}

async function fetchJson<T>(url: string, timeoutMs = 9000): Promise<T | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Build a symmetric travel-time matrix between all POIs for the selected
 * modes. Any of the modes may be used per leg: minutes(i,j) is the fastest
 * of them and legMode(i,j) says which one won. Returns estimated=true when
 * at least one used value is a straight-line estimate (transit always is).
 */
export async function buildMatrix(pois: Poi[], modes: LegMode[]): Promise<TravelMatrix> {
  const n = pois.length
  const selected = modes.length > 0 ? [...new Set(modes)] : ['foot' as LegMode]
  const estKm: number[][] = Array.from({ length: n }, () => Array(n).fill(0))
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const km = haversineKm(pois[i], pois[j])
      estKm[i][j] = km
      estKm[j][i] = km
    }
  }

  // one table per OSRM-backed mode (transit has none — estimated per leg)
  const tables = new Map<keyof typeof OSRM, { durations: number[][]; distances: number[][] } | null>()
  let anyMissing = selected.includes('transit')
  for (const mode of selected) {
    const profile = profileOf(mode)
    if (!profile || n < 2) {
      if (profile) anyMissing = true
      continue
    }
    const key = `${mode}:${n}:${coordsString(pois).slice(0, 400)}`
    let table = tableCache.get(key)
    if (table === undefined) {
      interface OSRMTable {
        distances?: number[][] | null
        durations?: number[][] | null
      }
      const json = await fetchJson<OSRMTable>(`${OSRM[profile]}/${coordsString(pois)}`)
      table =
        json?.durations && json?.distances
          ? { durations: json.durations, distances: json.distances }
          : null
      tableCache.set(key, table)
    }
    tables.set(profile, table)
    if (!table) anyMissing = true
  }

  const minutesFor = (mode: LegMode, i: number, j: number): number => {
    if (i === j) return 0
    const profile = profileOf(mode)
    const table = profile ? tables.get(profile) : undefined
    if (mode === 'transit' || !table) return estimateMinutes(estKm[i][j], mode)
    const sec = table.durations[i]?.[j]
    if (sec != null && sec > 0) return Math.max(3, Math.round(sec / 60))
    return estimateMinutes(estKm[i][j], mode)
  }
  const distanceFor = (mode: LegMode, i: number, j: number): number => {
    if (i === j) return 0
    const profile = profileOf(mode)
    const table = profile ? tables.get(profile) : undefined
    const m = table?.distances[i]?.[j]
    if (m != null && m > 0) return Math.round((m / 1000) * 10) / 10
    return Math.round(estKm[i][j] * 10) / 10
  }

  const minutes = (i: number, j: number): number => {
    let best = Infinity
    for (const mode of selected) {
      const m = minutesFor(mode, i, j)
      if (m < best) best = m
    }
    return best
  }
  const legMode = (i: number, j: number): LegMode => {
    let bestMode = selected[0]
    let best = Infinity
    for (const mode of selected) {
      const m = minutesFor(mode, i, j)
      if (m < best) {
        best = m
        bestMode = mode
      }
    }
    return bestMode
  }
  const distanceKm = (i: number, j: number): number => distanceFor(legMode(i, j), i, j)

  return { modes: selected, n, minutes, distanceKm, legMode, estimated: anyMissing }
}

/**
 * Route geometry for drawing a day's path on the map (selected day only).
 * Falls back to null → caller draws straight dashed lines.
 */
export async function fetchRoute(
  coords: Array<{ lat: number; lng: number }>,
  mode: LegMode,
): Promise<Array<[number, number]> | null> {
  if (coords.length < 2) return null
  const profile = profileOf(mode)
  const key = `${mode}:${coordsString(coords as Poi[])}`
  if (routeCache.has(key)) return routeCache.get(key) ?? null
  if (!profile) {
    routeCache.set(key, null)
    return null
  }
  const cs = coords.map((c) => `${c.lng.toFixed(5)},${c.lat.toFixed(5)}`).join(';')
  interface OSRMRoute {
    routes?: Array<{ geometry?: { coordinates?: Array<[number, number]> } }>
  }
  const json = await fetchJson<OSRMRoute>(`${ROUTE[profile]}/${cs}?overview=full&geometries=geojson`)
  const geom = json?.routes?.[0]?.geometry?.coordinates ?? null
  routeCache.set(key, geom)
  return geom
}
