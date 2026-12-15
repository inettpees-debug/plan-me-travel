import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import PillSoon from '../components/PillSoon'
import { useT } from '../i18n'
import { assetById } from '../data'
import type { ColorToken } from '../data/types'

/** Voyiant Guides (Inspiration, Ultramarin, span 6): weiße Bald-Pill, Titel,
 *  Text-Variante und zwei gekippte Guide-Karten (2er-Raster, weißer Rand,
 *  Bild füllt die Karte – Referenz pages/inspiration.html). */
export default function GuidesTile({
  color,
  assets,
}: {
  color: ColorToken | null
  assets?: string[]
}) {
  const { t } = useT()
  const cards = (assets ?? []).map((id) => assetById(id)).filter((a) => a != null)
  return (
    <Tile span={6} color={color} style={{ padding: 36, gap: 12 }}>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', height: '100%' }}>
        <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex' }}>
            <PillSoon tone="light" />
          </div>
          <h2 style={{ fontSize: 48, maxWidth: 240 }}>{t('feat_guides_title')}</h2>
          <p className="muted" style={{ margin: 0, fontSize: 15 }}>
            {t('feat_guides_insp_text')}
          </p>
        </div>
        <div className="guide-cards">
          {cards.map((asset, i) => (
            <div
              className="guide-card"
              key={asset.id}
              style={{
                transform: `rotate(${i % 2 === 0 ? -3 : 3}deg)`,
                ...(i > 0 ? { marginTop: 24 } : {}),
              }}
            >
              <PixelImage asset={asset} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          ))}
        </div>
      </div>
    </Tile>
  )
}
