import Tile from '../components/Tile'
import { useT } from '../i18n'
import { demo } from '../data'
import type { ColorToken } from '../data/types'

/** Tagesplan-Demo auf weißer Kachel (Planen-Seite): Termin-Zettel oben in
 *  Flussrichtung (nicht absolut), Tages-Label, Zeilen aus demo.samplePlan –
 *  derselbe Datentyp, den buildPlan() später liefert. */
export default function DayPlanDemo({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  const plan = demo.samplePlan
  return (
    <Tile span={5} color={color} style={{ padding: '36px 32px', gap: 12 }}>
      <div className="note-card-static">
        <span className="label" style={{ fontSize: 14 }}>
          {t('planAnchorLabel')}
        </span>
        <span className="note-card-title" style={{ fontSize: 24 }}>
          {plan.anchor.time} {plan.anchor.title}
        </span>
      </div>
      <span className="label">{plan.dayLabel}</span>
      <h3 style={{ fontSize: 28, lineHeight: 1.1, letterSpacing: '-0.025em' }}>
        {t('dayPlanTitle')}
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 'auto' }}>
        {plan.stops.map((stop) => (
          <div className="plan-row plan-row-sm" key={`${stop.time}-${stop.name}`}>
            <span className="plan-time muted">{stop.time}</span>
            <span
              className="plan-dot"
              style={{ background: stop.fixed ? 'var(--gelb)' : 'var(--plan-tag)' }}
            />
            <span style={{ fontSize: 15 }}>{stop.name}</span>
            <span className="plan-tag" style={{ background: stop.fixed ? 'var(--gelb)' : 'var(--plan-tag)' }}>
              {stop.fixed ? t('planFixedTag') : stop.tag}
            </span>
          </div>
        ))}
      </div>
    </Tile>
  )
}
