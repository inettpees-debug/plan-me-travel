import { useMemo } from 'react'
import Tile from '../components/Tile'
import Button from '../components/Button'
import { useT } from '../i18n'
import { demo, events } from '../data'
import { formatEventCompact, shortEventName, upcomingEvents } from '../ranking/select'
import type { ColorToken } from '../data/types'

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

/** Event-Liste (Geschäftsreisen): kommende Events, Datum >= heute, limit 5,
 *  Regionen aus demo.bizEventRegions (Referenz: DACH + Europa) – Auswahl über
 *  die reine Funktion upcomingEvents, später per API/Sync. */
export default function EventList({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  const list = useMemo(
    () => upcomingEvents(events, todayIso(), 5, demo.bizEventRegions),
    [],
  )
  return (
    <Tile span={8} color={color} style={{ padding: 36, gap: 12 }}>
      <span className="label">{t('eventListLabel')}</span>
      <h2 style={{ fontSize: 36 }}>{t('eventListTitle')}</h2>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 8 }}>
        {list.map((event) => (
          <div className="event-row" key={event.name}>
            <span className="event-date">{formatEventCompact(event)}</span>
            <span style={{ fontSize: 15, fontWeight: 600 }}>
              {shortEventName(event.name)} · {event.city}
            </span>
            <Button as="a" href="#/planen" variant="soft" style={{ height: 34, padding: '0 12px', fontSize: 14 }}>
              {t('eventPlanBtn')}
            </Button>
          </div>
        ))}
      </div>
    </Tile>
  )
}
