// Layout: Seiten werden aus Slot-Listen gerendert, nicht als feste Bäume.
// Startseite (index) kommt 1:1 aus data/layout.json (raw/layout.json).
// Die Unterseiten stehen hier im selben Slot-Format als kuratierte Startwerte,
// exakt nach der visuellen Referenz pages/*.html (Variante J, 13.12.2026).
// Reihenfolge und Größen kann ein Algorithmus später überschreiben.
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

/** Slot-Liste einer Seite; index aus layout.json, Rest kuratiert nach Referenz. */
export const pageSlots: Record<string, LayoutSlot[]> = {
  index: indexSlots,

  // pages/inspiration.html – Bild-Kacheln: Weinrot-Fläche + Mindesthöhe (Referenz),
  // Foto füllt oben, Label unten links
  inspiration: [
    { slot: 'hero-inspiration', span: 5, color: 'primary' },
    { slot: 'image', span: 4, asset: 'lissabon', color: 'wine', minH: 560 },
    { slot: 'image', span: 3, asset: 'kopenhagen', color: 'wine', minH: 271, stack: 'right-rail' },
    { slot: 'image', span: 3, asset: 'konzert', color: 'wine', minH: 271, stack: 'right-rail' },
    { slot: 'feature:explorer', span: 3, color: 'white' },
    { slot: 'image', span: 5, asset: 'amsterdam', color: 'wine', minH: 330 },
    { slot: 'feature:fame', span: 4, color: 'wine' },
    { slot: 'image', span: 4, asset: 'barcelona', color: 'wine', minH: 400 },
    { slot: 'feature:social-import', span: 4, color: 'white', variant: 'insp' },
    { slot: 'image', span: 4, asset: 'alpen', color: 'wine', minH: 400 },
    { slot: 'feature:inspo-suggestions', span: 7, color: 'accent' },
    { slot: 'image', span: 5, asset: 'muenchen', color: 'wine', minH: 440 },
    { slot: 'image', span: 3, asset: 'stadion', color: 'wine', minH: 300 },
    { slot: 'feature:preferences', span: 3, color: 'white', variant: 'insp' },
    { slot: 'image', span: 3, asset: 'berlin', color: 'wine', minH: 300 },
    { slot: 'feature:place-info', span: 3, color: 'white' },
    { slot: 'feature:guides', span: 6, color: 'primary', variant: 'insp', assets: ['london', 'paris'] },
    { slot: 'feature:trend', span: 3, color: 'wine' },
    { slot: 'image', span: 3, asset: 'london', color: 'wine', minH: 320 },
    { slot: 'cta-planen', span: 12, color: 'white' },
  ],

  // pages/planen.html
  planen: [
    { slot: 'hero-planen', span: 7, color: 'wine' },
    { slot: 'day-plan-demo', span: 5, color: 'white' },
    { slot: 'feature:fixed-anchor', span: 5, color: 'accent' },
    { slot: 'feature:weather', span: 4, color: 'white', variant: 'planen' },
    { slot: 'feature:crowds', span: 3, color: 'white' },
    { slot: 'feature:breaks', span: 3, color: 'white' },
    { slot: 'feature:clustering', span: 4, color: 'white', variant: 'planen' },
    { slot: 'feature:home-base', span: 5, color: 'primary' },
    { slot: 'feature:conflicts', span: 7, color: 'wine' },
    { slot: 'feature:budget', span: 5, color: 'white' },
    { slot: 'feature:restrictions', span: 4, color: 'white' },
    { slot: 'feature:transit', span: 5, color: 'white' },
    { slot: 'feature:mail-export', span: 3, color: 'accent', variant: 'planen' },
    { slot: 'feature:group', span: 8, color: 'white', variant: 'planen', assets: ['gruppe'] },
    { slot: 'cta-buchen', span: 4, color: 'primary' },
  ],

  // pages/buchen.html
  buchen: [
    { slot: 'hero-buchen', span: 12, color: 'white' },
    { slot: 'booking:events', span: 5, color: 'accent', assets: ['ticket'] },
    { slot: 'booking:tours', span: 4, color: 'white', assets: ['fahne'] },
    { slot: 'booking:transport', span: 3, color: 'white', assets: ['zug'] },
    { slot: 'booking:hotel', span: 3, color: 'white', assets: ['bett'] },
    { slot: 'feature:trip-pass', span: 5, color: 'wine' },
    { slot: 'feature:group', span: 4, color: 'white', variant: 'buchen', assets: ['gruppe'] },
    { slot: 'booking:how', span: 3, color: 'white' },
    { slot: 'booking:in-plan', span: 5, color: 'primary' },
    { slot: 'booking:pass', span: 4, color: 'white' },
    { slot: 'cta-beta', span: 12, color: 'accent' },
  ],

  // pages/geschaeftsreisen.html – Event-Liste: Datum >= heute, limit 5
  geschaeftsreisen: [
    { slot: 'hero-business', span: 7, color: 'primary' },
    { slot: 'business-calendar', span: 5, color: 'white', assets: ['kalender'] },
    { slot: 'business-step-termin', span: 3, color: 'white' },
    { slot: 'business-step-sammeln', span: 5, color: 'white' },
    { slot: 'business-step-planen', span: 4, color: 'accent' },
    { slot: 'business-abend', span: 7, color: 'white', assets: ['ticket'] },
    { slot: 'business-nacht', span: 5, color: 'white', assets: ['koffer'] },
    { slot: 'event-list', span: 8, color: 'white' },
    { slot: 'feature:group', span: 4, color: 'white', variant: 'business', assets: ['gruppe'] },
    { slot: 'whu', span: 5, color: 'primary', variant: 'sub' },
    { slot: 'blog', span: 7, color: 'wine', assets: ['blog'] },
  ],

  // pages/beta.html
  beta: [
    { slot: 'hero-beta', span: 7, color: 'primary' },
    { slot: 'beta-form', span: 5, color: 'white', assets: ['ticket'] },
    { slot: 'beta-free', span: 3, color: 'white' },
    { slot: 'beta-trip', span: 5, color: 'white', assets: ['koffer'] },
    { slot: 'beta-feedback', span: 4, color: 'accent', assets: ['blog'] },
    { slot: 'beta-faq', span: 8, color: 'white' },
    { slot: 'whu', span: 4, color: 'primary', variant: 'beta' },
  ],
}

/** Slots einer Seite (index = layout.json, Rest kuratiert nach Referenz). */
export function slotsForPage(page: string): LayoutSlot[] {
  return pageSlots[page] ?? []
}
