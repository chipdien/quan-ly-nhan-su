// One-time PIN activation for /tram kiosk terminal (isolated in ban-day-du/src/ext/)

export const TRAM_PIN_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ext_tram_pin (
    id TEXT PRIMARY KEY,
    pin_hash TEXT NOT NULL,
    pin_hint TEXT DEFAULT '',
    chi_nhanh TEXT DEFAULT '',
    tao_boi TEXT NOT NULL,
    tao_at INTEGER NOT NULL,
    het_han_at INTEGER NOT NULL,
    dung_at INTEGER,
    dung_ip TEXT DEFAULT '',
    dung_may TEXT DEFAULT ''
  )`,
  `CREATE INDEX IF NOT EXISTS ext_tram_pin_hash ON ext_tram_pin (pin_hash)`,
  `CREATE INDEX IF NOT EXISTS ext_tram_pin_tao ON ext_tram_pin (tao_at DESC)`,
  `CREATE TABLE IF NOT EXISTS ext_tram_fail (
    k TEXT PRIMARY KEY,
    fail INTEGER DEFAULT 0,
    lock_until INTEGER DEFAULT 0
  )`
];

export async function tramEnsureSchema(db) {
  await db.batch(TRAM_PIN_SCHEMA.map(s => db.prepare(s)));
}

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(str)));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function cleanStr(v, maxLen = 120) {
  return String(v == null ? '' : v).trim().slice(0, maxLen);
}

function gen6DigitPin() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(arr[0] % 1000000).padStart(6, '0');
}

function shortUA(ua) {
  return String(ua || '').slice(0, 120);
}

export async function tramPinFetch(req, env, url, helpers) {
  const p = url.pathname;
  if (!p.startsWith('/api/ext/tram-pin')) return null;

  const db = env.DB;
  await helpers.ensureSchema(db);
  const { json, bad } = helpers;
  if (helpers.isDemo(env, url)) return bad('Tính năng mã PIN trạm chưa bật ở bản dùng thử.', 403);

  const now = Date.now();

  // 1. Public activation endpoint on /tram using one-time PIN
  if (p === '/api/ext/tram-pin/activate' && req.method === 'POST') {
    const ip = req.headers.get('cf-connecting-ip') || '';
    const failKey = ip || req.may || 'unknown';
    const failRow = await db.prepare('SELECT fail, lock_until FROM ext_tram_fail WHERE k = ?').bind(failKey).first();
    if (failRow && failRow.lock_until && Number(failRow.lock_until) > now) {
      const mins = Math.max(1, Math.ceil((Number(failRow.lock_until) - now) / 60000));
      return bad(`Nhập sai quá nhiều lần. Vui lòng thử lại sau ${mins} phút.`, 429);
    }

    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const pin = String(body.pin || '').replace(/\s+/g, '');
    if (!/^\d{6,8}$/.test(pin)) return bad('Mã PIN phải gồm 6 chữ số.');

    const hash = await sha256Hex('tram_pin_v1:' + pin);
    const legacyHash = await sha256Hex(pin);
    const row = await db.prepare(
      'SELECT * FROM ext_tram_pin WHERE (pin_hash = ? OR pin_hash = ?) AND dung_at IS NULL AND het_han_at > ? LIMIT 1'
    ).bind(hash, legacyHash, now).first();

    if (!row) {
      const failRowUpd = await db.prepare(
        `INSERT INTO ext_tram_fail (k, fail, lock_until) VALUES (?, 1, 0)
         ON CONFLICT(k) DO UPDATE SET
           fail = CASE WHEN ext_tram_fail.fail + 1 >= 5 THEN 0 ELSE ext_tram_fail.fail + 1 END,
           lock_until = CASE WHEN ext_tram_fail.fail + 1 >= 5 THEN ? ELSE ext_tram_fail.lock_until END
         RETURNING fail, lock_until`
      ).bind(failKey, now + 15 * 60e3).first();
      void failRowUpd;
      return bad('Mã PIN không đúng, đã được sử dụng hoặc đã hết hạn.', 401);
    }

    // Atomic single-use claim
    const claim = await db.prepare(
      'UPDATE ext_tram_pin SET dung_at = ?, dung_ip = ?, dung_may = ? WHERE id = ? AND dung_at IS NULL'
    ).bind(now, ip, req.may || '', row.id).run();
    if (claim && claim.meta && claim.meta.changes === 0) {
      return bad('Mã PIN này vừa được sử dụng ở thiết bị khác.', 409);
    }

    if (failRow) {
      await db.prepare('DELETE FROM ext_tram_fail WHERE k = ?').bind(failKey).run();
    }

    // Issue tram session cookie matching worker.js COOKIE.tram = 'qtt_tram', AGE.tram = 365d
    const rawTok = helpers.randHex ? helpers.randHex(32) : (await sha256Hex(crypto.randomUUID() + now)).slice(0, 64);
    const tokHash = await sha256Hex(rawTok);
    await db.prepare(
      'INSERT INTO phien (tok, vai, ma, created, last, tb, may) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(tokHash, 'tram', null, now, now, shortUA(req.headers.get('user-agent')), req.may || null).run();

    // Update branch name on ip_vp if IP is present and chi_nhanh was specified
    const dd = cleanStr(body.dd || row.chi_nhanh || '', 60);
    if (ip && dd) {
      try {
        const ipRow = await db.prepare('SELECT ip FROM ip_vp WHERE ip = ?').bind(ip).first();
        if (!ipRow) {
          await db.prepare("INSERT INTO ip_vp (ip, nguon, first, last, dd) VALUES (?, 'tram', ?, ?, ?)").bind(ip, now, now, dd).run();
        } else {
          await db.prepare('UPDATE ip_vp SET last = ?, dd = ? WHERE ip = ?').bind(now, dd, ip).run();
        }
      } catch { }
    }

    await helpers.qtLog(db, { ma: 'tram', ten: dd || 'Máy trạm' }, 'kích hoạt trạm bằng PIN 1 lần', row.id, `${row.chi_nhanh || 'Chi nhánh'} · IP ${ip || 'n/a'}`);
    const cookie = 'qtt_tram=' + encodeURIComponent(rawTok) + '; Path=/; Max-Age=' + (365 * 864e2) + '; HttpOnly; Secure; SameSite=Lax';
    return new Response(JSON.stringify({ ok: true, chi_nhanh: row.chi_nhanh || '' }), {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'set-cookie': cookie,
        'cache-control': 'no-store'
      }
    });
  }

  // 2. Admin routes (/quan-tri)
  const U = await helpers.qtUser(db, req);
  if (!U) return bad('Phiên đăng nhập trang quản trị đã hết.', 401);
  const QS = await helpers.qtScope(db, U);
  if (!QS.sys && !QS.w) return bad('Chỉ quản trị viên mới được tạo/quản lý mã PIN máy trạm.', 403);

  if (p === '/api/ext/tram-pins' && req.method === 'GET') {
    const rows = (await db.prepare(
      'SELECT id, pin_hint, chi_nhanh, tao_boi, tao_at, het_han_at, dung_at, dung_ip FROM ext_tram_pin ORDER BY tao_at DESC LIMIT 20'
    ).all()).results;
    return json({ ok: true, items: rows });
  }

  if (p === '/api/ext/tram-pin/create' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const chiNhanh = cleanStr(body.chi_nhanh || '', 80);
    const ttlH = Math.max(1, Math.min(168, Number(body.ttl_hours) || 24));
    const pin = gen6DigitPin();
    const hash = await sha256Hex('tram_pin_v1:' + pin);
    const id = 'tpin_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    const hetHan = now + ttlH * 3600e3;
    const hint = pin.slice(0, 2) + '••••';
    const actor = U.user || U.nv || 'admin';

    await db.prepare(
      'INSERT INTO ext_tram_pin (id, pin_hash, pin_hint, chi_nhanh, tao_boi, tao_at, het_han_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(id, hash, hint, chiNhanh, actor, now, hetHan).run();

    await helpers.qtLog(db, U, 'tạo mã PIN trạm 1 lần', chiNhanh || id, `Hiệu lực ${ttlH} giờ`);
    return json({ ok: true, id, pin, pin_hint: hint, chi_nhanh: chiNhanh, het_han_at: hetHan });
  }

  if (p === '/api/ext/tram-pin/revoke' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const id = cleanStr(body.id || '', 60);
    if (!id) return bad('Thiếu id.');
    await db.prepare('DELETE FROM ext_tram_pin WHERE id = ? AND dung_at IS NULL').bind(id).run();
    await helpers.qtLog(db, U, 'hủy mã PIN trạm 1 lần', id, 'ok');
    return json({ ok: true });
  }

  return null;
}
