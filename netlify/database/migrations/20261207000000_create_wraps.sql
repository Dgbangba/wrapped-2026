-- Wrapped 2026: generated year-in-review stories
CREATE TABLE wraps (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  title TEXT NOT NULL,
  payload JSONB NOT NULL,
  public BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX wraps_created_idx ON wraps (created_at DESC);
CREATE INDEX wraps_public_created_idx ON wraps (public, created_at DESC);
