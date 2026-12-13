import type { CSSProperties, ReactNode } from 'react'
import type { ColorToken } from '../data/types'

interface Props {
  span: number
  rowSpan?: number
  /** Token-Name aus theme.json – nie ein Hex-Wert */
  color: ColorToken | null
  children: ReactNode
  id?: string
  style?: CSSProperties
  className?: string
  /** true, wenn die Kachel dunkle Schrift-Ausnahmen braucht (Bald-Pill invertiert) */
  dark?: boolean
}

/**
 * Bento-Kachel. color === null = farbneutral (Bild-Kachel: Foto füllt die Fläche).
 * overflow: hidden ist gesetzt (site.css) – nichts verlässt die Kachel.
 */
export default function Tile({ span, rowSpan, color, children, id, style, className, dark }: Props) {
  const classes = ['tile']
  if (color) classes.push(`tile-${color}`)
  if (dark) classes.push('on-dark')
  if (className) classes.push(className)
  return (
    <article
      id={id}
      className={classes.join(' ')}
      style={{
        gridColumn: `span ${span}`,
        ...(rowSpan ? { gridRow: `span ${rowSpan}` } : {}),
        ...style,
      }}
    >
      {children}
    </article>
  )
}
