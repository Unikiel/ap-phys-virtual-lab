import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { neon } from '@neondatabase/serverless';

async function loadEnvFile(filename) {
  try {
    const raw = await readFile(resolve(process.cwd(), filename), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // Optional env file not present
  }
}

async function main() {
  await loadEnvFile('.env.local');
  await loadEnvFile('.env');

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('DATABASE_URL is not set. Copy .env.example to .env.local and provide your Neon connection string.');
    process.exit(1);
  }

  const sql = neon(databaseUrl);
  const schemaPath = resolve(process.cwd(), 'db/schema.sql');
  const schemaSql = await readFile(schemaPath, 'utf8');

  const cleanedSql = schemaSql
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');

  const statements = cleanedSql
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const statement of statements) {
    await sql.query(statement);
  }

  console.log(`Migration complete (${statements.length} statements applied to Neon Postgres).`);
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
