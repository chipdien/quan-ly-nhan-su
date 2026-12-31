// Per-department schedule lock by period key (isolated in ban-day-du/src/ext/)

const VN_MS = 7 * 3600e3;

export const LC_LOCK_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ext_lc_dept_lock (
    unit_id TEXT NOT NULL,
    ky_key TEXT NOT NULL,
    dept TEXT NOT NULL,
    locked_by TEXT NOT NULL,
    locked_at TEXT NOT NULL,
    note TEXT DEFAULT '',
    PRIMARY KEY (unit_id, ky_key, dept)
  )`,
  `CREATE INDEX IF NOT EXISTS ext_lc_dept_lock_uk ON ext_lc_dept_lock (unit_id, ky_key)`
];

export async function lcLockEnsureSchema(db) {
  await db.batch(LC_LOCK_SCHEMA.map(s => db.prepare(s)));
}

function vnNowStr(nowMs) {
  const d = new Date((nowMs || Date.now()) + VN_MS);
  const p = n => (n < 10 ? '0' : '') + n;
  return p(d.getUTCDate()) + '/' + p(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear() +
    ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':' + p(d.getUTCSeconds());
}

export function lcIsoToKyKey(kyMode, iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return '';
  if (kyMode === 'ngay') return iso;
  if (kyMode === 'thang') return iso.slice(0, 7) + '-01';
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const d = Number(iso.slice(8, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay();
  const mon = new Date(dt.getTime() - ((dow + 6) % 7) * 86400000);
  const p = n => (n < 10 ? '0' : '') + n;
  return mon.getUTCFullYear() + '-' + p(mon.getUTCMonth() + 1) + '-' + p(mon.getUTCDate());
}

function canManageLocks(QS) {
  if (!QS || QS.none) return false;
  return !!(QS.sys || QS.can(['tlsx']));
}

export async function lcLockFetch(req, env, url, helpers) {
  const p = url.pathname;
  const db = env.DB;
  const { json, bad } = helpers;

  // Enforce per-department period locks on POST /api/qt/xep-ca
  if (p === '/api/qt/xep-ca' && req.method === 'POST') {
    let body;
    try {
      body = await req.clone().json();
    } catch {
      return null;
    }
    const k = String((body && body.k) || '');
    if (!/^unit:[A-Za-z0-9._-]{1,80}$/.test(k) || !body || !Array.isArray(body.items) || !body.items.length) {
      return null;
    }
    const unitId = k.slice(5);
    await helpers.ensureSchema(db);
    const lockRes = await db.prepare('SELECT ky_key, dept FROM ext_lc_dept_lock WHERE unit_id = ?').bind(unitId).all();
    const lockRows = (lockRes && lockRes.results) || [];
    if (!lockRows.length) return null;

    const lockedSet = new Set(lockRows.map(r => r.ky_key + '|' + r.dept));
    const U = await helpers.qtUser(db, req);
    if (!U) return null;
    const L0 = await helpers.xcLoad(db, k);
    if (!L0 || L0.loi || !L0.u) return null;

    const kyMode = (L0.u.lich && L0.u.lich.cfg && L0.u.lich.cfg.ky) || 'tuan';
    const empDept = {};
    for (const e of (L0.u.data && L0.u.data.NV) || []) {
      if (e && e['Mã NV']) empDept[String(e['Mã NV'])] = String(e['Phòng ban'] || '');
    }

    for (const it of body.items) {
      if (!it || !it.id || !it.iso) continue;
      const dept = empDept[String(it.id)] || '';
      if (!dept) continue;
      const kyKey = lcIsoToKyKey(kyMode, String(it.iso));
      if (kyKey && lockedSet.has(kyKey + '|' + dept)) {
        return bad('Phòng ban "' + dept + '" đã khóa lịch kỳ ' + kyKey + ' – nhờ nhân sự mở khóa phòng ban trước khi sửa.', 403);
      }
    }
    return null;
  }

  if (!p.startsWith('/api/ext/lc-lock/')) return null;

  await helpers.ensureSchema(db);
  const demo = helpers.isDemo && helpers.isDemo(env, url);
  if (demo) return bad('Khóa lịch theo phòng ban chỉ dùng trên máy chủ chính thức.', 403);

  const U = await helpers.qtUser(db, req);
  if (!U) return bad('Chưa đăng nhập quản trị.', 401);
  const QS = await helpers.qtScope(db, U);
  if (!QS || QS.none) return bad('Tài khoản chưa được gán vai trò.', 403);

  if (p === '/api/ext/lc-lock/list' && req.method === 'GET') {
    let unitId = String(url.searchParams.get('unit_id') || '').trim();
    const kyKey = String(url.searchParams.get('ky_key') || '').trim();
    if (!unitId) {
      const uRows = (await db.prepare("SELECT k FROM qt_kv WHERE k LIKE 'unit:%' ORDER BY k").all()).results || [];
      for (const ur of uRows) {
        const cand = String(ur.k || '').slice(5);
        if (cand && QS.unitOk(cand)) { unitId = cand; break; }
      }
    }
    if (!/^[A-Za-z0-9._-]{1,80}$/.test(unitId)) return bad('Thiếu mã công ty.');
    if (!QS.unitOk(unitId)) return bad('Tài khoản không được giao công ty này.', 403);

    const rows = kyKey
      ? (await db.prepare('SELECT unit_id, ky_key, dept, locked_by, locked_at, note FROM ext_lc_dept_lock WHERE unit_id = ? AND ky_key = ? ORDER BY dept').bind(unitId, kyKey).all()).results
      : (await db.prepare('SELECT unit_id, ky_key, dept, locked_by, locked_at, note FROM ext_lc_dept_lock WHERE unit_id = ? ORDER BY ky_key DESC, dept').bind(unitId).all()).results;

    return json({
      ok: true,
      unit_id: unitId,
      locks: rows || [],
      can_manage: canManageLocks(QS)
    });
  }

  if (p === '/api/ext/lc-lock/toggle' && req.method === 'POST') {
    if (!canManageLocks(QS)) return bad('Tài khoản không có quyền khóa/mở khóa lịch phòng ban.', 403);
    let body;
    try {
      body = await req.json();
    } catch {
      return bad('Dữ liệu gửi lên không hợp lệ.');
    }
    const unitId = String((body && body.unit_id) || '').trim();
    const kyKey = String((body && body.ky_key) || '').trim();
    const dept = String((body && body.dept) || '').trim();
    const lock = !!(body && body.lock);
    const note = String((body && body.note) || '').trim().slice(0, 160);

    if (!/^[A-Za-z0-9._-]{1,80}$/.test(unitId)) return bad('Thiếu mã công ty.');
    if (!QS.unitOk(unitId)) return bad('Tài khoản không được giao công ty này.', 403);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(kyKey)) return bad('Mã kỳ không hợp lệ.');
    if (!dept || dept.length > 120) return bad('Thiếu tên phòng ban.');

    const nowStr = vnNowStr(Date.now());
    const actor = String(U.ten || U.tk || U.id || 'Quản trị');

    if (lock) {
      await db.prepare(
        `INSERT INTO ext_lc_dept_lock (unit_id, ky_key, dept, locked_by, locked_at, note)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(unit_id, ky_key, dept) DO UPDATE SET
           locked_by = excluded.locked_by,
           locked_at = excluded.locked_at,
           note = excluded.note`
      ).bind(unitId, kyKey, dept, actor, nowStr, note).run();
      await helpers.qtLog(db, U, 'khóa lịch phòng ban', 'unit:' + unitId, dept + ' · kỳ ' + kyKey + (note ? ' (' + note + ')' : ''));
    } else {
      await db.prepare('DELETE FROM ext_lc_dept_lock WHERE unit_id = ? AND ky_key = ? AND dept = ?')
        .bind(unitId, kyKey, dept).run();
      await helpers.qtLog(db, U, 'mở khóa lịch phòng ban', 'unit:' + unitId, dept + ' · kỳ ' + kyKey + (note ? ' (' + note + ')' : ''));
    }

    return json({ ok: true, lock: lock, unit_id: unitId, ky_key: kyKey, dept: dept });
  }

  return null;
}
