import { timingSafeEq } from './ext-common.js';

const VIEW_AS_COOKIE = 'qtt_view_as';
const VIEW_AS_TTL_MS = 3600 * 1000;
const MA_RE = /^[A-Z0-9_-]{1,32}$/;

const enc = new TextEncoder();

function parseCookies(req) {
  const o = {};
  (req.headers.get('cookie') || '').split(/;\s*/).forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) {
      try {
        o[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1));
      } catch {
        o[p.slice(0, i)] = p.slice(i + 1);
      }
    }
  });
  return o;
}

function makeCookie(name, val, maxAge) {
  return name + '=' + encodeURIComponent(val) + '; Path=/; Max-Age=' + maxAge + '; HttpOnly; Secure; SameSite=Lax';
}

function toHex(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(s) {
  return toHex(await crypto.subtle.digest('SHA-256', enc.encode(String(s || ''))));
}

async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(String(msg))));
}

async function getSignSecret(db) {
  try {
    const row = await db.prepare("SELECT v FROM cfg WHERE k = 'qr_secret'").first();
    if (row && row.v) return row.v;
    const salt = await db.prepare("SELECT v FROM cfg WHERE k = 'ql_salt'").first();
    if (salt && salt.v) return 'va:' + salt.v;
  } catch { }
  return '';
}

function canUseViewAs(U, QS) {
  if (!U || !QS || QS.none) return false;
  return !!(QS.sys || QS.can(['nv', 'hoso', 'appnv']));
}

function parseHoSoMeta(raw) {
  if (!raw) return { uid: '', pb: '', cd: '' };
  try {
    const d = JSON.parse(raw);
    return {
      uid: d && d.uid != null ? String(d.uid).trim() : '',
      pb: d && d.pb != null ? String(d.pb).trim() : '',
      cd: d && d.cd != null ? String(d.cd).trim() : ''
    };
  } catch {
    return { uid: '', pb: '', cd: '' };
  }
}

function inPbScope(pb, scopePbs) {
  if (!scopePbs || !scopePbs.length) return true;
  if (!pb) return false;
  const target = String(pb).trim().toLowerCase();
  return scopePbs.some(p => String(p || '').trim().toLowerCase() === target);
}

async function canViewTarget(db, U, QS, ma) {
  if (!canUseViewAs(U, QS)) return false;
  if (QS.sys) return true;
  const hsRow = await db.prepare('SELECT du_lieu FROM ho_so WHERE ma = ?').bind(ma).first();
  const meta = parseHoSoMeta(hsRow && hsRow.du_lieu);
  if (QS.dv !== 'all') {
    if (!meta.uid || !QS.unitOk(meta.uid)) return false;
  }
  if (QS.pb && QS.pb.length) {
    if (!inPbScope(meta.pb, QS.pb)) return false;
  }
  return true;
}

async function verifyViewAsToken(db, req, helpers) {
  const c = parseCookies(req);
  const raw = c[VIEW_AS_COOKIE];
  if (!raw) return null;

  const parts = String(raw).split('.');
  if (parts.length !== 4) return null;
  const [ma, expStr, qtPrefix, sig] = parts;
  if (!MA_RE.test(ma) || !/^\d{13}$/.test(expStr) || !/^[0-9a-f]{16}$/.test(qtPrefix) || !/^[0-9a-f]{64}$/.test(sig)) {
    return null;
  }
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Date.now()) return null;

  const qtTok = c.qtt_qt;
  if (!qtTok) return null;
  const qtTokHash = await sha256Hex(qtTok);
  if (qtTokHash.slice(0, 16) !== qtPrefix) return null;

  const secret = await getSignSecret(db);
  if (!secret) return null;
  const expectedSig = await hmacHex(secret, ma + '.' + expStr + '.' + qtPrefix);
  if (!timingSafeEq(expectedSig, sig)) return null;

  const U = await helpers.qtUser(db, req);
  if (!U) return null;
  const QS = await helpers.qtScope(db, U);
  if (!(await canViewTarget(db, U, QS, ma))) return null;

  const nv = await db.prepare('SELECT ma, ten, active, ncc, qt, mk IS NOT NULL AS co_mk, mk_doi FROM nv WHERE ma = ?').bind(ma).first();
  if (!nv || !nv.active) return null;

  return { tok: qtTokHash, vai: 'nv', ma: nv.ma, created: Date.now(), last: Date.now(), nv, viewAs: true, admin: U };
}

export async function viewAsSession(db, req, helpers) {
  try {
    return await verifyViewAsToken(db, req, helpers);
  } catch {
    return null;
  }
}

function isAdminMutationRoute(p) {
  if (p.startsWith('/api/qt/')) return true;
  if (p.startsWith('/api/sync/')) return true;
  if (p === '/api/cong' || p.startsWith('/api/cong/')) return true;
  if (p === '/api/dang-xuat') return true;
  if (p.startsWith('/api/ext/view-as/')) return true;
  if (p === '/api/ext/hs-duyet' || p === '/api/ext/hs-tu-choi') return true;
  if (p === '/api/ext/tb-link') return true;
  if (p.startsWith('/api/ext/lc-lock/')) return true;
  if (p === '/api/ext/tram-pin' || p.startsWith('/api/ext/tram-pin/')) return true;
  if (p === '/api/ext/meet/admin/list' || p === '/api/ext/meet/restore') return true;
  return false;
}

