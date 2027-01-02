import { EXT_APP_JS } from './hs-app.js';
import { EXT_KPI_APP_JS } from './kpi-app.js';
import { EXT_KPI_FORM_APP_JS } from './kpi-form-app.js';
import { EXT_KPI_MGR_APP_JS } from './kpi-mgr-app.js';
import { EXT_DEV_APP_JS } from './dev-app.js';
import { EXT_TB_APP_JS } from './tb-app.js';
import { EXT_MEET_APP_JS } from './meet-app.js';
import { EXT_VIEW_AS_APP_JS } from './view-as-app.js';
import { EXT_LC_LOCK_APP_JS } from './lc-lock-app.js';
import { EXT_VER_APP_JS } from './ver-app.js';
import { EXT_ADMIN_JS } from './hs-admin.js';
import { EXT_KPI_ADMIN_JS } from './kpi-admin.js';
import { EXT_KPI_FORM_ADMIN_JS } from './kpi-form-admin.js';
import { EXT_DEV_ADMIN_JS } from './dev-admin.js';
import { EXT_TB_ADMIN_JS } from './tb-admin.js';
import { EXT_LC_LOCK_ADMIN_JS } from './lc-lock-admin.js';
import { EXT_MEET_ADMIN_JS } from './meet-admin.js';
import { EXT_VIEW_AS_ADMIN_JS } from './view-as-admin.js';
import { EXT_KL_TPL_ADMIN_JS } from './kl-tpl-admin.js';
import { handleR2Routes, handleR2StatusNoBinding, protectNoR2KhoSync, hasR2, b64ToBytes, bytesToB64 } from './r2-storage.js';
import { kpiEnsureSchema, kpiFetch } from './kpi-worker.js';
import { kpiPublicPageFetch } from './kpi-form-worker.js';
import { tramEnsureSchema, tramPinFetch } from './tram-pin.js';
import { devEnsureSchema, devFetch } from './dev-worker.js';
import { tbEnsureSchema, tbFetch } from './tb-worker.js';
import { lcLockEnsureSchema, lcLockFetch } from './lc-lock-worker.js';
import { meetEnsureSchema, meetFetch } from './meet-worker.js';
import { viewAsFetch, viewAsSession } from './view-as-worker.js';
import { klTplFetch } from './kl-tpl-worker.js';
import { extPatchHrmHtml, extPatchAppHtml } from './cc-strict-shift.js';
import { EXT_REV } from './ext-common.js';
import { kpiBackfillFormFiles } from './kpi-form-worker.js';

export const extViewAsSession = viewAsSession;
export { EXT_REV };
export function extFormatVer(baseVer) {
  return `${baseVer || '1.0.0'}.r${EXT_REV}`;
}

const VN_MS = 7 * 3600e3;
const MAX_CH = 400000;

export const EXT_HS_FIELDS = [
  { key: 'Họ và tên', label: 'Họ và tên', group: 'co_ban', type: 'text', req: true, max: 120 },
  { key: 'Tên hay gọi', label: 'Tên hay gọi', group: 'co_ban', type: 'text', max: 30 },
  { key: 'Giới tính', label: 'Giới tính', group: 'co_ban', type: 'select', options: ['Nam', 'Nữ'] },
  { key: 'Ngày sinh', label: 'Ngày sinh', group: 'co_ban', type: 'date' },
  { key: 'Dân tộc', label: 'Dân tộc', group: 'co_ban', type: 'text', max: 40 },
  { key: 'Quê quán', label: 'Quê quán', group: 'co_ban', type: 'text', max: 150 },
  { key: 'Tình trạng hôn nhân', label: 'Tình trạng hôn nhân', group: 'co_ban', type: 'select', options: ['Độc thân', 'Đã kết hôn', 'Ly hôn'] },
  { key: 'Trình độ', label: 'Trình độ', group: 'co_ban', type: 'text', max: 80 },

  { key: 'Số điện thoại', label: 'Số điện thoại', group: 'lien_he', type: 'tel', max: 13 },
  { key: 'Email công ty', label: 'Email công ty', group: 'lien_he', type: 'email', max: 120 },
  { key: 'Địa chỉ thường trú', label: 'Địa chỉ thường trú', group: 'lien_he', type: 'text', max: 250 },
  { key: 'Chỗ ở hiện tại', label: 'Chỗ ở hiện tại', group: 'lien_he', type: 'text', max: 200 },

  { key: 'Số CCCD/Mã số thuế', label: 'Số CCCD / MST', group: 'giay_to', type: 'text', max: 15, sens: true },
  { key: 'Ngày cấp CCCD', label: 'Ngày cấp CCCD', group: 'giay_to', type: 'date' },
  { key: 'Số sổ BHXH', label: 'Số sổ BHXH', group: 'giay_to', type: 'text', max: 30, sens: true },
  { key: 'Ngân hàng', label: 'Ngân hàng', group: 'giay_to', type: 'text', max: 100 },
  { key: 'Số tài khoản', label: 'Số tài khoản', group: 'giay_to', type: 'num', max: 20, sens: true },

  { key: 'Số người phụ thuộc', label: 'Số người phụ thuộc', group: 'gia_dinh', type: 'num', max: 2 },
  { key: 'Số con từ 6 tuổi trở xuống', label: 'Số con từ 6 tuổi trở xuống', group: 'gia_dinh', type: 'num', max: 2 },
  { key: 'Người thân liên hệ', label: 'Họ tên người thân liên hệ', group: 'gia_dinh', type: 'text', max: 100 },
  { key: 'Quan hệ với người thân', label: 'Quan hệ với người thân', group: 'gia_dinh', type: 'select', options: ['Vợ', 'Chồng', 'Bố', 'Mẹ', 'Con', 'Anh', 'Chị', 'Em', 'Khác'] },
  { key: 'SĐT người thân liên hệ', label: 'SĐT người thân liên hệ', group: 'gia_dinh', type: 'tel', max: 13 }
];

export const EXT_HV_LEVELS = ['Tiến sĩ', 'Thạc sĩ', 'Đại học', 'Cao đẳng', 'Trung cấp', 'Sơ cấp', 'THPT'];

export const EXT_HV_FIELDS = [
  { key: 'Loại quá trình', label: 'Loại quá trình', type: 'fixed', value: 'Học vấn' },
  { key: 'Từ tháng', label: 'Từ tháng (mm/yyyy)', type: 'ym', max: 7, placeholder: 'VD: 09/2018' },
  { key: 'Đến tháng', label: 'Đến tháng (mm/yyyy)', type: 'ym', max: 7, placeholder: 'VD: 06/2022' },
  { key: 'Nơi', label: 'Nơi (Trường học)', type: 'text', max: 160, placeholder: 'VD: Trường Đại học Bách khoa Hà Nội' },
  { key: 'Trình độ', label: 'Trình độ', type: 'select', options: EXT_HV_LEVELS },
  { key: 'Chuyên ngành', label: 'Chuyên ngành', type: 'text', max: 120, placeholder: 'VD: Công nghệ thông tin' },
  { key: 'Nội dung', label: 'Nội dung', type: 'text', req: true, max: 200, placeholder: 'VD: Cử nhân Công nghệ thông tin' },
  { key: 'Ghi chú', label: 'Ghi chú', type: 'text', max: 300, placeholder: 'Tùy chọn' }
];

const FIELD_MAP = Object.fromEntries(EXT_HS_FIELDS.map(f => [f.key, f]));
const HV_FIELD_MAP = Object.fromEntries(EXT_HV_FIELDS.map(f => [f.key, f]));

const QT_BAC = [
  ['tien si', 7, 'Tiến sĩ'],
  ['thac si', 6, 'Thạc sĩ'],
  ['cao hoc', 6, 'Thạc sĩ'],
  ['dai hoc', 5, 'Đại học'],
  ['cu nhan', 5, 'Đại học'],
  ['ky su', 5, 'Đại học'],
  ['duoc si', 5, 'Đại học'],
  ['bac si', 5, 'Đại học'],
  ['cao dang', 4, 'Cao đẳng'],
  ['trung cap', 3, 'Trung cấp'],
  ['so cap', 2, 'Sơ cấp'],
  ['thpt', 1, 'THPT'],
  ['12/12', 1, 'THPT'],
  ['trung hoc pho thong', 1, 'THPT'],
  ['thcs', 0, 'THCS']
];

