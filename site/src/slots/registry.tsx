// Slot-Registry: slot-Name → Komponente. Seiten rendern über SlotRenderer aus
// der Slot-Liste; neue Kacheln = neuer Registry-Eintrag, kein Seitenumbau.
import type { LayoutSlot, PageId } from '../data/types'
import type { TileColor } from '../ranking/assignTileColors'
import Hero from './Hero'
import InspoBoard from './InspoBoard'
import NextEvent from './NextEvent'
import Whu from './Whu'
import PlanDemo from './PlanDemo'
import BusinessTile from './BusinessTile'
import BookingTile from './BookingTile'
import ImageTile from './ImageTile'

export function renderSlot(slot: LayoutSlot, color: TileColor, page: PageId, key: number) {
  switch (slot.slot) {
    case 'hero':
      return <Hero key={key} color={color} />
    case 'inspo-board':
      return <InspoBoard key={key} color={color} />
    case 'next-event':
      return <NextEvent key={key} color={color} />
    case 'whu':
    case 'cta-whu':
      return <Whu key={key} color={color} />
    case 'plan-demo':
      return <PlanDemo key={key} color={color} />
    case 'business':
      return <BusinessTile key={key} color={color} />
    case 'feature:booking':
      return <BookingTile key={key} color={color} />
    case 'image':
      return <ImageTile key={key} slot={slot} />
    default:
      // Paket 3/4: weitere Slots (Feature, CTA, Hero-Unterseite, EventList …)
      if (import.meta.env.DEV) {
        console.warn(`[site] unbekannter Slot auf Seite ${page}:`, slot.slot)
      }
      return null
  }
}
