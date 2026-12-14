import { useMemo } from 'react'
import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import { useT } from '../i18n'
import { assets } from '../data'
import { rankAssets } from '../ranking/select'
import type { ColorToken, PixelAsset } from '../data/types'

/** Karten-Optik pro Position: Höhe, Drehung, Schatten (Design-Werte aus der Referenz). */
interface CardStyle {
  height: number
  rotate?: number
  shadow?: boolean
}

const COLUMN_1: CardStyle[] = [
  { height: 230, rotate: -4, shadow: true },
  { height: 160 },
  { height: 190 },
]
const COLUMN_2: CardStyle[] = [
  { height: 170 },
  { height: 250, rotate: 3, shadow: true },
]

/** Inspiration-Board: fünf Pixel-Szenen in zwei gestaffelten Spalten.
 *  Bilder kommen über rankAssets (kuratiert, später per Preferences steuerbar). */
export default function InspoBoard({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  // kuratierte Reihenfolge = Startwert; rankBy preferences greift später
  const ranked = useMemo(
    () => rankAssets(assets, undefined, { kind: 'scene', limit: 5 }),
    [],
  )

  const column = (styles: CardStyle[], offset: number) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, ...(offset ? { paddingTop: 56 } : {}) }}>
      {styles.map((style, i) => {
        const asset: PixelAsset | undefined = ranked[offset + i]
        if (!asset) return null
        return (
          <div
            key={asset.id}
            className="scene-card"
            style={{
              height: style.height,
              transform: style.rotate ? `rotate(${style.rotate}deg)` : undefined,
              boxShadow: style.shadow ? '0 18px 30px rgba(16,17,20,0.18)' : undefined,
            }}
          >
            <PixelImage asset={asset} />
            {asset.city && <span className="image-tile-label">{asset.city}</span>}
          </div>
        )
      })}
    </div>
  )

  return (
    <Tile
      span={4}
      rowSpan={2}
      color={color}
      style={{ padding: '0 24px 28px', gap: 16 }}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 12, marginTop: 24 }}>
        {column(COLUMN_1, 0)}
        {column(COLUMN_2, 3)}
      </div>
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="label">{t('inspoLabel')}</span>
        <h2 className="h-40">{t('inspoTitle')}</h2>
        <p className="muted" style={{ margin: 0, fontSize: 15 }}>
          {t('inspoText')}
        </p>
      </div>
    </Tile>
  )
}
