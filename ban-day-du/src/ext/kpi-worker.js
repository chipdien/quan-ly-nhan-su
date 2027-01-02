// KPI & Bonus Engine - Extension Module (Dot 1: Schema, Engine, RBAC, Config APIs)
import { KPI_FORM_SCHEMA, KPI_FORM_MIGRATE_V13, kpiAggregateFormMetric, kpiFormFetch } from './kpi-form-worker.js';
import { KPI_MGR_SCHEMA, kpiMgrFetch } from './kpi-mgr-worker.js';

export const KPI_PERM_KEYS = [
  { key: 'kpi_kho', label: 'Kho tiêu chí KPI' },
  { key: 'kpi_bang_ke', label: 'Bảng kê dữ liệu ngoài' },
  { key: 'kpi_template', label: 'Template & Quy tắc tính thưởng' },
  { key: 'kpi_form', label: 'Quản lý Form báo cáo KPI' },
  { key: 'kpi_ky', label: 'Mở kỳ & Chốt kỳ KPI' },
  { key: 'kpi_cham', label: 'Chấm điểm & Duyệt KPI' },
  { key: 'kpi_qa', label: 'Phản hồi chất lượng & Trừ điểm' },
  { key: 'kpi_baocao', label: 'Báo cáo & Xuất CSV KPI' }
];

