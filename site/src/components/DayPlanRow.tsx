import type { PlanStop } from '../data/types'
import { useT } from '../i18n'

/**
 * Tagesplan-Zeile: Raster 60px | 18px | 1fr | auto, Uhrzeit in Pixelify,
 * eckiger Farbpunkt, Tag-Pill in derselben Farbe. Fester Termin => Gelb
 * (theme.components.fixedAnchor: „hier passiert etwas“).
 */
export default function DayPlanRow({ stop }: { stop: PlanStop }) {
  const { t } = useT()
  const dotColor = stop.fixed ? 'var(--gelb)' : 'var(--plan-tag)'
  return (
    <div className="plan-row">
      <span className="plan-time muted">{stop.time}</span>
      <span className="plan-dot" style={{ background: dotColor }} />
      <span>{stop.name}</span>
      {stop.fixed ? (
        <span className="plan-tag" style={{ background: 'var(--gelb)' }}>
          {t('planFixedTag')}
        </span>
      ) : (
        <span className="plan-tag">{stop.tag}</span>
      )}
    </div>
  )
}
