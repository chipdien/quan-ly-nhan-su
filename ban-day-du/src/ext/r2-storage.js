// R2 Object Storage & D1 -> R2 Migration (isolated in ban-day-du/src/ext/)
const MA_RE = /^[^<>"'`\\\r\n]{1,20}$/;
const TD_CV_SAFE = /^(application\/pdf|image\/(jpeg|png|webp))$/;
const VB_MAX = 10 * 1024 * 1024;
const VB_PART = 700000;

export function hasR2(env) {
  return !!(env && env.R2 && typeof env.R2.get === 'function' && typeof env.R2.put === 'function' && typeof env.R2.delete === 'function');
}

export function b64ToBytes(b64) {
  const s = atob(b64);
  const a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a;
}

export function bytesToB64(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let out = '';
  for (let i = 0; i < u.length; i += 8192) {
    out += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
  }
  return btoa(out);
}

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function readCfg(db) {
  const rows = (await db.prepare('SELECT k, v FROM cfg').all()).results || [];
  const cfg = {};
  for (const r of rows) cfg[r.k] = r.v;
  return cfg;
}

async function checkSyncOrQt(db, req, helpers, write) {
  const url = new URL(req.url);
  const p = url.pathname;
  if (p.startsWith('/api/qt/')) {
    const U = await helpers.qtUser(db, req);
    if (!U) return { err: helpers.json({ ok: false, loi: 'Phiên đăng nhập đã hết.' }, 401) };
    const QS = await helpers.qtScope(db, U);
    if (QS.none) return { err: helpers.json({ ok: false, loi: 'Tài khoản chưa được gán vai trò.' }, 403) };
    if (write && !QS.sys && !QS.w) return { err: helpers.json({ ok: false, loi: 'Tài khoản chỉ có quyền xem.' }, 403) };
    return { ok: true, viaQt: true, U, QS };
  }
  if (p.startsWith('/api/sync/')) {
    const key = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    const viaQt = key === 'phien' && !!(await helpers.qtUser(db, req));
    if (viaQt) {
      const U = await helpers.qtUser(db, req);
      const QS = await helpers.qtScope(db, U);
      if (!QS.sys && (QS.none || QS.pb.length || (write && !QS.w))) {
        return { err: helpers.json({ ok: false, loi: 'Không đủ quyền thực hiện thao tác này.' }, 403) };
      }
      return { ok: true, viaQt: true, U, QS };
    }
    const cfg = await readCfg(db);
    if (!cfg.sync_key || !key || await sha256Hex(key) !== cfg.sync_key) {
      return { err: helpers.json({ ok: false, loi: 'Mã kết nối không đúng.' }, 401) };
    }
    return { ok: true, viaQt: false };
  }
  return { err: helpers.json({ ok: false, loi: 'Không hợp lệ.' }, 403) };
}

function r2StreamHeaders(ct, extra) {
  return Object.assign({
    'content-type': ct || 'application/octet-stream',
    'x-content-type-options': 'nosniff'
  }, extra || {});
}

// Intercept read/write/delete file routes when env.R2 is bound.
// Returns null to fall back to core worker.js when R2 is not bound or route is unrelated.
export async function handleR2Routes(req, env, url, helpers) {
  if (!hasR2(env) || helpers.isDemo(env, url)) return null;
  const p = url.pathname;
  const db = env.DB;
  const r2 = env.R2;

  // 1. Employee vault file download: GET /api/kho-file
  if (p === '/api/kho-file' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const s = await helpers.session(db, req, 'nv');
    if (!s) return new Response('Phiên đăng nhập đã hết', { status: 401 });
    const fid = String(url.searchParams.get('id') || '');
    const dl = url.searchParams.get('dl') === '1';
    const f = await db.prepare('SELECT ten, loai, data FROM kho_file WHERE id = ? AND ma = ?').bind(fid, s.nv.ma).first();
    if (!f) return new Response('Không tìm thấy file', { status: 404 });
    const safe = /^(application\/pdf|image\/(png|jpeg|webp|gif))$/.test(f.loai || '') ? f.loai : 'application/octet-stream';
    const disp = (safe === 'application/octet-stream' || dl ? 'attachment' : 'inline') + "; filename*=UTF-8''" + encodeURIComponent(f.ten || 'file');
    const hdrs = r2StreamHeaders(safe, {
      'content-disposition': disp,
      'cache-control': 'private, no-store',
      'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox"
    });
    const obj = await r2.get('kho/' + fid);
    if (obj) return new Response(obj.body, { headers: hdrs });
    if (f.data) return new Response(b64ToBytes(f.data), { headers: hdrs });
    return new Response('Không tìm thấy file', { status: 404 });
  }

  // 2. Sync/QT kho-file upload & delete
  if ((p === '/api/sync/kho-file' || p === '/api/qt/kho-file') && req.method === 'POST') {
    await helpers.ensureSchema(db);
    const auth = await checkSyncOrQt(db, req, helpers, true);
    if (auth.err) return auth.err;
    const body = await req.json().catch(() => ({}));
    const id = String(body.id || '').slice(0, 80);
    if (p === '/api/sync/kho-file' && id.startsWith('extdoc_')) {
      return helpers.json({ ok: true, skipped: 1 });
    }
    const ma = String(body.ma || '').toUpperCase();
    const data = String(body.data || '');
    if (!id || !MA_RE.test(ma) || !data) return helpers.json({ ok: false, loi: 'Thiếu dữ liệu file' }, 400);
    const bytes = b64ToBytes(data);
    if (bytes.length > VB_MAX) return helpers.json({ ok: false, loi: 'File quá lớn (tối đa 10 MB)' }, 413);
    const loai = String(body.loai || 'application/octet-stream').slice(0, 80);
    await r2.put('kho/' + id, bytes, { httpMetadata: { contentType: loai } });
    await db.prepare('INSERT INTO kho_file (id, ma, kho, ref, ten, loai, size, at, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, ten = excluded.ten, ref = excluded.ref, size = excluded.size, loai = excluded.loai, at = excluded.at')
      .bind(id, ma, String(body.kho || '').slice(0, 10), String(body.ref || '').slice(0, 120), String(body.ten || 'file').slice(0, 160), loai, bytes.length, Date.now(), '')
      .run();
    return helpers.json({ ok: true });
  }

  if ((p === '/api/sync/kho-ids') && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const auth = await checkSyncOrQt(db, req, helpers, false);
    if (auth.err) return auth.err;
    const rows = (await db.prepare("SELECT id FROM kho_file WHERE (size IS NULL OR size <= 1200000) AND id NOT LIKE 'extdoc_%'").all()).results || [];
    return helpers.json({ ok: true, ids: rows.map(x => x.id) });
  }

  if (p === '/api/ext/kho-large-ids' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const U = await helpers.qtUser(db, req);
    if (!U) return helpers.bad('Phiên đăng nhập quản trị đã hết.', 401);
    const QS = await helpers.qtScope(db, U);
    if (QS.none || (!QS.sys && !QS.w)) return helpers.bad('Không có quyền đồng bộ file.', 403);
    const rows = (await db.prepare('SELECT id FROM kho_file WHERE size > 1200000').all()).results || [];
    return helpers.json({ ok: true, r2_enabled: true, ids: rows.map(x => x.id) });
  }

  if ((p === '/api/sync/kho-xoa' || p === '/api/qt/kho-xoa') && req.method === 'POST') {
    await helpers.ensureSchema(db);
    const auth = await checkSyncOrQt(db, req, helpers, true);
    if (auth.err) return auth.err;
    const body = await req.json().catch(() => ({}));
    const rawIds = (Array.isArray(body.ids) ? body.ids : []).slice(0, 500).map(String);
    const ids = p === '/api/sync/kho-xoa' ? rawIds.filter(id => !id.startsWith('extdoc_')) : rawIds;
    if (ids.length) {
      await r2.delete(ids.map(id => 'kho/' + id));
      for (let i = 0; i < ids.length; i += 50) {
        await db.batch(ids.slice(i, i + 50).map(id => db.prepare('DELETE FROM kho_file WHERE id = ?').bind(id)));
      }
    }
    return helpers.json({ ok: true, n: ids.length });
  }

  // 3. Employee avatar: GET /api/anh, POST /api/anh-dai-dien, /api/sync|qt/anh-lay|anh-dat
  if (p === '/api/anh' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const s = await helpers.session(db, req, 'nv');
    if (!s) return new Response('Phiên đăng nhập đã hết', { status: 401 });
    const ma = String(url.searchParams.get('ma') || '').toUpperCase();
    const hdrs = r2StreamHeaders('image/jpeg', { 'cache-control': 'private, max-age=86400' });
    const obj = await r2.get('anh/' + ma);
    if (obj) return new Response(obj.body, { headers: hdrs });
    const r = await db.prepare('SELECT data FROM anh WHERE ma = ?').bind(ma).first();
    if (!r || !r.data) return new Response('', { status: 404 });
    return new Response(b64ToBytes(r.data), { headers: hdrs });
  }

  if (p === '/api/anh-dai-dien' && req.method === 'POST') {
    await helpers.ensureSchema(db);
    const s = await helpers.session(db, req, 'nv');
    if (!s) return helpers.bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const body = await req.json().catch(() => ({}));
    if (body.xoa) {
      await r2.delete('anh/' + s.nv.ma);
      await db.prepare('DELETE FROM anh WHERE ma = ?').bind(s.nv.ma).run();
      return helpers.json({ ok: true });
    }
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ''));
    if (!m || m[1].length > 160000) return helpers.bad('Ảnh không hợp lệ hoặc quá lớn.');
    const now = Date.now();
    await r2.put('anh/' + s.nv.ma, b64ToBytes(m[1]), { httpMetadata: { contentType: 'image/jpeg' } });
    await db.prepare('INSERT INTO anh (ma, data, at) VALUES (?, ?, ?) ON CONFLICT(ma) DO UPDATE SET data = excluded.data, at = excluded.at')
      .bind(s.nv.ma, '', now).run();
    return helpers.json({ ok: true, at: now });
  }

  if ((p === '/api/sync/anh-lay' || p === '/api/qt/anh-lay') && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const auth = await checkSyncOrQt(db, req, helpers, false);
    if (auth.err) return auth.err;
    const ma = String(url.searchParams.get('ma') || '').toUpperCase();
    const a = await db.prepare('SELECT data, at FROM anh WHERE ma = ?').bind(ma).first();
    const obj = await r2.get('anh/' + ma);
    if (obj) {
      const b64 = bytesToB64(await obj.arrayBuffer());
      return helpers.json({ ok: true, data: b64, at: a ? a.at : Date.now() });
    }
    return helpers.json(a && a.data ? { ok: true, data: a.data, at: a.at } : { ok: false, loi: 'Không có ảnh' });
  }

  if ((p === '/api/sync/anh-dat' || p === '/api/qt/anh-dat') && req.method === 'POST') {
    await helpers.ensureSchema(db);
    const auth = await checkSyncOrQt(db, req, helpers, true);
    if (auth.err) return auth.err;
    const body = await req.json().catch(() => ({}));
    const ma = String(body.ma || '').toUpperCase();
    if (!MA_RE.test(ma)) return helpers.json({ ok: false, loi: 'Mã NV không hợp lệ' }, 400);
    if (body.xoa) {
      await r2.delete('anh/' + ma);
      await db.prepare('DELETE FROM anh WHERE ma = ?').bind(ma).run();
      return helpers.json({ ok: true, at: 0 });
    }
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ''));
    if (!m || m[1].length > 160000) return helpers.json({ ok: false, loi: 'Ảnh không hợp lệ hoặc quá lớn' }, 400);
    const now = Date.now();
    await r2.put('anh/' + ma, b64ToBytes(m[1]), { httpMetadata: { contentType: 'image/jpeg' } });
    await db.prepare('INSERT INTO anh (ma, data, at) VALUES (?, ?, ?) ON CONFLICT(ma) DO UPDATE SET data = excluded.data, at = excluded.at')
      .bind(ma, '', now).run();
    return helpers.json({ ok: true, at: now });
  }

  // 4. Company documents (vb_file / vb_part)
  if (p === '/api/vb-file' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const s = await helpers.session(db, req, 'nv');
    if (!s) return helpers.bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const id = String(url.searchParams.get('id') || '');
    const tai = url.searchParams.get('tai') === '1';
    const f = await db.prepare('SELECT id, cty, ten, loai, size, n FROM vb_file WHERE id = ?').bind(id).first();
    const HS = await helpers.hoSoOf(db, s.nv.ma, false);
    const cfg = await readCfg(db);
    const cty = (HS && HS.cty) || cfg.ten_cty;
    if (!f || (f.cty && cty && f.cty !== cty)) return helpers.bad('Không tìm thấy tài liệu.', 404);
    const safe = /^(application\/pdf|image\/(png|jpeg|webp|gif)|text\/plain)$/.test(f.loai || '');
    const hdrs = r2StreamHeaders(safe ? f.loai : 'application/octet-stream', {
      'content-disposition': (tai || !safe ? 'attachment' : 'inline') + "; filename*=UTF-8''" + encodeURIComponent(f.ten || 'tai-lieu'),
      'cache-control': 'private, max-age=300',
      'content-security-policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox"
    });
    const obj = await r2.get('vb/' + id);
    if (obj) return new Response(obj.body, { headers: hdrs });
    if (f.n > 0) {
      const ps = (await db.prepare('SELECT i, v FROM vb_part WHERE id = ? ORDER BY i').bind(id).all()).results || [];
      if (ps.length === f.n) return new Response(b64ToBytes(ps.map(x => x.v).join('')), { headers: hdrs });
    }
    return helpers.bad('Tài liệu đang được tải lên, thử lại sau.', 404);
  }

  if ((p === '/api/sync/vb-ids' || p === '/api/qt/vb-ids') && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const auth = await checkSyncOrQt(db, req, helpers, false);
    if (auth.err) return auth.err;
    const cty = String(url.searchParams.get('cty') || '');
    const rows = (await db.prepare('SELECT id FROM vb_file WHERE cty = ? AND (n = -1 OR n = (SELECT COUNT(*) FROM vb_part p WHERE p.id = vb_file.id))').bind(cty).all()).results || [];
    return helpers.json({ ok: true, ids: rows.map(x => x.id) });
  }

  if ((p === '/api/sync/vb-file' || p === '/api/qt/vb-file') && req.method === 'POST') {
    await helpers.ensureSchema(db);
    const auth = await checkSyncOrQt(db, req, helpers, true);
    if (auth.err) return auth.err;
    const body = await req.json().catch(() => ({}));
    const id = String(body.id || '').slice(0, 80);
    const cty = String(body.cty || '').slice(0, 160);
    const i = +body.i;
    const n = +body.n;
    const data = String(body.data || '');
    const size = +body.size || 0;
    if (!/^[\w.-]{4,80}$/.test(id) || !cty || !(n >= 1 && n <= 20) || !(i >= 0 && i < n) || !data || data.length > VB_PART + 8) {
      return helpers.json({ ok: false, loi: 'Mảnh file không hợp lệ' }, 400);
    }
    if (size > VB_MAX) return helpers.json({ ok: false, loi: 'File quá lớn (tối đa 10 MB)' }, 413);
    const now = Date.now();
    const ten = String(body.ten || 'tai-lieu').slice(0, 200);
    const loai = String(body.loai || 'application/octet-stream').slice(0, 120);
    if (n === 1) {
      const bytes = b64ToBytes(data);
      await r2.put('vb/' + id, bytes, { httpMetadata: { contentType: loai } });
      await db.batch([
        db.prepare('DELETE FROM vb_part WHERE id = ?').bind(id),
        db.prepare('INSERT INTO vb_file (id, cty, ten, loai, size, n, at) VALUES (?, ?, ?, ?, ?, -1, ?) ON CONFLICT(id) DO UPDATE SET cty = excluded.cty, ten = excluded.ten, loai = excluded.loai, size = excluded.size, n = -1, at = excluded.at')
          .bind(id, cty, ten, loai, bytes.length, now)
      ]);
      return helpers.json({ ok: true });
    }
    // Multi-part upload: stage in vb_part, assemble to R2 once all n parts arrive
    const st = [db.prepare('INSERT INTO vb_part (id, i, v) VALUES (?, ?, ?) ON CONFLICT(id, i) DO UPDATE SET v = excluded.v').bind(id, i, data)];
    if (i === 0) {
      st.unshift(
        db.prepare('DELETE FROM vb_part WHERE id = ? AND i >= ?').bind(id, n),
        db.prepare('INSERT INTO vb_file (id, cty, ten, loai, size, n, at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET cty = excluded.cty, ten = excluded.ten, loai = excluded.loai, size = excluded.size, n = excluded.n, at = excluded.at')
          .bind(id, cty, ten, loai, size, n, now)
      );
    }
    await db.batch(st);
    const ps = (await db.prepare('SELECT i, v FROM vb_part WHERE id = ? ORDER BY i').bind(id).all()).results || [];
    if (ps.length === n) {
      const fMeta = await db.prepare('SELECT loai FROM vb_file WHERE id = ?').bind(id).first();
      const bytes = b64ToBytes(ps.map(x => x.v).join(''));
      await r2.put('vb/' + id, bytes, { httpMetadata: { contentType: (fMeta && fMeta.loai) || loai } });
      await db.batch([
        db.prepare('DELETE FROM vb_part WHERE id = ?').bind(id),
        db.prepare('UPDATE vb_file SET n = -1, size = ? WHERE id = ?').bind(bytes.length, id)
      ]);
    }
    return helpers.json({ ok: true });
  }

  if ((p === '/api/sync/vb-xoa' || p === '/api/qt/vb-xoa') && req.method === 'POST') {
    await helpers.ensureSchema(db);
    const auth = await checkSyncOrQt(db, req, helpers, true);
    if (auth.err) return auth.err;
    const body = await req.json().catch(() => ({}));
    const ids = (Array.isArray(body.ids) ? body.ids : []).slice(0, 200).map(String);
    if (ids.length) {
      await r2.delete(ids.map(id => 'vb/' + id));
      for (const id of ids) {
        await db.batch([db.prepare('DELETE FROM vb_part WHERE id = ?').bind(id), db.prepare('DELETE FROM vb_file WHERE id = ?').bind(id)]);
      }
    }
    return helpers.json({ ok: true });
  }

  // 5. Announcement image (tb.anh): GET /api/tb-anh
  if (p === '/api/tb-anh' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const s = await helpers.session(db, req, 'nv');
    if (!s) return helpers.bad('Phiên đăng nhập đã hết.', 401);
    const id = String(url.searchParams.get('id') || '');
    const obj = await r2.get('tb/' + id);
    if (obj) {
      const ct = (obj.httpMetadata && obj.httpMetadata.contentType) || 'image/jpeg';
      return new Response(obj.body, {
        headers: r2StreamHeaders(ct, {
          'content-security-policy': "default-src 'none'; sandbox",
          'cache-control': 'private, max-age=86400'
        })
      });
    }
    return null; // fall back to D1 tb.anh in worker.js
  }

  // 6. Attendance explanation evidence (gt_anh): R2-first on read
  if ((p === '/api/sync/gt-anh' || p === '/api/qt/gt-anh') && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const auth = await checkSyncOrQt(db, req, helpers, false);
    if (auth.err) return auth.err;
    const so = String(url.searchParams.get('so') || '');
    const i = +url.searchParams.get('i') || 0;
    const obj = await r2.get('gt/' + so + '/' + i);
    if (obj) {
      const ct = (obj.httpMetadata && obj.httpMetadata.contentType) || 'image/jpeg';
      return helpers.json({ ok: true, v: 'data:' + ct + ';base64,' + bytesToB64(await obj.arrayBuffer()) });
    }
    return null;
  }

  if (p === '/api/ql/gt-anh' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const s = await helpers.session(db, req, 'ql');
    if (!s) return helpers.bad('Cần đăng nhập quản lý.', 401);
    const so = String(url.searchParams.get('so') || '');
    const i = +url.searchParams.get('i') || 0;
    const obj = await r2.get('gt/' + so + '/' + i);
    if (obj) {
      const ct = (obj.httpMetadata && obj.httpMetadata.contentType) || 'image/jpeg';
      return new Response(obj.body, {
        headers: r2StreamHeaders(ct, {
          'content-security-policy': "default-src 'none'; sandbox",
          'cache-control': 'private, max-age=86400'
        })
      });
    }
    return null;
  }

  if (p === '/api/gt-anh' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const so = String(url.searchParams.get('so') || '');
    const i = +url.searchParams.get('i') || 0;
    const obj = await r2.get('gt/' + so + '/' + i);
    if (!obj) return null; // let worker.js handle D1 fallback + full auth
    const g = await db.prepare('SELECT ma, duyet_ma FROM giai_trinh WHERE so = ?').bind(so).first();
    if (!g) return helpers.bad('Không có ảnh', 404);
    const s = await helpers.session(db, req, 'nv');
    let ok = !!(s && (s.nv.ma === g.ma || g.duyet_ma === s.nv.ma));
    if (!ok) {
      const U = await helpers.qtUser(db, req);
      if (U) { const QS = await helpers.qtScope(db, U); ok = !QS.none; }
    }
    if (!ok) return null; // let worker.js check full hsLite approvers if needed
    const ct = (obj.httpMetadata && obj.httpMetadata.contentType) || 'image/jpeg';
    return new Response(obj.body, {
      headers: r2StreamHeaders(ct, {
        'content-security-policy': "default-src 'none'; sandbox",
        'cache-control': 'private, max-age=86400'
      })
    });
  }

  // 7. Recruitment CV & OG image: R2-first on read
  if (p === '/api/cong/cv' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const U = await helpers.qtUser(db, req);
    if (!U) return helpers.json({ ok: false, msg: 'Phiên đăng nhập đã hết.' }, 401);
    const tok = String(url.searchParams.get('tok') || '');
    const key = String(url.searchParams.get('key') || '');
    const ma = String(url.searchParams.get('ma') || '');
    const c = await db.prepare('SELECT tok, key_hash FROM td_cong WHERE tok = ?').bind(tok).first();
    if (!c || c.key_hash !== await sha256Hex(key)) return helpers.json({ ok: false }, 403);
    const h = await db.prepare('SELECT cv_loai FROM td_ho_so WHERE ma = ? AND tok = ?').bind(ma, c.tok).first();
    if (!h) return helpers.json({ ok: false, msg: 'Không còn CV' }, 404);
    const obj = await r2.get('td_cv/' + ma);
    if (obj) {
      const ct = TD_CV_SAFE.test(h.cv_loai || '') ? h.cv_loai : 'application/octet-stream';
      return new Response(obj.body, {
        headers: r2StreamHeaders(ct, {
          'cache-control': 'no-store',
          'content-security-policy': "default-src 'none'; img-src 'self' data: blob:; style-src 'unsafe-inline'; sandbox"
        })
      });
    }
    return null;
  }

  const tdImgMatch = /^\/tuyen-dung\/([a-z0-9-]{1,80})\/anh-chia-se\.jpg$/.exec(p);
  if (tdImgMatch && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const c = await db.prepare('SELECT tok FROM td_cong WHERE slug = ?').bind(tdImgMatch[1]).first();
    if (c) {
      const obj = await r2.get('td_anh/' + c.tok);
      if (obj) {
        return new Response(obj.body, {
          headers: r2StreamHeaders('image/jpeg', { 'cache-control': 'public, max-age=600' })
        });
      }
    }
    return null;
  }

  // 8. Admin R2 Status, Backup & Migration APIs
  if (p === '/api/ext/r2-status' || p === '/api/ext/r2-migrate' || p === '/api/ext/r2-backup' || p === '/api/ext/r2-backups' || p === '/api/ext/r2-backup-dl') {
    await helpers.ensureSchema(db);
    const U = await helpers.qtUser(db, req);
    if (!U) return helpers.bad('Phiên đăng nhập quản trị đã hết.', 401);
    const QS = await helpers.qtScope(db, U);
    if (!QS.sys) return helpers.bad('Chỉ Quản trị hệ thống mới được thao tác lưu trữ R2.', 403);

    if (p === '/api/ext/r2-status' && req.method === 'GET') {
      const stats = await collectR2Stats(db, r2);
      return helpers.json({ ok: true, r2_enabled: true, stats });
    }
    if (p === '/api/ext/r2-migrate' && req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const loai = String(body.loai || 'all');
      const limit = Math.max(1, Math.min(25, Number(body.limit) || 10));
      const res = await migrateBatchToR2(db, r2, loai, limit);
      if (res.moved > 0) {
        await helpers.qtLog(db, U, 'chuyển dữ liệu D1 → R2', loai, `${res.moved} mục (~${Math.round(res.bytes / 1024)} KB)`);
      }
      const stats = await collectR2Stats(db, r2);
      return helpers.json({ ok: true, ...res, stats });
    }
    if (p === '/api/ext/r2-backup' && req.method === 'POST') {
      const res = await backupD1ToR2(db, r2, U.user || U.nv || 'admin');
      await helpers.qtLog(db, U, 'sao lưu CSDL lên R2', res.key, `${res.table_count} bảng, ${res.total_rows} dòng (~${Math.round(res.size / 1024)} KB)`);
      return helpers.json({ ok: true, ...res });
    }
    if (p === '/api/ext/r2-backups' && req.method === 'GET') {
      const items = await listR2Backups(r2);
      return helpers.json({ ok: true, items });
    }
    if (p === '/api/ext/r2-backup-dl' && req.method === 'GET') {
      const key = String(url.searchParams.get('key') || '');
      if (!/^backups\/[A-Za-z0-9._-]+$/.test(key)) return helpers.bad('Tên file sao lưu không hợp lệ.', 400);
      const obj = await r2.get(key);
      if (!obj) return helpers.bad('Không tìm thấy bản sao lưu trên R2.', 404);
      const fname = key.slice('backups/'.length);
      const ct = fname.endsWith('.gz') ? 'application/gzip' : 'application/json; charset=utf-8';
      return new Response(obj.body, {
        headers: r2StreamHeaders(ct, {
          'content-disposition': `attachment; filename="${fname}"`,
          'cache-control': 'no-store'
        })
      });
    }
    return helpers.bad('Phương thức không hợp lệ.', 405);
  }

  return null;
}

