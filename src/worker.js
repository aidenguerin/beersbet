// Cloudflare Worker: serves the static site from ./public and the API at GET/PUT /api/state.
// Persists the bracket state in a D1 database bound as `DB`.

const ROW_ID = 'main';
const MAX_BYTES = 512 * 1024;

let tableReady = false;
async function ensureTable(db) {
  if (tableReady) return;
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS bracket_state (
       id TEXT PRIMARY KEY,
       data TEXT NOT NULL,
       version INTEGER NOT NULL,
       updated_at TEXT NOT NULL
     )`
  ).run();
  tableReady = true;
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

async function readRow(db) {
  const row = await db.prepare('SELECT data, version FROM bracket_state WHERE id = ?').bind(ROW_ID).first();
  return row ? { state: JSON.parse(row.data), version: row.version } : { state: null, version: 0 };
}

async function handleGet(env) {
  if (!env.DB) return json({ error: 'D1 binding "DB" is not configured' }, 503);
  await ensureTable(env.DB);
  return json(await readRow(env.DB));
}

async function handlePut(request, env) {
  if (!env.DB) return json({ error: 'D1 binding "DB" is not configured' }, 503);
  await ensureTable(env.DB);

  const text = await request.text();
  if (text.length > MAX_BYTES) return json({ error: 'State too large' }, 413);

  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'Invalid JSON' }, 400); }
  const { version, state } = body || {};
  if (!Number.isInteger(version) || version < 0) return json({ error: 'Missing version' }, 400);
  if (!state || typeof state !== 'object' || !Array.isArray(state.teams) || !Array.isArray(state.r1)) {
    return json({ error: 'Invalid state' }, 400);
  }

  const data = JSON.stringify(state);
  const now = new Date().toISOString();
  const next = version + 1;

  // Only write if the client saw the latest version; otherwise report a conflict.
  const res = version === 0
    ? await env.DB.prepare(
        'INSERT INTO bracket_state (id, data, version, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(id) DO NOTHING'
      ).bind(ROW_ID, data, now).run()
    : await env.DB.prepare(
        'UPDATE bracket_state SET data = ?, version = ?, updated_at = ? WHERE id = ? AND version = ?'
      ).bind(data, next, now, ROW_ID, version).run();

  if (!res.meta.changes) return json({ conflict: true, ...(await readRow(env.DB)) }, 409);
  return json({ ok: true, version: next });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/state') {
      if (request.method === 'GET') return handleGet(env);
      if (request.method === 'PUT') return handlePut(request, env);
      return json({ error: 'Method not allowed' }, 405);
    }
    return env.ASSETS.fetch(request);
  },
};
