import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { InspoIdea, Lang, PlanResult, Preferences, Trip, View, WeatherDay } from './types'

interface AppState {
  lang: Lang
  trips: Trip[]
  activeTripId: string | null
  view: View
  plan: PlanResult | null
  planning: boolean
  weather: WeatherDay[]
  weatherError: string | null
  weatherTripKey: string
  toast: string | null
  /** global inspiration board, independent of trips */
  ideas: InspoIdea[]
  /** B1 server account – null when logged out (localStorage keeps working) */
  auth: { userId: string | null; email: string | null }
  /** B2 preference profile from the server – derived data, deliberately NOT persisted */
  prefs: Preferences | null

  setLang: (lang: Lang) => void
  setView: (view: View) => void
  setToast: (msg: string | null) => void
  createTrip: (partial: Partial<Trip>) => string
  upsertTrip: (trip: Trip) => void
  deleteTrip: (id: string) => void
  setActiveTrip: (id: string | null) => void
  updateTrip: (id: string, patch: Partial<Trip>) => void
  setPlan: (plan: PlanResult | null) => void
  setPlanning: (v: boolean) => void
  setWeather: (days: WeatherDay[], tripKey: string, error?: string | null) => void
  resetPlan: () => void
  addIdea: (idea: Omit<InspoIdea, 'id' | 'addedAt'>) => string
  removeIdea: (id: string) => void
  updateIdea: (id: string, patch: Partial<InspoIdea>) => void
  setAuth: (auth: { userId: string; email: string } | null) => void
  /** replaces all trips after a server merge (sync only – never from views) */
  replaceAllTrips: (trips: Trip[]) => void
  setPrefs: (prefs: Preferences | null) => void
}

function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

function isoInDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${dd}`
}

export function emptyTrip(): Trip {
  return {
    id: uid(),
    name: '',
    destination: '',
    lat: 52.52,
    lng: 13.405,
    zoom: 12,
    startDate: isoInDays(14),
    endDate: isoInDays(16),
    dayStart: '09:00',
    dayEnd: '20:00',
    transport: ['transit'],
    pace: 'normal',
    pois: [],
    lunchMin: 45,
    coffeeBreakMin: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

/**
 * Pure: upgrade persisted state written before the multi-mode change
 * (version 0 stored `transport: 'transit'`, now an array of modes).
 * Missing/invalid values fall back to the old default.
 */
export function migratePersisted(persisted: unknown, version: number): unknown {
  if (version >= 1) return persisted
  const state = persisted as { trips?: Array<Record<string, unknown>> }
  if (Array.isArray(state?.trips)) {
    state.trips = state.trips.map((tr) => ({
      ...tr,
      transport: Array.isArray(tr.transport)
        ? tr.transport
        : [typeof tr.transport === 'string' ? tr.transport : 'transit'],
    }))
  }
  return state
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      lang: 'de',
      trips: [],
      activeTripId: null,
      view: 'setup',
      plan: null,
      planning: false,
      weather: [],
      weatherError: null,
      weatherTripKey: '',
      toast: null,
      ideas: [],
      auth: { userId: null, email: null },
      prefs: null,

      setLang: (lang) => set({ lang }),
      setView: (view) => set({ view }),
      setToast: (toast) => set({ toast }),

      createTrip: (partial) => {
        const trip = { ...emptyTrip(), ...partial }
        set((s) => ({
          trips: [...s.trips, trip],
          activeTripId: trip.id,
          view: 'setup',
          plan: null,
          weather: [],
          weatherTripKey: '',
        }))
        return trip.id
      },

      upsertTrip: (trip) =>
        set((s) => {
          const exists = s.trips.some((t) => t.id === trip.id)
          const stamped = { ...trip, updatedAt: Date.now() }
          return {
            trips: exists
              ? s.trips.map((t) => (t.id === trip.id ? stamped : t))
              : [...s.trips, stamped],
          }
        }),

      deleteTrip: (id) =>
        set((s) => {
          const trips = s.trips.filter((t) => t.id !== id)
          const activeTripId = s.activeTripId === id ? (trips[0]?.id ?? null) : s.activeTripId
          return { trips, activeTripId, plan: null, view: 'setup' }
        }),

      setActiveTrip: (id) =>
        set(() => ({
          activeTripId: id,
          view: 'setup',
          plan: null,
          weather: [],
          weatherTripKey: '',
        })),

      updateTrip: (id, patch) =>
        set((s) => ({
          trips: s.trips.map((t) =>
            t.id === id ? { ...t, ...patch, updatedAt: Date.now() } : t,
          ),
        })),

      setPlan: (plan) => set({ plan }),
      setPlanning: (v) => set({ planning: v }),
      setWeather: (days, tripKey, error = null) =>
        set({ weather: days, weatherTripKey: tripKey, weatherError: error }),
      resetPlan: () => set({ plan: null }),

      addIdea: (idea) => {
        const id = uid()
        set((s) => ({
          ideas: [...s.ideas, { ...idea, id, addedAt: Date.now() }],
        }))
        return id
      },
      removeIdea: (id) =>
        set((s) => ({ ideas: s.ideas.filter((i) => i.id !== id) })),
      updateIdea: (id, patch) =>
        set((s) => ({
          ideas: s.ideas.map((i) => (i.id === id ? { ...i, ...patch } : i)),
        })),

      setAuth: (auth) =>
        set({
          auth: auth ? { userId: auth.userId, email: auth.email } : { userId: null, email: null },
        }),

      replaceAllTrips: (trips) => set({ trips }),
      setPrefs: (prefs) => set({ prefs }),
    }),
    {
      name: 'plan-me-travel-v1',
      version: 1,
      migrate: migratePersisted,
      partialize: (s) => ({
        lang: s.lang,
        trips: s.trips,
        activeTripId: s.activeTripId,
        view: s.view,
        ideas: s.ideas,
        auth: s.auth,
      }),
    },
  ),
)

export function activeTrip(): Trip | null {
  const s = useStore.getState()
  return s.trips.find((t) => t.id === s.activeTripId) ?? null
}

export { uid }
