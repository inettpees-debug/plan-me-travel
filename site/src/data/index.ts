// Typisierte Startwerte – Quelle: voyiant-website/data/*.json (raw-Kopien im
// selben Ordner). Die JSON-Dateien sind die Datenquelle; hier werden sie
// typisiert gebunden. Neue Inhalte = neue Einträge dort, keine Code-Änderung.
import type { DemoData, EventItem, Feature, PixelAsset, Theme } from './types'

import rawAssets from './raw/assets.json'
import rawFeatures from './raw/features.json'
import rawEvents from './raw/events.json'
import rawDemo from './raw/demo.json'
import rawTheme from './raw/theme.json'

export const assets: PixelAsset[] = rawAssets.assets as PixelAsset[]

export const features: Feature[] = rawFeatures.features as Feature[]

export const events: EventItem[] = rawEvents.events as EventItem[]

export const demo: DemoData = rawDemo as unknown as DemoData

export const theme: Theme = rawTheme as unknown as Theme

/** Feature nach ID (Slots benennen Features über 'feature:<id>'). */
export function featureById(id: string): Feature | undefined {
  return features.find((f) => f.id === id)
}

/** Features einer Seite in Datenreihenfolge (layout/pages). */
export function featuresForPage(page: string): Feature[] {
  return features.filter((f) => f.pages.includes(page))
}

/** Asset nach ID (z. B. 'lissabon'); wirft nie, gibt undefined zurück. */
export function assetById(id: string | undefined): PixelAsset | undefined {
  if (!id) return undefined
  return assets.find((a) => a.id === id)
}
