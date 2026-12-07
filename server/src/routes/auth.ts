import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { db } from '../db'
import { hashPassword, verifyPassword, newRefreshToken, sha256, signAccess } from '../auth'
import { requireAuth, type AuthedRequest } from '../middleware'
import { computePreferences } from '../preferences'

export const authRouter = Router()

const SESSION_DAYS = 30
const nowIso = () => new Date().toISOString()

/** Fresh access + refresh pair; the refresh token is persisted only as hash. */
function issueSession(userId: string): { accessToken: string; refreshToken: string } {
  const { token, hash } = newRefreshToken()
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    hash,
    userId,
    new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString(),
    nowIso(),
  )
  return { accessToken: signAccess(userId), refreshToken: token }
}

interface Credentials {
  email?: unknown
  password?: unknown
}

const readCredentials = (body: unknown): { email: string; password: string } => {
  const b = (body ?? {}) as Credentials
  return {
    email: typeof b.email === 'string' ? b.email.trim().toLowerCase() : '',
    password: typeof b.password === 'string' ? b.password : '',
  }
}

authRouter.post('/register', (req, res) => {
  const { email, password } = readCredentials(req.body)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'invalid-email' })
    return
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'weak-password' })
    return
  }
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    res.status(409).json({ error: 'email-taken' })
    return
  }
  const id = randomUUID()
  db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
    id,
    email,
    hashPassword(password),
    nowIso(),
  )
  res.status(201).json({ userId: id, email, ...issueSession(id) })
})

authRouter.post('/login', (req, res) => {
  const { email, password } = readCredentials(req.body)
  const user = db
    .prepare('SELECT id, password_hash FROM users WHERE email = ?')
    .get(email) as { id: string; password_hash: string } | undefined
  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'invalid-credentials' })
    return
  }
  res.json({ userId: user.id, email, ...issueSession(user.id) })
})

authRouter.post('/refresh', (req, res) => {
  const token = (req.body as { refreshToken?: unknown } | null)?.refreshToken
  if (typeof token !== 'string' || token.length === 0) {
    res.status(400).json({ error: 'no-token' })
    return
  }
  const hash = sha256(token)
  const row = db
    .prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(hash) as { user_id: string; expires_at: string } | undefined
  if (!row) {
    res.status(401).json({ error: 'invalid-session' })
    return
  }
  if (row.expires_at <= nowIso()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash)
    res.status(401).json({ error: 'session-expired' })
    return
  }
  // rotation: the used token dies with this request
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash)
  res.json(issueSession(row.user_id))
})

authRouter.post('/logout', (req, res) => {
  const token = (req.body as { refreshToken?: unknown } | null)?.refreshToken
  if (typeof token === 'string') {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token))
  }
  res.json({ ok: true }) // idempotent
})

authRouter.get('/me', requireAuth, (req, res) => {
  const userId = (req as AuthedRequest).userId
  const user = db.prepare('SELECT email FROM users WHERE id = ?').get(userId) as
    | { email: string }
    | undefined
  if (!user) {
    res.status(401).json({ error: 'unauthorized' })
    return
  }
  res.json({ userId, email: user.email })
})

/** B2: preference profile computed server-side from the account's trips —
 *  the client receives only the resulting scores, never raw history. */
authRouter.get('/me/preferences', requireAuth, (req, res) => {
  const userId = (req as AuthedRequest).userId
  const rows = db
    .prepare('SELECT data FROM trips WHERE user_id = ?')
    .all(userId) as { data: string }[]
  const trips = rows.flatMap((r) => {
    try {
      return [JSON.parse(r.data)]
    } catch {
      return [] // one broken row must never break the profile
    }
  })
  res.json(computePreferences(trips))
})
