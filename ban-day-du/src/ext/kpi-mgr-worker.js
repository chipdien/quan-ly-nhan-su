// Middle Manager KPI Weekly/Stage Evaluation, Comments, Record Adjustments & Violation Deductions
import {
  kpiCalcTicketTotal,
  kpiCalcScoreByDirection,
  kpiItemUsesActual,
  kpiEvalGrade,
  kpiEvalBonus,
  kpiEvalBonusAmount,
  kpiResolveLuongHs,
  kpiResolveAttendanceRatio,
  kpiLoadChamCongStatsMonth,
  kpiRefreshAutoForTicket,
  kpiFindEmployeeUnit,
  kpiIsoWeek,
  kpiNormalizeWeek
} from './kpi-worker.js';

export const KPI_MGR_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ext_kpi_tuan_chot (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    thang TEXT NOT NULL,
    tuan TEXT NOT NULL,
    ma_nv TEXT NOT NULL,
    trang_thai TEXT DEFAULT 'mo',
    nhan_xet_ql TEXT DEFAULT '',
    nguoi_chot TEXT DEFAULT '',
    chot_at INTEGER,
    cap_nhat INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ext_kpi_tc_uniq ON ext_kpi_tuan_chot (uid, thang, tuan, ma_nv)`
];

function cleanStr(s, max) {
  return String(s == null ? '' : s).trim().slice(0, max || 300);
}

function round2(n) {
  const x = Number(n);
  return Number.isFinite(x) ? Math.round(x * 100) / 100 : 0;
}

function parseJsonSafe(s, fallback) {
  try {
    const v = JSON.parse(s);
    return v == null ? fallback : v;
  } catch {
    return fallback;
  }
}

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function monthNowVn(ts) {
  const d = new Date((Number(ts) || Date.now()) + 7 * 3600000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function clampCap(score, cap) {
  const s = Math.max(0, Number(score) || 0);
  const c = cap != null && cap !== '' ? Number(cap) : null;
  if (c != null && Number.isFinite(c) && c > 0) return round2(Math.min(s, c));
  return round2(s);
}

/**
 * Determine active subordinates managed by `me` (same logic as nguoiDuyet / /api/bo-phan in worker.js).
 */
async function getManagedSubordinates(db, meRaw) {
  const me = cleanStr(meRaw, 40).toUpperCase();
  if (!me) return { isMgr: false, subs: [], by: {} };

  const act = {};
  const nvRows = (await db.prepare('SELECT ma FROM nv WHERE active = 1').all()).results || [];
  for (const r of nvRows) act[cleanStr(r.ma, 40).toUpperCase()] = 1;

  const by = {};
  const hsRows = (await db.prepare('SELECT ma, du_lieu FROM ho_so').all()).results || [];
  for (const r of hsRows) {
    const ma = cleanStr(r.ma, 40).toUpperCase();
    const d = parseJsonSafe(r.du_lieu, null);
    if (ma && d) by[ma] = d;
  }

  function approversOf(ma) {
    const h = by[ma];
    if (!h) return [];
    let l = [];
    if (Array.isArray(h.duyet)) {
      l = h.duyet.map(x => cleanStr((x && x.ma) || x || '', 40).toUpperCase());
    } else {
      if (h.ql) l.push(cleanStr(h.ql, 40).toUpperCase());
      const ks = Object.keys(by).filter(k => by[k].cty === h.cty);
      const head = ks.find(k => by[k].truong && by[k].pb === h.pb && k !== ma);
      const gd = ks.find(k => !by[k].ql);
      if (head) l.push(head);
      if (!l.filter(x => x && x !== ma && by[x]).length && gd) l.push(gd);
    }
    return [...new Set(l)].filter(x => x && x !== ma && by[x]);
  }

  const subs = Object.keys(by).filter(k => {
    if (!act[k] || k === me) return false;
    const xem = Array.isArray(by[k].xem) ? by[k].xem.map(x => cleanStr(x, 40).toUpperCase()) : [];
    return approversOf(k).includes(me) || xem.includes(me);
  }).sort((a, b) => (by[a].pb || '').localeCompare(by[b].pb || '', 'vi') || (by[a].ten || a).localeCompare(by[b].ten || b, 'vi'));

  const isHead = !!(by[me] && by[me].truong);
  return { isMgr: subs.length > 0 || isHead, subs, by };
}

export async function kpiMgrFetch(req, env, url, helpers) {
  const p = url.pathname;
  if (!p.startsWith('/api/ext/kpi/mgr/')) return null;

  const db = env.DB;
  await helpers.ensureSchema(db);
  const { json, bad } = helpers;
  if (helpers.isDemo(env, url)) return bad('Tính năng KPI chưa bật ở bản dùng thử.', 403);

  const s = await helpers.session(db, req, 'nv');
  if (!s) return bad('Phiên đăng nhập đã hết.', 401);
  const me = cleanStr(s.nv.ma, 40).toUpperCase();

  const { isMgr, subs, by } = await getManagedSubordinates(db, me);

  if (p === '/api/ext/kpi/mgr/access' && req.method === 'GET') {
    return json({ ok: true, is_mgr: isMgr, sub_count: subs.length });
  }

  if (!isMgr) return bad('Chỉ trưởng bộ phận / quản lý trực tiếp mới có quyền truy cập.', 403);

  const HS = await helpers.hoSoOf(db, me);
  const found = await kpiFindEmployeeUnit(db, me, HS && HS.uid, helpers);
  if (!found) return bad('Không tìm thấy đơn vị.', 404);
  const uid = found.uid;

  if (p === '/api/ext/kpi/mgr/overview' && req.method === 'GET') {
    const now = Date.now();
    const curTuan = kpiIsoWeek(now);
    const thang = /^\d{4}-\d{2}$/.test(cleanStr(url.searchParams.get('thang'), 7))
      ? cleanStr(url.searchParams.get('thang'), 7)
      : monthNowVn(now);
    const tuan = kpiNormalizeWeek(url.searchParams.get('tuan'), now);

    const phRows = (await db.prepare(
      'SELECT * FROM ext_kpi_phieu WHERE uid = ? AND thang = ?'
    ).bind(uid, thang).all()).results || [];
    const phByMa = {};
    for (const r of phRows) phByMa[cleanStr(r.ma_nv, 40).toUpperCase()] = r;

    const tcRows = (await db.prepare(
      'SELECT * FROM ext_kpi_tuan_chot WHERE uid = ? AND thang = ? AND tuan = ?'
    ).bind(uid, thang, tuan).all()).results || [];
    const tcByMa = {};
    for (const r of tcRows) tcByMa[cleanStr(r.ma_nv, 40).toUpperCase()] = r;

    const subRows = (await db.prepare(
      "SELECT * FROM ext_kpi_form_sub WHERE uid = ? AND thang = ? AND trang_thai = 'hop_le' ORDER BY tao DESC"
    ).bind(uid, thang).all()).results || [];

    const adjRows = (await db.prepare(
      'SELECT * FROM ext_kpi_form_adj WHERE uid = ? AND thang = ? ORDER BY tao DESC'
    ).bind(uid, thang).all()).results || [];

    const qtRows = (await db.prepare('SELECT id, phuong_phap_thuong FROM ext_kpi_quytac WHERE uid = ?').bind(uid).all()).results || [];
    const qtPpMap = {};
    for (const q of qtRows) qtPpMap[q.id] = q.phuong_phap_thuong;

    const employees = subs.map(ma => {
      const info = by[ma] || {};
      const ph = phByMa[ma] || null;
      const tc = tcByMa[ma] || null;
      const items = ph ? parseJsonSafe(ph.chi_tiet_json, []) : [];
      const empSubs = subRows.filter(x => cleanStr(x.ma_nv, 40).toUpperCase() === ma);
      const empAdjs = adjRows.filter(x => cleanStr(x.ma_nv, 40).toUpperCase() === ma);

      const enrichedItems = items.map(it => {
        const itemSubs = empSubs.filter(x => x.kho_id === it.kho_id && (!x.tuan || x.tuan === tuan)).map(x => ({
          id: x.id,
          tuan: x.tuan,
          data: parseJsonSafe(x.data_json, {}),
          files: parseJsonSafe(x.files_json, []),
          diem_goc: x.diem_goc,
          diem_dieu_chinh: x.diem_dieu_chinh,
          diem_cuoi: x.diem_cuoi,
          locked: !!x.khoa_at,
          adjs: empAdjs.filter(a => a.sub_id === x.id).map(a => ({
            id: a.id, vai_tro: a.vai_tro, nguoi_tao: a.nguoi_tao, diem_delta: a.diem_delta,
            ly_do: a.ly_do || '', files: parseJsonSafe(a.files_json, []), tao: a.tao
          }))
        }));
        const viols = empAdjs.filter(a => (!a.sub_id || a.sub_id === '') && a.kho_id === it.kho_id).map(a => ({
          id: a.id, vai_tro: a.vai_tro, nguoi_tao: a.nguoi_tao, diem_delta: a.diem_delta,
          ly_do: a.ly_do || '', files: parseJsonSafe(a.files_json, []), tao: a.tao
        }));
        return Object.assign({}, it, { subs: itemSubs, viols });
      });

      return {
        ma_nv: ma,
        ten_nv: (ph && ph.ten_nv) || info.ten || ma,
        pb: (ph && ph.pb) || info.pb || '',
        chuc_vu: (ph && ph.chuc_vu) || info.cd || '',
        phieu_id: ph ? ph.id : '',
        phuong_phap_thuong: ph ? (qtPpMap[ph.quytac_id] || 'theo_hang') : 'theo_hang',
        phieu_trang_thai: ph ? ph.trang_thai : '',
        diem_tu_cham: ph ? ph.diem_tu_cham : 0,
        diem_ql: ph ? ph.diem_ql : 0,
        diem_chot: ph ? ph.diem_chot : 0,
        xep_loai: ph ? (ph.xep_loai || '') : '',
        ti_le_thuong: ph ? ph.ti_le_thuong : 0,
        tien_thuong: ph ? Number(ph.tien_thuong || 0) : 0,
        tuan_trang_thai: tc ? tc.trang_thai : 'mo',
        nhan_xet_ql: tc ? (tc.nhan_xet_ql || '') : (ph ? (ph.nhan_xet_ql || '') : ''),
        nguoi_chot: tc ? (tc.nguoi_chot || '') : '',
        chot_at: tc ? (tc.chot_at || null) : null,
        items: enrichedItems
      };
    });

    return json({
      ok: true,
      uid,
      thang,
      tuan,
      current_tuan: curTuan,
      pb_label: (by[me] && by[me].pb) || '',
      employees
    });
  }

  if (p === '/api/ext/kpi/mgr/save-week' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');

    const maNv = cleanStr(body.ma_nv, 40).toUpperCase();
    if (!subs.includes(maNv)) return bad('Nhân viên không thuộc bộ phận bạn quản lý.', 403);

    const now = Date.now();
    const thang = cleanStr(body.thang, 7);
    if (!/^\d{4}-\d{2}$/.test(thang)) return bad('Tháng không hợp lệ.');
    const tuan = kpiNormalizeWeek(body.tuan, now);
    const nxQl = cleanStr(body.nhan_xet_ql, 1000);
    const doLock = body.lock === true;
    const doUnlock = body.unlock === true;

    const ph = await db.prepare(
      'SELECT * FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ?'
    ).bind(uid, thang, maNv).first();

    if (ph && ph.trang_thai !== 'da_chot') {
      const curItems = parseJsonSafe(ph.chi_tiet_json, []);
      const qlScores = body.scores && typeof body.scores === 'object' ? body.scores : {};
      const qlActuals = body.actuals_ql && typeof body.actuals_ql === 'object' ? body.actuals_ql : {};
      const nextItems = curItems.map(it => {
        if (it.loai === 'auto') return it;
        const useActual = kpiItemUsesActual(it);
        let nextThucDatQl = it.thuc_dat_ql != null ? it.thuc_dat_ql : null;
        let nextQl = it.diem_ql;
        if (useActual && Object.prototype.hasOwnProperty.call(qlActuals, it.kho_id)) {
          const aRaw = qlActuals[it.kho_id];
          if (aRaw === '' || aRaw === null || aRaw === undefined) {
            nextThucDatQl = null;
          } else if (Number.isFinite(Number(aRaw))) {
            nextThucDatQl = Math.max(0, Number(aRaw));
            nextQl = kpiCalcScoreByDirection(nextThucDatQl, it.chi_tieu, it.huong_tinh, it.cong_thuc, it.tran_vuot);
          }
        } else if (Object.prototype.hasOwnProperty.call(qlScores, it.kho_id)) {
          const val = qlScores[it.kho_id];
          if (val !== '' && val != null) nextQl = clampCap(val, it.tran_vuot);
        }
        return Object.assign({}, it, { thuc_dat_ql: nextThucDatQl, diem_ql: nextQl });
      });

      const calc = kpiCalcTicketTotal(nextItems);
      const adj = Number(ph.diem_dieu_chinh) || 0;
      const finalScore = Math.max(0, round2(calc.tong_diem + adj));
      const qt = await db.prepare('SELECT * FROM ext_kpi_quytac WHERE id = ?').bind(ph.quytac_id).first();
      const xlRules = qt ? parseJsonSafe(qt.xep_loai_json, []) : [];
      const thuongCfg = qt ? parseJsonSafe(qt.thuong_json, {}) : {};
      const grade = kpiEvalGrade(finalScore, xlRules);
      const bonus = qt ? kpiEvalBonus(finalScore, grade, qt.phuong_phap_thuong, thuongCfg) : 0;
      const tienThuong = qt ? kpiEvalBonusAmount({
        luongHsMucTieu: Number(ph.luong_hs_muc_tieu) || 0,
        luongHsOverride: ph.luong_hs_override,
        tiLeThuong: bonus,
        heSoCong: ph.he_so_cong != null ? Number(ph.he_so_cong) : 1,
        nhanTyLeCong: !!qt.nhan_ty_le_cong,
        lamTron: qt.lam_tron != null ? Number(qt.lam_tron) : 1000,
        score: finalScore,
        phuongPhap: qt.phuong_phap_thuong,
        thuongCfg
      }) : 0;

      await db.prepare(
        `UPDATE ext_kpi_phieu
         SET chi_tiet_json = ?, diem_ql = ?, diem_chot = ?, xep_loai = ?, ti_le_thuong = ?, tien_thuong = ?, nhan_xet_ql = ?, cap_nhat = ?
         WHERE id = ?`
      ).bind(
        JSON.stringify(calc.items), calc.tong_diem, finalScore, grade.hang, bonus, tienThuong,
        body.nhan_xet_ql !== undefined ? nxQl : (ph.nhan_xet_ql || ''), now, ph.id
      ).run();
    }

    const nextSt = doLock ? 'da_chot' : (doUnlock ? 'mo' : null);
    const existingTc = await db.prepare(
      'SELECT * FROM ext_kpi_tuan_chot WHERE uid = ? AND thang = ? AND tuan = ? AND UPPER(ma_nv) = ?'
    ).bind(uid, thang, tuan, maNv).first();

    const finalTcSt = nextSt || (existingTc ? existingTc.trang_thai : 'mo');
    if (existingTc) {
      await db.prepare(
        'UPDATE ext_kpi_tuan_chot SET trang_thai = ?, nhan_xet_ql = ?, nguoi_chot = ?, chot_at = ?, cap_nhat = ? WHERE id = ?'
      ).bind(finalTcSt, nxQl, finalTcSt === 'da_chot' ? me : '', finalTcSt === 'da_chot' ? now : null, now, existingTc.id).run();
    } else {
      await db.prepare(
        `INSERT INTO ext_kpi_tuan_chot (id, uid, thang, tuan, ma_nv, trang_thai, nhan_xet_ql, nguoi_chot, chot_at, cap_nhat)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(makeId('ktc'), uid, thang, tuan, maNv, finalTcSt, nxQl, finalTcSt === 'da_chot' ? me : '', finalTcSt === 'da_chot' ? now : null, now).run();
    }

    if (doLock) {
      await db.prepare(
        'UPDATE ext_kpi_form_sub SET khoa_at = ?, nguoi_khoa = ?, cap_nhat = ? WHERE uid = ? AND thang = ? AND tuan = ? AND UPPER(ma_nv) = ?'
      ).bind(now, me, now, uid, thang, tuan, maNv).run();
    } else if (doUnlock) {
      await db.prepare(
        'UPDATE ext_kpi_form_sub SET khoa_at = NULL, nguoi_khoa = "", cap_nhat = ? WHERE uid = ? AND thang = ? AND tuan = ? AND UPPER(ma_nv) = ?'
      ).bind(now, uid, thang, tuan, maNv).run();
    }

    return json({ ok: true, trang_thai: finalTcSt });
  }

  if (p === '/api/ext/kpi/mgr/lock-all-week' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const thang = cleanStr(body.thang, 7);
    if (!/^\d{4}-\d{2}$/.test(thang)) return bad('Tháng không hợp lệ.');
    const now = Date.now();
    const tuan = kpiNormalizeWeek(body.tuan, now);
    const doLock = body.lock !== false;
    const stVal = doLock ? 'da_chot' : 'mo';

    for (const maNv of subs) {
      const ex = await db.prepare(
        'SELECT id FROM ext_kpi_tuan_chot WHERE uid = ? AND thang = ? AND tuan = ? AND UPPER(ma_nv) = ?'
      ).bind(uid, thang, tuan, maNv).first();
      if (ex) {
        await db.prepare(
          'UPDATE ext_kpi_tuan_chot SET trang_thai = ?, nguoi_chot = ?, chot_at = ?, cap_nhat = ? WHERE id = ?'
        ).bind(stVal, doLock ? me : '', doLock ? now : null, now, ex.id).run();
      } else {
        await db.prepare(
          `INSERT INTO ext_kpi_tuan_chot (id, uid, thang, tuan, ma_nv, trang_thai, nhan_xet_ql, nguoi_chot, chot_at, cap_nhat)
           VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, ?)`
        ).bind(makeId('ktc'), uid, thang, tuan, maNv, stVal, doLock ? me : '', doLock ? now : null, now).run();
      }
      if (doLock) {
        await db.prepare(
          'UPDATE ext_kpi_form_sub SET khoa_at = ?, nguoi_khoa = ?, cap_nhat = ? WHERE uid = ? AND thang = ? AND tuan = ? AND UPPER(ma_nv) = ?'
        ).bind(now, me, now, uid, thang, tuan, maNv).run();
      } else {
        await db.prepare(
          'UPDATE ext_kpi_form_sub SET khoa_at = NULL, nguoi_khoa = "", cap_nhat = ? WHERE uid = ? AND thang = ? AND tuan = ? AND UPPER(ma_nv) = ?'
        ).bind(now, uid, thang, tuan, maNv).run();
      }
    }
    return json({ ok: true, updated: subs.length, trang_thai: stVal });
  }

  if ((p === '/api/ext/kpi/mgr/sub-adj' || p === '/api/ext/kpi/mgr/viol') && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');

    const isViol = p === '/api/ext/kpi/mgr/viol';
    const subId = isViol ? '' : cleanStr(body.sub_id, 60);
    let maNv = cleanStr(body.ma_nv, 40).toUpperCase();
    let thang = cleanStr(body.thang, 7);
    let khoId = cleanStr(body.kho_id, 60);

    if (subId) {
      const sub = await db.prepare('SELECT * FROM ext_kpi_form_sub WHERE id = ? AND uid = ?').bind(subId, uid).first();
      if (!sub) return bad('Không tìm thấy bản ghi.', 404);
      maNv = cleanStr(sub.ma_nv, 40).toUpperCase();
      thang = sub.thang;
      khoId = sub.kho_id || khoId;
    }

    if (!subs.includes(maNv)) return bad('Nhân viên không thuộc bộ phận bạn quản lý.', 403);
    if (!/^\d{4}-\d{2}$/.test(thang) || !khoId) return bad('Thiếu tháng hoặc tiêu chí KPI.');

    let delta = Number(body.diem_delta);
    if (!Number.isFinite(delta) || delta === 0) return bad('Điểm điều chỉnh phải khác 0.');
    if (isViol && delta > 0) delta = -delta;

    const lyDo = cleanStr(body.ly_do, 500);
    if (!lyDo) return bad('Vui lòng nhập lý do.');
    const filesArr = Array.isArray(body.files) ? body.files.slice(0, 6) : [];
    const now = Date.now();

    await db.prepare(
      `INSERT INTO ext_kpi_form_adj (id, uid, thang, ma_nv, kho_id, sub_id, review_form_id, vai_tro, nguoi_tao, diem_delta, ly_do, files_json, tao)
       VALUES (?, ?, ?, ?, ?, ?, '', 'ql', ?, ?, ?, ?, ?)`
    ).bind(makeId('kfadj'), uid, thang, maNv, khoId, subId, me, round2(delta), lyDo, JSON.stringify(filesArr), now).run();

    if (subId) {
      const sumRow = await db.prepare('SELECT COALESCE(SUM(diem_delta), 0) AS s FROM ext_kpi_form_adj WHERE sub_id = ?').bind(subId).first();
      const totAdj = sumRow ? round2(Number(sumRow.s) || 0) : 0;
      await db.prepare(
        'UPDATE ext_kpi_form_sub SET diem_dieu_chinh = ?, diem_cuoi = ROUND(diem_goc + ?, 2), cap_nhat = ? WHERE id = ?'
      ).bind(totAdj, totAdj, now, subId).run();
    }

    // Recalculate employee's KPI ticket if unlocked
    const ph = await db.prepare(
      "SELECT * FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ? AND trang_thai != 'da_chot'"
    ).bind(uid, thang, maNv).first();
    if (ph) {
      const khoRows = (await db.prepare('SELECT * FROM ext_kpi_kho WHERE uid = ?').bind(uid).all()).results;
      const khoMap = Object.fromEntries(khoRows.map(k => [k.id, k]));
      const ccStatsMap = await kpiLoadChamCongStatsMonth(db, thang);
      let items = parseJsonSafe(ph.chi_tiet_json, []);
      items = await kpiRefreshAutoForTicket(db, uid, thang, maNv, items, khoMap, ccStatsMap);
      if (isViol) {
        items = items.map(it => {
          if (it.kho_id !== khoId || it.loai === 'auto') return it;
          const curQl = Number(it.diem_ql != null ? it.diem_ql : (it.diem_tu_cham || 0));
          return Object.assign({}, it, { diem_ql: Math.max(0, round2(curQl + delta)) });
        });
      }
      const calc = kpiCalcTicketTotal(items);
      const adj = Number(ph.diem_dieu_chinh) || 0;
      const finalScore = Math.max(0, round2(calc.tong_diem + adj));
      const qt = await db.prepare('SELECT * FROM ext_kpi_quytac WHERE id = ?').bind(ph.quytac_id).first();
      const xlRules = qt ? parseJsonSafe(qt.xep_loai_json, []) : [];
      const thuongCfg = qt ? parseJsonSafe(qt.thuong_json, {}) : {};
      const grade = kpiEvalGrade(finalScore, xlRules);
      const bonus = qt ? kpiEvalBonus(finalScore, grade, qt.phuong_phap_thuong, thuongCfg) : 0;
      const tienThuong = qt ? kpiEvalBonusAmount({
        luongHsMucTieu: Number(ph.luong_hs_muc_tieu) || 0,
        luongHsOverride: ph.luong_hs_override,
        tiLeThuong: bonus,
        heSoCong: ph.he_so_cong != null ? Number(ph.he_so_cong) : 1,
        nhanTyLeCong: !!qt.nhan_ty_le_cong,
        lamTron: qt.lam_tron != null ? Number(qt.lam_tron) : 1000,
        score: finalScore,
        phuongPhap: qt.phuong_phap_thuong,
        thuongCfg
      }) : 0;
      await db.prepare(
        'UPDATE ext_kpi_phieu SET chi_tiet_json = ?, diem_ql = ?, diem_chot = ?, xep_loai = ?, ti_le_thuong = ?, tien_thuong = ?, cap_nhat = ? WHERE id = ?'
      ).bind(JSON.stringify(calc.items), calc.tong_diem, finalScore, grade.hang, bonus, tienThuong, now, ph.id).run();
    }

    return json({ ok: true });
  }

  return null;
}