const EXT_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ext_hs_yc (
    id TEXT PRIMARY KEY,
    ma TEXT NOT NULL,
    ten TEXT,
    uid TEXT NOT NULL,
    cty TEXT,
    pb TEXT,
    loai TEXT DEFAULT 'ho_so',
    trang_thai TEXT NOT NULL,
    thay_doi TEXT NOT NULL,
    ghi_chu TEXT,
    tao INTEGER NOT NULL,
    cap_nhat INTEGER NOT NULL,
    duyet_ma TEXT,
    duyet_ten TEXT,
    duyet_at INTEGER,
    ly_do_tc TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS ext_hs_yc_ma ON ext_hs_yc (ma, tao DESC)`,
  `CREATE INDEX IF NOT EXISTS ext_hs_yc_st ON ext_hs_yc (trang_thai, tao DESC)`,
  `CREATE TABLE IF NOT EXISTS ext_hs_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    yc_id TEXT NOT NULL,
    ma TEXT NOT NULL,
    ten TEXT,
    uid TEXT NOT NULL,
    pb TEXT,
    loai TEXT DEFAULT 'ho_so',
    hanh_dong TEXT NOT NULL,
    thay_doi TEXT NOT NULL,
    ghi_chu TEXT,
    nguoi_ma TEXT,
    nguoi_ten TEXT,
    at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_hs_log_ma ON ext_hs_log (ma, at DESC)`,
  `CREATE INDEX IF NOT EXISTS ext_hs_log_at ON ext_hs_log (at DESC)`,
  `CREATE TABLE IF NOT EXISTS ext_hs_doc (
    id TEXT PRIMARY KEY,
    yc_id TEXT NOT NULL,
    ma TEXT NOT NULL,
    loai_gt TEXT NOT NULL,
    vai_tro TEXT,
    ten TEXT NOT NULL,
    mime TEXT NOT NULL,
    size INTEGER NOT NULL,
    r2_key TEXT,
    data TEXT,
    tao INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_hs_doc_yc ON ext_hs_doc (yc_id, tao)`
];

const MIGRATE_EXT_V2 = [
  "ALTER TABLE ext_hs_yc ADD COLUMN loai TEXT DEFAULT 'ho_so'",
  "ALTER TABLE ext_hs_log ADD COLUMN loai TEXT DEFAULT 'ho_so'"
];

export async function extEnsureSchema(db) {
  await db.batch(EXT_SCHEMA.map(s => db.prepare(s)));
  let sv = 0;
  try {
    const v = await db.prepare("SELECT v FROM cfg WHERE k = 'ext_schema_v'").first();
    sv = v ? Number(v.v) : 0;
  } catch {
    sv = 0;
  }
  if (sv < 2) {
    for (const sql of MIGRATE_EXT_V2) {
      try {
        await db.prepare(sql).run();
      } catch (e) {
        if (!/duplicate column/i.test(String(e && e.message))) throw e;
      }
    }
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '2') ON CONFLICT(k) DO UPDATE SET v = '2'").run();
    } catch { }
  }
  if (sv < 4) {
    await kpiEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '4') ON CONFLICT(k) DO UPDATE SET v = '4'").run();
    } catch { }
  }
  if (sv < 5) {
    await db.batch([
      db.prepare(EXT_SCHEMA[6]),
      db.prepare(EXT_SCHEMA[7])
    ]);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '5') ON CONFLICT(k) DO UPDATE SET v = '5'").run();
    } catch { }
  }
  if (sv < 6) {
    await tramEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '6') ON CONFLICT(k) DO UPDATE SET v = '6'").run();
    } catch { }
  }
  if (sv < 8) {
    await kpiEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '8') ON CONFLICT(k) DO UPDATE SET v = '8'").run();
    } catch { }
  }
  if (sv < 9) {
    await devEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '9') ON CONFLICT(k) DO UPDATE SET v = '9'").run();
    } catch { }
  }
  if (sv < 10) {
    await kpiEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '10') ON CONFLICT(k) DO UPDATE SET v = '10'").run();
    } catch { }
  }
  if (sv < 11) {
    await tbEnsureSchema(db);
    await meetEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '11') ON CONFLICT(k) DO UPDATE SET v = '11'").run();
    } catch { }
  }
  if (sv < 12) {
    await kpiEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '12') ON CONFLICT(k) DO UPDATE SET v = '12'").run();
    } catch { }
  }
  if (sv < 13) {
    await kpiEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '13') ON CONFLICT(k) DO UPDATE SET v = '13'").run();
    } catch { }
  }
  if (sv < 14) {
    await kpiEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '14') ON CONFLICT(k) DO UPDATE SET v = '14'").run();
    } catch { }
  }
  if (sv < 16) {
    await lcLockEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '16') ON CONFLICT(k) DO UPDATE SET v = '16'").run();
    } catch { }
  }
  if (sv < 17) {
    await kpiEnsureSchema(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '17') ON CONFLICT(k) DO UPDATE SET v = '17'").run();
    } catch { }
  }
  if (sv < 18) {
    await kpiEnsureSchema(db);
    await kpiBackfillFormFiles(db);
    try {
      await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_schema_v', '18') ON CONFLICT(k) DO UPDATE SET v = '18'").run();
    } catch { }
  }
}

export function extInjectBodyEnd(html, tag) {
  const stamped = String(tag || '').replace(/(\/ext\/(?:admin|app)\.js)(?=["'])/g, `$1?v=${EXT_REV}`);
  const src = stamped.indexOf('/ext/admin.js') >= 0 ? extPatchHrmHtml(html) : stamped.indexOf('/ext/app.js') >= 0 ? extPatchAppHtml(html) : html;
  const i = src.lastIndexOf('</body>');
  return i >= 0 ? src.slice(0, i) + stamped + src.slice(i) : src + stamped;
}

function hsMask(v) {
  const s = String(v == null ? '' : v).replace(/\s+/g, '');
  if (!s) return '';
  return s.length > 4 ? '•••• ' + s.slice(-4) : '••••';
}

function toIsoDate(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return s;
}

function vnDate(iso) {
  const s = toIsoDate(iso);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
}

function vnNowStr(now) {
  const d = new Date(now + VN_MS);
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
}

function titleCase(s) {
  return String(s || '').trim().replace(/\s+/g, ' ').replace(/(^|\s)(\S)/g, (_, a, b) => a + b.toUpperCase());
}

function cleanStr(v, max) {
  return String(v == null ? '' : v).replace(/[\x00-\x1f]/g, '').trim().replace(/\s+/g, ' ').slice(0, max || 200);
}

function stripAcc(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

function qtBac(s) {
  const t = stripAcc(s);
  for (let i = 0; i < QT_BAC.length; i++) {
    if (t.indexOf(QT_BAC[i][0]) >= 0) return QT_BAC[i];
  }
  return null;
}

function ymTxt(v) {
  const s = cleanStr(v, 20);
  if (!s) return '';
  let m = /^(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return m[1].padStart(2, '0') + '/' + m[2];
  m = /^(\d{4})-(\d{2})/.exec(s);
  if (m) return m[2] + '/' + m[1];
  return s;
}

function ymKey(v) {
  const t = ymTxt(v);
  let m = /^(\d{2})\/(\d{4})$/.exec(t);
  if (m) return m[2] + '-' + m[1];
  m = /^(19|20)\d{2}$/.exec(t);
  return m ? t + '-00' : '';
}

function isValidYm(v) {
  return !v || /^(0[1-9]|1[0-2])\/(19|20)\d{2}$/.test(v) || /^(19|20)\d{2}$/.test(v);
}

function isValidIso(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function maskChanges(changes) {
  const out = {};
  for (const [k, c] of Object.entries(changes || {})) {
    if (k === '_meta') {
      out._meta = c;
      continue;
    }
    const f = FIELD_MAP[k] || HV_FIELD_MAP[k];
    if (f && f.sens) {
      out[k] = {
        label: c.label || f.label,
        old: hsMask(c.old),
        new: hsMask(c.new),
        sens: 1
      };
    } else {
      out[k] = {
        label: c.label || (f && f.label) || k,
        old: c.old == null ? '' : String(c.old),
        new: c.new == null ? '' : String(c.new)
      };
    }
  }
  return out;
}

function parseJson(s, fb) {
  try { return JSON.parse(s); } catch { return fb; }
}

async function findEmployeeUnit(db, ma, uidHint, helpers) {
  const tryKeys = [];
  if (uidHint && /^[A-Za-z0-9._-]{1,80}$/.test(uidHint)) tryKeys.push('unit:' + uidHint);
  const allRows = (await db.prepare("SELECT k FROM qt_kv WHERE k LIKE 'unit:%' ORDER BY k").all()).results;
  for (const r of allRows) {
    if (!tryKeys.includes(r.k)) tryKeys.push(r.k);
  }
  const up = String(ma || '').toUpperCase();
  for (const k of tryKeys) {
    const L0 = await helpers.xcLoad(db, k);
    if (L0.loi || !L0.u || !L0.u.data || !Array.isArray(L0.u.data.NV)) continue;
    const idx = L0.u.data.NV.findIndex(e => String((e && e['Mã NV']) || '').toUpperCase() === up);
    if (idx >= 0) {
      return { k, uid: k.slice(5), L0, idx, e: L0.u.data.NV[idx] };
    }
  }
  return null;
}

function sanitizeAndDiff(input, curRow, unitNvList, maUpper) {
  const data = input && typeof input === 'object' ? input : {};
  const nextVals = {};

  for (const f of EXT_HS_FIELDS) {
    const raw = data[f.key];
    if (f.sens && (raw === undefined || String(raw).trim() === '')) continue;
    let val = cleanStr(raw, f.max || 200);
    if (f.key === 'Họ và tên' || f.key === 'Người thân liên hệ') val = val ? titleCase(val) : '';
    else if (f.key === 'Số CCCD/Mã số thuế') val = val.replace(/\s+/g, '');
    else if (f.key === 'Số điện thoại' || f.key === 'SĐT người thân liên hệ' || f.key === 'Số tài khoản') val = val.replace(/[\s.\-]/g, '');
    else if (f.type === 'date') val = toIsoDate(val);
    nextVals[f.key] = val;
  }

  if ('Họ và tên' in nextVals && !nextVals['Họ và tên']) return { err: 'Họ và tên không được để trống.' };
  if ('Giới tính' in nextVals && nextVals['Giới tính'] && !['Nam', 'Nữ'].includes(nextVals['Giới tính'])) return { err: 'Giới tính chỉ nhận Nam hoặc Nữ.' };
  if ('Ngày sinh' in nextVals && nextVals['Ngày sinh']) {
    if (!isValidIso(nextVals['Ngày sinh'])) return { err: 'Ngày sinh chưa đúng định dạng.' };
    const vao = toIsoDate(curRow['Ngày vào làm'] || '');
    if (isValidIso(vao)) {
      const age = (Date.parse(vao + 'T00:00:00Z') - Date.parse(nextVals['Ngày sinh'] + 'T00:00:00Z')) / (365.25 * 864e5);
      if (age < 15) return { err: 'Ngày sinh chưa đủ 15 tuổi tại ngày vào làm.' };
    }
  }
  if ('Ngày cấp CCCD' in nextVals && nextVals['Ngày cấp CCCD'] && !isValidIso(nextVals['Ngày cấp CCCD'])) return { err: 'Ngày cấp CCCD chưa đúng định dạng.' };
  if ('Số CCCD/Mã số thuế' in nextVals && nextVals['Số CCCD/Mã số thuế']) {
    const cccd = nextVals['Số CCCD/Mã số thuế'];
    if (!/^(\d{12}|\d{10}|\d{10}-\d{3})$/.test(cccd)) return { err: 'Số CCCD cần đủ 12 chữ số (hoặc mã số thuế 10 số).' };
    const dup = (unitNvList || []).some(x => String((x && x['Mã NV']) || '').toUpperCase() !== maUpper && String((x && x['Số CCCD/Mã số thuế']) || '').replace(/\s+/g, '') === cccd);
    if (dup) return { err: 'Số CCCD này trùng với một hồ sơ khác trong công ty.' };
  }
  if ('Số điện thoại' in nextVals && nextVals['Số điện thoại'] && !/^0\d{9}$/.test(nextVals['Số điện thoại'])) return { err: 'Số điện thoại cần đủ 10 số và bắt đầu bằng 0.' };
  if ('Email công ty' in nextVals && nextVals['Email công ty'] && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(nextVals['Email công ty'])) return { err: 'Địa chỉ email chưa đúng định dạng.' };
  if ('Số tài khoản' in nextVals && nextVals['Số tài khoản'] && !/^\d{6,20}$/.test(nextVals['Số tài khoản'])) return { err: 'Số tài khoản ngân hàng chỉ gồm 6–20 chữ số.' };
  if ('Số sổ BHXH' in nextVals && nextVals['Số sổ BHXH'] && /[\x00-\x1f<>"`\\]/.test(nextVals['Số sổ BHXH'])) return { err: 'Số sổ BHXH chứa ký tự không hợp lệ.' };
  for (const nk of ['Số người phụ thuộc', 'Số con từ 6 tuổi trở xuống']) {
    if (nk in nextVals && nextVals[nk] !== '') {
      if (!/^\d{1,2}$/.test(nextVals[nk]) || Number(nextVals[nk]) > 20) return { err: `${nk} phải là số nguyên từ 0 đến 20.` };
      nextVals[nk] = Number(nextVals[nk]);
    }
  }
  const ownPhone = 'Số điện thoại' in nextVals ? nextVals['Số điện thoại'] : cleanStr(curRow['Số điện thoại'] || '', 13).replace(/[\s.\-]/g, '');
  const relPhone = 'SĐT người thân liên hệ' in nextVals ? nextVals['SĐT người thân liên hệ'] : '';
  const relName = 'Người thân liên hệ' in nextVals ? nextVals['Người thân liên hệ'] : cleanStr(curRow['Người thân liên hệ'] || '', 100);
  if (relPhone) {
    if (!/^0\d{9}$/.test(relPhone)) return { err: 'SĐT người thân liên hệ cần đủ 10 số và bắt đầu bằng 0.' };
    if (ownPhone && relPhone === ownPhone) return { err: 'SĐT người thân không được trùng số điện thoại của chính bạn.' };
    if (!relName) return { err: 'Khi nhập SĐT người thân, vui lòng nhập họ tên người thân.' };
  }

  const changes = {};
  for (const f of EXT_HS_FIELDS) {
    if (!(f.key in nextVals)) continue;
    const oldRaw = curRow[f.key];
    const oldNorm = f.type === 'date' ? toIsoDate(oldRaw) : (oldRaw == null ? '' : String(oldRaw).trim());
    const newVal = nextVals[f.key];
    const newNorm = newVal == null ? '' : String(newVal).trim();
    if (oldNorm !== newNorm) {
      changes[f.key] = {
        label: f.label,
        old: oldRaw == null ? '' : (f.type === 'date' ? toIsoDate(oldRaw) : oldRaw),
        new: newVal
      };
    }
  }

  if (!Object.keys(changes).length) return { err: 'Bạn chưa thay đổi thông tin nào so với hồ sơ hiện tại.' };
  return { changes };
}

