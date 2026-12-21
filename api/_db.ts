import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let cachedSql: NeonQueryFunction<false, false> | null = null;
let schemaReadyPromise: Promise<void> | null = null;

export function getNeonSql(): NeonQueryFunction<false, false> | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!cachedSql) {
    cachedSql = neon(url);
  }
  return cachedSql;
}

/**
 * Ensures tables exist idempotently on first write so a newly attached
 * Neon Marketplace database works immediately even before `pnpm db:migrate`.
 */
export async function ensureSchema(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS lab_progress (
          session_id      TEXT NOT NULL,
          lab_id          TEXT NOT NULL,
          status          TEXT NOT NULL CHECK (status IN ('not_started', 'in_progress', 'completed')),
          prompt_answers  JSONB NOT NULL DEFAULT '{}'::jsonb,
          prompt_checked  JSONB NOT NULL DEFAULT '{}'::jsonb,
          updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (session_id, lab_id)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS lab_presets (
          id              TEXT PRIMARY KEY,
          session_id      TEXT NOT NULL,
          lab_id          TEXT NOT NULL,
          preset_name     TEXT NOT NULL,
          mode_id         TEXT NOT NULL,
          params          JSONB NOT NULL DEFAULT '{}'::jsonb,
          created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

export function isValidSessionId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(value);
}
