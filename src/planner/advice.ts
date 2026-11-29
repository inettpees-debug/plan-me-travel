// Day-pass advice: compares a day's transit legs against typical fares.
// Prices are honest approximations ("ca.") from the operators' published fare
// sheets; the UI links to the official website so the user verifies before
// buying. Nothing here is auto-purchased.

import type { PlannedDay, TransitAuthority, Trip } from '../types'

export const SINGLE_FALLBACK_EUR = 3.2
export const DAY_PASS_FALLBACK_EUR = 9.9

export const AUTHORITIES: TransitAuthority[] = [
  {
    match: ['berlin'],
    name: 'BVG / VBB (Berlin)',
    url: 'https://www.bvg.de/de/Tickets-und-Tarife',
    dayPassEur: 9.9,
    singleEur: 3.8,
  },
  {
    match: ['hamburg'],
    name: 'HVV (Hamburg)',
    url: 'https://www.hvv.de/de/tickets',
    dayPassEur: 8.2,
    singleEur: 3.4,
  },
  {
    match: ['münchen', 'munich'],
    name: 'MVV (München)',
    url: 'https://www.mvv-muenchen.de/tickets',
    dayPassEur: 9.2,
    singleEur: 3.7,
  },
  {
    match: ['frankfurt'],
    name: 'RMV (Frankfurt)',
    url: 'https://www.rmv.de/c/de/tickets',
    dayPassEur: 7.0,
    singleEur: 3.65,
  },
  {
    match: ['köln', 'cologne', 'koeln'],
    name: 'VRS (Köln)',
    url: 'https://www.vrsinfo.de/tickets.html',
    dayPassEur: 8.0,
    singleEur: 3.5,
  },
  {
    match: ['wien', 'vienna'],
    name: 'Wiener Linien',
    url: 'https://www.wienerlinien.at/web/wl/tickets',
    dayPassEur: 8.0,
    singleEur: 2.4,
  },
  {
    match: ['paris'],
    name: 'RATP / Île-de-France Mobilités',
    url: 'https://www.ratp.fr/titres-et-tarifes',
    dayPassEur: 12.6,
    singleEur: 2.15,
  },
  {
    match: ['london'],
    name: 'TfL (London)',
    url: 'https://tfl.gov.uk/fares',
    dayPassEur: 8.9,
    singleEur: 2.8,
  },
  {
    match: ['amsterdam'],
    name: 'GVB (Amsterdam)',
    url: 'https://www.gvb.nl/en/tickets',
    dayPassEur: 10.5,
    singleEur: 3.4,
  },
  {
    match: ['barcelona'],
    name: 'TMB (Barcelona)',
    url: 'https://www.tmb.cat/en/tickets-and-fares',
    dayPassEur: 11.5,
    singleEur: 2.55,
  },
  {
    match: ['madrid'],
    name: 'CRTM (Madrid)',
    url: 'https://www.crtm.es/billetes-y-tarifas',
    dayPassEur: 12.3,
    singleEur: 1.8,
  },
  {
    match: ['rom', 'rome', 'roma'],
    name: 'ATAC (Rom)',
    url: 'https://www.atac.roma.it/en/tickets',
    dayPassEur: 7.0,
    singleEur: 1.5,
  },
  {
    match: ['prag', 'praha', 'prague'],
    name: 'DPP (Prag)',
    url: 'https://www.dpp.cz/en/fares/',
    dayPassEur: 4.5,
    singleEur: 1.2,
  },
  {
    match: ['zürich', 'zurich'],
    name: 'ZVV (Zürich)',
    url: 'https://www.zvv.ch/tickets',
    dayPassEur: 8.6,
    singleEur: 4.6,
  },
  {
    match: ['new york', 'nyc'],
    name: 'MTA (New York)',
    url: 'https://new.mta.info/fares',
    dayPassEur: 34.0, // 7-day unlimited; no daily pass
    singleEur: 2.9,
  },
  {
    match: ['san francisco'],
    name: 'SFMTA (San Francisco)',
    url: 'https://www.sfmta.com/getting-around/fares-passes',
    dayPassEur: 5.0,
    singleEur: 2.3,
  },
  {
    match: ['kopenhagen', 'copenhagen'],
    name: 'DOT (Kopenhagen)',
    url: 'https://www.dot.info/tickets',
    dayPassEur: 10.1,
    singleEur: 3.1,
  },
  {
    match: ['brüssel', 'brussels', 'bruxelles'],
    name: 'STIB (Brüssel)',
    url: 'https://www.stib.brussels/tickets',
    dayPassEur: 8.2,
    singleEur: 2.1,
  },
  {
    match: ['lissabon', 'lisbon', 'lisboa'],
    name: 'Carris / Metro (Lissabon)',
    url: 'https://www.carris.pt/en/tickets/',
    dayPassEur: 6.8,
    singleEur: 1.8,
  },
]

export function findAuthority(destination: string): TransitAuthority | null {
  const d = destination.toLowerCase()
  for (const a of AUTHORITIES) {
    if (a.match.some((m) => d.includes(m))) return a
  }
  return null
}

export interface DayPassAdvice {
  rides: number
  authority: TransitAuthority | null
  singleEur: number
  dayPassEur: number | null
  /** true when a day pass is cheaper than the single tickets it replaces */
  recommended: boolean
}

export function dayPassAdvice(trip: Trip, day: PlannedDay): DayPassAdvice {
  const rides = day.legs.filter((l) => l.mode === 'transit').length
  const authority = findAuthority(trip.destination)
  const singleEur = authority?.singleEur ?? SINGLE_FALLBACK_EUR
  const dayPassEur = authority?.dayPassEur ?? DAY_PASS_FALLBACK_EUR
  const recommended = dayPassEur != null && rides * singleEur > dayPassEur
  return { rides, authority, singleEur, dayPassEur, recommended }
}
