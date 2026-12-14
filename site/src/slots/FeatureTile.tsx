import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import PillSoon from '../components/PillSoon'
import { Chip } from '../components/PillSoon'
import { useT } from '../i18n'
import { assetById, demo, featureById } from '../data'
import { featureCopyFor } from './featureConfig'
import type { LayoutSlot } from '../data/types'
import type { ColorToken } from '../data/types'
import type { TileColor } from '../ranking/assignTileColors'

/**
 * Generische Funktions-Kachel: Icon (aus feature.icon oder slot.assets), große
 * Pixelify-Zahl (stat), Titel/Text aus i18n (Basis oder Seiten-Variante),
 * Bald-Pill aus status === 'soon' – nie von Hand gesetzt.
 */
export default function FeatureTile({
  slot,
  color,
}: {
  slot: LayoutSlot
  color: TileColor
}) {
  const { t } = useT()
  const id = slot.slot.replace('feature:', '')
  const feature = featureById(id)
  const copy = featureCopyFor(slot.slot, slot.variant)
  if (!copy) return null

  const hSize = copy.hSize ?? 24
  const big = hSize >= 30
  const dark = color === 'primary' || color === 'wine'

  const stat =
    copy.stat === 'feature'
      ? (feature?.stat ?? null)
      : copy.stat === 'breaksConfig'
        ? `${feature?.config?.lunchDefaultMin ?? 45} ${t('minutesShort')}`
        : null

  const bgAsset = copy.bgImg ? assetById(slot.assets?.[0]) : undefined
  const imgAsset = copy.imgBottomRight ? assetById(slot.assets?.[0] ?? feature?.icon ?? undefined) : undefined
  const iconAsset = !copy.stat && !copy.imgBottomRight && !copy.bgImg ? assetById(feature?.icon ?? undefined) : undefined

  return (
    <Tile
      span={slot.span}
      color={color as ColorToken | null}
      style={{ padding: big ? 36 : 26, gap: big ? 14 : 10 }}
    >
      {bgAsset && (
        <PixelImage
          asset={bgAsset}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        />
      )}
      {copy.labelKey && (
        <span className="label">
          {t(copy.labelKey)}
          {feature?.status === 'soon' && <PillSoon tone={dark ? 'light' : 'wine'} />}
        </span>
      )}
      {stat && <span className="feature-stat">{stat}</span>}
      {iconAsset && (
        <PixelImage asset={iconAsset} width={72} height={72} style={{ marginBottom: 'auto' }} />
      )}
      {!copy.labelKey && feature?.status === 'soon' && (
        <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
          <PillSoon tone={dark ? 'light' : 'wine'} />
        </div>
      )}
      {hSize === 24 ? (
        <h3 className="h-24">{t(copy.titleKey)}</h3>
      ) : (
        <h2 style={{ fontSize: hSize, maxWidth: copy.imgBottomRight ? 520 : undefined }}>{t(copy.titleKey)}</h2>
      )}
      <p className="muted" style={{ margin: 0, fontSize: big ? 15 : 14, lineHeight: 1.5 }}>
        {t(copy.textKey)}
      </p>
      {copy.profileChips && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
          {demo.profile.preferences.topCategories.map((cat) => (
            <Chip key={cat}>{cat}</Chip>
          ))}
          <Chip>{`${t('budgetLabel')}: ${demo.profile.preferences.typicalBudgetEur} €`}</Chip>
        </div>
      )}
      {copy.budgetTip && (
        <div className="tip-box" style={{ marginTop: 'auto' }}>
          <span className="label" style={{ fontSize: 13 }}>
            {t('budgetTipLabel')}
          </span>
          <span>{demo.budgetTip}</span>
        </div>
      )}
      {imgAsset && (
        <PixelImage
          asset={imgAsset}
          style={{ position: 'absolute', right: 0, bottom: 0, maxWidth: '55%' }}
          width={imgAsset.width >= 64 ? imgAsset.width * 4 : undefined}
        />
      )}
    </Tile>
  )
}
