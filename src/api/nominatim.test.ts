import { describe, expect, it } from 'vitest'
import { FAR_RESULT_KM, resultDistanceKm } from './nominatim'

describe('resultDistanceKm — plausibility check for search results', () => {
  const berlin = { lat: 52.52, lng: 13.405 }

  it('measures ~0 km for a result at the destination', () => {
    expect(resultDistanceKm({ lat: 52.521, lng: 13.406 }, berlin)).toBeLessThan(1)
  })

  it('measures a cross-city distance correctly (Berlin → Potsdam ≈ 26 km)', () => {
    expect(resultDistanceKm({ lat: 52.39, lng: 13.06 }, berlin)).toBeGreaterThan(20)
    expect(resultDistanceKm({ lat: 52.39, lng: 13.06 }, berlin)).toBeLessThan(35)
  })

  it('flags a wrong-country fallback hit as far away', () => {
    // "Oper" matching Vienna from a Berlin trip
    const vienna = { lat: 48.2, lng: 16.37 }
    expect(resultDistanceKm(vienna, berlin)).toBeGreaterThan(FAR_RESULT_KM)
  })
})
