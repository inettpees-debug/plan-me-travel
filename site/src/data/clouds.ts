// Wolken-Positionen aus der Referenz (pages/*.html): top/left in % der
// Seitenhöhe/-breite, width in %, Deckkraft. Daten, damit der Himmel später
// konfigurierbar bleibt.
import type { CloudSpec } from '../data/types'

export const clouds: CloudSpec[] = [
  { top: 1, left: -20, width: 36, opacity: 0.85 },
  { top: 5, left: 82, width: 32, opacity: 0.85 },
  { top: 17, left: -26, width: 42, opacity: 0.85 },
  { top: 22, left: 78, width: 38, opacity: 0.85 },
  { top: 33, left: -30, width: 46, opacity: 1 },
  { top: 37, left: 74, width: 44, opacity: 1 },
  { top: 46, left: -24, width: 50, opacity: 1 },
  { top: 50, left: 70, width: 48, opacity: 1 },
  { top: 57, left: -34, width: 56, opacity: 1 },
  { top: 60, left: 62, width: 54, opacity: 1 },
  { top: 66, left: -18, width: 58, opacity: 1 },
  { top: 69, left: 52, width: 60, opacity: 1 },
  { top: 73, left: -38, width: 64, opacity: 1 },
  { top: 75, left: 70, width: 62, opacity: 1 },
  { top: 79, left: 8, width: 66, opacity: 1 },
  { top: 81, left: -30, width: 70, opacity: 1 },
  { top: 83, left: 48, width: 70, opacity: 1 },
  { top: 86, left: -10, width: 76, opacity: 1 },
  { top: 87, left: 60, width: 72, opacity: 1 },
  { top: 89, left: 18, width: 80, opacity: 1 },
  { top: 90, left: -30, width: 80, opacity: 1 },
  { top: 91, left: 50, width: 80, opacity: 1 },
]
