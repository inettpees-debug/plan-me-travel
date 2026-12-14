import Tile from '../components/Tile'
import { useT } from '../i18n'
import { demo } from '../data'
import type { ColorToken } from '../data/types'

/** Tagesplan-Demo auf weißer Kachel (Planen-Seite): Termin-Zettel + Zeilen
 *  aus demo.samplePlan – derselbe Datentyp, den buildPlan() später liefert. */
export default function DayPlanDemo({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  const plan = demo.samplePlan
  return (
    <Tile span={5} color={color} style={{ padding: 32, gap: 10 }}>
      <div className="note-card note-card-sm" style={{ top: 20, right: 20 }}>
        <span className="label" style={{ fontSize: 13 }}>
          {t('planAnchorLabel')}
        </span>
        <span className="note-card-title" style={{ fontSize: 20 }}>
          {plan.anchor.time} {plan.anchor.title}
        </span>
      </div>
      <span className="label" style={{ marginTop: 72 }}>
        {plan.dayLabel}
      </span>
      <h3 className="h-30" style={{ fontSize: 30 }}>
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
