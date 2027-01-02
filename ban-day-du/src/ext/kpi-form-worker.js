// KPI Dynamic Report Forms, Public QR/Tickets, QA/Manager +/- Adjustments & Auto-Scoring Engine
import { hasR2 } from './r2-storage.js';

export const KPI_FORM_FILE_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ext_kpi_form_file (
    r2_key TEXT PRIMARY KEY,
    uid TEXT DEFAULT '',
    ma_nv TEXT DEFAULT '',
    form_id TEXT DEFAULT '',
    field_key TEXT DEFAULT '',
    owner TEXT DEFAULT '',
    size INTEGER DEFAULT 0,
    tao INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_ffile_ma ON ext_kpi_form_file (ma_nv, tao DESC)`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_ffile_owner ON ext_kpi_form_file (owner, tao DESC)`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_ffile_uid ON ext_kpi_form_file (uid, form_id)`
];

export const KPI_FORM_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ext_kpi_form (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    ma TEXT NOT NULL,
    ten TEXT NOT NULL,
    mo_ta TEXT DEFAULT '',
    loai_form TEXT NOT NULL,
    public_mode TEXT DEFAULT 'open',
    kho_id TEXT DEFAULT '',
    che_do_tinh TEXT DEFAULT 'avg',
    fields_json TEXT NOT NULL,
    score_cfg_json TEXT NOT NULL,
    public_token TEXT DEFAULT '',
    active INTEGER DEFAULT 1,
    tao INTEGER NOT NULL,
    cap_nhat INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ext_kpi_form_uid_ma ON ext_kpi_form (uid, ma)`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_form_pub ON ext_kpi_form (public_token)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_form_ticket (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    form_id TEXT NOT NULL,
    token TEXT NOT NULL,
    ma_nv TEXT NOT NULL,
    ref_code TEXT DEFAULT '',
    max_uses INTEGER DEFAULT 1,
    used_count INTEGER DEFAULT 0,
    expires_at INTEGER,
    nguoi_tao TEXT DEFAULT '',
    tao INTEGER NOT NULL,
    used_at INTEGER
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ext_kpi_ftk_tok ON ext_kpi_form_ticket (token)`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_ftk_uid ON ext_kpi_form_ticket (uid, form_id, tao DESC)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_form_sub (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    form_id TEXT NOT NULL,
    ticket_id TEXT DEFAULT '',
    thang TEXT NOT NULL,
    tuan TEXT NOT NULL,
    ma_nv TEXT NOT NULL,
    kho_id TEXT DEFAULT '',
    data_json TEXT NOT NULL,
    files_json TEXT DEFAULT '[]',
    diem_goc REAL DEFAULT 0,
    diem_dieu_chinh REAL DEFAULT 0,
    diem_cuoi REAL DEFAULT 0,
    nguoi_nop TEXT DEFAULT '',
    ip_ua TEXT DEFAULT '',
    canh_bao TEXT DEFAULT '',
    trang_thai TEXT DEFAULT 'hop_le',
    khoa_at INTEGER,
    nguoi_khoa TEXT DEFAULT '',
    tao INTEGER NOT NULL,
    cap_nhat INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_fsub_lookup ON ext_kpi_form_sub (uid, thang, ma_nv, form_id)`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_fsub_uid_thang ON ext_kpi_form_sub (uid, thang, tao DESC)`,

  `CREATE TABLE IF NOT EXISTS ext_kpi_form_adj (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    thang TEXT NOT NULL,
    ma_nv TEXT NOT NULL,
    kho_id TEXT DEFAULT '',
    sub_id TEXT DEFAULT '',
    review_form_id TEXT DEFAULT '',
    vai_tro TEXT NOT NULL,
    nguoi_tao TEXT NOT NULL,
    diem_delta REAL NOT NULL,
    ly_do TEXT DEFAULT '',
    files_json TEXT DEFAULT '[]',
    tao INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_fadj_lookup ON ext_kpi_form_adj (uid, thang, ma_nv, kho_id)`,
  `CREATE INDEX IF NOT EXISTS ext_kpi_fadj_sub ON ext_kpi_form_adj (sub_id)`,

  ...KPI_FORM_FILE_SCHEMA
];

export const KPI_FORM_MIGRATE_V13 = [
  'ALTER TABLE ext_kpi_form_sub ADD COLUMN khoa_at INTEGER',
  "ALTER TABLE ext_kpi_form_sub ADD COLUMN nguoi_khoa TEXT DEFAULT ''"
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

function kpiExtractFileKeys(input) {
  const arr = Array.isArray(input) ? input : parseJsonSafe(input, []);
  const out = [];
  if (!Array.isArray(arr)) return out;
  for (const x of arr) {
    let k = '';
    if (typeof x === 'string') k = x;
    else if (x && typeof x === 'object') k = x.key || x.r2_key || '';
    k = cleanStr(k, 240);
    if (k.startsWith('kpi-form/') && !k.startsWith('kpi-form/guides/') && out.indexOf(k) < 0) out.push(k);
  }
  return out;
}

async function kpiLinkFormFiles(db, files, meta) {
  const keys = kpiExtractFileKeys(files);
  if (!keys.length) return 0;
  const uid = cleanStr(meta && meta.uid || '', 80);
  const formId = cleanStr(meta && meta.form_id || '', 60);
  const maNv = cleanStr(meta && meta.ma_nv || '', 40).toUpperCase();
  const allowClaim = !!(meta && meta.allowClaim);
  const stmts = [];
  for (const key of keys) {
    const row = await db.prepare('SELECT r2_key, uid, ma_nv FROM ext_kpi_form_file WHERE r2_key = ?').bind(key).first();
    if (!row) continue;
    const curMa = cleanStr(row.ma_nv || '', 40).toUpperCase();
    if (curMa && curMa !== maNv) continue;
    if (!allowClaim && curMa !== maNv) continue;
    stmts.push(db.prepare('UPDATE ext_kpi_form_file SET uid = ?, ma_nv = ?, form_id = ? WHERE r2_key = ?')
      .bind(uid || cleanStr(row.uid || '', 80), maNv, formId, key));
  }
  if (stmts.length) await db.batch(stmts);
  return stmts.length;
}

export async function kpiBackfillFormFiles(db) {
  await db.batch(KPI_FORM_FILE_SCHEMA.map(s => db.prepare(s)));
  const now = Date.now();
  const stmts = [];
  const pushRow = (key, uid, maNv, formId, owner, tao) => {
    stmts.push(db.prepare(
      `INSERT OR IGNORE INTO ext_kpi_form_file (r2_key, uid, ma_nv, form_id, field_key, owner, size, tao)
       VALUES (?, ?, ?, ?, '', ?, 0, ?)`
    ).bind(key, uid, maNv, formId, owner, tao || now));
  };
  const subs = (await db.prepare("SELECT uid, form_id, ma_nv, files_json, tao FROM ext_kpi_form_sub WHERE files_json LIKE '%kpi-form/%'").all()).results || [];
  for (const s of subs) {
    const uid = cleanStr(s.uid || '', 80);
    const maNv = cleanStr(s.ma_nv || '', 40).toUpperCase();
    const formId = cleanStr(s.form_id || '', 60);
    for (const key of kpiExtractFileKeys(s.files_json)) pushRow(key, uid, maNv, formId, maNv, s.tao);
  }
  const adjs = (await db.prepare("SELECT uid, ma_nv, files_json, tao FROM ext_kpi_form_adj WHERE files_json LIKE '%kpi-form/%'").all()).results || [];
  for (const a of adjs) {
    const uid = cleanStr(a.uid || '', 80);
    const maNv = cleanStr(a.ma_nv || '', 40).toUpperCase();
    for (const key of kpiExtractFileKeys(a.files_json)) pushRow(key, uid, maNv, '', 'backfill', a.tao);
  }
  for (let i = 0; i < stmts.length; i += 100) {
    await db.batch(stmts.slice(i, i + 100));
  }
  return stmts.length;
}

export function kpiSanitizeRichHtml(raw) {
  const s = String(raw || '').trim().slice(0, 8000);
  if (!s) return '';
  let out = s
    .replace(/<(script|style|iframe|object|embed|svg|math)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|svg|math)[^>]*\/?>/gi, '');
  const allowed = ['p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'ul', 'ol', 'li', 'h3', 'h4', 'blockquote', 'span', 'div', 'font', 'a', 'img'];
  out = out.replace(/<(\/?)([a-zA-Z0-9]+)([^>]*)>/g, (full, slash, tagRaw, attrsRaw) => {
    const tag = tagRaw.toLowerCase();
    if (!allowed.includes(tag)) return '';
    if (slash) return `</${tag}>`;
    if (tag === 'br') return '<br>';
    if (tag === 'img') {
      const srcM = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrsRaw);
      const src = srcM ? (srcM[1] || srcM[2] || srcM[3] || '').trim() : '';
      if (!/^(\/api\/ext\/kpi\/form\/file\?key=|https?:\/\/)/i.test(src)) return '';
      const altM = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrsRaw);
      const alt = altM ? String(altM[1] || altM[2] || '').replace(/"/g, '&quot;') : '';
      return `<img src="${src.replace(/"/g, '&quot;')}"${alt ? ` alt="${alt}"` : ''} style="max-width:100%;border-radius:8px;margin:6px 0;display:block">`;
    }
    if (tag === 'a') {
      const hrefM = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrsRaw);
      const href = hrefM ? (hrefM[1] || hrefM[2] || hrefM[3] || '').trim() : '';
      if (!/^(\/|https?:\/\/)/i.test(href)) return '<a>';
      return `<a href="${href.replace(/"/g, '&quot;')}" target="_blank" rel="noopener">`;
    }
    const styleM = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrsRaw);
    const colorM = tag === 'font' ? /\bcolor\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrsRaw) : null;
    const safeStyles = [];
    if (styleM) {
      const st = styleM[1] || styleM[2] || '';
      const c = /(?:^|;)\s*color\s*:\s*([#a-zA-Z0-9(),.\s%-]+)/i.exec(st);
      if (c) safeStyles.push('color:' + c[1].trim());
      const bg = /(?:^|;)\s*background-color\s*:\s*([#a-zA-Z0-9(),.\s%-]+)/i.exec(st);
      if (bg) safeStyles.push('background-color:' + bg[1].trim());
      const ta = /(?:^|;)\s*text-align\s*:\s*(left|center|right)/i.exec(st);
      if (ta) safeStyles.push('text-align:' + ta[1].toLowerCase());
    }
    if (colorM && (colorM[1] || colorM[2])) {
      safeStyles.push('color:' + (colorM[1] || colorM[2]).replace(/[^#a-zA-Z0-9(),.\s%-]/g, ''));
    }
    return safeStyles.length ? `<${tag} style="${safeStyles.join(';')}">` : `<${tag}>`;
  });
  return out;
}

function makeId(prefix) {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rnd}`;
}

function makeToken() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

function isoWeekFromYmd(ymd) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '').trim());
  if (!m) return '';
  const utc = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function isoWeekNow(ts) {
  const d = new Date((Number(ts) || Date.now()) + 7 * 3600000);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function monthNowVn(ts) {
  const d = new Date((Number(ts) || Date.now()) + 7 * 3600000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Safe recursive-descent arithmetic & aggregation formula evaluator (no eval/Function).
 * Supports +, -, *, /, ( ), numbers, variable identifiers, avg(), sum(), min(), max(), round().
 */
export function kpiEvalFormula(formula, vars) {
  const src = String(formula || '').trim();
  if (!src || src.length > 500) return 0;
  const vMap = vars && typeof vars === 'object' ? vars : {};

  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if ('+-*/(),'.includes(ch)) {
      tokens.push({ t: ch, v: ch });
      i++;
      continue;
    }
    if ('><=!'.includes(ch)) {
      const two = src.slice(i, i + 2);
      if (two === '>=' || two === '<=' || two === '==' || two === '!=') {
        tokens.push({ t: 'cmp', v: two });
        i += 2;
        continue;
      }
      if (ch === '>' || ch === '<') {
        tokens.push({ t: 'cmp', v: ch });
        i++;
        continue;
      }
      return 0;
    }
    if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < src.length && src[i + 1] >= '0' && src[i + 1] <= '9')) {
      let j = i;
      let dot = false;
      while (j < src.length && ((src[j] >= '0' && src[j] <= '9') || (src[j] === '.' && !dot))) {
        if (src[j] === '.') dot = true;
        j++;
      }
      tokens.push({ t: 'num', v: Number(src.slice(i, j)) || 0 });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < src.length && /[a-zA-Z0-9_]/.test(src[j])) j++;
      tokens.push({ t: 'id', v: src.slice(i, j) });
      i = j;
      continue;
    }
    return 0;
  }

  let pos = 0;
  const peek = () => tokens[pos] || null;
  const take = () => tokens[pos++] || null;

  function parseExpr(depth) {
    if (depth > 20) return 0;
    return parseCmp(depth + 1);
  }

  function parseCmp(depth) {
    if (depth > 20) return 0;
    const lhs = parseAdd(depth + 1);
    if (peek() && peek().t === 'cmp') {
      const op = take().v;
      const rhs = parseAdd(depth + 1);
      if (op === '>=') return lhs >= rhs ? 1 : 0;
      if (op === '<=') return lhs <= rhs ? 1 : 0;
      if (op === '>') return lhs > rhs ? 1 : 0;
      if (op === '<') return lhs < rhs ? 1 : 0;
      if (op === '==') return lhs === rhs ? 1 : 0;
      if (op === '!=') return lhs !== rhs ? 1 : 0;
    }
    return lhs;
  }

  function parseAdd(depth) {
    if (depth > 20) return 0;
    let val = parseTerm(depth + 1);
    while (peek() && (peek().t === '+' || peek().t === '-')) {
      const op = take().t;
      const rhs = parseTerm(depth + 1);
      val = op === '+' ? (val + rhs) : (val - rhs);
    }
    return val;
  }

  function parseTerm(depth) {
    if (depth > 20) return 0;
    let val = parseUnary(depth + 1);
    while (peek() && (peek().t === '*' || peek().t === '/')) {
      const op = take().t;
      const rhs = parseUnary(depth + 1);
      val = op === '*' ? (val * rhs) : (rhs === 0 ? 0 : (val / rhs));
    }
    return val;
  }

  function parseUnary(depth) {
    if (depth > 20) return 0;
    if (peek() && (peek().t === '+' || peek().t === '-')) {
      const op = take().t;
      const v = parseUnary(depth + 1);
      return op === '-' ? -v : v;
    }
    return parsePrimary(depth + 1);
  }

  function parsePrimary(depth) {
    if (depth > 20) return 0;
    const tk = peek();
    if (!tk) return 0;
    if (tk.t === 'num') { take(); return tk.v; }
    if (tk.t === '(') {
      take();
      const v = parseExpr(depth + 1);
      if (peek() && peek().t === ')') take();
      return v;
    }
    if (tk.t === 'id') {
      take();
      const name = tk.v;
      if (peek() && peek().t === '(') {
        take();
        const args = [];
        if (peek() && peek().t !== ')') {
          args.push(parseExpr(depth + 1));
          while (peek() && peek().t === ',') {
            take();
            args.push(parseExpr(depth + 1));
          }
        }
        if (peek() && peek().t === ')') take();
        const fn = name.toLowerCase();
        if (!args.length) return 0;
        if (fn === 'if') return args[0] ? (args[1] != null ? args[1] : 0) : (args[2] != null ? args[2] : 0);
        if (fn === 'sum') return args.reduce((a, b) => a + b, 0);
        if (fn === 'avg') return args.reduce((a, b) => a + b, 0) / args.length;
        if (fn === 'min') return Math.min(...args);
        if (fn === 'max') return Math.max(...args);
        if (fn === 'round') {
          const dec = args[1] != null ? Math.max(0, Math.min(4, Math.round(args[1]))) : 2;
          const f = Math.pow(10, dec);
          return Math.round(args[0] * f) / f;
        }
        return 0;
      }
      const lowName = name.toLowerCase();
      if (lowName === 'true') return 1;
      if (lowName === 'false') return 0;
      const rawV = vMap[name];
      const n = Number(rawV);
      return Number.isFinite(n) ? n : 0;
    }
    return 0;
  }

  const out = parseExpr(0);
  return Number.isFinite(out) ? round2(out) : 0;
}

function kpiComputeFormVars(form, dataObj, filesArr) {
  const fields = Array.isArray(form.fields) ? form.fields : parseJsonSafe(form.fields_json, []);
  const data = dataObj && typeof dataObj === 'object' ? dataObj : {};

  const vars = {};
  const totalFiles = Array.isArray(filesArr) ? filesArr.length : 0;
  vars.so_file = totalFiles;
  vars.files_count = totalFiles;
  let checklistChecked = 0;
  let checklistTotal = 0;

  for (const f of fields) {
    const val = data[f.key];
    if (f.type === 'number' || f.type === 'rating_5') {
      vars[f.key] = Number.isFinite(Number(val)) ? Number(val) : 0;
    } else if (f.type === 'photo') {
      vars[f.key] = val ? 1 : 0;
    } else if (f.type === 'files') {
      const fArr = Array.isArray(val) ? val : (val ? [val] : []);
      vars[f.key] = fArr.length;
    } else if (f.type === 'checkbox') {
      vars[f.key] = val ? 1 : 0;
      checklistTotal += 1;
      if (val) checklistChecked += 1;
    } else if (f.type === 'checkbox_group') {
      const opts = Array.isArray(f.options) ? f.options : [];
      const arr = Array.isArray(val) ? val : [];
      const cnt = arr.length;
      const tot = opts.length || cnt || 0;
      vars[f.key] = cnt;
      vars[f.key + '_pct'] = tot > 0 ? round2((cnt / tot) * 100) : 0;
      checklistTotal += tot;
      checklistChecked += cnt;
    } else if (f.type === 'radio' || f.type === 'select') {
      const opts = Array.isArray(f.options) ? f.options : [];
      const matched = opts.find(o => String(o.value ?? o.label) === String(val ?? ''));
      if (matched && matched.score != null && matched.score !== '') {
        vars[f.key] = Number(matched.score) || 0;
      } else {
        vars[f.key] = Number.isFinite(Number(val)) ? Number(val) : 0;
      }
    }
  }
  return { fields, vars, checklistChecked, checklistTotal };
}

export function kpiEvaluateFormAlert(form, dataObj, filesArr) {
  const cfg = form.score_cfg && typeof form.score_cfg === 'object' ? form.score_cfg : parseJsonSafe(form.score_cfg_json, {});
  const al = cfg && cfg.alert_cfg && typeof cfg.alert_cfg === 'object' ? cfg.alert_cfg : null;
  if (!al || !cleanStr(al.formula, 500)) return { matched: false, result: false, message: '' };
  const { vars } = kpiComputeFormVars(form, dataObj, filesArr);
  const val = kpiEvalFormula(al.formula, vars);
  const isTrue = !!val;
  const msg = cleanStr(isTrue ? al.msg_true : al.msg_false, 300);
  return { matched: !!msg, result: isTrue, message: msg };
}

export function kpiComputeFormRecordScore(form, dataObj, filesArr) {
  const cfg = form.score_cfg && typeof form.score_cfg === 'object' ? form.score_cfg : parseJsonSafe(form.score_cfg_json, { mode: 'direct' });
  const { fields, vars, checklistChecked, checklistTotal } = kpiComputeFormVars(form, dataObj, filesArr);

  const mode = cfg.mode || 'direct';
  if (mode === 'checklist') {
    if (cfg.field_key && vars[cfg.field_key + '_pct'] != null) {
      return round2(vars[cfg.field_key + '_pct']);
    }
    return checklistTotal > 0 ? round2((checklistChecked / checklistTotal) * 100) : 0;
  }
  if (mode === 'formula') {
    return kpiEvalFormula(cfg.formula || '', vars);
  }
  // direct
  if (cfg.field_key) {
    return round2(vars[cfg.field_key] || 0);
  }
  for (const f of fields) {
    if (f.type === 'number' || f.type === 'rating_5' || f.type === 'radio' || f.type === 'select') {
      return round2(vars[f.key] || 0);
    }
  }
  return 0;
}

/**
 * Aggregate form submissions + adjustments for a given (uid, thang, maNv, formId/khoId).
 */
export async function kpiAggregateFormMetric(db, uid, thang, maNv, khoId, formId, cheDoTinh) {
  const maUp = cleanStr(maNv, 40).toUpperCase();
  const subs = (await db.prepare(
    `SELECT id, diem_goc, diem_dieu_chinh, diem_cuoi
     FROM ext_kpi_form_sub
     WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ? AND form_id = ? AND trang_thai = 'hop_le'`
  ).bind(uid, thang, maUp, formId).all()).results;

  const totalAdjRow = await db.prepare(
    `SELECT COALESCE(SUM(diem_delta), 0) AS s
     FROM ext_kpi_form_adj
     WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ? AND (kho_id = ? OR ? = '') AND (sub_id IS NULL OR sub_id = '')`
  ).bind(uid, thang, maUp, khoId || '', khoId || '').first();
  const totalAdj = totalAdjRow ? Number(totalAdjRow.s) || 0 : 0;

  if (!subs.length) {
    return { count: 0, raw: totalAdj !== 0 ? round2(totalAdj) : null };
  }

  const vals = subs.map(s => Number(s.diem_cuoi) || 0);
  const mode = cheDoTinh || 'avg';
  let base = 0;
  if (mode === 'sum' || mode === 'pct_target') {
    base = vals.reduce((a, b) => a + b, 0);
  } else if (mode === 'max') {
    base = Math.max(...vals);
  } else if (mode === 'min') {
    base = Math.min(...vals);
  } else if (mode === 'count') {
    base = subs.length;
  } else {
    base = vals.reduce((a, b) => a + b, 0) / vals.length;
  }

  return {
    count: subs.length,
    raw: round2(base + totalAdj)
  };
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function publicFormHtml(form, ticket, emps) {
  const fields = parseJsonSafe(form.fields_json, []);
  const needEmpPick = !ticket || !ticket.ma_nv;
  const formJson = JSON.stringify({
    ten: form.ten,
    mo_ta: kpiSanitizeRichHtml(form.mo_ta || ''),
    public_mode: form.public_mode || 'open',
    token: ticket ? ticket.token : form.public_token,
    ma_nv: ticket ? ticket.ma_nv : '',
    ref_code: ticket ? ticket.ref_code : '',
    need_emp_pick: needEmpPick,
    fields,
    emps: (emps || []).map(e => ({ ma: e.ma, ten: e.ten, pb: e.pb || '' }))
  });

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(form.ten)}</title>
<style>
  :root{--pri:#2F7D4F;--bg:#f4f6f4;--card:#fff;--line:#dce3dd;--tx:#1b241d;--mut:#5f6b61}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.45 system-ui,-apple-system,sans-serif;padding:16px}
  .wrap{max-width:560px;margin:0 auto;background:var(--card);border-radius:18px;padding:20px;box-shadow:0 8px 28px rgba(0,0,0,.07)}
  h1{margin:0 0 6px;font-size:20px}
  .mut{color:var(--mut);font-size:13.5px;margin:0 0 14px}
  .fld{margin-bottom:14px}
  .lbl{display:block;font-weight:600;font-size:13.5px;margin-bottom:6px}
  input[type=text],input[type=number],input[type=date],select,textarea{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;background:#fff}
  .stars{display:flex;gap:8px;flex-wrap:wrap}
  .star-btn{padding:8px 14px;border:1px solid var(--line);border-radius:10px;background:#fff;cursor:pointer;font:inherit;font-weight:600}
  .star-btn.on{background:#FEF3C7;border-color:#D97706;color:#92400E}
  .opt-list{display:flex;flex-direction:column;gap:6px}
  .opt-item{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;cursor:pointer}
  .btn{width:100%;padding:12px;border:0;border-radius:12px;background:var(--pri);color:#fff;font:600 15px inherit;cursor:pointer}
  .btn:disabled{opacity:.6;cursor:not-allowed}
  .msg{padding:12px;border-radius:12px;margin-top:12px;font-size:14px}
  .msg.ok{background:#DCFCE7;color:#166534}
  .msg.err{background:#FEE2E2;color:#991B1B}
</style>
</head>
<body>
<div class="wrap" id="app"></div>
<script>
(function(){
  var CFG = ${formJson.replace(/</g, '\\u003c')};
  var qs = new URLSearchParams(location.search);
  var urlNv = (qs.get('nv') || '').trim().toUpperCase();
  var preNv = CFG.ma_nv || urlNv;
  var app = document.getElementById('app');

  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

  var h = '<h1>'+esc(CFG.ten)+'</h1>' + (CFG.mo_ta ? '<div class="mut" style="line-height:1.5">'+CFG.mo_ta+'</div>' : '');
  if (CFG.ref_code) h += '<p class="mut">Mã phiên: <b>'+esc(CFG.ref_code)+'</b></p>';
  if (preNv) {
    var emp = CFG.emps.filter(function(x){return x.ma===preNv;})[0];
    h += '<div class="fld"><label class="lbl">Nhân viên được đánh giá</label><div><b>'+esc(emp ? (emp.ten + ' (' + emp.ma + ')') : preNv)+'</b></div></div>';
  } else {
    h += '<div class="fld"><label class="lbl">Chọn nhân viên *</label><select id="f-nv"><option value="">-- Chọn nhân viên --</option>' +
      CFG.emps.map(function(e){return '<option value="'+esc(e.ma)+'">'+esc(e.ten+' ('+e.ma+')'+(e.pb?' - '+e.pb:''))+'</option>';}).join('') +
      '</select></div>';
  }

  CFG.fields.forEach(function(f){
    var req = f.required ? ' *' : '';
    var ph = f.placeholder ? (' placeholder="'+esc(f.placeholder)+'"') : '';
    var dv = f.default_value != null ? String(f.default_value) : '';
    if (f.type === 'date' && dv.toLowerCase() === 'today') {
      dv = new Date(Date.now() + 7*3600000).toISOString().slice(0,10);
    }
    h += '<div class="fld" data-fkey="'+esc(f.key)+'" data-ftype="'+esc(f.type)+'">';
    h += '<label class="lbl">'+esc(f.label)+req+'</label>';
    if (f.type === 'text') {
      h += '<input type="text" class="f-in" id="fi-'+esc(f.key)+'" value="'+esc(dv)+'"'+ph+'>';
    } else if (f.type === 'textarea') {
      h += '<textarea rows="3" class="f-in" id="fi-'+esc(f.key)+'"'+ph+'>'+esc(dv)+'</textarea>';
    } else if (f.type === 'number') {
      h += '<input type="number" step="0.01" class="f-in" id="fi-'+esc(f.key)+'" value="'+esc(dv)+'"'+ph+'>';
    } else if (f.type === 'date') {
      h += '<input type="date" class="f-in" id="fi-'+esc(f.key)+'" value="'+esc(dv)+'">';
    } else if (f.type === 'rating_5') {
      h += '<div class="stars" data-star="'+esc(f.key)+'">' +
        [1,2,3,4,5].map(function(n){return '<button type="button" class="star-btn'+(String(n)===dv?' on':'')+'" data-val="'+n+'">'+n+' ★</button>';}).join('') +
        '</div><input type="hidden" class="f-in" id="fi-'+esc(f.key)+'" value="'+esc(dv)+'">';
    } else if (f.type === 'select') {
      h += '<select class="f-in" id="fi-'+esc(f.key)+'"><option value="">-- Chọn --</option>' +
        (f.options||[]).map(function(o){var v=o.value!=null?o.value:o.label;return '<option value="'+esc(v)+'"'+(String(v)===dv?' selected':'')+'>'+esc(o.label)+'</option>';}).join('') +
        '</select>';
    } else if (f.type === 'radio') {
      h += '<div class="opt-list">' + (f.options||[]).map(function(o){
        var v = o.value!=null?o.value:o.label;
        return '<label class="opt-item"><input type="radio" name="fr-'+esc(f.key)+'" value="'+esc(v)+'"'+(String(v)===dv?' checked':'')+'> '+esc(o.label)+'</label>';
      }).join('') + '</div>';
    } else if (f.type === 'checkbox') {
      var chk = (dv === '1' || dv.toLowerCase() === 'true');
      h += '<label class="opt-item"><input type="checkbox" id="fi-'+esc(f.key)+'"'+(chk?' checked':'')+'> Có / Đạt</label>';
    } else if (f.type === 'checkbox_group') {
      h += '<div class="opt-list">' + (f.options||[]).map(function(o){
        var v = o.value!=null?o.value:o.label;
        return '<label class="opt-item"><input type="checkbox" class="fcg-'+esc(f.key)+'" value="'+esc(v)+'"> '+esc(o.label)+'</label>';
      }).join('') + '</div>';
    }
    h += '</div>';
  });

  h += '<button type="button" class="btn" id="f-sub">Gửi đánh giá</button><div id="f-msg"></div>';
  app.innerHTML = h;

  app.querySelectorAll('.stars').forEach(function(box){
    var k = box.getAttribute('data-star');
    box.querySelectorAll('.star-btn').forEach(function(b){
      b.onclick = function(){
        box.querySelectorAll('.star-btn').forEach(function(x){x.classList.remove('on');});
        b.classList.add('on');
        document.getElementById('fi-'+k).value = b.getAttribute('data-val');
      };
    });
  });

  document.getElementById('f-sub').onclick = function(){
    var btn = this;
    var msg = document.getElementById('f-msg');
    var nv = preNv || (document.getElementById('f-nv') ? document.getElementById('f-nv').value : '');
    if (!nv) { msg.innerHTML = '<div class="msg err">Vui lòng chọn nhân viên.</div>'; return; }
    var data = {};
    for (var i=0; i<CFG.fields.length; i++) {
      var f = CFG.fields[i];
      var v = null;
      if (f.type === 'radio') {
        var r = app.querySelector('input[name="fr-'+f.key+'"]:checked');
        v = r ? r.value : '';
      } else if (f.type === 'checkbox') {
        var cb = document.getElementById('fi-'+f.key);
        v = cb ? !!cb.checked : false;
      } else if (f.type === 'checkbox_group') {
        v = [];
        app.querySelectorAll('.fcg-'+f.key+':checked').forEach(function(c){v.push(c.value);});
      } else {
        var el = document.getElementById('fi-'+f.key);
        v = el ? el.value : '';
      }
      if (f.required && (v === '' || v === null || (Array.isArray(v) && !v.length))) {
        msg.innerHTML = '<div class="msg err">Vui lòng điền mục: ' + esc(f.label) + '</div>';
        return;
      }
      data[f.key] = v;
    }
    btn.disabled = true;
    msg.innerHTML = '';
    fetch('/api/ext/kpi/public-form/' + encodeURIComponent(CFG.token), {
      method: 'POST',
      headers: {'content-type':'application/json'},
      body: JSON.stringify({ ma_nv: nv, data: data })
    }).then(function(r){ return r.json(); }).then(function(res){
      if (!res || !res.ok) {
        btn.disabled = false;
        msg.innerHTML = '<div class="msg err">' + esc((res && res.error) || 'Gửi thất bại.') + '</div>';
        return;
      }
      app.innerHTML = '<h1>Cảm ơn bạn đã đánh giá!</h1><div class="msg ok">Phản hồi của bạn đã được ghi nhận.</div>';
    }).catch(function(){
      btn.disabled = false;
      msg.innerHTML = '<div class="msg err">Lỗi kết nối máy chủ.</div>';
    });
  };
})();
</script>
</body>
</html>`;
}

/**
 * Public routes: GET /f/<token> and POST /api/ext/kpi/public-form/<token>
 */
export async function kpiPublicPageFetch(req, env, url, helpers) {
  const p = url.pathname;
  const db = env.DB;
  const { json, bad } = helpers;

  if (p.startsWith('/f/') && req.method === 'GET') {
    const token = cleanStr(p.slice(3).replace(/\/+$/, ''), 64);
    if (!token) return new Response('Link không hợp lệ.', { status: 404 });

    let ticket = await db.prepare('SELECT * FROM ext_kpi_form_ticket WHERE token = ?').bind(token).first();
    let form = null;
    if (ticket) {
      if (ticket.expires_at && Date.now() > Number(ticket.expires_at)) {
        return new Response('<html><body style="font-family:sans-serif;padding:24px"><h3>Liên kết đánh giá đã hết hạn.</h3></body></html>', { status: 410, headers: { 'content-type': 'text/html; charset=utf-8' } });
      }
      if (Number(ticket.used_count) >= Number(ticket.max_uses)) {
        return new Response('<html><body style="font-family:sans-serif;padding:24px"><h3>Liên kết đánh giá này đã được sử dụng.</h3></body></html>', { status: 410, headers: { 'content-type': 'text/html; charset=utf-8' } });
      }
      form = await db.prepare('SELECT * FROM ext_kpi_form WHERE id = ? AND active = 1').bind(ticket.form_id).first();
    } else {
      form = await db.prepare("SELECT * FROM ext_kpi_form WHERE public_token = ? AND loai_form = 'public_rate' AND public_mode = 'open' AND active = 1").bind(token).first();
    }

    if (!form) {
      return new Response('<html><body style="font-family:sans-serif;padding:24px"><h3>Biểu mẫu không tồn tại hoặc đã tạm đóng.</h3></body></html>', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
    }

    let emps = [];
    if (!ticket || !ticket.ma_nv) {
      const L = await helpers.xcLoad(db, 'unit:' + form.uid);
      if (!L.loi && L.u && L.u.data && Array.isArray(L.u.data.NV)) {
        emps = L.u.data.NV.map(r => ({
          ma: cleanStr(r['Mã NV'] || r.ma, 40).toUpperCase(),
          ten: cleanStr(r['Họ và tên'] || r.ten, 120),
          pb: cleanStr(r['Phòng ban'] || '', 80)
        })).filter(x => x.ma);
      }
    }

    return new Response(publicFormHtml(form, ticket, emps), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }
    });
  }

  if (p.startsWith('/api/ext/kpi/public-form/') && req.method === 'POST') {
    const token = cleanStr(p.slice('/api/ext/kpi/public-form/'.length).replace(/\/+$/, ''), 64);
    if (!token) return bad('Token không hợp lệ.', 400);
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');

    const now = Date.now();
    let ticket = await db.prepare('SELECT * FROM ext_kpi_form_ticket WHERE token = ?').bind(token).first();
    let form = null;
    if (ticket) {
      if (ticket.expires_at && now > Number(ticket.expires_at)) return bad('Liên kết đã hết hạn.', 410);
      if (Number(ticket.used_count) >= Number(ticket.max_uses)) return bad('Liên kết này đã được sử dụng.', 410);
      form = await db.prepare('SELECT * FROM ext_kpi_form WHERE id = ? AND active = 1').bind(ticket.form_id).first();
    } else {
      form = await db.prepare("SELECT * FROM ext_kpi_form WHERE public_token = ? AND loai_form = 'public_rate' AND public_mode = 'open' AND active = 1").bind(token).first();
    }
    if (!form) return bad('Biểu mẫu không tồn tại hoặc đã đóng.', 404);

    const maNv = cleanStr((ticket && ticket.ma_nv) || body.ma_nv, 40).toUpperCase();
    if (!maNv) return bad('Thiếu mã nhân viên được đánh giá.');

    // Anti-self-rating: block if logged-in employee session matches maNv
    const nvSess = await helpers.session(db, req, 'nv').catch(() => null);
    if (nvSess && nvSess.nv && cleanStr(nvSess.nv.ma, 40).toUpperCase() === maNv) {
      return bad('Không thể tự gửi đánh giá công khai cho chính mình.', 403);
    }

    const ip = cleanStr(req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || '', 60);
    const ua = cleanStr(req.headers.get('user-agent') || '', 120);
    const ipUa = `${ip}|${ua}`;

    // Basic anti-spam for open public links: max 3 submissions from same IP to same form+emp in 1 hour
    let warn = '';
    if (!ticket && ip) {
      const recent = await db.prepare(
        "SELECT COUNT(*) AS cnt FROM ext_kpi_form_sub WHERE form_id = ? AND UPPER(ma_nv) = ? AND ip_ua LIKE ? AND tao > ?"
      ).bind(form.id, maNv, ip + '|%', now - 3600000).first();
      if (recent && Number(recent.cnt) >= 3) {
        return bad('Bạn đã gửi đánh giá gần đây. Vui lòng thử lại sau.', 429);
      }
    }

    if (ticket) {
      const upd = await db.prepare(
        'UPDATE ext_kpi_form_ticket SET used_count = used_count + 1, used_at = ? WHERE id = ? AND used_count < max_uses'
      ).bind(now, ticket.id).run();
      if (!upd.meta || upd.meta.changes === 0) {
        return bad('Liên kết này đã được sử dụng.', 410);
      }
    }

    const dataObj = body.data && typeof body.data === 'object' ? body.data : {};
    const filesArr = [];
    const diemGoc = kpiComputeFormRecordScore(form, dataObj, filesArr);
    const thang = monthNowVn(now);
    const tuan = isoWeekNow(now);
    const subId = makeId('kfsub');

    await db.prepare(
      `INSERT INTO ext_kpi_form_sub
       (id, uid, form_id, ticket_id, thang, tuan, ma_nv, kho_id, data_json, files_json, diem_goc, diem_dieu_chinh, diem_cuoi, nguoi_nop, ip_ua, canh_bao, trang_thai, tao, cap_nhat)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, 0, ?, ?, ?, ?, 'hop_le', ?, ?)`
    ).bind(
      subId, form.uid, form.id, ticket ? ticket.id : '', thang, tuan, maNv, form.kho_id || '',
      JSON.stringify(dataObj), diemGoc, diemGoc,
      ticket && ticket.ref_code ? `public:${ticket.ref_code}` : 'public',
      ipUa, warn, now, now
    ).run();

    return json({ ok: true, id: subId, diem_goc: diemGoc });
  }

  return null;
}

/**
 * Authenticated Form APIs (Admin Form Builder, Tickets, NV Submit, R2 Upload, QA/QL +/- Adjustments)
 */
export async function kpiFormFetch(req, env, url, helpers, ctxHelpers) {
  const p = url.pathname;
  const db = env.DB;
  const { json, bad } = helpers;
  const { requireScopePerm, kpiFindEmployeeUnit, kpiLoadAllowedPb, kpiWriteLog, syncTicketAutoByKho } = ctxHelpers;

  // R2 Photo download for form submissions & QA evidence
  if (p === '/api/ext/kpi/form/file' && req.method === 'GET') {
    if (!hasR2(env)) return bad('Chưa cấu hình R2.', 503);
    const key = cleanStr(url.searchParams.get('key') || '', 240);
    if (!key.startsWith('kpi-form/')) return bad('Key không hợp lệ.', 400);
    if (!key.startsWith('kpi-form/guides/')) {
      const nvS = await helpers.session(db, req, 'nv').catch(() => null);
      const qtU = await helpers.qtUser(db, req).catch(() => null);
      if (!nvS && !qtU) return bad('Cần đăng nhập để xem tệp.', 401);
      const fRow = await db.prepare('SELECT r2_key, uid, ma_nv, owner FROM ext_kpi_form_file WHERE r2_key = ?').bind(key).first();
      if (!fRow) return bad('Không có quyền xem tệp này.', 403);
      const fMa = cleanStr(fRow.ma_nv || '', 40).toUpperCase();
      let allowed = false;
      if (nvS) {
        const maNv = cleanStr(nvS.nv.ma, 40).toUpperCase();
        if (fMa && fMa === maNv) allowed = true;
      }
      if (!allowed && qtU) {
        const QS = await helpers.qtScope(db, qtU);
        if (QS.sys) {
          allowed = true;
        } else if (fMa) {
          const found = kpiFindEmployeeUnit ? await kpiFindEmployeeUnit(db, fMa, fRow.uid || '', helpers) : null;
          if (found && QS.unitOk(found.uid)) {
            const allowPb = kpiLoadAllowedPb ? await kpiLoadAllowedPb(db, found.uid, QS, helpers) : null;
            if (!allowPb) {
              allowed = true;
            } else {
              const pb = cleanStr(found.emp && found.emp['Phòng ban'] || '', 100).toLowerCase();
              allowed = !!(pb && allowPb.has(pb));
            }
          }
        } else if (fRow.owner && cleanStr(fRow.owner, 80).toUpperCase() === 'QT:' + cleanStr(qtU.ma || 'sys', 40).toUpperCase()) {
          allowed = true;
        }
      }
      if (!allowed) return bad('Không có quyền xem tệp này.', 403);
    }
    const obj = await env.R2.get(key);
    if (!obj) return bad('Không tìm thấy tệp.', 404);
    const ct = (obj.httpMetadata && obj.httpMetadata.contentType) || 'application/octet-stream';
    return new Response(obj.body, { headers: { 'content-type': ct, 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=3600' } });
  }

  // R2 Photo & Document upload (NV or Admin/QA)
  if (p === '/api/ext/kpi/form/upload' && req.method === 'POST') {
    if (!hasR2(env)) return bad('Chưa cấu hình R2 lưu trữ tệp.', 503);
    const nvS = await helpers.session(db, req, 'nv').catch(() => null);
    const qtU = await helpers.qtUser(db, req).catch(() => null);
    if (!nvS && !qtU) return bad('Phiên đăng nhập đã hết.', 401);

    const fd = await req.formData().catch(() => null);
    if (!fd) return bad('Dữ liệu form không hợp lệ.');
    const file = fd.get('file');
    if (!file || typeof file === 'string') return bad('Thiếu tệp tải lên.');
    if (file.size > 10 * 1024 * 1024) return bad('Tệp tối đa 10MB.');

    const ctRaw = String(file.type || '').toLowerCase();
    const nameRaw = String(file.name || '');
    const extMatch = /\.([a-z0-9]{2,5})$/i.exec(nameRaw);
    const nameExt = extMatch ? extMatch[1].toLowerCase() : '';
    const mimeToExt = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'application/pdf': 'pdf',
      'application/msword': 'doc',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
      'application/vnd.ms-excel': 'xls',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx'
    };
    const extToMime = {
      jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
      pdf: 'application/pdf', doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    };
    let ext = mimeToExt[ctRaw] || '';
    let ct = ctRaw;
    if (!ext && extToMime[nameExt]) {
      ext = nameExt === 'jpeg' ? 'jpg' : nameExt;
      ct = extToMime[nameExt];
    }
    if (!ext) return bad('Chỉ hỗ trợ ảnh (JPG, PNG, WEBP, GIF) và tài liệu (PDF, DOC, DOCX, XLS, XLSX).');

    let formCode = String(fd.get('form_code') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
    if (!qtU && formCode.toLowerCase() === 'guides') formCode = 'general';
    const fieldKey = cleanStr(fd.get('field_key') || '', 60).replace(/[^a-zA-Z0-9_-]/g, '');
    const maNv = nvS ? cleanStr(nvS.nv.ma, 40).toUpperCase() : '';
    const owner = maNv ? maNv : ('qt:' + cleanStr((qtU && (qtU.ma || qtU.user)) || 'sys', 40).toUpperCase());
    const now = Date.now();
    const qRow = await db.prepare(
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(size), 0) AS sz FROM ext_kpi_form_file WHERE owner = ? AND tao > ?'
    ).bind(owner, now - 86400000).first();
    if (qRow && (Number(qRow.cnt) >= 100 || Number(qRow.sz) >= 200 * 1024 * 1024)) {
      return bad('Bạn đã tải lên quá nhiều tệp trong 24 giờ. Vui lòng thử lại sau.', 429);
    }
    let uploaderUid = '';
    if (maNv) {
      const HS = await helpers.hoSoOf(db, maNv).catch(() => null);
      uploaderUid = HS && HS.uid ? String(HS.uid) : '';
    }
    const prefix = ct.startsWith('image/') ? 'img' : 'file';
    const ownerSeg = maNv || 'qt';
    const key = fieldKey
      ? `kpi-form/${formCode}/${monthNowVn(now)}/${ownerSeg}/${fieldKey}/${makeId(prefix)}.${ext}`
      : `kpi-form/${formCode}/${monthNowVn(now)}/${ownerSeg}/${makeId(prefix)}.${ext}`;
    await env.R2.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: ct } });
    await db.prepare(
      `INSERT OR REPLACE INTO ext_kpi_form_file (r2_key, uid, ma_nv, form_id, field_key, owner, size, tao)
       VALUES (?, ?, ?, '', ?, ?, ?, ?)`
    ).bind(key, uploaderUid, maNv, fieldKey, owner, Number(file.size) || 0, now).run();
    return json({ ok: true, key, ten: cleanStr(file.name || ('tep.' + ext), 100), mime: ct, size: file.size, field_key: fieldKey });
  }

  // Employee: list available nv_report forms + my submissions
  if (p === '/api/ext/kpi/form/my-forms' && req.method === 'GET') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const ma = cleanStr(s.nv.ma, 40).toUpperCase();
    const HS = await helpers.hoSoOf(db, ma);
    const found = await kpiFindEmployeeUnit(db, ma, HS && HS.uid, helpers);
    if (!found) return bad('Không tìm thấy đơn vị.', 404);
    const uid = found.uid;
    const thang = cleanStr(url.searchParams.get('thang') || '', 7) || monthNowVn(Date.now());

    const phieu = await db.prepare(
      'SELECT chi_tiet_json FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ?'
    ).bind(uid, thang, ma).first();

    let forms = [];
    if (phieu) {
      const chiTiet = parseJsonSafe(phieu.chi_tiet_json, []);
      const assignedKhoIds = new Set(chiTiet.map(it => it && it.kho_id).filter(Boolean));
      if (assignedKhoIds.size > 0) {
        const khoRows = (await db.prepare(
          "SELECT id, cong_thuc_json FROM ext_kpi_kho WHERE uid = ? AND nguon = 'form'"
        ).bind(uid).all()).results;
        const assignedFormIds = new Set();
        for (const k of khoRows) {
          if (!assignedKhoIds.has(k.id)) continue;
          const cf = parseJsonSafe(k.cong_thuc_json, {});
          if (cf && cf.form_id) assignedFormIds.add(String(cf.form_id));
        }
        const allForms = (await db.prepare(
          "SELECT id, ma, ten, mo_ta, loai_form, kho_id, che_do_tinh, fields_json, score_cfg_json FROM ext_kpi_form WHERE uid = ? AND loai_form = 'nv_report' AND active = 1 ORDER BY ten"
        ).bind(uid).all()).results;
        forms = allForms.filter(f => assignedFormIds.has(f.id) || (f.kho_id && assignedKhoIds.has(f.kho_id)));
      }
    }

    const subs = (await db.prepare(
      "SELECT id, form_id, thang, tuan, kho_id, data_json, files_json, diem_goc, diem_dieu_chinh, diem_cuoi, canh_bao, trang_thai, khoa_at, nguoi_khoa, tao FROM ext_kpi_form_sub WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ? AND trang_thai = 'hop_le' ORDER BY tao DESC LIMIT 100"
    ).bind(uid, thang, ma).all()).results;

    const adjs = (await db.prepare(
      'SELECT id, kho_id, sub_id, vai_tro, nguoi_tao, diem_delta, ly_do, files_json, tao FROM ext_kpi_form_adj WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ? ORDER BY tao DESC LIMIT 100'
    ).bind(uid, thang, ma).all()).results;

    return json({
      ok: true,
      thang,
      current_tuan: isoWeekNow(Date.now()),
      forms: forms.map(f => ({
        id: f.id, ma: f.ma, ten: f.ten, mo_ta: f.mo_ta || '', kho_id: f.kho_id || '', che_do_tinh: f.che_do_tinh,
        fields: parseJsonSafe(f.fields_json, []),
        score_cfg: parseJsonSafe(f.score_cfg_json, {})
      })),
      submissions: subs.map(x => ({
        id: x.id, form_id: x.form_id, thang: x.thang, tuan: x.tuan, kho_id: x.kho_id,
        data: parseJsonSafe(x.data_json, {}), files: parseJsonSafe(x.files_json, []),
        diem_goc: x.diem_goc, diem_dieu_chinh: x.diem_dieu_chinh, diem_cuoi: x.diem_cuoi,
        canh_bao: x.canh_bao || '',
        khoa_at: x.khoa_at || null, nguoi_khoa: x.nguoi_khoa || '', locked: !!x.khoa_at, tao: x.tao
      })),
      adjustments: adjs.map(a => ({
        id: a.id, kho_id: a.kho_id, sub_id: a.sub_id || '', vai_tro: a.vai_tro, nguoi_tao: a.nguoi_tao,
        diem_delta: a.diem_delta, ly_do: a.ly_do || '', files: parseJsonSafe(a.files_json, []), tao: a.tao
      }))
    });
  }

  // Employee: submit a work report form
  if (p === '/api/ext/kpi/form/submit' && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');

    const ma = cleanStr(s.nv.ma, 40).toUpperCase();
    const HS = await helpers.hoSoOf(db, ma);
    const found = await kpiFindEmployeeUnit(db, ma, HS && HS.uid, helpers);
    if (!found) return bad('Không tìm thấy đơn vị.', 404);
    const uid = found.uid;

    const formId = cleanStr(body.form_id, 60);
    const form = await db.prepare("SELECT * FROM ext_kpi_form WHERE id = ? AND uid = ? AND loai_form = 'nv_report' AND active = 1").bind(formId, uid).first();
    if (!form) return bad('Form báo cáo không tồn tại hoặc đã tắt.', 404);

    const now = Date.now();
    const thang = /^\d{4}-\d{2}$/.test(cleanStr(body.thang, 7)) ? cleanStr(body.thang, 7) : monthNowVn(now);
    const kyRow = await db.prepare('SELECT trang_thai FROM ext_kpi_ky WHERE uid = ? AND thang = ?').bind(uid, thang).first();
    if (kyRow && kyRow.trang_thai === 'khoa') return bad(`Kỳ KPI ${thang} đã khóa, không thể nộp báo cáo.`, 403);
    const phieuRow = await db.prepare('SELECT trang_thai FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ?').bind(uid, thang, ma).first();
    if (phieuRow && phieuRow.trang_thai === 'da_chot') return bad(`Phiếu KPI ${thang} đã chốt, không thể nộp báo cáo.`, 403);
    const dataObj = body.data && typeof body.data === 'object' ? body.data : {};
    const formSc = parseJsonSafe(form.score_cfg_json, {});
    const wkFromDate = formSc.week_date_field ? isoWeekFromYmd(dataObj[formSc.week_date_field]) : '';
    const tuan = wkFromDate || (/^\d{4}-W\d{2}$/.test(cleanStr(body.tuan, 10)) ? cleanStr(body.tuan, 10) : isoWeekNow(now));
    const filesArr = Array.isArray(body.files) ? body.files.slice(0, 20) : [];
    await kpiLinkFormFiles(db, filesArr, { uid, form_id: form.id, ma_nv: ma, allowClaim: false });

    // Duplicate guard for teaching session reports (same ngay_day + ten_lop in same month)
    const ngayDay = cleanStr(dataObj.ngay_day || '', 30);
    const tenLop = cleanStr(dataObj.ten_lop || '', 120).toLowerCase();
    if (!body.force_dup && ngayDay && tenLop) {
      const existingSubs = (await db.prepare(
        "SELECT id, data_json FROM ext_kpi_form_sub WHERE uid = ? AND form_id = ? AND thang = ? AND UPPER(ma_nv) = ? AND trang_thai = 'hop_le'"
      ).bind(uid, form.id, thang, ma).all()).results;
      const hasDup = existingSubs.some(ex => {
        const d = parseJsonSafe(ex.data_json, {});
        return cleanStr(d.ngay_day || '', 30) === ngayDay && cleanStr(d.ten_lop || '', 120).toLowerCase() === tenLop;
      });
      if (hasDup) {
        return json({
          ok: false,
          duplicate: true,
          error: `Đã có báo cáo cho lớp "${dataObj.ten_lop}" ngày ${ngayDay} trong tháng ${thang}.`
        }, 409);
      }
    }

    const diemGoc = kpiComputeFormRecordScore(form, dataObj, filesArr);
    const alertRes = kpiEvaluateFormAlert(form, dataObj, filesArr);
    const subId = makeId('kfsub');

    await db.prepare(
      `INSERT INTO ext_kpi_form_sub
       (id, uid, form_id, ticket_id, thang, tuan, ma_nv, kho_id, data_json, files_json, diem_goc, diem_dieu_chinh, diem_cuoi, nguoi_nop, ip_ua, canh_bao, trang_thai, tao, cap_nhat)
       VALUES (?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, '', ?, 'hop_le', ?, ?)`
    ).bind(
      subId, uid, form.id, thang, tuan, ma, form.kho_id || '',
      JSON.stringify(dataObj), JSON.stringify(filesArr), diemGoc, diemGoc, ma, alertRes.message || '', now, now
    ).run();

    if (form.kho_id && syncTicketAutoByKho) {
      await syncTicketAutoByKho(db, uid, thang, ma, form.kho_id);
    }

    return json({ ok: true, id: subId, diem_goc: diemGoc, tuan, canh_bao: alertRes.message || '' });
  }

  // Employee: update own unlocked submission
  if (p === '/api/ext/kpi/form/update' && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');

    const ma = cleanStr(s.nv.ma, 40).toUpperCase();
    const HS = await helpers.hoSoOf(db, ma);
    const found = await kpiFindEmployeeUnit(db, ma, HS && HS.uid, helpers);
    if (!found) return bad('Không tìm thấy đơn vị.', 404);
    const uid = found.uid;

    const subId = cleanStr(body.id, 60);
    const sub = await db.prepare(
      "SELECT * FROM ext_kpi_form_sub WHERE id = ? AND uid = ? AND UPPER(ma_nv) = ? AND trang_thai = 'hop_le'"
    ).bind(subId, uid, ma).first();
    if (!sub) return bad('Không tìm thấy bản ghi báo cáo.', 404);
    if (sub.khoa_at) return bad('Bản ghi đã được quản lý khóa, không thể chỉnh sửa.', 403);
    const kyRow = await db.prepare('SELECT trang_thai FROM ext_kpi_ky WHERE uid = ? AND thang = ?').bind(uid, sub.thang).first();
    if (kyRow && kyRow.trang_thai === 'khoa') return bad(`Kỳ KPI ${sub.thang} đã khóa, không thể chỉnh sửa.`, 403);
    const phieuRow = await db.prepare('SELECT trang_thai FROM ext_kpi_phieu WHERE uid = ? AND thang = ? AND UPPER(ma_nv) = ?').bind(uid, sub.thang, ma).first();
    if (phieuRow && phieuRow.trang_thai === 'da_chot') return bad(`Phiếu KPI ${sub.thang} đã chốt, không thể chỉnh sửa.`, 403);

    const form = await db.prepare('SELECT * FROM ext_kpi_form WHERE id = ? AND uid = ?').bind(sub.form_id, uid).first();
    if (!form) return bad('Không tìm thấy cấu hình form.', 404);

    const now = Date.now();
    const dataObj = body.data && typeof body.data === 'object' ? body.data : {};
    const formSc = parseJsonSafe(form.score_cfg_json, {});
    const wkFromDate = formSc.week_date_field ? isoWeekFromYmd(dataObj[formSc.week_date_field]) : '';
    const nextTuan = wkFromDate || (/^\d{4}-W\d{2}$/.test(cleanStr(body.tuan, 10)) ? cleanStr(body.tuan, 10) : sub.tuan);
    const filesArr = Array.isArray(body.files) ? body.files.slice(0, 20) : parseJsonSafe(sub.files_json, []);
    await kpiLinkFormFiles(db, filesArr, { uid, form_id: sub.form_id, ma_nv: ma, allowClaim: false });
    const diemGoc = kpiComputeFormRecordScore(form, dataObj, filesArr);
    const alertRes = kpiEvaluateFormAlert(form, dataObj, filesArr);
    const diemCuoi = round2(diemGoc + (Number(sub.diem_dieu_chinh) || 0));

    await db.prepare(
      `UPDATE ext_kpi_form_sub
       SET tuan = ?, data_json = ?, files_json = ?, diem_goc = ?, diem_cuoi = ?, canh_bao = ?, cap_nhat = ?
       WHERE id = ?`
    ).bind(nextTuan, JSON.stringify(dataObj), JSON.stringify(filesArr), diemGoc, diemCuoi, alertRes.message || '', now, sub.id).run();

    if (sub.kho_id && syncTicketAutoByKho) {
      await syncTicketAutoByKho(db, uid, sub.thang, ma, sub.kho_id);
    }
    return json({ ok: true, id: sub.id, diem_goc: diemGoc, diem_cuoi: diemCuoi, canh_bao: alertRes.message || '' });
  }

  // ---------- Admin / QA / Manager Routes ----------
  const U = await helpers.qtUser(db, req);
  if (!U) return bad('Phiên đăng nhập trang quản trị đã hết.', 401);
  const actor = U.user || U.nv || 'admin';

  if (p === '/api/ext/kpi/forms' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_form && !chk.perms.kpi_template && !chk.perms.kpi_cham && !chk.perms.kpi_qa) {
      return bad('Không có quyền xem Form KPI.', 403);
    }
    const rows = (await db.prepare('SELECT * FROM ext_kpi_form WHERE uid = ? ORDER BY active DESC, ten').bind(uid).all()).results;
    return json({
      ok: true,
      items: rows.map(r => ({
        id: r.id, uid: r.uid, ma: r.ma, ten: r.ten, mo_ta: r.mo_ta || '',
        loai_form: r.loai_form, public_mode: r.public_mode || 'open',
        kho_id: r.kho_id || '', che_do_tinh: r.che_do_tinh || 'avg',
        fields: parseJsonSafe(r.fields_json, []),
        score_cfg: parseJsonSafe(r.score_cfg_json, {}),
        public_token: r.public_token || '',
        active: !!r.active, cap_nhat: r.cap_nhat
      }))
    });
  }

  if (p === '/api/ext/kpi/forms/save' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_form && !chk.perms.kpi_template) {
      return bad('Không có quyền quản lý Form KPI.', 403);
    }

    const ma = cleanStr(body.ma, 40).toUpperCase().replace(/\s+/g, '_');
    const ten = cleanStr(body.ten, 150);
    const moTa = kpiSanitizeRichHtml(body.mo_ta);
    const loaiForm = ['public_rate', 'nv_report', 'qa_review'].includes(body.loai_form) ? body.loai_form : 'nv_report';
    const publicMode = body.public_mode === 'ticket' ? 'ticket' : 'open';
    const khoId = cleanStr(body.kho_id, 60);
    const cheDoTinh = ['avg', 'sum', 'max', 'min', 'count', 'pct_target'].includes(body.che_do_tinh) ? body.che_do_tinh : 'avg';
    const fields = Array.isArray(body.fields) ? body.fields : [];
    const scoreCfg = body.score_cfg && typeof body.score_cfg === 'object' ? body.score_cfg : { mode: 'direct' };

    if (!ma || !ten) return bad('Mã form và Tên form không được để trống.');
    if (!fields.length) return bad('Form phải có ít nhất 1 trường dữ liệu.');

    const cleanFields = fields.map((f, idx) => ({
      key: cleanStr(f.key || `f_${idx + 1}`, 40).replace(/[^a-zA-Z0-9_]/g, '_') || `f_${idx + 1}`,
      label: cleanStr(f.label || `Trường ${idx + 1}`, 120),
      type: ['text', 'textarea', 'number', 'date', 'checkbox', 'checkbox_group', 'radio', 'select', 'rating_5', 'photo', 'files'].includes(f.type) ? f.type : 'text',
      required: !!f.required,
      placeholder: cleanStr(f.placeholder || '', 160),
      default_value: f.default_value != null ? cleanStr(String(f.default_value), 160) : '',
      options: Array.isArray(f.options) ? f.options.map(o => ({
        label: cleanStr(o.label, 120),
        value: cleanStr(o.value != null ? o.value : o.label, 80),
        score: o.score === '' || o.score == null ? null : Number(o.score)
      })) : []
    }));

    const now = Date.now();
    const id = cleanStr(body.id, 60);
    if (id) {
      const ex = await db.prepare('SELECT public_token FROM ext_kpi_form WHERE id = ? AND uid = ?').bind(id, uid).first();
      if (!ex) return bad('Không tìm thấy biểu mẫu KPI.', 404);
      const pubTok = ex.public_token || makeToken();
      try {
        await db.prepare(
          `UPDATE ext_kpi_form
           SET ma = ?, ten = ?, mo_ta = ?, loai_form = ?, public_mode = ?, kho_id = ?, che_do_tinh = ?, fields_json = ?, score_cfg_json = ?, public_token = ?, cap_nhat = ?
           WHERE id = ? AND uid = ?`
        ).bind(ma, ten, moTa, loaiForm, publicMode, khoId, cheDoTinh, JSON.stringify(cleanFields), JSON.stringify(scoreCfg), pubTok, now, id, uid).run();
      } catch (e) {
        if (/unique/i.test(String(e && e.message))) return bad(`Mã form "${ma}" đã tồn tại.`);
        throw e;
      }
      await kpiWriteLog(db, uid, 'sửa form KPI', `${ma} - ${ten}`, actor);
      return json({ ok: true, id, public_token: pubTok });
    }

    const newId = makeId('kfrm');
    const pubTok = makeToken();
    try {
      await db.prepare(
        `INSERT INTO ext_kpi_form (id, uid, ma, ten, mo_ta, loai_form, public_mode, kho_id, che_do_tinh, fields_json, score_cfg_json, public_token, active, tao, cap_nhat)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      ).bind(newId, uid, ma, ten, moTa, loaiForm, publicMode, khoId, cheDoTinh, JSON.stringify(cleanFields), JSON.stringify(scoreCfg), pubTok, now, now).run();
    } catch (e) {
      if (/unique/i.test(String(e && e.message))) return bad(`Mã form "${ma}" đã tồn tại.`);
      throw e;
    }
    await kpiWriteLog(db, uid, 'tạo form KPI', `${ma} - ${ten}`, actor);
    return json({ ok: true, id: newId, public_token: pubTok });
  }

  if (p === '/api/ext/kpi/forms/toggle' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_form && !chk.perms.kpi_template) return bad('Không có quyền.', 403);
    const id = cleanStr(body.id, 60);
    await db.prepare('UPDATE ext_kpi_form SET active = ?, cap_nhat = ? WHERE id = ? AND uid = ?').bind(body.active ? 1 : 0, Date.now(), id, uid).run();
    return json({ ok: true });
  }

  // Issue one-time QR/Link ticket for public form
  if (p === '/api/ext/kpi/forms/issue-ticket' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_form && !chk.perms.kpi_template && !chk.perms.kpi_cham) return bad('Không có quyền.', 403);

    const formId = cleanStr(body.form_id, 60);
    const maNv = cleanStr(body.ma_nv, 40).toUpperCase();
    const refCode = cleanStr(body.ref_code, 100);
    const hours = Math.max(1, Math.min(720, Number(body.ttl_hours) || 72));
    if (!formId || !maNv) return bad('Thiếu form_id hoặc ma_nv.');

    const now = Date.now();
    const id = makeId('kftk');
    const token = makeToken();
    const expiresAt = now + hours * 3600000;

    await db.prepare(
      `INSERT INTO ext_kpi_form_ticket (id, uid, form_id, token, ma_nv, ref_code, max_uses, used_count, expires_at, nguoi_tao, tao)
       VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?)`
    ).bind(id, uid, formId, token, maNv, refCode, expiresAt, actor, now).run();

    return json({ ok: true, id, token, path: `/f/${token}`, expires_at: expiresAt });
  }

  if (p === '/api/ext/kpi/forms/tickets' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const formId = cleanStr(url.searchParams.get('form_id') || '', 60);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_form && !chk.perms.kpi_template && !chk.perms.kpi_cham) {
      return bad('Không có quyền xem vé QR / Link công khai.', 403);
    }
    const rows = (await db.prepare(
      'SELECT * FROM ext_kpi_form_ticket WHERE uid = ? AND (? = "" OR form_id = ?) ORDER BY tao DESC LIMIT 50'
    ).bind(uid, formId, formId).all()).results;
    return json({ ok: true, items: rows });
  }

  // Admin/QA/Manager: export submissions CSV
  if (p === '/api/ext/kpi/form/submissions/export' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const thang = cleanStr(url.searchParams.get('thang') || '', 7) || monthNowVn(Date.now());
    const formId = cleanStr(url.searchParams.get('form_id') || '', 60);
    const maNv = cleanStr(url.searchParams.get('ma_nv') || '', 40).toUpperCase();
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_form && !chk.perms.kpi_cham && !chk.perms.kpi_qa && !chk.perms.kpi_baocao) {
      return bad('Không có quyền xuất dữ liệu form.', 403);
    }
    const allowPb = kpiLoadAllowedPb ? await kpiLoadAllowedPb(db, uid, chk.QS, helpers) : null;

    const formsAll = (await db.prepare('SELECT id, ten, fields_json FROM ext_kpi_form WHERE uid = ?').bind(uid).all()).results;
    const formById = Object.fromEntries(formsAll.map(f => [f.id, f]));
    const subsRaw = (await db.prepare(
      `SELECT * FROM ext_kpi_form_sub
       WHERE uid = ? AND thang = ? AND (? = '' OR form_id = ?) AND (? = '' OR UPPER(ma_nv) = ?)
       ORDER BY tao DESC LIMIT 1000`
    ).bind(uid, thang, formId, formId, maNv, maNv).all()).results;
    const subs = allowPb ? subsRaw.filter(x => allowPb[String(x.ma_nv || '').toUpperCase()]) : subsRaw;

    const dataKeys = [];
    const keySet = new Set();
    for (const x of subs) {
      const d = parseJsonSafe(x.data_json, {});
      for (const k of Object.keys(d)) {
        if (!keySet.has(k)) { keySet.add(k); dataKeys.push(k); }
      }
    }
    const csvEsc = v => {
      const s = String(v == null ? '' : v);
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const header = ['Tháng', 'Tuần', 'Mã NV', 'Form', 'Trạng thái', 'Điểm gốc', 'Điều chỉnh', 'Điểm cuối', 'Số file']
      .concat(dataKeys)
      .concat(['Thời gian nộp']);
    const lines = [header.map(csvEsc).join(',')];
    for (const x of subs) {
      const d = parseJsonSafe(x.data_json, {});
      const files = parseJsonSafe(x.files_json, []);
      const fObj = formById[x.form_id];
      const tsStr = x.tao ? new Date(Number(x.tao) + 7 * 3600000).toISOString().slice(0, 16).replace('T', ' ') : '';
      const row = [
        x.thang, x.tuan, x.ma_nv, fObj ? fObj.ten : x.form_id,
        x.khoa_at ? 'Đã khóa' : 'Chưa khóa',
        x.diem_goc, x.diem_dieu_chinh, x.diem_cuoi, files.length
      ].concat(dataKeys.map(k => {
        const val = d[k];
        return Array.isArray(val) ? val.join('; ') : (val == null ? '' : val);
      })).concat([tsStr]);
      lines.push(row.map(csvEsc).join(','));
    }
    return new Response('\uFEFF' + lines.join('\r\n'), {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="KPI_Form_${thang}_${uid}.csv"`,
        'cache-control': 'no-store'
      }
    });
  }

  // Admin/QA/Manager: view submissions + adjustments
  if (p === '/api/ext/kpi/form/submissions' && req.method === 'GET') {
    const uid = cleanStr(url.searchParams.get('uid') || '', 80);
    const thang = cleanStr(url.searchParams.get('thang') || '', 7) || monthNowVn(Date.now());
    const formId = cleanStr(url.searchParams.get('form_id') || '', 60);
    const maNv = cleanStr(url.searchParams.get('ma_nv') || '', 40).toUpperCase();
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_form && !chk.perms.kpi_cham && !chk.perms.kpi_qa && !chk.perms.kpi_baocao) {
      return bad('Không có quyền xem dữ liệu form.', 403);
    }
    const allowPb = kpiLoadAllowedPb ? await kpiLoadAllowedPb(db, uid, chk.QS, helpers) : null;

    const subsRaw = (await db.prepare(
      `SELECT * FROM ext_kpi_form_sub
       WHERE uid = ? AND thang = ? AND (? = '' OR form_id = ?) AND (? = '' OR UPPER(ma_nv) = ?)
       ORDER BY tao DESC LIMIT 200`
    ).bind(uid, thang, formId, formId, maNv, maNv).all()).results;
    const subs = allowPb ? subsRaw.filter(x => allowPb[String(x.ma_nv || '').toUpperCase()]) : subsRaw;

    const adjsRaw = (await db.prepare(
      `SELECT * FROM ext_kpi_form_adj
       WHERE uid = ? AND thang = ? AND (? = '' OR UPPER(ma_nv) = ?)
       ORDER BY tao DESC LIMIT 200`
    ).bind(uid, thang, maNv, maNv).all()).results;
    const adjs = allowPb ? adjsRaw.filter(a => allowPb[String(a.ma_nv || '').toUpperCase()]) : adjsRaw;

    return json({
      ok: true,
      thang,
      submissions: subs.map(x => ({
        id: x.id, form_id: x.form_id, ticket_id: x.ticket_id, thang: x.thang, tuan: x.tuan,
        ma_nv: x.ma_nv, kho_id: x.kho_id, data: parseJsonSafe(x.data_json, {}), files: parseJsonSafe(x.files_json, []),
        diem_goc: x.diem_goc, diem_dieu_chinh: x.diem_dieu_chinh, diem_cuoi: x.diem_cuoi,
        nguoi_nop: x.nguoi_nop, canh_bao: x.canh_bao || '', trang_thai: x.trang_thai,
        khoa_at: x.khoa_at || null, nguoi_khoa: x.nguoi_khoa || '', locked: !!x.khoa_at, tao: x.tao
      })),
      adjustments: adjs.map(a => ({
        id: a.id, kho_id: a.kho_id, sub_id: a.sub_id || '', ma_nv: a.ma_nv, vai_tro: a.vai_tro,
        nguoi_tao: a.nguoi_tao, diem_delta: a.diem_delta, ly_do: a.ly_do || '',
        files: parseJsonSafe(a.files_json, []), tao: a.tao
      }))
    });
  }

  // QA / HCNS / Manager +/- adjustment on a submission OR on total metric
  if (p === '/api/ext/kpi/form/adj' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;

    const canCham = !!chk.perms.kpi_cham;
    const canQa = !!chk.perms.kpi_qa;
    if (!canCham && !canQa) return bad('Không có quyền cộng/trừ điểm.', 403);

    const delta = Number(body.diem_delta);
    if (!Number.isFinite(delta) || delta === 0) return bad('Số điểm cộng/trừ phải khác 0.');
    if (!canCham && canQa && delta > 0) {
      return bad('Quyền QA/HCNS chỉ được phép trừ điểm chất lượng.', 403);
    }

    const subId = cleanStr(body.sub_id, 60);
    let thang = cleanStr(body.thang, 7);
    let maNv = cleanStr(body.ma_nv, 40).toUpperCase();
    let khoId = cleanStr(body.kho_id, 60);

    if (subId) {
      const sub = await db.prepare('SELECT * FROM ext_kpi_form_sub WHERE id = ? AND uid = ?').bind(subId, uid).first();
      if (!sub) return bad('Không tìm thấy bản ghi báo cáo.', 404);
      thang = sub.thang;
      maNv = cleanStr(sub.ma_nv, 40).toUpperCase();
      khoId = sub.kho_id || khoId;
    }
    if (!/^\d{4}-\d{2}$/.test(thang) || !maNv) return bad('Thiếu tháng hoặc mã nhân viên.');
    const allowPb = kpiLoadAllowedPb ? await kpiLoadAllowedPb(db, uid, chk.QS, helpers) : null;
    if (allowPb && !allowPb[maNv]) return bad('Nhân viên không thuộc phòng ban được phân quyền.', 403);

    const vaiTro = canCham ? (body.vai_tro === 'hcns' ? 'hcns' : 'ql') : 'hcns';
    const lyDo = cleanStr(body.ly_do, 500);
    const filesArr = Array.isArray(body.files) ? body.files.slice(0, 6) : [];
    await kpiLinkFormFiles(db, filesArr, { uid, form_id: cleanStr(body.review_form_id, 60), ma_nv: maNv, allowClaim: true });
    const now = Date.now();
    const adjId = makeId('kfadj');

    await db.prepare(
      `INSERT INTO ext_kpi_form_adj (id, uid, thang, ma_nv, kho_id, sub_id, review_form_id, vai_tro, nguoi_tao, diem_delta, ly_do, files_json, tao)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      adjId, uid, thang, maNv, khoId, subId, cleanStr(body.review_form_id, 60),
      vaiTro, actor, round2(delta), lyDo, JSON.stringify(filesArr), now
    ).run();

    if (subId) {
      const sumRow = await db.prepare('SELECT COALESCE(SUM(diem_delta), 0) AS s FROM ext_kpi_form_adj WHERE sub_id = ?').bind(subId).first();
      const totAdj = sumRow ? round2(Number(sumRow.s) || 0) : 0;
      await db.prepare(
        'UPDATE ext_kpi_form_sub SET diem_dieu_chinh = ?, diem_cuoi = ROUND(diem_goc + ?, 2), cap_nhat = ? WHERE id = ?'
      ).bind(totAdj, totAdj, now, subId).run();
    }

    if (khoId && syncTicketAutoByKho) {
      await syncTicketAutoByKho(db, uid, thang, maNv, khoId);
    }

    await kpiWriteLog(db, uid, 'điều chỉnh điểm form KPI', `${maNv}: ${delta > 0 ? '+' : ''}${delta} (${lyDo || 'không ghi lý do'})`, actor, { thang, ma_nv: maNv });
    return json({ ok: true, id: adjId });
  }

  // Manager / QA: lock or unlock form submissions (single or by week)
  if (p === '/api/ext/kpi/form/lock' && req.method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return bad('Dữ liệu JSON không hợp lệ.');
    const uid = cleanStr(body.uid, 80);
    const chk = await requireScopePerm(uid, null);
    if (chk.err) return chk.err;
    if (!chk.perms.kpi_cham && !chk.perms.kpi_qa) {
      return bad('Không có quyền khóa/mở khóa bản ghi.', 403);
    }

    const allowPb = kpiLoadAllowedPb ? await kpiLoadAllowedPb(db, uid, chk.QS, helpers) : null;
    const doLock = body.lock !== false;
    const now = Date.now();
    const subId = cleanStr(body.id, 60);
    if (subId) {
      if (allowPb) {
        const subRow = await db.prepare('SELECT ma_nv FROM ext_kpi_form_sub WHERE id = ? AND uid = ?').bind(subId, uid).first();
        if (subRow && !allowPb[String(subRow.ma_nv || '').toUpperCase()]) {
          return bad('Nhân viên không thuộc phòng ban được phân quyền.', 403);
        }
      }
      await db.prepare(
        'UPDATE ext_kpi_form_sub SET khoa_at = ?, nguoi_khoa = ?, cap_nhat = ? WHERE id = ? AND uid = ?'
      ).bind(doLock ? now : null, doLock ? actor : '', now, subId, uid).run();
      await kpiWriteLog(db, uid, doLock ? 'khóa bản ghi form' : 'mở khóa bản ghi form', subId, actor);
      return json({ ok: true, locked: doLock });
    }

    const thang = cleanStr(body.thang, 7);
    const tuan = cleanStr(body.tuan, 10);
    const formId = cleanStr(body.form_id, 60);
    const maNv = cleanStr(body.ma_nv, 40).toUpperCase();
    if (!/^\d{4}-\d{2}$/.test(thang) || !/^\d{4}-W\d{2}$/.test(tuan)) {
      return bad('Thiếu tháng hoặc tuần hợp lệ (YYYY-Www).');
    }
    if (allowPb && maNv && !allowPb[maNv]) {
      return bad('Nhân viên không thuộc phòng ban được phân quyền.', 403);
    }
    let updatedCount = 0;
    if (allowPb && !maNv) {
      const targetIds = (await db.prepare(
        `SELECT id, ma_nv FROM ext_kpi_form_sub WHERE uid = ? AND thang = ? AND tuan = ? AND (? = '' OR form_id = ?)`
      ).bind(uid, thang, tuan, formId, formId).all()).results.filter(r => allowPb[String(r.ma_nv || '').toUpperCase()]).map(r => r.id);
      if (targetIds.length) {
        const stmts = targetIds.map(tid => db.prepare('UPDATE ext_kpi_form_sub SET khoa_at = ?, nguoi_khoa = ?, cap_nhat = ? WHERE id = ?').bind(doLock ? now : null, doLock ? actor : '', now, tid));
        for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
        updatedCount = targetIds.length;
      }
    } else {
      const res = await db.prepare(
        `UPDATE ext_kpi_form_sub
         SET khoa_at = ?, nguoi_khoa = ?, cap_nhat = ?
         WHERE uid = ? AND thang = ? AND tuan = ? AND (? = '' OR form_id = ?) AND (? = '' OR UPPER(ma_nv) = ?)`
      ).bind(doLock ? now : null, doLock ? actor : '', now, uid, thang, tuan, formId, formId, maNv, maNv).run();
      updatedCount = res.meta ? res.meta.changes : 0;
    }

    await kpiWriteLog(db, uid, doLock ? 'khóa bản ghi form theo tuần' : 'mở khóa bản ghi form theo tuần', `${thang} ${tuan}`, actor, { thang });
    return json({ ok: true, locked: doLock, updated: updatedCount });
  }

  return null;
}
