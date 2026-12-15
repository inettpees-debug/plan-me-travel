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
 * Bald-Pill aus status === 'soon' (außer copy.pill === false, Referenz).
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
  const dark = color === 'primary' || color === 'wine'
  const soon = feature?.status === 'soon' && copy.pill !== false

  const stat =
    copy.stat === 'feature'
      ? (feature?.stat ?? null)
      : copy.stat === 'breaksConfig'
        ? `${feature?.config?.lunchDefaultMin ?? 45} ${t('minutesShort')}`
        : copy.stat === 'crowdsPeak'
          ? String(feature?.config?.peakTime ?? '')
          : null

  const bgAsset = copy.bgImg ? assetById(slot.assets?.[0]) : undefined
  const imgAsset = copy.imgBottomRight ? assetById(slot.assets?.[0] ?? feature?.icon ?? undefined) : undefined
  const topRightAsset = copy.imgTopRight ? assetById(slot.assets?.[0] ?? feature?.icon ?? undefined) : undefined
  const bottomAsset = copy.imgBottomStatic ? assetById(slot.assets?.[0] ?? feature?.icon ?? undefined) : undefined
  const hasSpecialImg = !!(bgAsset || imgAsset || topRightAsset || bottomAsset || copy.budgetTip)
  const iconAsset =
    !copy.stat && !hasSpecialImg ? assetById(slot.assets?.[0] ?? feature?.icon ?? undefined) : undefined

  const iconW = typeof copy.iconSize === 'object' ? copy.iconSize.w : (copy.iconSize ?? 72)
  const iconH = typeof copy.iconSize === 'object' ? copy.iconSize.h : (copy.iconSize ?? 72)

  const tipIcon = copy.budgetTip ? assetById(feature?.icon ?? undefined) : undefined

  return (
    <Tile
      span={slot.span}
      color={color as ColorToken | null}
      style={{
        padding: copy.padding ?? 26,
        gap: 12,
        ...(copy.minHeight ? { minHeight: copy.minHeight } : {}),
      }}
    >
      {bgAsset && (
        <PixelImage
          asset={bgAsset}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        />
      )}
      {iconAsset && !soon && (
        <PixelImage
          asset={iconAsset}
          width={iconW}
          height={iconH}
          style={{ marginBottom: 'auto' }}
        />
      )}
      {iconAsset && soon && !copy.labelKey && (
        /* Icon + Bald-Pill in einer Zeile (Referenz: trend) */
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <PixelImage asset={iconAsset} width={iconW} height={iconH} />
          <PillSoon tone={dark ? 'light' : 'wine'} />
        </div>
      )}
      {copy.labelKey && (
        <span className="label">
          {t(copy.labelKey)}
          {soon && <PillSoon tone={dark ? 'light' : 'wine'} />}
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
      {!copy.labelKey && !iconAsset && soon && (
        <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
          <PillSoon tone={dark ? 'light' : 'wine'} />
        </div>
      )}
      {hSize <= 28 ? (
        <h3
          className="h-24"
          style={hSize === 26 ? { fontSize: 26 } : hSize === 28 ? { fontSize: 28 } : undefined}
        >
          {t(copy.titleKey)}
        </h3>
      ) : (
        <h2 style={{ fontSize: hSize, maxWidth: copy.imgBottomRight ? 520 : 460 }}>{t(copy.titleKey)}</h2>
      )}
      <p className="muted" style={{ margin: 0, fontSize: hSize >= 30 ? 15 : 14, lineHeight: 1.5 }}>
        {t(copy.textKey)}
      </p>
      {copy.profileChips && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
          {demo.profile.preferences.topCategories.map((cat) => (
            <Chip key={cat}>{cat}</Chip>
          ))}
        </div>
      )}
      {copy.budgetTip && (
        <div className="tip-box" style={{ marginTop: 'auto' }}>
          {tipIcon && <PixelImage asset={tipIcon} width={56} height={56} />}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span className="label" style={{ fontSize: 13, color: '#5b6170' }}>
              {t('budgetTipLabel')}
            </span>
            <strong style={{ fontSize: 16 }}>{demo.budgetTip}</strong>
          </div>
        </div>
      )}
      {copy.imgBottomStatic &&
        bottomAsset &&
        (copy.imgBottomStatic.full ? (
          <PixelImage
            asset={bottomAsset}
            style={{ marginTop: 'auto', width: '100%', maxWidth: '100%', height: 'auto', marginBottom: 0 }}
          />
        ) : (
          <PixelImage
            asset={bottomAsset}
            width={copy.imgBottomStatic.w}
            style={{ marginTop: 'auto', alignSelf: 'flex-end', maxWidth: '100%', height: 'auto', marginBottom: 0 }}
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
