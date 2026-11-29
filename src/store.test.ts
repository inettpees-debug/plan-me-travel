import { describe, expect, it, beforeEach } from 'vitest'
import { useStore, emptyTrip } from './store'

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
