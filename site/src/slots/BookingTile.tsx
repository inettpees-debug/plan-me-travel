import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import PillSoon from '../components/PillSoon'
import { Chip } from '../components/PillSoon'
import { useT } from '../i18n'
import { assetById, demo, featureById } from '../data'
import type { ColorToken } from '../data/types'

/** Buchen-Kachel (feature:booking): Ultramarin, span 12, Trip-Pass-Karte und
 *  Zug vollständig in der Kachel. Bald-Pill aus status === 'soon'. */
export default function BookingTile({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  const feature = featureById('booking')
  const qr = assetById('qr')
  const zug = assetById('zug')
  const tripPass = demo.tripPass

  return (
    <Tile
      span={12}
      color={color}
      style={{
        padding: 48,
        flexWrap: 'wrap',
        gap: 40,
        alignItems: 'center',
        minHeight: 420,
      }}
    >
      <div style={{ flex: '1 1 420px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <span className="label">
          {t('bookingLabel')}
          {feature?.status === 'soon' && <PillSoon />}
        </span>
        <h2 className="h-56" style={{ maxWidth: 520 }}>
          {t('bookingTitle')}
        </h2>
        <p className="muted" style={{ margin: 0, fontSize: 16, maxWidth: 500 }}>
          {t('bookingText')}
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Chip>{t('bookingChip1')}</Chip>
          <Chip>{t('bookingChip2')}</Chip>
          <Chip>{t('bookingChip3')}</Chip>
          <Chip>{t('bookingChip4')}</Chip>
        </div>
      </div>
      <div
        style={{
          flex: '0 1 380px',
          position: 'relative',
          minHeight: 420,
          minWidth: 300,
        }}
      >
        {/* Trip Pass: weiße Karte, gedreht, vollständig in der Kachel */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: 24,
            width: 300,
            transform: 'rotate(-5deg)',
            background: '#fff',
            color: 'var(--text)',
            borderRadius: 24,
            padding: 24,
            boxShadow: '0 22px 40px rgba(16,17,20,0.22)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span className="note-card-title" style={{ fontSize: 30 }}>
              {tripPass.city}
            </span>
            <span
              className="label"
              style={{ fontSize: 15, color: 'var(--ultramarin)' }}
            >
              {t('tripPassLabel')}
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              gap: 16,
              alignItems: 'center',
              borderTop: '2px dashed #E2DDD2',
              paddingTop: 14,
            }}
          >
            {qr && <PixelImage asset={qr} width={100} height={100} />}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                fontSize: 13,
              }}
            >
              {tripPass.items.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>
        </div>
        {zug && (
          <PixelImage
            asset={zug}
            style={{ position: 'absolute', left: 0, bottom: 0 }}
            width={360}
            height={120}
          />
        )}
      </div>
    </Tile>
  )
}
