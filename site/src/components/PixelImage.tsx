import type { CSSProperties } from 'react'
import type { PixelAsset } from '../data/types'

interface Props {
  asset: PixelAsset
  /** wie das Bild in seinem Rahmen sitzt; Standard cover */
  fit?: 'cover' | 'contain'
  /** Pixel-Größe (Zielgröße in CSS-Pixeln, ganzzahlige Vielfache bevorzugt) */
  width?: number
  height?: number
  style?: CSSProperties
  className?: string
}

/**
 * Pixel-Bild, immer scharf: image-rendering: pixelated ist hier fest verdrahtet.
 * Alt-Text kommt aus dem Asset (decorative => alt="").
 */
export default function PixelImage({ asset, fit = 'cover', width, height, style, className }: Props) {
  return (
    <img
      src={asset.src}
      alt={asset.decorative ? '' : asset.alt}
      width={width ?? undefined}
      height={height ?? undefined}
      className={`pixel-img${className ? ` ${className}` : ''}`}
      style={{ objectFit: fit, ...style }}
      loading="lazy"
    />
  )
}
