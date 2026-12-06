// Trip mutations used from several views.

import { useStore, uid } from './store'
import { DEFAULT_DURATION } from './planner/categories'
import type { Category, Priority } from './types'

export function addPoiToTrip(
  tripId: string,
  poi: {
    name: string
    lat: number
    lng: number
    category: Category
    costEur?: number
    wheelchair?: 'yes' | 'limited' | 'no'
  },
  priority: Priority = 'nice',
): string | null {
  const store = useStore.getState()
  const trip = store.trips.find((t) => t.id === tripId)
  if (!trip) return null
  const newPoi = {
    id: uid(),
    name: poi.name,
    lat: poi.lat,
    lng: poi.lng,
    category: poi.category,
    durationMin: DEFAULT_DURATION[poi.category],
    priority,
    ...(poi.costEur != null ? { costEur: poi.costEur } : {}),
    ...(poi.wheelchair != null ? { wheelchair: poi.wheelchair } : {}),
  }
  store.updateTrip(tripId, { pois: [...trip.pois, newPoi] })
  store.resetPlan()
  return newPoi.id
}

export function removePoiFromTrip(tripId: string, poiId: string): void {
  const store = useStore.getState()
  const trip = store.trips.find((t) => t.id === tripId)
  if (!trip) return
  store.updateTrip(tripId, { pois: trip.pois.filter((p) => p.id !== poiId) })
  store.resetPlan()
}

export function updatePoiInTrip(
  tripId: string,
  poiId: string,
  patch: {
    category?: Category
    durationMin?: number
    priority?: Priority
    name?: string
    fixedStart?: string
    fixedDate?: string
    pinnedDay?: string
    pinnedOrder?: number
    costEur?: number
    wheelchair?: 'yes' | 'limited' | 'no'
  },
): void {
  const store = useStore.getState()
  const trip = store.trips.find((t) => t.id === tripId)
  if (!trip) return
  store.updateTrip(tripId, {
    pois: trip.pois.map((p) => (p.id === poiId ? { ...p, ...patch } : p)),
  })
  store.resetPlan()
}
