import { ensureSchema, getNeonSql, isValidSessionId } from './_db.js';

interface PresetPayload {
  id: string;
  sessionId: string;
  labId: string;
  presetName: string;
  modeId: string;
  params: Record<string, number | boolean | string>;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('sessionId');
  const labId = url.searchParams.get('labId');

  if (!isValidSessionId(sessionId)) {
    return Response.json({ error: 'Invalid or missing sessionId' }, { status: 400 });
  }

  const sql = getNeonSql();
  if (!sql) {
    return Response.json({ mode: 'local-only', synced: false, presets: [] });
  }

  try {
    await ensureSchema(sql);
    const rows = labId
      ? await sql`
          SELECT id, lab_id, preset_name, mode_id, params, created_at
          FROM lab_presets
          WHERE session_id = ${sessionId} AND lab_id = ${labId}
          ORDER BY created_at DESC
          LIMIT 30
        `
      : await sql`
          SELECT id, lab_id, preset_name, mode_id, params, created_at
          FROM lab_presets
          WHERE session_id = ${sessionId}
          ORDER BY created_at DESC
          LIMIT 60
        `;

    const presets = rows.map((row) => ({
      id: String(row.id),
      labId: String(row.lab_id),
      presetName: String(row.preset_name),
      modeId: String(row.mode_id),
      params: (row.params as Record<string, number | boolean | string>) ?? {},
      createdAt: String(row.created_at),
    }));

    return Response.json({ mode: 'neon-postgres', synced: true, presets });
  } catch (error) {
    console.error('[api/presets] GET failed:', error);
    return Response.json({ error: 'Failed to read presets from Neon Postgres' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: PresetPayload;
  try {
    body = (await request.json()) as PresetPayload;
  } catch {
    return Response.json({ error: 'Malformed JSON body' }, { status: 400 });
  }

  if (
    !isValidSessionId(body.sessionId) ||
    typeof body.id !== 'string' ||
    typeof body.labId !== 'string' ||
    typeof body.presetName !== 'string' ||
    body.presetName.trim().length === 0 ||
    body.presetName.length > 80
  ) {
    return Response.json({ error: 'Invalid preset payload' }, { status: 400 });
  }

  const sql = getNeonSql();
  if (!sql) {
    return Response.json({ mode: 'local-only', synced: false });
  }

  try {
    await ensureSchema(sql);
    const paramsJson = JSON.stringify(body.params ?? {});
    await sql`
      INSERT INTO lab_presets (id, session_id, lab_id, preset_name, mode_id, params, created_at)
      VALUES (
        ${body.id},
        ${body.sessionId},
        ${body.labId},
        ${body.presetName.trim()},
        ${body.modeId || 'default'},
        ${paramsJson}::jsonb,
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        preset_name = EXCLUDED.preset_name,
        mode_id = EXCLUDED.mode_id,
        params = EXCLUDED.params
      WHERE lab_presets.session_id = EXCLUDED.session_id
    `;

    return Response.json({ mode: 'neon-postgres', synced: true });
  } catch (error) {
    console.error('[api/presets] POST failed:', error);
    return Response.json({ error: 'Failed to save preset to Neon Postgres' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('sessionId');
  const id = url.searchParams.get('id');

  if (!isValidSessionId(sessionId) || !id) {
    return Response.json({ error: 'Invalid sessionId or preset id' }, { status: 400 });
  }

  const sql = getNeonSql();
  if (!sql) {
    return Response.json({ mode: 'local-only', synced: false });
  }

  try {
    await ensureSchema(sql);
    await sql`DELETE FROM lab_presets WHERE id = ${id} AND session_id = ${sessionId}`;
    return Response.json({ mode: 'neon-postgres', synced: true });
  } catch (error) {
    console.error('[api/presets] DELETE failed:', error);
    return Response.json({ error: 'Failed to delete preset from Neon Postgres' }, { status: 500 });
  }
}
