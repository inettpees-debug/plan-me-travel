import { describe, expect, it, beforeEach } from 'vitest'
import { useStore, emptyTrip, migratePersisted } from './store'
describe('store updateTrip', () => {
  beforeEach(() => {
    useStore.setState({ trips: [], activeTripId: null, plan: null })
  })

  it('persists an endDate patch on the active trip', () => {
    const trip = emptyTrip()
    useStore.setState({ trips: [trip], activeTripId: trip.id })
    useStore.getState().updateTrip(trip.id, { endDate: '2026-12-09' })
    const updated = useStore.getState().trips.find((t) => t.id === trip.id)
    expect(updated?.endDate).toBe('2026-12-09')
  })

  it('keeps other trips untouched', () => {
    const a = emptyTrip()
    const b = emptyTrip()
    useStore.setState({ trips: [a, b], activeTripId: a.id })
    useStore.getState().updateTrip(b.id, { endDate: '2026-12-09' })
    const untouched = useStore.getState().trips.find((t) => t.id === a.id)
    expect(untouched?.endDate).not.toBe('2026-12-09')
  })
})

describe('migratePersisted — pre-multi-select trips keep their mode', () => {
  it('wraps a legacy single transport value into an array', () => {
    const out = migratePersisted(
      { trips: [{ id: 'a', transport: 'foot' }] },
      0,
    ) as { trips: Array<{ transport: string[] }> }
    expect(out.trips[0].transport).toEqual(['foot'])
  })

  it('keeps existing arrays as they are', () => {
    const out = migratePersisted(
      { trips: [{ id: 'a', transport: ['foot', 'transit'] }] },
      0,
    ) as { trips: Array<{ transport: string[] }> }
    expect(out.trips[0].transport).toEqual(['foot', 'transit'])
  })

  it('falls back to transit when the value is missing entirely', () => {
    const out = migratePersisted({ trips: [{ id: 'a' }] }, 0) as {
      trips: Array<{ transport: string[] }>
    }
    expect(out.trips[0].transport).toEqual(['transit'])
  })

  it('leaves state untouched for already-migrated versions', () => {
    const state = { trips: [{ id: 'a', transport: ['bike'] }] }
    expect(migratePersisted(state, 1)).toBe(state)
  })

  it('handles a persisted state without trips', () => {
    expect(migratePersisted({ lang: 'de' }, 0)).toEqual({ lang: 'de' })
  })
})

describe('store ideas — the inspiration board', () => {
  beforeEach(() => {
    useStore.setState({ ideas: [] })
  })

  it('adds an idea and returns its id', () => {
    const id = useStore.getState().addIdea({
      name: 'Kyoto',
      lat: 35.01,
      lng: 135.77,
      category: 'sightseeing',
    })
    const ideas = useStore.getState().ideas
    expect(ideas).toHaveLength(1)
    expect(ideas[0].id).toBe(id)
    expect(ideas[0].name).toBe('Kyoto')
    expect(ideas[0].addedAt).toBeGreaterThan(0)
  })

  it('updates a note without touching other ideas', () => {
    const a = useStore.getState().addIdea({ name: 'A', lat: 1, lng: 1, category: 'other' })
    const b = useStore.getState().addIdea({ name: 'B', lat: 2, lng: 2, category: 'other' })
    useStore.getState().updateIdea(a, { note: 'Kirschblüte!' })
    const ideas = useStore.getState().ideas
    expect(ideas.find((i) => i.id === a)?.note).toBe('Kirschblüte!')
    expect(ideas.find((i) => i.id === b)?.note).toBeUndefined()
  })

  it('removes an idea by id', () => {
    const id = useStore.getState().addIdea({ name: 'A', lat: 1, lng: 1, category: 'other' })
    useStore.getState().removeIdea(id)
    expect(useStore.getState().ideas).toHaveLength(0)
  })
})
