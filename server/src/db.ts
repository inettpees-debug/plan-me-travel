import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { runMigrations } from './migrate'

/**
 * Single data-access module – the only file importing better-sqlite3.
 * This is the swap point to Postgres later (see README): replace the driver
 * here, keep migrations/SQL portable, nothing else changes.
 */
const dataDir = process.env.DATA_DIR ?? join(__dirname, '..', 'data')
mkdirSync(dataDir, { recursive: true })

export const db = new Database(join(dataDir, 'plan-me-travel.sqlite'))
db.pragma('journal_mode = WAL') // SQLite-specific; dropped on the Postgres switch

/** Boot step: apply pending migrations (idempotent, runs on every start). */
export function initDb(): void {
  runMigrations(db)
}
