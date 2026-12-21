import { ensureSchema, getNeonSql, isValidSessionId } from './_db.js';

interface ProgressPayload {
  sessionId: string;
  labId: string;
  status: 'not_started' | 'in_progress' | 'completed';
  promptAnswers?: Record<string, string>;
  promptChecked?: Record<string, boolean>;
}

const VALID_STATUSES = new Set(['not_started', 'in_progress', 'completed']);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('sessionId');

  if (!isValidSessionId(sessionId)) {
    return Response.json({ error: 'Invalid or missing sessionId query parameter' }, { status: 400 });
  }

  const sql = getNeonSql();
  if (!sql) {
    return Response.json({ mode: 'local-only', synced: false, records: {} });
  }

  try {
    await ensureSchema(sql);
    const rows = await sql`
      SELECT lab_id, status, prompt_answers, prompt_checked, updated_at
      FROM lab_progress
      WHERE session_id = ${sessionId}
    `;

    const records: Record<
      string,
      {
        status: string;
        promptAnswers: Record<string, string>;
        promptChecked: Record<string, boolean>;
        updatedAt: string;
      }
    > = {};

    for (const row of rows) {
      records[String(row.lab_id)] = {
        status: String(row.status),
        promptAnswers: (row.prompt_answers as Record<string, string>) ?? {},
        promptChecked: (row.prompt_checked as Record<string, boolean>) ?? {},
        updatedAt: String(row.updated_at),
      };
    }

    return Response.json({ mode: 'neon-postgres', synced: true, records });
  } catch (error) {
    console.error('[api/progress] GET failed:', error);
    return Response.json({ error: 'Failed to load progress from Neon Postgres' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: ProgressPayload;
  try {
    body = (await request.json()) as ProgressPayload;
  } catch {
    return Response.json({ error: 'Malformed JSON body' }, { status: 400 });
  }

  if (!isValidSessionId(body.sessionId) || typeof body.labId !== 'string' || !body.labId || !VALID_STATUSES.has(body.status)) {
    return Response.json({ error: 'Invalid sessionId, labId, or status' }, { status: 400 });
  }

  const sql = getNeonSql();
  if (!sql) {
    return Response.json({ mode: 'local-only', synced: false });
  }

  try {
    await ensureSchema(sql);
    const promptAnswersJson = JSON.stringify(body.promptAnswers ?? {});
    const promptCheckedJson = JSON.stringify(body.promptChecked ?? {});

    await sql`
      INSERT INTO lab_progress (session_id, lab_id, status, prompt_answers, prompt_checked, updated_at)
      VALUES (
        ${body.sessionId},
        ${body.labId},
        ${body.status},
        ${promptAnswersJson}::jsonb,
        ${promptCheckedJson}::jsonb,
        NOW()
      )
      ON CONFLICT (session_id, lab_id) DO UPDATE SET
        status = EXCLUDED.status,
        prompt_answers = EXCLUDED.prompt_answers,
        prompt_checked = EXCLUDED.prompt_checked,
        updated_at = NOW()
    `;

    return Response.json({ mode: 'neon-postgres', synced: true });
  } catch (error) {
    console.error('[api/progress] POST failed:', error);
    return Response.json({ error: 'Failed to persist progress to Neon Postgres' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('sessionId');

  if (!isValidSessionId(sessionId)) {
    return Response.json({ error: 'Invalid or missing sessionId query parameter' }, { status: 400 });
  }

  const sql = getNeonSql();
  if (!sql) {
    return Response.json({ mode: 'local-only', synced: false });
  }

  try {
    await ensureSchema(sql);
    await sql`DELETE FROM lab_progress WHERE session_id = ${sessionId}`;
    await sql`DELETE FROM lab_presets WHERE session_id = ${sessionId}`;
    return Response.json({ mode: 'neon-postgres', synced: true });
  } catch (error) {
    console.error('[api/progress] DELETE failed:', error);
    return Response.json({ error: 'Failed to reset progress in Neon Postgres' }, { status: 500 });
  }
}
