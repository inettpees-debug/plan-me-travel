// Planning orchestration: fetch weather + travel matrix, run the pure planner.

import { buildMatrix } from '../api/osrm'
import { fetchForecast, FORECAST_MAX_DAYS } from '../api/openmeteo'
import { buildPlan } from '../planner/plan'
import { classifyAll } from '../planner/weather'
import { dateRange, daysBetween, toISODate } from '../utils/time'
import type { PlanResult, Trip, WeatherDay } from '../types'
import { useStore } from '../store'

export function tripWeatherKey(trip: Trip): string {
  return `${trip.id}:${trip.lat},${trip.lng}:${trip.startDate}:${trip.endDate}:${trip.pois.length}`
}

/** Pure: is the whole trip outside Open-Meteo's forecast range? */
export function tripBeyondForecast(trip: Trip, today = toISODate(new Date())): boolean {
  return daysBetween(today, trip.startDate) > FORECAST_MAX_DAYS
}

/** Pure: an honest "no data" day — no invented temperatures. */
export function noForecastDay(date: string): WeatherDay {
  return {
    date,
    kind: 'unknown',
    precipProb: 0,
    rainMm: 0,
    noForecast: true,
    sunset: '',
    code: 0,
  }
}

export async function loadWeather(trip: Trip): Promise<WeatherDay[]> {
  const { setWeather } = useStore.getState()
  const key = tripWeatherKey(trip)
  // trips far in the future: Open-Meteo has nothing yet — skip the request
  // and plan without weather, with the hint shown in the plan view
  if (tripBeyondForecast(trip)) {
    const days = dateRange(trip.startDate, trip.endDate).map(noForecastDay)
    setWeather(days, key, 'unavailable')
    return days
  }
  try {
    const { days, utcOffsetSec } = await fetchForecast(
      trip.lat,
      trip.lng,
      trip.startDate,
      trip.endDate,
    )
    const classified = classifyAll(days)
    setWeather(classified, key, null)
    // remember the destination's UTC offset for transit timetable lookups
    if (trip.tzOffsetSec !== utcOffsetSec) {
      useStore.getState().updateTrip(trip.id, { tzOffsetSec: utcOffsetSec })
    }
    return classified
  } catch {
    // dates out of forecast range, or network down: plan without weather
    const days = dateRange(trip.startDate, trip.endDate).map(noForecastDay)
    setWeather(days, key, 'unavailable')
    return days
  }
}

export async function generatePlan(): Promise<PlanResult> {
  const state = useStore.getState()
  const trip = state.trips.find((t) => t.id === state.activeTripId)
  if (!trip || trip.pois.length === 0) throw new Error('no trip')

  state.setPlanning(true)
  try {
    const key = tripWeatherKey(trip)
    let weather = useStore.getState().weather
    if (useStore.getState().weatherTripKey !== key || weather.length === 0) {
      weather = await loadWeather(trip)
    }
    const matrix = await buildMatrix(trip.pois, trip.transport)
    const plan = buildPlan(trip, weather, matrix)
    useStore.getState().setPlan(plan)
    return plan
  } finally {
    state.setPlanning(false)
  }
}
