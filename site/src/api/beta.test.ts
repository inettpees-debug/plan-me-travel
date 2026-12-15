import { describe, expect, it, vi } from 'vitest'
import { submitBeta, type BetaSignup } from './beta'

const signup: BetaSignup = {
  name: 'Lena',
  email: 'lena@mail.de',
  tripFor: 'Konzert, Spiel oder Festival',
  whu: false,
  updates: true,
}

describe('submitBeta', () => {
  it('ohne Endpunkt: ehrlicher Abbruch, kein Fake-Erfolg', async () => {
    const result = await submitBeta(signup, undefined, vi.fn())
    expect(result).toEqual({ ok: false, reason: 'no-endpoint' })
  })

  it('mit Endpunkt: POST mit JSON-Body, ok bei 2xx', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }))
    const result = await submitBeta(signup, 'https://api.example/beta', fetchMock as unknown as typeof fetch)
    expect(result).toEqual({ ok: true })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://api.example/beta')
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body))).toEqual(signup)
  })

  it('Serverfehler: ok=false mit Status, keine Erfolgsmeldung', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('nope', { status: 500 }))
    const result = await submitBeta(signup, 'https://api.example/beta', fetchMock as unknown as typeof fetch)
    expect(result).toEqual({ ok: false, reason: 'error', status: 500 })
  })

  it('Netzfehler (offline): ok=false, Grund error', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('fetch failed'))
    const result = await submitBeta(signup, 'https://api.example/beta', fetchMock as unknown as typeof fetch)
    expect(result).toEqual({ ok: false, reason: 'error' })
  })
})
