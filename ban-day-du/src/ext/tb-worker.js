export async function tbEnsureSchema(db) {
  try {
    const vRow = await db.prepare("SELECT v FROM cfg WHERE k = 'ext_tb_schema_v'").first();
    if (vRow && vRow.v === '1') return;
  } catch { }
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS ext_tb_link (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      title TEXT,
      at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS ext_tb_link_at ON ext_tb_link (at DESC)`)
  ]);
  try {
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_tb_schema_v', '1') ON CONFLICT(k) DO UPDATE SET v = '1'").run();
  } catch { }
}

async function sha256Hex(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s || '')));
  return [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

function validHttpUrl(raw) {
  const s = String(raw || '').trim();
  if (!s || s.length > 1000) return '';
  if (!/^https?:\/\/[^\s<>"'`]+$/i.test(s)) return '';
  return s;
}

async function canManageTb(req, db, helpers) {
  const auth = String(req.headers.get('authorization') || '');
  const bearer = auth.replace(/^Bearer\s+/i, '').trim();
  if (bearer && bearer !== 'phien') {
    const cfgRow = await db.prepare("SELECT v FROM cfg WHERE k = 'sync_key'").first();
    if (cfgRow && cfgRow.v && await sha256Hex(bearer) === cfgRow.v) return { ok: true, sys: true };
  }
  const qu = await helpers.qtUser(db, req);
  if (qu) {
    const qs = await helpers.qtScope(db, qu);
    if (qs && !qs.none && !qs.pb.length && (qs.sys || qs.can(['thongbao', 'thongtin', 'appnv']))) {
      return { ok: true, sys: !!qs.sys, qs };
    }
  }
  return null;
}

function tbHopExt(r, me, H) {
  let d = {};
  try { d = JSON.parse(r.den || '{}') || {}; } catch { d = {}; }
  if (r.cty && H && H.cty && r.cty !== H.cty) return false;
  if (d.all) return true;
  if (Array.isArray(d.ma) && d.ma.length) return d.ma.map(x => String(x || '').toUpperCase()).includes(me);
  if (Array.isArray(d.pb) && d.pb.length) return !!(H && H.pb && d.pb.includes(H.pb));
  return false;
}

export async function tbFetch(req, env, url, helpers) {
  const p = url.pathname;
  if (p !== '/api/ext/tb-link' && p !== '/api/ext/tb-links') return null;

  const db = env.DB;
  await helpers.ensureSchema(db);
  await tbEnsureSchema(db);
  const { json, bad } = helpers;
  const now = Date.now();

  if (p === '/api/ext/tb-link' && req.method === 'POST') {
    if (!(await canManageTb(req, db, helpers))) {
      return bad('Không có quyền lưu link thông báo.', 403);
    }
    let body = {};
    try { body = await req.json(); } catch { body = {}; }
    const id = String(body.id || '').trim();
    if (!/^[A-Za-z0-9_-]{4,60}$/.test(id)) {
      return bad('Mã thông báo không hợp lệ.', 400);
    }
    const linkUrl = validHttpUrl(body.url);
    if (!linkUrl) {
      return bad('Link đính kèm phải bắt đầu bằng http:// hoặc https://', 400);
    }
    const title = String(body.title || '').trim().slice(0, 80);
    await db.prepare(
      'INSERT INTO ext_tb_link (id, url, title, at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET url = excluded.url, title = excluded.title, at = excluded.at'
    ).bind(id, linkUrl, title, now).run();
    return json({ ok: true, id, url: linkUrl, title });
  }

  if (p === '/api/ext/tb-links' && req.method === 'GET') {
    const s = await helpers.session(db, req, 'nv');
    const adminAuth = s ? null : await canManageTb(req, db, helpers);
    if (!s && !adminAuth) {
      return json({ ok: true, links: {} });
    }
    const rows = (await db.prepare(
      'SELECT l.id, l.url, l.title, t.cty, t.den FROM ext_tb_link l INNER JOIN tb t ON t.id = l.id ORDER BY l.at DESC LIMIT 500'
    ).all()).results;
    const links = {};
    if (s) {
      const me = String((s.nv && s.nv.ma) || s.ma || '').toUpperCase();
      const H = (await helpers.hoSoOf(db, me)) || {};
      for (const r of rows) {
        if (tbHopExt(r, me, H)) links[r.id] = { url: r.url, title: r.title || '' };
      }
    } else {
      for (const r of rows) {
        links[r.id] = { url: r.url, title: r.title || '' };
      }
    }
    return json({ ok: true, links });
  }

  return bad('Phương thức không hỗ trợ.', 405);
}
