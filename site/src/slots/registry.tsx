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
import FeatureTile from './FeatureTile'
import HeroSub from './HeroSub'
import CtaBand from './CtaBand'
import DayPlanDemo from './DayPlanDemo'
import ConflictsTile from './ConflictsTile'
import InspoSuggestTile from './InspoSuggestTile'
import GuidesTile from './GuidesTile'
import EventList from './EventList'
import CopyTile from './CopyTile'
import BusinessCalendar from './BusinessCalendar'
import BetaForm from './BetaForm'
import BetaFaq from './BetaFaq'

/** Copy-Kacheln: Konfiguration liegt in CopyTile (COPY_TILES). */
const COPY_SLOTS = new Set([
  'booking:events',
  'booking:tours',
  'booking:transport',
  'booking:hotel',
  'booking:how',
  'booking:in-plan',
  'booking:pass',
  'business-step-termin',
  'business-step-sammeln',
  'business-step-planen',
  'business-abend',
  'business-nacht',
  'blog',
  'beta-free',
  'beta-trip',
  'beta-feedback',
])

export function renderSlot(slot: LayoutSlot, color: TileColor, page: PageId, key: number) {
  // Feature-Slots: generische Kachel, Copy per Config (Basis oder Variante)
  if (slot.slot.startsWith('feature:')) {
    if (slot.slot === 'feature:inspo-suggestions')
      return <InspoSuggestTile key={key} color={color} />
    if (slot.slot === 'feature:guides')
      return <GuidesTile key={key} color={color} assets={slot.assets} />
    if (slot.slot === 'feature:conflicts') return <ConflictsTile key={key} color={color} />
    if (slot.slot === 'feature:booking') return <BookingTile key={key} color={color} />
    return <FeatureTile key={key} slot={slot} color={color} />
  }

  if (COPY_SLOTS.has(slot.slot)) return <CopyTile key={key} slot={slot} color={color} />

  switch (slot.slot) {
    // Startseite (layout.json)
    case 'hero':
      return <Hero key={key} color={color} />
    case 'inspo-board':
      return <InspoBoard key={key} color={color} />
    case 'next-event':
      return <NextEvent key={key} color={color} />
    case 'whu':
      return <Whu key={key} color={color} span={slot.span} variant={slot.variant} />
    case 'plan-demo':
      return <PlanDemo key={key} color={color} />
    case 'business':
      return <BusinessTile key={key} color={color} />
    case 'image':
      return <ImageTile key={key} slot={slot} />
    // Unterseiten
    case 'hero-inspiration':
    case 'hero-planen':
    case 'hero-business':
    case 'hero-beta':
      return <HeroSub key={key} slotName={slot.slot} span={slot.span} color={color} />
    case 'hero-buchen':
      // Buchen-Seite: weiße Hero-Kachel mit Soft-Karte + Weinrot-CTA
      return <BookingTile key={key} color={color} variant="page" />
    case 'day-plan-demo':
      return <DayPlanDemo key={key} color={color} />
    case 'cta-planen':
    case 'cta-buchen':
    case 'cta-beta':
      return <CtaBand key={key} slotName={slot.slot} span={slot.span} color={color} />
    case 'event-list':
      return <EventList key={key} color={color} />
    case 'business-calendar':
      return <BusinessCalendar key={key} color={color} assets={slot.assets} />
    case 'beta-form':
      return <BetaForm key={key} color={color} assets={slot.assets} />
    case 'beta-faq':
      return <BetaFaq key={key} color={color} />
    default:
      if (import.meta.env.DEV) {
        console.warn(`[site] unbekannter Slot auf Seite ${page}:`, slot.slot)
      }
      return null
  }
}
