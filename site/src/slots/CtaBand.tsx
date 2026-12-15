import Tile from '../components/Tile'
import Button from '../components/Button'
import PixelImage from '../components/PixelImage'
import { useT } from '../i18n'
import type { TKey } from '../i18n/de'
import type { ColorToken } from '../data/types'
import { assetById } from '../data'

interface CtaConfig {
  titleKey: TKey
  textKey?: TKey
  btnKey: TKey
  /** Button-Farbe: Weinrot auf hellen Bändern, Gelb auf dunklen */
  btnVariant: 'wine' | 'accent'
  href: string
  /** true = Titel links, Button rechts (span-12-Bänder); false = Spalte */
  row: boolean
  titleSize: number
}

const CTAS: Record<string, CtaConfig> = {
  'cta-planen': {
    titleKey: 'ctaPlanenTitle',
    btnKey: 'ctaPlanenBtn',
    btnVariant: 'wine',
    href: '#/planen',
    row: true,
    titleSize: 44,
  },
  'cta-buchen': {
    titleKey: 'ctaBuchenTitle',
    textKey: 'ctaBuchenText',
    btnKey: 'ctaBuchenBtn',
    btnVariant: 'accent',
    href: '#/buchen',
    row: false,
    titleSize: 36,
  },
  'cta-beta': {
    titleKey: 'ctaBetaTitle',
    textKey: 'ctaBetaText',
    btnKey: 'navBeta',
    btnVariant: 'wine',
    href: '#/beta',
    row: true,
    titleSize: 40,
  },
}

/** CTA-Band am Seitenende: Titel (+Text) + Button mit Pixel-Pfeil. */
export default function CtaBand({
  slotName,
  span,
  color,
}: {
  slotName: string
  span: number
  color: ColorToken | null
}) {
  const { t } = useT()
  const cfg = CTAS[slotName]
  const arrow = assetById('pfeil')
  if (!cfg) return null

  const btn = (
    <Button
      as="a"
      href={cfg.href}
      variant={cfg.btnVariant}
      style={{ height: 48, padding: '0 22px', fontSize: 15, fontWeight: 700, ...(!cfg.row ? { marginTop: 'auto', alignSelf: 'flex-start' } : {}) }}
    >
      {t(cfg.btnKey)}
      {arrow && <PixelImage asset={arrow} width={16} height={16} />}
    </Button>
  )

  if (cfg.row) {
    return (
      <Tile span={span} color={color} style={{ padding: '36px 40px', gap: 12 }}>
        <div className="cta-row">
          {cfg.textKey ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 640 }}>
              <h2 style={{ fontSize: cfg.titleSize }}>{t(cfg.titleKey)}</h2>
              <p className="muted" style={{ margin: 0, fontSize: 16 }}>
                {t(cfg.textKey)}
              </p>
            </div>
          ) : (
            <h2 style={{ fontSize: cfg.titleSize }}>{t(cfg.titleKey)}</h2>
          )}
          {btn}
        </div>
      </Tile>
    )
  }
  return (
    <Tile span={span} color={color} style={{ padding: 36, gap: 12 }}>      <h2 style={{ fontSize: cfg.titleSize }}>{t(cfg.titleKey)}</h2>
      {cfg.textKey && (
        <p className="muted" style={{ margin: 0, fontSize: 15 }}>
          {t(cfg.textKey)}
        </p>
      )}
      {btn}
    </Tile>
  )
}
