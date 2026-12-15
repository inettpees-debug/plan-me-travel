import { useMemo } from 'react'
import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import Button from '../components/Button'
import { useT } from '../i18n'
import { assetById, events } from '../data'
import { defaultUser } from '../data/layout'
import { formatEventDate, pickNextEvent, shortEventName } from '../ranking/select'
import type { ColorToken } from '../data/types'

/** heute als ISO-Datum (Runtime-Umgebung, Funktion selbst bleibt rein) */
function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

/** „Nächstes Event für dich": pickNextEvent wählt (Datum >= heute, Region),
 *  ohne Treffer wird die Kachel ausgeblendet (select.hideIfEmpty). */
export default function NextEvent({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  const event = useMemo(() => pickNextEvent(events, defaultUser, todayIso()), [])
  if (!event) return null // hideIfEmpty

  const parts = formatEventDate(event, t('monthsShort').split(','))
  const arrow = assetById('pfeil')

  return (
    <Tile
      span={4}
      color={color}
      style={{ padding: 28, gap: 14, minHeight: 300 }}
    >
      <span className="label">{t('eventLabel')}</span>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14 }}>
        <span className="big-num">{parts.big}</span>
        <span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.3, paddingBottom: 4 }}>
          {parts.range}
          <br />
          {parts.year}
        </span>
      </div>
      <h2 className="h-30">
        {shortEventName(event.name)} · {event.city}
      </h2>
      <Button
        as="a"
        href="#/planen"
        variant="wine"
        style={{ marginTop: 'auto', alignSelf: 'flex-start', fontWeight: 600 }}
      >
        {t('eventPlanWeekend')}
        {arrow && <PixelImage asset={arrow} width={16} height={16} />}
      </Button>
    </Tile>
  )
}
