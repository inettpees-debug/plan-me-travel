import Tile from '../components/Tile'
import Button from '../components/Button'
import { useT } from '../i18n'
import type { TKey } from '../i18n/de'
import type { ColorToken } from '../data/types'

/** Konfiguration der Unterseiten-Heroes (Werte aus pages/*.html). */
interface HeroConfig {
  labelKey?: TKey
  titleKey: TKey
  textKey: TKey
  h1Size: number
  minH: number
  padding: string
  textSize: number
  /** CTA-Button unter dem Text (Weinrot → Beta) */
  ctaKey?: TKey
}

const HEROES: Record<string, HeroConfig> = {
  'hero-inspiration': {
    labelKey: 'inspoLabel',
    titleKey: 'inspoTitle',
    textKey: 'inspirationHeroText',
    h1Size: 68,
    minH: 560,
    padding: '48px 40px 40px',
    textSize: 17,
    ctaKey: 'navBeta',
  },
  'hero-planen': {
    labelKey: 'planLabel',
    titleKey: 'planTitle',
    textKey: 'planenHeroText',
    h1Size: 76,
    minH: 520,
    padding: '56px 48px 48px',
    textSize: 18,
    ctaKey: 'navBeta',
  },
  'hero-business': {
    labelKey: 'businessLabel',
    titleKey: 'businessTitle',
    textKey: 'businessHeroText',
    h1Size: 68,
    minH: 560,
    padding: '56px 48px 48px',
    textSize: 18,
    ctaKey: 'navBeta',
  },
  'hero-beta': {
    labelKey: 'betaLabel',
    titleKey: 'betaTitle',
    textKey: 'betaHeroText',
    h1Size: 76,
    minH: 600,
    padding: '56px 48px 48px',
    textSize: 18,
  },
}

/** Hero-Kachel der Unterseiten: Label, große Überschrift, Fließtext, optional CTA. */
export default function HeroSub({
  slotName,
  span,
  color,
}: {
  slotName: string
  span: number
  color: ColorToken | null
}) {
  const { t } = useT()
  const cfg = HEROES[slotName]
  if (!cfg) return null
  return (
    <Tile
      span={span}
      color={color}
      style={{
        padding: cfg.padding,
        minHeight: cfg.minH,
        justifyContent: 'flex-end',
        gap: 12,
      }}
    >
      {cfg.labelKey && <span className="label">{t(cfg.labelKey)}</span>}
      <h1 className="hero-h" style={{ fontSize: cfg.h1Size, lineHeight: 0.96, maxWidth: 600 }}>
        {t(cfg.titleKey)}
      </h1>
      <p className="muted hero-text" style={{ margin: 0, fontSize: cfg.textSize, lineHeight: 1.5, maxWidth: 520 }}>
        {t(cfg.textKey)}
      </p>
      {cfg.ctaKey && (
        /* CTA in Gelb („hier passiert etwas") wie in der Referenz */
        <Button
          as="a"
          href="#/beta"
          variant="accent"
          style={{ alignSelf: 'flex-start', marginTop: 8, height: 48, padding: '0 22px', fontSize: 15, fontWeight: 700 }}
        >
          {t(cfg.ctaKey)}
        </Button>
      )}
    </Tile>
  )
}
