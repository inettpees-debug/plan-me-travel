// Real transit connections via the public VBB (Berlin/Brandenburg) HAFAS
// endpoint at v6.vbb.transport.rest — no API key, CORS enabled. It is
// community-run infrastructure: we cache, request sequentially and fall back
// silently to the planner's estimates whenever it is unreachable or the
// destination is outside the VBB network. Other regions would need another
// provider (kept behind this interface on purpose).

export interface TransitConnection {
  /** planned departure HH:MM (local time at the destination) */
  dep: string
  /** planned arrival HH:MM */
  arr: string
  /** total journey minutes, first departure to last arrival */
  minutes: number
  /** line names of the transit legs, e.g. ["S7", "U5"], max 3 */
  lines: string[]
}

const BASE = 'https://v6.vbb.transport.rest'
const cache = new Map<string, TransitConnection | null>()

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

/** The part of a hafas-rest-api journey we care about. */
interface HafasJourney {
  legs?: Array<{
    walking?: boolean
    plannedDeparture?: string
    plannedArrival?: string
    line?: { name?: string } | null
  }>
}

export function parseJourney(journey: HafasJourney | undefined): TransitConnection | null {
  const legs = (journey?.legs ?? []).filter(
    (l) => l.plannedDeparture || l.plannedArrival,
  )
  if (legs.length === 0) return null
  const first = legs.find((l) => l.plannedDeparture)
  const last = [...legs].reverse().find((l) => l.plannedArrival)
  if (!first?.plannedDeparture || !last?.plannedArrival) return null
  const depDate = new Date(first.plannedDeparture)
  const arrDate = new Date(last.plannedArrival)
  const minutes = Math.round((arrDate.getTime() - depDate.getTime()) / 60000)
  if (!Number.isFinite(minutes) || minutes <= 0) return null
  const lines = [
    ...new Set(
      legs
        .filter((l) => !l.walking && l.line?.name)
        .map((l) => l.line!.name as string),
    ),
  ].slice(0, 3)
  return {
    dep: first.plannedDeparture.slice(11, 16),
    arr: last.plannedArrival.slice(11, 16),
    minutes,
    lines,
  }
}

/**
 * Look up the next real connection from one POI to another, departing at
 * `depLocalISO` (an ISO datetime with explicit UTC offset, e.g. +01:00).
 * Returns null when the API is unreachable, the place is outside the
 * network, or no connection is found — callers then keep their estimate.
 */
export async function fetchTransitConnection(
  from: { name: string; lat: number; lng: number },
  to: { name: string; lat: number; lng: number },
  depLocalISO: string,
): Promise<TransitConnection | null> {
  const key = `${from.lat},${from.lng}>${to.lat},${to.lng}@${depLocalISO}`
  if (cache.has(key)) return cache.get(key) ?? null
  const url =
    `${BASE}/journeys?results=1&language=de` +
    `&from.address=${encodeURIComponent(from.name)}&from.latitude=${from.lat}&from.longitude=${from.lng}` +
    `&to.address=${encodeURIComponent(to.name)}&to.latitude=${to.lat}&to.longitude=${to.lng}` +
    `&departure=${encodeURIComponent(depLocalISO)}`
  const json = await fetchJson<{ journeys?: HafasJourney[] }>(url)
  const connection = parseJourney(json?.journeys?.[0]) ?? null
  cache.set(key, connection)
  return connection
}
