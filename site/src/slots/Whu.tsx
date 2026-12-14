import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import Button from '../components/Button'
import { useT } from '../i18n'
import { assetById } from '../data'
import type { ColorToken } from '../data/types'

/** WHU-Kachel: eigenes Pixel-Icon (Doktorhut), bewusst kein WHU-Logo. */
export default function Whu({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  const icon = assetById('hut')
  return (
    <Tile span={4} color={color} style={{ padding: 26, gap: 10 }}>
      {icon && <PixelImage asset={icon} width={48} height={48} />}
      <h3 className="h-24">{t('whuTitle')}</h3>
      {/* TODO Inett prüfen: „als Erste Zugang zur Beta" (früherer Zugang für WHU-Studierende) */}
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>
        {t('whuText')}
      </p>
      <Button
        as="a"
        href="#/beta"
        variant="primary"
        style={{ marginTop: 'auto', alignSelf: 'flex-start' }}
      >
        {t('whuCta')}
      </Button>
    </Tile>
  )
}
