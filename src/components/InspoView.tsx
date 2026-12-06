import { useState } from 'react'
import { useStore } from '../store'
import { useT } from '../i18n'
import { searchPlaces, type NominatimResult } from '../api/nominatim'
import { fetchPlaceInfo } from '../api/wikipedia'
import { addPoiToTrip } from '../actions'
import { categoryLabelKey } from '../planner/categories'
import type { Trip } from '../types'

/**
 * The inspiration board: save places you want to see someday — anywhere in
 * the world, with pictures when Wikipedia has one. Ideas are global, not tied
 * to a trip; the places view suggests the ones near the current destination.
 */
export default function InspoView({ trip }: { trip: Trip }) {
  const { t, lang } = useT()
  const ideas = useStore((s) => s.ideas)
  const addIdea = useStore((s) => s.addIdea)
  const removeIdea = useStore((s) => s.removeIdea)
  const updateIdea = useStore((s) => s.updateIdea)
  const setToast = useStore((s) => s.setToast)

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<NominatimResult[]>([])
  const [searching, setSearching] = useState(false)

  async function doSearch() {
    const q = query.trim()
    if (q.length < 3) return
    setSearching(true)
    try {
      // deliberately worldwide: the board collects far-away dreams too
      setResults(await searchPlaces(q, lang))
    } catch {
      setResults([])
      setToast(t('searchFailed'))
    } finally {
      setSearching(false)
    }
  }

  async function saveIdea(r: NominatimResult) {
    const id = addIdea({
      name: r.name,
      lat: r.lat,
      lng: r.lng,
      category: r.category,
    })
    setResults([])
    setQuery('')
    setToast(t('inspoSaved'))
    // picture arrives in the background — the card works without one
    try {
      const info = await fetchPlaceInfo({ name: r.name }, lang)
      if (info?.image) updateIdea(id, { imageUrl: info.image })
    } catch {
      // no image is fine — text card stays
    }
  }

  function addToTrip(ideaId: string) {
    const idea = ideas.find((i) => i.id === ideaId)
    if (!idea) return
    addPoiToTrip(trip.id, {
      name: idea.name,
      lat: idea.lat,
      lng: idea.lng,
      category: idea.category,
    })
    setToast(t('tripSaved'))
  }

  return (
    <div className="inspo">
      <section className="card inspo-card">
        <header className="inspo-head">
          <div>
            <h2>{t('inspoTitle')}</h2>
            <p className="small muted">{t('inspoHint')}</p>
          </div>
        </header>
        <div className="inspo-search">
          <input
            value={query}
            placeholder={t('inspoSearchPlaceholder')}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void doSearch()
            }}
            aria-label={t('inspoSearchPlaceholder')}
          />
          <button className="btn btn-small" onClick={() => void doSearch()}>
            {t('searchBtn')}
          </button>
          {searching && <span className="small muted">…</span>}
          {results.length > 0 && (
            <ul className="result-list inspo-results">
              {results.map((r) => (
                <li key={`${r.lat},${r.lng},${r.name}`}>
                  <button onClick={() => void saveIdea(r)}>
                    <span>{r.name}</span>
                    <span className="small muted">{t(categoryLabelKey(r.category))}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {ideas.length === 0 ? (
          <p className="muted small inspo-empty">{t('inspoEmpty')}</p>
        ) : (
          <div className="inspo-grid">
            {ideas.map((idea) => (
              <div key={idea.id} className="inspo-item card">
                {idea.imageUrl ? (
                  <img src={idea.imageUrl} alt={idea.name} loading="lazy" referrerPolicy="no-referrer" />
                ) : (
                  <div className="inspo-item-nopic" aria-hidden="true" />
                )}
                <div className="inspo-item-body">
                  <span className="inspo-item-name">{idea.name}</span>
                  <span className="small muted">{t(categoryLabelKey(idea.category))}</span>
                  <textarea
                    className="inspo-note"
                    placeholder={t('inspoNotePlaceholder')}
                    value={idea.note ?? ''}
                    onChange={(e) => updateIdea(idea.id, { note: e.target.value })}
                    rows={2}
                  />
                  <div className="inspo-item-actions">
                    <button className="btn btn-small" onClick={() => addToTrip(idea.id)}>
                      {t('inspoAddToTrip')}
                    </button>
                    <button
                      className="link danger small"
                      onClick={() => removeIdea(idea.id)}
                      aria-label={t('remove')}
                    >
                      {t('remove')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="small muted">{t('needsInternet')}</p>
      </section>
    </div>
  )
}