// Also handle /api/ext/r2-* when env.R2 is NOT bound so the admin UI can show a clear setup message
export async function handleR2StatusNoBinding(req, env, url, helpers) {
  const p = url.pathname;
  if (p !== '/api/ext/r2-status' && p !== '/api/ext/r2-migrate' && p !== '/api/ext/r2-backup' && p !== '/api/ext/r2-backups' && p !== '/api/ext/r2-backup-dl') return null;
  await helpers.ensureSchema(env.DB);
  const U = await helpers.qtUser(env.DB, req);
  if (!U) return helpers.bad('Phiên đăng nhập quản trị đã hết.', 401);
  const QS = await helpers.qtScope(env.DB, U);
  if (!QS.sys) return helpers.bad('Chỉ Quản trị hệ thống mới được thao tác lưu trữ R2.', 403);
  if (p === '/api/ext/r2-status') {
    const stats = await collectR2Stats(env.DB);
    return helpers.json({ ok: true, r2_enabled: false, stats });
  }
  if (p === '/api/ext/r2-backups') {
    return helpers.json({ ok: true, items: [] });
  }
  return helpers.bad('Chưa gắn binding R2 (env.R2) trên máy chủ.', 400);
}

// Protect employee-submitted extdoc_* files from desktop kho-xoa sync even when R2 is not bound
export async function protectNoR2KhoSync(req, env, url, helpers) {
  if (hasR2(env) || helpers.isDemo(env, url)) return null;
  const p = url.pathname;
  if (p !== '/api/sync/kho-ids' && p !== '/api/sync/kho-xoa' && p !== '/api/sync/kho-file') return null;
  const db = env.DB;
  if (p === '/api/sync/kho-file' && req.method === 'POST') {
    const body = await req.clone().json().catch(() => ({}));
    if (!String(body.id || '').startsWith('extdoc_')) return null;
    await helpers.ensureSchema(db);
    const auth = await checkSyncOrQt(db, req, helpers, true);
    if (auth.err) return auth.err;
    return helpers.json({ ok: true, skipped: 1 });
  }
  await helpers.ensureSchema(db);
  if (p === '/api/sync/kho-ids' && req.method === 'GET') {
    const auth = await checkSyncOrQt(db, req, helpers, false);
    if (auth.err) return auth.err;
    const rows = (await db.prepare("SELECT id FROM kho_file WHERE id NOT LIKE 'extdoc_%'").all()).results || [];
    return helpers.json({ ok: true, ids: rows.map(x => x.id) });
  }
  if (p === '/api/sync/kho-xoa' && req.method === 'POST') {
    const auth = await checkSyncOrQt(db, req, helpers, true);
    if (auth.err) return auth.err;
    const body = await req.json().catch(() => ({}));
    const ids = (Array.isArray(body.ids) ? body.ids : []).slice(0, 500).map(String).filter(id => !id.startsWith('extdoc_'));
    for (let i = 0; i < ids.length; i += 50) {
      await db.batch(ids.slice(i, i + 50).map(id => db.prepare('DELETE FROM kho_file WHERE id = ?').bind(id)));
    }
    return helpers.json({ ok: true, n: ids.length });
  }
  return null;
}

