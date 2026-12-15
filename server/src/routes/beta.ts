import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { db } from '../db'

export const betaRouter = Router()

const nowIso = () => new Date().toISOString()

/** Beta signup payload – mirrors the site contract (site/src/api/beta.ts). */
export interface BetaSignup {
  name: string
  email: string
  tripFor: string
  whu: boolean
  updates: boolean
}

interface RawBody {
  name?: unknown
  email?: unknown
  tripFor?: unknown
  whu?: unknown
  updates?: unknown
}

export type SignupRead =
  | { ok: true; signup: BetaSignup }
  | { ok: false; reason: 'invalid-email' | 'invalid-payload' }

/** Pure reader/validator in the readCredentials pattern (auth.ts): unknown
 *  body in, normalized fields out. Name/tripFor get sane length bounds. */
export const readSignup = (body: unknown): SignupRead => {
  const b = (body ?? {}) as RawBody
  if (typeof b.name !== 'string' || typeof b.tripFor !== 'string') return { ok: false, reason: 'invalid-payload' }
  if (typeof b.whu !== 'boolean' || typeof b.updates !== 'boolean') return { ok: false, reason: 'invalid-payload' }
  const name = b.name.trim()
  const tripFor = b.tripFor.trim()
  if (name.length === 0 || name.length > 100) return { ok: false, reason: 'invalid-payload' }
  if (tripFor.length === 0 || tripFor.length > 200) return { ok: false, reason: 'invalid-payload' }
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, reason: 'invalid-email' }
  return { ok: true, signup: { name, email, tripFor, whu: b.whu, updates: b.updates } }
}

/**
 * Minimal in-memory per-IP limiter for the public form: `max` requests per
 * `windowMs`, clock injectable for tests. Blocked attempts do not extend the
 * window. State dies with the process – fine at beta scale; real rate
 * limiting belongs to the deployment (B0, see README open points).
 */
export function makeRateLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>()
  return {
    allow(key: string): boolean {
      const t = now()
      const recent = (hits.get(key) ?? []).filter((ts) => t - ts < windowMs)
      if (recent.length >= max) {
        hits.set(key, recent)
        return false
      }
      recent.push(t)
      hits.set(key, recent)
      return true
    },
  }
}

const limiter = makeRateLimiter(5, 15 * 60_000)

betaRouter.post('/signup', (req, res) => {
  if (!limiter.allow(req.ip ?? 'unknown')) {
    res.status(429).json({ error: 'rate-limited' })
    return
  }
  const read = readSignup(req.body)
  if (!read.ok) {
    res.status(400).json({ error: read.reason })
    return
  }
  const { signup } = read
  // Silent dedupe: a second signup with a known email also gets { ok: true }
  // so nobody can probe which addresses are on the list.
  const known = db.prepare('SELECT 1 FROM beta_signups WHERE email = ?').get(signup.email)
  if (!known) {
    db.prepare(
      'INSERT INTO beta_signups (id, email, name, trip_for, whu, updates, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(
      randomUUID(),
      signup.email,
      signup.name,
      signup.tripFor,
      signup.whu ? 1 : 0,
      signup.updates ? 1 : 0,
      nowIso(),
    )
  }
  res.json({ ok: true })
})
