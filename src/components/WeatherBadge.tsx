import { useT } from '../i18n'
import { wmoText } from '../planner/weather'
import type { WeatherDay } from '../types'

function Glyph({ kind }: { kind: WeatherDay['kind'] }) {
  const stroke = 'currentColor'
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {kind === 'nice' && (
        <>
          <circle cx="12" cy="12" r="4.5" stroke={stroke} strokeWidth="2" />
          <path
            d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2.1 2.1M16.9 16.9L19 19M19 5l-2.1 2.1M7.1 16.9L5 19"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 'cloudy' && (
        <path
          d="M7 18h9a4 4 0 0 0 0-8 6 6 0 0 0-11.3 1.5A3.5 3.5 0 0 0 7 18z"
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {kind === 'rainy' && (
        <>
          <path
            d="M7 14h9a4 4 0 0 0 0-8 6 6 0 0 0-11.3 1.5A3.5 3.5 0 0 0 7 14z"
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M8 17.5l-1 3M12 17.5l-1 3M16 17.5l-1 3" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {kind === 'unknown' && <circle cx="12" cy="12" r="4" stroke={stroke} strokeWidth="2" />}
    </svg>
  )
}

export default function WeatherBadge({ w }: { w: WeatherDay }) {
  const { t, lang } = useT()
  const label =
    w.kind === 'nice'
      ? t('weatherNice')
      : w.kind === 'rainy'
        ? t('weatherRainy')
        : w.kind === 'cloudy'
          ? t('weatherCloudy')
          : t('weatherUnknown')
  const title = [
    wmoText(w.code, lang),
    w.tempMax != null && w.tempMin != null ? `${w.tempMax}° / ${w.tempMin}°` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <span className={`weather-badge kind-${w.kind}`} title={title}>
      <Glyph kind={w.kind} />
      <span>{label}</span>
      {w.kind !== 'unknown' && <span className="weather-temp">{w.tempMax}°</span>}
    </span>
  )
}
