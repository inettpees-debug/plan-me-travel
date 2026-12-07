import express from 'express'
import cors from 'cors'
import { db, initDb } from './db'

const app = express()

// B0 decision still open (roadmap: domain/CORS) – permissive for now.
// Harmless while the server only exposes /health; tighten with the domain.
app.use(cors())

app.get('/health', (_req, res) => {
  db.prepare('SELECT 1').get() // throws → request fails if the DB is broken
  res.json({
    status: 'ok',
    service: 'plan-me-travel-server',
    version: process.env.npm_package_version ?? null,
    db: 'ok',
    uptimeSec: Math.round(process.uptime()),
  })
})

const port = Number(process.env.PORT ?? 8787)
initDb()
app.listen(port, () => {
  console.log(`[server] plan-me-travel-server listening on :${port}`)
})
