import { describe, expect, it } from 'vitest'
import { parseOverpass, buildOverpassQuery } from './overpass'
import { parseFame } from './wikidata'
import { viewboxAround } from './nominatim'

describe('buildOverpassQuery', () => {
  it('builds a bounded query for the selected categories', () => {
    const q = buildOverpassQuery({ lat: 52.52, lng: 13.405 }, 2000, ['museum'], 50)
    expect(q).toContain('around:2000,52.52,13.405')
    expect(q).toContain('["tourism"="museum"]')
    expect(q).toContain('[out:json]')
    expect(q).toContain('out center 50;')
  })

  it('includes ways as well as nodes', () => {
    const q = buildOverpassQuery({ lat: 52.52, lng: 13.405 }, 1000, ['park'])
    expect(q).toContain('node["leisure"~"^(park|garden)$"]')
    expect(q).toContain('way["leisure"~"^(park|garden)$"]')
  })
})

describe('parseOverpass', () => {
  const center = { lat: 52.52, lng: 13.405 }

  it('extracts named places with categories and distances', () => {
    const places = parseOverpass(
      [
        {
          type: 'node',
          id: 1,
          lat: 52.521,
          lng: 13.406,
          tags: { name: 'Museum X', tourism: 'museum', wikidata: 'Q123' },
        },
        {
          type: 'way',
          id: 2,
          center: { lat: 52.515, lon: 13.41 },
          tags: { name: 'Großer Park', leisure: 'park' },
        },
      ],
      center,
    )
    expect(places).toHaveLength(2)
    expect(places[0].name).toBe('Museum X')
    expect(places[0].category).toBe('museum')
    expect(places[0].wikidata).toBe('Q123')
    expect(places[0].classicTag).toBe(false)
    expect(places[1].name).toBe('Großer Park')
    expect(places[1].category).toBe('park')
    expect(places[1].lat).toBeCloseTo(52.515, 3)
    expect(places[1].distanceM).toBeGreaterThan(0)
  })

  it('marks attractions and historic sites as classic', () => {
    const places = parseOverpass(
      [
        {
          type: 'node',
          id: 3,
          lat: 52.516,
          lng: 13.377,
          tags: { name: 'Tor', tourism: 'attraction' },
        },
        {
          type: 'node',
          id: 4,
          lat: 52.517,
          lng: 13.378,
          tags: { name: 'Alter Turm', historic: 'monument' },
        },
      ],
      center,
    )
    expect(places[0].classicTag).toBe(true)
    expect(places[1].classicTag).toBe(true)
  })

  it('drops unnamed elements, duplicates and unknown categories', () => {
    const el = {
      type: 'node' as const,
      id: 5,
      lat: 52.52,
      lng: 13.405,
      tags: { tourism: 'museum', name: 'M' },
    }
    const places = parseOverpass(
      [
        el,
        { ...el, id: 5, tags: { tourism: 'museum' } }, // no name
        { type: 'node', id: 9, lat: 52.52, lng: 13.405, tags: { name: 'Schule', amenity: 'school' } }, // unmapped category
      ],
      center,
    )
    expect(places).toHaveLength(1)
  })

  it('ignores malformed wikidata ids', () => {
    const places = parseOverpass(
      [
        {
          type: 'node',
          id: 6,
          lat: 52.52,
          lng: 13.405,
          tags: { name: 'Ort', tourism: 'museum', wikidata: 'not-a-qid' },
        },
      ],
      center,
    )
    expect(places[0].wikidata).toBeUndefined()
  })
})

describe('parseFame', () => {
  it('counts sitelinks per entity', () => {
    const fame = parseFame({
      entities: {
        Q1: { sitelinks: { dewiki: {}, enwiki: {}, frwiki: {} } },
        Q2: { sitelinks: {} },
        Q3: { missing: '' },
      },
    })
    expect(fame['Q1']).toBe(3)
    expect(fame['Q2']).toBe(0)
    expect(fame['Q3']).toBeUndefined()
  })

  it('handles an empty response', () => {
    expect(parseFame({ entities: {} })).toEqual({})
  })
})

describe('viewboxAround', () => {
  it('builds a symmetric box around the point', () => {
    const box = viewboxAround(52.52, 13.405)
    const [left, top, right, bottom] = box.split(',').map(Number)
    expect(left).toBeLessThan(13.405)
    expect(right).toBeGreaterThan(13.405)
    expect(top).toBeGreaterThan(52.52)
    expect(bottom).toBeLessThan(52.52)
    // the point sits at the box's centre in both axes
    expect(right - 13.405).toBeCloseTo(13.405 - left, 3)
    expect(top - 52.52).toBeCloseTo(52.52 - bottom, 3)
  })

  it('widens the box in longitude at high latitudes', () => {
    const mid = viewboxAround(0, 13.405).split(',').map(Number)
    const north = viewboxAround(60, 13.405).split(',').map(Number)
    const widthMid = mid[2] - mid[0]
    const widthNorth = north[2] - north[0]
    expect(widthNorth).toBeGreaterThan(widthMid)
  })
})