export const KPI_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ext_kpi_kho (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    ma TEXT NOT NULL,
    ten TEXT NOT NULL,
    nhom TEXT DEFAULT '',
    bo_phan TEXT DEFAULT '',
    huong_tinh TEXT DEFAULT 'tang',
    don_vi TEXT DEFAULT '',
    mo_ta TEXT DEFAULT '',
    loai TEXT NOT NULL,
    nguon TEXT DEFAULT '',
    cong_thuc_json TEXT DEFAULT '{}',
    tran_vuot REAL,
    tac_dong_luong INTEGER DEFAULT 1,
    active INTEGER DEFAULT 1,
    tao INTEGER NOT NULL,
    cap_nhat INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ext_kpi_kho_uid_ma ON ext_kpi_kho (uid, ma)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_bang_ke (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    thang TEXT NOT NULL,
    ma_nv TEXT NOT NULL,
    ma_chi_so TEXT NOT NULL,
    gia_tri REAL NOT NULL,
    ngay TEXT DEFAULT '',
    nguon_day TEXT DEFAULT 'tay',
    ghi_chu TEXT DEFAULT '',
    nguoi_tao TEXT DEFAULT '',
    tao INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_bk_lookup ON ext_kpi_bang_ke (uid, thang, ma_nv, ma_chi_so)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_quytac (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    ten TEXT NOT NULL,
    xep_loai_json TEXT NOT NULL,
    phuong_phap_thuong TEXT NOT NULL,
    thuong_json TEXT NOT NULL,
    active INTEGER DEFAULT 1,
    tao INTEGER NOT NULL,
    cap_nhat INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_quytac_uid ON ext_kpi_quytac (uid, active)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_template (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    ten TEXT NOT NULL,
    phong_ban TEXT DEFAULT '',
    chuc_vu TEXT DEFAULT '',
    quytac_id TEXT NOT NULL,
    tieu_chi_json TEXT NOT NULL,
    active INTEGER DEFAULT 1,
    tao INTEGER NOT NULL,
    cap_nhat INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_tpl_uid ON ext_kpi_template (uid, active)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_ky (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    thang TEXT NOT NULL,
    trang_thai TEXT NOT NULL,
    han_tu_cham TEXT DEFAULT '',
    nguoi_mo TEXT DEFAULT '',
    tao INTEGER NOT NULL,
    chot_at INTEGER
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ext_kpi_ky_uid_thang ON ext_kpi_ky (uid, thang)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_phieu (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    thang TEXT NOT NULL,
    ma_nv TEXT NOT NULL,
    ten_nv TEXT DEFAULT '',
    pb TEXT DEFAULT '',
    chuc_vu TEXT DEFAULT '',
    template_id TEXT NOT NULL,
    quytac_id TEXT NOT NULL,
    trang_thai TEXT NOT NULL,
    chi_tiet_json TEXT NOT NULL,
    diem_tu_cham REAL DEFAULT 0,
    diem_ql REAL DEFAULT 0,
    diem_dieu_chinh REAL DEFAULT 0,
    ly_do_dieu_chinh TEXT DEFAULT '',
    dieu_chinh_json TEXT DEFAULT '[]',
    diem_chot REAL DEFAULT 0,
    xep_loai TEXT DEFAULT '',
    ti_le_thuong REAL DEFAULT 0,
    nhan_xet_nv TEXT DEFAULT '',
    nhan_xet_ql TEXT DEFAULT '',
    nguoi_duyet TEXT DEFAULT '',
    cap_nhat INTEGER NOT NULL,
    chot_at INTEGER
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ext_kpi_phieu_uniq ON ext_kpi_phieu (uid, thang, ma_nv)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_perm (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    doi_tuong_loai TEXT NOT NULL,
    doi_tuong_id TEXT NOT NULL,
    quyen_json TEXT NOT NULL,
    cap_nhat INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ext_kpi_perm_uniq ON ext_kpi_perm (uid, doi_tuong_loai, doi_tuong_id)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid TEXT NOT NULL,
    thang TEXT DEFAULT '',
    phieu_id TEXT DEFAULT '',
    ma_nv TEXT DEFAULT '',
    hanh_dong TEXT NOT NULL,
    chi_tiet TEXT DEFAULT '',
    nguoi_thuc_hien TEXT NOT NULL,
    at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_log_uid ON ext_kpi_log (uid, at DESC)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_emp_tpl (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    ma_nv TEXT NOT NULL,
    template_id TEXT NOT NULL,
    cap_nhat INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ext_kpi_emp_tpl_uniq ON ext_kpi_emp_tpl (uid, ma_nv)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_kq_log (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    thang TEXT NOT NULL,
    phieu_id TEXT NOT NULL,
    ma_nv TEXT NOT NULL,
    kho_id TEXT NOT NULL,
    ten_chi_so TEXT DEFAULT '',
    don_vi TEXT DEFAULT '',
    tac_dong_luong INTEGER DEFAULT 1,
    tuan TEXT NOT NULL,
    lan_thu INTEGER NOT NULL,
    thuc_dat REAL,
    diem_pct REAL,
    nguoi_nhap TEXT NOT NULL,
    vai_tro TEXT NOT NULL,
    ghi_chu TEXT DEFAULT '',
    tao INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_kq_lookup ON ext_kpi_kq_log (uid, thang, ma_nv, kho_id, tuan, lan_thu)`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_kq_uid_thang ON ext_kpi_kq_log (uid, thang, tao DESC)`
];

const KPI_MIGRATE_V4 = [
  "ALTER TABLE ext_kpi_kho ADD COLUMN don_vi TEXT DEFAULT ''",
  "ALTER TABLE ext_kpi_phieu ADD COLUMN diem_dieu_chinh REAL DEFAULT 0",
  "ALTER TABLE ext_kpi_phieu ADD COLUMN ly_do_dieu_chinh TEXT DEFAULT ''"
];

const KPI_MIGRATE_V5 = [
  "ALTER TABLE ext_kpi_quytac ADD COLUMN nhan_ty_le_cong INTEGER DEFAULT 0",
  "ALTER TABLE ext_kpi_quytac ADD COLUMN lam_tron INTEGER DEFAULT 1000",
  "ALTER TABLE ext_kpi_phieu ADD COLUMN luong_hs_muc_tieu REAL DEFAULT 0",
  "ALTER TABLE ext_kpi_phieu ADD COLUMN luong_hs_override REAL",
  "ALTER TABLE ext_kpi_phieu ADD COLUMN he_so_cong REAL DEFAULT 1",
  "ALTER TABLE ext_kpi_phieu ADD COLUMN tien_thuong REAL DEFAULT 0"
];

const KPI_MIGRATE_V6 = [
  "ALTER TABLE ext_kpi_phieu ADD COLUMN dieu_chinh_json TEXT DEFAULT '[]'"
];

const KPI_MIGRATE_V10 = [
  "ALTER TABLE ext_kpi_kho ADD COLUMN tac_dong_luong INTEGER DEFAULT 1"
];

const KPI_MIGRATE_V14 = [
  "ALTER TABLE ext_kpi_kho ADD COLUMN bo_phan TEXT DEFAULT ''",
  "ALTER TABLE ext_kpi_kho ADD COLUMN huong_tinh TEXT DEFAULT 'tang'"
];

export async function kpiEnsureSchema(db) {
  await db.batch(KPI_SCHEMA.concat(KPI_FORM_SCHEMA, KPI_MGR_SCHEMA).map(s => db.prepare(s)));
  for (const sql of KPI_MIGRATE_V4.concat(KPI_MIGRATE_V5, KPI_MIGRATE_V6, KPI_MIGRATE_V10, KPI_MIGRATE_V14, KPI_FORM_MIGRATE_V13)) {
    try {
      await db.prepare(sql).run();
    } catch (e) {
      if (!/duplicate column/i.test(String(e && e.message))) throw e;
    }
  }
}

// ---------- Helpers ----------

function round2(n) {
  const x = Number(n);
  return Number.isFinite(x) ? Math.round(x * 100) / 100 : 0;
}

function cleanStr(v, maxLen = 200) {
  return String(v == null ? '' : v).trim().slice(0, maxLen);
}

function parseJsonSafe(raw, fallback) {
  if (raw && typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(String(raw || ''));
    return parsed == null ? fallback : parsed;
  } catch {
    return fallback;
  }
}

function kpiParseDieuChinhList(ph) {
  if (!ph) return [];
  const list = parseJsonSafe(ph.dieu_chinh_json, []);
  if (Array.isArray(list) && list.length) {
    return list
      .filter(x => x && (Number(x.diem) || cleanStr(x.ly_do || '', 300)))
      .map(x => ({ diem: round2(Number(x.diem) || 0), ly_do: cleanStr(x.ly_do || '', 300) }));
  }
  const d = Number(ph.diem_dieu_chinh) || 0;
  const r = cleanStr(ph.ly_do_dieu_chinh || '', 300);
  return (d || r) ? [{ diem: round2(d), ly_do: r }] : [];
}

function makeId(prefix) {
  const rand = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function clampCap(score, tranVuot) {
  const s = Math.max(0, Number(score) || 0);
  if (tranVuot == null || tranVuot === '' || !Number.isFinite(Number(tranVuot))) {
    return round2(s);
  }
  const cap = Number(tranVuot);
  return round2(Math.min(s, Math.max(0, cap)));
}

export function kpiNormalizeHuong(raw) {
  const h = String(raw || '').trim();
  if (h === 'giam' || h === 'dat_khong_dat' || h === 'bac') return h;
  return 'tang';
}

/**
 * Tinh % dat cua 1 tieu chi theo huong tinh:
 * - 'tang': cang cao cang tot (actual / target * 100)
 * - 'giam': cang thap cang tot ('tuyen_tinh' | 'nghich_dao' | 'tru_diem')
 * - 'dat_khong_dat': nhi phan Dat / Khong dat theo nguong
 * - 'bac': tra bang moc diem bac_list
 */
export function kpiCalcScoreByDirection(actual, target, huongTinh, congThuc, tranVuot) {
  const act = Number(actual);
  if (!Number.isFinite(act)) return 0;
  const h = kpiNormalizeHuong(huongTinh);
  const cf = congThuc && typeof congThuc === 'object' ? congThuc : {};
  const hasTgt = target != null && target !== '' && Number.isFinite(Number(target));
  const tgt = hasTgt ? Number(target) : null;

  if (h === 'bac') {
    const list = Array.isArray(cf.bac_list) ? cf.bac_list.filter(b => b && b.nguong != null && b.nguong !== '') : [];
    if (!list.length) return 0;
    const chieu = cf.bac_chieu === 'giam' ? 'giam' : 'tang';
    const sorted = list.slice().sort((a, b) => chieu === 'giam'
      ? (Number(a.nguong) - Number(b.nguong))
      : (Number(b.nguong) - Number(a.nguong)));
    for (const b of sorted) {
      const ng = Number(b.nguong);
      if (!Number.isFinite(ng)) continue;
      if (chieu === 'giam' ? (act <= ng) : (act >= ng)) {
        return clampCap(Number(b.diem) || 0, tranVuot);
      }
    }
    return 0;
  }

  if (h === 'dat_khong_dat') {
    const effTgt = tgt !== null ? tgt : (cf.muc_chuan != null && cf.muc_chuan !== '' ? Number(cf.muc_chuan) : 0);
    const kieu = cf.dkd_kieu === 'le' ? 'le' : (cf.dkd_kieu === 'eq' ? 'eq' : 'ge');
    const pass = kieu === 'le' ? (act <= effTgt) : (kieu === 'eq' ? (act === effTgt) : (act >= effTgt));
    const diemDat = cf.diem_dat != null && cf.diem_dat !== '' ? Number(cf.diem_dat) : 100;
    const diemKDat = cf.diem_khong_dat != null && cf.diem_khong_dat !== '' ? Number(cf.diem_khong_dat) : 0;
    return clampCap(pass ? diemDat : diemKDat, tranVuot);
  }

  if (h === 'giam') {
    const giamKieu = cf.giam_kieu || 'tuyen_tinh';
    if (giamKieu === 'tru_diem' || tgt === null || tgt <= 0) {
      const diemGoc = cf.diem_goc != null && cf.diem_goc !== '' ? Number(cf.diem_goc) : 100;
      const tru = cf.tru_moi_don_vi != null && cf.tru_moi_don_vi !== '' ? Number(cf.tru_moi_don_vi) : 10;
      return clampCap(Math.max(0, diemGoc - Math.max(0, act) * tru), tranVuot);
    }
    if (giamKieu === 'nghich_dao') {
      if (act <= 0) {
        const maxD = tranVuot != null && tranVuot !== '' && Number(tranVuot) > 0 ? Number(tranVuot) : 100;
        return round2(maxD);
      }
      return clampCap((tgt / act) * 100, tranVuot);
    }
    return clampCap(Math.max(0, 100 + ((tgt - act) / tgt) * 100), tranVuot);
  }

  if (tgt !== null && tgt > 0) {
    return clampCap((act / tgt) * 100, tranVuot);
  }
  return clampCap(act, tranVuot);
}

export function kpiItemUsesActual(it) {
  if (!it || it.loai === 'auto') return false;
  const h = kpiNormalizeHuong(it.huong_tinh);
  const cf = it.cong_thuc && typeof it.cong_thuc === 'object' ? it.cong_thuc : {};
  if (h === 'bac') return true;
  if (h === 'dat_khong_dat') return it.chi_tieu != null && it.chi_tieu !== '';
  if (h === 'giam') return (it.chi_tieu != null && it.chi_tieu !== '') || cf.giam_kieu === 'tru_diem';
  return it.chi_tieu != null && Number(it.chi_tieu) > 0;
}

// ---------- Pure Formula & Rule Engine ----------

/**
 * Tinh % dat cua 1 tieu chi lay tu bang ke ngoai.
 * rows: [{ gia_tri: number }]
 * formula: { ham: 'avg'|'sum'|'count'|'pct_ge', muc_chuan, nguong_dat, mac_dinh_neu_trong }
 */
export function kpiCalcBangKeValue(rows, formula, tranVuot, huongTinh) {
  const f = formula || {};
  const list = Array.isArray(rows) ? rows : [];
  const h = kpiNormalizeHuong(huongTinh);
  if (!list.length) {
    const defVal = f.mac_dinh_neu_trong != null && f.mac_dinh_neu_trong !== '' ? Number(f.mac_dinh_neu_trong) : 0;
    return { gia_tri_tho: null, diem_dat: clampCap(defVal, tranVuot) };
  }
  const ham = String(f.ham || 'avg');
  const mucChuan = Number(f.muc_chuan);
  const hasChuan = f.muc_chuan != null && f.muc_chuan !== '' && Number.isFinite(mucChuan) && (h === 'tang' ? mucChuan > 0 : mucChuan >= 0);
  let rawVal = 0;

  if (ham === 'count') {
    rawVal = list.length;
  } else if (ham === 'sum') {
    rawVal = list.reduce((a, r) => a + (Number(r.gia_tri) || 0), 0);
  } else if (ham === 'pct_ge') {
    const nguong = Number(f.nguong_dat) || 0;
    const passCount = list.filter(r => (Number(r.gia_tri) || 0) >= nguong).length;
    rawVal = round2((passCount / list.length) * 100);
  } else {
    const sum = list.reduce((a, r) => a + (Number(r.gia_tri) || 0), 0);
    rawVal = round2(sum / list.length);
  }

  const diemDat = kpiCalcScoreByDirection(rawVal, hasChuan ? mucChuan : null, h, f, tranVuot);
  return {
    gia_tri_tho: round2(rawVal),
    diem_dat: diemDat
  };
}

/**
 * Tinh % dat cua tieu chi lay tu cham cong noi bo.
 * stats: { di_muon, ve_som, vang_khong_phep }
 */
export function kpiCalcChamCongValue(stats, formula, tranVuot) {
  const f = formula || {};
  const s = stats || {};
  const diemGoc = f.diem_goc != null ? Number(f.diem_goc) : 100;
  const truMuon = Number(f.tru_di_muon) || 0;
  const truSom = Number(f.tru_ve_som) || 0;
  const truVang = Number(f.tru_vang_khong_phep) || 0;
  const minDiem = f.min_diem != null ? Number(f.min_diem) : 0;

  const raw = diemGoc
    - (Number(s.di_muon) || 0) * truMuon
    - (Number(s.ve_som) || 0) * truSom
    - (Number(s.vang_khong_phep) || 0) * truVang;
  const bounded = Math.max(minDiem, raw);
  return {
    gia_tri_tho: round2(bounded),
    diem_dat: clampCap(bounded, tranVuot)
  };
}

export function kpiIsoWeek(ts) {
  const d = new Date((Number(ts) || Date.now()) + 7 * 3600000);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function kpiNormalizeWeek(raw, fallbackTs) {
  const s = cleanStr(raw, 10).toUpperCase();
  if (/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(s)) return s;
  return kpiIsoWeek(fallbackTs || Date.now());
}

async function kpiLogResultUpdates(db, opts) {
  const { uid, thang, phieu_id, ma_nv, tuan, nguoi_nhap, vai_tro, prevItems, nextItems, now, ghi_chu } = opts;
  const prevMap = Object.fromEntries((prevItems || []).map(x => [x.kho_id, x]));
  for (const it of (nextItems || [])) {
    if (it.loai === 'auto') continue;
    const prev = prevMap[it.kho_id];
    const curActual = vai_tro === 'ql' ? it.thuc_dat_ql : it.thuc_dat_nv;
    const curPct = vai_tro === 'ql' ? it.diem_ql : it.diem_tu_cham;
    const prevActual = prev ? (vai_tro === 'ql' ? prev.thuc_dat_ql : prev.thuc_dat_nv) : null;
    const prevPct = prev ? (vai_tro === 'ql' ? prev.diem_ql : prev.diem_tu_cham) : null;

    const hasVal = (curActual != null && curActual !== '') || (curPct != null && curPct !== '');
    if (!hasVal) continue;

    const actualChanged = (curActual != null ? Number(curActual) : null) !== (prevActual != null ? Number(prevActual) : null);
    const pctChanged = (curPct != null ? Number(curPct) : null) !== (prevPct != null ? Number(prevPct) : null);
    const maxRow = await db.prepare(
      'SELECT COALESCE(MAX(lan_thu), 0) AS max_lan FROM ext_kpi_kq_log WHERE uid = ? AND ma_nv = ? AND kho_id = ? AND tuan = ?'
    ).bind(uid, ma_nv, it.kho_id, tuan).first();
    const maxLan = maxRow ? Number(maxRow.max_lan) || 0 : 0;

    if (!actualChanged && !pctChanged && maxLan > 0) continue;

    await db.prepare(
      `INSERT INTO ext_kpi_kq_log
       (id, uid, thang, phieu_id, ma_nv, kho_id, ten_chi_so, don_vi, tac_dong_luong, tuan, lan_thu, thuc_dat, diem_pct, nguoi_nhap, vai_tro, ghi_chu, tao)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      makeId('kqlog'),
      uid,
      thang,
      phieu_id,
      ma_nv,
      it.kho_id,
      cleanStr(it.ten || it.kho_id, 150),
      cleanStr(it.don_vi || '', 40),
      it.tac_dong_luong === 0 ? 0 : 1,
      tuan,
      maxLan + 1,
      curActual != null && curActual !== '' ? Number(curActual) : null,
      curPct != null && curPct !== '' ? Number(curPct) : null,
      nguoi_nhap,
      vai_tro,
      cleanStr(ghi_chu || '', 300),
      now
    ).run();
  }
}

/**
 * Tinh tong diem phieu KPI (cho phep vuot 100%).
 * Chi cong nhung tieu chi co tac_dong_luong !== 0 vao tong diem tinh luong.
 * items: [{ loai, trong_so, tran_vuot, diem_auto, diem_ql, tac_dong_luong }]
 */
export function kpiCalcTicketTotal(items) {
  const list = Array.isArray(items) ? items : [];
  let total = 0;
  const out = list.map(it => {
    const trongSo = Number(it.trong_so) || 0;
    const rawScore = it.loai === 'auto'
      ? (it.diem_auto != null ? Number(it.diem_auto) : 0)
      : (it.diem_ql != null ? Number(it.diem_ql) : 0);
    const effScore = clampCap(rawScore, it.tran_vuot);
    const contrib = round2((effScore * trongSo) / 100);
    const impact = it.tac_dong_luong === 0 ? 0 : 1;
    if (impact !== 0) total += contrib;
    return Object.assign({}, it, {
      tac_dong_luong: impact,
      diem_hieu_luc: effScore,
      diem_dong_gop: contrib
    });
  });
  return {
    items: out,
    tong_diem: round2(total)
  };
}

/**
 * Xep loai theo bo nguong cau hinh (tu giam dan).
 */
export function kpiEvalGrade(score, xepLoaiList) {
  const s = Number(score) || 0;
  const rules = Array.isArray(xepLoaiList) ? xepLoaiList.slice() : [];
  rules.sort((a, b) => (Number(b.tu) || 0) - (Number(a.tu) || 0));
  for (const r of rules) {
    if (s >= (Number(r.tu) || 0)) {
      return { hang: String(r.hang || ''), ten: String(r.ten || ''), tu: Number(r.tu) || 0 };
    }
  }
  const last = rules[rules.length - 1];
  return last
    ? { hang: String(last.hang || ''), ten: String(last.ten || ''), tu: Number(last.tu) || 0 }
    : { hang: '', ten: '', tu: 0 };
}

/**
 * Tinh ti le % thuong KPI theo 'theo_hang' hoac 'tuyen_tinh' (piecewise).
 */
export function kpiEvalBonus(score, grade, phuongPhap, thuongCfg) {
  const s = Number(score) || 0;
  const cfg = thuongCfg || {};

  if (phuongPhap === 'theo_moc_tien') {
    return 0;
  }

  if (phuongPhap === 'theo_hang') {
    const map = cfg && typeof cfg === 'object' ? cfg : {};
    const h = grade && grade.hang ? grade.hang : '';
    const v = map[h];
    return round2(Math.max(0, Number(v) || 0));
  }

  // phuongPhap === 'tuyen_tinh'
  const doan = Array.isArray(cfg.doan) ? cfg.doan : [];
  let res = 0;
  for (const d of doan) {
    const tu = d.tu != null && d.tu !== '' ? Number(d.tu) : -Infinity;
    const den = d.den != null && d.den !== '' ? Number(d.den) : Infinity;
    const exactMatch = tu === den && s === tu;
    const rangeMatch = tu < den && s >= tu && s < den;
    const openTopMatch = den === Infinity && s >= tu;
    if (exactMatch || rangeMatch || openTopMatch) {
      if (d.kieu === 'co_dinh') {
        res = Number(d.gia_tri) || 0;
      } else if (d.kieu === 'bang_diem') {
        res = s;
      } else if (d.kieu === 'vuot_nguong') {
        const goc = Number(d.goc) || 100;
        const moc = Number(d.moc) || 95;
        const heSo = d.he_so != null ? Number(d.he_so) : 1;
        res = goc + (s - moc) * heSo;
      }
      break;
    }
  }

  res = Math.max(0, res);
  if (cfg.tran_thuong != null && cfg.tran_thuong !== '' && Number.isFinite(Number(cfg.tran_thuong))) {
    res = Math.min(res, Math.max(0, Number(cfg.tran_thuong)));
  }
  return round2(res);
}

/**
 * Tinh so tien thuong VNĐ theo cac moc diem (vd: 0-500 -> X đ, 500-2000 -> Y đ).
 */
export function kpiEvalBonusMoneyByMilestones(score, thuongCfg) {
  const s = Number(score) || 0;
  const cfg = thuongCfg || {};
  const moc = Array.isArray(cfg.moc) ? cfg.moc : [];
  let res = 0;
  for (const m of moc) {
    const tu = m.tu != null && m.tu !== '' ? Number(m.tu) : -Infinity;
    const den = m.den != null && m.den !== '' ? Number(m.den) : Infinity;
    const exactMatch = tu === den && s === tu;
    const rangeMatch = tu < den && s >= tu && s < den;
    const openTopMatch = den === Infinity && s >= tu;
    if (exactMatch || rangeMatch || openTopMatch) {
      res = Number(m.so_tien) || 0;
      break;
    }
  }
  res = Math.max(0, res);
  if (cfg.tran_tien != null && cfg.tran_tien !== '' && Number.isFinite(Number(cfg.tran_tien))) {
    res = Math.min(res, Math.max(0, Number(cfg.tran_tien)));
  }
  return res;
}

export function kpiRoundMoney(amount, step) {
  const val = Number(amount);
  if (!Number.isFinite(val) || val <= 0) return 0;
  const s = Number(step);
  if (!Number.isFinite(s) || s <= 1) return Math.round(val);
  return Math.round(val / s) * s;
}

export function kpiEvalBonusAmount({ luongHsMucTieu, luongHsOverride, tiLeThuong, heSoCong, nhanTyLeCong, lamTron, score, phuongPhap, thuongCfg }) {
  const att = nhanTyLeCong ? Math.max(0, Number(heSoCong != null ? heSoCong : 1)) : 1;
  const roundStep = lamTron != null ? lamTron : 1000;
  if (phuongPhap === 'theo_moc_tien') {
    const baseMoney = kpiEvalBonusMoneyByMilestones(score, thuongCfg);
    return kpiRoundMoney(baseMoney * att, roundStep);
  }
  const ovrValid = luongHsOverride !== null && luongHsOverride !== undefined && luongHsOverride !== '' && Number.isFinite(Number(luongHsOverride));
  const baseHs = ovrValid ? Math.max(0, Number(luongHsOverride)) : Math.max(0, Number(luongHsMucTieu) || 0);
  const pct = Math.max(0, Number(tiLeThuong) || 0);
  return kpiRoundMoney(baseHs * (pct / 100) * att, roundStep);
}

function kpiMonthLastIso(thang) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(thang || ''));
  if (!m) return '9999-12-31';
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const lastDay = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return `${m[1]}-${m[2]}-${String(lastDay).padStart(2, '0')}`;
}

function kpiToIsoDate(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return '';
}

function kpiParseMoneyVal(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (v == null || v === '') return 0;
  const n = Number(String(v).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export function kpiResolveLuongHs(uObj, maNv, thang) {
  const maUp = cleanStr(maNv, 40).toUpperCase();
  if (!uObj || !maUp) return { amount: 0, source: 'none' };

  const ccEmpMap = uObj.lgcc && uObj.lgcc[thang] && uObj.lgcc[thang].emp;
  if (ccEmpMap && typeof ccEmpMap === 'object') {
    for (const k of Object.keys(ccEmpMap)) {
      if (k.trim().toUpperCase() === maUp) {
        const rec = ccEmpMap[k];
        if (rec && rec.hs !== '' && rec.hs != null && Number.isFinite(Number(rec.hs))) {
          return { amount: Math.max(0, Number(rec.hs)), source: 'ccns' };
        }
        break;
      }
    }
  }

  const lastIso = kpiMonthLastIso(thang);
  const data = uObj.data || {};
  const F = 'Lương hiệu suất mục tiêu';
  const hasF = x => x && x[F] !== '' && x[F] != null;

  const lsList = (Array.isArray(data.LS) ? data.LS : [])
    .filter(x => x && cleanStr(x['Mã NV'] || x.ma || '', 40).toUpperCase() === maUp && hasF(x))
    .map(x => ({ row: x, d: kpiToIsoDate(x['Ngày hiệu lực']) }))
    .filter(x => x.d && x.d <= lastIso)
    .sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));

  if (lsList.length) {
    return { amount: Math.max(0, kpiParseMoneyVal(lsList[lsList.length - 1].row[F])), source: 'ls' };
  }

  const hdList = (Array.isArray(data.HD) ? data.HD : [])
    .filter(x => x && cleanStr(x['Mã NV'] || x.ma || '', 40).toUpperCase() === maUp)
    .map(x => ({
      row: x,
      hl: kpiToIsoDate(x['Ngày hiệu lực']),
      het: kpiToIsoDate(x['Ngày hết hạn'])
    }))
    .filter(x => !x.hl || x.hl <= lastIso)
    .sort((a, b) => (a.hl < b.hl ? -1 : a.hl > b.hl ? 1 : 0));

  const liveHd = hdList.filter(x => !x.het || x.het >= lastIso);
  const picked = liveHd.length ? liveHd[liveHd.length - 1].row : (hdList.length ? hdList[hdList.length - 1].row : null);
  if (picked && hasF(picked)) {
    return { amount: Math.max(0, kpiParseMoneyVal(picked[F])), source: 'hd' };
  }
  return { amount: 0, source: 'none' };
}

export function kpiResolveAttendanceRatio(uObj, maNv, thang) {
  const maUp = cleanStr(maNv, 40).toUpperCase();
  if (!uObj || !maUp) return 1;

  const lockRows = uObj.lgm && uObj.lgm[thang] && uObj.lgm[thang].lock && uObj.lgm[thang].lock.rows;
  if (Array.isArray(lockRows)) {
    const found = lockRows.find(r => r && cleanStr(r.id || r.ma || '', 40).toUpperCase() === maUp);
    if (found && found.c && Number(found.c.std) > 0) {
      return Math.min(1, Math.max(0, Math.round(((Number(found.c.cong) || 0) / Number(found.c.std)) * 10000) / 10000));
    }
  }

  const ccRows = uObj.data && uObj.data.CC && Array.isArray(uObj.data.CC[thang]) ? uObj.data.CC[thang] : null;
  if (!ccRows || !ccRows.length) return 1;

  const khList = uObj.data && Array.isArray(uObj.data.KH) ? uObj.data.KH : [];
  const paidKh = new Set(['X', 'CT', 'P', 'L', '1/2', 'N1/2']);
  const unpaidKh = new Set(['KL', 'V', 'TS', 'O', 'K']);
  for (const kh of khList) {
    const code = cleanStr(kh['Ký hiệu'] || '', 20).toUpperCase();
    if (!code) continue;
    const paid = kh['Công ty trả lương'];
    if (paid === true || paid === 1 || /^(có|yes|true|1)$/i.test(String(paid || '').trim())) paidKh.add(code);
    else if (paid === false || paid === 0 || /^(không|no|false|0)$/i.test(String(paid || '').trim())) unpaidKh.add(code);
  }

  let cong = 0;
  let hasEmpRows = false;
  const workDates = new Set();
  for (const r of ccRows) {
    const kh = cleanStr(r['Ký hiệu'] || '', 20).toUpperCase();
    const dt = cleanStr(r['Ngày'] || '', 20);
    if (dt && /^(X|CT|P|L)$/.test(kh)) workDates.add(dt);
    if (cleanStr(r['Mã NV'] || r.ma || '', 40).toUpperCase() !== maUp) continue;
    hasEmpRows = true;
    if (/1\/2|NỬA|0[.,]5/i.test(kh)) cong += 0.5;
    else if (paidKh.has(kh) && !unpaidKh.has(kh)) cong += 1;
  }
  if (!hasEmpRows) return 1;
  const std = (uObj.lgset && Number(uObj.lgset.fxStd) > 0)
    ? Number(uObj.lgset.fxStd)
    : (workDates.size > 0 ? workDates.size : 26);
  return Math.min(1, Math.max(0, Math.round((cong / std) * 10000) / 10000));
}

// ---------- RBAC & Unit Scope ----------

async function loadSettingsPq(db) {
  try {
    const rows = (await db.prepare("SELECT v FROM qt_part WHERE k = 'settings' ORDER BY i").all()).results;
    if (!rows.length) return null;
    const parsed = JSON.parse(rows.map(r => r.v).join(''));
    return parsed && parsed.pq ? parsed.pq : null;
  } catch {
    return null;
  }
}

async function loadUnitsInScope(db, QS, helpers) {
  const rows = (await db.prepare("SELECT k FROM qt_kv WHERE k LIKE 'unit:%' ORDER BY k").all()).results;
  const out = [];
  for (const r of rows) {
    const uid = r.k.slice(5);
    if (!QS.unitOk(uid)) continue;
    const L = await helpers.xcLoad(db, r.k);
    const u = !L.loi && L.u ? L.u : null;
    const name = (u && (u.ten || u.name)) || uid;
    const allowPb = kpiExpandAllowedPb(QS, u);
    const pbs = new Set();
    const cvs = new Set();
    if (u && u.data && Array.isArray(u.data.NV)) {
      for (const nv of u.data.NV) {
        if (!nv || typeof nv !== 'object') continue;
        const pb = cleanStr(nv['Phòng ban'] || '', 80);
        const cv = cleanStr(nv['Chức vụ'] || '', 80);
        if (pb && (!allowPb || allowPb.has(pb.toLowerCase()))) pbs.add(pb);
        if (cv) cvs.add(cv);
      }
    }
    out.push({
      uid,
      ten: name,
      phong_ban: Array.from(pbs).sort(),
      chuc_vu: Array.from(cvs).sort()
    });
  }
  return out;
}

function kpiExpandAllowedPb(QS, uObj) {
  if (!QS || QS.sys || !Array.isArray(QS.pb) || !QS.pb.length) return null;
  const PB = (uObj && uObj.data && Array.isArray(uObj.data.PB)) ? uObj.data.PB : [];
  const byCode = {};
  const kids = {};
  for (const p of PB) {
    if (!p || p['Mã phòng ban'] == null || !p['Tên phòng ban']) continue;
    byCode[cleanStr(p['Mã phòng ban'], 80).toUpperCase()] = cleanStr(p['Tên phòng ban'], 100);
  }
  for (const p of PB) {
    if (!p) continue;
    const n = cleanStr(p['Tên phòng ban'] || '', 100);
    const cc = cleanStr(p['Thuộc phòng ban'] == null ? '' : p['Thuộc phòng ban'], 80).toUpperCase();
    const pn = cc ? byCode[cc] : '';
    if (n && pn && pn.toLowerCase() !== n.toLowerCase()) {
      const key = pn.toLowerCase();
      if (!kids[key]) kids[key] = [];
      kids[key].push(n);
    }
  }
  const q = QS.pb.map(x => cleanStr(x, 100)).filter(Boolean);
  const seen = new Set();
  for (let i = 0; i < q.length && i < 500; i++) {
    const low = q[i].toLowerCase();
    if (seen.has(low)) continue;
    seen.add(low);
    const sub = kids[low] || [];
    for (const s of sub) q.push(s);
  }
  return seen;
}

async function kpiLoadAllowedPb(db, uid, QS, helpers, uObj) {
  if (!QS || QS.sys || !Array.isArray(QS.pb) || !QS.pb.length) return null;
  let u = uObj || null;
  if (!u && helpers && typeof helpers.xcLoad === 'function') {
    const L = await helpers.xcLoad(db, 'unit:' + uid);
    if (!L.loi && L.u) u = L.u;
  }
  return kpiExpandAllowedPb(QS, u);
}

export async function kpiResolvePerms(db, uid, U, QS) {
  const full = {};
  KPI_PERM_KEYS.forEach(p => { full[p.key] = true; });
  if (QS.sys) return full;

  const none = {};
  KPI_PERM_KEYS.forEach(p => { none[p.key] = false; });

  const userCandidates = [];
  const pushCand = v => {
    const s = cleanStr(v || '', 80);
    if (s && !userCandidates.includes(s)) userCandidates.push(s);
  };
  pushCand(U && U.id);
  pushCand(U && U.user);
  const ma = cleanStr(U && U.ma || '', 80).toUpperCase();
  if (ma) {
    const pq = await loadSettingsPq(db);
    const pqUsers = pq && Array.isArray(pq.users) ? pq.users : [];
    const matched = pqUsers.find(x => x && !x.off && x.nv && cleanStr(x.nv, 80).toUpperCase() === ma);
    if (matched) {
      pushCand(matched.id);
      pushCand(matched.user);
      pushCand(matched.nv);
    }
    pushCand(ma);
  }

  for (const userId of userCandidates) {
    const uRow = await db.prepare(
      "SELECT quyen_json FROM ext_kpi_perm WHERE uid = ? AND doi_tuong_loai = 'user' AND doi_tuong_id = ?"
    ).bind(uid, userId).first();
    if (uRow) {
      const q = parseJsonSafe(uRow.quyen_json, {});
      KPI_PERM_KEYS.forEach(p => { none[p.key] = !!q[p.key]; });
      return none;
    }
  }

  const roleId = cleanStr(QS.role || '', 80);
  if (roleId) {
    const rRow = await db.prepare(
      "SELECT quyen_json FROM ext_kpi_perm WHERE uid = ? AND doi_tuong_loai = 'role' AND doi_tuong_id = ?"
    ).bind(uid, roleId).first();
    if (rRow) {
      const q = parseJsonSafe(rRow.quyen_json, {});
      KPI_PERM_KEYS.forEach(p => { none[p.key] = !!q[p.key]; });
      return none;
    }
  }

  return none;
}

async function kpiWriteLog(db, uid, hanhDong, chiTiet, actor, extra = {}) {
  try {
    await db.prepare(
      'INSERT INTO ext_kpi_log (uid, thang, phieu_id, ma_nv, hanh_dong, chi_tiet, nguoi_thuc_hien, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      uid,
      cleanStr(extra.thang || '', 10),
      cleanStr(extra.phieu_id || '', 60),
      cleanStr(extra.ma_nv || '', 40),
      cleanStr(hanhDong, 80),
      cleanStr(chiTiet, 500),
      cleanStr(actor, 100),
      Date.now()
    ).run();
  } catch { }
}

export async function kpiLoadChamCongStatsMonth(db, thang) {
  const stats = {};
  const ym = cleanStr(thang, 7);
  if (!/^\d{4}-\d{2}$/.test(ym)) return stats;
  const fromIso = `${ym}-01`;
  const toIso = `${ym}-31`;
  try {
    const xmRows = (await db.prepare(
      "SELECT ma, kieu, trang_thai FROM xin_muon WHERE ngay >= ? AND ngay <= ?"
    ).bind(fromIso, toIso).all()).results;
    for (const r of xmRows) {
      if (r.trang_thai === 'Đã duyệt') continue;
      const ma = cleanStr(r.ma, 40).toUpperCase();
      if (!ma) continue;
      const s = stats[ma] || (stats[ma] = { di_muon: 0, ve_som: 0, vang_khong_phep: 0 });
      if (r.kieu === 'muon') s.di_muon++;
      else if (r.kieu === 'som') s.ve_som++;
    }
  } catch { }
  return stats;
}

function kpiPickTemplateForEmp(templates, pb, cv, customTplId) {
  const active = (templates || []).filter(t => t.active);
  if (!active.length) return null;
  if (customTplId) {
    const picked = active.find(t => t.id === customTplId);
    if (picked) return picked;
  }
  const norm = s => cleanStr(s, 100).toLowerCase();
  const npb = norm(pb), ncv = norm(cv);
  return active.find(t => norm(t.phong_ban) === npb && norm(t.chuc_vu) === ncv && npb && ncv)
    || active.find(t => norm(t.phong_ban) === npb && !norm(t.chuc_vu) && npb)
    || active.find(t => !norm(t.phong_ban) && norm(t.chuc_vu) === ncv && ncv)
    || active.find(t => !norm(t.phong_ban) && !norm(t.chuc_vu))
    || active[0];
}

export async function kpiFindEmployeeUnit(db, ma, uidHint, helpers) {
  const maUp = cleanStr(ma, 40).toUpperCase();
  const keys = [];
  if (uidHint) keys.push('unit:' + uidHint);
  const all = (await db.prepare("SELECT k FROM qt_kv WHERE k LIKE 'unit:%' ORDER BY k").all()).results;
  for (const r of all) {
    if (!keys.includes(r.k)) keys.push(r.k);
  }
  for (const k of keys) {
    const L = await helpers.xcLoad(db, k);
    if (L.loi || !L.u || !L.u.data || !Array.isArray(L.u.data.NV)) continue;
    const emp = L.u.data.NV.find(e => e && cleanStr(e['Mã NV'] || e.ma || '', 40).toUpperCase() === maUp);
    if (emp) return { uid: k.slice(5), emp };
  }
  return null;
}

export async function kpiRefreshAutoForTicket(db, uid, thang, maNv, items, khoMap, ccStatsMap) {
  const maUp = cleanStr(maNv, 40).toUpperCase();
  const bkRowsAll = (await db.prepare(
    'SELECT ma_chi_so, gia_tri FROM ext_kpi_bang_ke WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ?'
  ).bind(uid, thang, maUp).all()).results;

  const byCode = {};
  for (const r of bkRowsAll) {
    const code = cleanStr(r.ma_chi_so, 60);
    if (!byCode[code]) byCode[code] = [];
    byCode[code].push(r);
  }

  const out = [];
  for (const it of (items || [])) {
    const k = khoMap[it.kho_id];
    const loai = k ? k.loai : it.loai;
    if (loai !== 'auto') { out.push(it); continue; }
    const nguon = k ? k.nguon : it.nguon;
    const huongTinh = k ? kpiNormalizeHuong(k.huong_tinh) : kpiNormalizeHuong(it.huong_tinh);
    const cf = k ? parseJsonSafe(k.cong_thuc_json, {}) : (it.cong_thuc || {});
    const cap = it.tran_vuot != null ? it.tran_vuot : (k && k.tran_vuot != null ? Number(k.tran_vuot) : null);

    let calc;
    if (nguon === 'cham_cong') {
      calc = kpiCalcChamCongValue(ccStatsMap[maUp] || {}, cf, cap);
    } else if (nguon === 'form') {
      const formId = cleanStr(cf.form_id, 60);
      const cheDo = cleanStr(cf.che_do_tinh, 20) || 'avg';
      const agg = formId ? await kpiAggregateFormMetric(db, uid, thang, maUp, it.kho_id, formId, cheDo) : { raw: null };
      if (agg.raw == null) {
        calc = { gia_tri_tho: null, diem_dat: 0 };
      } else {
        const tgt = cheDo === 'pct_target'
          ? (it.chi_tieu != null && it.chi_tieu !== '' ? Number(it.chi_tieu) : (cf.muc_chuan != null && cf.muc_chuan !== '' ? Number(cf.muc_chuan) : null))
          : (cf.muc_chuan != null && cf.muc_chuan !== '' ? Number(cf.muc_chuan) : null);
        const pct = kpiCalcScoreByDirection(agg.raw, tgt, huongTinh, cf, cap);
        calc = { gia_tri_tho: agg.raw, diem_dat: pct };
      }
    } else {
      const rows = byCode[cleanStr(cf.ma_chi_so, 60)] || [];
      calc = kpiCalcBangKeValue(rows, cf, cap, huongTinh);
    }
    out.push(Object.assign({}, it, {
      loai: 'auto',
      nguon,
      huong_tinh: huongTinh,
      cong_thuc: cf,
      gia_tri_tho: calc.gia_tri_tho,
      diem_auto: calc.diem_dat,
      diem_ql: calc.diem_dat
    }));
  }
  return out;
}

async function syncTicketAutoByKho(db, uid, thang, maNv, khoId, helpers) {
  const maUp = cleanStr(maNv, 40).toUpperCase();
  const ph = await db.prepare(
    "SELECT * FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ? AND trang_thai != 'da_chot'"
  ).bind(uid, thang, maUp).first();
  if (!ph) return;
  const items = parseJsonSafe(ph.chi_tiet_json, []);
  if (!items.some(it => it.kho_id === khoId && it.loai === 'auto')) return;
  const khoRows = (await db.prepare('SELECT * FROM ext_kpi_kho WHERE uid = ?').bind(uid).all()).results;
  const khoMap = Object.fromEntries(khoRows.map(k => [k.id, k]));
  const ccStatsMap = await kpiLoadChamCongStatsMonth(db, thang);
  const refreshed = await kpiRefreshAutoForTicket(db, uid, thang, maUp, items, khoMap, ccStatsMap);
  const calc = kpiCalcTicketTotal(refreshed);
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
  ).bind(JSON.stringify(calc.items), calc.tong_diem, finalScore, grade.hang, bonus, tienThuong, Date.now(), ph.id).run();
}

// ---------- Main Route Handler ----------

export async function kpiFetch(req, env, url, helpers) {
  const p = url.pathname;
  if (!p.startsWith('/api/ext/kpi/')) return null;

  const db = env.DB;
  await helpers.ensureSchema(db);
  const { json, bad } = helpers;
  const demo = helpers.isDemo(env, url);
  if (demo) return bad('Tính năng KPI chưa bật ở bản dùng thử.', 403);

  if (p.startsWith('/api/ext/kpi/mgr/')) {
    const mRes = await kpiMgrFetch(req, env, url, helpers);
    if (mRes) return mRes;
  }

  if (p.startsWith('/api/ext/kpi/forms') || p.startsWith('/api/ext/kpi/form/')) {
    const requireScopePermForForm = async (uid, permKey) => {
      const U = await helpers.qtUser(db, req);
      if (!U) return { err: bad('Phiên đăng nhập trang quản trị đã hết.', 401) };
      const QS = await helpers.qtScope(db, U);
      if (!uid) return { err: bad('Thiếu mã đơn vị (uid).') };
      const units = await loadUnitsInScope(db, QS, helpers);
      if (!units.some(u => u.uid === uid)) return { err: bad('Không có quyền truy cập đơn vị này.', 403) };
      const perms = await kpiResolvePerms(db, uid, U, QS);
      if (permKey && !perms[permKey]) return { err: bad('Bạn không có quyền thực hiện thao tác này.', 403) };
      return { perms, QS, U };
    };
    const fRes = await kpiFormFetch(req, env, url, helpers, {
      requireScopePerm: requireScopePermForForm,
      kpiFindEmployeeUnit,
      kpiLoadAllowedPb,
      kpiWriteLog,
      syncTicketAutoByKho: (d, u, th, m, k) => syncTicketAutoByKho(d, u, th, m, k, helpers)
    });
    if (fRes) return fRes;
  }

  // ---------- Employee self-service routes (app /) ----------
  if (p === '/api/ext/kpi/me' && req.method === 'GET') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const ma = cleanStr(s.nv.ma, 40).toUpperCase();
    const HS = await helpers.hoSoOf(db, ma);
    const found = await kpiFindEmployeeUnit(db, ma, HS && HS.uid, helpers);
    if (!found) return bad('Không tìm thấy đơn vị của nhân viên.', 404);
    const uid = found.uid;

    const reqThang = cleanStr(url.searchParams.get('thang') || '', 7);
    const histRowsRaw = (await db.prepare(
      'SELECT id, thang, quytac_id, trang_thai, diem_tu_cham, diem_ql, diem_dieu_chinh, ly_do_dieu_chinh, dieu_chinh_json, diem_chot, xep_loai, ti_le_thuong, luong_hs_muc_tieu, luong_hs_override, he_so_cong, tien_thuong, nhan_xet_nv, nhan_xet_ql, nguoi_duyet, cap_nhat, chot_at FROM ext_kpi_phieu WHERE uid = ? AND UPPER(ma_nv) = ? ORDER BY thang DESC LIMIT 18'
    ).bind(uid, ma).all()).results;
    const qtRowsMe = (await db.prepare('SELECT id, phuong_phap_thuong FROM ext_kpi_quytac WHERE uid = ?').bind(uid).all()).results;
    const qtPpMapMe = Object.fromEntries(qtRowsMe.map(q => [q.id, q.phuong_phap_thuong]));
    const histRows = histRowsRaw.map((h) => ({
      id: h.id,
      thang: h.thang,
      phuong_phap_thuong: qtPpMapMe[h.quytac_id] || 'theo_hang',
      trang_thai: h.trang_thai,
      diem_tu_cham: h.diem_tu_cham,
      diem_ql: h.diem_ql,
      diem_dieu_chinh: Number(h.diem_dieu_chinh) || 0,
      ly_do_dieu_chinh: h.ly_do_dieu_chinh || '',
      dieu_chinh_list: kpiParseDieuChinhList(h),
      diem_chot: h.diem_chot,
      xep_loai: h.xep_loai,
      ti_le_thuong: h.ti_le_thuong,
      luong_hs_muc_tieu: Number(h.luong_hs_muc_tieu) || 0,
      luong_hs_override: h.luong_hs_override != null ? Number(h.luong_hs_override) : null,
      he_so_cong: h.he_so_cong != null ? Number(h.he_so_cong) : 1,
      tien_thuong: Number(h.tien_thuong) || 0,
      nhan_xet_nv: h.nhan_xet_nv || '',
      nhan_xet_ql: h.nhan_xet_ql || '',
      nguoi_duyet: h.nguoi_duyet || '',
      cap_nhat: h.cap_nhat,
      chot_at: h.chot_at
    }));

    const targetThang = /^\d{4}-\d{2}$/.test(reqThang)
      ? reqThang
      : (histRows[0] ? histRows[0].thang : monthNowVn(Date.now()));

    const phieu = await db.prepare(
      'SELECT * FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ?'
    ).bind(uid, targetThang, ma).first();

    const ky = await db.prepare(
      'SELECT thang, trang_thai, han_tu_cham FROM ext_kpi_ky WHERE uid = ? AND thang = ?'
    ).bind(uid, targetThang).first();

    let qt = null;
    if (phieu && phieu.quytac_id) {
      qt = await db.prepare('SELECT ten, xep_loai_json, phuong_phap_thuong, nhan_ty_le_cong, lam_tron FROM ext_kpi_quytac WHERE id = ?').bind(phieu.quytac_id).first();
    }

    const kqLogs = (await db.prepare(
      'SELECT id, kho_id, ten_chi_so, don_vi, tac_dong_luong, tuan, lan_thu, thuc_dat, diem_pct, nguoi_nhap, vai_tro, ghi_chu, tao FROM ext_kpi_kq_log WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ? ORDER BY tuan ASC, lan_thu ASC, tao ASC'
    ).bind(uid, targetThang, ma).all()).results;

    return json({
      ok: true,
      uid,
      ma_nv: ma,
      thang: targetThang,
      current_tuan: kpiIsoWeek(Date.now()),
      ky: ky || null,
      kq_logs: kqLogs,
      phieu: phieu ? {
        id: phieu.id,
        thang: phieu.thang,
        trang_thai: phieu.trang_thai,
        chi_tiet: parseJsonSafe(phieu.chi_tiet_json, []),
        diem_tu_cham: phieu.diem_tu_cham,
        diem_ql: phieu.diem_ql,
        diem_dieu_chinh: Number(phieu.diem_dieu_chinh) || 0,
        ly_do_dieu_chinh: phieu.ly_do_dieu_chinh || '',
        dieu_chinh_list: kpiParseDieuChinhList(phieu),
        diem_chot: phieu.diem_chot,
        xep_loai: phieu.xep_loai,
        ti_le_thuong: phieu.ti_le_thuong,
        luong_hs_muc_tieu: Number(phieu.luong_hs_muc_tieu) || 0,
        luong_hs_override: phieu.luong_hs_override != null ? Number(phieu.luong_hs_override) : null,
        he_so_cong: phieu.he_so_cong != null ? Number(phieu.he_so_cong) : 1,
        tien_thuong: Number(phieu.tien_thuong) || 0,
        nhan_ty_le_cong: qt ? !!qt.nhan_ty_le_cong : false,
        lam_tron: qt && qt.lam_tron != null ? Number(qt.lam_tron) : 1000,
        nhan_xet_nv: phieu.nhan_xet_nv || '',
        nhan_xet_ql: phieu.nhan_xet_ql || '',
        nguoi_duyet: phieu.nguoi_duyet || '',
        quytac_ten: qt ? qt.ten : '',
        phuong_phap_thuong: qt ? qt.phuong_phap_thuong : 'theo_hang',
        cap_nhat: phieu.cap_nhat,
        chot_at: phieu.chot_at
      } : null,
      history: histRows
    });
  }

  if ((p === '/api/ext/kpi/me-save' || p === '/api/ext/kpi/me-submit') && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');

    const ma = cleanStr(s.nv.ma, 40).toUpperCase();
    const HS = await helpers.hoSoOf(db, ma);
    const found = await kpiFindEmployeeUnit(db, ma, HS && HS.uid, helpers);
    if (!found) return bad('Không tìm thấy đơn vị của nhân viên.', 404);
    const uid = found.uid;

    const thang = cleanStr(body.thang, 7);
    if (!/^\d{4}-\d{2}$/.test(thang)) return bad('Tháng không hợp lệ (YYYY-MM).');

    const ky = await db.prepare('SELECT trang_thai FROM ext_kpi_ky WHERE uid = ? AND thang = ?').bind(uid, thang).first();
    if (!ky || ky.trang_thai !== 'mo') return bad('Kỳ KPI tháng này đã khóa hoặc chưa mở.', 403);

    const phieu = await db.prepare(
      'SELECT * FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ?'
    ).bind(uid, thang, ma).first();
    if (!phieu) return bad('Bạn chưa được giao phiếu KPI tháng này.', 404);
    if (phieu.trang_thai === 'da_duyet' || phieu.trang_thai === 'da_chot') {
      return bad('Phiếu KPI đã được duyệt/chốt, không thể tự sửa.', 403);
    }

    const curItems = parseJsonSafe(phieu.chi_tiet_json, []);
    const scoreMap = body.scores && typeof body.scores === 'object' ? body.scores : {};
    const actualMap = body.actuals && typeof body.actuals === 'object' ? body.actuals : {};
    let tuChamTotal = 0;
    const nextItems = curItems.map(it => {
      const impact = it.tac_dong_luong === 0 ? 0 : 1;
      if (it.loai === 'auto') {
        const autoS = Number(it.diem_auto) || 0;
        if (impact !== 0) tuChamTotal += round2((autoS * (Number(it.trong_so) || 0)) / 100);
        return Object.assign({}, it, { tac_dong_luong: impact });
      }
      let nextVal = it.diem_tu_cham;
      let nextActual = it.thuc_dat_nv != null ? it.thuc_dat_nv : null;
      if (kpiItemUsesActual(it)) {
        const rawAct = actualMap[it.kho_id];
        if (rawAct !== '' && rawAct != null && Number.isFinite(Number(rawAct))) {
          nextActual = Math.max(0, Number(rawAct));
          nextVal = kpiCalcScoreByDirection(nextActual, it.chi_tieu, it.huong_tinh, it.cong_thuc, it.tran_vuot);
        } else if (rawAct === '') {
          nextActual = null;
          nextVal = null;
        }
      } else {
        const raw = scoreMap[it.kho_id];
        nextVal = raw === '' || raw == null ? it.diem_tu_cham : clampCap(raw, it.tran_vuot);
      }
      const eff = Number(nextVal) || 0;
      if (impact !== 0) tuChamTotal += round2((eff * (Number(it.trong_so) || 0)) / 100);
      return Object.assign({}, it, { tac_dong_luong: impact, thuc_dat_nv: nextActual, diem_tu_cham: nextVal });
    });

    const isSubmit = p === '/api/ext/kpi/me-submit';
    const nextStatus = isSubmit ? 'da_gui' : (phieu.trang_thai === 'da_gui' ? 'da_gui' : 'nhap');
    const nxNv = cleanStr(body.nhan_xet_nv, 1000);
    const now = Date.now();
    const tuan = kpiNormalizeWeek(body.tuan, now);

    await db.prepare(
      `UPDATE ext_kpi_phieu
       SET chi_tiet_json = ?, diem_tu_cham = ?, nhan_xet_nv = ?, trang_thai = ?, cap_nhat = ?
       WHERE id = ?`
    ).bind(JSON.stringify(nextItems), round2(tuChamTotal), nxNv, nextStatus, now, phieu.id).run();

    await kpiLogResultUpdates(db, {
      uid,
      thang,
      phieu_id: phieu.id,
      ma_nv: ma,
      tuan,
      nguoi_nhap: ma,
      vai_tro: 'nv',
      prevItems: curItems,
      nextItems,
      now,
      ghi_chu: nxNv
    });

    await kpiWriteLog(db, uid, isSubmit ? 'NV gửi tự chấm KPI' : 'NV lưu nháp tự chấm KPI', `Điểm tự chấm: ${round2(tuChamTotal)}% (${tuan})`, ma, { thang, phieu_id: phieu.id, ma_nv: ma });
    return json({ ok: true, trang_thai: nextStatus, diem_tu_cham: round2(tuChamTotal), tuan });
  }

  const U = await helpers.qtUser(db, req);
  if (!U) return bad('Phiên đăng nhập trang quản trị đã hết.', 401);
  const QS = await helpers.qtScope(db, U);
  const actor = U.user || U.nv || 'admin';

  // 1. Context (units, perms, metadata)
  if (p === '/api/ext/kpi/context' && req.method === 'GET') {
    const units = await loadUnitsInScope(db, QS, helpers);
    const reqUid = cleanStr(url.searchParams.get('uid') || '', 80);
    const activeUid = (reqUid && units.some(u => u.uid === reqUid))
      ? reqUid
      : (units[0] ? units[0].uid : '');
    const perms = activeUid ? await kpiResolvePerms(db, activeUid, U, QS) : {};
    const pq = QS.sys ? await loadSettingsPq(db) : null;
    return json({
      ok: true,
      sys: !!QS.sys,
      actor,
      uid: activeUid,
      units,
      perms,
      perm_defs: KPI_PERM_KEYS,
      pq: pq ? {
        roles: (pq.roles || []).map(r => ({ id: r.id, ten: r.t || r.ten || r.name || r.id, sys: !!r.sys })),
        users: (pq.users || []).filter(u => !u.off).map(u => ({ id: u.id || u.user, name: u.name || u.ten || u.user || '', user: u.user || '', nv: u.nv || '', role: u.role }))
      } : null
    });
  }

  // Helper check uid & perm
  async function requireScopePerm(uid, permKey) {
    if (!uid) return { err: bad('Thiếu mã đơn vị (uid).') };
    if (!QS.unitOk(uid)) return { err: bad('Không có quyền truy cập đơn vị này.', 403) };
    const perms = await kpiResolvePerms(db, uid, U, QS);
    if (permKey && !perms[permKey]) return { err: bad('Tài khoản chưa được cấp quyền: ' + permKey, 403) };
    return { perms };
  }

  // 2. Perms CRUD (sys only)
  if (p === '/api/ext/kpi/perms' && req.method === 'GET') {
    if (!QS.sys) return bad('Chỉ quản trị viên hệ thống mới xem được phân quyền KPI.', 403);
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    if (!uid) return bad('Thiếu uid.');
    const rows = (await db.prepare('SELECT * FROM ext_kpi_perm WHERE uid = ? ORDER BY doi_tuong_loai, doi_tuong_id').bind(uid).all()).results;
    return json({
      ok: true,
      items: rows.map(r => ({
        id: r.id,
        uid: r.uid,
        doi_tuong_loai: r.doi_tuong_loai,
        doi_tuong_id: r.doi_tuong_id,
        quyen: parseJsonSafe(r.quyen_json, {}),
        cap_nhat: r.cap_nhat
      }))
    });
  }

  if (p === '/api/ext/kpi/perms' && req.method === 'POST') {
    if (!QS.sys) return bad('Chỉ quản trị viên hệ thống mới sửa được phân quyền KPI.', 403);
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const loai = body.doi_tuong_loai === 'user' ? 'user' : (body.doi_tuong_loai === 'role' ? 'role' : '');
    const doiTuongId = cleanStr(body.doi_tuong_id, 80);
    if (!uid || !loai || !doiTuongId) return bad('Thiếu uid, loại đối tượng hoặc mã đối tượng.');

    if (body.reset) {
      await db.prepare('DELETE FROM ext_kpi_perm WHERE uid = ? AND doi_tuong_loai = ? AND doi_tuong_id = ?').bind(uid, loai, doiTuongId).run();
      await kpiWriteLog(db, uid, 'xóa ghi đè phân quyền KPI', `${loai}:${doiTuongId}`, actor);
      return json({ ok: true, reset: true });
    }

    const cleanQuyen = {};
    const qIn = body.quyen && typeof body.quyen === 'object' ? body.quyen : {};
    KPI_PERM_KEYS.forEach(k => { cleanQuyen[k.key] = !!qIn[k.key]; });

    const now = Date.now();
    const id = makeId('kperm');
    await db.prepare(
      `INSERT INTO ext_kpi_perm (id, uid, doi_tuong_loai, doi_tuong_id, quyen_json, cap_nhat)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(uid, doi_tuong_loai, doi_tuong_id)
       DO UPDATE SET quyen_json = excluded.quyen_json, cap_nhat = excluded.cap_nhat`
    ).bind(id, uid, loai, doiTuongId, JSON.stringify(cleanQuyen), now).run();

    await kpiWriteLog(db, uid, 'cập nhật phân quyền KPI', `${loai}:${doiTuongId}`, actor);
    return json({ ok: true });
  }

  // 3. Kho Tieu chi KPI
  if (p === '/api/ext/kpi/kho' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_kho && !chk.perms.kpi_template && !chk.perms.kpi_cham) {
      return bad('Không có quyền xem kho tiêu chí KPI.', 403);
    }
    const rows = (await db.prepare('SELECT * FROM ext_kpi_kho WHERE uid = ? ORDER BY active DESC, bo_phan, nhom, ten').bind(uid).all()).results;
    return json({
      ok: true,
      items: rows.map(r => ({
        id: r.id,
        uid: r.uid,
        ma: r.ma,
        ten: r.ten,
        nhom: r.nhom || '',
        bo_phan: r.bo_phan || '',
        huong_tinh: kpiNormalizeHuong(r.huong_tinh),
        don_vi: r.don_vi || '',
        mo_ta: r.mo_ta || '',
        loai: r.loai,
        nguon: r.nguon || '',
        cong_thuc: parseJsonSafe(r.cong_thuc_json, {}),
        tran_vuot: r.tran_vuot == null ? null : Number(r.tran_vuot),
        tac_dong_luong: r.tac_dong_luong == null ? 1 : (Number(r.tac_dong_luong) ? 1 : 0),
        active: !!r.active,
        cap_nhat: r.cap_nhat
      }))
    });
  }

  if (p === '/api/ext/kpi/kho/save' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_kho');
    if (chk.err) return chk.err;

    const ma = cleanStr(body.ma, 40).toUpperCase().replace(/\s+/g, '_');
    const ten = cleanStr(body.ten, 150);
    const nhom = cleanStr(body.nhom, 60);
    const boPhan = cleanStr(body.bo_phan, 60);
    const huongTinh = kpiNormalizeHuong(body.huong_tinh);
    const donVi = cleanStr(body.don_vi, 40);
    const moTa = cleanStr(body.mo_ta, 400);
    const loai = body.loai === 'auto' ? 'auto' : 'manual';
    const nguon = loai === 'auto' ? (body.nguon === 'cham_cong' ? 'cham_cong' : (body.nguon === 'form' ? 'form' : 'bang_ke')) : '';
    const congThuc = body.cong_thuc && typeof body.cong_thuc === 'object' ? body.cong_thuc : {};
    const tranVuot = body.tran_vuot === '' || body.tran_vuot == null ? null : Number(body.tran_vuot);
    const tacDongLuong = body.tac_dong_luong === 0 || body.tac_dong_luong === '0' || body.tac_dong_luong === false ? 0 : 1;

    if (!ma || !ten) return bad('Mã tiêu chí và Tên tiêu chí không được để trống.');
    if (tranVuot !== null && (!Number.isFinite(tranVuot) || tranVuot <= 0)) {
      return bad('Trần vượt (%) phải là số dương hoặc để trống.');
    }
    if (loai === 'auto' && nguon === 'bang_ke' && !cleanStr(congThuc.ma_chi_so, 60)) {
      return bad('Tiêu chí tự động từ bảng kê phải khai báo mã chỉ số.');
    }
    if (loai === 'auto' && nguon === 'form' && !cleanStr(congThuc.form_id, 60)) {
      return bad('Tiêu chí tự động từ Form báo cáo phải chọn Form liên kết.');
    }

    const now = Date.now();
    const id = cleanStr(body.id, 60);
    if (id) {
      try {
        await db.prepare(
          `UPDATE ext_kpi_kho
           SET ma = ?, ten = ?, nhom = ?, bo_phan = ?, huong_tinh = ?, don_vi = ?, mo_ta = ?, loai = ?, nguon = ?, cong_thuc_json = ?, tran_vuot = ?, tac_dong_luong = ?, cap_nhat = ?
           WHERE id = ? AND uid = ?`
        ).bind(ma, ten, nhom, boPhan, huongTinh, donVi, moTa, loai, nguon, JSON.stringify(congThuc), tranVuot, tacDongLuong, now, id, uid).run();
      } catch (e) {
        if (/unique/i.test(String(e && e.message))) return bad(`Mã tiêu chí "${ma}" đã tồn tại.`);
        throw e;
      }
      await kpiWriteLog(db, uid, 'sửa tiêu chí KPI', `${ma} - ${ten}`, actor);
      return json({ ok: true, id });
    }

    const newId = makeId('kkho');
    try {
      await db.prepare(
        `INSERT INTO ext_kpi_kho (id, uid, ma, ten, nhom, bo_phan, huong_tinh, don_vi, mo_ta, loai, nguon, cong_thuc_json, tran_vuot, tac_dong_luong, active, tao, cap_nhat)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      ).bind(newId, uid, ma, ten, nhom, boPhan, huongTinh, donVi, moTa, loai, nguon, JSON.stringify(congThuc), tranVuot, tacDongLuong, now, now).run();
    } catch (e) {
      if (/unique/i.test(String(e && e.message))) return bad(`Mã tiêu chí "${ma}" đã tồn tại.`);
      throw e;
    }
    await kpiWriteLog(db, uid, 'thêm tiêu chí KPI', `${ma} - ${ten}`, actor);
    return json({ ok: true, id: newId });
  }

  if (p === '/api/ext/kpi/kho/toggle' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_kho');
    if (chk.err) return chk.err;
    const id = cleanStr(body.id, 60);
    if (!id) return bad('Thiếu id.');
    const active = body.active ? 1 : 0;
    await db.prepare('UPDATE ext_kpi_kho SET active = ?, cap_nhat = ? WHERE id = ? AND uid = ?').bind(active, Date.now(), id, uid).run();
    return json({ ok: true });
  }

  if (p === '/api/ext/kpi/kho/delete' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_kho');
    if (chk.err) return chk.err;
    const id = cleanStr(body.id, 60);
    if (!id) return bad('Thiếu id.');

    const tpls = (await db.prepare('SELECT id, ten, tieu_chi_json FROM ext_kpi_template WHERE uid = ?').bind(uid).all()).results;
    const usedTpl = tpls.find(t => parseJsonSafe(t.tieu_chi_json, []).some(x => x.kho_id === id));
    if (usedTpl) return bad(`Không thể xóa: Tiêu chí đang được dùng trong Template "${usedTpl.ten}". Hãy dùng chức năng Tắt.`);

    const phs = (await db.prepare('SELECT id, thang, ma_nv, chi_tiet_json FROM ext_kpi_phieu WHERE uid = ?').bind(uid).all()).results;
    const usedPh = phs.find(ph => parseJsonSafe(ph.chi_tiet_json, []).some(x => x.kho_id === id));
    if (usedPh) return bad(`Không thể xóa: Tiêu chí đã phát sinh trong phiếu KPI (${usedPh.thang} - ${usedPh.ma_nv}). Hãy dùng chức năng Tắt.`);

    await db.prepare('DELETE FROM ext_kpi_kho WHERE id = ? AND uid = ?').bind(id, uid).run();
    await kpiWriteLog(db, uid, 'xóa tiêu chí KPI', id, actor);
    return json({ ok: true });
  }

  // 4. Quy tac Xep loai & Tinh thuong
  if (p === '/api/ext/kpi/quytac' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_template && !chk.perms.kpi_cham && !chk.perms.kpi_baocao) {
      return bad('Không có quyền xem bộ quy tắc KPI.', 403);
    }
    const rows = (await db.prepare('SELECT * FROM ext_kpi_quytac WHERE uid = ? ORDER BY active DESC, ten').bind(uid).all()).results;
    return json({
      ok: true,
      items: rows.map(r => ({
        id: r.id,
        uid: r.uid,
        ten: r.ten,
        xep_loai: parseJsonSafe(r.xep_loai_json, []),
        phuong_phap_thuong: r.phuong_phap_thuong,
        thuong: parseJsonSafe(r.thuong_json, {}),
        nhan_ty_le_cong: !!r.nhan_ty_le_cong,
        lam_tron: r.lam_tron != null ? Number(r.lam_tron) : 1000,
        active: !!r.active,
        cap_nhat: r.cap_nhat
      }))
    });
  }

  if (p === '/api/ext/kpi/quytac/save' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_template');
    if (chk.err) return chk.err;

    const ten = cleanStr(body.ten, 150);
    const xepLoai = Array.isArray(body.xep_loai) ? body.xep_loai : [];
    const pp = body.phuong_phap_thuong === 'tuyen_tinh'
      ? 'tuyen_tinh'
      : (body.phuong_phap_thuong === 'theo_moc_tien' ? 'theo_moc_tien' : 'theo_hang');
    const thuong = body.thuong && typeof body.thuong === 'object' ? body.thuong : {};
    const nhanTyLeCong = body.nhan_ty_le_cong ? 1 : 0;
    const lamTronRaw = Number(body.lam_tron);
    const lamTron = [1, 100, 1000, 10000].includes(lamTronRaw) ? lamTronRaw : 1000;

    if (!ten) return bad('Tên bộ quy tắc không được để trống.');
    if (!xepLoai.length) return bad('Cần ít nhất 1 ngưỡng xếp loại.');

    const now = Date.now();
    const id = cleanStr(body.id, 60);
    if (id) {
      await db.prepare(
        `UPDATE ext_kpi_quytac
         SET ten = ?, xep_loai_json = ?, phuong_phap_thuong = ?, thuong_json = ?, nhan_ty_le_cong = ?, lam_tron = ?, cap_nhat = ?
         WHERE id = ? AND uid = ?`
      ).bind(ten, JSON.stringify(xepLoai), pp, JSON.stringify(thuong), nhanTyLeCong, lamTron, now, id, uid).run();
      await kpiWriteLog(db, uid, 'sửa bộ quy tắc KPI', ten, actor);
      return json({ ok: true, id });
    }
    const newId = makeId('kqt');
    await db.prepare(
      `INSERT INTO ext_kpi_quytac (id, uid, ten, xep_loai_json, phuong_phap_thuong, thuong_json, nhan_ty_le_cong, lam_tron, active, tao, cap_nhat)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    ).bind(newId, uid, ten, JSON.stringify(xepLoai), pp, JSON.stringify(thuong), nhanTyLeCong, lamTron, now, now).run();
    await kpiWriteLog(db, uid, 'thêm bộ quy tắc KPI', ten, actor);
    return json({ ok: true, id: newId });
  }

  if (p === '/api/ext/kpi/quytac/toggle' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_template');
    if (chk.err) return chk.err;
    const id = cleanStr(body.id, 60);
    if (!id) return bad('Thiếu id.');
    const active = body.active ? 1 : 0;
    await db.prepare('UPDATE ext_kpi_quytac SET active = ?, cap_nhat = ? WHERE id = ? AND uid = ?').bind(active, Date.now(), id, uid).run();
    return json({ ok: true });
  }

  if (p === '/api/ext/kpi/quytac/delete' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_template');
    if (chk.err) return chk.err;
    const id = cleanStr(body.id, 60);
    if (!id) return bad('Thiếu id.');

    const usedTpl = await db.prepare('SELECT ten FROM ext_kpi_template WHERE uid = ? AND quytac_id = ? LIMIT 1').bind(uid, id).first();
    if (usedTpl) return bad(`Không thể xóa: Quy tắc đang được dùng trong Template "${usedTpl.ten}". Hãy dùng chức năng Tắt.`);
    const usedPh = await db.prepare('SELECT thang, ma_nv FROM ext_kpi_phieu WHERE uid = ? AND quytac_id = ? LIMIT 1').bind(uid, id).first();
    if (usedPh) return bad(`Không thể xóa: Quy tắc đã được dùng trong phiếu KPI (${usedPh.thang} - ${usedPh.ma_nv}). Hãy dùng chức năng Tắt.`);

    await db.prepare('DELETE FROM ext_kpi_quytac WHERE id = ? AND uid = ?').bind(id, uid).run();
    await kpiWriteLog(db, uid, 'xóa bộ quy tắc KPI', id, actor);
    return json({ ok: true });
  }

  if (p === '/api/ext/kpi/quytac/preview' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const score = Number(body.score);
    if (!Number.isFinite(score)) return bad('Điểm thử nghiệm không hợp lệ.');
    const xepLoai = Array.isArray(body.xep_loai) ? body.xep_loai : [];
    const pp = body.phuong_phap_thuong === 'tuyen_tinh'
      ? 'tuyen_tinh'
      : (body.phuong_phap_thuong === 'theo_moc_tien' ? 'theo_moc_tien' : 'theo_hang');
    const thuong = body.thuong && typeof body.thuong === 'object' ? body.thuong : {};
    const grade = kpiEvalGrade(score, xepLoai);
    const bonus = kpiEvalBonus(score, grade, pp, thuong);
    const luongHs = Number(body.luong_hs);
    const heSoCong = body.he_so_cong != null && body.he_so_cong !== '' ? Number(body.he_so_cong) : 1;
    const nhanTyLeCong = !!body.nhan_ty_le_cong;
    const lamTron = body.lam_tron != null ? Number(body.lam_tron) : 1000;
    const tienThuong = (pp === 'theo_moc_tien' || (Number.isFinite(luongHs) && luongHs > 0))
      ? kpiEvalBonusAmount({ luongHsMucTieu: luongHs, tiLeThuong: bonus, heSoCong, nhanTyLeCong, lamTron, score, phuongPhap: pp, thuongCfg: thuong })
      : 0;
    return json({ ok: true, score: round2(score), grade, ti_le_thuong: bonus, tien_thuong: tienThuong });
  }

  // 5. Template KPI
  if (p === '/api/ext/kpi/template' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_template && !chk.perms.kpi_ky && !chk.perms.kpi_cham) {
      return bad('Không có quyền xem template KPI.', 403);
    }
    const rows = (await db.prepare('SELECT * FROM ext_kpi_template WHERE uid = ? ORDER BY active DESC, ten').bind(uid).all()).results;
    return json({
      ok: true,
      items: rows.map(r => ({
        id: r.id,
        uid: r.uid,
        ten: r.ten,
        phong_ban: r.phong_ban || '',
        chuc_vu: r.chuc_vu || '',
        quytac_id: r.quytac_id,
        tieu_chi: parseJsonSafe(r.tieu_chi_json, []),
        active: !!r.active,
        cap_nhat: r.cap_nhat
      }))
    });
  }

  if (p === '/api/ext/kpi/template/save' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_template');
    if (chk.err) return chk.err;

    const ten = cleanStr(body.ten, 150);
    const pb = cleanStr(body.phong_ban, 100);
    const cv = cleanStr(body.chuc_vu, 100);
    const quytacId = cleanStr(body.quytac_id, 60);
    const tieuChi = Array.isArray(body.tieu_chi) ? body.tieu_chi : [];

    if (!ten || !quytacId) return bad('Tên template và Bộ quy tắc không được để trống.');
    if (!tieuChi.length) return bad('Template phải có ít nhất 1 tiêu chí.');

    let sumWeight = 0;
    let hasPayrollItems = false;
    const cleanItems = [];
    for (const tc of tieuChi) {
      const khoId = cleanStr(tc.kho_id, 60);
      const impact = (tc.tac_dong_luong === 0 || tc.tac_dong_luong === '0' || tc.tac_dong_luong === false) ? 0 : 1;
      const w = Number(tc.trong_so);
      if (!khoId || !Number.isFinite(w) || w < 0) {
        return bad('Trọng số không được âm.');
      }
      if (impact !== 0) {
        hasPayrollItems = true;
        sumWeight += w;
      }
      const tv = tc.tran_vuot_rieng === '' || tc.tran_vuot_rieng == null ? null : Number(tc.tran_vuot_rieng);
      const ct = tc.chi_tieu_mac_dinh === '' || tc.chi_tieu_mac_dinh == null ? null : Number(tc.chi_tieu_mac_dinh);
      cleanItems.push({
        kho_id: khoId,
        trong_so: round2(w),
        tac_dong_luong: impact,
        tran_vuot_rieng: tv,
        chi_tieu_mac_dinh: (ct != null && Number.isFinite(ct) && ct > 0) ? ct : null
      });
    }
    const qtForTpl = await db.prepare('SELECT phuong_phap_thuong FROM ext_kpi_quytac WHERE id = ? AND uid = ?').bind(quytacId, uid).first();
    const isPointTpl = qtForTpl && qtForTpl.phuong_phap_thuong === 'theo_moc_tien';
    if (!isPointTpl && hasPayrollItems && Math.abs(sumWeight - 100) > 0.01) {
      return bad(`Tổng trọng số các tiêu chí tác động bảng lương phải bằng 100% (hiện tại: ${round2(sumWeight)}%).`);
    }

    const now = Date.now();
    const id = cleanStr(body.id, 60);
    if (id) {
      await db.prepare(
        `UPDATE ext_kpi_template
         SET ten = ?, phong_ban = ?, chuc_vu = ?, quytac_id = ?, tieu_chi_json = ?, cap_nhat = ?
         WHERE id = ? AND uid = ?`
      ).bind(ten, pb, cv, quytacId, JSON.stringify(cleanItems), now, id, uid).run();
      await kpiWriteLog(db, uid, 'sửa template KPI', ten, actor);
      return json({ ok: true, id });
    }
    const newId = makeId('ktpl');
    await db.prepare(
      `INSERT INTO ext_kpi_template (id, uid, ten, phong_ban, chuc_vu, quytac_id, tieu_chi_json, active, tao, cap_nhat)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    ).bind(newId, uid, ten, pb, cv, quytacId, JSON.stringify(cleanItems), now, now).run();
    await kpiWriteLog(db, uid, 'thêm template KPI', ten, actor);
    return json({ ok: true, id: newId });
  }

  if (p === '/api/ext/kpi/template/toggle' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_template');
    if (chk.err) return chk.err;
    const id = cleanStr(body.id, 60);
    if (!id) return bad('Thiếu id.');
    const active = body.active ? 1 : 0;
    await db.prepare('UPDATE ext_kpi_template SET active = ?, cap_nhat = ? WHERE id = ? AND uid = ?').bind(active, Date.now(), id, uid).run();
    return json({ ok: true });
  }

  if (p === '/api/ext/kpi/template/delete' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_template');
    if (chk.err) return chk.err;
    const id = cleanStr(body.id, 60);
    if (!id) return bad('Thiếu id.');

    const usedPh = await db.prepare('SELECT thang, ma_nv FROM ext_kpi_phieu WHERE uid = ? AND template_id = ? LIMIT 1').bind(uid, id).first();
    if (usedPh) return bad(`Không thể xóa: Template đã được dùng trong phiếu KPI (${usedPh.thang} - ${usedPh.ma_nv}). Hãy dùng chức năng Tắt.`);

    await db.prepare('DELETE FROM ext_kpi_template WHERE id = ? AND uid = ?').bind(id, uid).run();
    await kpiWriteLog(db, uid, 'xóa template KPI', id, actor);
    return json({ ok: true });
  }

  // 6. Bang ke du lieu ngoai (kpi_bang_ke)
  if (p === '/api/ext/kpi/bang-ke' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const chk = await requireScopePerm(uid, 'kpi_bang_ke');
    if (chk.err) return chk.err;
    const thang = cleanStr(url.searchParams.get('thang') || '', 7);
    const maChiSo = cleanStr(url.searchParams.get('ma_chi_so') || '', 60);
    const maNv = cleanStr(url.searchParams.get('ma_nv') || '', 40).toUpperCase();

    let sql = 'SELECT * FROM ext_kpi_bang_ke WHERE uid = ?';
    const args = [uid];
    if (thang) { sql += ' AND thang = ?'; args.push(thang); }
    if (maChiSo) { sql += ' AND ma_chi_so = ?'; args.push(maChiSo); }
    if (maNv) { sql += ' AND UPPER(ma_nv) = ?'; args.push(maNv); }
    sql += ' ORDER BY tao DESC LIMIT 300';

    const rows = (await db.prepare(sql).bind(...args).all()).results;
    return json({ ok: true, items: rows });
  }

  if (p === '/api/ext/kpi/bang-ke/import' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_bang_ke');
    if (chk.err) return chk.err;

    const thang = cleanStr(body.thang, 7);
    if (!/^\d{4}-\d{2}$/.test(thang)) return bad('Tháng không hợp lệ (YYYY-MM).');
    const nguonDay = cleanStr(body.nguon_day || 'csv', 20);
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) return bad('Danh sách dữ liệu trống.');
    if (items.length > 500) return bad('Mỗi lần nhập tối đa 500 dòng.');

    const now = Date.now();
    const stmts = [];
    for (const it of items) {
      const maNv = cleanStr(it.ma_nv, 40).toUpperCase();
      const maChiSo = cleanStr(it.ma_chi_so, 60);
      const val = Number(it.gia_tri);
      if (!maNv || !maChiSo || !Number.isFinite(val)) {
        return bad('Mỗi dòng phải có Mã NV, Mã chỉ số và Giá trị số hợp lệ.');
      }
      stmts.push(
        db.prepare(
          'INSERT INTO ext_kpi_bang_ke (id, uid, thang, ma_nv, ma_chi_so, gia_tri, ngay, nguon_day, ghi_chu, nguoi_tao, tao) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(makeId('kbk'), uid, thang, maNv, maChiSo, val, cleanStr(it.ngay || '', 20), nguonDay, cleanStr(it.ghi_chu || '', 200), actor, now)
      );
    }
    await db.batch(stmts);
    await kpiWriteLog(db, uid, 'nhập bảng kê KPI', `${thang}: ${stmts.length} dòng (${nguonDay})`, actor, { thang });
    return json({ ok: true, inserted: stmts.length });
  }

  if (p === '/api/ext/kpi/bang-ke/delete' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_bang_ke');
    if (chk.err) return chk.err;
    const id = cleanStr(body.id, 60);
    if (!id) return bad('Thiếu id.');
    await db.prepare('DELETE FROM ext_kpi_bang_ke WHERE id = ? AND uid = ?').bind(id, uid).run();
    return json({ ok: true });
  }

  // 7. Ky KPI & Sinh phieu / Tinh lai tu dong / Chot ky
  if (p === '/api/ext/kpi/ky' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_ky && !chk.perms.kpi_cham && !chk.perms.kpi_baocao) {
      return bad('Không có quyền xem kỳ KPI.', 403);
    }
    const rows = (await db.prepare('SELECT * FROM ext_kpi_ky WHERE uid = ? ORDER BY thang DESC LIMIT 24').bind(uid).all()).results;
    return json({ ok: true, items: rows });
  }

  if (p === '/api/ext/kpi/ky/open' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_ky');
    if (chk.err) return chk.err;

    const thang = cleanStr(body.thang, 7);
    if (!/^\d{4}-\d{2}$/.test(thang)) return bad('Tháng không hợp lệ (YYYY-MM).');
    const hanTuCham = cleanStr(body.han_tu_cham || '', 10);

    const L = await helpers.xcLoad(db, 'unit:' + uid);
    if (L.loi || !L.u || !L.u.data || !Array.isArray(L.u.data.NV)) {
      return bad('Chưa có dữ liệu nhân sự của đơn vị này.', 404);
    }

    const khoRows = (await db.prepare('SELECT * FROM ext_kpi_kho WHERE uid = ?').bind(uid).all()).results;
    const khoMap = Object.fromEntries(khoRows.map(k => [k.id, k]));
    const qtRows = (await db.prepare('SELECT * FROM ext_kpi_quytac WHERE uid = ?').bind(uid).all()).results;
    const qtMap = Object.fromEntries(qtRows.map(q => [q.id, q]));
    const tplRows = (await db.prepare('SELECT * FROM ext_kpi_template WHERE uid = ? AND active = 1').bind(uid).all()).results;
    if (!tplRows.length) return bad('Cần tạo ít nhất 1 Template KPI đang bật trước khi mở kỳ.');
    const empTplRows = (await db.prepare('SELECT ma_nv, template_id FROM ext_kpi_emp_tpl WHERE uid = ?').bind(uid).all()).results;
    const empTplMap = Object.fromEntries(empTplRows.map(r => [cleanStr(r.ma_nv, 40).toUpperCase(), r.template_id]));

    const now = Date.now();
    await db.prepare(
      `INSERT INTO ext_kpi_ky (id, uid, thang, trang_thai, han_tu_cham, nguoi_mo, tao)
       VALUES (?, ?, ?, 'mo', ?, ?, ?)
       ON CONFLICT(uid, thang) DO UPDATE SET han_tu_cham = excluded.han_tu_cham`
    ).bind(makeId('kky'), uid, thang, hanTuCham, actor, now).run();

    const ccStatsMap = await kpiLoadChamCongStatsMonth(db, thang);
    let created = 0;

    for (const emp of L.u.data.NV) {
      if (!emp || typeof emp !== 'object') continue;
      if (cleanStr(emp['Ngày nghỉ việc'] || '', 20)) continue;
      const maNv = cleanStr(emp['Mã NV'] || emp.ma || '', 40).toUpperCase();
      if (!maNv) continue;

      const exist = await db.prepare('SELECT id FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ?').bind(uid, thang, maNv).first();
      if (exist) continue;

      const pb = cleanStr(emp['Phòng ban'] || '', 100);
      const cv = cleanStr(emp['Chức vụ'] || '', 100);
      const tenNv = cleanStr(emp['Họ và tên'] || emp.ten || maNv, 120);
      const tpl = kpiPickTemplateForEmp(tplRows, pb, cv, empTplMap[maNv]);
      if (!tpl) continue;

      const tplItems = parseJsonSafe(tpl.tieu_chi_json, []);
      const rawItems = tplItems.map(ti => {
        const k = khoMap[ti.kho_id];
        return {
          kho_id: ti.kho_id,
          ma: k ? k.ma : '',
          ten: k ? k.ten : ti.kho_id,
          nhom: k ? (k.nhom || '') : '',
          bo_phan: k ? (k.bo_phan || '') : '',
          huong_tinh: k ? kpiNormalizeHuong(k.huong_tinh) : 'tang',
          cong_thuc: k ? parseJsonSafe(k.cong_thuc_json, {}) : {},
          don_vi: k ? (k.don_vi || '') : '',
          loai: k ? k.loai : 'manual',
          nguon: k ? k.nguon : '',
          trong_so: Number(ti.trong_so) || 0,
          tac_dong_luong: ti.tac_dong_luong != null ? (Number(ti.tac_dong_luong) ? 1 : 0) : (k && k.tac_dong_luong != null ? (Number(k.tac_dong_luong) ? 1 : 0) : 1),
          tran_vuot: ti.tran_vuot_rieng != null ? Number(ti.tran_vuot_rieng) : (k && k.tran_vuot != null ? Number(k.tran_vuot) : null),
          chi_tieu: ti.chi_tieu_mac_dinh != null ? Number(ti.chi_tieu_mac_dinh) : null,
          thuc_dat_nv: null,
          gia_tri_tho: null,
          diem_tu_cham: null,
          diem_auto: null,
          diem_ql: null
        };
      });

      const computedItems = await kpiRefreshAutoForTicket(db, uid, thang, maNv, rawItems, khoMap, ccStatsMap);
      const ticketRes = kpiCalcTicketTotal(computedItems);
      const qt = qtMap[tpl.quytac_id];
      const xlRules = qt ? parseJsonSafe(qt.xep_loai_json, []) : [];
      const thuongCfg = qt ? parseJsonSafe(qt.thuong_json, {}) : {};
      const grade = kpiEvalGrade(ticketRes.tong_diem, xlRules);
      const bonus = qt ? kpiEvalBonus(ticketRes.tong_diem, grade, qt.phuong_phap_thuong, thuongCfg) : 0;
      const hsInfo = kpiResolveLuongHs(L.u, maNv, thang);
      const heSoCong = kpiResolveAttendanceRatio(L.u, maNv, thang);
      const tienThuong = qt ? kpiEvalBonusAmount({
        luongHsMucTieu: hsInfo.amount,
        luongHsOverride: null,
        tiLeThuong: bonus,
        heSoCong,
        nhanTyLeCong: !!qt.nhan_ty_le_cong,
        lamTron: qt.lam_tron != null ? Number(qt.lam_tron) : 1000,
        score: ticketRes.tong_diem,
        phuongPhap: qt.phuong_phap_thuong,
        thuongCfg
      }) : 0;

      await db.prepare(
        `INSERT INTO ext_kpi_phieu
         (id, uid, thang, ma_nv, ten_nv, pb, chuc_vu, template_id, quytac_id, trang_thai, chi_tiet_json, diem_tu_cham, diem_ql, diem_chot, xep_loai, ti_le_thuong, luong_hs_muc_tieu, luong_hs_override, he_so_cong, tien_thuong, cap_nhat)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'nhap', ?, 0, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`
      ).bind(
        makeId('kph'), uid, thang, maNv, tenNv, pb, cv, tpl.id, tpl.quytac_id,
        JSON.stringify(ticketRes.items), ticketRes.tong_diem, ticketRes.tong_diem, grade.hang, bonus,
        hsInfo.amount, heSoCong, tienThuong, now
      ).run();
      created++;
    }

    await kpiWriteLog(db, uid, 'mở kỳ KPI', `${thang}: tạo mới ${created} phiếu`, actor, { thang });
    return json({ ok: true, thang, created });
  }

  if (p === '/api/ext/kpi/ky/recalc-auto' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_ky');
    if (chk.err) return chk.err;
    const thang = cleanStr(body.thang, 7);
    if (!/^\d{4}-\d{2}$/.test(thang)) return bad('Tháng không hợp lệ.');

    const khoRows = (await db.prepare('SELECT * FROM ext_kpi_kho WHERE uid = ?').bind(uid).all()).results;
    const khoMap = Object.fromEntries(khoRows.map(k => [k.id, k]));
    const qtRows = (await db.prepare('SELECT * FROM ext_kpi_quytac WHERE uid = ?').bind(uid).all()).results;
    const qtMap = Object.fromEntries(qtRows.map(q => [q.id, q]));
    const ccStatsMap = await kpiLoadChamCongStatsMonth(db, thang);
    const L = await helpers.xcLoad(db, 'unit:' + uid);
    const uObj = !L.loi && L.u ? L.u : null;

    const phieus = (await db.prepare("SELECT * FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND trang_thai != 'da_chot'").bind(uid, thang).all()).results;
    const now = Date.now();
    for (const ph of phieus) {
      const items = parseJsonSafe(ph.chi_tiet_json, []);
      const refreshed = await kpiRefreshAutoForTicket(db, uid, thang, ph.ma_nv, items, khoMap, ccStatsMap);
      const calc = kpiCalcTicketTotal(refreshed);
      const adj = Number(ph.diem_dieu_chinh) || 0;
      const finalScore = Math.max(0, round2(calc.tong_diem + adj));
      const qt = qtMap[ph.quytac_id];
      const xlRules = qt ? parseJsonSafe(qt.xep_loai_json, []) : [];
      const thuongCfg = qt ? parseJsonSafe(qt.thuong_json, {}) : {};
      const grade = kpiEvalGrade(finalScore, xlRules);
      const bonus = qt ? kpiEvalBonus(finalScore, grade, qt.phuong_phap_thuong, thuongCfg) : 0;
      const luongHsMucTieu = uObj ? kpiResolveLuongHs(uObj, ph.ma_nv, thang).amount : (Number(ph.luong_hs_muc_tieu) || 0);
      const heSoCong = uObj ? kpiResolveAttendanceRatio(uObj, ph.ma_nv, thang) : (ph.he_so_cong != null ? Number(ph.he_so_cong) : 1);
      const tienThuong = qt ? kpiEvalBonusAmount({
        luongHsMucTieu,
        luongHsOverride: ph.luong_hs_override,
        tiLeThuong: bonus,
        heSoCong,
        nhanTyLeCong: !!qt.nhan_ty_le_cong,
        lamTron: qt.lam_tron != null ? Number(qt.lam_tron) : 1000,
        score: finalScore,
        phuongPhap: qt.phuong_phap_thuong,
        thuongCfg
      }) : 0;

      await db.prepare(
        'UPDATE ext_kpi_phieu SET chi_tiet_json = ?, diem_ql = ?, diem_chot = ?, xep_loai = ?, ti_le_thuong = ?, luong_hs_muc_tieu = ?, he_so_cong = ?, tien_thuong = ?, cap_nhat = ? WHERE id = ?'
      ).bind(JSON.stringify(calc.items), calc.tong_diem, finalScore, grade.hang, bonus, luongHsMucTieu, heSoCong, tienThuong, now, ph.id).run();
    }
    await kpiWriteLog(db, uid, 'tính lại điểm tự động', `${thang}: cập nhật ${phieus.length} phiếu`, actor, { thang });
    return json({ ok: true, updated: phieus.length });
  }

  if ((p === '/api/ext/kpi/ky/lock' || p === '/api/ext/kpi/ky/unlock') && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_ky');
    if (chk.err) return chk.err;
    const thang = cleanStr(body.thang, 7);
    if (!/^\d{4}-\d{2}$/.test(thang)) return bad('Tháng không hợp lệ.');

    const now = Date.now();
    const isLock = p === '/api/ext/kpi/ky/lock';
    if (isLock) {
      await db.prepare("UPDATE ext_kpi_ky SET trang_thai = 'khoa', chot_at = ? WHERE uid = ? AND thang = ?").bind(now, uid, thang).run();
      await db.prepare("UPDATE ext_kpi_phieu SET trang_thai = 'da_chot', chot_at = ?, cap_nhat = ? WHERE uid = ? AND thang = ?").bind(now, now, uid, thang).run();
      await kpiWriteLog(db, uid, 'chốt kỳ KPI', thang, actor, { thang });
    } else {
      await db.prepare("UPDATE ext_kpi_ky SET trang_thai = 'mo' WHERE uid = ? AND thang = ?").bind(uid, thang).run();
      await db.prepare("UPDATE ext_kpi_phieu SET trang_thai = 'da_duyet', cap_nhat = ? WHERE uid = ? AND thang = ? AND trang_thai = 'da_chot'").bind(now, uid, thang).run();
      await kpiWriteLog(db, uid, 'mở khóa kỳ KPI', thang, actor, { thang });
    }
    return json({ ok: true, trang_thai: isLock ? 'khoa' : 'mo' });
  }

  // 8. Cham diem & Duyet phieu (kpi_cham)
  if (p === '/api/ext/kpi/phieu' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_cham && !chk.perms.kpi_ky && !chk.perms.kpi_baocao) {
      return bad('Không có quyền xem phiếu KPI.', 403);
    }
    const thang = cleanStr(url.searchParams.get('thang') || '', 7);
    const pb = cleanStr(url.searchParams.get('pb') || '', 100);
    const stFilter = cleanStr(url.searchParams.get('trang_thai') || '', 20);

    let sql = 'SELECT * FROM ext_kpi_phieu WHERE uid = ?';
    const args = [uid];
    if (thang) { sql += ' AND thang = ?'; args.push(thang); }
    if (pb) { sql += ' AND pb = ?'; args.push(pb); }
    if (stFilter) { sql += ' AND trang_thai = ?'; args.push(stFilter); }
    sql += ' ORDER BY pb, ma_nv';

    let rows = (await db.prepare(sql).bind(...args).all()).results;
    const allowPb = await kpiLoadAllowedPb(db, uid, QS, helpers);
    if (allowPb) {
      rows = rows.filter(r => allowPb.has(cleanStr(r.pb, 100).toLowerCase()));
    }
    const kqLogs = (await db.prepare(
      'SELECT id, ma_nv, kho_id, ten_chi_so, don_vi, tac_dong_luong, tuan, lan_thu, thuc_dat, diem_pct, nguoi_nhap, vai_tro, ghi_chu, tao FROM ext_kpi_kq_log WHERE uid = ? AND thang = ? ORDER BY tuan ASC, lan_thu ASC, tao ASC'
    ).bind(uid, thang).all()).results;
    const qtRowsPh = (await db.prepare('SELECT id, phuong_phap_thuong FROM ext_kpi_quytac WHERE uid = ?').bind(uid).all()).results;
    const qtPpMapPh = Object.fromEntries(qtRowsPh.map(q => [q.id, q.phuong_phap_thuong]));

    return json({
      ok: true,
      current_tuan: kpiIsoWeek(Date.now()),
      kq_logs: kqLogs,
      items: rows.map(r => ({
        id: r.id,
        uid: r.uid,
        thang: r.thang,
        ma_nv: r.ma_nv,
        ten_nv: r.ten_nv,
        pb: r.pb,
        chuc_vu: r.chuc_vu,
        template_id: r.template_id,
        quytac_id: r.quytac_id,
        phuong_phap_thuong: qtPpMapPh[r.quytac_id] || 'theo_hang',
        trang_thai: r.trang_thai,
        chi_tiet: parseJsonSafe(r.chi_tiet_json, []),
        diem_tu_cham: r.diem_tu_cham,
        diem_ql: r.diem_ql,
        diem_dieu_chinh: Number(r.diem_dieu_chinh) || 0,
        ly_do_dieu_chinh: r.ly_do_dieu_chinh || '',
        dieu_chinh_list: kpiParseDieuChinhList(r),
        diem_chot: r.diem_chot,
        xep_loai: r.xep_loai,
        ti_le_thuong: r.ti_le_thuong,
        luong_hs_muc_tieu: Number(r.luong_hs_muc_tieu) || 0,
        luong_hs_override: r.luong_hs_override != null ? Number(r.luong_hs_override) : null,
        he_so_cong: r.he_so_cong != null ? Number(r.he_so_cong) : 1,
        tien_thuong: Number(r.tien_thuong) || 0,
        nhan_xet_nv: r.nhan_xet_nv || '',
        nhan_xet_ql: r.nhan_xet_ql || '',
        nguoi_duyet: r.nguoi_duyet || '',
        cap_nhat: r.cap_nhat,
        chot_at: r.chot_at
      }))
    });
  }

  if (p === '/api/ext/kpi/phieu/grade' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_cham');
    if (chk.err) return chk.err;

    const id = cleanStr(body.id, 60);
    const ph = await db.prepare('SELECT * FROM ext_kpi_phieu WHERE id = ? AND uid = ?').bind(id, uid).first();
    if (!ph) return bad('Không tìm thấy phiếu KPI.', 404);
    const allowPb = await kpiLoadAllowedPb(db, uid, QS, helpers);
    if (allowPb && !allowPb.has(cleanStr(ph.pb, 100).toLowerCase())) {
      return bad('Nhân viên không thuộc phòng ban bạn quản lý.', 403);
    }
    if (ph.trang_thai === 'da_chot') return bad('Phiếu đã chốt, cần mở khóa kỳ trước khi sửa.', 403);

    const curItems = parseJsonSafe(ph.chi_tiet_json, []);
    const qlScores = body.scores && typeof body.scores === 'object' ? body.scores : {};
    const qlActuals = body.actuals_ql && typeof body.actuals_ql === 'object' ? body.actuals_ql : {};
    const targets = body.targets && typeof body.targets === 'object' ? body.targets : {};
    const impacts = body.tac_dong_luong && typeof body.tac_dong_luong === 'object' ? body.tac_dong_luong : {};
    let needAutoRefresh = false;
    const nextItems = curItems.map(it => {
      let impact = it.tac_dong_luong === 0 ? 0 : 1;
      if (Object.prototype.hasOwnProperty.call(impacts, it.kho_id)) {
        impact = (impacts[it.kho_id] === 0 || impacts[it.kho_id] === '0' || impacts[it.kho_id] === false) ? 0 : 1;
      }
      let nextTarget = it.chi_tieu != null ? it.chi_tieu : null;
      if (Object.prototype.hasOwnProperty.call(targets, it.kho_id)) {
        const tRaw = targets[it.kho_id];
        nextTarget = (tRaw === '' || tRaw == null) ? null : (Number.isFinite(Number(tRaw)) && Number(tRaw) >= 0 ? Number(tRaw) : null);
      }
      if (it.loai === 'auto') {
        if (it.nguon === 'form' && nextTarget !== (it.chi_tieu != null ? it.chi_tieu : null)) {
          needAutoRefresh = true;
        }
        return Object.assign({}, it, { tac_dong_luong: impact, chi_tieu: nextTarget });
      }
      const nextItForCalc = Object.assign({}, it, { chi_tieu: nextTarget });
      const useActual = kpiItemUsesActual(nextItForCalc);
      let nextTuCham = it.diem_tu_cham;
      if (useActual && it.thuc_dat_nv != null) {
        nextTuCham = kpiCalcScoreByDirection(it.thuc_dat_nv, nextTarget, it.huong_tinh, it.cong_thuc, it.tran_vuot);
      }

      let nextThucDatQl = it.thuc_dat_ql != null ? it.thuc_dat_ql : null;
      let nextQl = it.diem_ql;
      if (useActual && Object.prototype.hasOwnProperty.call(qlActuals, it.kho_id)) {
        const aRaw = qlActuals[it.kho_id];
        if (aRaw === '' || aRaw === null || aRaw === undefined) {
          nextThucDatQl = null;
          const val = qlScores[it.kho_id];
          nextQl = (val === '' || val == null) ? null : clampCap(val, it.tran_vuot);
        } else if (Number.isFinite(Number(aRaw))) {
          nextThucDatQl = Math.max(0, Number(aRaw));
          nextQl = kpiCalcScoreByDirection(nextThucDatQl, nextTarget, it.huong_tinh, it.cong_thuc, it.tran_vuot);
        }
      } else {
        const val = qlScores[it.kho_id];
        nextQl = val === '' || val == null ? it.diem_ql : clampCap(val, it.tran_vuot);
        if (useActual && nextThucDatQl != null && (val === '' || val == null)) {
          nextQl = kpiCalcScoreByDirection(nextThucDatQl, nextTarget, it.huong_tinh, it.cong_thuc, it.tran_vuot);
        }
      }
      return Object.assign({}, it, { tac_dong_luong: impact, chi_tieu: nextTarget, diem_tu_cham: nextTuCham, thuc_dat_ql: nextThucDatQl, diem_ql: nextQl });
    });

    let finalItems = nextItems;
    if (needAutoRefresh) {
      const khoRows = (await db.prepare('SELECT * FROM ext_kpi_kho WHERE uid = ?').bind(uid).all()).results;
      const khoMap = Object.fromEntries(khoRows.map(k => [k.id, k]));
      const ccStatsMap = await kpiLoadChamCongStatsMonth(db, ph.thang);
      finalItems = await kpiRefreshAutoForTicket(db, uid, ph.thang, ph.ma_nv, nextItems, khoMap, ccStatsMap);
    }
    let tuChamTotal = 0;
    for (const it of finalItems) {
      if (it.tac_dong_luong === 0) continue;
      const sc = it.loai === 'auto' ? (Number(it.diem_auto) || 0) : (Number(it.diem_tu_cham) || 0);
      tuChamTotal += round2((sc * (Number(it.trong_so) || 0)) / 100);
    }

    const calc = kpiCalcTicketTotal(finalItems);
    let adjList = kpiParseDieuChinhList(ph);
    if (Array.isArray(body.dieu_chinh_list)) {
      adjList = body.dieu_chinh_list
        .filter(x => x && (Number(x.diem) || cleanStr(x.ly_do || '', 300)))
        .map(x => ({
          diem: Number.isFinite(Number(x.diem)) ? round2(Number(x.diem)) : 0,
          ly_do: cleanStr(x.ly_do || '', 300)
        }));
    } else if (body.diem_dieu_chinh !== undefined || body.ly_do_dieu_chinh !== undefined) {
      const d = body.diem_dieu_chinh !== undefined
        ? (Number.isFinite(Number(body.diem_dieu_chinh)) ? round2(Number(body.diem_dieu_chinh)) : 0)
        : (Number(ph.diem_dieu_chinh) || 0);
      const r = body.ly_do_dieu_chinh !== undefined ? cleanStr(body.ly_do_dieu_chinh, 300) : (ph.ly_do_dieu_chinh || '');
      adjList = (d || r) ? [{ diem: d, ly_do: r }] : [];
    }
    const qt = await db.prepare('SELECT * FROM ext_kpi_quytac WHERE id = ?').bind(ph.quytac_id).first();
    const adjUnit = (qt && qt.phuong_phap_thuong === 'theo_moc_tien') ? ' điểm' : '%';
    const adj = round2(adjList.reduce((s, x) => s + (Number(x.diem) || 0), 0));
    const lyDoAdj = cleanStr(adjList.map(x => `${x.diem > 0 ? '+' : ''}${x.diem}${adjUnit}${x.ly_do ? ': ' + x.ly_do : ''}`).join('; '), 300);
    const finalScore = Math.max(0, round2(calc.tong_diem + adj));
    const xlRules = qt ? parseJsonSafe(qt.xep_loai_json, []) : [];
    const thuongCfg = qt ? parseJsonSafe(qt.thuong_json, {}) : {};
    const grade = kpiEvalGrade(finalScore, xlRules);
    const bonus = qt ? kpiEvalBonus(finalScore, grade, qt.phuong_phap_thuong, thuongCfg) : 0;

    const L = await helpers.xcLoad(db, 'unit:' + uid);
    const uObj = !L.loi && L.u ? L.u : null;
    const luongHsMucTieu = uObj ? kpiResolveLuongHs(uObj, ph.ma_nv, ph.thang).amount : (Number(ph.luong_hs_muc_tieu) || 0);
    const heSoCong = uObj ? kpiResolveAttendanceRatio(uObj, ph.ma_nv, ph.thang) : (ph.he_so_cong != null ? Number(ph.he_so_cong) : 1);

    let luongHsOverride = ph.luong_hs_override != null ? Number(ph.luong_hs_override) : null;
    if (Object.prototype.hasOwnProperty.call(body, 'luong_hs_override')) {
      const ovRaw = body.luong_hs_override;
      if (ovRaw === '' || ovRaw === null || ovRaw === undefined) {
        luongHsOverride = null;
      } else if (Number.isFinite(Number(ovRaw)) && Number(ovRaw) >= 0) {
        luongHsOverride = Math.round(Number(ovRaw));
      } else {
        return bad('Lương hiệu suất mục tiêu nhập đè không hợp lệ.');
      }
    }

    const tienThuong = qt ? kpiEvalBonusAmount({
      luongHsMucTieu,
      luongHsOverride,
      tiLeThuong: bonus,
      heSoCong,
      nhanTyLeCong: !!qt.nhan_ty_le_cong,
      lamTron: qt.lam_tron != null ? Number(qt.lam_tron) : 1000,
      score: finalScore,
      phuongPhap: qt.phuong_phap_thuong,
      thuongCfg
    }) : 0;

    const approve = !!body.approve;
    const nextSt = approve ? 'da_duyet' : (ph.trang_thai === 'da_duyet' ? 'da_duyet' : ph.trang_thai);
    const nxQl = cleanStr(body.nhan_xet_ql, 1000);
    const now = Date.now();

    await db.prepare(
      `UPDATE ext_kpi_phieu
       SET chi_tiet_json = ?, diem_tu_cham = ?, diem_ql = ?, diem_dieu_chinh = ?, ly_do_dieu_chinh = ?, dieu_chinh_json = ?, diem_chot = ?, xep_loai = ?, ti_le_thuong = ?,
           luong_hs_muc_tieu = ?, luong_hs_override = ?, he_so_cong = ?, tien_thuong = ?,
           nhan_xet_ql = ?, trang_thai = ?, nguoi_duyet = ?, cap_nhat = ?
       WHERE id = ?`
    ).bind(
      JSON.stringify(calc.items), round2(tuChamTotal), calc.tong_diem, adj, lyDoAdj, JSON.stringify(adjList), finalScore, grade.hang, bonus,
      luongHsMucTieu, luongHsOverride, heSoCong, tienThuong,
      nxQl, nextSt, approve ? actor : (ph.nguoi_duyet || ''), now, ph.id
    ).run();

    await kpiLogResultUpdates(db, {
      uid,
      thang: ph.thang,
      phieu_id: ph.id,
      ma_nv: cleanStr(ph.ma_nv, 40).toUpperCase(),
      tuan: kpiNormalizeWeek(body.tuan, now),
      nguoi_nhap: actor,
      vai_tro: 'ql',
      prevItems: curItems,
      nextItems: calc.items,
      now,
      ghi_chu: nxQl
    });

    await kpiWriteLog(db, uid, approve ? 'duyệt phiếu KPI' : 'chấm điểm KPI', `${ph.ma_nv}: ${finalScore}% (${grade.hang})`, actor, { thang: ph.thang, phieu_id: ph.id, ma_nv: ph.ma_nv });
    return json({
      ok: true,
      trang_thai: nextSt,
      diem_ql: calc.tong_diem,
      diem_dieu_chinh: adj,
      dieu_chinh_list: adjList,
      diem_chot: finalScore,
      xep_loai: grade.hang,
      ti_le_thuong: bonus,
      luong_hs_muc_tieu: luongHsMucTieu,
      luong_hs_override: luongHsOverride,
      he_so_cong: heSoCong,
      tien_thuong: tienThuong
    });
  }

  if (p === '/api/ext/kpi/phieu/candidates' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const chk = await requireScopePerm(uid, 'kpi_ky');
    if (chk.err) return chk.err;
    const thang = cleanStr(url.searchParams.get('thang') || '', 7);
    if (!/^\d{4}-\d{2}$/.test(thang)) return bad('Tháng không hợp lệ (YYYY-MM).');

    const L = await helpers.xcLoad(db, 'unit:' + uid);
    if (L.loi || !L.u || !L.u.data || !Array.isArray(L.u.data.NV)) {
      return json({ ok: true, items: [] });
    }
    const existingRows = (await db.prepare('SELECT UPPER(ma_nv) AS ma FROM ext_kpi_phieu WHERE uid = ? AND thang = ?').bind(uid, thang).all()).results;
    const existSet = new Set(existingRows.map(r => r.ma));
    const tplRows = (await db.prepare('SELECT * FROM ext_kpi_template WHERE uid = ? AND active = 1').bind(uid).all()).results;
    const empTplRows = (await db.prepare('SELECT ma_nv, template_id FROM ext_kpi_emp_tpl WHERE uid = ?').bind(uid).all()).results;
    const empTplMap = Object.fromEntries(empTplRows.map(r => [cleanStr(r.ma_nv, 40).toUpperCase(), r.template_id]));
    const allowPb = kpiExpandAllowedPb(QS, L.u);

    const items = [];
    for (const emp of L.u.data.NV) {
      if (!emp || typeof emp !== 'object') continue;
      if (cleanStr(emp['Ngày nghỉ việc'] || '', 20)) continue;
      const maNv = cleanStr(emp['Mã NV'] || emp.ma || '', 40).toUpperCase();
      if (!maNv || existSet.has(maNv)) continue;
      const pb = cleanStr(emp['Phòng ban'] || '', 100);
      if (allowPb && !allowPb.has(pb.toLowerCase())) continue;
      const cv = cleanStr(emp['Chức vụ'] || '', 100);
      const tenNv = cleanStr(emp['Họ và tên'] || emp.ten || maNv, 120);
      const sugTpl = kpiPickTemplateForEmp(tplRows, pb, cv, empTplMap[maNv]);
      items.push({
        ma_nv: maNv,
        ten_nv: tenNv,
        pb,
        chuc_vu: cv,
        suggested_template_id: sugTpl ? sugTpl.id : ''
      });
    }
    return json({ ok: true, items });
  }

  if (p === '/api/ext/kpi/phieu/create' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_ky');
    if (chk.err) return chk.err;
    const thang = cleanStr(body.thang, 7);
    if (!/^\d{4}-\d{2}$/.test(thang)) return bad('Tháng không hợp lệ (YYYY-MM).');
    const maNv = cleanStr(body.ma_nv, 40).toUpperCase();
    const templateId = cleanStr(body.template_id, 60);
    if (!maNv || !templateId) return bad('Cần chọn nhân viên và Template KPI.');

    const ky = await db.prepare('SELECT trang_thai FROM ext_kpi_ky WHERE uid = ? AND thang = ?').bind(uid, thang).first();
    if (ky && ky.trang_thai === 'khoa') return bad('Kỳ KPI tháng này đang khóa, cần mở khóa trước khi lập phiếu.', 403);

    const exist = await db.prepare('SELECT id FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ?').bind(uid, thang, maNv).first();
    if (exist) return bad('Nhân viên này đã có phiếu KPI trong tháng ' + thang + '.');

    const tpl = await db.prepare('SELECT * FROM ext_kpi_template WHERE id = ? AND uid = ?').bind(templateId, uid).first();
    if (!tpl) return bad('Không tìm thấy Template KPI.', 404);

    const L = await helpers.xcLoad(db, 'unit:' + uid);
    if (L.loi || !L.u || !L.u.data || !Array.isArray(L.u.data.NV)) {
      return bad('Chưa có dữ liệu nhân sự của đơn vị này.', 404);
    }
    const emp = L.u.data.NV.find(e => e && cleanStr(e['Mã NV'] || e.ma || '', 40).toUpperCase() === maNv);
    if (!emp) return bad('Không tìm thấy nhân viên trong đơn vị.', 404);

    const pb = cleanStr(emp['Phòng ban'] || '', 100);
    const allowPb = kpiExpandAllowedPb(QS, L.u);
    if (allowPb && !allowPb.has(pb.toLowerCase())) {
      return bad('Nhân viên không thuộc phòng ban bạn quản lý.', 403);
    }
    const cv = cleanStr(emp['Chức vụ'] || '', 100);
    const tenNv = cleanStr(emp['Họ và tên'] || emp.ten || maNv, 120);

    const khoRows = (await db.prepare('SELECT * FROM ext_kpi_kho WHERE uid = ?').bind(uid).all()).results;
    const khoMap = Object.fromEntries(khoRows.map(k => [k.id, k]));
    const qt = await db.prepare('SELECT * FROM ext_kpi_quytac WHERE id = ?').bind(tpl.quytac_id).first();
    const ccStatsMap = await kpiLoadChamCongStatsMonth(db, thang);

    const now = Date.now();
    await db.prepare(
      `INSERT INTO ext_kpi_ky (id, uid, thang, trang_thai, han_tu_cham, nguoi_mo, tao)
       VALUES (?, ?, ?, 'mo', '', ?, ?)
       ON CONFLICT(uid, thang) DO NOTHING`
    ).bind(makeId('kky'), uid, thang, actor, now).run();

    const targets = body.targets && typeof body.targets === 'object' ? body.targets : {};
    const tplItems = parseJsonSafe(tpl.tieu_chi_json, []);
    const rawItems = tplItems.map(ti => {
      const k = khoMap[ti.kho_id];
      let chiTieu = ti.chi_tieu_mac_dinh != null ? Number(ti.chi_tieu_mac_dinh) : null;
      if (Object.prototype.hasOwnProperty.call(targets, ti.kho_id)) {
        const tRaw = targets[ti.kho_id];
        chiTieu = (tRaw === '' || tRaw == null) ? null : (Number.isFinite(Number(tRaw)) && Number(tRaw) >= 0 ? Number(tRaw) : null);
      }
      return {
        kho_id: ti.kho_id,
        ma: k ? k.ma : '',
        ten: k ? k.ten : ti.kho_id,
        nhom: k ? (k.nhom || '') : '',
        bo_phan: k ? (k.bo_phan || '') : '',
        huong_tinh: k ? kpiNormalizeHuong(k.huong_tinh) : 'tang',
        cong_thuc: k ? parseJsonSafe(k.cong_thuc_json, {}) : {},
        don_vi: k ? (k.don_vi || '') : '',
        loai: k ? k.loai : 'manual',
        nguon: k ? k.nguon : '',
        trong_so: Number(ti.trong_so) || 0,
        tac_dong_luong: ti.tac_dong_luong != null ? (Number(ti.tac_dong_luong) ? 1 : 0) : (k && k.tac_dong_luong != null ? (Number(k.tac_dong_luong) ? 1 : 0) : 1),
        tran_vuot: ti.tran_vuot_rieng != null ? Number(ti.tran_vuot_rieng) : (k && k.tran_vuot != null ? Number(k.tran_vuot) : null),
        chi_tieu: chiTieu,
        thuc_dat_nv: null,
        gia_tri_tho: null,
        diem_tu_cham: null,
        diem_auto: null,
        diem_ql: null
      };
    });

    const computedItems = await kpiRefreshAutoForTicket(db, uid, thang, maNv, rawItems, khoMap, ccStatsMap);
    const ticketRes = kpiCalcTicketTotal(computedItems);
    const xlRules = qt ? parseJsonSafe(qt.xep_loai_json, []) : [];
    const thuongCfg = qt ? parseJsonSafe(qt.thuong_json, {}) : {};
    const grade = kpiEvalGrade(ticketRes.tong_diem, xlRules);
    const bonus = qt ? kpiEvalBonus(ticketRes.tong_diem, grade, qt.phuong_phap_thuong, thuongCfg) : 0;
    const hsInfo = kpiResolveLuongHs(L.u, maNv, thang);
    const heSoCong = kpiResolveAttendanceRatio(L.u, maNv, thang);
    const tienThuong = qt ? kpiEvalBonusAmount({
      luongHsMucTieu: hsInfo.amount,
      luongHsOverride: null,
      tiLeThuong: bonus,
      heSoCong,
      nhanTyLeCong: !!qt.nhan_ty_le_cong,
      lamTron: qt.lam_tron != null ? Number(qt.lam_tron) : 1000,
      score: ticketRes.tong_diem,
      phuongPhap: qt.phuong_phap_thuong,
      thuongCfg
    }) : 0;

    const newId = makeId('kph');
    await db.prepare(
      `INSERT INTO ext_kpi_phieu
       (id, uid, thang, ma_nv, ten_nv, pb, chuc_vu, template_id, quytac_id, trang_thai, chi_tiet_json, diem_tu_cham, diem_ql, diem_chot, xep_loai, ti_le_thuong, luong_hs_muc_tieu, luong_hs_override, he_so_cong, tien_thuong, cap_nhat)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'nhap', ?, 0, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`
    ).bind(
      newId, uid, thang, maNv, tenNv, pb, cv, tpl.id, tpl.quytac_id,
      JSON.stringify(ticketRes.items), ticketRes.tong_diem, ticketRes.tong_diem, grade.hang, bonus,
      hsInfo.amount, heSoCong, tienThuong, now
    ).run();

    if (body.save_default) {
      await db.prepare(
        `INSERT INTO ext_kpi_emp_tpl (id, uid, ma_nv, template_id, cap_nhat)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(uid, ma_nv) DO UPDATE SET template_id = excluded.template_id, cap_nhat = excluded.cap_nhat`
      ).bind(makeId('ket'), uid, maNv, tpl.id, now).run();
    }

    await kpiWriteLog(db, uid, 'lập phiếu KPI cá nhân', `${maNv} → ${tpl.ten}`, actor, { thang, phieu_id: newId, ma_nv: maNv });
    return json({ ok: true, id: newId });
  }

  if (p === '/api/ext/kpi/phieu/set-template' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_ky');
    if (chk.err) return chk.err;

    const id = cleanStr(body.id, 60);
    const templateId = cleanStr(body.template_id, 60);
    if (!id || !templateId) return bad('Thiếu id phiếu hoặc template_id.');

    const ph = await db.prepare('SELECT * FROM ext_kpi_phieu WHERE id = ? AND uid = ?').bind(id, uid).first();
    if (!ph) return bad('Không tìm thấy phiếu KPI.', 404);
    const allowPb = await kpiLoadAllowedPb(db, uid, QS, helpers);
    if (allowPb && !allowPb.has(cleanStr(ph.pb, 100).toLowerCase())) {
      return bad('Nhân viên không thuộc phòng ban bạn quản lý.', 403);
    }
    if (ph.trang_thai === 'da_chot') return bad('Phiếu đã chốt, cần mở khóa kỳ trước khi đổi template.', 403);

    const tpl = await db.prepare('SELECT * FROM ext_kpi_template WHERE id = ? AND uid = ?').bind(templateId, uid).first();
    if (!tpl) return bad('Không tìm thấy Template KPI.', 404);

    const khoRows = (await db.prepare('SELECT * FROM ext_kpi_kho WHERE uid = ?').bind(uid).all()).results;
    const khoMap = Object.fromEntries(khoRows.map(k => [k.id, k]));
    const qt = await db.prepare('SELECT * FROM ext_kpi_quytac WHERE id = ?').bind(tpl.quytac_id).first();
    const ccStatsMap = await kpiLoadChamCongStatsMonth(db, ph.thang);

    const oldItems = parseJsonSafe(ph.chi_tiet_json, []);
    const oldByKho = Object.fromEntries(oldItems.map(it => [it.kho_id, it]));
    const tplItems = parseJsonSafe(tpl.tieu_chi_json, []);
    const rawItems = tplItems.map(ti => {
      const k = khoMap[ti.kho_id];
      const prev = oldByKho[ti.kho_id];
      const isManual = !k || k.loai !== 'auto';
      return {
        kho_id: ti.kho_id,
        ma: k ? k.ma : '',
        ten: k ? k.ten : ti.kho_id,
        nhom: k ? (k.nhom || '') : '',
        bo_phan: k ? (k.bo_phan || '') : '',
        huong_tinh: k ? kpiNormalizeHuong(k.huong_tinh) : 'tang',
        cong_thuc: k ? parseJsonSafe(k.cong_thuc_json, {}) : {},
        don_vi: k ? (k.don_vi || '') : '',
        loai: k ? k.loai : 'manual',
        nguon: k ? k.nguon : '',
        trong_so: Number(ti.trong_so) || 0,
        tac_dong_luong: ti.tac_dong_luong != null ? (Number(ti.tac_dong_luong) ? 1 : 0) : (k && k.tac_dong_luong != null ? (Number(k.tac_dong_luong) ? 1 : 0) : 1),
        tran_vuot: ti.tran_vuot_rieng != null ? Number(ti.tran_vuot_rieng) : (k && k.tran_vuot != null ? Number(k.tran_vuot) : null),
        chi_tieu: (prev && prev.chi_tieu != null) ? prev.chi_tieu : (ti.chi_tieu_mac_dinh != null ? Number(ti.chi_tieu_mac_dinh) : null),
        thuc_dat_nv: isManual && prev && prev.thuc_dat_nv != null ? prev.thuc_dat_nv : null,
        gia_tri_tho: null,
        diem_tu_cham: isManual && prev ? prev.diem_tu_cham : null,
        diem_auto: null,
        thuc_dat_ql: isManual && prev && prev.thuc_dat_ql != null ? prev.thuc_dat_ql : null,
        diem_ql: isManual && prev ? prev.diem_ql : null
      };
    });

    const maUp = cleanStr(ph.ma_nv, 40).toUpperCase();
    const computedItems = await kpiRefreshAutoForTicket(db, uid, ph.thang, maUp, rawItems, khoMap, ccStatsMap);
    const calc = kpiCalcTicketTotal(computedItems);
    const adj = Number(ph.diem_dieu_chinh) || 0;
    const finalScore = Math.max(0, round2(calc.tong_diem + adj));

    let tuChamTotal = 0;
    for (const it of calc.items) {
      if (it.tac_dong_luong === 0) continue;
      const eff = it.loai === 'auto' ? (Number(it.diem_auto) || 0) : (Number(it.diem_tu_cham) || 0);
      tuChamTotal += round2((eff * (Number(it.trong_so) || 0)) / 100);
    }

    const xlRules = qt ? parseJsonSafe(qt.xep_loai_json, []) : [];
    const thuongCfg = qt ? parseJsonSafe(qt.thuong_json, {}) : {};
    const grade = kpiEvalGrade(finalScore, xlRules);
    const bonus = qt ? kpiEvalBonus(finalScore, grade, qt.phuong_phap_thuong, thuongCfg) : 0;

    const L = await helpers.xcLoad(db, 'unit:' + uid);
    const uObj = !L.loi && L.u ? L.u : null;
    const luongHsMucTieu = uObj ? kpiResolveLuongHs(uObj, maUp, ph.thang).amount : (Number(ph.luong_hs_muc_tieu) || 0);
    const heSoCong = uObj ? kpiResolveAttendanceRatio(uObj, maUp, ph.thang) : (ph.he_so_cong != null ? Number(ph.he_so_cong) : 1);
    const tienThuong = qt ? kpiEvalBonusAmount({
      luongHsMucTieu,
      luongHsOverride: ph.luong_hs_override,
      tiLeThuong: bonus,
      heSoCong,
      nhanTyLeCong: !!qt.nhan_ty_le_cong,
      lamTron: qt.lam_tron != null ? Number(qt.lam_tron) : 1000,
      score: finalScore,
      phuongPhap: qt.phuong_phap_thuong,
      thuongCfg
    }) : 0;

    const now = Date.now();
    await db.prepare(
      `UPDATE ext_kpi_phieu
       SET template_id = ?, quytac_id = ?, chi_tiet_json = ?,
           diem_tu_cham = ?, diem_ql = ?, diem_chot = ?, xep_loai = ?, ti_le_thuong = ?,
           luong_hs_muc_tieu = ?, he_so_cong = ?, tien_thuong = ?, cap_nhat = ?
       WHERE id = ?`
    ).bind(
      tpl.id, tpl.quytac_id, JSON.stringify(calc.items),
      round2(tuChamTotal), calc.tong_diem, finalScore, grade.hang, bonus,
      luongHsMucTieu, heSoCong, tienThuong, now, ph.id
    ).run();

    if (body.save_default) {
      await db.prepare(
        `INSERT INTO ext_kpi_emp_tpl (id, uid, ma_nv, template_id, cap_nhat)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(uid, ma_nv) DO UPDATE SET template_id = excluded.template_id, cap_nhat = excluded.cap_nhat`
      ).bind(makeId('ket'), uid, maUp, tpl.id, now).run();
    }

    await kpiWriteLog(db, uid, 'đổi template phiếu KPI', `${maUp} → ${tpl.ten}`, actor, { thang: ph.thang, phieu_id: ph.id, ma_nv: maUp });
    return json({ ok: true, template_id: tpl.id, quytac_id: tpl.quytac_id, tien_thuong: tienThuong });
  }

  if (p === '/api/ext/kpi/phieu/approve-bulk' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_cham');
    if (chk.err) return chk.err;
    const ids = Array.isArray(body.ids) ? body.ids.map(x => cleanStr(x, 60)).filter(Boolean) : [];
    if (!ids.length) return bad('Chưa chọn phiếu cần duyệt.');

    const allowPb = await kpiLoadAllowedPb(db, uid, QS, helpers);
    const now = Date.now();
    let approved = 0;
    let skipped = 0;
    for (const id of ids) {
      const ph = await db.prepare('SELECT id, pb, trang_thai FROM ext_kpi_phieu WHERE id = ? AND uid = ?').bind(id, uid).first();
      if (!ph) continue;
      if (allowPb && !allowPb.has(cleanStr(ph.pb, 100).toLowerCase())) { skipped++; continue; }
      if (ph.trang_thai === 'da_chot') { skipped++; continue; }
      await db.prepare("UPDATE ext_kpi_phieu SET trang_thai = 'da_duyet', nguoi_duyet = ?, cap_nhat = ? WHERE id = ? AND uid = ?")
        .bind(actor, now, id, uid).run();
      approved++;
    }
    await kpiWriteLog(db, uid, 'duyệt hàng loạt phiếu KPI', `Đã duyệt ${approved} phiếu (bỏ qua ${skipped})`, actor);
    return json({ ok: true, approved, skipped });
  }

  if (p === '/api/ext/kpi/phieu/delete' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_ky');
    if (chk.err) return chk.err;
    const ids = Array.isArray(body.ids) ? body.ids.map(x => cleanStr(x, 60)).filter(Boolean) : (body.id ? [cleanStr(body.id, 60)] : []);
    if (!ids.length) return bad('Chưa chọn phiếu cần xóa.');

    const allowPb = await kpiLoadAllowedPb(db, uid, QS, helpers);
    let deleted = 0;
    let skipped = 0;
    for (const id of ids) {
      const ph = await db.prepare('SELECT id, thang, ma_nv, pb, trang_thai FROM ext_kpi_phieu WHERE id = ? AND uid = ?').bind(id, uid).first();
      if (!ph) continue;
      if (allowPb && !allowPb.has(cleanStr(ph.pb, 100).toLowerCase())) { skipped++; continue; }
      if (ph.trang_thai === 'da_chot') { skipped++; continue; }
      await db.prepare('DELETE FROM ext_kpi_phieu WHERE id = ? AND uid = ?').bind(id, uid).run();
      deleted++;
    }
    await kpiWriteLog(db, uid, 'xóa phiếu KPI', `Đã xóa ${deleted} phiếu (bỏ qua ${skipped})`, actor);
    return json({ ok: true, deleted, skipped });
  }

  if (p === '/api/ext/kpi/phieu/regenerate' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, 'kpi_ky');
    if (chk.err) return chk.err;

    const thang = cleanStr(body.thang || '', 7);
    const ids = Array.isArray(body.ids) ? body.ids.map(x => cleanStr(x, 60)).filter(Boolean) : (body.id ? [cleanStr(body.id, 60)] : []);
    if (!ids.length && !/^\d{4}-\d{2}$/.test(thang)) {
      return bad('Cần chọn danh sách phiếu hoặc chỉ định tháng (YYYY-MM).');
    }

    let phieus = [];
    if (ids.length) {
      for (const id of ids) {
        const ph = await db.prepare('SELECT * FROM ext_kpi_phieu WHERE id = ? AND uid = ?').bind(id, uid).first();
        if (ph) phieus.push(ph);
      }
    } else {
      phieus = (await db.prepare('SELECT * FROM ext_kpi_phieu WHERE uid = ? AND thang = ?').bind(uid, thang).all()).results;
    }

    const L = await helpers.xcLoad(db, 'unit:' + uid);
    const allowPb = kpiExpandAllowedPb(QS, !L.loi && L.u ? L.u : null);
    const khoRows = (await db.prepare('SELECT * FROM ext_kpi_kho WHERE uid = ?').bind(uid).all()).results;
    const khoMap = Object.fromEntries(khoRows.map(k => [k.id, k]));
    const qtRows = (await db.prepare('SELECT * FROM ext_kpi_quytac WHERE uid = ?').bind(uid).all()).results;
    const qtMap = Object.fromEntries(qtRows.map(q => [q.id, q]));
    const tplRows = (await db.prepare('SELECT * FROM ext_kpi_template WHERE uid = ? AND active = 1').bind(uid).all()).results;
    if (!tplRows.length) return bad('Không có Template KPI nào đang bật.');

    const nvMap = {};
    if (!L.loi && L.u && L.u.data && Array.isArray(L.u.data.NV)) {
      for (const emp of L.u.data.NV) {
        if (!emp || typeof emp !== 'object') continue;
        const m = cleanStr(emp['Mã NV'] || emp.ma || '', 40).toUpperCase();
        if (m) nvMap[m] = emp;
      }
    }

    const ccCache = {};
    let regenerated = 0;
    let skipped = 0;
    const now = Date.now();

    for (const ph of phieus) {
      if (allowPb && !allowPb.has(cleanStr(ph.pb, 100).toLowerCase())) { skipped++; continue; }
      if (ph.trang_thai === 'da_chot') { skipped++; continue; }

      const maUp = cleanStr(ph.ma_nv, 40).toUpperCase();
      const emp = nvMap[maUp];
      const pb = emp ? cleanStr(emp['Phòng ban'] || '', 100) : ph.pb;
      const cv = emp ? cleanStr(emp['Chức vụ'] || '', 100) : ph.chuc_vu;
      const tenNv = emp ? cleanStr(emp['Họ và tên'] || emp.ten || maUp, 120) : ph.ten_nv;

      const tpl = tplRows.find(t => t.id === ph.template_id) || kpiPickTemplateForEmp(tplRows, pb, cv);
      if (!tpl) { skipped++; continue; }

      const oldItems = parseJsonSafe(ph.chi_tiet_json, []);
      const oldByKho = Object.fromEntries(oldItems.map(it => [it.kho_id, it]));

      const tplItems = parseJsonSafe(tpl.tieu_chi_json, []);
      const rawItems = tplItems.map(ti => {
        const k = khoMap[ti.kho_id];
        const prev = oldByKho[ti.kho_id];
        const isManual = !k || k.loai !== 'auto';
        return {
          kho_id: ti.kho_id,
          ma: k ? k.ma : '',
          ten: k ? k.ten : ti.kho_id,
          nhom: k ? (k.nhom || '') : '',
          bo_phan: k ? (k.bo_phan || '') : '',
          huong_tinh: k ? kpiNormalizeHuong(k.huong_tinh) : 'tang',
          cong_thuc: k ? parseJsonSafe(k.cong_thuc_json, {}) : {},
          don_vi: k ? (k.don_vi || '') : '',
          loai: k ? k.loai : 'manual',
          nguon: k ? k.nguon : '',
          trong_so: Number(ti.trong_so) || 0,
          tac_dong_luong: ti.tac_dong_luong != null ? (Number(ti.tac_dong_luong) ? 1 : 0) : (k && k.tac_dong_luong != null ? (Number(k.tac_dong_luong) ? 1 : 0) : 1),
          tran_vuot: ti.tran_vuot_rieng != null ? Number(ti.tran_vuot_rieng) : (k && k.tran_vuot != null ? Number(k.tran_vuot) : null),
          chi_tieu: (prev && prev.chi_tieu != null) ? prev.chi_tieu : (ti.chi_tieu_mac_dinh != null ? Number(ti.chi_tieu_mac_dinh) : null),
          thuc_dat_nv: isManual && prev && prev.thuc_dat_nv != null ? prev.thuc_dat_nv : null,
          gia_tri_tho: null,
          diem_tu_cham: isManual && prev ? prev.diem_tu_cham : null,
          diem_auto: null,
          thuc_dat_ql: isManual && prev && prev.thuc_dat_ql != null ? prev.thuc_dat_ql : null,
          diem_ql: isManual && prev ? prev.diem_ql : null
        };
      });

      const ccStatsMap = ccCache[ph.thang] || (ccCache[ph.thang] = await kpiLoadChamCongStatsMonth(db, ph.thang));
      const computedItems = await kpiRefreshAutoForTicket(db, uid, ph.thang, maUp, rawItems, khoMap, ccStatsMap);
      const calc = kpiCalcTicketTotal(computedItems);
      const adj = Number(ph.diem_dieu_chinh) || 0;
      const finalScore = Math.max(0, round2(calc.tong_diem + adj));

      let tuChamTotal = 0;
      for (const it of calc.items) {
        if (it.tac_dong_luong === 0) continue;
        const eff = it.loai === 'auto' ? (Number(it.diem_auto) || 0) : (Number(it.diem_tu_cham) || 0);
        tuChamTotal += round2((eff * (Number(it.trong_so) || 0)) / 100);
      }

      const qt = qtMap[tpl.quytac_id];
      const xlRules = qt ? parseJsonSafe(qt.xep_loai_json, []) : [];
      const thuongCfg = qt ? parseJsonSafe(qt.thuong_json, {}) : {};
      const grade = kpiEvalGrade(finalScore, xlRules);
      const bonus = qt ? kpiEvalBonus(finalScore, grade, qt.phuong_phap_thuong, thuongCfg) : 0;
      const luongHsMucTieu = kpiResolveLuongHs(L.u, maUp, ph.thang).amount;
      const heSoCong = kpiResolveAttendanceRatio(L.u, maUp, ph.thang);
      const tienThuong = qt ? kpiEvalBonusAmount({
        luongHsMucTieu,
        luongHsOverride: ph.luong_hs_override,
        tiLeThuong: bonus,
        heSoCong,
        nhanTyLeCong: !!qt.nhan_ty_le_cong,
        lamTron: qt.lam_tron != null ? Number(qt.lam_tron) : 1000,
        score: finalScore,
        phuongPhap: qt.phuong_phap_thuong,
        thuongCfg
      }) : 0;

      await db.prepare(
        `UPDATE ext_kpi_phieu
         SET ten_nv = ?, pb = ?, chuc_vu = ?, template_id = ?, quytac_id = ?, chi_tiet_json = ?,
             diem_tu_cham = ?, diem_ql = ?, diem_chot = ?, xep_loai = ?, ti_le_thuong = ?,
             luong_hs_muc_tieu = ?, he_so_cong = ?, tien_thuong = ?, cap_nhat = ?
         WHERE id = ?`
      ).bind(
        tenNv, pb, cv, tpl.id, tpl.quytac_id, JSON.stringify(calc.items),
        round2(tuChamTotal), calc.tong_diem, finalScore, grade.hang, bonus,
        luongHsMucTieu, heSoCong, tienThuong, now, ph.id
      ).run();
      regenerated++;
    }

    await kpiWriteLog(db, uid, 'regenerate phiếu KPI', `Đã cập nhật ${regenerated} phiếu (bỏ qua ${skipped})`, actor, { thang });
    return json({ ok: true, regenerated, skipped });
  }

  // 9. Bao cao & Xuat CSV (kpi_baocao)
  if ((p === '/api/ext/kpi/report' || p === '/api/ext/kpi/report/export') && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const chk = await requireScopePerm(uid, 'kpi_baocao');
    if (chk.err) return chk.err;
    const thang = cleanStr(url.searchParams.get('thang') || '', 7);
    if (!/^\d{4}-\d{2}$/.test(thang)) return bad('Tháng không hợp lệ (YYYY-MM).');

    let rows = (await db.prepare('SELECT * FROM ext_kpi_phieu WHERE uid = ? AND thang = ? ORDER BY pb, ma_nv').bind(uid, thang).all()).results;
    const allowPb = await kpiLoadAllowedPb(db, uid, QS, helpers);
    if (allowPb) {
      rows = rows.filter(r => allowPb.has(cleanStr(r.pb, 100).toLowerCase()));
    }

    if (p === '/api/ext/kpi/report/export' && url.searchParams.get('mode') === 'weekly') {
      const csvEsc = v => {
        const s = String(v == null ? '' : v);
        return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const kqAll = (await db.prepare(
        'SELECT * FROM ext_kpi_kq_log WHERE uid = ? AND thang = ? ORDER BY ma_nv, kho_id, tuan ASC, lan_thu ASC, tao ASC'
      ).bind(uid, thang).all()).results;
      const empByMa = Object.fromEntries(rows.map(r => [cleanStr(r.ma_nv, 40).toUpperCase(), r]));
      const allowedMa = new Set(rows.map(r => cleanStr(r.ma_nv, 40).toUpperCase()));
      const weekSet = new Set();
      const rowMap = {};
      for (const l of kqAll) {
        const maUp = cleanStr(l.ma_nv, 40).toUpperCase();
        if (allowPb && !allowedMa.has(maUp)) continue;
        weekSet.add(l.tuan);
        const key = `${maUp}::${l.kho_id}`;
        const empR = empByMa[maUp];
        if (!rowMap[key]) {
          rowMap[key] = {
            ma_nv: maUp,
            ten_nv: empR ? empR.ten_nv : maUp,
            pb: empR ? empR.pb : '',
            ten_chi_so: l.ten_chi_so || l.kho_id,
            don_vi: l.don_vi || '',
            tac_dong_luong: l.tac_dong_luong === 0 ? 0 : 1,
            by_week: {}
          };
        }
        rowMap[key].by_week[l.tuan] = l;
      }
      const weeks = Array.from(weekSet).sort();
      const header = ['Tháng', 'Mã NV', 'Họ và tên', 'Phòng ban', 'Tiêu chí KPI', 'Đơn vị', 'Phân loại'].concat(weeks);
      const lines = [header.map(csvEsc).join(',')];
      for (const item of Object.values(rowMap)) {
        const cls = item.tac_dong_luong === 0 ? 'Chỉ đo đếm (Không tính lương)' : 'Tác động bảng lương';
        const wCells = weeks.map(w => {
          const cell = item.by_week[w];
          if (!cell) return '';
          const val = cell.thuc_dat != null ? `${cell.thuc_dat}${item.don_vi ? ' ' + item.don_vi : ''}` : (cell.diem_pct != null ? `${cell.diem_pct}%` : '');
          return `${val} (L${cell.lan_thu})`;
        });
        lines.push([thang, item.ma_nv, item.ten_nv, item.pb, item.ten_chi_so, item.don_vi, cls].concat(wCells).map(csvEsc).join(','));
      }
      return new Response('\uFEFF' + lines.join('\r\n'), {
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': `attachment; filename="KPI_Tuan_${thang}_${uid}.csv"`,
          'cache-control': 'no-store'
        }
      });
    }

    if (p === '/api/ext/kpi/report/export') {
      const csvEsc = v => {
        const s = String(v == null ? '' : v);
        return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const stName = s => ({ nhap: 'Mới tạo', da_gui: 'Đã gửi tự chấm', da_duyet: 'Đã duyệt', da_chot: 'Đã chốt' }[s] || s);
      const header = ['Tháng', 'Mã NV', 'Họ và tên', 'Phòng ban', 'Chức vụ', 'Điểm tự chấm (%)', 'Điểm KPI chốt (%)', 'Xếp loại', 'Tỉ lệ thưởng (%)', 'Lương HS mục tiêu (HĐ)', 'Lương HS áp dụng', 'Hệ số công', 'Tiền thưởng KPI (VNĐ)', 'Trạng thái', 'Nhận xét quản lý'];
      const lines = [header.map(csvEsc).join(',')];
      for (const r of rows) {
        const hsDef = Number(r.luong_hs_muc_tieu) || 0;
        const hsEff = r.luong_hs_override != null ? Number(r.luong_hs_override) : hsDef;
        const heSoCong = r.he_so_cong != null ? Number(r.he_so_cong) : 1;
        lines.push([
          r.thang, r.ma_nv, r.ten_nv, r.pb, r.chuc_vu,
          r.diem_tu_cham, r.diem_chot, r.xep_loai || '', r.ti_le_thuong,
          hsDef, hsEff, heSoCong, Number(r.tien_thuong) || 0,
          stName(r.trang_thai), r.nhan_xet_ql || ''
        ].map(csvEsc).join(','));
      }
      return new Response('\uFEFF' + lines.join('\r\n'), {
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': `attachment; filename="KPI_${thang}_${uid}.csv"`,
          'cache-control': 'no-store'
        }
      });
    }

    const byGrade = {};
    const byPb = {};
    let sumScore = 0;
    let sumBonus = 0;
    let sumTienThuong = 0;
    let approvedCount = 0;

    for (const r of rows) {
      const d = Number(r.diem_chot) || 0;
      const b = Number(r.ti_le_thuong) || 0;
      const money = Number(r.tien_thuong) || 0;
      const g = r.xep_loai || 'Chưa xếp loại';
      const pb = r.pb || '(Chưa có phòng ban)';
      sumScore += d;
      sumBonus += b;
      sumTienThuong += money;
      if (r.trang_thai === 'da_duyet' || r.trang_thai === 'da_chot') approvedCount++;
      byGrade[g] = (byGrade[g] || 0) + 1;
      const pObj = byPb[pb] || (byPb[pb] = { pb, so_nv: 0, sum_diem: 0, sum_thuong: 0, sum_tien_thuong: 0, grades: {} });
      pObj.so_nv++;
      pObj.sum_diem += d;
      pObj.sum_thuong += b;
      pObj.sum_tien_thuong += money;
      pObj.grades[g] = (pObj.grades[g] || 0) + 1;
    }

    const refStatsMap = {};
    for (const r of rows) {
      const items = parseJsonSafe(r.chi_tiet_json, []);
      for (const it of items) {
        if (it.tac_dong_luong !== 0) continue;
        const kId = it.kho_id || it.ten;
        if (!refStatsMap[kId]) {
          refStatsMap[kId] = {
            kho_id: kId,
            ten: it.ten || kId,
            don_vi: it.don_vi || '',
            so_nv: 0,
            so_co_kq: 0,
            sum_pct: 0,
            sum_actual: 0,
            count_actual: 0
          };
        }
        const st = refStatsMap[kId];
        st.so_nv++;
        const pct = it.diem_ql != null ? Number(it.diem_ql) : (it.diem_tu_cham != null ? Number(it.diem_tu_cham) : (it.diem_auto != null ? Number(it.diem_auto) : null));
        const act = it.thuc_dat_ql != null ? Number(it.thuc_dat_ql) : (it.thuc_dat_nv != null ? Number(it.thuc_dat_nv) : (it.gia_tri_tho != null ? Number(it.gia_tri_tho) : null));
        if (pct != null && Number.isFinite(pct)) {
          st.so_co_kq++;
          st.sum_pct += pct;
        }
        if (act != null && Number.isFinite(act)) {
          st.count_actual++;
          st.sum_actual += act;
        }
      }
    }
    const refStats = Object.values(refStatsMap).map(x => ({
      kho_id: x.kho_id,
      ten: x.ten,
      don_vi: x.don_vi,
      so_nv: x.so_nv,
      so_co_kq: x.so_co_kq,
      diem_tb_pct: x.so_co_kq ? round2(x.sum_pct / x.so_co_kq) : 0,
      thuc_dat_tb: x.count_actual ? round2(x.sum_actual / x.count_actual) : null
    }));

    const kqAll = (await db.prepare(
      'SELECT id, ma_nv, kho_id, ten_chi_so, don_vi, tac_dong_luong, tuan, lan_thu, thuc_dat, diem_pct, nguoi_nhap, vai_tro, ghi_chu, tao FROM ext_kpi_kq_log WHERE uid = ? AND thang = ? ORDER BY ma_nv, kho_id, tuan ASC, lan_thu ASC, tao ASC'
    ).bind(uid, thang).all()).results;
    const empByMa = Object.fromEntries(rows.map(r => [cleanStr(r.ma_nv, 40).toUpperCase(), r]));
    const allowedMa = new Set(rows.map(r => cleanStr(r.ma_nv, 40).toUpperCase()));
    const weekSet = new Set();
    const wkRowMap = {};
    for (const l of kqAll) {
      const maUp = cleanStr(l.ma_nv, 40).toUpperCase();
      if (allowPb && !allowedMa.has(maUp)) continue;
      weekSet.add(l.tuan);
      const key = `${maUp}::${l.kho_id}`;
      const empR = empByMa[maUp];
      if (!wkRowMap[key]) {
        wkRowMap[key] = {
          ma_nv: maUp,
          ten_nv: empR ? empR.ten_nv : maUp,
          pb: empR ? empR.pb : '',
          kho_id: l.kho_id,
          ten_chi_so: l.ten_chi_so || l.kho_id,
          don_vi: l.don_vi || '',
          tac_dong_luong: l.tac_dong_luong === 0 ? 0 : 1,
          by_week: {},
          logs: []
        };
      }
      const rowObj = wkRowMap[key];
      const prevW = rowObj.by_week[l.tuan];
      rowObj.by_week[l.tuan] = {
        tuan: l.tuan,
        lan_thu: l.lan_thu,
        so_lan: (prevW ? prevW.so_lan : 0) + 1,
        thuc_dat: l.thuc_dat,
        diem_pct: l.diem_pct,
        nguoi_nhap: l.nguoi_nhap,
        vai_tro: l.vai_tro,
        tao: l.tao
      };
      rowObj.logs.push({
        id: l.id,
        tuan: l.tuan,
        lan_thu: l.lan_thu,
        thuc_dat: l.thuc_dat,
        diem_pct: l.diem_pct,
        nguoi_nhap: l.nguoi_nhap,
        vai_tro: l.vai_tro,
        ghi_chu: l.ghi_chu || '',
        tao: l.tao
      });
    }

    const n = rows.length;
    return json({
      ok: true,
      thang,
      summary: {
        tong_nv: n,
        da_duyet_chot: approvedCount,
        diem_tb: n ? round2(sumScore / n) : 0,
        thuong_tb: n ? round2(sumBonus / n) : 0,
        tong_tien_thuong: Math.round(sumTienThuong),
        tien_thuong_tb: n ? Math.round(sumTienThuong / n) : 0,
        by_grade: byGrade
      },
      by_pb: Object.values(byPb).map(x => ({
        pb: x.pb,
        so_nv: x.so_nv,
        diem_tb: round2(x.sum_diem / x.so_nv),
        thuong_tb: round2(x.sum_thuong / x.so_nv),
        tong_tien_thuong: Math.round(x.sum_tien_thuong),
        grades: x.grades
      })),
      ref_stats: refStats,
      weekly_report: {
        weeks: Array.from(weekSet).sort(),
        rows: Object.values(wkRowMap)
      }
    });
  }

  return null;
}
