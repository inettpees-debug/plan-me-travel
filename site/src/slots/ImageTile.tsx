import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import { assetById } from '../data'
import type { LayoutSlot } from '../data/types'

/** Bild-Kachel: Pixel-Szene füllt die Fläche, Stadt-Label-Pill unten links.
 *  Farbneutral (null): Die Auswahl steckt im Slot (später rankAssets). */
export default function ImageTile({ slot }: { slot: LayoutSlot }) {
  const asset = assetById(slot.asset)
  if (!asset) return null
  return (
    <Tile span={slot.span} rowSpan={slot.rowSpan} color={null} className="image-tile">
      <PixelImage asset={asset} />
      {asset.city && <span className="image-tile-label">{asset.city}</span>}
    </Tile>
  )
}
