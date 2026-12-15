// Typisierte Domain-Daten der Voyiant-Website.
// Startwerte aus voyiant-website/data/*.json; später liefern B1 (Trips),
// B2 (GET /auth/me/preferences), Open-Meteo und buildPlan() dieselben Felder.
// Komponenten kennen den Unterschied zwischen Demo- und echten Daten nicht.

/** Ein Pixel-Art-Bild (Szene, Illustration oder Icon). */
export interface PixelAsset {
  id: string
  kind: 'scene' | 'illustration' | 'icon'
  /** 6x-Version (Einbindung), Pfad ab /assets/pixel/ */
  src: string
  src1x: string
  width: number
  height: number
  /** inhaltlicher Alt-Text; '' bei decorative */
  alt: string
  city?: string
  country?: string
  categories: string[]
  tags: string[]
  decorative?: boolean
}

/** Funktions-Kachel; Bald-Pill entsteht aus status === 'soon'. */
export interface Feature {
  id: string
  status: 'live' | 'soon'
  icon: string | null
  pages: string[]
  /** große Pixelify-Zahl (z. B. "15+") */
  stat?: string
  config?: Record<string, number | string>
  roadmap?: string
}

/** Veranstaltung (Quelle: Notion-Datenbank, später per API/Sync). */
export interface EventItem {
  name: string
  city: string
  country: string
  region: 'DACH' | 'Europa' | 'Nordamerika' | 'Rest der Welt'
  /** ISO YYYY-MM-DD */
  start: string
  end: string | null
}

/** Nutzerkontext fürs Ranking – eingeloggt aus Profil, ausgeloggt Demo. */
export interface UserContext {
  region: string
  interests: string[]
}

/** Demo-/echtes Tagesplan-Segment (buildPlan-kompatibel gedacht). */
export interface PlanStop {
  time: string
  name: string
  tag: string
  /** fester Termin => gelber Punkt + gelbe Pill */
  fixed?: boolean
}

export interface SamplePlan {
  dayLabel: string
  anchor: { time: string; title: string }
  stops: PlanStop[]
}

export interface Weather {
  label: string
  /** ohne Vorhersage: undefined => keine Zahl anzeigen (Ehrlichkeitsprinzip) */
  tempC?: number
  headline: string
}

export interface PastTrip {
  city: string
  /** YYYY-MM */
  month: string
  asset: string
}

export interface Profile {
  initial: string
  pastTrips: PastTrip[]
  preferences: {
    topCategories: string[]
    typicalBudgetEur: number
  }
}

export interface TripPass {
  city: string
  items: string[]
}

export interface Suggestion {
  name: string
  distanceKm: number
  asset: string
}

/** Alles, was ausgeloggt als Demo startet. */
export interface DemoData {
  samplePlan: SamplePlan
  weather: Weather
  profile: Profile
  tripPass: TripPass
  suggestions: Suggestion[]
  budgetTip: string
  /** Regionen, deren Events die Geschäftsreisen-Seite listet (Daten, nicht Code) */
  bizEventRegions?: string[]
}

// ---------- Theme (Variante J) ----------

export type ColorToken = 'primary' | 'wine' | 'accent' | 'white'

export interface OnColor {
  text: string
  muted: string
  label?: string
}

export interface Theme {
  colors: Record<ColorToken | 'soft' | 'text' | 'sun', string>
  onColor: Record<ColorToken, OnColor>
  tileRotation: ColorToken[]
  pinned: Record<string, ColorToken>
  sky: {
    gradient: string[]
    bottom: string
    cloudOpacityTop: number
    cloudDriftMax: number
  }
  fonts: { heading: string; label: string; body: string }
  radius: { tile: number; card: number; pill: number }
  grid: { columns: number; gap: number; maxWidth: number }
  components: {
    pillSoon: { bg: ColorToken; text: string }
    navCta: { bg: ColorToken; text: string }
    primaryCta: { bg: ColorToken; text: string; note: string }
    chip: { bg: string; text: string; onDark: string }
    fixedAnchor: { bg: ColorToken; note: string }
    planTag: { bg: string; text: string }
  }
  rules: { maxColors: string; noBreakout: string; sunException: string }
}

/** Eine Wolke im Himmel (Position in % der Seitenhöhe/-breite). */
export interface CloudSpec {
  top: number
  left: number
  width: number
  opacity: number
}

// ---------- Layout: Seiten aus Slot-Listen ----------

/**
 * Ein Slot der Slot-Liste. `slot` benennt die Kachel ('hero', 'feature:booking',
 * 'image' …), `span`/`rowSpan` die Rastergröße, `color` die kuratierte
 * Startfarbe (Token-Name, keine Hex). Bild-Kacheln (slot 'image') sind
 * farbneutral: Das Pixel-Bild füllt die Fläche.
 */
export interface LayoutSlot {
  /** Mindeshöhe der Kachel (px, Referenz-Werte) */
  minH?: number
  /** Stapel-Gruppe: aufeinanderfolgende Slots mit gleicher ID teilen eine
   *  Grid-Zelle (flex-Spalte) – Referenz: kopenhagen + konzert rechts */
  stack?: string
  slot: string
  span: number
  rowSpan?: number
  color?: ColorToken
  /** Seiten-Variante des Slots (z. B. Copy-Override 'planen', 'insp') */
  variant?: string
  /** Assets, die der Slot zeigt (Bild-Kachel: Szene; Feature: Icon/Bild) */
  assets?: string[]
  /** nur für slot 'feature:…'/'image': welches Datum/Auswahl */
  select?: {
    kind?: string
    limit?: number
    from?: string
    rankBy?: string[]
    fallback?: string
    hideIfEmpty?: boolean
  }
  /** Bild-Kachel: Asset-ID (Auswahl später per rankAssets) */
  asset?: string
  /** Stack-Slots: Kacheln untereinander in einer Spalte */
  items?: string[]
}

export type PageId =
  | 'index'
  | 'inspiration'
  | 'planen'
  | 'buchen'
  | 'geschaeftsreisen'
  | 'beta'
