-- AP Physics Virtual Lab — Neon Postgres Schema
-- Safe to run repeatedly (idempotent).

CREATE TABLE IF NOT EXISTS lab_progress (
  session_id      TEXT NOT NULL,
  lab_id          TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('not_started', 'in_progress', 'completed')),
  prompt_answers  JSONB NOT NULL DEFAULT '{}'::jsonb,
  prompt_checked  JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (session_id, lab_id)
);

CREATE INDEX IF NOT EXISTS idx_lab_progress_session
  ON lab_progress (session_id);

CREATE TABLE IF NOT EXISTS lab_presets (
  id              TEXT PRIMARY KEY,
  session_id      TEXT NOT NULL,
  lab_id          TEXT NOT NULL,
  preset_name     TEXT NOT NULL,
  mode_id         TEXT NOT NULL,
  params          JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lab_presets_session_lab
  ON lab_presets (session_id, lab_id);
