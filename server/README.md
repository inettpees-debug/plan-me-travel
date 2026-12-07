# Backend – B0-Skelett (plan-me-travel-server)

Entscheidungsneutrale Grundlagen aus Roadmap-Phase B0: `server/`-Ordner im selben
Repo, lauffähiger Health-Endpunkt, SQLite mit definiertem Migrationspfad zu
Postgres. Die offenen B0-Entscheidungen (Frontend-/Backend-Hosting, Domain/CORS,
Deployment-Pipeline) stehen weiter in der Roadmap; bis dahin läuft CORS
permissiv – unkritisch, solange der Server nur `/health` freigibt.

## Starten

```bash
npm install
npm run dev        # tsx watch → http://localhost:8787/health
npm run build      # tsc → dist/
npm run start      # gebauten Server starten
```

Env: `PORT` (Default 8787) · `DATA_DIR` (Default `server/data/`, SQLite-Datei `plan-me-travel.sqlite`).

## Migrationspfad zu Postgres

- Alles DB-seitige läuft durch `src/db.ts` – einzige Datei mit better-sqlite3-Import.
- Migrationen sind nummerierte SQL-Dateien in `migrations/`; der Runner `src/migrate.ts`
  wendet sie einmalig an und dokumentiert den Stand in `_migrations` (idempotent,
  läuft bei jedem Start).
- SQL in `migrations/` bewusst portabel (keine SQLite-Spezifika).
- Wechsel zu Postgres = Treiber in `db.ts` tauschen (z. B. pg), WAL-Pragma entfällt;
  Runner und SQL-Dateien bleiben unverändert.
