import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store'
import { useT } from '../i18n'
import {
  exploreArea,
  EXPLORABLE_CATEGORIES,
  type ExplorerPlace,
} from '../api/overpass'
import { fetchFame } from '../api/wikidata'
import { addPoiToTrip } from '../actions'
import { categoryLabelKey, categoryTint } from '../planner/categories'
import PlaceInfo from './PlaceInfo'
import type { Category, Trip } from '../types'
type SortKey = 'distance' | 'fame' | 'foryou'
type FilterKey = 'all' | 'classic' | 'hidden'

const RADII = [1000, 2000, 5000, 10000]
const CLASSIC_FAME = 15
const HIDDEN_FAME = 5

export default function ExplorerView({ trip }: { trip: Trip }) {
  const { t } = useT()
  const setToast = useStore((s) => s.setToast)
  const prefs = useStore((s) => s.prefs)

  const [category, setCategory] = useState<'all' | (typeof EXPLORABLE_CATEGORIES)[number]>('all')
  const [radius, setRadius] = useState(2000)
  const [filter, setFilter] = useState<FilterKey>('all')
  const [sort, setSort] = useState<SortKey>('distance')
  const [places, setPlaces] = useState<ExplorerPlace[] | null>(null)
  const [fame, setFame] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setPlaces(null)
    setFame({})
    const cats = category === 'all' ? [...EXPLORABLE_CATEGORIES] : [category]
    exploreArea({ lat: trip.lat, lng: trip.lng }, radius, cats)
      .then((found) => {
        if (cancelled) return
        setPlaces(found)
        setLoading(false)
        const qids = found.map((p) => p.wikidata).filter((q): q is string => q != null)
        if (qids.length === 0) return
        return fetchFame(qids).then((f) => {
          if (cancelled) return
          setFame(f)
        })
      })
      .catch(() => {
        if (cancelled) return
        setError(t('explorerError'))
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip.lat, trip.lng, category, radius])

  const fameOf = (p: ExplorerPlace): number | null =>
    p.wikidata ? (fame[p.wikidata] ?? null) : null

  const isClassic = (p: ExplorerPlace): boolean =>
    p.classicTag || (fameOf(p) ?? 0) >= CLASSIC_FAME

  const isHidden = (p: ExplorerPlace): boolean =>
    !p.classicTag && (fameOf(p) ?? 0) <= HIDDEN_FAME

  /** B2: the user's top-3 categories earn a "Passt zu dir" pill */
  const topCats = useMemo(() => {
    if (!prefs) return new Set<Category>()
    return new Set(
      Object.entries(prefs.categories)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([c]) => c as Category),
    )
  }, [prefs])

  const shown = useMemo(() => {
    if (!places) return []
    let list = [...places]
    if (filter === 'classic') list = list.filter(isClassic)
    if (filter === 'hidden') list = list.filter(isHidden)
    if (sort === 'fame') {
      list.sort((a, b) => (fameOf(b) ?? 0) - (fameOf(a) ?? 0) || a.distanceM - b.distanceM)
    } else if (sort === 'foryou' && prefs) {
      const score = (p: ExplorerPlace) => prefs.categories[p.category] ?? 0
      list.sort(
        (a, b) =>
          score(b) - score(a) ||
          (fameOf(b) ?? 0) - (fameOf(a) ?? 0) ||
          a.distanceM - b.distanceM,
      )
    } else {
      list.sort((a, b) => a.distanceM - b.distanceM)
    }
    return list.slice(0, 60)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, fame, filter, sort, prefs])

  // memoized Set of already-added coordinates: selectors must return stable
  // references or useSyncExternalStore loops — build it with useMemo instead
  const trips = useStore((s) => s.trips)
  const activeTripId = useStore((s) => s.activeTripId)
  const inTrip = useMemo(() => {
    const tr = trips.find((x) => x.id === activeTripId)
    return new Set(
      (tr?.pois ?? []).map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`),
    )
  }, [trips, activeTripId])

  function addPlace(p: ExplorerPlace) {
    addPoiToTrip(
      trip.id,
      {
        name: p.name,
        lat: p.lat,
        lng: p.lng,
        category: p.category,
        ...(p.costEur != null ? { costEur: p.costEur } : {}),
        ...(p.wheelchair != null ? { wheelchair: p.wheelchair } : {}),
      },
      'nice',
    )
    setToast(t('tripSaved'))
  }

  // which place's info view is expanded (only one at a time — keeps the
  // list scannable and avoids many lazy loads at once)
  const [openInfo, setOpenInfo] = useState<string | null>(null)
  return (
    <div className="explorer">
      <section className="card explorer-card">
        <header className="explorer-head">
          <div>
            <h2>{t('explorerTitle')}</h2>
            <p className="small muted">{t('explorerHint')}</p>
          </div>
        </header>

        <div className="explorer-controls">
          <div className="segmented" role="radiogroup" aria-label={t('category')}>
            <button
              role="radio"
              aria-checked={category === 'all'}
              className={category === 'all' ? 'active' : ''}
              onClick={() => setCategory('all')}
            >
              {t('filterAll')}
            </button>
            {EXPLORABLE_CATEGORIES.map((c) => (
              <button
                key={c}
                role="radio"
                aria-checked={category === c}
                className={category === c ? 'active' : ''}
                onClick={() => setCategory(c)}
              >
                {t(categoryLabelKey(c as Category))}
              </button>
            ))}
          </div>

          <div className="segmented" role="radiogroup" aria-label={t('radius')}>
            {RADII.map((r) => (
              <button
                key={r}
                role="radio"
                aria-checked={radius === r}
                className={radius === r ? 'active' : ''}
                onClick={() => setRadius(r)}
              >
                {r / 1000} km
              </button>
            ))}
          </div>

          <div className="segmented" role="radiogroup" aria-label={t('filterAll')}>
            {(['all', 'classic', 'hidden'] as FilterKey[]).map((f) => (
              <button
                key={f}
                role="radio"
                aria-checked={filter === f}
                className={filter === f ? 'active' : ''}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? t('filterAll') : f === 'classic' ? t('filterClassic') : t('filterHidden')}
              </button>
            ))}
          </div>

          <div className="segmented" role="radiogroup" aria-label={t('sortFame')}>
            {(prefs ? (['distance', 'fame', 'foryou'] as SortKey[]) : (['distance', 'fame'] as SortKey[])).map((s) => (
              <button
                key={s}
                role="radio"
                aria-checked={sort === s}
                className={sort === s ? 'active' : ''}
                onClick={() => setSort(s)}
              >
                {s === 'distance' ? t('sortDistance') : s === 'fame' ? t('sortFame') : t('sortForYou')}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <p className="small muted explorer-state">{t('explorerLoading')}</p>
        )}
        {error && <p className="small warning explorer-state">{error}</p>}
        {!loading && !error && places != null && shown.length === 0 && (
          <p className="small muted explorer-state">{t('explorerEmpty')}</p>
        )}

        {!loading && !error && shown.length > 0 && (
          <ul className="explorer-list">
            {shown.map((p) => {
              const f = fameOf(p)
              const added = inTrip.has(`${p.lat.toFixed(4)},${p.lng.toFixed(4)}`)
              return (
                <li key={p.key} className="explorer-item">
                  <div className="explorer-item-main">
                    <span className="explorer-name">
                      {p.name}
                      {topCats.has(p.category) && (
                        <span className="prefs-pill">{t('prefsBadge')}</span>
                      )}
                    </span>
                    <span className="small muted">
                      <span className={`cat-chip ${categoryTint(p.category)}`}>
                        {t(categoryLabelKey(p.category))}
                      </span>{' '}
                      {(p.distanceM / 1000).toFixed(1)} km
                    </span>
                    <span className="small muted">
                      {f != null && f > 0
                        ? t('fameLangs', { n: f })
                        : !p.classicTag
                          ? t('littleKnown')
                          : ''}
                    </span>
                    <button
                      className={`link small info-toggle${openInfo === p.key ? ' active' : ''}`}
                      aria-expanded={openInfo === p.key}
                      onClick={() => setOpenInfo(openInfo === p.key ? null : p.key)}
                    >
                      {t('infoToggle')}
                    </button>
                    {openInfo === p.key && (
                      <PlaceInfo name={p.name} lat={p.lat} lng={p.lng} qid={p.wikidata} />
                    )}
                  </div>
                  <button
                    className="btn btn-small"
                    disabled={added}
                    onClick={() => addPlace(p)}
                  >
                    {added ? (
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M4 12.5l5 5L20 7" />
                      </svg>
                    ) : (
                      t('addToTrip')
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