function sanitizeAndDiffHocVan(input, curQtRow) {
  const data = input && typeof input === 'object' ? input : {};
  const tu = ymTxt(data['Từ tháng']);
  const den = ymTxt(data['Đến tháng']);
  const noi = cleanStr(data['Nơi'], 160);
  const trinhDo = cleanStr(data['Trình độ'], 60);
  const chuyenNganh = cleanStr(data['Chuyên ngành'], 120);
  const noiDung = cleanStr(data['Nội dung'], 200);
  const ghiChu = cleanStr(data['Ghi chú'], 300);

  if (!isValidYm(tu)) return { err: 'Từ tháng chưa đúng định dạng mm/yyyy (VD: 09/2018).' };
  if (!isValidYm(den)) return { err: 'Đến tháng chưa đúng định dạng mm/yyyy (VD: 06/2022).' };
  if (tu && den && ymKey(den) && ymKey(tu) && ymKey(den) < ymKey(tu)) return { err: 'Đến tháng không được trước Từ tháng.' };
  if (!noiDung) return { err: 'Nội dung học vấn là bắt buộc.' };

  const nextRow = {
    'Loại quá trình': 'Học vấn',
    'Từ tháng': tu,
    'Đến tháng': den,
    'Nơi': noi,
    'Trình độ': trinhDo,
    'Chuyên ngành': chuyenNganh,
    'Nội dung': noiDung,
    'Ghi chú': ghiChu
  };

  const changes = {};
  const keys = ['Loại quá trình', 'Từ tháng', 'Đến tháng', 'Nơi', 'Trình độ', 'Chuyên ngành', 'Nội dung', 'Ghi chú'];
  for (const k of keys) {
    const oldVal = curQtRow ? (k === 'Từ tháng' || k === 'Đến tháng' ? ymTxt(curQtRow[k]) : cleanStr(curQtRow[k], 300)) : '';
    const newVal = nextRow[k];
    if (!curQtRow) {
      if (newVal) changes[k] = { label: HV_FIELD_MAP[k].label, old: '', new: newVal };
    } else if (oldVal !== newVal) {
      changes[k] = { label: HV_FIELD_MAP[k].label, old: oldVal, new: newVal };
    }
  }

  if (curQtRow && !Object.keys(changes).length) {
    return { err: 'Bạn chưa thay đổi thông tin nào ở mục học vấn này.' };
  }

  changes._meta = {
    loai: 'hoc_van',
    op: curQtRow ? 'sua' : 'them',
    ma_dong: curQtRow ? String(curQtRow['Mã dòng'] || '') : ''
  };
  return { changes, nextRow };
}

function buildHoSoInfo(e) {
  return [
    ['Ngày sinh', vnDate(e['Ngày sinh'])],
    ['Giới tính', e['Giới tính']],
    ['Số điện thoại', e['Số điện thoại']],
    ['Email', e['Email công ty'] || e['Email']],
    ['Địa chỉ thường trú', e['Địa chỉ thường trú']],
    ['Chỗ ở hiện tại', e['Chỗ ở hiện tại']],
    ['Số CCCD', hsMask(e['Số CCCD/Mã số thuế'])],
    ['Số sổ BHXH', hsMask(e['Số sổ BHXH'])],
    ['Ngân hàng', e['Ngân hàng']],
    ['Số tài khoản', hsMask(e['Số tài khoản'])],
    ['Người phụ thuộc', e['Số người phụ thuộc']]
  ].filter(x => x[1] !== undefined && x[1] !== null && String(x[1]).trim() !== '');
}

function listHocVan(u, maUpper) {
  return ((u && u.data && u.data.QT) || [])
    .filter(q => q && String(q['Mã NV'] || '').toUpperCase() === maUpper && q['Loại quá trình'] === 'Học vấn')
    .map(q => ({
      ma_dong: String(q['Mã dòng'] || ''),
      loai: 'Học vấn',
      tu_thang: ymTxt(q['Từ tháng']),
      den_thang: ymTxt(q['Đến tháng']),
      noi: q['Nơi'] || '',
      trinh_do: q['Trình độ'] || '',
      chuyen_nganh: q['Chuyên ngành'] || '',
      noi_dung: q['Nội dung'] || '',
      ghi_chu: q['Ghi chú'] || ''
    }))
    .sort((a, b) => ymKey(b.den_thang || b.tu_thang).localeCompare(ymKey(a.den_thang || a.tu_thang)));
}

function nextQtKey(u) {
  let mx = 0;
  for (const x of ((u && u.data && u.data.QT) || [])) {
    const m = /(\d+)$/.exec(String((x && x['Mã dòng']) || ''));
    if (m) mx = Math.max(mx, +m[1]);
  }
  for (const k of Object.keys((u && u.ovr && u.ovr.QT) || {})) {
    const m = /(\d+)$/.exec(String(k));
    if (m) mx = Math.max(mx, +m[1]);
  }
  return 'QT' + ('00' + (mx + 1)).slice(-3);
}

async function saveUnitKv(db, L0, k, byName, now, gzipB64) {
  const u = L0.u;
  u.ver = (+u.ver || 0) + 1;
  let v = JSON.stringify(u);
  if (L0.row.z) v = await gzipB64(v);
  const ver = L0.row.ver + 1;
  const st = [db.prepare('DELETE FROM qt_part WHERE k = ?').bind(k)];
  let np = 0;
  for (let i = 0; i < v.length || i === 0; i += MAX_CH) {
    st.push(db.prepare('INSERT INTO qt_part (k, i, v) VALUES (?, ?, ?)').bind(k, np++, v.slice(i, i + MAX_CH)));
    if (!v.length) break;
  }
  st.push(db.prepare('UPDATE qt_kv SET ver = ?, at = ?, nguoi = ?, n = ?, size = ? WHERE k = ?').bind(ver, now, byName, np, v.length, k));
  for (let i = 0; i < st.length; i += 4) await db.batch(st.slice(i, i + 4));
  return ver;
}

const DOC_DEF = ['Sơ yếu lý lịch', 'CV', 'Bản sao CCCD', 'Bằng cấp, chứng chỉ', 'Giấy khám sức khỏe', 'Ảnh 3x4', 'Đơn xin việc', 'Xác nhận thông tin cư trú', 'Cam kết bảo mật, nội quy'];
const DOC_OPT = { 'CV': 1 };
const GT_FIX = { 'Mã NV': 1, 'Họ và tên': 1, 'Ghi chú hồ sơ': 1 };
const EXT_DOC_MAX_FILE = 5 * 1024 * 1024;
const EXT_DOC_MAX_TOTAL = 15 * 1024 * 1024;
const EXT_DOC_MAX_FILE_NO_R2 = 1300 * 1024;
const EXT_DOC_MAX_TOTAL_NO_R2 = 4 * 1024 * 1024;
const EXT_DOC_MAX_COUNT = 6;
const EXT_DOC_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

function inferDocMime(file) {
  const t = String((file && file.type) || '').toLowerCase().trim();
  if (EXT_DOC_MIMES.has(t)) return t;
  const nm = String((file && file.name) || '').toLowerCase();
  if (/\.(jpe?g)$/.test(nm)) return 'image/jpeg';
  if (/\.png$/.test(nm)) return 'image/png';
  if (/\.webp$/.test(nm)) return 'image/webp';
  if (/\.pdf$/.test(nm)) return 'application/pdf';
  if (/\.doc$/.test(nm)) return 'application/msword';
  if (/\.docx$/.test(nm)) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  return '';
}

function getDocTypes(u) {
  if (u && Array.isArray(u.docTypes) && u.docTypes.length) return u.docTypes.slice();
  const data = (u && u.data) || {};
  const src = u && u.base ? (u.base.GT || []) : (u && u.ovr && u.ovr.GT ? [] : (data.GT || []));
  const seen = {};
  const out = [];
  for (const r of src) {
    for (const k of Object.keys(r || {})) {
      if (!GT_FIX[k] && k.charAt(0) !== '_' && !seen[k]) {
        seen[k] = 1;
        out.push(k);
      }
    }
  }
  if (out.length) {
    for (const k of Object.keys(DOC_OPT)) seen[k] = 1;
  }
  const ord = DOC_DEF.filter(d => seen[d]).concat(out.filter(d => DOC_DEF.indexOf(d) < 0));
  return ord.length ? ord : DOC_DEF.slice();
}

