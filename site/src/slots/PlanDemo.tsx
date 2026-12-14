import Tile from '../components/Tile'
import DayPlanRow from '../components/DayPlanRow'
import { useT } from '../i18n'
import { demo } from '../data'
import type { ColorToken } from '../data/types'

/** Planen-Demo: weinrote Kachel, gelber Termin-Zettel (in der Kachel),
 *  Tagesplan-Zeilen aus demo.samplePlan (später: echter buildPlan()-Output). */
export default function PlanDemo({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  const plan = demo.samplePlan
  return (
    <Tile
      span={7}
      color={color}
      style={{ padding: 40, gap: 18 }}
    >
      {/* Termin-Zettel: vollständig in der Kachel (Variante J) */}
      <div className="note-card" style={{ top: 32, right: 36 }}>
        <span className="label">{t('planAnchorLabel')}</span>
        <span className="note-card-title">
          {plan.anchor.time} {plan.anchor.title}
        </span>
      </div>
      <span className="label">{t('planLabel')}</span>
      <h2 className="h-48" style={{ maxWidth: 440 }}>
        {t('planTitle')}
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 6 }}>
        {plan.stops.map((stop) => (
          <DayPlanRow key={`${stop.time}-${stop.name}`} stop={stop} />
        ))}
      </div>
    </Tile>
  )
}
