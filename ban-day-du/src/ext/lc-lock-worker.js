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
    notified_at TEXT DEFAULT '',
    notified_by TEXT DEFAULT '',
    PRIMARY KEY (unit_id, ky_key, dept)
  )`,
  `CREATE INDEX IF NOT EXISTS ext_lc_dept_lock_uk ON ext_lc_dept_lock (unit_id, ky_key)`
];

const LC_LOCK_MIGRATE = [
  `ALTER TABLE ext_lc_dept_lock ADD COLUMN notified_at TEXT DEFAULT ''`,
  `ALTER TABLE ext_lc_dept_lock ADD COLUMN notified_by TEXT DEFAULT ''`
];

export async function lcLockEnsureSchema(db) {
  await db.batch(LC_LOCK_SCHEMA.map(s => db.prepare(s)));
  for (const sql of LC_LOCK_MIGRATE) {
    try {
      await db.prepare(sql).run();
    } catch (e) {
      if (!/duplicate column/i.test(String(e && e.message))) throw e;
    }
  }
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

export function lcKyRange(kyMode, kyKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(kyKey || ''))) return null;
  if (kyMode === 'ngay') return { a: kyKey, b: kyKey };
  if (kyMode === 'thang') {
    const y = Number(kyKey.slice(0, 4));
    const m = Number(kyKey.slice(5, 7));
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const p = n => (n < 10 ? '0' : '') + n;
    return { a: kyKey.slice(0, 7) + '-01', b: kyKey.slice(0, 7) + '-' + p(last) };
  }
  const y = Number(kyKey.slice(0, 4));
  const m = Number(kyKey.slice(5, 7));
  const d = Number(kyKey.slice(8, 10));
  const end = new Date(Date.UTC(y, m - 1, d) + 6 * 86400000);
  const p = n => (n < 10 ? '0' : '') + n;
  return { a: kyKey, b: end.getUTCFullYear() + '-' + p(end.getUTCMonth() + 1) + '-' + p(end.getUTCDate()) };
}

function vpDayKind(sh, iso) {
  if (!sh) return 'o';
  const dow = new Date(iso + 'T00:00:00Z').getUTCDay();
  const k = (sh.days && sh.days[dow]) || 'o';
  if (k !== 'a') return k;
  if (!sh.alt) return 'f';
  const mIso = lcIsoToKyKey('tuan', iso);
  const mAlt = lcIsoToKyKey('tuan', String(sh.alt).slice(0, 10));
  if (!mIso || !mAlt) return 'f';
  const w = Math.round((Date.parse(mIso) - Date.parse(mAlt)) / 604800000);
  return ((w % 2) + 2) % 2 === 0 ? 'f' : 'o';
}

function toLichCaEntry(x) {
  return {
    id: String(x.id || '').slice(0, 10),
    ten: String(x.name || x.id || '').slice(0, 60),
    vao: String(x.inT || '').slice(0, 5),
    ra: String(x.outT || '').slice(0, 5),
    gio: 0,
    mau: x.k === 'vp' ? '#0f766e' : '#2563eb',
    som: +x.pre || 0,
    som_ngay: [],
    cn: x.cn || [],
    dow: x.dow || null
  };
}

function canManageLocks(QS) {
  if (!QS || QS.none) return false;
  return !!(QS.sys || QS.can(['tlsx']));
}

function canNotifyVp(QS) {
  if (!QS || QS.none) return false;
  return !!(QS.sys || QS.can(['tlsx', 'tlvp']));
}

async function resolveUnitId(db, QS, rawUnitId) {
  let unitId = String(rawUnitId || '').trim();
  if (!unitId) {
    const uRows = (await db.prepare("SELECT k FROM qt_kv WHERE k LIKE 'unit:%' ORDER BY k").all()).results || [];
    for (const ur of uRows) {
      const cand = String(ur.k || '').slice(5);
      if (cand && QS.unitOk(cand)) { unitId = cand; break; }
    }
  }
  return unitId;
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

  if (p === '/api/ext/lich-me' && req.method === 'GET') {
    await helpers.ensureSchema(db);
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const cfgRow = await db.prepare("SELECT v FROM cfg WHERE k = 'lich_cfg'").first();
    let LC = null;
    try { LC = cfgRow && cfgRow.v ? JSON.parse(cfgRow.v) : null; } catch { LC = null; }
    const now = Date.now();
    const vnNow = new Date(now + VN_MS);
    const t0 = vnNow.toISOString().slice(0, 10);
    const wd = vnNow.getUTCDay();
    const a = new Date(now - 62 * 864e5 + VN_MS).toISOString().slice(0, 8) + '01';
    const b = new Date(now + 75 * 864e5 + VN_MS).toISOString().slice(0, 10);
    const rows = (await db.prepare('SELECT ngay, ca, cn FROM lich WHERE ma = ? AND ngay BETWEEN ? AND ? ORDER BY ngay').bind(s.nv.ma, a, b).all()).results || [];
    const d = rows.map(r => {
      let cn = null;
      try { cn = r.cn ? JSON.parse(r.cn) : null; } catch { cn = null; }
      return { ngay: r.ngay, ca: r.ca, cn };
    });

    // Compute today's actual shift text for the Home welcome widget
    let todayCa = '';
    const todayRow = d.find(x => x.ngay === t0);
    if (todayRow && todayRow.ca) {
      if (todayRow.ca === 'N') {
        todayCa = 'Nghỉ theo lịch phân ca';
      } else if (LC && Array.isArray(LC.ca)) {
        const parts = String(todayRow.ca).split('+').map(id => {
          const c = LC.ca.find(x => x && x.id === id);
          if (c) return (c.short || c.ten || c.id) + (c.vao && c.ra ? ' ' + c.vao + '–' + c.ra : '');
          const kh = (LC.kh || []).find(x => x && x.k === id);
          return kh ? kh.ten : id;
        }).filter(Boolean);
        todayCa = parts.join(' + ') || todayRow.ca;
      } else {
        todayCa = todayRow.ca;
      }
    } else {
      const donRow = await db.prepare("SELECT loai FROM don WHERE ma = ? AND trang_thai = 'Đã duyệt' AND tu <= ? AND den >= ? LIMIT 1").bind(s.nv.ma, t0, t0).first();
      if (donRow && donRow.loai) {
        todayCa = donRow.loai;
      } else {
        const HS = helpers.hoSoOf ? await helpers.hoSoOf(db, s.nv.ma) : null;
        if (HS && HS.le && HS.le[t0]) {
          todayCa = 'Nghỉ lễ – ' + HS.le[t0];
        } else if (HS && HS.lich && HS.lich.ca && HS.lich.ca.vao) {
          const l = HS.lich;
          const ca = l.ca;
          const tuan = Array.isArray(l.tuan) && l.tuan.length ? l.tuan : [1, 2, 3, 4, 5];
          if (tuan.includes(wd)) {
            const ng = ca.ngay && ca.ngay[wd];
            const vao = ng ? ng.vao : ca.vao;
            const ra = ng ? ng.ra : ca.ra;
            todayCa = (ca.ten || 'Ca hành chính') + ' ' + vao + '–' + ra;
          } else {
            todayCa = 'Ngày nghỉ hằng tuần';
          }
        }
      }
    }

    return json({
      ok: true,
      today_ca: todayCa,
      lich: (LC && Array.isArray(LC.ca) && rows.length) ? {
        ky: LC.ky,
        mode: LC.mode,
        ca: LC.ca,
        kh: LC.kh || [],
        cn: LC.cn || [],
        can: LC.can || {},
        mo: [],
        hom_nay: t0,
        d,
        dk: []
      } : null
    });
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
    const unitId = await resolveUnitId(db, QS, url.searchParams.get('unit_id'));
    const kyKey = String(url.searchParams.get('ky_key') || '').trim();
    if (!/^[A-Za-z0-9._-]{1,80}$/.test(unitId)) return bad('Thiếu mã công ty.');
    if (!QS.unitOk(unitId)) return bad('Tài khoản không được giao công ty này.', 403);

    const rows = kyKey
      ? (await db.prepare('SELECT unit_id, ky_key, dept, locked_by, locked_at, note, notified_at, notified_by FROM ext_lc_dept_lock WHERE unit_id = ? AND ky_key = ? ORDER BY dept').bind(unitId, kyKey).all()).results
      : (await db.prepare('SELECT unit_id, ky_key, dept, locked_by, locked_at, note, notified_at, notified_by FROM ext_lc_dept_lock WHERE unit_id = ? ORDER BY ky_key DESC, dept').bind(unitId).all()).results;

    let kyMode = 'tuan';
    try {
      const L0 = await helpers.xcLoad(db, 'unit:' + unitId);
      if (L0 && L0.u && L0.u.lich && L0.u.lich.cfg && L0.u.lich.cfg.ky) {
        kyMode = String(L0.u.lich.cfg.ky);
      }
    } catch { }

    return json({
      ok: true,
      unit_id: unitId,
      ky_mode: kyMode,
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

  if (p === '/api/ext/lc-lock/notify' && req.method === 'POST') {
    if (!canManageLocks(QS)) return bad('Tài khoản không có quyền thông báo lịch phòng ban.', 403);
    let body;
    try {
      body = await req.json();
    } catch {
      return bad('Dữ liệu gửi lên không hợp lệ.');
    }
    const unitId = String((body && body.unit_id) || '').trim();
    const kyKey = String((body && body.ky_key) || '').trim();
    const dept = String((body && body.dept) || '').trim();

    if (!/^[A-Za-z0-9._-]{1,80}$/.test(unitId)) return bad('Thiếu mã công ty.');
    if (!QS.unitOk(unitId)) return bad('Tài khoản không được giao công ty này.', 403);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(kyKey)) return bad('Mã kỳ không hợp lệ.');
    if (!dept || dept.length > 120) return bad('Thiếu tên phòng ban.');

    const lk = await db.prepare('SELECT dept FROM ext_lc_dept_lock WHERE unit_id = ? AND ky_key = ? AND dept = ?')
      .bind(unitId, kyKey, dept).first();
    if (!lk) return bad('Cần khóa lịch phòng ban "' + dept + '" trước khi thông báo.');

    const L0 = await helpers.xcLoad(db, 'unit:' + unitId);
    if (!L0 || L0.loi || !L0.u) return bad((L0 && L0.loi) || 'Không tải được dữ liệu công ty.', 404);
    const u = L0.u;
    const lich = (u && u.lich) || {};
    const kyMode = (lich.cfg && lich.cfg.ky) || 'tuan';
    const range = lcKyRange(kyMode, kyKey);
    if (!range) return bad('Không xác định được khoảng ngày của kỳ.');

    const empList = [];
    for (const e of (u.data && u.data.NV) || []) {
      if (e && e['Mã NV'] && String(e['Phòng ban'] || '') === dept) {
        const join = String(e['Ngày vào làm'] || '').slice(0, 10);
        const left = String(e['Ngày nghỉ việc'] || '').slice(0, 10);
        const stTxt = String(e['Trạng thái'] || '');
        if ((join && join > range.b) || (left && left < range.a)) continue;
        if (/nghỉ việc|đã nghỉ/i.test(stTxt) && (!left || left < range.a)) continue;
        empList.push({ rawId: String(e['Mã NV']).trim(), join, left });
      }
    }
    const empIds = empList.map(x => x.rawId);
    const empUpper = empIds.map(x => x.toUpperCase()).filter(Boolean);

    const ccset = u.ccset || {};
    const deptExc = (ccset.exc && ccset.exc.dept && ccset.exc.dept[dept]) || {};
    const isSxDept = !!deptExc.sch;
    const allShifts = Array.isArray(ccset.shifts) ? ccset.shifts : [];
    const vpShiftId = (ccset.deptShift && ccset.deptShift[dept]) || ccset.def;
    const vpShift = !isSxDept
      ? (allShifts.find(x => x && x.id === vpShiftId) || allShifts.find(x => x && x.k !== 'sx') || allShifts[0] || null)
      : null;

    // Holiday map for range
    const holSet = new Set();
    const holYears = ccset.hol || {};
    for (const y of [range.a.slice(0, 4), range.b.slice(0, 4)]) {
      const days = (holYears[y] && holYears[y].days) || [];
      for (const h of days) {
        if (h && h.d && (h.k === 'le' || h.k === 'bu')) holSet.add(h.d);
      }
    }

    // Ensure cfg.lich_cfg includes employees of this department + vpShift (if administrative dept)
    const cfgRow = await db.prepare("SELECT v FROM cfg WHERE k = 'lich_cfg'").first();
    let lc = null;
    try { lc = cfgRow && cfgRow.v ? JSON.parse(cfgRow.v) : null; } catch { lc = null; }
    if (!lc || typeof lc !== 'object') {
      const ccShifts = allShifts.filter(x => x && x.k === 'sx');
      const baseShifts = ccShifts.length ? ccShifts.slice() : allShifts.slice();
      if (vpShift && vpShift.id && !baseShifts.some(x => x && x.id === vpShift.id)) {
        baseShifts.push(vpShift);
      }
      lc = {
        ky: kyMode,
        mode: (lich.cfg && lich.cfg.mode === 'nv') ? 'nv' : 'ql',
        ca: baseShifts.slice(0, 30).map(toLichCaEntry).filter(x => x.id),
        kh: [
          { k: 'N', t: 'Nghỉ theo lịch', mau: '#64748b', chinh: 1 },
          { k: 'P', t: 'Nghỉ phép năm', mau: '#0ea5e9', chinh: 1 },
          { k: 'KL', t: 'Nghỉ không lương', mau: '#ef4444', chinh: 1 }
        ],
        mo: [],
        sx: empUpper,
        cn: [],
        can: {},
        at: Date.now()
      };
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('lich_cfg', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
        .bind(JSON.stringify(lc)).run();
    } else {
      const sxSet = new Set((lc.sx || []).map(x => String(x).toUpperCase()));
      let changed = false;
      for (const ma of empUpper) {
        if (!sxSet.has(ma)) { sxSet.add(ma); changed = true; }
      }
      if (vpShift && vpShift.id && !(lc.ca || []).some(c => c && c.id === vpShift.id)) {
        lc.ca = (lc.ca || []).concat([toLichCaEntry(vpShift)]).slice(0, 30);
        changed = true;
      }
      if (changed) {
        lc.sx = Array.from(sxSet).slice(0, 2000);
        lc.at = Date.now();
        await db.prepare("INSERT INTO cfg (k, v) VALUES ('lich_cfg', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
          .bind(JSON.stringify(lc)).run();
      }
    }

    const rangeDays = [];
    for (let cur = range.a; cur <= range.b;) {
      rangeDays.push(cur);
      const y = Number(cur.slice(0, 4)), m = Number(cur.slice(5, 7)), d = Number(cur.slice(8, 10));
      const nx = new Date(Date.UTC(y, m - 1, d) + 86400000);
      const p2 = n => (n < 10 ? '0' : '') + n;
      cur = nx.getUTCFullYear() + '-' + p2(nx.getUTCMonth() + 1) + '-' + p2(nx.getUTCDate());
    }

    const dMap = lich.d || {};
    const dcnMap = lich.dcn || {};
    const stmts = [];
    let cellCount = 0;
    for (const emp of empList) {
      const rawId = emp.rawId;
      const ma = rawId.toUpperCase();
      stmts.push(
        db.prepare('DELETE FROM lich WHERE ma = ? AND ngay BETWEEN ? AND ?').bind(ma, range.a, range.b),
        db.prepare('DELETE FROM dk_ca WHERE ma = ? AND ngay BETWEEN ? AND ?').bind(ma, range.a, range.b)
      );
      const empDays = dMap[rawId] || dMap[ma] || {};
      const empCn = dcnMap[rawId] || dcnMap[ma] || {};
      for (const iso of rangeDays) {
        if ((emp.join && iso < emp.join) || (emp.left && iso > emp.left)) continue;
        let c = String(empDays[iso] || '').slice(0, 40);
        let cnStr = null;
        if (c) {
          const cnObj = empCn[iso];
          cnStr = cnObj && typeof cnObj === 'object' ? JSON.stringify(cnObj) : null;
        } else if (!isSxDept && vpShift && vpShift.id && !holSet.has(iso)) {
          const dk = vpDayKind(vpShift, iso);
          c = (dk === 'f' || dk === 'h') ? String(vpShift.id).slice(0, 40) : 'N';
        }
        if (!c) continue;
        stmts.push(
          db.prepare('INSERT INTO lich (ma, ngay, ca, ky, cn) VALUES (?, ?, ?, ?, ?) ON CONFLICT(ma, ngay) DO UPDATE SET ca = excluded.ca, ky = excluded.ky, cn = excluded.cn')
            .bind(ma, iso, c, kyKey.slice(0, 20), cnStr)
        );
        cellCount++;
      }
    }
    for (let i = 0; i < stmts.length; i += 400) {
      await db.batch(stmts.slice(i, i + 400));
    }

    const nowStr = vnNowStr(Date.now());
    const actor = String(U.ten || U.tk || U.id || 'Quản trị');
    await db.prepare('UPDATE ext_lc_dept_lock SET notified_at = ?, notified_by = ? WHERE unit_id = ? AND ky_key = ? AND dept = ?')
      .bind(nowStr, actor, unitId, kyKey, dept).run();
    await helpers.qtLog(db, U, 'thông báo lịch phòng ban', 'unit:' + unitId, dept + ' · kỳ ' + kyKey + ' (' + empIds.length + ' người, ' + cellCount + ' ô)');

    return json({ ok: true, emp_count: empIds.length, cell_count: cellCount, notified_at: nowStr, notified_by: actor });
  }

  if (p === '/api/ext/lc-lock/notify-vp' && req.method === 'POST') {
    if (!canNotifyVp(QS)) return bad('Tài khoản không có quyền thông báo lịch làm việc.', 403);
    let body;
    try {
      body = await req.json();
    } catch {
      return bad('Dữ liệu gửi lên không hợp lệ.');
    }
    const unitId = await resolveUnitId(db, QS, body && body.unit_id);
    const dept = String((body && body.dept) || '').trim();
    const ymRaw = String((body && body.ym) || '').trim();
    const nowVn = new Date(Date.now() + VN_MS);
    const ym = /^\d{4}-\d{2}$/.test(ymRaw)
      ? ymRaw
      : (nowVn.getUTCFullYear() + '-' + (nowVn.getUTCMonth() + 1 < 10 ? '0' : '') + (nowVn.getUTCMonth() + 1));

    if (!/^[A-Za-z0-9._-]{1,80}$/.test(unitId)) return bad('Thiếu mã công ty.');
    if (!QS.unitOk(unitId)) return bad('Tài khoản không được giao công ty này.', 403);
    if (!dept || dept.length > 120) return bad('Thiếu tên phòng ban.');

    const L0 = await helpers.xcLoad(db, 'unit:' + unitId);
    if (!L0 || L0.loi || !L0.u) return bad((L0 && L0.loi) || 'Không tải được dữ liệu công ty.', 404);
    const u = L0.u;
    const ccset = u.ccset || {};
    const deptExc = (ccset.exc && ccset.exc.dept && ccset.exc.dept[dept]) || {};
    if (deptExc.sch) return bad('Phòng ban "' + dept + '" thuộc khối sản xuất – vui lòng thông báo ở mục Xếp ca làm.');

    const allShifts = Array.isArray(ccset.shifts) ? ccset.shifts : [];
    const vpShiftId = (ccset.deptShift && ccset.deptShift[dept]) || ccset.def;
    const vpShift = allShifts.find(x => x && x.id === vpShiftId) || allShifts.find(x => x && x.k !== 'sx') || allShifts[0] || null;
    if (!vpShift || !vpShift.id) return bad('Chưa tìm thấy ca hành chính của phòng ban "' + dept + '".');

    const lich = (u && u.lich) || {};
    const kyMode = (lich.cfg && lich.cfg.ky) || 'tuan';
    const range = lcKyRange('thang', ym + '-01');

    const empList = [];
    for (const e of (u.data && u.data.NV) || []) {
      if (e && e['Mã NV'] && String(e['Phòng ban'] || '') === dept) {
        const join = String(e['Ngày vào làm'] || '').slice(0, 10);
        const left = String(e['Ngày nghỉ việc'] || '').slice(0, 10);
        const stTxt = String(e['Trạng thái'] || '');
        if ((join && join > range.b) || (left && left < range.a)) continue;
        if (/nghỉ việc|đã nghỉ/i.test(stTxt) && (!left || left < range.a)) continue;
        empList.push({ rawId: String(e['Mã NV']).trim(), join, left });
      }
    }
    const empUpper = empList.map(x => x.rawId.toUpperCase()).filter(Boolean);

    const holSet = new Set();
    const days = ((ccset.hol || {})[ym.slice(0, 4)] && ccset.hol[ym.slice(0, 4)].days) || [];
    for (const h of days) {
      if (h && h.d && (h.k === 'le' || h.k === 'bu')) holSet.add(h.d);
    }

    const cfgRow = await db.prepare("SELECT v FROM cfg WHERE k = 'lich_cfg'").first();
    let lc = null;
    try { lc = cfgRow && cfgRow.v ? JSON.parse(cfgRow.v) : null; } catch { lc = null; }
    if (!lc || typeof lc !== 'object') {
      const ccShifts = allShifts.filter(x => x && x.k === 'sx');
      const baseShifts = ccShifts.length ? ccShifts.slice() : allShifts.slice();
      if (!baseShifts.some(x => x && x.id === vpShift.id)) baseShifts.push(vpShift);
      lc = {
        ky: kyMode,
        mode: (lich.cfg && lich.cfg.mode === 'nv') ? 'nv' : 'ql',
        ca: baseShifts.slice(0, 30).map(toLichCaEntry).filter(x => x.id),
        kh: [
          { k: 'N', t: 'Nghỉ theo lịch', mau: '#64748b', chinh: 1 },
          { k: 'P', t: 'Nghỉ phép năm', mau: '#0ea5e9', chinh: 1 },
          { k: 'KL', t: 'Nghỉ không lương', mau: '#ef4444', chinh: 1 }
        ],
        mo: [],
        sx: empUpper,
        cn: [],
        can: {},
        at: Date.now()
      };
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('lich_cfg', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
        .bind(JSON.stringify(lc)).run();
    } else {
      const sxSet = new Set((lc.sx || []).map(x => String(x).toUpperCase()));
      let changed = false;
      for (const ma of empUpper) {
        if (!sxSet.has(ma)) { sxSet.add(ma); changed = true; }
      }
      if (!(lc.ca || []).some(c => c && c.id === vpShift.id)) {
        lc.ca = (lc.ca || []).concat([toLichCaEntry(vpShift)]).slice(0, 30);
        changed = true;
      }
      if (changed) {
        lc.sx = Array.from(sxSet).slice(0, 2000);
        lc.at = Date.now();
        await db.prepare("INSERT INTO cfg (k, v) VALUES ('lich_cfg', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
          .bind(JSON.stringify(lc)).run();
      }
    }

    const rangeDays = [];
    for (let cur = range.a; cur <= range.b;) {
      rangeDays.push(cur);
      const y = Number(cur.slice(0, 4)), m = Number(cur.slice(5, 7)), d = Number(cur.slice(8, 10));
      const nx = new Date(Date.UTC(y, m - 1, d) + 86400000);
      const p2 = n => (n < 10 ? '0' : '') + n;
      cur = nx.getUTCFullYear() + '-' + p2(nx.getUTCMonth() + 1) + '-' + p2(nx.getUTCDate());
    }

    const dMap = lich.d || {};
    const dcnMap = lich.dcn || {};
    const stmts = [];
    let cellCount = 0;
    for (const emp of empList) {
      const rawId = emp.rawId;
      const ma = rawId.toUpperCase();
      stmts.push(db.prepare('DELETE FROM lich WHERE ma = ? AND ngay BETWEEN ? AND ?').bind(ma, range.a, range.b));
      const empDays = dMap[rawId] || dMap[ma] || {};
      const empCn = dcnMap[rawId] || dcnMap[ma] || {};
      for (const iso of rangeDays) {
        if ((emp.join && iso < emp.join) || (emp.left && iso > emp.left)) continue;
        let c = String(empDays[iso] || '').slice(0, 40);
        let cnStr = null;
        if (c) {
          const cnObj = empCn[iso];
          cnStr = cnObj && typeof cnObj === 'object' ? JSON.stringify(cnObj) : null;
        } else if (!holSet.has(iso)) {
          const dk = vpDayKind(vpShift, iso);
          c = (dk === 'f' || dk === 'h') ? String(vpShift.id).slice(0, 40) : 'N';
        }
        if (!c) continue;
        const kyCell = lcIsoToKyKey(kyMode, iso);
        stmts.push(
          db.prepare('INSERT INTO lich (ma, ngay, ca, ky, cn) VALUES (?, ?, ?, ?, ?) ON CONFLICT(ma, ngay) DO UPDATE SET ca = excluded.ca, ky = excluded.ky, cn = excluded.cn')
            .bind(ma, iso, c, kyCell.slice(0, 20), cnStr)
        );
        cellCount++;
      }
    }
    for (let i = 0; i < stmts.length; i += 400) {
      await db.batch(stmts.slice(i, i + 400));
    }

    await helpers.qtLog(db, U, 'thông báo lịch văn phòng', 'unit:' + unitId, dept + ' · tháng ' + ym + ' (' + empList.length + ' người, ' + cellCount + ' ô)');
    return json({ ok: true, unit_id: unitId, dept: dept, ym: ym, emp_count: empList.length, cell_count: cellCount });
  }

  if (p === '/api/ext/lc-lock/board' && req.method === 'GET') {
    const unitId = await resolveUnitId(db, QS, url.searchParams.get('unit_id'));
    const ymRaw = String(url.searchParams.get('ym') || '').trim();
    const nowVn = new Date(Date.now() + VN_MS);
    const ym = /^\d{4}-\d{2}$/.test(ymRaw)
      ? ymRaw
      : (nowVn.getUTCFullYear() + '-' + (nowVn.getUTCMonth() + 1 < 10 ? '0' : '') + (nowVn.getUTCMonth() + 1));

    if (!/^[A-Za-z0-9._-]{1,80}$/.test(unitId)) return bad('Thiếu mã công ty.');
    if (!QS.unitOk(unitId)) return bad('Tài khoản không được giao công ty này.', 403);

    const uRows = (await db.prepare("SELECT k FROM qt_kv WHERE k LIKE 'unit:%' ORDER BY k").all()).results || [];
    const units = [];
    for (const ur of uRows) {
      const uid = String(ur.k || '').slice(5);
      if (uid && QS.unitOk(uid)) units.push({ id: uid, name: uid });
    }

    const L0 = await helpers.xcLoad(db, 'unit:' + unitId);
    if (!L0 || L0.loi || !L0.u) return bad((L0 && L0.loi) || 'Không tải được dữ liệu công ty.', 404);
    const u = L0.u;
    const ccset = u.ccset || {};
    const lich = u.lich || {};
    const kyMode = (lich.cfg && lich.cfg.ky) || 'tuan';
    const range = lcKyRange('thang', ym + '-01');

    // Shift dictionary + hours helper
    const shiftHours = sh => {
      if (!sh || !sh.inT || !sh.outT) return 0;
      const hm = t => {
        const m = /^(\d{1,2}):(\d{2})$/.exec(String(t).trim());
        return m ? (+m[1]) * 60 + (+m[2]) : null;
      };
      const a = hm(sh.inT);
      let b = hm(sh.outT);
      if (a == null || b == null) return 0;
      if (b <= a) b += 1440;
      let brk = 0;
      if (sh.bFrom && sh.bTo) {
        let ba = hm(sh.bFrom), bb = hm(sh.bTo);
        if (ba != null && bb != null) {
          if (ba < a) ba += 1440;
          if (bb <= ba) bb += 1440;
          brk = Math.max(0, Math.min(bb, b) - Math.max(ba, a));
        }
      }
      return Math.round((b - a - brk) / 60 * 100) / 100;
    };

    const shifts = {};
    for (const sh of (ccset.shifts || [])) {
      if (!sh || !sh.id) continue;
      const baseH = shiftHours(sh);
      const dayOvr = {};
      for (let dow = 0; dow <= 6; dow++) {
        const dt = sh.dayT && sh.dayT[dow];
        const dk = sh.days && sh.days[dow];
        if (dt && dt.inT && dt.outT) {
          dayOvr[dow] = { inT: dt.inT, outT: dt.outT, hours: shiftHours(dt) };
        } else if (dk === 'h') {
          const hOut = sh.bFrom || sh.outT || '';
          dayOvr[dow] = { inT: sh.inT || '', outT: hOut, hours: shiftHours({ inT: sh.inT, outT: hOut }) };
        }
      }
      shifts[sh.id] = {
        id: sh.id,
        name: sh.name || sh.id,
        inT: sh.inT || '',
        outT: sh.outT || '',
        bFrom: sh.bFrom || '',
        k: sh.k || 'vp',
        hours: baseH,
        dayOvr: dayOvr
      };
    }

    const holidays = {};
    for (const h of ((ccset.hol || {})[ym.slice(0, 4)] && ccset.hol[ym.slice(0, 4)].days) || []) {
      if (h && h.d && h.d >= range.a && h.d <= range.b && (h.k === 'le' || h.k === 'bu')) {
        holidays[h.d] = h.t || 'Nghỉ lễ';
      }
    }

    const deptLocks = {};
    const lockRows = (await db.prepare('SELECT ky_key, dept, locked_by, locked_at, notified_at, notified_by FROM ext_lc_dept_lock WHERE unit_id = ?').bind(unitId).all()).results || [];
    for (const lr of lockRows) {
      deptLocks[lr.ky_key + '|' + lr.dept] = lr;
    }
    const pubKeys = Object.keys(lich.pub || {});
    const pubSet = new Set(pubKeys);

    // Pushed lich rows in D1 for this month
    const d1Lich = {};
    const lichRows = (await db.prepare('SELECT ma, ngay, ca FROM lich WHERE ngay BETWEEN ? AND ?').bind(range.a, range.b).all()).results || [];
    for (const lr of lichRows) {
      const m = String(lr.ma || '').toUpperCase();
      if (!d1Lich[m]) d1Lich[m] = {};
      d1Lich[m][lr.ngay] = lr.ca;
    }

    // Approved leave requests in u.data.DON
    const donMap = {};
    for (const dn of (u.data && u.data.DON) || []) {
      if (!dn || dn['Trạng thái'] !== 'Đã duyệt' || !dn['Từ ngày']) continue;
      const ma = String(dn['Mã NV'] || '').trim().toUpperCase();
      const tu = String(dn['Từ ngày']).slice(0, 10);
      const den = String(dn['Đến ngày'] || dn['Từ ngày']).slice(0, 10);
      if (!ma || den < range.a || tu > range.b) continue;
      const loai = String(dn['Loại nghỉ'] || '');
      const code = /phép/i.test(loai) ? 'P' : /ốm/i.test(loai) ? 'Ô' : /thai sản/i.test(loai) ? 'TS' : /không lương/i.test(loai) ? 'KL' : /việc riêng/i.test(loai) ? 'R' : 'P';
      if (!donMap[ma]) donMap[ma] = {};
      for (let cur = tu < range.a ? range.a : tu; cur <= (den > range.b ? range.b : den);) {
        donMap[ma][cur] = code;
        const y = Number(cur.slice(0, 4)), m = Number(cur.slice(5, 7)), d = Number(cur.slice(8, 10));
        const nx = new Date(Date.UTC(y, m - 1, d) + 86400000);
        const p2 = n => (n < 10 ? '0' : '') + n;
        cur = nx.getUTCFullYear() + '-' + p2(nx.getUTCMonth() + 1) + '-' + p2(nx.getUTCDate());
      }
    }

    const rangeDays = [];
    for (let cur = range.a; cur <= range.b;) {
      rangeDays.push(cur);
      const y = Number(cur.slice(0, 4)), m = Number(cur.slice(5, 7)), d = Number(cur.slice(8, 10));
      const nx = new Date(Date.UTC(y, m - 1, d) + 86400000);
      const p2 = n => (n < 10 ? '0' : '') + n;
      cur = nx.getUTCFullYear() + '-' + p2(nx.getUTCMonth() + 1) + '-' + p2(nx.getUTCDate());
    }

    const pbScope = Array.isArray(QS.pb) && QS.pb.length ? new Set(QS.pb) : null;
    const dMap = lich.d || {};
    const allShifts = Array.isArray(ccset.shifts) ? ccset.shifts : [];
    const rows = [];

    const nonWorkCodes = new Set(['', 'N', 'L', 'P', 'KL', 'Ô', 'TS', 'R']);

    for (const e of (u.data && u.data.NV) || []) {
      const rawId = String((e && e['Mã NV']) || '').trim();
      if (!rawId) continue;
      const join = String(e['Ngày vào làm'] || '').slice(0, 10);
      const left = String(e['Ngày nghỉ việc'] || '').slice(0, 10);
      const stTxt = String(e['Trạng thái'] || '');
      if ((join && join > range.b) || (left && left < range.a)) continue;
      if (/nghỉ việc|đã nghỉ/i.test(stTxt) && (!left || left < range.a)) continue;
      const dept = String(e['Phòng ban'] || '');
      if (pbScope && !pbScope.has(dept)) continue;

      const ma = rawId.toUpperCase();
      const deptExc = (ccset.exc && ccset.exc.dept && ccset.exc.dept[dept]) || {};
      const isSxDept = !!deptExc.sch;
      const vpShiftId = (ccset.deptShift && ccset.deptShift[dept]) || ccset.def;
      const vpShift = !isSxDept
        ? (allShifts.find(x => x && x.id === vpShiftId) || allShifts.find(x => x && x.k !== 'sx') || allShifts[0] || null)
        : null;

      const empLich = dMap[rawId] || dMap[ma] || {};
      const empD1 = d1Lich[ma] || {};
      const empDon = donMap[ma] || {};
      const daysOut = {};
      let workDays = 0;

      for (const iso of rangeDays) {
        if ((join && iso < join) || (left && iso > left)) continue;
        const kyDay = iso;
        const kyWeek = lcIsoToKyKey('tuan', iso);
        const kyMonth = iso.slice(0, 7) + '-01';
        const kyCell = lcIsoToKyKey(kyMode, iso);
        const deptLockRow = deptLocks[kyCell + '|' + dept] || deptLocks[kyWeek + '|' + dept] || deptLocks[kyMonth + '|' + dept] || deptLocks[kyDay + '|' + dept] || null;
        const isPubLocked = pubSet.has(kyCell) || pubSet.has(kyWeek) || pubSet.has(kyMonth) || pubSet.has(kyDay);
        const isDeptLocked = !!(deptLockRow || isPubLocked);
        const lockInfo = deptLockRow
          ? ('Khóa phòng ban (' + deptLockRow.locked_by + ' · ' + deptLockRow.locked_at + ')' + (deptLockRow.notified_at ? ' · Đã thông báo ' + deptLockRow.notified_at : ''))
          : isPubLocked ? 'Khóa chung cả kỳ' : '';

        const rawSched = empD1[iso] || empLich[iso] || '';
        const vpFallback = (!isSxDept && vpShift && vpShift.id)
          ? ((vpDayKind(vpShift, iso) === 'f' || vpDayKind(vpShift, iso) === 'h') ? vpShift.id : 'N')
          : '';
        const meta = {
          ky: kyCell,
          lock_info: lockInfo,
          sx_ca: empLich[iso] || '',
          d1_ca: empD1[iso] || '',
          vp_ca: vpFallback,
          don_ca: empDon[iso] || '',
          hol: holidays[iso] || ''
        };

        if (holidays[iso]) {
          const schedHol = empD1[iso] || empLich[iso] || '';
          if (schedHol && !nonWorkCodes.has(schedHol)) workDays++;
          daysOut[iso] = schedHol
            ? Object.assign({ k: schedHol, locked: (empD1[iso] || isDeptLocked) ? 1 : 0, src: empD1[iso] ? 'lich' : (isDeptLocked ? 'locked' : 'draft') }, meta)
            : Object.assign({ k: 'L', locked: 1, src: 'hol' }, meta);
          continue;
        }
        if (empDon[iso]) {
          daysOut[iso] = Object.assign({ k: empDon[iso], locked: 1, src: 'don' }, meta);
          continue;
        }
        if (empD1[iso]) {
          if (!nonWorkCodes.has(empD1[iso])) workDays++;
          daysOut[iso] = Object.assign({ k: empD1[iso], locked: 1, src: 'lich' }, meta);
          continue;
        }
        if (empLich[iso]) {
          if (!nonWorkCodes.has(empLich[iso])) workDays++;
          daysOut[iso] = Object.assign({ k: empLich[iso], locked: isDeptLocked ? 1 : 0, src: isDeptLocked ? 'locked' : 'draft' }, meta);
          continue;
        }
        if (vpFallback) {
          if (vpFallback !== 'N') workDays++;
          daysOut[iso] = Object.assign({ k: vpFallback, locked: 1, src: 'vp' }, meta);
        }
      }

      if (!workDays) continue;

      rows.push({
        id: rawId,
        name: String(e['Họ và tên'] || rawId),
        dept: dept,
        role: String(e['Chức danh công việc'] || e['Chức vụ'] || ''),
        khoi: isSxDept ? 'sx' : 'vp',
        days: daysOut
      });
    }

    rows.sort((a, b) => (a.dept < b.dept ? -1 : a.dept > b.dept ? 1 : a.name < b.name ? -1 : 1));

    return json({
      ok: true,
      unit_id: unitId,
      unit_name: String(u.name || unitId),
      units: units,
      ym: ym,
      ky_mode: kyMode,
      shifts: shifts,
      holidays: holidays,
      dept_locks: deptLocks,
      pub_keys: pubKeys,
      rows: rows
    });
  }

  return null;
}
