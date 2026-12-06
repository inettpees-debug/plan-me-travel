// Open-Meteo daily forecast: precipitation, temperature, sunset, WMO code.

import type { WeatherDay } from '../types'

export const FORECAST_MAX_DAYS = 16

interface OpenMeteoDaily {
  daily: {
    time: string[]
    precipitation_probability_max: Array<number | null>
    precipitation_sum: Array<number | null>
    temperature_2m_max: Array<number | null>
    temperature_2m_min: Array<number | null>
    sunset: string[]
    weather_code: Array<number | null>
  }
  utc_offset_seconds?: number
}

export interface ForecastResult {
  days: WeatherDay[]
  /** UTC offset in seconds at the location (for transit timetable lookups) */
  utcOffsetSec: number
}

export async function fetchForecast(
  lat: number,
  lng: number,
  startDate: string,
  endDate: string,
): Promise<ForecastResult> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
    `&daily=precipitation_probability_max,precipitation_sum,temperature_2m_max,temperature_2m_min,sunset,weather_code` +
    `&timezone=auto&start_date=${startDate}&end_date=${endDate}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`open-meteo ${res.status}`)
  const json = (await res.json()) as OpenMeteoDaily
  const d = json.daily
  const days: WeatherDay[] = d.time.map((date, i) => {
    // Open-Meteo returns null for dates outside its forecast range — keep
    // them as honest "no forecast" days instead of inventing 0° values
    const noForecast =
      d.temperature_2m_max[i] == null &&
      d.precipitation_probability_max[i] == null &&
      d.weather_code[i] == null
    return {
      date,
      kind: 'unknown' as const,
      precipProb: d.precipitation_probability_max[i] ?? 0,
      rainMm: d.precipitation_sum[i] ?? 0,
      ...(noForecast ? { noForecast: true as const } : {}),
      ...(d.temperature_2m_max[i] != null
        ? { tempMax: Math.round(d.temperature_2m_max[i] as number) }
        : {}),
      ...(d.temperature_2m_min[i] != null
        ? { tempMin: Math.round(d.temperature_2m_min[i] as number) }
        : {}),
      sunset: (d.sunset[i] ?? '').slice(11, 16),
      code: d.weather_code[i] ?? 0,
    }
  })
  return { days, utcOffsetSec: json.utc_offset_seconds ?? 0 }
}
