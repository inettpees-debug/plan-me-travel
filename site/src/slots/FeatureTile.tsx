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
 * Generische Funktions-Kachel: Icon (slot.assets überschreibt feature.icon),
 * große Pixelify-Zahl (stat), Titel/Text aus i18n (Basis oder Seiten-Variante),
 * Bald-Pill aus status === 'soon' – nie von Hand gesetzt.
 * Darstellung (Icon-Größe, Bildposition, Padding) aus featureConfig.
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
  const topRightAsset = copy.imgTopRight ? assetById(slot.assets?.[0] ?? feature?.icon ?? undefined) : undefined
  const bottomAsset = copy.imgBottomStatic ? assetById(slot.assets?.[0] ?? feature?.icon ?? undefined) : undefined
  const hasSpecialImg = !!(bgAsset || imgAsset || topRightAsset || bottomAsset)
  const iconAsset =
    !copy.stat && !hasSpecialImg ? assetById(slot.assets?.[0] ?? feature?.icon ?? undefined) : undefined

  const padding = copy.padding ?? (big ? 36 : 26)

  return (
    <Tile
      span={slot.span}
      color={color as ColorToken | null}
      style={{
        padding,
        gap: big ? 14 : 10,
        ...(copy.minHeight ? { minHeight: copy.minHeight } : {}),
      }}
    >
      {bgAsset && (
        <PixelImage
          asset={bgAsset}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        />
      )}
      {iconAsset && (
        <PixelImage
          asset={iconAsset}
          width={copy.iconSize ?? 72}
          height={copy.iconSize ?? 72}
          style={{ marginBottom: 'auto' }}
        />
      )}
      {copy.labelKey && (
        <span className="label">
          {t(copy.labelKey)}
          {feature?.status === 'soon' && <PillSoon tone={dark ? 'light' : 'wine'} />}
        </span>
      )}
      {stat && (
        <span
          className="feature-stat"
          style={copy.statSize && copy.statSize !== 64 ? { fontSize: copy.statSize } : undefined}
        >
          {stat}
        </span>
      )}
      {topRightAsset && (
        <PixelImage
          asset={topRightAsset}
          width={copy.imgTopRight!.w}
          height={copy.imgTopRight!.h}
          style={{ position: 'absolute', top: 24, right: 20 }}
        />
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
      {copy.imgBottomStatic &&
        bottomAsset &&
        (copy.imgBottomStatic.full ? (
          <PixelImage
            asset={bottomAsset}
            style={{ marginTop: 'auto', width: '100%', height: 'auto', marginBottom: 0 }}
          />
        ) : (
          <PixelImage
            asset={bottomAsset}
            width={copy.imgBottomStatic.w}
            style={{ marginTop: 'auto', alignSelf: 'flex-end', height: 'auto', marginBottom: 0 }}
          />
        ))}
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
