import type { Database } from 'better-sqlite3'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Minimal, dependency-free SQL migration runner.
 * Migrations are numbered .sql files in server/migrations, applied in order
 * once and tracked in the _migrations table. SQL stays portable so the same
 * files run against Postgres after the driver swap in db.ts.
 */
export function runMigrations(db: Database): void {
  db.exec('CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)')
  const applied = new Set(
    (db.prepare('SELECT name FROM _migrations').all() as { name: string }[]).map((r) => r.name),
  )
  const dir = join(__dirname, '..', 'migrations')
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
  const insert = db.prepare('INSERT INTO _migrations (name, applied_at) VALUES (?, ?)')
  for (const file of files) {
    if (applied.has(file)) continue
    const sql = readFileSync(join(dir, file), 'utf8')
    db.transaction(() => {
      db.exec(sql)
      insert.run(file, new Date().toISOString())
    })()
    console.log(`[db] applied migration: ${file}`)
  }
}
