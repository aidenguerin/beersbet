-- Single-row table holding the whole bracket state as JSON.
-- `version` is bumped on every write and used for optimistic concurrency.
CREATE TABLE IF NOT EXISTS bracket_state (
  id         TEXT PRIMARY KEY,
  data       TEXT NOT NULL,
  version    INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);
