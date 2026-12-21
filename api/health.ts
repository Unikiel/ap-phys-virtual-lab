import { getNeonSql } from './_db.js';

export async function GET() {
  const sql = getNeonSql();
  if (!sql) {
    return Response.json({
      ok: true,
      storage: 'local-only',
      databaseConnected: false,
      message: 'DATABASE_URL not configured; app operates in local-first offline mode.',
    });
  }

  try {
    const rows = await sql`SELECT 1 AS alive, NOW() AS server_time`;
    return Response.json({
      ok: true,
      storage: 'neon-postgres',
      databaseConnected: true,
      serverTime: rows[0]?.server_time ?? null,
    });
  } catch (error) {
    console.error('[api/health] Neon connectivity check failed:', error);
    return Response.json(
      {
        ok: false,
        storage: 'neon-postgres',
        databaseConnected: false,
        error: 'Database connection check failed',
      },
      { status: 503 },
    );
  }
}
