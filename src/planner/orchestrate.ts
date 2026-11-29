// Planning orchestration: fetch weather + travel matrix, run the pure planner.

import { buildMatrix } from '../api/osrm'
import { fetchForecast } from '../api/openmeteo'
import { buildPlan } from '../planner/plan'
import { classifyAll } from '../planner/weather'
import { dateRange } from '../utils/time'
import type { PlanResult, Trip, WeatherDay } from '../types'
import { useStore } from '../store'

export function tripWeatherKey(trip: Trip): string {
  return `${trip.id}:${trip.lat},${trip.lng}:${trip.startDate}:${trip.endDate}:${trip.pois.length}`
}

export async function loadWeather(trip: Trip): Promise<WeatherDay[]> {
  const { setWeather } = useStore.getState()
  const key = tripWeatherKey(trip)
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
    const days = dateRange(trip.startDate, trip.endDate).map((date) => ({
      date,
      kind: 'unknown' as const,
      precipProb: 0,
      rainMm: 0,
      tempMax: 0,
      tempMin: 0,
      sunset: '',
      code: 0,
    }))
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
