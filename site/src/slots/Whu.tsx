import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import Button from '../components/Button'
import { useT } from '../i18n'
import { assetById } from '../data'
import type { ColorToken } from '../data/types'

/** WHU-Kachel: eigenes Pixel-Icon (Doktorhut), bewusst kein WHU-Logo.
 *  Variante 'beta' (Beta-Seite): anderer Text, kein Button (Hinweis aufs Formular). */
export default function Whu({
  color,
  variant,
}: {
  color: ColorToken | null
  variant?: string
}) {
  const { t } = useT()
  const icon = assetById('hut')
  const isBeta = variant === 'beta'
  return (
    <Tile span={4} color={color} style={{ padding: 26, gap: 10 }}>
      {icon && <PixelImage asset={icon} width={48} height={48} />}
      <h3 className="h-24">{t('whuTitle')}</h3>
      {/* TODO Inett prüfen: „als Erste Zugang" (früherer Zugang für WHU-Studierende) */}
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>
        {t(isBeta ? 'whuBetaText' : 'whuText')}
      </p>
      {!isBeta && (
        <Button
          as="a"
          href="#/beta"
          variant={color === 'primary' ? 'white' : 'primary'}
          style={{ marginTop: 'auto', alignSelf: 'flex-start' }}
        >
          {t('whuCta')}
        </Button>
      )}
    </Tile>
  )
}
