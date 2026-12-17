import { extAppClient } from './hs-app.js';
import { extAdminClient } from './hs-admin.js';

const EXT_APP_JS = ';(' + extAppClient.toString() + ')();';
const EXT_ADMIN_JS = ';(' + extAdminClient.toString() + ')();';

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

const FIELD_MAP = Object.fromEntries(EXT_HS_FIELDS.map(f => [f.key, f]));

const EXT_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ext_hs_yc (
    id TEXT PRIMARY KEY,
    ma TEXT NOT NULL,
    ten TEXT,
    uid TEXT NOT NULL,
    cty TEXT,
    pb TEXT,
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
    hanh_dong TEXT NOT NULL,
    thay_doi TEXT NOT NULL,
    ghi_chu TEXT,
    nguoi_ma TEXT,
    nguoi_ten TEXT,
    at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_hs_log_ma ON ext_hs_log (ma, at DESC)`,
  `CREATE INDEX IF NOT EXISTS ext_hs_log_at ON ext_hs_log (at DESC)`
];

export async function extEnsureSchema(db) {
  await db.batch(EXT_SCHEMA.map(s => db.prepare(s)));
}

export function extInjectBodyEnd(html, tag) {
  const i = html.lastIndexOf('</body>');
  return i >= 0 ? html.slice(0, i) + tag + html.slice(i) : html + tag;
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

function isValidIso(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function maskChanges(changes) {
  const out = {};
  for (const [k, c] of Object.entries(changes || {})) {
    const f = FIELD_MAP[k];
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
    if (f.sens && (raw === undefined || String(raw).trim() === '')) {
      continue; // Blank sensitive field means keep current value
    }
    let val = cleanStr(raw, f.max || 200);
    if (f.key === 'Họ và tên' || f.key === 'Người thân liên hệ') {
      val = val ? titleCase(val) : '';
    } else if (f.key === 'Số CCCD/Mã số thuế') {
      val = val.replace(/\s+/g, '');
    } else if (f.key === 'Số điện thoại' || f.key === 'SĐT người thân liên hệ' || f.key === 'Số tài khoản') {
      val = val.replace(/[\s.\-]/g, '');
    } else if (f.type === 'date') {
      val = toIsoDate(val);
    }
    nextVals[f.key] = val;
  }

  // Validations aligned with phan-mem.html saveNv
  if ('Họ và tên' in nextVals && !nextVals['Họ và tên']) {
    return { err: 'Họ và tên không được để trống.' };
  }
  if ('Giới tính' in nextVals && nextVals['Giới tính'] && !['Nam', 'Nữ'].includes(nextVals['Giới tính'])) {
    return { err: 'Giới tính chỉ nhận Nam hoặc Nữ.' };
  }
  if ('Ngày sinh' in nextVals && nextVals['Ngày sinh']) {
    if (!isValidIso(nextVals['Ngày sinh'])) return { err: 'Ngày sinh chưa đúng định dạng.' };
    const vao = toIsoDate(curRow['Ngày vào làm'] || '');
    if (isValidIso(vao)) {
      const age = (Date.parse(vao + 'T00:00:00Z') - Date.parse(nextVals['Ngày sinh'] + 'T00:00:00Z')) / (365.25 * 864e5);
      if (age < 15) return { err: 'Ngày sinh chưa đủ 15 tuổi tại ngày vào làm.' };
    }
  }
  if ('Ngày cấp CCCD' in nextVals && nextVals['Ngày cấp CCCD'] && !isValidIso(nextVals['Ngày cấp CCCD'])) {
    return { err: 'Ngày cấp CCCD chưa đúng định dạng.' };
  }
  if ('Số CCCD/Mã số thuế' in nextVals && nextVals['Số CCCD/Mã số thuế']) {
    const cccd = nextVals['Số CCCD/Mã số thuế'];
    if (!/^(\d{12}|\d{10}|\d{10}-\d{3})$/.test(cccd)) {
      return { err: 'Số CCCD cần đủ 12 chữ số (hoặc mã số thuế 10 số).' };
    }
    const dup = (unitNvList || []).some(x => String((x && x['Mã NV']) || '').toUpperCase() !== maUpper && String((x && x['Số CCCD/Mã số thuế']) || '').replace(/\s+/g, '') === cccd);
    if (dup) return { err: 'Số CCCD này trùng với một hồ sơ khác trong công ty.' };
  }
  if ('Số điện thoại' in nextVals && nextVals['Số điện thoại'] && !/^0\d{9}$/.test(nextVals['Số điện thoại'])) {
    return { err: 'Số điện thoại cần đủ 10 số và bắt đầu bằng 0.' };
  }
  if ('Email công ty' in nextVals && nextVals['Email công ty'] && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(nextVals['Email công ty'])) {
    return { err: 'Địa chỉ email chưa đúng định dạng.' };
  }
  if ('Số tài khoản' in nextVals && nextVals['Số tài khoản'] && !/^\d{6,20}$/.test(nextVals['Số tài khoản'])) {
    return { err: 'Số tài khoản ngân hàng chỉ gồm 6–20 chữ số.' };
  }
  if ('Số sổ BHXH' in nextVals && nextVals['Số sổ BHXH'] && /[\x00-\x1f<>"`\\]/.test(nextVals['Số sổ BHXH'])) {
    return { err: 'Số sổ BHXH chứa ký tự không hợp lệ.' };
  }
  for (const nk of ['Số người phụ thuộc', 'Số con từ 6 tuổi trở xuống']) {
    if (nk in nextVals && nextVals[nk] !== '') {
      if (!/^\d{1,2}$/.test(nextVals[nk]) || Number(nextVals[nk]) > 20) {
        return { err: `${nk} phải là số nguyên từ 0 đến 20.` };
      }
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

  if (!Object.keys(changes).length) {
    return { err: 'Bạn chưa thay đổi thông tin nào so với hồ sơ hiện tại.' };
  }
  return { changes };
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
  if (p === '/ext/app.js') {
    return new Response(EXT_APP_JS, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-cache' } });
  }
  if (p === '/ext/admin.js') {
    return new Response(EXT_ADMIN_JS, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-cache' } });
  }
  if (!p.startsWith('/api/ext/')) return null;

  const db = env.DB;
  await helpers.ensureSchema(db);
  const now = Date.now();
  const demo = helpers.isDemo(env, url);
  const { json, bad } = helpers;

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

    const pendingRow = await db.prepare("SELECT * FROM ext_hs_yc WHERE ma = ? AND trang_thai = 'Chờ duyệt' ORDER BY tao DESC LIMIT 1").bind(ma).first();
    const histRows = (await db.prepare('SELECT id, yc_id, hanh_dong, thay_doi, ghi_chu, nguoi_ten, at FROM ext_hs_log WHERE ma = ? ORDER BY at DESC LIMIT 40').bind(ma).all()).results;

    return json({
      ok: true,
      fields: EXT_HS_FIELDS,
      cur,
      cur_masked,
      pending: pendingRow ? {
        id: pendingRow.id,
        tao: pendingRow.tao,
        ghi_chu: pendingRow.ghi_chu || '',
        trang_thai: pendingRow.trang_thai,
        thay_doi: maskChanges(parseJson(pendingRow.thay_doi, {}))
      } : null,
      history: histRows.map(r => ({
        id: r.id,
        yc_id: r.yc_id,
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
    const existing = await db.prepare("SELECT id FROM ext_hs_yc WHERE ma = ? AND trang_thai = 'Chờ duyệt' LIMIT 1").bind(ma).first();
    if (existing) return bad('Bạn đang có một yêu cầu cập nhật hồ sơ chờ duyệt. Hãy hủy yêu cầu cũ trước khi gửi yêu cầu mới.', 409);

    const body = await req.json().catch(() => ({}));
    const HS = await helpers.hoSoOf(db, ma);
    const found = await findEmployeeUnit(db, ma, HS && HS.uid, helpers);
    if (!found) return bad('Không tìm thấy hồ sơ nhân viên trong dữ liệu công ty.', 404);

    const diff = sanitizeAndDiff(body.data, found.e, found.L0.u.data.NV, ma);
    if (diff.err) return bad(diff.err, 400);

    const ycId = 'HS-' + new Date(now + VN_MS).toISOString().slice(2, 10).replace(/-/g, '') + '-' + helpers.randHex(3).toUpperCase();
    const note = cleanStr(body.ghi_chu || '', 300);
    const ten = found.e['Họ và tên'] || s.nv.ten || ma;
    const pb = found.e['Phòng ban'] || s.nv.pb || '';
    const cty = (found.L0.u.info && found.L0.u.info.ten) || found.L0.u.name || '';
    const masked = maskChanges(diff.changes);

    await db.batch([
      db.prepare('INSERT INTO ext_hs_yc (id, ma, ten, uid, cty, pb, trang_thai, thay_doi, ghi_chu, tao, cap_nhat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(ycId, ma, ten, found.uid, cty, pb, 'Chờ duyệt', JSON.stringify(diff.changes), note, now, now),
      db.prepare('INSERT INTO ext_hs_log (yc_id, ma, ten, uid, pb, hanh_dong, thay_doi, ghi_chu, nguoi_ma, nguoi_ten, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(ycId, ma, ten, found.uid, pb, 'gui', JSON.stringify(masked), note, ma, ten, now)
    ]);

    return json({ ok: true, id: ycId });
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

    const masked = maskChanges(parseJson(yc.thay_doi, {}));
    await db.batch([
      db.prepare("UPDATE ext_hs_yc SET trang_thai = 'Đã hủy', cap_nhat = ? WHERE id = ? AND trang_thai = 'Chờ duyệt'").bind(now, id),
      db.prepare('INSERT INTO ext_hs_log (yc_id, ma, ten, uid, pb, hanh_dong, thay_doi, ghi_chu, nguoi_ma, nguoi_ten, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, yc.ma, yc.ten, yc.uid, yc.pb, 'huy', JSON.stringify(masked), 'Nhân viên tự hủy yêu cầu', s.nv.ma, yc.ten || s.nv.ten, now)
    ]);
    return json({ ok: true });
  }

  // ---------- HR / Admin approval & audit routes ----------
  if (p.startsWith('/api/ext/hs-')) {
    if (demo) return bad('Không hỗ trợ ở bản dùng thử.', 403);
    const U = await helpers.qtUser(db, req);
    if (!U) return bad('Phiên đăng nhập trang quản trị đã hết.', 401);
    const QS = await helpers.qtScope(db, U);
    if (!canViewHs(QS)) return bad('Tài khoản chưa có quyền xem/duyệt hồ sơ nhân viên.', 403);

    const canApprove = canApproveHs(QS);

    // Optional department filter cache if QS.pb is restricted
    let pbAllowMap = null;
    if (!QS.sys && QS.pb && QS.pb.length) {
      pbAllowMap = {};
      const units = (await db.prepare("SELECT k FROM qt_kv WHERE k LIKE 'unit:%'").all()).results;
      for (const r of units) {
        const uid = r.k.slice(5);
        if (!QS.unitOk(uid)) continue;
        const L0 = await helpers.xcLoad(db, r.k);
        if (!L0.loi && L0.u) {
          const okMap = helpers.xcPbSet(L0.u, QS.pb);
          const set = {};
          Object.keys(okMap).forEach(m => { set[m.toUpperCase()] = 1; });
          pbAllowMap[uid] = set;
        }
      }
    }
    const rowInScope = r => QS.unitOk(r.uid) && (!pbAllowMap || (pbAllowMap[r.uid] && pbAllowMap[r.uid][String(r.ma || '').toUpperCase()]));

    if (p === '/api/ext/hs-ds' && req.method === 'GET') {
      const summary = url.searchParams.get('summary') === '1';
      const pendingAll = (await db.prepare("SELECT * FROM ext_hs_yc WHERE trang_thai = 'Chờ duyệt' ORDER BY tao DESC LIMIT 200").all()).results.filter(rowInScope);
      if (summary) {
        return json({ ok: true, pending_count: pendingAll.length, can_duyet: canApprove });
      }

      const q = cleanStr(url.searchParams.get('q') || '', 60).toLowerCase();
      const act = cleanStr(url.searchParams.get('act') || '', 20);
      const histAll = (await db.prepare('SELECT * FROM ext_hs_log ORDER BY at DESC LIMIT 300').all()).results.filter(r => {
        if (!rowInScope(r)) return false;
        if (act && r.hanh_dong !== act) return false;
        if (q && !(String(r.ma || '').toLowerCase().includes(q) || String(r.ten || '').toLowerCase().includes(q))) return false;
        return true;
      }).slice(0, 120);

      return json({
        ok: true,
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
      if (!QS.unitOk(yc.uid)) return bad('Tài khoản không được giao công ty này.', 403);
      if (yc.trang_thai !== 'Chờ duyệt') return bad('Yêu cầu này đã được xử lý trước đó.', 409);

      const rawChanges = parseJson(yc.thay_doi, {});
      const keys = Object.keys(rawChanges);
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
      const patch = {};
      for (const fld of keys) {
        patch[fld] = rawChanges[fld].new;
      }

      // Re-check CCCD uniqueness against live unit NV list
      if (patch['Số CCCD/Mã số thuế']) {
        const cccd = String(patch['Số CCCD/Mã số thuế']).replace(/\s+/g, '');
        const dup = L0.u.data.NV.some(x => String((x && x['Mã NV']) || '').toUpperCase() !== maUp && String((x && x['Số CCCD/Mã số thuế']) || '').replace(/\s+/g, '') === cccd);
        if (dup) return bad('Số CCCD mới bị trùng với một hồ sơ khác trong công ty.', 409);
      }

      if (!L0.u.base) L0.u.base = structuredClone(L0.u.data);
      if (!L0.u.ovr || typeof L0.u.ovr !== 'object') L0.u.ovr = {};
      if (!L0.u.ovr.NV || typeof L0.u.ovr.NV !== 'object') L0.u.ovr.NV = {};
      if (!Array.isArray(L0.u.chlog)) L0.u.chlog = [];

      const vnNow = vnNowStr(now);
      const prevOvr = (L0.u.ovr.NV[origKey] && !L0.u.ovr.NV[origKey].del && L0.u.ovr.NV[origKey].row) || {};
      L0.u.ovr.NV[origKey] = { row: Object.assign({}, prevOvr, patch), at: vnNow };
      const updatedE = Object.assign({}, curE, patch);
      L0.u.data.NV[idx] = updatedE;

      const chSummary = keys.map(fld => {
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
      if (L0.u.chlog.length > 300) L0.u.chlog.length = 300;

      await saveUnitKv(db, L0, k, (U.ten || U.ma || 'quantri') + ' (duyệt HS)', now, helpers.gzipB64);

      // Keep ho_so and nv tables in sync immediately for Employee App
      const syncSt = [];
      const hsRow = await db.prepare('SELECT du_lieu FROM ho_so WHERE ma = ?').bind(maUp).first();
      if (hsRow && hsRow.du_lieu) {
        try {
          const hs = JSON.parse(hsRow.du_lieu);
          if (updatedE['Họ và tên']) hs.ten = updatedE['Họ và tên'];
          hs.info = buildHoSoInfo(updatedE);
          syncSt.push(db.prepare('UPDATE ho_so SET du_lieu = ?, at = ? WHERE ma = ?').bind(JSON.stringify(hs), now, maUp));
        } catch { }
      }
      if (patch['Họ và tên']) {
        syncSt.push(db.prepare('UPDATE nv SET ten = ? WHERE ma = ?').bind(patch['Họ và tên'], maUp));
      }

      const masked = maskChanges(rawChanges);
      syncSt.push(
        db.prepare("UPDATE ext_hs_yc SET trang_thai = 'Đã duyệt', duyet_ma = ?, duyet_ten = ?, duyet_at = ?, cap_nhat = ? WHERE id = ? AND trang_thai = 'Chờ duyệt'")
          .bind(U.ma || 'quantri', U.ten || 'Quản trị', now, now, id),
        db.prepare('INSERT INTO ext_hs_log (yc_id, ma, ten, uid, pb, hanh_dong, thay_doi, ghi_chu, nguoi_ma, nguoi_ten, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(id, maUp, updatedE['Họ và tên'] || yc.ten, yc.uid, yc.pb, 'duyet', JSON.stringify(masked), yc.ghi_chu || '', U.ma || 'quantri', U.ten || 'Quản trị', now)
      );
      await db.batch(syncSt);
      await helpers.qtLog(db, U, 'duyệt cập nhật hồ sơ', `${maUp} (${id})`, chSummary.slice(0, 180));

      return json({ ok: true });
    }

    if (p === '/api/ext/hs-tu-choi' && req.method === 'POST') {
      if (!canApprove) return bad('Tài khoản chỉ có quyền xem, không có quyền từ chối hồ sơ.', 403);
      const body = await req.json().catch(() => ({}));
      const id = String(body.id || '').trim();
      const lyDo = cleanStr(body.ly_do || '', 300);
      if (!id) return bad('Thiếu mã yêu cầu.');

      const yc = await db.prepare('SELECT * FROM ext_hs_yc WHERE id = ?').bind(id).first();
      if (!yc) return bad('Không tìm thấy yêu cầu.', 404);
      if (!QS.unitOk(yc.uid)) return bad('Tài khoản không được giao công ty này.', 403);
      if (yc.trang_thai !== 'Chờ duyệt') return bad('Yêu cầu này đã được xử lý trước đó.', 409);

      const masked = maskChanges(parseJson(yc.thay_doi, {}));
      const logNote = lyDo ? `Từ chối: ${lyDo}` : 'Từ chối yêu cầu';
      await db.batch([
        db.prepare("UPDATE ext_hs_yc SET trang_thai = 'Từ chối', ly_do_tc = ?, duyet_ma = ?, duyet_ten = ?, duyet_at = ?, cap_nhat = ? WHERE id = ? AND trang_thai = 'Chờ duyệt'")
          .bind(lyDo, U.ma || 'quantri', U.ten || 'Quản trị', now, now, id),
        db.prepare('INSERT INTO ext_hs_log (yc_id, ma, ten, uid, pb, hanh_dong, thay_doi, ghi_chu, nguoi_ma, nguoi_ten, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(id, yc.ma, yc.ten, yc.uid, yc.pb, 'tu_choi', JSON.stringify(masked), logNote, U.ma || 'quantri', U.ten || 'Quản trị', now)
      ]);
      await helpers.qtLog(db, U, 'từ chối cập nhật hồ sơ', `${yc.ma} (${id})`, lyDo || 'không ghi lý do');
      return json({ ok: true });
    }

    return bad('Không có API này.', 404);
  }

  return null;
}
