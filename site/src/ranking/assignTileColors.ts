// Kachelfarben-Vergabe – reine Funktion (wie buildPlan in der App).
//
// Drei Stufen (freigegebener Plan, Variante J):
// 1. pinned aus theme.json gewinnt immer (hero, booking-home, whu-…).
// 2. kuratierte Farbe aus der Slot-Liste (layout.json / layout.ts) = Daten.
//    Die Referenz pages/*.html ist die Wahrheit; wo sie selbst die Regeln
//    dehnt (zwei benachbarte Weinrot-Kacheln auf /inspiration), gilt die
//    kuratierte Angabe – dokumentierte Abweichung, kein JSX-Hardcode.
// 3. Regel-Vergabe für Slots ohne Farbe: Standard Weiß; Akzente nur aus der
//    tileRotation, wenn weder das Band-Budget (pro Grid-Zeile höchstens je
//    eine Kachel primary/wine/accent) noch die Nachbarschaft (nie gleiche
//    Farbe direkt neben-/übereinander) dagegen spricht. Bild-Slots sind
//    neutral (null) – das Foto füllt die Fläche.
import type { ColorToken, LayoutSlot, Theme } from '../data/types'

export type TileColor = ColorToken | null

interface Placed {
  slot: LayoutSlot
  /** besetzte Spalten (0-basiert) */
  col: number
  row: number
  span: number
  rowSpan: number
  color: TileColor
  /** Farbe sichtbar (kein Bild-Slot) */
  visible: boolean
}

const COLUMNS = 12

/** pinned-Schlüssel für einen Slot im Seitenkontext ('index' = home).
 *  hero gehört nur zur Startseite – Unterseiten-Heros tragen ihre kuratierte
 *  Farbe in der Slot-Liste (Planen weinrot, Buchen weiß, Rest Ultramarin). */
function pinnedKey(slot: string, page: string): string | null {
  const isHome = page === 'index'
  if (slot === 'hero' && isHome) return 'hero'
  if (slot === 'feature:booking' && isHome) return 'booking-home'
  if (slot === 'whu') return isHome ? 'whu-home' : 'whu-subpages'
  if (slot === 'cta-whu') return 'whu-subpages'
  return null
}

/** Sparse-Auto-Placement wie CSS grid (row): Zeile/Spalte pro Kachel.
 *  Slots gleicher stack-Gruppe teilen eine Zelle (wie SlotRenderer rendert):
 *  die Gruppe wird als ein Element platziert, alle Mitglieder erhalten
 *  dieselbe Position. */
function place(slots: LayoutSlot[]): Placed[] {
  // Belegung: Map "row:col" → belegt
  const occupied = new Set<string>()
  const key = (r: number, c: number) => `${r}:${c}`
  const free = (row: number, col: number, span: number, rowSpan: number) => {
    for (let r = row; r < row + rowSpan; r++)
      for (let c = col; c < col + span; c++) if (occupied.has(key(r, c))) return false
    return true
  }
  let row = 0
  let col = 0
  const placed: Placed[] = []
  let i = 0
  while (i < slots.length) {
    // Stapel-Gruppe aufnehmen (aufeinanderfolgend, gleiche ID)
    const group: LayoutSlot[] = [slots[i]]
    while (i + group.length < slots.length && slots[i + group.length].stack && slots[i + group.length].stack === group[0].stack) {
      group.push(slots[i + group.length])
    }
    i += group.length

    const span = Math.max(1, Math.min(COLUMNS, group[0].span))
    const rowSpan = Math.max(1, group[0].rowSpan ?? 1)
    while (!free(row, col, span, rowSpan)) {
      col += 1
      if (col + span > COLUMNS) {
        row += 1
        col = 0
      }
    }
    for (let r = row; r < row + rowSpan; r++)
      for (let c = col; c < col + span; c++) occupied.add(key(r, c))
    for (const slot of group)
      placed.push({ slot, row, col, span, rowSpan, color: null, visible: true })
    col += span
    if (col >= COLUMNS) {
      row += 1
      col = 0
    }
  }
  return placed
}

/** Akzent-Farben (alles außer weiß) */
const isAccent = (c: TileColor): c is ColorToken => c !== null && c !== 'white'

/**
 * Vergibt die Kachelfarbe für jede Slot-Liste. Rückgabe parallel zu slots:
 * Token-Name oder null (farbneutraler Bild-Slot).
 */
export function assignTileColors(slots: LayoutSlot[], theme: Theme, page = 'index'): TileColor[] {
  const placed = place(slots)

  // Farbe pro Kachel ermitteln (Band = oberste Zeile der Kachel)
  const accentPerBand = new Map<number, Set<ColorToken>>()
  // sichtbare Farbfläche pro Zelle, für Nachbarschafts-Prüfung
  const colorGrid = new Map<string, ColorToken>()

  const cell = (r: number, c: number) => `${r}:${c}`

  const colors: TileColor[] = []
  for (const p of placed) {
    // Bild-Slots: kuratierte Farbe aus der Slot-Liste (Referenz: Weinrot-
    // Flächen hinter den Fotos), sonst neutral
    if (p.slot.slot === 'image') {
      colors.push(p.slot.color ?? null)
      continue
    }

    // Stufe 1: pinned
    const pk = pinnedKey(p.slot.slot, page)
    if (pk && theme.pinned[pk]) {
      p.color = theme.pinned[pk]
      p.visible = true
      colors.push(p.color)
      markCells(p, p.color)
      continue
    }

    // Stufe 2: kuratierte Farbe aus der Slot-Liste (Daten)
    if (p.slot.color) {
      p.color = p.slot.color
      colors.push(p.color)
      markCells(p, p.color)
      continue
    }

    // Stufe 3: Regel-Vergabe – Weiß, Akzent nur wenn Rotation passt und
    // weder Band-Budget noch Nachbarschaft verletzt werden
    let assigned: TileColor = 'white'
    for (const candidate of theme.tileRotation) {
      if (candidate === 'white') break // Rotation beginnt mit Weiß => Standard
      if (!isAccent(candidate)) continue
      if (bandHas(p.row, candidate)) continue
      if (touchesNeighbor(p, candidate)) continue
      assigned = candidate
      bandAdd(p.row, candidate)
      break
    }
    p.color = assigned
    colors.push(assigned)
    markCells(p, assigned)
  }

  return colors

  function bandHas(row: number, c: ColorToken): boolean {
    return accentPerBand.get(row)?.has(c) ?? false
  }
  function bandAdd(row: number, c: ColorToken): void {
    if (!accentPerBand.has(row)) accentPerBand.set(row, new Set())
    accentPerBand.get(row)!.add(c)
  }
  function markCells(p: Placed, color: TileColor): void {
    if (color === null) return
    if (isAccent(color)) bandAdd(p.row, color)
    for (let r = p.row; r < p.row + p.rowSpan; r++)
      for (let c = p.col; c < p.col + p.span; c++) colorGrid.set(cell(r, c), color)
  }
  function touchesNeighbor(p: Placed, candidate: ColorToken): boolean {
    // links / rechts in jeder belegten Zeile, oben / unten in jeder Spalte
    for (let r = p.row; r < p.row + p.rowSpan; r++) {
      if (colorGrid.get(cell(r, p.col - 1)) === candidate) return true
      if (colorGrid.get(cell(r, p.col + p.span)) === candidate) return true
    }
    for (let c = p.col; c < p.col + p.span; c++) {
      if (colorGrid.get(cell(p.row - 1, c)) === candidate) return true
      if (colorGrid.get(cell(p.row + p.rowSpan, c)) === candidate) return true
    }
    return false
  }
}