function isD1SizeError(err) {
  const msg = String((err && err.message) || err || '');
  return /exceeded.*maximum response size|50\s*mb|too large|response size limit/i.test(msg);
}

async function exportTableRows(db, safeIdent, onBatch) {
  let useRowId = true;
  let lastRowId = null;
  let offset = 0;
  let batchSize = 200;

  while (true) {
    let rows;
    try {
      if (useRowId) {
        const sql = lastRowId === null
          ? `SELECT rowid AS __bk_rowid__, * FROM ${safeIdent} ORDER BY rowid ASC LIMIT ?`
          : `SELECT rowid AS __bk_rowid__, * FROM ${safeIdent} WHERE rowid > ? ORDER BY rowid ASC LIMIT ?`;
        const stmt = lastRowId === null
          ? db.prepare(sql).bind(batchSize)
          : db.prepare(sql).bind(lastRowId, batchSize);
        rows = (await stmt.all()).results || [];
      } else {
        rows = (await db.prepare(`SELECT * FROM ${safeIdent} LIMIT ? OFFSET ?`).bind(batchSize, offset).all()).results || [];
      }
    } catch (err) {
      const msg = String((err && err.message) || err || '');
      if (useRowId && /no such column:\s*rowid/i.test(msg)) {
        useRowId = false;
        offset = 0;
        continue;
      }
      if (isD1SizeError(err) && batchSize > 1) {
        batchSize = Math.max(1, Math.floor(batchSize / 2));
        continue;
      }
      throw err;
    }

    if (!rows.length) break;

    const formatted = [];
    for (const row of rows) {
      const out = {};
      for (const k of Object.keys(row)) {
        if (useRowId && k === '__bk_rowid__') continue;
        const v = row[k];
        if (v instanceof Uint8Array || v instanceof ArrayBuffer) {
          out[k] = { __b64__: bytesToB64(v) };
        } else {
          out[k] = v;
        }
      }
      formatted.push(out);
    }
    onBatch(formatted);

    if (useRowId) {
      lastRowId = rows[rows.length - 1].__bk_rowid__;
    } else {
      offset += rows.length;
    }

    if (rows.length < batchSize) break;
  }
}

