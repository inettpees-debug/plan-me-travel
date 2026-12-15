import { describe, expect, it } from 'vitest'
import {
  pickNextEvent,
  rankAssets,
  upcomingEvents,
  isUpcoming,
  formatEventDate,
  formatEventCompact,
  shortEventName,
} from './select'
import { assets, events } from '../data'
import type { EventItem, PixelAsset } from '../data/types'

const TODAY = '2026-12-13'

describe('rankAssets', () => {
  it('ohne prefs: kuratierte Reihenfolge (fallback curated)', () => {
    const scenes = rankAssets(assets, undefined, { kind: 'scene' })
    expect(scenes).toEqual(assets.filter((a) => a.kind === 'scene'))
  })

  it('filtert nach kind und city', () => {
    const de = rankAssets(assets, undefined, { city: 'Berlin' })
    expect(de).toHaveLength(1)
    expect(de[0].id).toBe('berlin')
  })

  it('sortiert nach B2-Kategorie-Scores, stabil bei Gleichstand', () => {
    const prefs = { categories: { Kultur: 1, Natur: 0.8 } }
    const ranked = rankAssets(assets, prefs, { kind: 'scene' })
    // jede Kultur-Szene vor jeder Nur-Natur-Szene
    const firstNature = ranked.findIndex((a) => a.categories[0] === 'Natur' && !a.categories.includes('Kultur'))
    const lastCulture = ranked.reduce(
      (last, a, i) => (a.categories.includes('Kultur') ? i : last),
      -1,
    )
    expect(firstNature).toBeGreaterThan(lastCulture)
  })

  it('Demo-Profil-Form (topCategories) zählt Rang, nicht Score', () => {
    const prefs = { topCategories: ['Kultur', 'Aussicht', 'Essen'] }
    const ranked = rankAssets(assets, prefs, { kind: 'scene', limit: 3 })
    expect(ranked.length).toBe(3)
    // Top-1 (Kultur) muss vor Top-3 (Essen) stehen, wenn beide im Limit sind
    const pos = (cat: string) => ranked.findIndex((a) => a.categories.includes(cat))
    if (pos('Kultur') >= 0 && pos('Essen') >= 0) expect(pos('Kultur')).toBeLessThan(pos('Essen'))
  })

  it('leere Inputs: leere Liste, kein Crash', () => {
    const none: PixelAsset[] = []
    expect(rankAssets(none, { categories: { Kultur: 1 } })).toEqual([])
  })
})

describe('pickNextEvent / upcomingEvents', () => {
  it('kommende Events: alles mit start >= today, chronologisch', () => {
    const list = upcomingEvents(events, TODAY)
    expect(list.length).toBe(events.length) // alle Events liegen in der Zukunft
    expect(list[0].start).toBe('2027-01-06')
  })

  it('limit deckelt die Liste (Geschäftsreisen-Seite: 5)', () => {
    const list = upcomingEvents(events, TODAY, 5)
    expect(list).toHaveLength(5)
    expect(list[0].name).toBe('CES (Consumer Electronics Show)')
    expect(list[4].name).toBe('STEP Conference') // chronologisch: 5. Eintrag ist Dubai
  })

  it('regions filtert nach Region (Geschäftsreisen: DACH + Europa, aus demo.json)', () => {
    const list = upcomingEvents(events, TODAY, 5, ['DACH', 'Europa'])
    expect(list.map((e) => e.region)).not.toContain('Nordamerika')
    expect(list.map((e) => e.region)).not.toContain('Rest der Welt')
    expect(list[0].name).toBe('DLD (Digital-Life-Design)') // CES (Las Vegas) fällt weg
  })

  it('vergangene Events fliegen raus (isUpcoming mit end)', () => {
    const past: EventItem = {
      name: 'Alt',
      city: 'X',
      country: 'Y',
      region: 'Europa',
      start: '2026-11-01',
      end: '2026-11-03',
    }
    expect(isUpcoming(past, TODAY)).toBe(false)
    const running: EventItem = { ...past, start: '2026-12-12', end: '2026-12-15' }
    expect(isUpcoming(running, TODAY)).toBe(true) // läuft noch
  })

  it('Region-Treffer schlägt früheres, fernes Event', () => {
    const user = { region: 'DACH', interests: [] }
    const picked = pickNextEvent(events, user, TODAY)
    expect(picked?.name).toBe('DLD (Digital-Life-Design)') // München vor CES Las Vegas
  })

  it('ohne Region-Treffer gewinnt das früheste Datum', () => {
    const user = { region: 'Nordamerika', interests: [] }
    const picked = pickNextEvent(events, user, TODAY)
    expect(picked?.city).toBe('Las Vegas') // CES 06.01., Region-Treffer + frühester
  })

  it('Interessen-Tag hebt Treffer (name/city enthält Tag)', () => {
    const user = { region: 'Rest der Welt', interests: ['tech'] }
    const picked = pickNextEvent(events, user, TODAY)
    // alle Regionen fern => Interessen entscheiden: "Tech Summit" Nairobi schlägt Qatar
    expect(picked?.name).toBe('Africa Tech Summit')
  })

  it('nur vergangene Events => null (Kachel wird ausgeblendet)', () => {
    const past: EventItem[] = [
      {
        name: 'Vorbei',
        city: 'X',
        country: 'Y',
        region: 'Europa',
        start: '2026-01-01',
        end: null,
      },
    ]
    expect(pickNextEvent(past, { region: 'Europa', interests: [] }, TODAY)).toBeNull()
  })

  it('leere Event-Liste => null', () => {
    expect(pickNextEvent([], { region: 'DACH', interests: [] }, TODAY)).toBeNull()
  })
})

describe('formatEventDate / shortEventName', () => {
  const DE = 'Jan,Feb,Mär,Apr,Mai,Jun,Jul,Aug,Sep,Okt,Nov,Dez'.split(',')

  it('mehrtägig im selben Monat: großer Starttag, Range bis Endtag', () => {
    const dld = events.find((e) => e.city === 'München')!
    expect(formatEventDate(dld, DE)).toEqual({ big: '14', range: '–16. Jan', year: '2027' })
  })

  it('eintägig (end null): Range = Kurzmonat des Starts', () => {
    const single: EventItem = {
      name: 'X',
      city: 'X',
      country: 'X',
      region: 'Europa',
      start: '2027-03-10',
      end: null,
    }
    expect(formatEventDate(single, DE)).toEqual({ big: '10', range: 'Mär', year: '2027' })
  })

  it('mehrtägig über Monatsgrenze: Endmonat zählt', () => {
    const qatar = events.find((e) => e.city === 'Doha')!
    expect(formatEventDate(qatar, DE)).toEqual({ big: '31', range: '–3. Feb', year: '2027' })
  })

  it('shortEventName schneidet Klammerzusatz', () => {
    expect(shortEventName('DLD (Digital-Life-Design)')).toBe('DLD')
    expect(shortEventName('CES (Consumer Electronics Show)')).toBe('CES')
    expect(shortEventName('STARTUPLAND')).toBe('STARTUPLAND')
  })

  it('formatEventCompact: kompakt "14.–16.01.", eintägig "27.01.", monatsübergreifend "31.01.–3.02."', () => {
    expect(formatEventCompact(events.find((e) => e.city === 'München')!)).toBe('14.–16.01.')
    expect(
      formatEventCompact({
        name: 'X',
        city: 'X',
        country: 'X',
        region: 'Europa',
        start: '2027-03-10',
        end: null,
      }),
    ).toBe('10.03.')
    expect(formatEventCompact(events.find((e) => e.city === 'Doha')!)).toBe('31.01.–3.02.')
  })
})
