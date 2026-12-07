/**
 * B2 preference profile — pure computation over stored trip JSON.
 * The client never receives raw history here, only the resulting scores
 * (Datensparsamkeit). Defensive by design: the stored data is client-written
 * JSON, so every field is validated before it counts.
 */
export interface Preferences {
  /** normalized weight per category (sums to ~1); empty when no usable data */
  categories: Record<string, number>
  /** median of past trip budgets in EUR; null when none were set */
  typicalBudgetEur: number | null
}

const CATEGORIES = new Set([
  'museum',
  'sightseeing',
  'park',
  'viewpoint',
  'food',
  'shopping',
  'nightlife',
  'event',
  'other',
])

/** must-see counts three times as much as optional */
const PRIORITY_WEIGHT: Record<string, number> = { must: 3, nice: 2, optional: 1 }

interface PoiLike {
  category?: unknown
  priority?: unknown
}

interface TripLike {
  pois?: unknown
  budgetEur?: unknown
}

export function computePreferences(trips: unknown[]): Preferences {
  const weights = new Map<string, number>()
  const budgets: number[] = []
  for (const raw of trips) {
    const trip = raw as TripLike
    if (!trip || typeof trip !== 'object') continue
    // 0/undefined = unlimited → not a statement about typical spending
    if (typeof trip.budgetEur === 'number' && trip.budgetEur > 0) budgets.push(trip.budgetEur)
    if (!Array.isArray(trip.pois)) continue
    for (const p of trip.pois) {
      const poi = p as PoiLike
      const cat = typeof poi?.category === 'string' ? poi.category : null
      const weight = typeof poi?.priority === 'string' ? PRIORITY_WEIGHT[poi.priority] : undefined
      if (!cat || !CATEGORIES.has(cat) || weight == null) continue
      weights.set(cat, (weights.get(cat) ?? 0) + weight)
    }
  }
  const total = [...weights.values()].reduce((a, b) => a + b, 0)
  const categories: Record<string, number> = {}
  if (total > 0) {
    for (const [cat, w] of weights) categories[cat] = Math.round((w / total) * 1000) / 1000
  }
  return { categories, typicalBudgetEur: median(budgets) }
}

/** robust "typical": the median ignores one luxury outlier */
function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const raw =
    sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  return Math.round(raw)
}
