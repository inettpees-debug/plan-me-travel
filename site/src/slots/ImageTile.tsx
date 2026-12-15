import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import { assetById } from '../data'
import type { ColorToken, LayoutSlot } from '../data/types'

/** Bild-Kachel: Pixel-Szene füllt die Fläche, Stadt-Label-Pill unten links.
 *  Fläche (slot.color, Referenz: Weinrot) und Mindesthöhe (slot.minH) kommen
 *  aus der Slot-Liste. Gestapelte Slots (slot.stack) teilen eine Zelle. */
export default function ImageTile({ slot }: { slot: LayoutSlot }) {
  const asset = assetById(slot.asset)
  if (!asset) return null
  return (
    <Tile
      span={slot.span}
      rowSpan={slot.rowSpan}
      color={(slot.color as ColorToken | undefined) ?? null}
      className="image-tile"
      style={{ minHeight: slot.minH }}
    >
      <PixelImage asset={asset} />
      {asset.city && <span className="image-tile-label">{asset.city}</span>}
    </Tile>
  )
}
