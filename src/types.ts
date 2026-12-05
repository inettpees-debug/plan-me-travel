// Domain types for TripTailor

export type Lang = 'de' | 'en'

export type Category =
  | 'museum'
  | 'sightseeing'
  | 'park'
  | 'viewpoint'
  | 'food'
  | 'shopping'
  | 'nightlife'
  | 'event'
  | 'other'

export type Priority = 'must' | 'nice' | 'optional'

export type TransportMode = 'foot' | 'bike' | 'transit' | 'car'

export type Pace = 'relaxed' | 'normal' | 'intense'

export interface Poi {
  id: string
  name: string
  lat: number
  lng: number
  category: Category
  /** planned visit duration in minutes (editable by user) */
  durationMin: number
  priority: Priority
  note?: string
  /** fixed start time HH:MM (concert, show, booking) — anchored, never moved */
  fixedStart?: string
  /** restrict to exactly this ISO date (YYYY-MM-DD) */
  fixedDate?: string
  /** estimated entry price in EUR (user-editable; OSM fee tag when known) */
  costEur?: number
}

export interface Accommodation {
  name: string
  lat: number
  lng: number
}

export interface Trip {
  id: string
  name: string
  destination: string
  lat: number
  lng: number
  zoom: number
  /** ISO date YYYY-MM-DD */
  startDate: string
  endDate: string
  /** local time HH:MM */
  dayStart: string
  dayEnd: string
  transport: TransportMode
  pace: Pace
  pois: Poi[]
  /** home base: days start and end here when set */
  accommodation?: Accommodation
  /** total trip budget in EUR, undefined/0 = unlimited */
  budgetEur?: number
  /** lunch break minutes per day, 0 = none (default 45) */
  lunchMin?: number
  /** optional afternoon coffee break minutes per day, 0 = none */
  coffeeBreakMin?: number
  /** UTC offset in seconds at the destination (from Open-Meteo), for transit lookups */
  tzOffsetSec?: number
  createdAt: number
  updatedAt: number
}

export type WeatherKind = 'rainy' | 'cloudy' | 'nice' | 'unknown'

export interface WeatherDay {
  date: string
  kind: WeatherKind
  precipProb: number
  rainMm: number
  tempMax: number
  tempMin: number
  /** local time HH:MM, '' if unknown */
  sunset: string
  code: number
}

export type LegMode = TransportMode

export interface TransitLeg {
  /** poi index of the origin, -1 = day start */
  fromIdx: number
  toIdx: number
  mode: LegMode
  minutes: number
  distanceKm: number
}

export interface PlannedStop {
  poiIdx: number
  poiId: string
  start: string
  end: string
  /** scheduled inside a busy window (crowd level >= 0.6) */
  busy: boolean
  night: boolean
  /** anchored at a user-defined fixed time */
  fixed: boolean
}

export type BreakKind = 'lunch' | 'coffee'

export interface PlannedBreak {
  kind: BreakKind
  /** HH:MM */
  start: string
  minutes: number
}

export interface PlannedDay {
  date: string
  stops: PlannedStop[]
  legs: TransitLeg[]
  breaks: PlannedBreak[]
  /** minutes of the day window not filled */
  freeMinutes: number
  /** true when the day could not absorb everything assigned */
  overbooked: boolean
  weather: WeatherDay
}

export type ConflictReason =
  | 'day-full'
  | 'weather'
  | 'night-window'
  | 'no-days'
  | 'fixed-outside-window'
  | 'fixed-overlap'
  | 'budget-over'

export interface Unplaced {
  poiIdx: number
  poiId: string
  reason: ConflictReason
  /** i18n suffix / context, e.g. weather kind */
  detail?: string
}

export interface TravelMatrix {
  mode: TransportMode
  n: number
  minutes(i: number, j: number): number
  distanceKm(i: number, j: number): number
  /** true when OSRM was reachable, false when estimated */
  estimated: boolean
}

export interface PlanResult {
  days: PlannedDay[]
  unplaced: Unplaced[]
  matrix: TravelMatrix
  createdAt: number
}

export interface TransitAuthority {
  match: string[]
  name: string
  url: string
  /** approximate day pass price in EUR, honest guesswork, labelled "ca." */
  dayPassEur: number
  singleEur: number
}

export type View = 'setup' | 'places' | 'explore' | 'plan'
