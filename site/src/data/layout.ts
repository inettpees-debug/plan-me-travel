// Layout: Seiten werden aus Slot-Listen gerendert, nicht als feste Bäume.
// Startseite (index) kommt 1:1 aus data/layout.json (raw/layout.json).
// Die Unterseiten-Beschreibungen dort sind prosa ('siehe pages/…') – hier
// stehen dieselben Seiten im selben Slot-Format als kuratierte Startwerte,
// nach der visuellen Referenz pages/*.html (Variante J). Reihenfolge und
// Größen kann ein Algorithmus später überschreiben.
import type { ColorToken, LayoutSlot, UserContext } from './types'

import rawLayout from './raw/layout.json'

/**
 * Site-Nutzerkontext fürs Event-Ranking, ausgeloggt (Demo). Eingeloggt liefert
 * B2/Profil dieselbe Struktur. Deutsch-first => DACH als Start-Region.
 */
export const defaultUser: UserContext = { region: 'DACH', interests: [] }

/** Startseite: exakt die 7 Kacheln aus layout.json. */
export const indexSlots: LayoutSlot[] = (rawLayout.pages.index as LayoutSlot[]).map(
  (s) => ({ ...s, color: s.color as ColorToken }),
)

/** Slot-Liste einer Seite; Unterseiten hier kuratiert, index aus layout.json. */
export const pageSlots: Record<string, LayoutSlot[]> = {
  index: indexSlots,
  // pages/inspiration.html – Bild-Kacheln zwischen Feature-Kacheln, 3/4/5 Spalten abwechselnd
  inspiration: [
    { slot: 'hero-inspiration', span: 5, color: 'primary' },
    { slot: 'image', span: 4, asset: 'lissabon' },
    { slot: 'image', span: 3, asset: 'kopenhagen' },
    { slot: 'image', span: 3, asset: 'konzert' },
    { slot: 'feature:explorer', span: 3, color: 'white' },
    { slot: 'image', span: 5, asset: 'amsterdam' },
    { slot: 'feature:fame', span: 4, color: 'wine' },
    { slot: 'feature:place-info', span: 4, color: 'wine' },
    { slot: 'feature:guides', span: 4, color: 'white' },
    { slot: 'feature:inspo-suggestions', span: 4, color: 'wine' },
    { slot: 'image', span: 7, asset: 'barcelona' },
    { slot: 'feature:social-import', span: 5, color: 'wine' },
    { slot: 'image', span: 3, asset: 'alpen' },
    { slot: 'feature:trend', span: 3, color: 'white' },
    { slot: 'image', span: 3, asset: 'stadion' },
    { slot: 'feature:inspo-board', span: 6, color: 'primary' },
    { slot: 'image', span: 3, asset: 'berlin' },
    { slot: 'feature:preferences', span: 3, color: 'wine' },
    { slot: 'cta-beta', span: 12, color: 'white' },
  ],
  // pages/planen.html – Feature-Kacheln aus features.json (pages enthält 'planen')
  planen: [
    { slot: 'hero-planen', span: 7, color: 'wine' },
    { slot: 'feature:fixed-anchor', span: 5, color: 'white' },
    { slot: 'feature:weather', span: 5, color: 'accent' },
    { slot: 'feature:crowds', span: 4, color: 'white' },
    { slot: 'feature:breaks', span: 3, color: 'white' },
    { slot: 'feature:clustering', span: 3, color: 'white' },
    { slot: 'feature:home-base', span: 4, color: 'white' },
    { slot: 'feature:budget', span: 5, color: 'primary' },
    { slot: 'plan-demo', span: 7, color: 'wine' },
    { slot: 'feature:conflicts', span: 5, color: 'white' },
    { slot: 'feature:transit', span: 4, color: 'white' },
    { slot: 'feature:group', span: 5, color: 'white' },
    { slot: 'feature:restrictions', span: 3, color: 'accent' },
    { slot: 'feature:mail-export', span: 8, color: 'white' },
    { slot: 'cta-beta', span: 4, color: 'primary' },
  ],
  // pages/buchen.html
  buchen: [
    { slot: 'hero-buchen', span: 12, color: 'white' },
    { slot: 'feature:booking', span: 5, color: 'accent' },
    { slot: 'feature:trip-pass', span: 4, color: 'white' },
    { slot: 'image', span: 3, asset: 'ticket' },
    { slot: 'trip-pass-demo', span: 3, color: 'white' },
    { slot: 'booking-list', span: 5, color: 'wine' },
    { slot: 'feature:group', span: 4, color: 'white' },
    { slot: 'booking-hotels', span: 3, color: 'white' },
    { slot: 'booking-transport', span: 5, color: 'primary' },
    { slot: 'booking-tours', span: 4, color: 'white' },
    { slot: 'cta-beta', span: 12, color: 'accent' },
  ],
  // pages/geschaeftsreisen.html – Event-Liste: Datum >= heute, limit 5
  geschaeftsreisen: [
    { slot: 'hero-business', span: 7, color: 'primary' },
    { slot: 'business-chips', span: 5, color: 'white' },
    { slot: 'feature:group', span: 3, color: 'white' },
    { slot: 'business-weekend', span: 5, color: 'white' },
    { slot: 'business-arrival', span: 4, color: 'accent' },
    { slot: 'business-side-events', span: 7, color: 'white' },
    { slot: 'business-budget', span: 5, color: 'white' },
    { slot: 'event-list', span: 8, color: 'white' },
    { slot: 'business-nachreisen', span: 4, color: 'white' },
    { slot: 'cta-whu', span: 5, color: 'primary' },
    { slot: 'cta-beta', span: 7, color: 'wine' },
  ],
  // pages/beta.html
  beta: [
    { slot: 'hero-beta', span: 7, color: 'primary' },
    { slot: 'beta-form', span: 5, color: 'white' },
    { slot: 'beta-why1', span: 3, color: 'white' },
    { slot: 'beta-why2', span: 5, color: 'white' },
    { slot: 'beta-why3', span: 4, color: 'accent' },
    { slot: 'beta-voice', span: 8, color: 'white' },
    { slot: 'cta-whu', span: 4, color: 'primary' },
  ],
}

/** Slots einer Seite (index = layout.json, Rest kuratiert nach Referenz). */
export function slotsForPage(page: string): LayoutSlot[] {
  return pageSlots[page] ?? []
}
