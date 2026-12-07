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

/** Travel restrictions the user can switch on for a trip. */
export interface Restrictions {
  /** exclude places OSM marks as wheelchair=no, plan more slack */
  wheelchair: boolean
  /** more time per place and between stops, like a relaxed pace */
  slowPace: boolean
  /** exclude loud evening categories (nightlife) */
  quiet: boolean
}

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
  /** user-pinned day (ISO date) from the plan view's move buttons */
  pinnedDay?: string
  /** user-pinned position within the day (1-based), set by move up/down */
  pinnedOrder?: number
  /** estimated entry price in EUR (user-editable; OSM fee tag when known) */
  costEur?: number
  /** OSM wheelchair tag, when known — used by the wheelchair restriction */
  wheelchair?: 'yes' | 'limited' | 'no'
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
  /** selected transport modes — any of them may be used per leg;
   *  first entry is the primary (route drawing, fallbacks) */
  transport: TransportMode[]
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
  /** travel restrictions (wheelchair, slow pace, quiet places) */
  restrictions?: Restrictions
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
  /** daily high — undefined when the forecast had no value for this day */
  tempMax?: number
  /** daily low — undefined when the forecast had no value for this day */
  tempMin?: number
  /** local time HH:MM, '' if unknown */
  sunset: string
  code: number
  /** true when Open-Meteo had no data for this day (outside its range) —
   *  the day stays kind 'unknown' and never shows invented values */
  noForecast?: boolean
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
  /** user moved this stop (day or position) — a manual override */
  pinned: boolean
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
  | 'wheelchair'
  | 'quiet'
  | 'pinned-outside'

export interface Unplaced {
  poiIdx: number
  poiId: string
  reason: ConflictReason
  /** i18n suffix / context, e.g. weather kind */
  detail?: string
}

export interface TravelMatrix {
  /** selected modes; first = primary (route drawing, heuristics) */
  modes: TransportMode[]
  n: number
  minutes(i: number, j: number): number
  distanceKm(i: number, j: number): number
  /** mode achieving the fastest time for this leg */
  legMode(i: number, j: number): LegMode
  /** true when at least one leg relies on estimates */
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

export type View = 'setup' | 'places' | 'explore' | 'plan' | 'inspo'

/** A saved travel idea on the inspiration board (independent of any trip). */
export interface InspoIdea {
  id: string
  name: string
  lat: number
  lng: number
  category: Category
  /** free text — why it is on the board */
  note?: string
  /** Commons thumbnail, when Wikipedia had one */
  imageUrl?: string
  addedAt: number
}

/** B2 server-side preference profile — the client receives only these
 *  scores, never the underlying trip history (Datensparsamkeit). */
export interface Preferences {
  /** normalized weight per category (0..1, sums to ~1); empty without history */
  categories: Partial<Record<Category, number>>
  /** median of past trip budgets in EUR; null when none were set */
  typicalBudgetEur: number | null
}