function docVal(v) {
  if (v === null || v === undefined || String(v).trim() === '') return { st: 'miss' };
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const d = new Date(Date.UTC(1899, 11, 30) + v * 86400000);
    return { st: 'ok', d: d.toISOString().slice(0, 10) };
  }
  const s = String(v).trim();
  if (/^khong ap dung$|^mien$|^k\/a$/i.test(stripAcc(s)) || /không áp dụng|^miễn/i.test(s)) return { st: 'na' };
  const iso = toIsoDate(s);
  const isDate = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  return { st: 'ok', d: isDate ? iso : null, t: isDate ? '' : s };
}

function docStatusLabel(d) {
  if (!d || d.st === 'miss') return 'Còn thiếu';
  if (d.st === 'na') return 'Không áp dụng';
  return d.d ? 'Đã nộp ' + vnDate(d.d) : (d.t || 'Đã nộp');
}

function getDocStatusList(u, ma, pendingDocsMap, khoCountMap) {
  const maUp = String(ma || '').toUpperCase();
  const row = ((u && u.data && u.data.GT) || []).find(r => r && String(r['Mã NV'] || '').toUpperCase() === maUp) || {};
  return getDocTypes(u).map(k => {
    const v = docVal(row[k]);
    if (v.st === 'miss' && DOC_OPT[k]) {
      v.st = 'na';
      v.opt = 1;
    }
    return {
      loai_gt: k,
      st: v.st,
      label: docStatusLabel(v),
      pending: !!(pendingDocsMap && pendingDocsMap[k]),
      file_count: (khoCountMap && khoCountMap[k]) || 0
    };
  });
}

async function cleanupPendingDocs(db, env, ycId) {
  const rows = (await db.prepare('SELECT id, r2_key FROM ext_hs_doc WHERE yc_id = ?').bind(ycId).all()).results || [];
  if (!rows.length) return;
  if (hasR2(env)) {
    const keys = rows.map(r => r.r2_key).filter(Boolean);
    if (keys.length) {
      try { await env.R2.delete(keys); } catch { }
    }
  }
  await db.prepare('DELETE FROM ext_hs_doc WHERE yc_id = ?').bind(ycId).run();
}

function canViewHs(QS) {
  if (!QS || QS.none) return false;
  if (QS.sys) return true;
  return ['nv', 'hoso', 'appnv'].some(m => QS.q[m] === 'x' || QS.q[m] === 's');
}

function canApproveHs(QS) {
  if (!QS || QS.none) return false;
  return !!(QS.sys || QS.can(['nv', 'hoso', 'appnv']));
}