export async function backupD1ToR2(db, r2, actor) {
  const tblRows = (await db.prepare(
    "SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name"
  ).all()).results || [];

  const enc = new TextEncoder();
  const schema = {};
  const dataParts = [];
  let tableCount = 0;
  let totalRows = 0;

  for (const t of tblRows) {
    const name = String(t.name || '');
    if (!name) continue;
    schema[name] = t.sql || '';
    dataParts.push(enc.encode((tableCount > 0 ? ',' : '') + JSON.stringify(name) + ':[' ));
    tableCount++;

    const safeIdent = '"' + name.replace(/"/g, '""') + '"';
    let firstRow = true;
    await exportTableRows(db, safeIdent, (batch) => {
      const chunk = [];
      for (const out of batch) {
        chunk.push((firstRow ? '' : ',') + JSON.stringify(out));
        firstRow = false;
        totalRows++;
      }
      if (chunk.length) dataParts.push(enc.encode(chunk.join('')));
    });

    dataParts.push(enc.encode(']'));
  }

  const nowMs = Date.now();
  const vn = new Date(nowMs + 7 * 3600e3);
  const pad = n => String(n).padStart(2, '0');
  const stamp = `${vn.getUTCFullYear()}${pad(vn.getUTCMonth() + 1)}${pad(vn.getUTCDate())}_${pad(vn.getUTCHours())}${pad(vn.getUTCMinutes())}${pad(vn.getUTCSeconds())}`;
  const key = `backups/d1_backup_${stamp}.json.gz`;

  const header =
    '{"format":"vn-ns-d1-backup-v1"' +
    ',"created_at":' + JSON.stringify(nowMs) +
    ',"actor":' + JSON.stringify(String(actor || '')) +
    ',"table_count":' + JSON.stringify(tableCount) +
    ',"total_rows":' + JSON.stringify(totalRows) +
    ',"schema":' + JSON.stringify(schema) +
    ',"data":{';
  const rawBlob = new Blob([enc.encode(header), ...dataParts, enc.encode('}}')], {
    type: 'application/json; charset=utf-8'
  });
  const gzBytes = new Uint8Array(
    await new Response(rawBlob.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()
  );

  await r2.put(key, gzBytes, {
    httpMetadata: { contentType: 'application/gzip' },
    customMetadata: {
      actor: String(actor || ''),
      table_count: String(tableCount),
      total_rows: String(totalRows),
      raw_size: String(rawBlob.size)
    }
  });

  return {
    key,
    size: gzBytes.byteLength,
    raw_size: rawBlob.size,
    table_count: tableCount,
    total_rows: totalRows,
    created_at: nowMs
  };
}

async function listR2Backups(r2) {
  if (!r2 || typeof r2.list !== 'function') return [];
  const objs = [];
  let cursor;
  let guard = 0;
  do {
    const res = await r2.list({ prefix: 'backups/', limit: 1000, cursor });
    if (res && Array.isArray(res.objects)) objs.push(...res.objects);
    cursor = res && res.truncated ? res.cursor : undefined;
  } while (cursor && ++guard < 20);
  return objs
    .slice()
    .sort((a, b) => new Date(b.uploaded || 0).getTime() - new Date(a.uploaded || 0).getTime())
    .slice(0, 20)
    .map(o => ({
      key: o.key,
      name: String(o.key || '').replace(/^backups\//, ''),
      size: Number(o.size) || 0,
      uploaded: o.uploaded ? new Date(o.uploaded).getTime() : 0
    }));
}

async function r2PrefixBytes(r2, prefix) {
  if (!r2 || typeof r2.list !== 'function') return 0;
  let total = 0;
  let cursor;
  do {
    const res = await r2.list({ prefix, limit: 1000, cursor });
    for (const o of (res && res.objects) || []) total += Number(o.size) || 0;
    cursor = res && res.truncated ? res.cursor : undefined;
  } while (cursor);
  return total;
}

export async function collectR2Stats(db, r2) {
  const q = async (sql) => (await db.prepare(sql).first().catch(() => null)) || {};
  const [kho, anh, gt, vb, tb, tdCv, tdAnh, r2Kho, r2Anh, r2Gt, r2Vb, r2Tb, r2TdCv, r2TdAnh] = await Promise.all([
    q("SELECT SUM(CASE WHEN data IS NOT NULL AND data != '' THEN 1 ELSE 0 END) AS d1_n, SUM(CASE WHEN data IS NULL OR data = '' THEN 1 ELSE 0 END) AS r2_n, COALESCE(SUM(CASE WHEN data IS NOT NULL AND data != '' THEN LENGTH(data) ELSE 0 END), 0) AS d1_b FROM kho_file"),
    q("SELECT SUM(CASE WHEN data IS NOT NULL AND data != '' THEN 1 ELSE 0 END) AS d1_n, SUM(CASE WHEN data IS NULL OR data = '' THEN 1 ELSE 0 END) AS r2_n, COALESCE(SUM(CASE WHEN data IS NOT NULL AND data != '' THEN LENGTH(data) ELSE 0 END), 0) AS d1_b FROM anh"),
    q("SELECT SUM(CASE WHEN v IS NOT NULL AND v != '' THEN 1 ELSE 0 END) AS d1_n, SUM(CASE WHEN v IS NULL OR v = '' THEN 1 ELSE 0 END) AS r2_n, COALESCE(SUM(CASE WHEN v IS NOT NULL AND v != '' THEN LENGTH(v) ELSE 0 END), 0) AS d1_b FROM gt_anh"),
    q("SELECT SUM(CASE WHEN n >= 0 THEN 1 ELSE 0 END) AS d1_n, SUM(CASE WHEN n = -1 THEN 1 ELSE 0 END) AS r2_n, COALESCE((SELECT SUM(LENGTH(v)) FROM vb_part), 0) AS d1_b FROM vb_file"),
    q("SELECT SUM(CASE WHEN anh IS NOT NULL AND anh != '' AND anh != 'r2' THEN 1 ELSE 0 END) AS d1_n, SUM(CASE WHEN anh = 'r2' THEN 1 ELSE 0 END) AS r2_n, COALESCE(SUM(CASE WHEN anh IS NOT NULL AND anh != '' AND anh != 'r2' THEN LENGTH(anh) ELSE 0 END), 0) AS d1_b FROM tb"),
    q("SELECT SUM(CASE WHEN cv_parts > 0 THEN 1 ELSE 0 END) AS d1_n, SUM(CASE WHEN cv_parts = -1 THEN 1 ELSE 0 END) AS r2_n, COALESCE((SELECT SUM(LENGTH(data)) FROM td_cv_part), 0) AS d1_b FROM td_ho_so"),
    q("SELECT SUM(CASE WHEN v IS NOT NULL AND v != '' THEN 1 ELSE 0 END) AS d1_n, SUM(CASE WHEN v IS NULL OR v = '' THEN 1 ELSE 0 END) AS r2_n, COALESCE(SUM(CASE WHEN v IS NOT NULL AND v != '' THEN LENGTH(v) ELSE 0 END), 0) AS d1_b FROM td_anh"),
    r2PrefixBytes(r2, 'kho/'),
    r2PrefixBytes(r2, 'anh/'),
    r2PrefixBytes(r2, 'gt/'),
    r2PrefixBytes(r2, 'vb/'),
    r2PrefixBytes(r2, 'tb/'),
    r2PrefixBytes(r2, 'td_cv/'),
    r2PrefixBytes(r2, 'td_anh/')
  ]);

  const items = [
    { key: 'kho_file', label: 'Kho tài liệu nhân sự (kho_file)', d1_n: Number(kho.d1_n) || 0, r2_n: Number(kho.r2_n) || 0, d1_b: Number(kho.d1_b) || 0, r2_b: r2Kho },
    { key: 'anh', label: 'Ảnh đại diện nhân viên (anh)', d1_n: Number(anh.d1_n) || 0, r2_n: Number(anh.r2_n) || 0, d1_b: Number(anh.d1_b) || 0, r2_b: r2Anh },
    { key: 'gt_anh', label: 'Ảnh giải trình chấm công (gt_anh)', d1_n: Number(gt.d1_n) || 0, r2_n: Number(gt.r2_n) || 0, d1_b: Number(gt.d1_b) || 0, r2_b: r2Gt },
    { key: 'vb_file', label: 'Văn bản công ty (vb_file / vb_part)', d1_n: Number(vb.d1_n) || 0, r2_n: Number(vb.r2_n) || 0, d1_b: Number(vb.d1_b) || 0, r2_b: r2Vb },
    { key: 'tb', label: 'Ảnh thông báo nội bộ (tb)', d1_n: Number(tb.d1_n) || 0, r2_n: Number(tb.r2_n) || 0, d1_b: Number(tb.d1_b) || 0, r2_b: r2Tb },
    { key: 'td_cv', label: 'CV ứng viên tuyển dụng (td_cv_part)', d1_n: Number(tdCv.d1_n) || 0, r2_n: Number(tdCv.r2_n) || 0, d1_b: Number(tdCv.d1_b) || 0, r2_b: r2TdCv },
    { key: 'td_anh', label: 'Ảnh chia sẻ cổng tuyển dụng (td_anh)', d1_n: Number(tdAnh.d1_n) || 0, r2_n: Number(tdAnh.r2_n) || 0, d1_b: Number(tdAnh.d1_b) || 0, r2_b: r2TdAnh }
  ];
  const total_d1_n = items.reduce((s, x) => s + x.d1_n, 0);
  const total_r2_n = items.reduce((s, x) => s + x.r2_n, 0);
  const total_d1_b = items.reduce((s, x) => s + x.d1_b, 0);
  const total_r2_b = items.reduce((s, x) => s + x.r2_b, 0);
  return { items, total_d1_n, total_r2_n, total_d1_b, total_r2_b };
}

export async function migrateBatchToR2(db, r2, loai, limit) {
  const order = loai === 'all' ? ['kho_file', 'anh', 'gt_anh', 'vb_file', 'tb', 'td_cv', 'td_anh'] : [loai];
  let moved = 0;
  let bytes = 0;
  const errors = [];

  for (const kind of order) {
    if (moved >= limit) break;
    const take = limit - moved;

    if (kind === 'kho_file') {
      const rows = (await db.prepare("SELECT id, loai, data FROM kho_file WHERE data IS NOT NULL AND data != '' LIMIT ?").bind(take).all()).results || [];
      for (const r of rows) {
        try {
          const bin = b64ToBytes(r.data);
          await r2.put('kho/' + r.id, bin, { httpMetadata: { contentType: r.loai || 'application/octet-stream' } });
          await db.prepare("UPDATE kho_file SET data = '' WHERE id = ?").bind(r.id).run();
          moved++; bytes += bin.length;
        } catch (e) { errors.push('kho/' + r.id + ': ' + e.message); }
      }
    } else if (kind === 'anh') {
      const rows = (await db.prepare("SELECT ma, data FROM anh WHERE data IS NOT NULL AND data != '' LIMIT ?").bind(take).all()).results || [];
      for (const r of rows) {
        try {
          const bin = b64ToBytes(r.data);
          await r2.put('anh/' + r.ma, bin, { httpMetadata: { contentType: 'image/jpeg' } });
          await db.prepare("UPDATE anh SET data = '' WHERE ma = ?").bind(r.ma).run();
          moved++; bytes += bin.length;
        } catch (e) { errors.push('anh/' + r.ma + ': ' + e.message); }
      }
    } else if (kind === 'gt_anh') {
      const rows = (await db.prepare("SELECT so, i, loai, v FROM gt_anh WHERE v IS NOT NULL AND v != '' LIMIT ?").bind(take).all()).results || [];
      for (const r of rows) {
        try {
          const bin = b64ToBytes(r.v);
          await r2.put('gt/' + r.so + '/' + r.i, bin, { httpMetadata: { contentType: r.loai || 'image/jpeg' } });
          await db.prepare("UPDATE gt_anh SET v = '' WHERE so = ? AND i = ?").bind(r.so, r.i).run();
          moved++; bytes += bin.length;
        } catch (e) { errors.push('gt/' + r.so + '/' + r.i + ': ' + e.message); }
      }
    } else if (kind === 'vb_file') {
      const rows = (await db.prepare("SELECT id, loai, n FROM vb_file WHERE n >= 0 LIMIT ?").bind(Math.min(take, 5)).all()).results || [];
      for (const f of rows) {
        try {
          const ps = (await db.prepare('SELECT i, v FROM vb_part WHERE id = ? ORDER BY i').bind(f.id).all()).results || [];
          if (ps.length !== f.n) continue; // skip incomplete upload
          const bin = b64ToBytes(ps.map(x => x.v).join(''));
          await r2.put('vb/' + f.id, bin, { httpMetadata: { contentType: f.loai || 'application/octet-stream' } });
          await db.batch([
            db.prepare('DELETE FROM vb_part WHERE id = ?').bind(f.id),
            db.prepare('UPDATE vb_file SET n = -1, size = ? WHERE id = ?').bind(bin.length, f.id)
          ]);
          moved++; bytes += bin.length;
        } catch (e) { errors.push('vb/' + f.id + ': ' + e.message); }
      }
    } else if (kind === 'tb') {
      const rows = (await db.prepare("SELECT id, anh FROM tb WHERE anh IS NOT NULL AND anh != '' AND anh != 'r2' LIMIT ?").bind(take).all()).results || [];
      for (const r of rows) {
        try {
          const m = /^data:(image\/[\w+.-]+);base64,(.*)$/.exec(r.anh || '');
          if (!m) { await db.prepare('UPDATE tb SET anh = NULL WHERE id = ?').bind(r.id).run(); continue; }
          const bin = b64ToBytes(m[2]);
          await r2.put('tb/' + r.id, bin, { httpMetadata: { contentType: m[1] } });
          await db.prepare("UPDATE tb SET anh = 'r2' WHERE id = ?").bind(r.id).run();
          moved++; bytes += bin.length;
        } catch (e) { errors.push('tb/' + r.id + ': ' + e.message); }
      }
    } else if (kind === 'td_cv') {
      const rows = (await db.prepare('SELECT ma, cv_loai FROM td_ho_so WHERE cv_parts > 0 LIMIT ?').bind(Math.min(take, 5)).all()).results || [];
      for (const h of rows) {
        try {
          const ps = (await db.prepare('SELECT data FROM td_cv_part WHERE ma = ? ORDER BY i').bind(h.ma).all()).results || [];
          const bufs = ps.map(x => new Uint8Array(x.data));
          const total = bufs.reduce((s, x) => s + x.length, 0);
          const out = new Uint8Array(total);
          let off = 0;
          for (const b of bufs) { out.set(b, off); off += b.length; }
          await r2.put('td_cv/' + h.ma, out, { httpMetadata: { contentType: h.cv_loai || 'application/pdf' } });
          await db.batch([
            db.prepare('DELETE FROM td_cv_part WHERE ma = ?').bind(h.ma),
            db.prepare('UPDATE td_ho_so SET cv_parts = -1 WHERE ma = ?').bind(h.ma)
          ]);
          moved++; bytes += out.length;
        } catch (e) { errors.push('td_cv/' + h.ma + ': ' + e.message); }
      }
    } else if (kind === 'td_anh') {
      const rows = (await db.prepare("SELECT tok, v FROM td_anh WHERE v IS NOT NULL AND v != '' LIMIT ?").bind(take).all()).results || [];
      for (const r of rows) {
        try {
          const bin = b64ToBytes(r.v);
          await r2.put('td_anh/' + r.tok, bin, { httpMetadata: { contentType: 'image/jpeg' } });
          await db.prepare("UPDATE td_anh SET v = '' WHERE tok = ?").bind(r.tok).run();
          moved++; bytes += bin.length;
        } catch (e) { errors.push('td_anh/' + r.tok + ': ' + e.message); }
      }
    }
  }

  return { moved, bytes, errors };
}
