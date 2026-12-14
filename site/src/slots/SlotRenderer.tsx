import { assignTileColors } from '../ranking/assignTileColors'
import { slotsForPage } from '../data/layout'
import { theme } from '../data'
import type { PageId } from '../data/types'
import { renderSlot } from './registry'

/**
 * Rendert eine Seite aus ihrer Slot-Liste; Kachelfarben kommen ausschließlich
 * aus assignTileColors (pinned → kuratiert → Regel). Reihenfolge und Größen
 * kann ein Algorithmus später überschreiben, ohne Komponenten anzufassen.
 */
export default function SlotRenderer({ page }: { page: PageId }) {
  const slots = slotsForPage(page)
  const colors = assignTileColors(slots, theme, page)
  return (
    <section className="bento">
      {slots.map((slot, i) => renderSlot(slot, colors[i], page, i))}
    </section>
  )
}
