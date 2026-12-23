/* Stores one wall. GET /wall reads it, PUT /wall replaces it.
   Every write names the revision it started from, so two devices never overwrite each other. */
const MAX = 1_000_000;

async function same(a, b) {
  const h = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return crypto.subtle.timingSafeEqual(await h(a), await h(b));
}

const read = async db => {
  const row = await db.prepare("SELECT rev, data FROM walls WHERE id = 'main'").first();
  return row ? { rev: row.rev, data: JSON.parse(row.data) } : { rev: 0, data: null };
};

async function handle(req, env) {
  const reply = (status, body) => Response.json(body, { status });
  if (new URL(req.url).pathname !== '/wall') return reply(404, { error: 'not found' });

  const ip = req.headers.get('CF-Connecting-IP') || 'local';
  if (!(await env.LIMIT.limit({ key: ip })).success) return reply(429, { error: 'too many requests' });
  if (!env.WALL_CODE || env.WALL_CODE.length < 12) return reply(503, { error: 'WALL_CODE is not set, or is shorter than 12 characters' });
  let code = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  try { code = decodeURIComponent(code); } catch { return reply(401, { error: 'wrong code' }); }
  if (!(await same(code, env.WALL_CODE))) return reply(401, { error: 'wrong code' });

  if (req.method === 'GET') return reply(200, await read(env.DB));
  if (req.method !== 'PUT') return reply(405, { error: 'use GET or PUT' });

  const text = await req.text();
  if (text.length > MAX) return reply(413, { error: 'wall is too large' });
  let body;
  try { body = JSON.parse(text); } catch { return reply(400, { error: 'not JSON' }); }
  const { rev, data } = body || {};
  if (!Number.isInteger(rev) || rev < 0 || data?.app !== 'leetcode-wall' || !Array.isArray(data.problems) || !Array.isArray(data.days))
    return reply(400, { error: 'not a wall' });

  const json = JSON.stringify(data), now = Date.now();
  const write = rev === 0
    ? env.DB.prepare("INSERT INTO walls (id, rev, data, updated) VALUES ('main', 1, ?, ?) ON CONFLICT (id) DO NOTHING").bind(json, now)
    : env.DB.prepare("UPDATE walls SET rev = rev + 1, data = ?, updated = ? WHERE id = 'main' AND rev = ?").bind(json, now, rev);
  const { meta } = await write.run();
  return meta.changes ? reply(200, { rev: rev + 1 }) : reply(409, { error: 'changed on another device' });
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin');
    const allowed = env.ORIGINS.split(',').includes(origin);
    let res;
    if (req.method === 'OPTIONS') res = new Response(null, { status: 204 });
    else try { res = await handle(req, env); }
    catch (e) { console.error(e); res = Response.json({ error: 'server error' }, { status: 500 }); }
    res.headers.set('Vary', 'Origin');
    res.headers.set('Cache-Control', 'no-store');
    if (allowed) {
      res.headers.set('Access-Control-Allow-Origin', origin);
      res.headers.set('Access-Control-Allow-Methods', 'GET, PUT');
      res.headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.headers.set('Access-Control-Max-Age', '86400');
    }
    return res;
  },
};
