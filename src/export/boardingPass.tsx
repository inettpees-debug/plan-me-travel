// Boarding-pass export: the finished trip as a printable ticket with a QR
// code. The QR encodes the full plan as compact text — scannable everywhere,
// no server involved. When bookings/accounts arrive later, the same QR slot
// can carry a link-tree URL instead, without touching this UI.

import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { PlanResult, Trip } from '../types'
import { useT } from '../i18n'
import { hhmmToMinutes } from '../utils/time'

/** Hard cap so the QR stays reliably scannable (version ~40 alphanumeric). */
export const QR_MAX_CHARS = 2900

/** Pure: compact one-line-per-day payload for the QR code. */
export function buildQrPayload(trip: Trip, plan: PlanResult, truncatedNote: string): string {
  const head = `PLAN ME TRAVEL|${trip.name || trip.destination}|${trip.destination}|${trip.startDate}–${trip.endDate}`
  const days = plan.days.map((day) => {
    const stops = [...day.stops]
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((s) => {
        const poi = trip.pois.find((p) => p.id === s.poiId)
        return poi ? `${s.start} ${poi.name}` : ''
      })
      .filter(Boolean)
      .join('; ')
    return `D${plan.days.indexOf(day) + 1}: ${stops}`
  })
  let payload = [head, ...days].join('||')
  if (payload.length > QR_MAX_CHARS) {
    // shed whole days from the end until it fits, then note the truncation
    const kept: string[] = []
    for (const line of [head, ...days]) {
      if (([...kept, line].join('||') + `||${truncatedNote}`).length > QR_MAX_CHARS) break
      kept.push(line)
    }
    payload = [...kept, truncatedNote].join('||')
  }
  return payload
}

export default function BoardingPass({
  trip,
  plan,
  onClose,
}: {
  trip: Trip
  plan: PlanResult
  onClose: () => void
}) {
  const { t, lang } = useT()
  const [qrUrl, setQrUrl] = useState<string>('')
  const payload = buildQrPayload(trip, plan, t('boardingPassTruncated'))

  useEffect(() => {
    let cancelled = false
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 320,
      color: { dark: '#0a0a0a', light: '#ffffff' },
    }).then((url) => {
      if (!cancelled) setQrUrl(url)
    })
    return () => {
      cancelled = true
    }
  }, [payload])

  const sortedStops = (dayIdx: number) =>
    [...plan.days[dayIdx].stops].sort(
      (a, b) => hhmmToMinutes(a.start) - hhmmToMinutes(b.start),
    )

  function printPass() {
    // the class routes the print CSS: only the pass prints, not the app
    document.body.classList.add('printing-pass')
    window.print()
    document.body.classList.remove('printing-pass')
  }

  const pass = (
    <div className="pass-overlay no-print" onClick={onClose}>
      <div
        className="boarding-pass print-area"
        role="dialog"
        aria-modal="true"
        aria-label={t('boardingPass')}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="pass-head">
          <span className="pass-brand">{t('boardingPassTitle')}</span>
          <span className="pass-passenger mono">{t('passenger')}</span>
        </header>

        <section className="pass-route">
          <div className="pass-route-main">
            <span className="pass-dest">{trip.destination.toUpperCase()}</span>
            <span className="pass-date mono">
              {t('boardingPassDate')} {trip.startDate}
              {trip.startDate !== trip.endDate ? ` – ${trip.endDate}` : ''}
            </span>
          </div>
          <div className="pass-meta mono">
            <span>
              {t('boardingPassDays')} {plan.days.length}
            </span>
            {trip.accommodation && <span>{trip.accommodation.name}</span>}
          </div>
        </section>

        <div className="pass-perforation" aria-hidden="true" />

        <section className="pass-days">
          {plan.days.map((day, i) => (
            <div key={day.date} className="pass-day">
              <span className="pass-day-label mono">
                {t('day')} {i + 1} · {day.date.slice(5)}
              </span>
              <ul className="pass-stops mono">
                {sortedStops(i).map((s) => {
                  const poi = trip.pois.find((p) => p.id === s.poiId)
                  if (!poi) return null
                  return (
                    <li key={s.poiId}>
                      <span className="pass-stop-time">{s.start}</span>
                      <span className="pass-stop-name">{poi.name}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </section>

        <div className="pass-perforation" aria-hidden="true" />

        <footer className="pass-stub">
          <div className="pass-qr">
            {qrUrl ? (
              <img src={qrUrl} alt={t('boardingPassScan')} width={140} height={140} />
            ) : (
              <div className="pass-qr-placeholder" />
            )}
            <span className="pass-qr-hint">{t('boardingPassScan')}</span>
          </div>
          <div className="pass-qr-note small muted">
            {lang === 'de'
              ? 'QR enthält den Reiseplan als Text. Gebuchte Tickets erscheinen hier später über einen Link.'
              : 'QR contains the itinerary as text. Booked tickets will appear here as a link later.'}
          </div>
        </footer>

        <div className="pass-actions no-print">
          <button className="btn btn-primary" onClick={printPass}>
            {t('printPlan')}
          </button>
          <button className="btn" onClick={onClose}>
            {lang === 'de' ? 'Schließen' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  )

  // portal straight to the body: the print CSS hides #root while the
  // boarding pass prints, so the overlay must not live inside it
  return createPortal(pass, document.body)
}