export async function extFetch(req, env, url, helpers) {
  const p = url.pathname;
  const bundleCache = url.searchParams.get('v') ? 'public, max-age=31536000, immutable' : 'no-cache';
  if (p === '/ext/app.js') {
    return new Response(EXT_APP_JS + '\n' + EXT_KPI_APP_JS + '\n' + EXT_KPI_FORM_APP_JS + '\n' + EXT_KPI_MGR_APP_JS + '\n' + EXT_DEV_APP_JS + '\n' + EXT_TB_APP_JS + '\n' + EXT_MEET_APP_JS + '\n' + EXT_VIEW_AS_APP_JS + '\n' + EXT_LC_LOCK_APP_JS + '\n' + EXT_VER_APP_JS, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': bundleCache } });
  }
  if (p === '/ext/admin.js') {
    return new Response(EXT_ADMIN_JS + '\n' + EXT_KPI_ADMIN_JS + '\n' + EXT_KPI_FORM_ADMIN_JS + '\n' + EXT_DEV_ADMIN_JS + '\n' + EXT_TB_ADMIN_JS + '\n' + EXT_LC_LOCK_ADMIN_JS + '\n' + EXT_MEET_ADMIN_JS + '\n' + EXT_VIEW_AS_ADMIN_JS + '\n' + EXT_KL_TPL_ADMIN_JS, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': bundleCache } });
  }
  if (p === '/api/ext/app-ver' && req.method === 'GET') {
    const ver = helpers.ver ? extFormatVer(helpers.ver) : extFormatVer('1.0.15');
    return helpers.json({ ok: true, ver });
  }
  const vaRes = await viewAsFetch(req, env, url, helpers);
  if (vaRes) return vaRes;
  if (p.startsWith('/f/') || p.startsWith('/api/ext/kpi/public-form/')) {
    await helpers.ensureSchema(env.DB);
    const pubRes = await kpiPublicPageFetch(req, env, url, helpers);
    if (pubRes) return pubRes;
  }
  const devRes = await devFetch(req, env, url, helpers);
  if (devRes) return devRes;
  const tbRes = await tbFetch(req, env, url, helpers);
  if (tbRes) return tbRes;
  const meetRes = await meetFetch(req, env, url, helpers);
  if (meetRes) return meetRes;
  const klTplRes = await klTplFetch(req, env, url, helpers);
  if (klTplRes) return klTplRes;
  const lcLockRes = await lcLockFetch(req, env, url, helpers);
  if (lcLockRes) return lcLockRes;
  const r2Res = await handleR2Routes(req, env, url, helpers);
  if (r2Res) return r2Res;
  const r2NoBind = await handleR2StatusNoBinding(req, env, url, helpers);
  if (r2NoBind) return r2NoBind;
  const noR2Sync = await protectNoR2KhoSync(req, env, url, helpers);
  if (noR2Sync) return noR2Sync;
  if (!p.startsWith('/api/ext/')) return null;

  const db = env.DB;
  await helpers.ensureSchema(db);
  const now = Date.now();
  const demo = helpers.isDemo(env, url);
  const { json, bad } = helpers;
  const ver = helpers.ver ? extFormatVer(helpers.ver) : extFormatVer('1.0.13');

  // ---------- Employee self-service routes ----------
  if (p === '/api/ext/hs-me' && req.method === 'GET') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (demo) return bad('Tính năng cập nhật hồ sơ chưa bật ở bản dùng thử.', 403);

    const ma = s.nv.ma;
    const HS = await helpers.hoSoOf(db, ma);
    const found = await findEmployeeUnit(db, ma, HS && HS.uid, helpers);
    if (!found) return bad('Hồ sơ nhân viên chưa đồng bộ vào dữ liệu công ty trên máy chủ.', 404);

    const cur = {};
    const cur_masked = {};
    for (const f of EXT_HS_FIELDS) {
      const raw = found.e[f.key];
      if (f.sens) {
        cur[f.key] = '';
        cur_masked[f.key] = hsMask(raw);
      } else if (f.type === 'date') {
        cur[f.key] = toIsoDate(raw);
      } else {
        cur[f.key] = raw == null ? '' : String(raw);
      }
    }

    const pendingRows = (await db.prepare("SELECT * FROM ext_hs_yc WHERE ma = ? AND trang_thai = 'Chờ duyệt' ORDER BY tao DESC LIMIT 20").bind(ma).all()).results;
    const histRows = (await db.prepare('SELECT id, yc_id, loai, hanh_dong, thay_doi, ghi_chu, nguoi_ten, at FROM ext_hs_log WHERE ma = ? ORDER BY at DESC LIMIT 40').bind(ma).all()).results;
    const khoRows = (await db.prepare("SELECT ref, COUNT(*) AS cnt FROM kho_file WHERE ma = ? AND kho = 'hoso' GROUP BY ref").bind(ma.toUpperCase()).all()).results || [];
    const khoCountMap = {};
    for (const kr of khoRows) {
      if (kr.ref) khoCountMap[kr.ref] = Number(kr.cnt) || 0;
    }

    const mapPend = r => ({
      id: r.id,
      loai: r.loai || 'ho_so',
      tao: r.tao,
      ghi_chu: r.ghi_chu || '',
      trang_thai: r.trang_thai,
      thay_doi: maskChanges(parseJson(r.thay_doi, {}))
    });
    const pendings = pendingRows.map(mapPend);
    const pendingDocsMap = {};
    for (const pItem of pendings) {
      const m = pItem.thay_doi && pItem.thay_doi._meta;
      if (pItem.loai === 'giay_to' && m && m.loai_gt) pendingDocsMap[m.loai_gt] = true;
    }

    return json({
      ok: true,
      ver,
      fields: EXT_HS_FIELDS,
      hv_fields: EXT_HV_FIELDS,
      cur,
      cur_masked,
      hoc_van: listHocVan(found.L0.u, ma.toUpperCase()),
      giay_to: getDocStatusList(found.L0.u, ma.toUpperCase(), pendingDocsMap, khoCountMap),
      pending: pendings.find(x => !x.loai || x.loai === 'ho_so') || null,
      pendings,
      history: histRows.map(r => ({
        id: r.id,
        yc_id: r.yc_id,
        loai: r.loai || 'ho_so',
        hanh_dong: r.hanh_dong,
        ghi_chu: r.ghi_chu || '',
        nguoi_ten: r.nguoi_ten || '',
        at: r.at,
        thay_doi: parseJson(r.thay_doi, {})
      }))
    });
  }

  if (p === '/api/ext/hs-gui' && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (demo) return bad('Tính năng cập nhật hồ sơ chưa bật ở bản dùng thử.', 403);

    const ma = s.nv.ma;
    const body = await req.json().catch(() => ({}));
    const loai = body.loai === 'hoc_van' ? 'hoc_van' : 'ho_so';

    const pendingSame = (await db.prepare("SELECT id, loai, thay_doi FROM ext_hs_yc WHERE ma = ? AND trang_thai = 'Chờ duyệt'").bind(ma).all()).results;
    if (loai === 'ho_so') {
      if (pendingSame.some(r => (r.loai || 'ho_so') === 'ho_so')) {
        return bad('Bạn đang có một yêu cầu cập nhật hồ sơ chờ duyệt. Hãy hủy yêu cầu cũ trước khi gửi yêu cầu mới.', 409);
      }
    } else {
      const maDongReq = cleanStr(body.ma_dong || '', 40);
      const hvPend = pendingSame.filter(r => r.loai === 'hoc_van');
      if (hvPend.some(r => {
        const meta = (parseJson(r.thay_doi, {}) || {})._meta || {};
        return maDongReq ? meta.ma_dong === maDongReq : meta.op === 'them';
      })) {
        return bad(maDongReq ? 'Bạn đang có yêu cầu sửa mục học vấn này chờ duyệt.' : 'Bạn đang có yêu cầu thêm học vấn chờ duyệt. Hãy hủy yêu cầu cũ hoặc đợi duyệt xong.', 409);
      }
    }

    const HS = await helpers.hoSoOf(db, ma);
    const found = await findEmployeeUnit(db, ma, HS && HS.uid, helpers);
    if (!found) return bad('Không tìm thấy hồ sơ nhân viên trong dữ liệu công ty.', 404);

    let changes;
    if (loai === 'ho_so') {
      const diff = sanitizeAndDiff(body.data, found.e, found.L0.u.data.NV, ma);
      if (diff.err) return bad(diff.err, 400);
      changes = diff.changes;
    } else {
      const maDong = cleanStr(body.ma_dong || '', 40);
      let curQt = null;
      if (maDong) {
        curQt = ((found.L0.u.data && found.L0.u.data.QT) || []).find(q =>
          q && String(q['Mã NV'] || '').toUpperCase() === ma.toUpperCase() &&
          q['Loại quá trình'] === 'Học vấn' &&
          String(q['Mã dòng'] || '') === maDong
        );
        if (!curQt) return bad('Không tìm thấy mục học vấn cần sửa.', 404);
      }
      const diff = sanitizeAndDiffHocVan(body.data, curQt);
      if (diff.err) return bad(diff.err, 400);
      changes = diff.changes;
    }

    const ycId = (loai === 'hoc_van' ? 'HV-' : 'HS-') + new Date(now + VN_MS).toISOString().slice(2, 10).replace(/-/g, '') + '-' + helpers.randHex(3).toUpperCase();
    const note = cleanStr(body.ghi_chu || '', 300);
    const ten = found.e['Họ và tên'] || s.nv.ten || ma;
    const pb = found.e['Phòng ban'] || s.nv.pb || '';
    const cty = (found.L0.u.info && found.L0.u.info.ten) || found.L0.u.name || '';
    const masked = maskChanges(changes);

    await db.batch([
      db.prepare('INSERT INTO ext_hs_yc (id, ma, ten, uid, cty, pb, loai, trang_thai, thay_doi, ghi_chu, tao, cap_nhat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(ycId, ma, ten, found.uid, cty, pb, loai, 'Chờ duyệt', JSON.stringify(changes), note, now, now),
      db.prepare('INSERT INTO ext_hs_log (yc_id, ma, ten, uid, pb, loai, hanh_dong, thay_doi, ghi_chu, nguoi_ma, nguoi_ten, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(ycId, ma, ten, found.uid, pb, loai, 'gui', JSON.stringify(masked), note, ma, ten, now)
    ]);

    return json({ ok: true, id: ycId, ver });
  }

  if (p === '/api/ext/hs-doc-gui' && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (demo) return bad('Tính năng nộp giấy tờ chưa bật ở bản dùng thử.', 403);

    const ma = s.nv.ma;
    const fd = await req.formData().catch(() => null);
    if (!fd) return bad('Dữ liệu tải lên không hợp lệ.', 400);

    const loaiGt = cleanStr(fd.get('loai_gt') || '', 120);
    if (!loaiGt) return bad('Vui lòng chọn loại giấy tờ cần nộp.', 400);
    const note = cleanStr(fd.get('ghi_chu') || '', 300);

    const rawFiles = fd.getAll('files').filter(f => f && typeof f === 'object' && typeof f.arrayBuffer === 'function' && f.size > 0);
    if (!rawFiles.length) return bad('Vui lòng chọn ít nhất 1 file hoặc ảnh để tải lên.', 400);
    if (rawFiles.length > EXT_DOC_MAX_COUNT) return bad(`Mỗi lần nộp tối đa ${EXT_DOC_MAX_COUNT} file.`, 400);

    const useR2 = hasR2(env);
    const maxFile = useR2 ? EXT_DOC_MAX_FILE : EXT_DOC_MAX_FILE_NO_R2;
    const maxTotal = useR2 ? EXT_DOC_MAX_TOTAL : EXT_DOC_MAX_TOTAL_NO_R2;
    let totalSize = 0;
    const parsedFiles = [];
    const rolesRaw = fd.getAll('roles').map(x => cleanStr(x, 40));
    for (let i = 0; i < rawFiles.length; i++) {
      const f = rawFiles[i];
      if (f.size > maxFile) {
        return bad(useR2
          ? `File "${cleanStr(f.name, 60)}" vượt quá giới hạn 5 MB.`
          : `File "${cleanStr(f.name, 60)}" vượt quá giới hạn 1,3 MB (máy chủ chưa gắn kho lưu trữ R2).`, 413);
      }
      totalSize += f.size;
      if (totalSize > maxTotal) {
        return bad(useR2
          ? 'Tổng dung lượng các file vượt quá 15 MB.'
          : 'Tổng dung lượng các file vượt quá 4 MB (máy chủ chưa gắn kho lưu trữ R2).', 413);
      }
      const mime = inferDocMime(f);
      if (!mime) return bad(`Định dạng file "${cleanStr(f.name, 60)}" không hỗ trợ. Chỉ nhận ảnh (JPG, PNG, WebP), PDF hoặc Word (.doc, .docx).`, 400);
      const buf = new Uint8Array(await f.arrayBuffer());
      parsedFiles.push({
        ten: cleanStr(f.name || ('file_' + (i + 1)), 160) || ('file_' + (i + 1)),
        mime,
        size: buf.length,
        vai_tro: rolesRaw[i] || cleanStr(fd.get('role_' + i) || '', 40) || 'chung',
        bytes: buf
      });
    }

    const pendingSame = (await db.prepare("SELECT id, loai, thay_doi FROM ext_hs_yc WHERE ma = ? AND trang_thai = 'Chờ duyệt'").bind(ma).all()).results;
    if (pendingSame.some(r => {
      const m = (parseJson(r.thay_doi, {}) || {})._meta || {};
      return r.loai === 'giay_to' && m.loai_gt === loaiGt;
    })) {
      return bad(`Bạn đang có yêu cầu nộp "${loaiGt}" chờ duyệt. Hãy hủy yêu cầu cũ hoặc đợi duyệt xong.`, 409);
    }

    const HS = await helpers.hoSoOf(db, ma);
    const found = await findEmployeeUnit(db, ma, HS && HS.uid, helpers);
    if (!found) return bad('Không tìm thấy hồ sơ nhân viên trong dữ liệu công ty.', 404);

    const docTypesList = getDocTypes(found.L0.u);
    if (!docTypesList.includes(loaiGt)) {
      return bad(`Loại giấy tờ "${loaiGt}" không nằm trong danh mục của đơn vị.`, 400);
    }

    const maUp = ma.toUpperCase();
    const curGtRow = ((found.L0.u.data && found.L0.u.data.GT) || []).find(r => r && String(r['Mã NV'] || '').toUpperCase() === maUp) || {};
    const oldVal = docVal(curGtRow[loaiGt]);
    const oldLabel = docStatusLabel(oldVal);

    const ycId = 'GT-' + new Date(now + VN_MS).toISOString().slice(2, 10).replace(/-/g, '') + '-' + helpers.randHex(3).toUpperCase();
    const ten = found.e['Họ và tên'] || s.nv.ten || ma;
    const pb = found.e['Phòng ban'] || s.nv.pb || '';
    const cty = (found.L0.u.info && found.L0.u.info.ten) || found.L0.u.name || '';

    const docMetaList = [];
    const docStmts = [];
    for (let i = 0; i < parsedFiles.length; i++) {
      const pf = parsedFiles[i];
      const docId = 'doc_' + helpers.randHex(8);
      const r2Key = useR2 ? ('ext_doc/' + ycId + '/' + docId) : '';
      if (useR2) {
        await env.R2.put(r2Key, pf.bytes, { httpMetadata: { contentType: pf.mime } });
      }
      docMetaList.push({
        id: docId,
        ten: pf.ten,
        mime: pf.mime,
        size: pf.size,
        vai_tro: pf.vai_tro
      });
      docStmts.push(
        db.prepare('INSERT INTO ext_hs_doc (id, yc_id, ma, loai_gt, vai_tro, ten, mime, size, r2_key, data, tao) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(docId, ycId, ma, loaiGt, pf.vai_tro, pf.ten, pf.mime, pf.size, r2Key, useR2 ? '' : bytesToB64(pf.bytes), now)
      );
    }

    const roleTxt = f => f.vai_tro === 'mat_truoc' ? 'Mặt trước: ' : f.vai_tro === 'mat_sau' ? 'Mặt sau: ' : '';
    const summaryVal = `Nộp ${docMetaList.length} file (${docMetaList.map(f => roleTxt(f) + f.ten).join(', ')})`;
    const changes = {
      _meta: { loai: 'giay_to', loai_gt: loaiGt, files: docMetaList },
      [loaiGt]: { label: loaiGt, old: oldLabel, new: summaryVal }
    };
    const masked = maskChanges(changes);

    docStmts.push(
      db.prepare('INSERT INTO ext_hs_yc (id, ma, ten, uid, cty, pb, loai, trang_thai, thay_doi, ghi_chu, tao, cap_nhat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(ycId, ma, ten, found.uid, cty, pb, 'giay_to', 'Chờ duyệt', JSON.stringify(changes), note, now, now),
      db.prepare('INSERT INTO ext_hs_log (yc_id, ma, ten, uid, pb, loai, hanh_dong, thay_doi, ghi_chu, nguoi_ma, nguoi_ten, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(ycId, ma, ten, found.uid, pb, 'giay_to', 'gui', JSON.stringify(masked), note, ma, ten, now)
    );
    await db.batch(docStmts);

    return json({ ok: true, id: ycId, ver });
  }

  if (p === '/api/ext/hs-doc-file' && req.method === 'GET') {
    if (demo) return bad('Không hỗ trợ ở bản dùng thử.', 403);
    const docId = String(url.searchParams.get('id') || '').trim();
    if (!docId) return bad('Thiếu mã file.', 400);
    const doc = await db.prepare('SELECT * FROM ext_hs_doc WHERE id = ?').bind(docId).first();
    if (!doc) return bad('File tạm không còn tồn tại hoặc yêu cầu đã được xử lý.', 404);

    let allowed = false;
    const s = await helpers.session(db, req, 'nv');
    if (s && String(s.nv.ma || '').toUpperCase() === String(doc.ma || '').toUpperCase()) {
      allowed = true;
    } else {
      const U = await helpers.qtUser(db, req);
      if (U) {
        const QS = await helpers.qtScope(db, U);
        if (canViewHs(QS)) {
          const yc = await db.prepare('SELECT uid, ma FROM ext_hs_yc WHERE id = ?').bind(doc.yc_id).first();
          if (yc && QS.unitOk(yc.uid)) {
            if (!QS.pb || !QS.pb.length || QS.sys) {
              allowed = true;
            } else {
              const L0 = await helpers.xcLoad(db, 'unit:' + yc.uid);
              const okMap = (!L0.loi && L0.u) ? helpers.xcPbSet(L0.u, QS.pb) : {};
              const maUp = String(yc.ma || '').toUpperCase();
              if (Object.keys(okMap).some(m => m.toUpperCase() === maUp)) allowed = true;
            }
          }
        }
      }
    }
    if (!allowed) return bad('Không có quyền xem file này.', 403);

    const dl = url.searchParams.get('dl') === '1';
    const safeInline = /^(application\/pdf|image\/(png|jpeg|webp|gif))$/.test(doc.mime || '');
    const disp = (!safeInline || dl ? 'attachment' : 'inline') + "; filename*=UTF-8''" + encodeURIComponent(doc.ten || 'file');
    const hdrs = {
      'content-type': doc.mime || 'application/octet-stream',
      'content-disposition': disp,
      'x-content-type-options': 'nosniff',
      'cache-control': 'private, no-store',
      'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox"
    };
    if (doc.r2_key && hasR2(env)) {
      const obj = await env.R2.get(doc.r2_key);
      if (obj) return new Response(obj.body, { headers: hdrs });
    }
    if (doc.data) {
      return new Response(b64ToBytes(doc.data), { headers: hdrs });
    }
    return bad('Không tìm thấy nội dung file.', 404);
  }

  if (p === '/api/ext/hs-huy' && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (demo) return bad('Không hỗ trợ ở bản dùng thử.', 403);

    const body = await req.json().catch(() => ({}));
    const id = String(body.id || '').trim();
    if (!id) return bad('Thiếu mã yêu cầu.');

    const yc = await db.prepare('SELECT * FROM ext_hs_yc WHERE id = ? AND ma = ?').bind(id, s.nv.ma).first();
    if (!yc) return bad('Không tìm thấy yêu cầu.', 404);
    if (yc.trang_thai !== 'Chờ duyệt') return bad('Chỉ hủy được yêu cầu đang chờ duyệt.', 409);

    const loai = yc.loai || 'ho_so';
    const masked = maskChanges(parseJson(yc.thay_doi, {}));
    await db.batch([
      db.prepare("UPDATE ext_hs_yc SET trang_thai = 'Đã hủy', cap_nhat = ? WHERE id = ? AND trang_thai = 'Chờ duyệt'").bind(now, id),
      db.prepare('INSERT INTO ext_hs_log (yc_id, ma, ten, uid, pb, loai, hanh_dong, thay_doi, ghi_chu, nguoi_ma, nguoi_ten, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, yc.ma, yc.ten, yc.uid, yc.pb, loai, 'huy', JSON.stringify(masked), 'Nhân viên tự hủy yêu cầu', s.nv.ma, yc.ten || s.nv.ten, now)
    ]);
    if (loai === 'giay_to') await cleanupPendingDocs(db, env, id);
    return json({ ok: true, ver });
  }

  // ---------- HR / Admin approval & audit routes ----------
  if (p.startsWith('/api/ext/hs-')) {
    if (demo) return bad('Không hỗ trợ ở bản dùng thử.', 403);
    const U = await helpers.qtUser(db, req);
    if (!U) return bad('Phiên đăng nhập trang quản trị đã hết.', 401);
    const QS = await helpers.qtScope(db, U);
    if (!canViewHs(QS)) return bad('Tài khoản chưa có quyền xem/duyệt hồ sơ nhân viên.', 403);

    const canApprove = canApproveHs(QS);

    const pbRestricted = !QS.sys && Array.isArray(QS.pb) && QS.pb.length > 0;
    const dvRestricted = !QS.sys && QS.dv !== 'all';
    let pbAllowMap = null;
    let allowedUids = null;
    if (pbRestricted || dvRestricted) {
      const units = (await db.prepare("SELECT k FROM qt_kv WHERE k LIKE 'unit:%'").all()).results;
      allowedUids = [];
      if (pbRestricted) pbAllowMap = {};
      for (const r of units) {
        const uid = r.k.slice(5);
        if (!QS.unitOk(uid)) continue;
        allowedUids.push(uid);
        if (pbRestricted) {
          const L0 = await helpers.xcLoad(db, r.k);
          if (!L0.loi && L0.u) {
            const okMap = helpers.xcPbSet(L0.u, QS.pb);
            const set = {};
            Object.keys(okMap).forEach(m => { set[m.toUpperCase()] = 1; });
            pbAllowMap[uid] = set;
          }
        }
      }
    }
    const sqlLit = v => "'" + String(v == null ? '' : v).replace(/'/g, "''") + "'";
    const sqlIn = arr => arr.map(sqlLit).join(',');
    const scopeSql = alias => {
      if (QS.sys) return '';
      const uidCol = alias + '.uid';
      const maCol = alias + '.ma';
      if (pbAllowMap) {
        const parts = [];
        for (const uid of Object.keys(pbAllowMap)) {
          const mas = Object.keys(pbAllowMap[uid] || {});
          if (!mas.length) continue;
          parts.push(`(${uidCol} = ${sqlLit(uid)} AND UPPER(${maCol}) IN (${sqlIn(mas)}))`);
        }
        return parts.length ? ' AND (' + parts.join(' OR ') + ')' : ' AND 0';
      }
      if (allowedUids) {
        return allowedUids.length ? ` AND ${uidCol} IN (${sqlIn(allowedUids)})` : ' AND 0';
      }
      return '';
    };
    const rowInScope = r => QS.unitOk(r.uid) && (!pbAllowMap || (pbAllowMap[r.uid] && pbAllowMap[r.uid][String(r.ma || '').toUpperCase()]));

    if (p === '/api/ext/hs-kho-status' && req.method === 'GET') {
      const maQ = cleanStr(url.searchParams.get('ma') || '', 30).toUpperCase();
      if (!maQ) return json({ ok: true, map: {} });
      const rows = (await db.prepare("SELECT k, meta FROM qt_kv WHERE k LIKE 'kho:%' AND UPPER(json_extract(meta, '$.nv')) = ?").bind(maQ).all()).results || [];
      const map = {};
      for (const r of rows) {
        const m = parseJson(r.meta, null);
        if (!m || !QS.unitOk(m.u)) continue;
        if (m.hieu_luc !== undefined) {
          map[r.k.slice(4)] = Number(m.hieu_luc) ? 1 : 0;
        }
      }
      return json({ ok: true, map });
    }

    if (p === '/api/ext/hs-ds' && req.method === 'GET') {
      const summary = url.searchParams.get('summary') === '1';
      const pendingSql = "SELECT y.* FROM ext_hs_yc y WHERE y.trang_thai = 'Chờ duyệt'" + scopeSql('y') + ' ORDER BY y.tao DESC LIMIT 200';
      const pendingAll = (await db.prepare(pendingSql).all()).results;
      if (summary) {
        return json({ ok: true, ver, pending_count: pendingAll.length, can_duyet: canApprove });
      }

      const q = cleanStr(url.searchParams.get('q') || '', 60).toLowerCase();
      const act = cleanStr(url.searchParams.get('act') || '', 20);
      let histSql = 'SELECT l.* FROM ext_hs_log l WHERE 1=1' + scopeSql('l');
      const histParams = [];
      if (act) {
        histSql += ' AND l.hanh_dong = ?';
        histParams.push(act);
      }
      if (q) {
        histSql += ' AND (LOWER(l.ma) LIKE ? OR LOWER(l.ten) LIKE ?)';
        histParams.push('%' + q + '%', '%' + q + '%');
      }
      histSql += ' ORDER BY l.at DESC LIMIT 120';
      const histStmt = histParams.length ? db.prepare(histSql).bind(...histParams) : db.prepare(histSql);
      const histAll = (await histStmt.all()).results;

      return json({
        ok: true,
        ver,
        can_duyet: canApprove,
        pending_count: pendingAll.length,
        requests: pendingAll.map(r => {
          const raw = parseJson(r.thay_doi, {});
          return {
            id: r.id,
            ma: r.ma,
            ten: r.ten,
            uid: r.uid,
            cty: r.cty,
            pb: r.pb,
            loai: r.loai || 'ho_so',
            trang_thai: r.trang_thai,
            ghi_chu: r.ghi_chu || '',
            tao: r.tao,
            thay_doi: maskChanges(raw),
            thay_doi_raw: canApprove ? raw : undefined
          };
        }),
        history: histAll.map(r => ({
          id: r.id,
          yc_id: r.yc_id,
          ma: r.ma,
          ten: r.ten,
          uid: r.uid,
          pb: r.pb,
          loai: r.loai || 'ho_so',
          hanh_dong: r.hanh_dong,
          ghi_chu: r.ghi_chu || '',
          nguoi_ma: r.nguoi_ma || '',
          nguoi_ten: r.nguoi_ten || '',
          at: r.at,
          thay_doi: parseJson(r.thay_doi, {})
        }))
      });
    }

    if (p === '/api/ext/hs-duyet' && req.method === 'POST') {
      if (!canApprove) return bad('Tài khoản chỉ có quyền xem, không có quyền duyệt hồ sơ.', 403);
      const body = await req.json().catch(() => ({}));
      const id = String(body.id || '').trim();
      if (!id) return bad('Thiếu mã yêu cầu.');

      const yc = await db.prepare('SELECT * FROM ext_hs_yc WHERE id = ?').bind(id).first();
      if (!yc) return bad('Không tìm thấy yêu cầu.', 404);
      if (!rowInScope(yc)) return bad('Tài khoản không được giao công ty hoặc phòng ban này.', 403);
      if (yc.trang_thai !== 'Chờ duyệt') return bad('Yêu cầu này đã được xử lý trước đó.', 409);
      const claim = await db.prepare("UPDATE ext_hs_yc SET cap_nhat = ? WHERE id = ? AND trang_thai = 'Chờ duyệt' AND cap_nhat = ?").bind(now, id, yc.cap_nhat).run();
      if (!claim.meta || claim.meta.changes === 0) return bad('Yêu cầu này đang được xử lý hoặc đã duyệt trước đó.', 409);

      const rawChanges = parseJson(yc.thay_doi, {});
      const loai = yc.loai || (rawChanges._meta && rawChanges._meta.loai) || 'ho_so';
      const keys = Object.keys(rawChanges).filter(k => k !== '_meta');
      if (!keys.length) return bad('Yêu cầu không có trường thay đổi.');

      const k = 'unit:' + yc.uid;
      const L0 = await helpers.xcLoad(db, k);
      if (L0.loi || !L0.u || !L0.u.data || !Array.isArray(L0.u.data.NV)) {
        return bad(L0.loi || 'Không đọc được dữ liệu công ty trên máy chủ.', 500);
      }

      const maUp = String(yc.ma || '').toUpperCase();
      const idx = L0.u.data.NV.findIndex(e => String((e && e['Mã NV']) || '').toUpperCase() === maUp);
      if (idx < 0) return bad(`Không tìm thấy nhân viên ${yc.ma} trong dữ liệu công ty.`, 404);

      const curE = L0.u.data.NV[idx];
      const origKey = String(curE['Mã NV'] || yc.ma);
      const vnNow = vnNowStr(now);

      if (!L0.u.base) L0.u.base = structuredClone(L0.u.data);
      if (!L0.u.ovr || typeof L0.u.ovr !== 'object') L0.u.ovr = {};
      if (!Array.isArray(L0.u.chlog)) L0.u.chlog = [];

      let updatedE = curE;
      let chSummary = '';
      let patchNameChanged = '';

      if (loai === 'giay_to') {
        const meta = rawChanges._meta || {};
        const loaiGt = cleanStr(meta.loai_gt || keys[0] || '', 120);
        if (!loaiGt) return bad('Thiếu loại giấy tờ trong yêu cầu.', 400);
        const docs = (await db.prepare('SELECT * FROM ext_hs_doc WHERE yc_id = ? ORDER BY tao').bind(id).all()).results || [];
        if (!docs.length) return bad('Không tìm thấy file đính kèm trong yêu cầu này.', 404);

        const useR2 = hasR2(env);
        // 1. Keep only the latest active files in kho_file (employee app)
        const oldKhoRows = (await db.prepare("SELECT id FROM kho_file WHERE ma = ? AND kho = 'hoso' AND ref = ?").bind(maUp, loaiGt.slice(0, 120)).all()).results || [];
        if (oldKhoRows.length) {
          if (useR2) {
            try { await env.R2.delete(oldKhoRows.map(r => 'kho/' + r.id)); } catch { }
          }
          await db.prepare("DELETE FROM kho_file WHERE ma = ? AND kho = 'hoso' AND ref = ?").bind(maUp, loaiGt.slice(0, 120)).run();
        }

        // 2. Keep all historical files in qt_kv/qt_part (admin app), marking older ones as superseded (hieu_luc: 0)
        const vnIsoMin = new Date(now + VN_MS).toISOString().slice(0, 16);
        const oldQtRows = (await db.prepare("SELECT k, meta FROM qt_kv WHERE k LIKE 'kho:%' AND json_extract(meta, '$.u') = ? AND UPPER(json_extract(meta, '$.nv')) = ? AND json_extract(meta, '$.kho') = 'hoso' AND json_extract(meta, '$.ref') = ?").bind(yc.uid, maUp, loaiGt.slice(0, 120)).all()).results || [];
        const qtSupersedeStmts = [];
        for (const qr of oldQtRows) {
          const m = parseJson(qr.meta, null);
          if (!m) continue;
          m.hieu_luc = 0;
          m.het_hl = vnIsoMin;
          qtSupersedeStmts.push(db.prepare('UPDATE qt_kv SET ver = ver + 1, meta = ? WHERE k = ?').bind(JSON.stringify(m), qr.k));
        }
        for (let i = 0; i < qtSupersedeStmts.length; i += 4) {
          await db.batch(qtSupersedeStmts.slice(i, i + 4));
        }

        const khoStmts = [];
        const qtKhoStmts = [];
        const byActor = (U.ten || U.ma || 'quantri') + ' (duyệt HS)';
        for (const doc of docs) {
          const khoId = 'extdoc_' + doc.id;
          let bytes = null;
          let dataB64 = '';
          let rawB64 = '';
          if (doc.r2_key && useR2) {
            const obj = await env.R2.get(doc.r2_key);
            if (obj) bytes = new Uint8Array(await obj.arrayBuffer());
          }
          if (!bytes && doc.data) {
            if (useR2) bytes = b64ToBytes(doc.data);
            else dataB64 = doc.data;
          }
          if (useR2) {
            if (!bytes) return bad(`Thiếu dữ liệu file "${doc.ten}" trên lưu trữ.`, 500);
            await env.R2.put('kho/' + khoId, bytes, { httpMetadata: { contentType: doc.mime || 'application/octet-stream' } });
            rawB64 = doc.data || bytesToB64(bytes);
            dataB64 = '';
          } else if (!dataB64) {
            return bad(`Thiếu dữ liệu file "${doc.ten}".`, 500);
          } else {
            rawB64 = dataB64;
          }
          khoStmts.push(
            db.prepare('INSERT INTO kho_file (id, ma, kho, ref, ten, loai, size, at, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, ten = excluded.ten, ref = excluded.ref, size = excluded.size, loai = excluded.loai, at = excluded.at')
              .bind(khoId, maUp, 'hoso', loaiGt.slice(0, 120), String(doc.ten || 'file').slice(0, 160), String(doc.mime || 'application/octet-stream').slice(0, 80), Number(doc.size) || 0, now, dataB64)
          );
          const kvKey = 'kho:' + khoId;
          const metaObj = {
            id: khoId,
            u: yc.uid,
            nv: origKey,
            kho: 'hoso',
            ref: loaiGt.slice(0, 120),
            name: String(doc.ten || 'file').slice(0, 160),
            type: String(doc.mime || 'application/octet-stream').slice(0, 80),
            size: Number(doc.size) || 0,
            at: vnIsoMin,
            hieu_luc: 1
          };
          const kvVal = JSON.stringify({ r: metaObj, b: rawB64 });
          qtKhoStmts.push(db.prepare('DELETE FROM qt_part WHERE k = ?').bind(kvKey));
          let np = 0;
          for (let i = 0; i < kvVal.length || i === 0; i += MAX_CH) {
            qtKhoStmts.push(db.prepare('INSERT INTO qt_part (k, i, v) VALUES (?, ?, ?)').bind(kvKey, np++, kvVal.slice(i, i + MAX_CH)));
            if (!kvVal.length) break;
          }
          qtKhoStmts.push(
            db.prepare('INSERT INTO qt_kv (k, ver, at, nguoi, n, z, meta, size) VALUES (?, 1, ?, ?, ?, 0, ?, ?) ON CONFLICT(k) DO UPDATE SET ver = qt_kv.ver + 1, at = excluded.at, nguoi = excluded.nguoi, n = excluded.n, meta = excluded.meta, size = excluded.size')
              .bind(kvKey, now, byActor, np, JSON.stringify(metaObj), kvVal.length)
          );
        }
        if (khoStmts.length) await db.batch(khoStmts);
        for (let i = 0; i < qtKhoStmts.length; i += 4) {
          await db.batch(qtKhoStmts.slice(i, i + 4));
        }
        await cleanupPendingDocs(db, env, id);

        if (!Array.isArray(L0.u.data.GT)) L0.u.data.GT = [];
        if (!L0.u.ovr.GT || typeof L0.u.ovr.GT !== 'object') L0.u.ovr.GT = {};
        if (!Array.isArray(L0.u.docTypes) || !L0.u.docTypes.length) L0.u.docTypes = getDocTypes(L0.u);

        const todayVn = vnNowStr(now).slice(0, 10);
        const gIdx = L0.u.data.GT.findIndex(x => x && String(x['Mã NV'] || '').toUpperCase() === maUp);
        const baseGt = gIdx >= 0 ? L0.u.data.GT[gIdx] : { 'Mã NV': origKey, 'Họ và tên': curE['Họ và tên'] || origKey };
        const prevGtOvr = (L0.u.ovr.GT[origKey] && !L0.u.ovr.GT[origKey].del && L0.u.ovr.GT[origKey].row) || {};
        const gtPatch = { 'Mã NV': origKey, 'Họ và tên': curE['Họ và tên'] || origKey, [loaiGt]: todayVn };
        const mergedGt = Object.assign({}, baseGt, gtPatch);
        L0.u.ovr.GT[origKey] = { row: Object.assign({}, prevGtOvr, gtPatch), at: vnNow };
        if (gIdx >= 0) L0.u.data.GT[gIdx] = mergedGt;
        else L0.u.data.GT.push(mergedGt);

        chSummary = `nộp ${loaiGt} (${docs.length} file, ngày ${todayVn})`;
        L0.u.chlog.unshift({
          at: vnNow,
          t: 'GT',
          k: origKey,
          txt: `${curE['Họ và tên'] || origKey} (NV tự nộp, ${U.ten || U.ma} duyệt) – ${chSummary}`
        });
      } else if (loai === 'hoc_van') {
        if (!Array.isArray(L0.u.data.QT)) L0.u.data.QT = [];
        if (!L0.u.ovr.QT || typeof L0.u.ovr.QT !== 'object') L0.u.ovr.QT = {};

        const meta = rawChanges._meta || {};
        const op = meta.op === 'sua' && meta.ma_dong ? 'sua' : 'them';
        let qtKey = op === 'sua' ? String(meta.ma_dong) : nextQtKey(L0.u);
        let qIdx = op === 'sua' ? L0.u.data.QT.findIndex(x => x && String(x['Mã dòng'] || '') === qtKey && String(x['Mã NV'] || '').toUpperCase() === maUp) : -1;
        if (op === 'sua' && qIdx < 0) return bad(`Không tìm thấy mục học vấn ${qtKey} để cập nhật.`, 404);

        const baseRow = qIdx >= 0 ? L0.u.data.QT[qIdx] : {
          'Mã dòng': qtKey,
          'Mã NV': origKey,
          'Họ và tên': curE['Họ và tên'] || origKey,
          'Loại quá trình': 'Học vấn',
          'Từ tháng': '',
          'Đến tháng': '',
          'Nội dung': '',
          'Nơi': '',
          'Ghi chú': '',
          'Trình độ': '',
          'Chuyên ngành': '',
          'Ngày hết hạn': ''
        };
        const qtPatch = { 'Mã dòng': qtKey, 'Mã NV': origKey, 'Họ và tên': curE['Họ và tên'] || origKey, 'Loại quá trình': 'Học vấn' };
        for (const fld of keys) qtPatch[fld] = rawChanges[fld].new;

        const prevQtOvr = (L0.u.ovr.QT[qtKey] && !L0.u.ovr.QT[qtKey].del && L0.u.ovr.QT[qtKey].row) || {};
        const mergedQtRow = Object.assign({}, baseRow, qtPatch);
        L0.u.ovr.QT[qtKey] = { row: Object.assign({}, prevQtOvr, mergedQtRow), at: vnNow };
        if (qIdx >= 0) L0.u.data.QT[qIdx] = mergedQtRow;
        else L0.u.data.QT.push(mergedQtRow);

        // If degree is higher than current NV Trình độ (or NV Trình độ is empty), sync NV Trình độ too
        const newTd = mergedQtRow['Trình độ'] || '';
        const newBac = qtBac(newTd || mergedQtRow['Nội dung'] || '');
        const curBac = qtBac(curE['Trình độ'] || '');
        if (newBac && (!curE['Trình độ'] || !curBac || newBac[1] > curBac[1])) {
          if (!L0.u.ovr.NV || typeof L0.u.ovr.NV !== 'object') L0.u.ovr.NV = {};
          const prevNvOvr = (L0.u.ovr.NV[origKey] && !L0.u.ovr.NV[origKey].del && L0.u.ovr.NV[origKey].row) || {};
          const tdVal = newTd || newBac[2];
          L0.u.ovr.NV[origKey] = { row: Object.assign({}, prevNvOvr, { 'Trình độ': tdVal }), at: vnNow };
          updatedE = Object.assign({}, curE, { 'Trình độ': tdVal });
          L0.u.data.NV[idx] = updatedE;
        }

        chSummary = `${op === 'sua' ? 'sửa' : 'thêm'} quá trình Học vấn (${qtKey}): ${mergedQtRow['Nội dung'] || ''}${mergedQtRow['Nơi'] ? ' – ' + mergedQtRow['Nơi'] : ''}`;
        L0.u.chlog.unshift({
          at: vnNow,
          t: 'QT',
          k: qtKey,
          txt: `${curE['Họ và tên'] || origKey} (NV tự cập nhật, ${U.ten || U.ma} duyệt) – ${chSummary}`
        });
      } else {
        const patch = {};
        for (const fld of keys) patch[fld] = rawChanges[fld].new;

        if (patch['Số CCCD/Mã số thuế']) {
          const cccd = String(patch['Số CCCD/Mã số thuế']).replace(/\s+/g, '');
          const dup = L0.u.data.NV.some(x => String((x && x['Mã NV']) || '').toUpperCase() !== maUp && String((x && x['Số CCCD/Mã số thuế']) || '').replace(/\s+/g, '') === cccd);
          if (dup) return bad('Số CCCD mới bị trùng với một hồ sơ khác trong công ty.', 409);
        }

        if (!L0.u.ovr.NV || typeof L0.u.ovr.NV !== 'object') L0.u.ovr.NV = {};
        const prevOvr = (L0.u.ovr.NV[origKey] && !L0.u.ovr.NV[origKey].del && L0.u.ovr.NV[origKey].row) || {};
        L0.u.ovr.NV[origKey] = { row: Object.assign({}, prevOvr, patch), at: vnNow };
        updatedE = Object.assign({}, curE, patch);
        L0.u.data.NV[idx] = updatedE;
        if (patch['Họ và tên']) patchNameChanged = patch['Họ và tên'];

        chSummary = keys.map(fld => {
          const f = FIELD_MAP[fld];
          if (f && f.sens) return fld.toLowerCase();
          const nv = patch[fld];
          return `${fld.toLowerCase()}: ${nv === '' || nv == null ? 'bỏ trống' : (f && f.type === 'date' ? vnDate(nv) : nv)}`;
        }).join(', ');
        L0.u.chlog.unshift({
          at: vnNow,
          t: 'NV',
          k: origKey,
          txt: `${updatedE['Họ và tên'] || origKey} (NV tự cập nhật, ${U.ten || U.ma} duyệt) – ${chSummary}`
        });
      }

      if (L0.u.chlog.length > 300) L0.u.chlog.length = 300;
      await saveUnitKv(db, L0, k, (U.ten || U.ma || 'quantri') + ' (duyệt HS)', now, helpers.gzipB64);

      const syncSt = [];
      if (loai === 'ho_so') {
        const hsRow = await db.prepare('SELECT du_lieu FROM ho_so WHERE ma = ?').bind(maUp).first();
        if (hsRow && hsRow.du_lieu) {
          try {
            const hs = JSON.parse(hsRow.du_lieu);
            if (updatedE['Họ và tên']) hs.ten = updatedE['Họ và tên'];
            hs.info = buildHoSoInfo(updatedE);
            syncSt.push(db.prepare('UPDATE ho_so SET du_lieu = ?, at = ? WHERE ma = ?').bind(JSON.stringify(hs), now, maUp));
          } catch { }
        }
        if (patchNameChanged) {
          syncSt.push(db.prepare('UPDATE nv SET ten = ? WHERE ma = ?').bind(patchNameChanged, maUp));
        }
      } else if (loai === 'giay_to') {
        const metaGt = rawChanges._meta || {};
        const loaiGt = cleanStr(metaGt.loai_gt || keys[0] || '', 120);
        const hsRow = await db.prepare('SELECT du_lieu FROM ho_so WHERE ma = ?').bind(maUp).first();
        if (hsRow && hsRow.du_lieu && loaiGt) {
          try {
            const hs = JSON.parse(hsRow.du_lieu);
            const cntRef = ((await db.prepare("SELECT COUNT(*) AS cnt FROM kho_file WHERE ma = ? AND kho = 'hoso' AND ref = ?").bind(maUp, loaiGt).first()) || {}).cnt || 0;
            const cntAll = ((await db.prepare("SELECT COUNT(*) AS cnt FROM kho_file WHERE ma = ? AND kho = 'hoso'").bind(maUp).first()) || {}).cnt || 0;
            if (!Array.isArray(hs.giay_to)) hs.giay_to = [];
            const gItem = hs.giay_to.find(g => g && g.ten === loaiGt);
            const todayVn = vnNow.slice(0, 10);
            if (gItem) {
              gItem.tt = 'Đã nộp';
              gItem.ngay = todayVn;
              gItem.n = Number(cntRef) || gItem.n || 1;
            } else {
              hs.giay_to.push({ ten: loaiGt, tt: 'Đã nộp', ngay: todayVn, n: Number(cntRef) || 1 });
            }
            if (!hs.kho || typeof hs.kho !== 'object') hs.kho = {};
            hs.kho.hoso = Number(cntAll) || 0;
            syncSt.push(db.prepare('UPDATE ho_so SET du_lieu = ?, at = ? WHERE ma = ?').bind(JSON.stringify(hs), now, maUp));
          } catch { }
        }
      }

      const masked = maskChanges(rawChanges);
      syncSt.push(
        db.prepare("UPDATE ext_hs_yc SET trang_thai = 'Đã duyệt', duyet_ma = ?, duyet_ten = ?, duyet_at = ?, cap_nhat = ? WHERE id = ? AND trang_thai = 'Chờ duyệt'")
          .bind(U.ma || 'quantri', U.ten || 'Quản trị', now, now, id),
        db.prepare('INSERT INTO ext_hs_log (yc_id, ma, ten, uid, pb, loai, hanh_dong, thay_doi, ghi_chu, nguoi_ma, nguoi_ten, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(id, maUp, updatedE['Họ và tên'] || yc.ten, yc.uid, yc.pb, loai, 'duyet', JSON.stringify(masked), yc.ghi_chu || '', U.ma || 'quantri', U.ten || 'Quản trị', now)
      );
      await db.batch(syncSt);
      await helpers.qtLog(db, U, loai === 'giay_to' ? 'duyệt nộp giấy tờ' : loai === 'hoc_van' ? 'duyệt cập nhật học vấn' : 'duyệt cập nhật hồ sơ', `${maUp} (${id})`, chSummary.slice(0, 180));

      return json({ ok: true, ver });
    }

    if (p === '/api/ext/hs-tu-choi' && req.method === 'POST') {
      if (!canApprove) return bad('Tài khoản chỉ có quyền xem, không có quyền từ chối hồ sơ.', 403);
      const body = await req.json().catch(() => ({}));
      const id = String(body.id || '').trim();
      const lyDo = cleanStr(body.ly_do || '', 300);
      if (!id) return bad('Thiếu mã yêu cầu.');

      const yc = await db.prepare('SELECT * FROM ext_hs_yc WHERE id = ?').bind(id).first();
      if (!yc) return bad('Không tìm thấy yêu cầu.', 404);
      if (!rowInScope(yc)) return bad('Tài khoản không được giao công ty hoặc phòng ban này.', 403);
      if (yc.trang_thai !== 'Chờ duyệt') return bad('Yêu cầu này đã được xử lý trước đó.', 409);

      const loai = yc.loai || 'ho_so';
      const masked = maskChanges(parseJson(yc.thay_doi, {}));
      const logNote = lyDo ? `Từ chối: ${lyDo}` : 'Từ chối yêu cầu';
      const tcRes = await db.prepare("UPDATE ext_hs_yc SET trang_thai = 'Từ chối', ly_do_tc = ?, duyet_ma = ?, duyet_ten = ?, duyet_at = ?, cap_nhat = ? WHERE id = ? AND trang_thai = 'Chờ duyệt'")
        .bind(lyDo, U.ma || 'quantri', U.ten || 'Quản trị', now, now, id).run();
      if (!tcRes.meta || tcRes.meta.changes === 0) return bad('Yêu cầu này đã được xử lý trước đó.', 409);
      await db.prepare('INSERT INTO ext_hs_log (yc_id, ma, ten, uid, pb, loai, hanh_dong, thay_doi, ghi_chu, nguoi_ma, nguoi_ten, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, yc.ma, yc.ten, yc.uid, yc.pb, loai, 'tu_choi', JSON.stringify(masked), logNote, U.ma || 'quantri', U.ten || 'Quản trị', now).run();
      if (loai === 'giay_to') await cleanupPendingDocs(db, env, id);
      await helpers.qtLog(db, U, loai === 'giay_to' ? 'từ chối nộp giấy tờ' : loai === 'hoc_van' ? 'từ chối cập nhật học vấn' : 'từ chối cập nhật hồ sơ', `${yc.ma} (${id})`, lyDo || 'không ghi lý do');
      return json({ ok: true, ver });
    }

    return bad('Không có API này.', 404);
  }

  const kpiRes = await kpiFetch(req, env, url, helpers);
  if (kpiRes) return kpiRes;

  const tramRes = await tramPinFetch(req, env, url, helpers);
  if (tramRes) return tramRes;

  return null;
}
