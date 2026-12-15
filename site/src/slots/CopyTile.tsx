import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import { useT } from '../i18n'
import type { TKey } from '../i18n/de'
import { assetById } from '../data'
import type { ColorToken } from '../data/types'

/** Konfiguration der Copy-Kacheln (Titel/Text aus i18n, Icon aus slot.assets). */
interface CopyConfig {
  titleKey: TKey
  textKey: TKey
  hSize?: 24 | 36
  /** Icon oben: Quadrat oder breit (Zug 144×48) */
  iconSize?: number | { w: number; h: number }
  padding?: number
  /** Schritt-Nummer als große Pixelify-Zahl (Referenz: 64px) */
  stepNum?: number
  /** Kennzahl oben als Pixelify-Zahl (Referenz: 44px), z. B. „0 €" */
  statKey?: TKey
  /** max-width des Fließtextes; null = volle Breite (Referenz: blog) */
  pMax?: number | null
}

const COPY_TILES: Record<string, CopyConfig> = {
  // Buchen (pages/buchen.html)
  'booking:events': { titleKey: 'bookingChip1', textKey: 'bkEventsText', iconSize: 96 },
  'booking:tours': { titleKey: 'bkToursTitle', textKey: 'bkToursText', iconSize: 72 },
  'booking:transport': {
    titleKey: 'bookingChip3',
    textKey: 'bkTransportText',
    iconSize: { w: 144, h: 48 },
  },
  'booking:hotel': { titleKey: 'bookingChip4', textKey: 'bkHotelText', iconSize: 72 },
  'booking:how': { titleKey: 'bkHowTitle', textKey: 'bkHowText', padding: 28, stepNum: 1 },
  'booking:in-plan': { titleKey: 'bkInPlanTitle', textKey: 'bkInPlanText', padding: 28, stepNum: 2 },
  'booking:pass': { titleKey: 'bkPassTitle', textKey: 'bkPassText', padding: 28, stepNum: 3 },
  // Geschäftsreisen (pages/geschaeftsreisen.html)
  'business-step-termin': { titleKey: 'bizStep1Title', textKey: 'bizStep1Text', padding: 28, stepNum: 1 },
  'business-step-sammeln': { titleKey: 'bizStep2Title', textKey: 'bizStep2Text', padding: 28, stepNum: 2 },
  'business-step-planen': { titleKey: 'bizStep3Title', textKey: 'bizStep3Text', padding: 28, stepNum: 3 },
  'business-abend': {
    titleKey: 'bizAbendTitle',
    textKey: 'bizAbendText',
    hSize: 36,
    iconSize: 72,
    padding: 36,
  },
  'business-nacht': {
    titleKey: 'bizNachtTitle',
    textKey: 'bizNachtText',
    hSize: 36,
    iconSize: 72,
    padding: 36,
  },
  blog: { titleKey: 'blogTitle', textKey: 'blogText', hSize: 36, iconSize: 72, padding: 36, pMax: null },
  // Beta (pages/beta.html)
  'beta-free': { titleKey: 'betaFreeTitle', textKey: 'betaFreeText', statKey: 'betaFreeStat' },
  'beta-trip': { titleKey: 'betaTripTitle', textKey: 'betaTripText', iconSize: 72 },
  'beta-feedback': { titleKey: 'betaFeedbackTitle', textKey: 'betaFeedbackText', iconSize: 72 },
}

/** Generische Text-Kachel: Kennzahl/Schritt/Icon (aus slot.assets), Titel, Fließtext. */
export default function CopyTile({
  slot,
  color,
}: {
  slot: { slot: string; span: number; assets?: string[] }
  color: ColorToken | null
}) {
  const { t } = useT()
  const cfg = COPY_TILES[slot.slot]
  if (!cfg) return null
  const icon = slot.assets?.[0] ? assetById(slot.assets[0]) : undefined
  const hSize = cfg.hSize ?? 24
  const padding = cfg.padding ?? (hSize >= 36 ? 36 : 26)
  const iconW = typeof cfg.iconSize === 'object' ? cfg.iconSize.w : cfg.iconSize
  const iconH = typeof cfg.iconSize === 'object' ? cfg.iconSize.h : cfg.iconSize
  return (
    <Tile span={slot.span} color={color} style={{ padding, gap: 12 }}>
      {cfg.stepNum !== undefined && <span className="copy-step">{cfg.stepNum}</span>}
      {cfg.statKey && <span className="copy-stat">{t(cfg.statKey)}</span>}
      {icon && <PixelImage asset={icon} width={iconW ?? 48} height={iconH ?? 48} />}
      {hSize === 24 ? (
        <h3 className="h-24">{t(cfg.titleKey)}</h3>
      ) : (
        <h2 style={{ fontSize: hSize, maxWidth: 440 }}>{t(cfg.titleKey)}</h2>
      )}
      <p
        className="muted"
        style={{
          margin: 0,
          fontSize: hSize >= 36 ? 15 : 14,
          lineHeight: 1.5,
          maxWidth: cfg.pMax === null ? undefined : cfg.pMax ?? 440,
        }}
      >
        {t(cfg.textKey)}
      </p>
    </Tile>
  )
}
