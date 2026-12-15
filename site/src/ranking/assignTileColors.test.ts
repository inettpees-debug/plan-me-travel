import { describe, expect, it } from 'vitest'
import { assignTileColors } from './assignTileColors'
import { theme } from '../data'
import { indexSlots } from '../data/layout'
import type { LayoutSlot } from '../data/types'

describe('assignTileColors', () => {
  it('index: reproduziert die 7 Referenz-Kacheln aus layout.json', () => {
    const colors = assignTileColors(indexSlots, theme, 'index')
    expect(colors).toEqual([
      'primary', // hero (pinned)
      'white', // inspo-board
      'accent', // next-event (kuratiert)
      'white', // whu-home (pinned)
      'wine', // plan-demo (kuratiert)
      'white', // business
      'primary', // feature:booking (pinned booking-home)
    ])
  })

  it('pinned gewinnt über kuratierte Farbe', () => {
    const slots: LayoutSlot[] = [{ slot: 'hero', span: 8, color: 'white' }]
    expect(assignTileColors(slots, theme, 'index')).toEqual(['primary'])
  })

  it('WHU: Startseite weiß, Unterseiten Ultramarin (whu-subpages)', () => {
    const home = assignTileColors([{ slot: 'whu', span: 4 }], theme, 'index')
    const sub = assignTileColors([{ slot: 'cta-whu', span: 4 }], theme, 'beta')
    expect(home).toEqual(['white'])
    expect(sub).toEqual(['primary'])
  })

  it('Bild-Slots: kuratierte Farbe (Referenz: Weinrot-Fläche), sonst neutral', () => {
    const curated = assignTileColors(
      [{ slot: 'image', span: 4, color: 'wine', asset: 'lissabon' }],
      theme,
      'index',
    )
    expect(curated).toEqual(['wine'])
    const plain = assignTileColors([{ slot: 'image', span: 4, asset: 'lissabon' }], theme, 'index')
    expect(plain).toEqual([null])
  })

  it('Regel-Fallback: uncurated Slots bleiben überwiegend weiß', () => {
    const slots: LayoutSlot[] = Array.from({ length: 12 }, (_, i) => ({
      slot: `x${i}`,
      span: 3,
    }))
    const colors = assignTileColors(slots, theme, 'index')
    expect(colors[0]).toBe('white')
    // überwiegend weiß
    const whites = colors.filter((c) => c === 'white').length
    expect(whites).toBeGreaterThanOrEqual(7)
  })

  it('Regel-Fallback: pro Band höchstens je eine Kachel primary/wine/accent', () => {
    // 8 Kacheln à 3 Spalten => 2 Bänder à 4 Kacheln (1 Band = 1 Zeile à 12 Spalten)
    const slots: LayoutSlot[] = Array.from({ length: 8 }, (_, i) => ({
      slot: `x${i}`,
      span: 3,
    }))
    const colors = assignTileColors(slots, theme, 'index')
    // Band 1 = Index 0-3 (Zeile 1), Band 2 = Index 4-7 (Zeile 2)
    const perBand = (from: number, to: number) => colors.slice(from, to)
    for (const band of [perBand(0, 4), perBand(4, 8)]) {
      for (const accent of ['primary', 'wine', 'accent'] as const) {
        expect(band.filter((c) => c === accent).length).toBeLessThanOrEqual(1)
      }
    }
  })

  it('Regel-Fallback: nie gleiche Akzentfarbe direkt nebeneinander (Weiß darf, sonst gäbe es keinen überwiegend weißen Boden)', () => {
    const slots: LayoutSlot[] = Array.from({ length: 24 }, (_, i) => ({
      slot: `x${i}`,
      span: 3,
    }))
    const colors = assignTileColors(slots, theme, 'index')
    const accent = (c: (typeof colors)[number]) => c !== null && c !== 'white'
    // horizontal benachbarte Kacheln (4 pro Zeile): nie dieselbe Akzentfarbe
    for (let i = 0; i + 1 < colors.length; i++) {
      if (i % 4 !== 3 && (accent(colors[i]) || accent(colors[i + 1]))) {
        expect(colors[i]).not.toBe(colors[i + 1])
      }
    }
    // vertikal benachbart (gleiche Spaltenposition, Zeile darunter)
    for (let i = 4; i < colors.length; i++) {
      if (accent(colors[i]) || accent(colors[i - 4])) {
        expect(colors[i]).not.toBe(colors[i - 4])
      }
    }
  })

  it('deterministisch: gleiche Eingabe, gleiche Ausgabe', () => {
    const slots: LayoutSlot[] = Array.from({ length: 9 }, (_, i) => ({
      slot: `x${i}`,
      span: 4,
    }))
    expect(assignTileColors(slots, theme, 'index')).toEqual(
      assignTileColors(slots, theme, 'index'),
    )
  })
})
