-- B1: server-side trips. data holds the serialized client Trip (the JSON
-- export format is the schema). Composite PK: two accounts may hold the
-- same imported trip id independently.
CREATE TABLE IF NOT EXISTS trips (
  id         TEXT NOT NULL,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  data       TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX IF NOT EXISTS idx_trips_user_id ON trips (user_id);
