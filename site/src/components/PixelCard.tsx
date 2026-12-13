import type { ReactNode } from 'react'

/**
 * Pixel-Karte: abgerundet, 4px weißer Rand, gedreht, mit Schatten –
 * vollständig innerhalb der Kachel positioniert (kein Überlaufer, Variante J).
 */
interface Props {
  rotate?: number
  children: ReactNode
  background?: string
}

export default function PixelCard({ rotate = 0, children, background = '#fff' }: Props) {
  return (
    <div className="pixel-card" style={{ transform: `rotate(${rotate}deg)`, background }}>
      {children}
    </div>
  )
}
