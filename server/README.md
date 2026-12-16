# Backend – Voyiant API (plan-me-travel-server)

B0-Skelett + B1 (Accounts & serverseitige Trips) + Beta-Anmeldungen. Express +
SQLite, Migrationspfad zu Postgres (s. unten). Die offenen B0-Entscheidungen
(Frontend-/Backend-Hosting, Domain/CORS, Deployment-Pipeline) stehen in der
Roadmap; bis dahin läuft CORS permissiv – unkritisch auf localhost.

## Starten

```bash
npm install
npm run dev        # tsx watch → http://localhost:8787
npm run build      # tsc → dist/
npm run start      # gebauten Server starten
npm run typecheck  # tsc --noEmit
```

Env: `PORT` (8787) · `DATA_DIR` (`server/data/`, SQLite-Datei `plan-me-travel.sqlite`)
· `AUTH_SECRET` (**Pflicht in Produktion**; HS256-Signatur der Access-Tokens – ohne
Wert startet der Server mit unsicherem Dev-Default und Warnt im Log) ·
`CORS_ORIGINS` (Komma-Liste; Default: localhost:5173 + localhost:4173 für dev –
Produktion auf der VM: `https://voyiant.com,https://www.voyiant.com,https://app.voyiant.com`,
s. `deploy/SETUP.md`). **Kein `trust proxy`**: api.voyiant.com bleibt bei
Cloudflare DNS-only – `req.ip` ist die echte Client-IP, der Beta-Rate-Limiter
funktioniert ungefiltert. Bewusst NICHT gesetzt; bei einem späteren Wechsel auf
Cloudflare-Proxy (orange) muss `trust proxy` mit dem Proxy-Setup kommen.

## Endpunkte

| Methode | Pfad | Auth | Zweck |
| --- | --- | --- | --- |
| GET | `/health` | – | Status + DB-Check |
| POST | `/auth/register` | – | Account anlegen (E-Mail ≥ Format, Passwort ≥ 8 Zeichen) → Tokens |
| POST | `/auth/login` | – | Login → Tokens |
| POST | `/auth/refresh` | – | Refresh-Token rotieren → neue Tokens (alte Session stirbt) |
| POST | `/auth/logout` | – | Refresh-Token ungültig machen (idempotent) |
| GET | `/auth/me` | Bearer | Aktuelle Session |
| GET | `/auth/me/preferences` | Bearer | B2: Vorlieben-Profil (Kategorie-Scores + typisches Budget), serverseitig berechnet |
| GET | `/trips` | Bearer | Alle Trips des Accounts (neueste zuerst) |
| GET | `/trips/:id` | Bearer | Ein Trip |
| PUT | `/trips/:id` | Bearer | Trip upserten (Body = Trip-JSON, `id` muss passen; ≤ 512 KB) |
| DELETE | `/trips/:id` | Bearer | Trip löschen (idempotent) |
| POST | `/beta/signup` | – | Beta-Anmeldung von der Website (`{name, email, tripFor, whu, updates}`) |

## Beta-Anmeldungen (`/beta/signup`, Migration `004`)

Öffentlicher Endpunkt für das Beta-Formular der Marketing-Website
(`site/`, `VITE_BETA_ENDPOINT`). Daten landen in `beta_signups` – bewusst
minimal: **keine IP, kein Tracking** (DSGVO-Linie des Projekts).

- **Validierung** wie `auth.ts` (`readSignup`, reine Funktion, getestet):
  E-Mail-Regex, Pflicht-Strings mit Längenobergrenzen, boolesche Flags.
- **Stilles Duplikat:** bekannte E-Mail → trotzdem `{ ok: true }` – niemand
  kann herausfinden, welche Adressen bereits auf der Liste stehen.
- **Rate-Limit:** minimal, in-memory, 5 Anfragen pro IP / 15 Min.
  (`makeRateLimiter` in `src/routes/beta.ts`). Zähler stirbt mit dem Prozess;
  produktives Limiting gehört zum Deployment (Proxy/IP s. unten).
- **Anmeldungen ansehen:**
  `sqlite3 data/plan-me-travel.sqlite "SELECT created_at, email, name, trip_for, whu, updates FROM beta_signups ORDER BY created_at;"`
  (Exporte/CSV ggf. später als geschützter Endpunkt – bewusst nicht gebaut.)

## Design-Entscheidungen (B1)

- **Passwörter:** scrypt (node:crypto, N=16384) – kein Extra-Dependency, memory-hard.
- **Access-Token:** HS256-JWT, 15 Min., nur im Client-Speicher.
- **Refresh-Token:** 48 Zufallsbytes, **nur als sha256-Hash** in `sessions` (DB-Leak
  exponiert keine nutzbaren Sessions), 30 Tage, **Rotation bei jeder Erneuerung**.
- **Trips:** serialisiertes Client-Trip-JSON ist das Schema (JSON-Export/Import
  existierte bereits als Format). Composite PK `(user_id, id)` – derselbe importierte
  Trip kann in zwei Accounts unabhängig existieren. `updated_at` pro Zeile für
  Sortierung; der Client vergleicht beim Merge die `updatedAt`-Felder im Payload.
- **Vorlieben (B2):** reine Funktion `computePreferences` in `src/preferences.ts` –
  Kategorien-Histogramm über alle Trips, gewichtet nach Priorität (must 3 / nice 2 /
  optional 1), normalisiert auf 0..1; typisches Budget = Median der gesetzten Budgets
  (0/unbegrenzt zählt nicht). Berechnung läuft serverseitig, der Client bekommt nur
  die Scores (Datensparsamkeit); defekte Zeilen werden übersprungen. Tests: `npm run test`.
- **Bewusst offen (Deployment-TODO):** Rate-Limiting auf `/auth`
  (für `/beta/signup` existiert ein minimales In-Memory-Limit – s. oben, kein
  Ersatz für Proxy-Limiting; hinter einem Proxy zählt zudem `req.ip` falsch,
  bis `app.set('trust proxy')` mit dem Hosting konfiguriert ist), E-Mail-
  Verifizierung (kommt mit B3), TLS/Terminierung (Caddy/Cloudflare beim Hosting).

## Migrationspfad zu Postgres

- Alles DB-seitige läuft durch `src/db.ts` – einzige Datei mit better-sqlite3-Import.
- Migrationen sind nummerierte SQL-Dateien in `migrations/`; der Runner `src/migrate.ts`
  wendet sie einmalig an und dokumentiert den Stand in `_migrations` (idempotent,
  läuft bei jedem Start). SQL bewusst portabel (auch das Upsert via `ON CONFLICT`).
- Wechsel zu Postgres = Treiber in `db.ts` tauschen (z. B. pg), WAL-Pragma entfällt;
  Runner und SQL-Dateien bleiben unverändert.
