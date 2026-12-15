import { assignTileColors } from '../ranking/assignTileColors'
import { slotsForPage } from '../data/layout'
import { theme } from '../data'
import type { LayoutSlot, PageId } from '../data/types'
import { renderSlot } from './registry'

/**
 * Rendert eine Seite aus ihrer Slot-Liste; Kachelfarben kommen ausschließlich
 * aus assignTileColors (pinned → kuratiert → Regel). Reihenfolge und Größen
 * kann ein Algorithmus später überschreiben, ohne Komponenten anzufassen.
 * Slots mit gleicher stack-ID teilen eine Grid-Zelle (flex-Spalte).
 */
export default function SlotRenderer({ page }: { page: PageId }) {
  const slots = slotsForPage(page)
  const colors = assignTileColors(slots, theme, page)

  // aufeinanderfolgende Slots gleicher stack-Gruppe → eine Zelle
  const groups: LayoutSlot[][] = []
  for (const slot of slots) {
    const last = groups.length > 0 ? groups[groups.length - 1] : undefined
    if (slot.stack && last && last[0].stack === slot.stack) last.push(slot)
    else groups.push([slot])
  }

  let idx = 0 // Farb-Index über die flache Liste führen
  return (
    <section className="bento">
      {groups.map((group, gi) => {
        const inner = group.map((slot, k) => renderSlot(slot, colors[idx + k], page, gi * 100 + k))
        idx += group.length
        return group.length === 1 ? (
          inner
        ) : (
          <div
            key={gi}
            className="tile-stack"
            style={{ gridColumn: `span ${group[0].span}` }}
          >
            {inner}
          </div>
        )
      })}
    </section>
  )
}
