-- Key-value store for server-side facts/settings (feature flags etc. later).
-- Portable SQL on purpose: the same file runs against Postgres after the swap.
CREATE TABLE IF NOT EXISTS app_meta (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
