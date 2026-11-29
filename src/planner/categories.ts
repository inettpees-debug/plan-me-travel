// Category defaults shared by UI and planner.

import type { Category } from '../types'
import type { TKey } from '../i18n'

export const CATEGORIES: Category[] = [
  'museum',
  'sightseeing',
  'park',
  'viewpoint',
  'food',
  'shopping',
  'nightlife',
  'event',
  'other',
]

/** Typical visit durations in minutes (user-editable per POI). */
export const DEFAULT_DURATION: Record<Category, number> = {
  museum: 120,
  sightseeing: 60,
  park: 90,
  viewpoint: 45,
  food: 90,
  shopping: 75,
  nightlife: 120,
  event: 120,
  other: 75,
}

export function categoryLabelKey(category: Category): TKey {
  const map: Record<Category, TKey> = {
    museum: 'catMuseum',
    sightseeing: 'catSightseeing',
    park: 'catPark',
    viewpoint: 'catViewpoint',
    food: 'catFood',
    shopping: 'catShopping',
    nightlife: 'catNightlife',
    event: 'catEvent',
    other: 'catOther',
  }
  return map[category]
}
