import express from 'express'
import cors from 'cors'
import { db, initDb } from './db'
import { authRouter } from './routes/auth'
import { tripsRouter } from './routes/trips'
import { betaRouter } from './routes/beta'

const app = express()

// CORS allowlist from CORS_ORIGINS (comma-separated). Defaults cover local
// dev (vite 5173 + preview 4173); production sets the voyiant.com origins on
// the VM (deploy/SETUP.md). No `trust proxy`: api.voyiant.com stays DNS-only
// at Cloudflare, so req.ip is the real client IP and the beta rate limiter
// works as-is. If the domain ever goes orange-cloud, enable trust proxy
// THEN (otherwise the limiter would count the proxy, not the client).
const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://localhost:4173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
app.use(cors({ origin: corsOrigins }))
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
