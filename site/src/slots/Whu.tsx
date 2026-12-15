import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import Button from '../components/Button'
import { useT } from '../i18n'
import { assetById } from '../data'
import type { ColorToken } from '../data/types'

/** WHU-Kachel: eigenes Pixel-Icon (Doktorhut), bewusst kein WHU-Logo.
 *  Startseite (weiß, 24px-Titel): Text + Button. Unterseiten (Ultramarin):
 *  größerer Titel/Icon; Variante 'beta': Formular-Hinweis statt Button.
 *  Breite kommt aus der Slot-Liste (Startseite 4, Business 5, Beta 4 Spalten). */
export default function Whu({
  color,
  span,
  variant,
}: {
  color: ColorToken | null
  span: number
  variant?: string
}) {
  const { t } = useT()
  const icon = assetById('hut')
  const isBeta = variant === 'beta'
  const isSub = variant === 'sub' || isBeta
  return (
    <Tile
      span={span}
      color={color}
      style={isSub ? { padding: 28, gap: 12 } : { padding: 26, gap: 10 }}
    >
      {icon && (
        <PixelImage
          asset={icon}
          width={variant === 'sub' ? 72 : 48}
          height={variant === 'sub' ? 72 : 48}
        />
      )}
      {isSub ? (
        <h3 style={{ fontSize: 28, lineHeight: 1.1, letterSpacing: '-0.025em' }}>
          {t('whuTitle')}
        </h3>
      ) : (
        <h3 className="h-24">{t('whuTitle')}</h3>
      )}
      {/* TODO Inett prüfen: „als Erste Zugang" (früherer Zugang für WHU-Studierende) */}
      <p className={isSub ? 'muted whu-text' : 'muted'} style={{ margin: 0, fontSize: 14 }}>
        {t(isBeta ? 'whuBetaText' : 'whuText')}
      </p>
      {!isBeta && (
        <Button
          as="a"
          href="#/beta"
          variant={color === 'primary' ? 'white' : 'primary'}
          style={{
            marginTop: 'auto',
            alignSelf: 'flex-start',
            ...(variant === 'sub'
              ? { height: 48, padding: '0 22px', fontSize: 15, color: 'var(--ultramarin)' }
              : {}),
          }}
        >
          {t('whuCta')}
        </Button>
      )}
    </Tile>
  )
}
