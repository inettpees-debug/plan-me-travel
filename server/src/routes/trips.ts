import { Router } from 'express'
import type { Request } from 'express'
import { db } from '../db'
import { requireAuth, type AuthedRequest } from '../middleware'

/**
 * Trips CRUD. The serialized client Trip JSON is the schema (the JSON
 * export/import format); the server only owns rows, ownership and caps.
 */
export const tripsRouter = Router()
tripsRouter.use(requireAuth)

const MAX_TRIP_BYTES = 512 * 1024
const nowIso = () => new Date().toISOString()
const uid = (req: Request) => (req as AuthedRequest).userId

interface TripRow {
  data: string
}

tripsRouter.get('/', (req, res) => {
  const rows = db
    .prepare('SELECT data FROM trips WHERE user_id = ? ORDER BY updated_at DESC')
    .all(uid(req)) as TripRow[]
  res.json(rows.map((r) => JSON.parse(r.data)))
})

tripsRouter.get('/:id', (req, res) => {
  const row = db
    .prepare('SELECT data FROM trips WHERE user_id = ? AND id = ?')
    .get(uid(req), req.params.id) as TripRow | undefined
  if (!row) {
    res.status(404).json({ error: 'not-found' })
    return
  }
  res.json(JSON.parse(row.data))
})

tripsRouter.put('/:id', (req, res) => {
  const trip = req.body as { id?: unknown; name?: unknown; destination?: unknown }
  if (!trip || typeof trip !== 'object' || trip.id !== req.params.id) {
    res.status(400).json({ error: 'trip-mismatch' })
    return
  }
  const serialized = JSON.stringify(trip)
  if (Buffer.byteLength(serialized, 'utf8') > MAX_TRIP_BYTES) {
    res.status(413).json({ error: 'trip-too-large' })
    return
  }
  const title = String(trip.name ?? trip.destination ?? req.params.id)
  db.prepare(
    `INSERT INTO trips (id, user_id, title, data, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (user_id, id) DO UPDATE
       SET title = excluded.title, data = excluded.data, updated_at = excluded.updated_at`,
  ).run(req.params.id, uid(req), title, serialized, nowIso())
  res.json({ ok: true })
})

tripsRouter.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM trips WHERE user_id = ? AND id = ?').run(uid(req), req.params.id)
  res.json({ ok: true }) // idempotent
})
