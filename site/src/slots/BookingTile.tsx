import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import PillSoon from '../components/PillSoon'
import { Chip } from '../components/PillSoon'
import Button from '../components/Button'
import { useT } from '../i18n'
import { assetById, demo, featureById } from '../data'
import type { ColorToken } from '../data/types'

/** Buchen-Kachel (feature:booking): Startseite Ultramarin mit weißer Pass-Karte
 *  und Chips; Buchen-Seite weiß mit Soft-Karte und Weinrot-CTA (pages/buchen.html).
 *  Bald-Pill nur aus status === 'soon'. */
export default function BookingTile({
  color,
  variant,
}: {
  color: ColorToken | null
  variant?: string
}) {
  const { t } = useT()
  const feature = featureById('booking')
  const qr = assetById('qr')
  const zug = assetById('zug')
  const tripPass = demo.tripPass
  const isPage = variant === 'page'

  return (
    <Tile
      span={12}
      color={color}
      style={
        isPage
          ? {
              flexDirection: 'row',
              padding: '56px 48px',
              flexWrap: 'wrap',
              gap: 40,
              alignItems: 'center',
              minHeight: 520,
            }
          : {
              flexDirection: 'row',
              padding: 48,
              flexWrap: 'wrap',
              gap: 40,
              alignItems: 'center',
              minHeight: 420,
            }
      }
    >
      <div
        style={{
          flex: `1 1 ${isPage ? 460 : 420}px`,
          display: 'flex',
          flexDirection: 'column',
          gap: isPage ? 18 : 16,
        }}
      >
        <span className="label">
          {t('bookingLabel')}
          {feature?.status === 'soon' && <PillSoon />}
        </span>
        {isPage ? (
          <>
            <h1 className="hero-h" style={{ maxWidth: 600 }}>
              {t('bookingTitle')}
            </h1>
            <p
              className="muted"
              style={{ margin: 0, fontSize: 18, lineHeight: 1.5, maxWidth: 540 }}
            >
              {t('bookingText')}
            </p>
            <Button
              as="a"
              href="#/beta"
              variant="wine"
              style={{
                alignSelf: 'flex-start',
                height: 48,
                padding: '0 22px',
                fontSize: 15,
                fontWeight: 700,
              }}
            >
              {t('heroBuchenCta')}
            </Button>
          </>
        ) : (
          <>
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
          </>
        )}
      </div>
      <div
        style={{
          flex: `0 1 ${isPage ? 400 : 380}px`,
          position: 'relative',
          minHeight: isPage ? 440 : 420,
          minWidth: 300,
        }}
      >
        {/* Trip Pass: gedrehte Karte (Startseite weiß, Seite Soft), Zug unten –
            beides vollständig in der Kachel (overflow hidden) */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: isPage ? 20 : 24,
            width: isPage ? 320 : 300,
            transform: 'rotate(-5deg)',
            background: isPage ? 'var(--soft)' : '#fff',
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
            <span
              className="note-card-title"
              style={{ fontSize: isPage ? 32 : 30 }}
            >
              {tripPass.city}
            </span>
            <span className="label" style={{ fontSize: 15, color: 'var(--ultramarin)' }}>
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
            {qr && (
              <PixelImage asset={qr} width={isPage ? 110 : 100} height={isPage ? 110 : 100} />
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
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
