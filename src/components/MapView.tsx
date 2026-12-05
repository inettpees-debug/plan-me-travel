import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import {
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { useStore } from '../store'
import { useT } from '../i18n'
import { searchPlaces, reverseName, type NominatimResult } from '../api/nominatim'
import { fetchRoute } from '../api/osrm'
import { addPoiToTrip, updatePoiInTrip } from '../actions'
import type { PlanResult, Trip } from '../types'

interface MapViewProps {
  trip: Trip
  /** active plan; markers get numbers of the selected day */
  plan: PlanResult | null
  activeDay: number
  /** show all days' routes faintly + selected day boldly */
  selectedPoiId?: string | null
}

function markerIcon(label: string, variant: 'plain' | 'numbered' | 'selected' | 'home'): L.DivIcon {
  return L.divIcon({
    className: `marker-wrap marker-${variant}`,
    html:
      variant === 'home'
        ? `<span class="marker-label"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/></svg></span>`
        : `<span class="marker-label">${label}</span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
  })
}

export default function MapView({ trip, plan, activeDay, selectedPoiId }: MapViewProps) {
  const { t, lang } = useT()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<NominatimResult[]>([])
  const [searching, setSearching] = useState(false)
  const [pinMode, setPinMode] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const day = plan?.days[activeDay]
  const plannedOrder = useMemo(() => {
    const m = new Map<string, number>()
    if (day) {
      const stops = [...day.stops].sort((a, b) => a.start.localeCompare(b.start))
      stops.forEach((s, i) => m.set(s.poiId, i + 1))
    }
    return m
  }, [day])

  const plannedPoiIds = useMemo(() => new Set(plannedOrder.keys()), [plannedOrder])

  // route geometry for the selected day, starting (and ending) at the
  // accommodation when one is set
  const [routeCoords, setRouteCoords] = useState<Array<[number, number]> | null>(null)
  useEffect(() => {
    let cancelled = false
    setRouteCoords(null)
    if (!day || day.stops.length < 2) return
    const home = trip.accommodation
      ? [{ lat: trip.accommodation.lat, lng: trip.accommodation.lng }]
      : []
    const coords = [
      ...home,
      ...[...day.stops]
        .sort((a, b) => a.start.localeCompare(b.start))
        .map((s) => {
          const poi = trip.pois.find((p) => p.id === s.poiId)
          return poi ? { lat: poi.lat, lng: poi.lng } : null
        })
        .filter((c): c is { lat: number; lng: number } => c != null),
    ]
    fetchRoute(coords, trip.transport).then((geom) => {
      if (cancelled) return
      setRouteCoords(geom && geom.length > 1 ? geom.map(([lng, lat]) => [lat, lng]) : null)
    })
    return () => {
      cancelled = true
    }
  }, [day, trip.transport, trip.pois, trip.accommodation])

  async function doSearch(q: string) {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setSearching(true)
    setResults([])
    try {
      // bounded to the destination first, worldwide fallback inside the API
      const r = await searchPlaces(q, lang, ctrl.signal, { lat: trip.lat, lng: trip.lng })
      setResults(r)
    } catch (err) {
      if (!ctrl.signal.aborted) {
        useStore.getState().setToast(t('searchFailed'))
      }
    } finally {
      setSearching(false)
    }
  }

  function handleMapClick(lat: number, lng: number) {
    if (!pinMode) return
    const placeholder = t('locating')
    const poiId = addPoiToTrip(trip.id, { name: placeholder, lat, lng, category: 'other' }, 'optional')
    if (!poiId) return
    reverseName(lat, lng, lang)
      .then((found) => {
        updatePoiInTrip(trip.id, poiId, {
          name: found?.name ?? `Pin ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          ...(found ? { category: found.category as Trip['pois'][number]['category'] } : {}),
        })
      })
      .catch(() => {
        updatePoiInTrip(trip.id, poiId, { name: `Pin ${lat.toFixed(4)}, ${lng.toFixed(4)}` })
      })
  }

  return (
    <div className={`map-wrap${pinMode ? ' pin-mode' : ''}`}>
      <MapContainer
        center={[trip.lat, trip.lng]}
        zoom={trip.zoom}
        className="leaflet-shell"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds trip={trip} plan={plan} activeDay={activeDay} />
        <ClickHandler onClick={handleMapClick} enabled={pinMode} />

        {routeCoords && <Polyline positions={routeCoords} pathOptions={{ color: '#1d5fbf', weight: 3 }} />}
        {!routeCoords && day && day.stops.length >= 2 && (
          <Polyline
            positions={sortStops(day, trip).map((s) => {
              const poi = trip.pois.find((p) => p.id === s.poiId)
              return poi ? [poi.lat, poi.lng] : null
            }).filter((p): p is [number, number] => p != null)}
            pathOptions={{ color: '#1d5fbf', weight: 2, dashArray: '4 6' }}
          />
        )}

        {trip.accommodation && (
          <Marker
            position={[trip.accommodation.lat, trip.accommodation.lng]}
            icon={markerIcon('', 'home')}
            title={trip.accommodation.name}
            eventHandlers={{
              click: () => {
                if (pinMode) return
                useStore.getState().setToast(
                  `${t('homeBase')}: ${trip.accommodation?.name ?? ''}`,
                )
              },
            }}
          />
        )}

        {trip.pois.map((poi) => {
          const num = plannedOrder.get(poi.id)
          const inActiveDay = plannedPoiIds.has(poi.id)
          const variant =
            selectedPoiId === poi.id
              ? 'selected'
              : num && inActiveDay
                ? 'numbered'
                : 'plain'
          return (
            <Marker
              key={poi.id}
              position={[poi.lat, poi.lng]}
              icon={markerIcon(num ? String(num) : '•', variant)}
              title={poi.name}
              eventHandlers={{
                click: () => {
                  if (pinMode) return
                  useStore.getState().setToast(poi.name)
                },
              }}
            />
          )
        })}
      </MapContainer>

      <div className="map-search card">
        <input
          value={query}
          placeholder={t('searchPlaceholder')}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') doSearch(query)
          }}
          aria-label={t('searchPlaceholder')}
        />
        <button className="btn btn-small" onClick={() => doSearch(query)}>
          ↵
        </button>
        {searching && <span className="small muted">…</span>}
        {results.length > 0 && (
          <ul className="result-list map-results">
            {results.map((r) => (
              <li key={`${r.lat},${r.lng},${r.name}`}>
                <button
                  onClick={() => {
                    addPoiToTrip(trip.id, r)
                    setResults([])
                    setQuery('')
                  }}
                >
                  <span>{r.name}</span>
                  <span className="small muted">{categoryFallback(t, r.category)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        className={`btn map-pin-toggle${pinMode ? ' active' : ''}`}
        aria-pressed={pinMode}
        onClick={() => setPinMode(!pinMode)}
      >
        {pinMode ? t('addPinActive') : t('addPinMode')}
      </button>

      <div className="map-attribution small">{t('osmCredits')}</div>
    </div>
  )
}

function categoryFallback(t: ReturnType<typeof useT>['t'], cat: string): string {
  const map: Record<string, string> = {
    museum: t('catMuseum'),
    park: t('catPark'),
    sightseeing: t('catSightseeing'),
    viewpoint: t('catViewpoint'),
    food: t('catFood'),
    shopping: t('catShopping'),
    nightlife: t('catNightlife'),
    event: t('catEvent'),
    other: t('catOther'),
  }
  return map[cat] ?? t('catOther')
}

function sortStops(day: NonNullable<PlanResult['days'][number]>, trip: Trip) {
  const order = [...day.stops].sort((a, b) => a.start.localeCompare(b.start))
  return order.filter((s) => trip.pois.some((p) => p.id === s.poiId))
}

function FitBounds({ trip, plan, activeDay }: { trip: Trip; plan: PlanResult | null; activeDay: number }) {
  const map = useMap()
  const points = useMemo(() => {
    const day = plan?.days[activeDay]
    if (day && day.stops.length > 0) {
      const pts = day.stops
        .map((s) => trip.pois.find((p) => p.id === s.poiId))
        .filter((p): p is Trip['pois'][number] => p != null)
        .map((p) => [p.lat, p.lng] as [number, number])
      if (pts.length > 0) return pts
    }
    if (trip.pois.length > 0) return trip.pois.map((p) => [p.lat, p.lng] as [number, number])
    return null
  }, [trip, plan, activeDay])

  useEffect(() => {
    if (points && points.length === 1) {
      map.setView(points[0], 13)
    } else if (points && points.length > 1) {
      map.fitBounds(L.latLngBounds(points).pad(0.18))
    } else {
      map.setView([trip.lat, trip.lng], trip.zoom)
    }
  }, [points, map, trip.lat, trip.lng, trip.zoom])

  return null
}

function ClickHandler({ onClick, enabled }: { onClick: (lat: number, lng: number) => void; enabled: boolean }) {
  const handler = useRef(onClick)
  handler.current = onClick
  useMapEvents({
    click(e) {
      if (enabled) handler.current(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}
