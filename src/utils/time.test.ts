import { describe, expect, it } from 'vitest'
import { localISOWithOffset, offsetString } from './time'

describe('offsetString', () => {
  it('formats Central Europe winter time', () => {
    expect(offsetString(3600)).toBe('+01:00')
  })
  it('formats Central Europe summer time', () => {
    expect(offsetString(7200)).toBe('+02:00')
  })
  it('formats India half-hour offsets', () => {
    expect(offsetString(19800)).toBe('+05:30')
  })
  it('formats negative offsets', () => {
    expect(offsetString(-18000)).toBe('-05:00')
  })
  it('uses Z for UTC', () => {
    expect(offsetString(0)).toBe('Z')
  })
})

describe('localISOWithOffset', () => {
  it('builds a HAFAS-compatible datetime', () => {
    expect(localISOWithOffset('2026-12-08', '11:15', 3600)).toBe('2026-12-08T11:15:00+01:00')
  })
  it('handles UTC destinations', () => {
    expect(localISOWithOffset('2026-12-08', '09:00', 0)).toBe('2026-12-08T09:00:00Z')
  })
})
