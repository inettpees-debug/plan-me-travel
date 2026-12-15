import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import { Chip } from '../components/PillSoon'
import { useT } from '../i18n'
import { assetById } from '../data'
import type { ColorToken } from '../data/types'

/** Kalender-Kachel (Geschäftsreisen): gekippte Kalender-Illustration oben,
 *  drei Tages-Chips (Fr Termin, Sa/Sa frei), Titel – wie pages/geschaeftsreisen.html. */
export default function BusinessCalendar({
  color,
  assets,
}: {
  color: ColorToken | null
  assets?: string[]
}) {
  const { t } = useT()
  const kalender = assetById(assets?.[0])
  const days = ['bizCal1', 'bizCal2', 'bizCal3'] as const
  return (
    <Tile span={5} color={color} style={{ padding: 36, gap: 12 }}>
      {kalender && (
        <PixelImage
          asset={kalender}
          style={{
            width: '100%',
            maxWidth: 384,
            height: 'auto',
            marginTop: 24,
            transform: 'rotate(-3deg)',
          }}
        />
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
        {days.map((day) => (
          <Chip key={day}>{t(day)}</Chip>
        ))}
      </div>
      <h3 style={{ fontSize: 28, lineHeight: 1.1, letterSpacing: '-0.025em' }}>
        {t('bizCalendarTitle')}
      </h3>
    </Tile>
  )
}
