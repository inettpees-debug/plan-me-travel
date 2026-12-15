import { describe, expect, it } from 'vitest'
import { makeRateLimiter, readSignup } from './beta'

describe('readSignup', () => {
  it('accepts a well-formed signup and normalizes name/email', () => {
    expect(
      readSignup({ name: '  Lena ', email: ' LENA@Mail.DE ', tripFor: ' Konzert ', whu: false, updates: true }),
    ).toEqual({
      ok: true,
      signup: { name: 'Lena', email: 'lena@mail.de', tripFor: 'Konzert', whu: false, updates: true },
    })
  })

  it('rejects a malformed email with invalid-email', () => {
    expect(readSignup({ name: 'Lena', email: 'lena@mail', tripFor: 'x', whu: false, updates: false })).toEqual({
      ok: false,
      reason: 'invalid-email',
    })
    expect(readSignup({ name: 'Lena', email: 42, tripFor: 'x', whu: false, updates: false })).toEqual({
      ok: false,
      reason: 'invalid-email',
    })
  })

  it('rejects wrong types, empty strings and missing bodies with invalid-payload', () => {
    expect(readSignup(null)).toEqual({ ok: false, reason: 'invalid-payload' })
    expect(readSignup({ email: 'a@b.de', tripFor: 'x', whu: false, updates: false })).toEqual({
      ok: false,
      reason: 'invalid-payload',
    })
    expect(readSignup({ name: '', email: 'a@b.de', tripFor: 'x', whu: false, updates: false })).toEqual({
      ok: false,
      reason: 'invalid-payload',
    })
    expect(readSignup({ name: 'L', email: 'a@b.de', tripFor: 'x', whu: 'ja', updates: false })).toEqual({
      ok: false,
      reason: 'invalid-payload',
    })
  })

  it('enforces sane length bounds', () => {
    const long = 'a'.repeat(101)
    expect(readSignup({ name: long, email: 'a@b.de', tripFor: 'x', whu: false, updates: false }).ok).toBe(false)
    const longTrip = 't'.repeat(201)
    expect(readSignup({ name: 'L', email: 'a@b.de', tripFor: longTrip, whu: false, updates: false }).ok).toBe(false)
  })
})

describe('makeRateLimiter', () => {
  it('allows max requests per window, then blocks; window resets', () => {
    let t = 0
    const rl = makeRateLimiter(3, 1000, () => t)
    expect(rl.allow('ip1')).toBe(true) // t=0
    t = 100
    expect(rl.allow('ip1')).toBe(true)
    t = 200
    expect(rl.allow('ip1')).toBe(true)
    t = 300
    expect(rl.allow('ip1')).toBe(false) // 4th inside the window
    expect(rl.allow('ip2')).toBe(true) // other key unaffected
    t = 1200
    expect(rl.allow('ip1')).toBe(true) // window expired
  })

  it('blocked attempts do not extend the window', () => {
    let t = 0
    const rl = makeRateLimiter(1, 100, () => t)
    expect(rl.allow('ip')).toBe(true)
    t = 50
    expect(rl.allow('ip')).toBe(false)
    t = 99
    expect(rl.allow('ip')).toBe(false) // still blocked (99 - 0 < 100)
    t = 100
    expect(rl.allow('ip')).toBe(true) // first hit expired
  })
})