export async function viewAsFetch(req, env, url, helpers) {
  const p = url.pathname;
  const db = env.DB;
  const { json, bad } = helpers;

  if (p === '/api/ext/view-as/status' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const va = await viewAsSession(db, req, helpers);
    if (!va) return json({ ok: true, active: false });
    return json({
      ok: true,
      active: true,
      ma: va.nv.ma,
      ten: va.nv.ten,
      admin: va.admin ? { ma: va.admin.ma, ten: va.admin.ten } : null
    });
  }

  if (p === '/api/ext/view-as/stop' && req.method === 'POST') {
    return json({ ok: true }, 200, { 'set-cookie': makeCookie(VIEW_AS_COOKIE, '', 0) });
  }

  if (p === '/api/ext/view-as/can' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    if (helpers.isDemo(env, url)) return json({ ok: true, allowed: false });
    const U = await helpers.qtUser(db, req);
    if (!U) return json({ ok: true, allowed: false });
    const QS = await helpers.qtScope(db, U);
    return json({ ok: true, allowed: canUseViewAs(U, QS) });
  }

  if (p === '/api/ext/view-as/employees' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    if (helpers.isDemo(env, url)) return bad('Chức năng Xem thử không áp dụng ở bản dùng thử.', 403);
    const U = await helpers.qtUser(db, req);
    if (!U) return bad('Phiên quản trị đã hết. Đăng nhập lại.', 401);
    const QS = await helpers.qtScope(db, U);
    if (!canUseViewAs(U, QS)) return bad('Không có quyền xem thử ứng dụng nhân viên.', 403);

    const nvRows = (await db.prepare('SELECT ma, ten, qt FROM nv WHERE active = 1 ORDER BY ma').all()).results || [];
    const hsRows = (await db.prepare('SELECT ma, du_lieu FROM ho_so').all()).results || [];
    const hsMap = {};
    for (const r of hsRows) {
      hsMap[r.ma] = parseHoSoMeta(r.du_lieu);
    }

    const list = [];
    for (const n of nvRows) {
      const meta = hsMap[n.ma] || { uid: '', pb: '', cd: '' };
      if (!QS.sys) {
        if (QS.dv !== 'all' && (!meta.uid || !QS.unitOk(meta.uid))) continue;
        if (QS.pb && QS.pb.length && !inPbScope(meta.pb, QS.pb)) continue;
      }
      list.push({
        ma: n.ma,
        ten: n.ten,
        pb: meta.pb,
        cd: meta.cd,
        uid: meta.uid,
        is_qt: !!n.qt
      });
    }
    return json({ ok: true, employees: list });
  }

  if (p === '/api/ext/view-as/start' && req.method === 'POST') {
    await helpers.ensureSchema(db);
    if (helpers.isDemo(env, url)) return bad('Chức năng Xem thử không áp dụng ở bản dùng thử.', 403);
    const U = await helpers.qtUser(db, req);
    if (!U) return bad('Phiên quản trị đã hết. Đăng nhập lại.', 401);
    const QS = await helpers.qtScope(db, U);
    if (!canUseViewAs(U, QS)) return bad('Không có quyền xem thử ứng dụng nhân viên.', 403);

    let body = {};
    try { body = await req.json(); } catch { body = {}; }
    const ma = String(body.ma || '').trim().toUpperCase();
    if (!MA_RE.test(ma)) return bad('Mã nhân viên không hợp lệ.', 400);

    const nv = await db.prepare('SELECT ma, ten, active FROM nv WHERE ma = ?').bind(ma).first();
    if (!nv || !nv.active) return bad('Nhân viên không tồn tại hoặc đã ngừng hoạt động.', 404);
    if (!(await canViewTarget(db, U, QS, ma))) return bad('Nhân viên nằm ngoài phạm vi quản lý của bạn.', 403);

    const c = parseCookies(req);
    const qtTok = c.qtt_qt;
    if (!qtTok) return bad('Không tìm thấy phiên quản trị.', 401);
    const qtPrefix = (await sha256Hex(qtTok)).slice(0, 16);
    const expStr = String(Date.now() + VIEW_AS_TTL_MS);
    const secret = await getSignSecret(db);
    const sig = await hmacHex(secret, ma + '.' + expStr + '.' + qtPrefix);
    const token = ma + '.' + expStr + '.' + qtPrefix + '.' + sig;

    await helpers.qtLog(db, U, 'view-as', ma, 'start');
    return json(
      { ok: true, ma: nv.ma, ten: nv.ten },
      200,
      { 'set-cookie': makeCookie(VIEW_AS_COOKIE, token, Math.floor(VIEW_AS_TTL_MS / 1000)) }
    );
  }

  // Read-only guard: when View-As cookie is valid, block mutating employee APIs
  if (p.startsWith('/api/') && req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS' && !isAdminMutationRoute(p)) {
    const c = parseCookies(req);
    if (c[VIEW_AS_COOKIE]) {
      await helpers.ensureSchema(db);
      const va = await viewAsSession(db, req, helpers);
      if (va) {
        return bad('Đang ở chế độ Xem thử (chỉ xem) — không thể thực hiện thao tác thay đổi dữ liệu.', 403);
      }
    }
  }

  return null;
}
