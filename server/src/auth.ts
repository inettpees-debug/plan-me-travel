import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import jwt from 'jsonwebtoken'

/**
 * Password + token primitives for B1 accounts.
 * - scrypt via node:crypto (no extra dependency, memory-hard)
 * - refresh tokens: 48 random bytes, stored only as sha256 hash
 * - access tokens: short-lived HS256 JWTs
 */
const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1
const KEY_LEN = 32

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('base64')}$${hash.toString('base64')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false
  const salt = Buffer.from(parts[4], 'base64')
  const expected = Buffer.from(parts[5], 'base64')
  const actual = scryptSync(password, salt, expected.length, {
    N: Number(parts[1]),
    r: Number(parts[2]),
    p: Number(parts[3]),
  })
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

export const sha256 = (value: string): string =>
  createHash('sha256').update(value).digest('hex')

/** New refresh token pair: the raw token goes to the client, only its hash is stored. */
export function newRefreshToken(): { token: string; hash: string } {
  const token = randomBytes(48).toString('base64url')
  return { token, hash: sha256(token) }
}

const configuredSecret = process.env.AUTH_SECRET
if (!configuredSecret) {
  console.warn('[auth] AUTH_SECRET not set – using insecure dev default. Never deploy like this.')
}
const secret = configuredSecret ?? 'insecure-dev-secret-do-not-deploy'

const ACCESS_TTL = '15m'

export function signAccess(userId: string): string {
  return jwt.sign({ sub: userId }, secret, { expiresIn: ACCESS_TTL })
}

export function verifyAccess(token: string): string | null {
  try {
    const payload = jwt.verify(token, secret)
    return typeof payload === 'string' ? null : (payload.sub ?? null)
  } catch {
    return null
  }
}
