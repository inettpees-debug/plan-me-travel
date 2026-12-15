import express from 'express'
import cors from 'cors'
import { db, initDb } from './db'
import { authRouter } from './routes/auth'
import { tripsRouter } from './routes/trips'
import { betaRouter } from './routes/beta'

const app = express()

// B0 decision still open (roadmap: domain/CORS) – permissive for now.
// The public beta signup (/beta) relies on it in dev; tighten with the domain.
app.use(cors())
app.use(express.json({ limit: '1mb' }))

app.use('/auth', authRouter)
app.use('/trips', tripsRouter)
app.use('/beta', betaRouter)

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
