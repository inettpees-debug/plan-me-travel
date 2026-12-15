-- Beta signups from the marketing site (site/src/api/beta.ts -> VITE_BETA_ENDPOINT).
-- Minimal data on purpose – no IP, no tracking: name, email, trip interest and
-- the WHU/updates flags. Duplicate emails are deduped silently by the UNIQUE
-- constraint (the route answers ok either way, see routes/beta.ts).
CREATE TABLE IF NOT EXISTS beta_signups (
  id         TEXT PRIMARY KEY,
  email      TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  trip_for   TEXT NOT NULL,
  whu        INTEGER NOT NULL DEFAULT 0,
  updates    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
