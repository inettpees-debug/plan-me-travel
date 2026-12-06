import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { fetchPlaceInfo, type PlaceInfo } from '../api/wikipedia'
import MiniMap from './MiniMap'

/**
 * The info view for a place: Wikipedia description, image and a map preview
 * of the point — so the user can verify it is the right place before adding
 * it to the trip (and revisit it afterwards). Loads lazily on first expand.
 */
export default function PlaceInfo({
  name,
  lat,
  lng,
  qid,
}: {
  name: string
  lat: number
  lng: number
  qid?: string
}) {
  const { t, lang } = useT()
  const [info, setInfo] = useState<PlaceInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (loaded) return
    setLoading(true)
    fetchPlaceInfo({ qid, name }, lang)
      .then(setInfo)
      .finally(() => {
        setLoading(false)
        setLoaded(true)
      })
  }, [name, qid, lang, loaded])

  return (
    <div className="place-info">
      {loading && <p className="small muted">{t('infoLoading')}</p>}
      {!loading && info && (
        <>
          <div className="place-info-head">
            {info.image && (
              <img
                src={info.image}
                alt={info.title}
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            )}
            <div>
              <span className="place-info-title">{info.title}</span>
              {info.description && (
                <span className="small muted"> {info.description}</span>
              )}
            </div>
          </div>
          {info.extract && <p className="small place-info-text">{info.extract}</p>}
          <a className="link small" href={info.url} target="_blank" rel="noreferrer">
            {t('wikipediaOpen')} ↗
          </a>
        </>
      )}
      {!loading && !info && <p className="small muted">{t('infoNoText')}</p>}
      <MiniMap lat={lat} lng={lng} label={name} />
      <p className="small muted minimap-credit">{t('osmCredits')}</p>
    </div>
  )
}
