import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import { useT } from '../i18n'
import { assetById, demo } from '../data'
import type { ColorToken } from '../data/types'

/** „Deine Sammlung denkt mit" (Inspiration, gelb): Label, Titel, Text +
 *  Vorschlags-Karten aus demo.suggestions – dieselbe Struktur, die die App
 *  aus der Sammlung liefert. */
export default function InspoSuggestTile({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  return (
    <Tile span={7} color={color} style={{ padding: 40, gap: 12, minHeight: 440 }}>
      <span className="label">{t('inspoSuggestLabel')}</span>
      <h2 style={{ fontSize: 48, lineHeight: 1.03, maxWidth: 460 }}>
        {t('feat_inspo_suggestions_title')}
      </h2>
      <p className="muted" style={{ margin: 0, fontSize: 15, maxWidth: 440 }}>
        {t('feat_inspo_suggestions_text')}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 'auto', maxWidth: 420 }}>
        {demo.suggestions.map((s) => {
          const asset = assetById(s.asset)
          return (
            <div className="suggest-card" key={s.name}>
              {asset && <PixelImage asset={asset} width={52} height={52} style={{ borderRadius: 10, objectFit: 'cover' }} />}
              <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{s.name}</span>
              <span className="muted" style={{ fontSize: 14 }}>
                {s.distanceKm} km
              </span>
            </div>
          )
        })}
      </div>
    </Tile>
  )
}
