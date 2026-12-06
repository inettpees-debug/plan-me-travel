// A realistic demo trip to try the app without searching for places.
// Durations are the app's category defaults; positions are real Berlin spots.

import type { Trip } from './types'
import { DEFAULT_DURATION } from './planner/categories'
import { addDays, toISODate } from './utils/time'

function base(): Trip {
  const today = toISODate(new Date())
  return {
    id: 'demo-berlin',
    name: 'Berlin-Wochenende',
    destination: 'Berlin',
    lat: 52.52,
    lng: 13.405,
    zoom: 12,
    startDate: addDays(today, 10),
    endDate: addDays(today, 12),
    dayStart: '09:00',
    dayEnd: '21:00',
    transport: ['transit'],
    pace: 'normal',
    pois: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

function poi(
  id: string,
  name: string,
  lat: number,
  lng: number,
  category: Trip['pois'][number]['category'],
  priority: Trip['pois'][number]['priority'],
): Trip['pois'][number] {
  return {
    id,
    name,
    lat,
    lng,
    category,
    durationMin: DEFAULT_DURATION[category],
    priority,
  }
}

export function demoTrip(): Trip {
  const trip = base()
  trip.pois = [
    poi('d1', 'Museumsinsel', 52.5201, 13.3972, 'museum', 'must'),
    poi('d2', 'Brandenburger Tor', 52.5163, 13.3777, 'sightseeing', 'must'),
    poi('d3', 'Tiergarten', 52.5145, 13.3501, 'park', 'nice'),
    poi('d4', 'East Side Gallery', 52.5056, 13.4362, 'sightseeing', 'nice'),
    poi('d5', 'Fernsehturm', 52.5208, 13.4094, 'viewpoint', 'nice'),
    poi('d6', 'Deutsches Technikmuseum', 52.4993, 13.383, 'museum', 'optional'),
    poi('d7', 'Mauergedenkstätte Bernauer Straße', 52.5353, 13.3916, 'museum', 'nice'),
    poi('d8', 'Victory Column', 52.5145, 13.3501, 'sightseeing', 'optional'),
    poi('d9', 'Volkspark Friedrichshain', 52.5264, 13.4301, 'park', 'optional'),
    poi('d10', 'Berghain-Panoramabar', 52.5046, 13.4365, 'nightlife', 'optional'),
  ]
  return trip
}
