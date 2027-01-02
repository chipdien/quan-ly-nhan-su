export const EXT_KPI_FORM_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extKpiFormAppLoaded) return;
  window.__extKpiFormAppLoaded = true;

  var style = document.createElement('style');
  function normHuong(h) {
    if (h === 'giam' || h === 'dat_khong_dat' || h === 'bac') return h;
    return 'tang';
  }
  function clampCapEs5(score, tranVuot) {
    var s = Math.max(0, Number(score) || 0);
    if (tranVuot == null || tranVuot === '' || !isFinite(Number(tranVuot))) {
      return Math.round(s * 100) / 100;
    }
    return Math.round(Math.min(s, Math.max(0, Number(tranVuot))) * 100) / 100;
  }
  function calcScoreByDirEs5(actual, target, huongTinh, congThuc, tranVuot) {
    var act = Number(actual);
    if (!isFinite(act)) return 0;
    var h = normHuong(huongTinh);
    var cf = congThuc && typeof congThuc === 'object' ? congThuc : {};
    var hasTgt = target != null && target !== '' && isFinite(Number(target));
    var tgt = hasTgt ? Number(target) : null;
    if (h === 'bac') {
      var rawList = Array.isArray(cf.bac_list) ? cf.bac_list : [];
      var list = rawList.filter(function (b) { return b && b.nguong != null && b.nguong !== ''; });
      if (!list.length) return 0;
      var chieu = cf.bac_chieu === 'giam' ? 'giam' : 'tang';
      var sorted = list.slice().sort(function (a, b) {
        return chieu === 'giam' ? (Number(a.nguong) - Number(b.nguong)) : (Number(b.nguong) - Number(a.nguong));
      });
      for (var i = 0; i < sorted.length; i++) {
        var ng = Number(sorted[i].nguong);
        if (!isFinite(ng)) continue;
        if (chieu === 'giam' ? (act <= ng) : (act >= ng)) {
          return clampCapEs5(Number(sorted[i].diem) || 0, tranVuot);
        }
      }
      return 0;
    }
    if (h === 'dat_khong_dat') {
      var effTgt = tgt !== null ? tgt : (cf.muc_chuan != null && cf.muc_chuan !== '' ? Number(cf.muc_chuan) : 0);
      var kieu = cf.dkd_kieu === 'le' ? 'le' : (cf.dkd_kieu === 'eq' ? 'eq' : 'ge');
      var pass = kieu === 'le' ? (act <= effTgt) : (kieu === 'eq' ? (act === effTgt) : (act >= effTgt));
      var dDat = cf.diem_dat != null && cf.diem_dat !== '' ? Number(cf.diem_dat) : 100;
      var dKDat = cf.diem_khong_dat != null && cf.diem_khong_dat !== '' ? Number(cf.diem_khong_dat) : 0;
      return clampCapEs5(pass ? dDat : dKDat, tranVuot);
    }
    if (h === 'giam') {
      var gk = cf.giam_kieu || 'tuyen_tinh';
      if (gk === 'tru_diem' || tgt === null || tgt <= 0) {
        var dg = cf.diem_goc != null && cf.diem_goc !== '' ? Number(cf.diem_goc) : 100;
        var tru = cf.tru_moi_don_vi != null && cf.tru_moi_don_vi !== '' ? Number(cf.tru_moi_don_vi) : 10;
        return clampCapEs5(Math.max(0, dg - Math.max(0, act) * tru), tranVuot);
      }
      if (gk === 'nghich_dao') {
        if (act <= 0) {
          var maxD = tranVuot != null && tranVuot !== '' && Number(tranVuot) > 0 ? Number(tranVuot) : 100;
          return Math.round(maxD * 100) / 100;
        }
        return clampCapEs5((tgt / act) * 100, tranVuot);
      }
      return clampCapEs5(Math.max(0, 100 + ((tgt - act) / tgt) * 100), tranVuot);
    }
    if (tgt !== null && tgt > 0) return clampCapEs5((act / tgt) * 100, tranVuot);
    return clampCapEs5(act, tranVuot);
  }
  function itemUsesActualEs5(it) {
    if (!it || it.loai === 'auto') return false;
    var h = normHuong(it.huong_tinh);
    var cf = it.cong_thuc && typeof it.cong_thuc === 'object' ? it.cong_thuc : {};
    if (h === 'bac') return true;
    if (h === 'dat_khong_dat') return it.chi_tieu != null && it.chi_tieu !== '';
    if (h === 'giam') return (it.chi_tieu != null && it.chi_tieu !== '') || cf.giam_kieu === 'tru_diem';
    return it.chi_tieu != null && Number(it.chi_tieu) > 0;
  }
  style.textContent = [
    '.ext-kfp-hero{background:linear-gradient(135deg,var(--m,#2F7D4F),#1e5c38);color:#fff;border-radius:18px;padding:15px 16px;box-shadow:0 8px 22px rgba(47,125,79,.22)}',
    '.ext-kfp-hero-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;opacity:.94}',
    '.ext-kfp-hero-badge{background:rgba(255,255,255,.22);padding:3px 9px;border-radius:999px;font-weight:700;font-size:11.5px}',
    '.ext-kfp-hero-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;text-align:center}',
    '.ext-kfp-hero-grid small{display:block;font-size:11px;opacity:.85;margin-bottom:2px}',
    '.ext-kfp-hero-grid b{font-size:17px}',
    '.ext-kfp-pbar{height:6px;border-radius:999px;background:rgba(255,255,255,.25);margin-top:12px;overflow:hidden}',
    '.ext-kfp-pbar>i{display:block;height:100%;background:#fde047;border-radius:999px;transition:width .25s}',
    '.ext-kfp-seg{display:flex;gap:4px;background:rgba(148,163,184,.14);padding:4px;border-radius:14px}',
    '.ext-kfp-seg button{flex:1;border:0;background:transparent;padding:8px 6px;border-radius:10px;font:600 12.5px inherit;color:inherit;opacity:.75;cursor:pointer;text-align:center;transition:background .15s,opacity .15s}',
    '.ext-kfp-seg button.on{background:var(--mcard,#fff);opacity:1;color:var(--m,#2F7D4F);box-shadow:0 2px 8px rgba(15,23,42,.08)}',
    '.ext-kfp-wk-strip{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;-ms-overflow-style:none}',
    '.ext-kfp-wk-strip::-webkit-scrollbar{display:none}',
    '.ext-kfp-wk-chip{flex:0 0 auto;padding:5px 7px;border-radius:10px;border:1px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);color:inherit;font:600 12px inherit;cursor:pointer;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}',
    '.ext-kfp-wk-chip.on{border-color:var(--m,#2F7D4F);background:rgba(47,125,79,.1);color:var(--m,#2F7D4F)}',
    '.ext-kfp-dot{width:7px;height:7px;border-radius:50%;background:#22c55e;display:inline-block}',
    '.ext-kfp-mbar{height:6px;border-radius:999px;background:rgba(148,163,184,.18);margin-top:8px;overflow:hidden}',
    '.ext-kfp-mbar>i{display:block;height:100%;background:var(--m,#2F7D4F);border-radius:999px}',
    '.ext-kfp-inp-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;padding-top:10px;border-top:1px dashed var(--mline,rgba(0,0,0,.1))}',
    '.ext-kfp-inp{width:104px;min-height:42px;padding:8px 10px;border-radius:11px;border:1.5px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);color:inherit;font:700 15px inherit;text-align:right}',
    '.ext-kfp-sticky{position:sticky;bottom:0;z-index:15;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:16px;background:var(--mcard,#fff);border:1px solid var(--mline,rgba(0,0,0,.1));box-shadow:0 -4px 18px rgba(15,23,42,.1)}',
    '.ext-kfp-mnav{display:inline-flex;align-items:center;gap:4px;background:var(--mcard,#fff);border:1px solid var(--mline,#cbd5e1);border-radius:999px;padding:3px 6px;font-size:12.5px;font-weight:700}',
    '.ext-kfp-mnav button{border:0;background:none;color:inherit;cursor:pointer;padding:2px 6px;font:700 14px inherit}',
    '.ext-kfp-prev-box{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border-radius:11px;background:rgba(47,125,79,.1);color:var(--m,#2F7D4F);font-size:13px;margin-bottom:10px}',
    '.ext-kfp-mota{font-size:13px;line-height:1.5;opacity:.88;margin-bottom:10px}',
    '.ext-kfp-mota p{margin:4px 0}',
    '.ext-kfp-mota ul,.ext-kfp-mota ol{padding-left:18px;margin:4px 0}',
    '.ext-kfp-mota img{max-width:100%;border-radius:8px;margin:6px 0;display:block}',
    '#ext-kpi-form-page input.ext-km-ta:not([type="file"]){height:44px;min-height:44px;padding:9px 12px;line-height:1.4;box-sizing:border-box}',
    '#ext-kpi-form-page select.ext-km-ta{height:44px;min-height:44px;padding:9px 34px 9px 12px;line-height:1.4;box-sizing:border-box;-webkit-appearance:none;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'16\' height=\'16\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2364748b\' stroke-width=\'2.2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center;background-size:16px 16px}'
  ].join('\n');
  document.head.appendChild(style);

  var fst = {
    open: false,
    tab: 'week',     // overview | week | form
    data: null,      // my-forms data
    kpiData: null,   // /api/ext/kpi/me data
    selectedFormId: '',
    editSub: null,
    thang: new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7),
    tuan: '',
    msg: '',
    err: '',
    dirty: false,
    uploading: false
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function sanitizeRichHtmlEs5(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    var out = s
      .replace(/<(script|style|iframe|object|embed|svg|math)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<(script|style|iframe|object|embed|svg|math)[^>]*\/?>/gi, '');
    var allowed = { p: 1, br: 1, b: 1, strong: 1, i: 1, em: 1, u: 1, s: 1, strike: 1, ul: 1, ol: 1, li: 1, h3: 1, h4: 1, blockquote: 1, span: 1, div: 1, font: 1, a: 1, img: 1 };
    return out.replace(/<(\/?)([a-zA-Z0-9]+)([^>]*)>/g, function (full, slash, tagRaw, attrsRaw) {
      var tag = tagRaw.toLowerCase();
      if (!allowed[tag]) return '';
      if (slash) return '</' + tag + '>';
      if (tag === 'br') return '<br>';
      if (tag === 'img') {
        var srcM = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrsRaw);
        var src = srcM ? String(srcM[1] || srcM[2] || srcM[3] || '').trim() : '';
        if (!/^(\/api\/ext\/kpi\/form\/file\?key=|https?:\/\/)/i.test(src)) return '';
        return '<img src="' + esc(src) + '" style="max-width:100%;border-radius:8px;margin:6px 0;display:block">';
      }
      if (tag === 'a') {
        var hrefM = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrsRaw);
        var href = hrefM ? String(hrefM[1] || hrefM[2] || hrefM[3] || '').trim() : '';
        if (!/^(\/|https?:\/\/)/i.test(href)) return '<a>';
        return '<a href="' + esc(href) + '" target="_blank" rel="noopener">';
      }
      var styleM = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrsRaw);
      var colorM = tag === 'font' ? /\bcolor\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrsRaw) : null;
      var safeStyles = [];
      if (styleM) {
        var st = styleM[1] || styleM[2] || '';
        var c = /(?:^|;)\s*color\s*:\s*([#a-zA-Z0-9(),.\s%-]+)/i.exec(st);
        if (c) safeStyles.push('color:' + c[1].trim());
        var bg = /(?:^|;)\s*background-color\s*:\s*([#a-zA-Z0-9(),.\s%-]+)/i.exec(st);
        if (bg) safeStyles.push('background-color:' + bg[1].trim());
        var ta = /(?:^|;)\s*text-align\s*:\s*(left|center|right)/i.exec(st);
        if (ta) safeStyles.push('text-align:' + ta[1].toLowerCase());
      }
      if (colorM && (colorM[1] || colorM[2])) {
        safeStyles.push('color:' + String(colorM[1] || colorM[2]).replace(/[^#a-zA-Z0-9(),.\s%-]/g, ''));
      }
      return safeStyles.length ? '<' + tag + ' style="' + esc(safeStyles.join(';')) + '">' : '<' + tag + '>';
    });
  }

  function round2(n) {
    var x = Number(n);
    return isFinite(x) ? Math.round(x * 100) / 100 : 0;
  }

  function fmtVnd(n) {
    var x = Math.round(Number(n) || 0);
    return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ';
  }

  function fmtVndShort(n) {
    var x = Math.round(Number(n) || 0);
    if (x >= 1000000) return (Math.round((x / 1000000) * 100) / 100) + 'tr';
    return fmtVnd(x);
  }

  function fmtMonthVn(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
    return m ? (m[2] + '/' + m[1]) : String(ym || '');
  }

  function shiftMonth(ym, delta) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
    if (!m) return ym;
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1 + delta, 1));
    return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1 < 10 ? '0' : '') + (d.getUTCMonth() + 1);
  }

  function isoWeekFromUtcDate(utcDate) {
    var utc = new Date(Date.UTC(utcDate.getUTCFullYear(), utcDate.getUTCMonth(), utcDate.getUTCDate()));
    var dayNum = utc.getUTCDay() || 7;
    utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
    var yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    var weekNo = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
    return utc.getUTCFullYear() + '-W' + (weekNo < 10 ? '0' : '') + weekNo;
  }

  function isoWeekFromYmd(ymd) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '').trim());
    if (!m) return '';
    return isoWeekFromUtcDate(new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))));
  }

  function weeksInMonth(ym, extraWeeks, curWk) {
    var out = [];
    var seen = {};
    var m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
    if (m) {
      var y = Number(m[1]);
      var mo = Number(m[2]) - 1;
      var last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
      for (var day = 1; day <= last; day += 3) {
        var wk = isoWeekFromUtcDate(new Date(Date.UTC(y, mo, day)));
        if (!seen[wk]) { seen[wk] = 1; out.push(wk); }
      }
      var wkEnd = isoWeekFromUtcDate(new Date(Date.UTC(y, mo, last)));
      if (!seen[wkEnd]) { seen[wkEnd] = 1; out.push(wkEnd); }
    }
    (extraWeeks || []).forEach(function (w) {
      if (w && !seen[w]) { seen[w] = 1; out.push(w); }
    });
    if (curWk && !seen[curWk] && (!out.length || out.indexOf(curWk) >= 0)) {
      seen[curWk] = 1; out.push(curWk);
    }
    return out.sort();
  }

  function fmtWeekShort(wk, curWk) {
    var m = /^(\d{4})-W(\d{2})$/.exec(String(wk || ''));
    var base = m ? ('Tuần ' + Number(m[2])) : String(wk || '');
    return (curWk && wk === curWk) ? (base + ' (Nay)') : base;
  }

  function isoWeekRangeLabel(wk, curWk) {
    var m = /^(\d{4})-W(\d{2})$/.exec(String(wk || ''));
    if (!m) return String(wk || '');
    var yr = Number(m[1]);
    var wn = Number(m[2]);
    var jan4 = new Date(Date.UTC(yr, 0, 4));
    var dow = jan4.getUTCDay() || 7;
    var w1Mon = new Date(jan4.getTime() - (dow - 1) * 86400000);
    var mon = new Date(w1Mon.getTime() + (wn - 1) * 7 * 86400000);
    var sun = new Date(mon.getTime() + 6 * 86400000);
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    var rng = p(mon.getUTCDate()) + '/' + p(mon.getUTCMonth() + 1) + ' - ' + p(sun.getUTCDate()) + '/' + p(sun.getUTCMonth() + 1);
    return 'Tuần ' + wn + ' (' + rng + ')' + (curWk && wk === curWk ? ' · Nay' : '');
  }

  function fmtTs(ms) {
    if (!ms) return '';
    var d = new Date(Number(ms));
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function stLabel(s) {
    if (s === 'da_chot') return 'Đã chốt';
    if (s === 'da_duyet') return 'Đã duyệt';
    if (s === 'da_gui') return 'Đã gửi tự chấm';
    return 'Chờ tự chấm';
  }

  function api(url, body) {
    var opt = { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opt.headers['content-type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return fetch(url, opt).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'Lỗi phản hồi (' + r.status + ')' }; });
    });
  }

  function getHost() {
    var scr = document.querySelector('#app .nvx-scr');
    if (scr) return scr;
    return document.getElementById('app') || document.body;
  }

  function toggleSiblings(host, hide) {
    if (!host) return;
    var ch = host.children;
    for (var i = 0; i < ch.length; i++) {
      var el = ch[i];
      if (el.id === 'ext-kpi-form-page' || el.classList.contains('nvx-sb')) continue;
      if (hide) el.classList.add('ext-kpi-hidden');
      else el.classList.remove('ext-kpi-hidden');
    }
  }

  function evalFormFormulaEs5(formula, vMap) {
    var src = String(formula || '').trim();
    if (!src || src.length > 500) return 0;
    var tokens = [];
    var i = 0;
    while (i < src.length) {
      var ch = src.charAt(i);
      if (/\s/.test(ch)) { i++; continue; }
      if ('+-*/(),'.indexOf(ch) >= 0) { tokens.push({ t: ch, v: ch }); i++; continue; }
      if ('><=!'.indexOf(ch) >= 0) {
        var two = src.slice(i, i + 2);
        if (two === '>=' || two === '<=' || two === '==' || two === '!=') { tokens.push({ t: 'cmp', v: two }); i += 2; continue; }
        if (ch === '>' || ch === '<') { tokens.push({ t: 'cmp', v: ch }); i++; continue; }
        return 0;
      }
      if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < src.length && src.charAt(i + 1) >= '0' && src.charAt(i + 1) <= '9')) {
        var j = i;
        var dot = false;
        while (j < src.length && ((src.charAt(j) >= '0' && src.charAt(j) <= '9') || (src.charAt(j) === '.' && !dot))) {
          if (src.charAt(j) === '.') dot = true;
          j++;
        }
        tokens.push({ t: 'num', v: Number(src.slice(i, j)) || 0 });
        i = j; continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        var k = i;
        while (k < src.length && /[a-zA-Z0-9_]/.test(src.charAt(k))) k++;
        tokens.push({ t: 'id', v: src.slice(i, k) });
        i = k; continue;
      }
      return 0;
    }
    var pos = 0;
    function peek() { return tokens[pos] || null; }
    function take() { return tokens[pos++] || null; }
    function parseExpr(d) { return d > 20 ? 0 : parseCmp(d + 1); }
    function parseCmp(d) {
      if (d > 20) return 0;
      var lhs = parseAdd(d + 1);
      if (peek() && peek().t === 'cmp') {
        var op = take().v;
        var rhs = parseAdd(d + 1);
        if (op === '>=') return lhs >= rhs ? 1 : 0;
        if (op === '<=') return lhs <= rhs ? 1 : 0;
        if (op === '>') return lhs > rhs ? 1 : 0;
        if (op === '<') return lhs < rhs ? 1 : 0;
        if (op === '==') return lhs === rhs ? 1 : 0;
        if (op === '!=') return lhs !== rhs ? 1 : 0;
      }
      return lhs;
    }
    function parseAdd(d) {
      if (d > 20) return 0;
      var val = parseTerm(d + 1);
      while (peek() && (peek().t === '+' || peek().t === '-')) {
        var op = take().t;
        var rhs = parseTerm(d + 1);
        val = op === '+' ? (val + rhs) : (val - rhs);
      }
      return val;
    }
    function parseTerm(d) {
      if (d > 20) return 0;
      var val = parseUnary(d + 1);
      while (peek() && (peek().t === '*' || peek().t === '/')) {
        var op = take().t;
        var rhs = parseUnary(d + 1);
        val = op === '*' ? (val * rhs) : (rhs === 0 ? 0 : (val / rhs));
      }
      return val;
    }
    function parseUnary(d) {
      if (d > 20) return 0;
      if (peek() && (peek().t === '+' || peek().t === '-')) {
        var op = take().t;
        var v = parseUnary(d + 1);
        return op === '-' ? -v : v;
      }
      return parsePrimary(d + 1);
    }
    function parsePrimary(d) {
      if (d > 20) return 0;
      var tk = peek();
      if (!tk) return 0;
      if (tk.t === 'num') { take(); return tk.v; }
      if (tk.t === '(') { take(); var v = parseExpr(d + 1); if (peek() && peek().t === ')') take(); return v; }
      if (tk.t === 'id') {
        take();
        var name = tk.v;
        if (peek() && peek().t === '(') {
          take();
          var args = [];
          if (peek() && peek().t !== ')') {
            args.push(parseExpr(d + 1));
            while (peek() && peek().t === ',') { take(); args.push(parseExpr(d + 1)); }
          }
          if (peek() && peek().t === ')') take();
          var fn = name.toLowerCase();
          if (!args.length) return 0;
          if (fn === 'if') return args[0] ? (args[1] != null ? args[1] : 0) : (args[2] != null ? args[2] : 0);
          var sum = 0;
          for (var ai = 0; ai < args.length; ai++) sum += args[ai];
          if (fn === 'sum') return sum;
          if (fn === 'avg') return sum / args.length;
          if (fn === 'min') return Math.min.apply(null, args);
          if (fn === 'max') return Math.max.apply(null, args);
          if (fn === 'round') {
            var dec = args[1] != null ? Math.max(0, Math.min(4, Math.round(args[1]))) : 2;
            var fac = Math.pow(10, dec);
            return Math.round(args[0] * fac) / fac;
          }
          return 0;
        }
          var lowName = name.toLowerCase();
          if (lowName === 'true') return 1;
          if (lowName === 'false') return 0;
          var n = Number(vMap[name]);
          return isFinite(n) ? n : 0;
      }
      return 0;
    }
    var out = parseExpr(0);
    return isFinite(out) ? round2(out) : 0;
  }

  function scrollPageTop() {
    var scr = document.querySelector('#app .nvx-scr');
    if (scr) scr.scrollTop = 0;
    window.scrollTo(0, 0);
  }

  function confirmDiscard() {
    if (!fst.dirty) return true;
    return confirm('Bạn có thay đổi chưa lưu nháp. Bỏ qua thay đổi?');
  }

  function closeFormPage(skipHash) {
    if (!confirmDiscard()) return false;
    fst.open = false;
    fst.dirty = false;
    var pg = document.getElementById('ext-kpi-form-page');
    var host = pg ? pg.parentNode : getHost();
    if (pg && pg.parentNode) pg.parentNode.removeChild(pg);
    toggleSiblings(host, false);
    if (!skipHash && location.hash === '#ext-kpi-form') {
      try { history.back(); } catch (e) { location.hash = ''; }
    }
    return true;
  }

  function loadAll() {
    return Promise.all([
      api('/api/ext/kpi/me?thang=' + encodeURIComponent(fst.thang)),
      api('/api/ext/kpi/form/my-forms?thang=' + encodeURIComponent(fst.thang))
    ]).then(function (rs) {
      fst.kpiData = rs[0];
      fst.data = rs[1];
      fst.dirty = false;
      if (rs[0] && rs[0].ok) {
        if (rs[0].thang) fst.thang = rs[0].thang;
        if (!fst.tuan && rs[0].current_tuan) fst.tuan = rs[0].current_tuan;
      }
      if (rs[1] && rs[1].ok) {
        if (!fst.tuan && rs[1].current_tuan) fst.tuan = rs[1].current_tuan;
        if (rs[1].forms && rs[1].forms.length && !fst.selectedFormId) {
          fst.selectedFormId = rs[1].forms[0].id;
        }
      }
      renderPage();
    });
  }

  function getFormsByKho() {
    var map = {};
    var forms = (fst.data && fst.data.forms) || [];
    forms.forEach(function (f) { if (f.kho_id) map[f.kho_id] = f; });
    return map;
  }

  function getSubsByForm() {
    var map = {};
    var subs = (fst.data && fst.data.submissions) || [];
    subs.forEach(function (s) { map[s.form_id] = (map[s.form_id] || 0) + 1; });
    return map;
  }

  function renderHeroCard() {
    var kd = fst.kpiData;
    var ph = kd && kd.ok ? kd.phieu : null;
    if (!ph) {
      return '<div class="ext-kfp-hero">' +
        '<div class="ext-kfp-hero-top"><span>Tiến độ KPI tháng ' + esc(fmtMonthVn(fst.thang)) + '</span><span class="ext-kfp-hero-badge">Chưa giao phiếu</span></div>' +
        '<div style="margin-top:8px;font-size:13px;opacity:.9">Bạn vẫn có thể gửi Form báo cáo công việc nếu đơn vị đã cấu hình.</div>' +
      '</div>';
    }
    var isPt = ph.phuong_phap_thuong === 'theo_moc_tien';
    var uLbl = isPt ? ' điểm' : '%';
    var hsEff = ph.luong_hs_override != null ? Number(ph.luong_hs_override) : (Number(ph.luong_hs_muc_tieu) || 0);
    var selfScore = round2(ph.diem_tu_cham || 0);
    var barPct = isPt ? 100 : Math.max(0, Math.min(100, selfScore));
    var bonusLbl = (isPt || hsEff > 0) ? 'Thưởng dự kiến' : 'Tỉ lệ thưởng';
    var bonusVal = (isPt || hsEff > 0) ? esc(fmtVndShort(ph.tien_thuong || 0)) : (esc(ph.ti_le_thuong) + '%');
    return '<div class="ext-kfp-hero">' +
      '<div class="ext-kfp-hero-top"><span>Tiến độ KPI tháng ' + esc(fmtMonthVn(ph.thang)) + '</span><span class="ext-kfp-hero-badge">' + esc(stLabel(ph.trang_thai)) + '</span></div>' +
      '<div class="ext-kfp-hero-grid">' +
        '<div><small>Tạm tính (Tự chấm)</small><b id="kfp-self-total">' + esc(selfScore) + uLbl + '</b></div>' +
        '<div><small>Điểm KPI / Hạng</small><b>' + esc(ph.diem_chot) + uLbl + ' · ' + esc(ph.xep_loai || '–') + '</b></div>' +
        '<div><small>' + bonusLbl + '</small><b>' + bonusVal + '</b></div>' +
      '</div>' +
      '<div class="ext-kfp-pbar"><i id="kfp-hero-bar" style="width:' + barPct + '%"></i></div>' +
    '</div>';
  }

  function renderOverviewBody() {
    var kd = fst.kpiData;
    if (!kd) return '<div class="ext-km-card">Đang tải tổng quan KPI tháng...</div>';
    if (!kd.ok) return '<div class="ext-hs-err">' + esc(kd.error || 'Không tải được phiếu KPI.') + '</div>';
    var ph = kd.phieu;
    if (!ph) return '<div class="ext-km-card">Chưa có phiếu KPI cho tháng ' + esc(fmtMonthVn(fst.thang)) + '.</div>';

    var formsByKho = getFormsByKho();
    var subsByForm = getSubsByForm();
    var logsByKho = {};
    (kd.kq_logs || []).forEach(function (lg) {
      if (!logsByKho[lg.kho_id]) logsByKho[lg.kho_id] = [];
      logsByKho[lg.kho_id].push(lg);
    });

    var isPtPh = ph.phuong_phap_thuong === 'theo_moc_tien';
    return (ph.chi_tiet || []).map(function (it) {
      var isA = it.loai === 'auto';
      var isRef = it.tac_dong_luong === 0;
      var dv = it.don_vi ? (' ' + esc(it.don_vi)) : '';
      var itPt = isPtPh || String(it.don_vi || '').toLowerCase() === 'điểm';
      var itU = itPt ? ' điểm' : '%';
      var pct = isA ? Number(it.diem_auto || 0) : Number(it.diem_tu_cham != null ? it.diem_tu_cham : (it.diem_ql || 0));
      var barW = itPt ? (pct > 0 ? 100 : 0) : Math.max(0, Math.min(100, pct));
      var formObj = formsByKho[it.kho_id];
      var itemLogs = logsByKho[it.kho_id] || [];

      var wkSummary = '';
      if (itemLogs.length) {
        var wkRep = {};
        var wkKeys = [];
        itemLogs.forEach(function (lg) {
          if (!wkRep[lg.tuan]) wkKeys.push(lg.tuan);
          wkRep[lg.tuan] = lg;
        });
        wkSummary = '<div style="font-size:12px;opacity:.8;margin-top:6px">' + wkKeys.map(function (wk) {
          var r = wkRep[wk];
          var v = r.thuc_dat != null ? (esc(r.thuc_dat) + dv) : (esc(r.diem_pct) + itU);
          return '<span>' + esc(fmtWeekShort(wk, '')) + ': <b>' + v + '</b></span>';
        }).join(' · ') + '</div>';
      } else if (formObj) {
        var cnt = subsByForm[formObj.id] || 0;
        wkSummary = '<div style="font-size:12px;opacity:.8;margin-top:6px">Đã nộp <b>' + cnt + '</b> bản ghi form trong tháng</div>';
      }

      var subLine = (isRef ? 'Chỉ đo đếm · Không tính lương' : ('Trọng số ' + esc(it.trong_so) + '%')) +
        (it.chi_tieu != null && Number(it.chi_tieu) > 0 ? (' · Mục tiêu: ' + esc(it.chi_tieu) + dv) : '');

      return '<div class="ext-km-card" data-ov-go="' + esc(formObj ? ('form:' + formObj.id) : 'week') + '" style="cursor:pointer">' +
        '<div class="ext-km-row">' +
          '<div style="flex:1;min-width:170px"><b>' + esc(it.ten) + '</b><div style="font-size:12px;opacity:.72;margin-top:2px">' + subLine + '</div></div>' +
          '<span class="ext-km-pct-pill" style="' + (isRef ? 'background:rgba(148,163,184,.18);color:inherit' : '') + '">' + esc(round2(pct)) + itU + '</span>' +
        '</div>' +
        '<div class="ext-kfp-mbar"><i style="width:' + barW + '%;' + (isRef ? 'background:#64748b' : '') + '"></i></div>' +
        wkSummary +
      '</div>';
    }).join('');
  }

  function renderWeekBody() {
    var kd = fst.kpiData;
    if (!kd) return '<div class="ext-km-card">Đang tải dữ liệu KPI theo tuần...</div>';
    if (!kd.ok) return '<div class="ext-hs-err">' + esc(kd.error || 'Không tải được phiếu KPI.') + '</div>';
    var ph = kd.phieu;
    if (!ph) return '<div class="ext-km-card">Chưa có phiếu KPI được giao cho tháng ' + esc(fmtMonthVn(fst.thang)) + '.</div>';

    var canSelf = kd.ky && kd.ky.trang_thai === 'mo' && ph.trang_thai !== 'da_duyet' && ph.trang_thai !== 'da_chot';
    var sysCurWk = kd.current_tuan || '';
    var loggedWeeks = {};
    var extraWks = [];
    (kd.kq_logs || []).forEach(function (lg) {
      if (lg.tuan) { loggedWeeks[lg.tuan] = 1; extraWks.push(lg.tuan); }
    });
    var allWeeks = weeksInMonth(fst.thang, extraWks, sysCurWk);
    if (!fst.tuan || (allWeeks.length && allWeeks.indexOf(fst.tuan) < 0)) {
      fst.tuan = (sysCurWk && allWeeks.indexOf(sysCurWk) >= 0) ? sysCurWk : (allWeeks[allWeeks.length - 1] || sysCurWk);
    }

    var wkStripHtml = '<div class="ext-kfp-wk-strip">' + allWeeks.map(function (wk) {
      var hasDot = !!loggedWeeks[wk];
      return '<button type="button" class="ext-kfp-wk-chip' + (wk === fst.tuan ? ' on' : '') + '" data-kfp-wk="' + esc(wk) + '">' +
        (hasDot ? '<span class="ext-kfp-dot"></span>' : '') +
        esc(fmtWeekShort(wk, sysCurWk)) +
      '</button>';
    }).join('') + '</div>';

    var formsByKho = getFormsByKho();
    var subsByForm = getSubsByForm();

    var isPtPhW = ph.phuong_phap_thuong === 'theo_moc_tien';
    var phU = isPtPhW ? ' điểm' : '%';
    var itemsHtml = (ph.chi_tiet || []).map(function (it) {
      var isA = it.loai === 'auto';
      var isRef = it.tac_dong_luong === 0;
      var hasTgt = itemUsesActualEs5(it);
      var dv = it.don_vi ? (' ' + esc(it.don_vi)) : '';
      var itPt = isPtPhW || String(it.don_vi || '').toLowerCase() === 'điểm';
      var itU = itPt ? ' điểm' : '%';
      var formObj = formsByKho[it.kho_id];
      var subLine = (isRef ? 'Chỉ đo đếm (Không tính lương)' : ('Trọng số ' + esc(it.trong_so) + '%')) +
        (it.chi_tieu != null && it.chi_tieu !== '' ? (' · Mục tiêu: ' + esc(it.chi_tieu) + dv) : '');

      var pctShow = isA
        ? (esc(it.diem_auto == null ? 0 : it.diem_auto) + itU)
        : (it.diem_tu_cham == null ? '–' : (esc(it.diem_tu_cham) + itU));

      var actionRow = '';
      if (isA && formObj) {
        var subCnt = subsByForm[formObj.id] || 0;
        actionRow = '<div class="ext-kfp-inp-row">' +
          '<span style="font-size:12.5px;opacity:.78">Tự động từ Form · Đã nộp <b>' + subCnt + '</b> lượt</span>' +
          '<button type="button" class="ext-km-btn sm pri" data-go-form="' + esc(formObj.id) + '">+ Nộp form</button>' +
        '</div>';
      } else if (isA) {
        actionRow = '<div class="ext-kfp-inp-row">' +
          '<span style="font-size:12.5px;opacity:.75">Hệ thống tự tính (' + esc(it.nguon || '') + ')</span>' +
          (it.gia_tri_tho != null ? ('<b>' + esc(it.gia_tri_tho) + dv + '</b>') : '<span>–</span>') +
        '</div>';
      } else if (canSelf) {
        if (hasTgt) {
          actionRow = '<div class="ext-kfp-inp-row">' +
            '<span style="font-size:12.5px;opacity:.8">Thực đạt (' + esc(fmtWeekShort(fst.tuan, '')) + ')</span>' +
            '<div style="display:flex;align-items:center;gap:6px">' +
              '<input type="number" inputmode="decimal" step="0.01" class="ext-kfp-inp kfp-act-inp" data-kho="' + esc(it.kho_id) + '" data-tgt="' + esc(it.chi_tieu == null ? '' : it.chi_tieu) + '" data-cap="' + esc(it.tran_vuot == null ? '' : it.tran_vuot) + '" data-w="' + esc(it.trong_so) + '" value="' + esc(it.thuc_dat_nv == null ? '' : it.thuc_dat_nv) + '" placeholder="0">' +
              (it.don_vi ? '<span style="font-size:12.5px;opacity:.8">' + esc(it.don_vi) + '</span>' : '') +
            '</div>' +
          '</div>';
        } else {
          actionRow = '<div class="ext-kfp-inp-row">' +
            '<span style="font-size:12.5px;opacity:.8">Tự chấm ' + (itPt ? 'điểm' : '%') + ' (' + esc(fmtWeekShort(fst.tuan, '')) + ')</span>' +
            '<div style="display:flex;align-items:center;gap:6px">' +
              '<input type="number" inputmode="decimal" step="0.5" class="ext-kfp-inp kfp-sc-inp" data-kho="' + esc(it.kho_id) + '" data-u="' + esc(itU) + '" data-cap="' + esc(it.tran_vuot == null ? '' : it.tran_vuot) + '" data-w="' + esc(it.trong_so) + '" value="' + esc(it.diem_tu_cham == null ? '' : it.diem_tu_cham) + '" placeholder="' + (itPt ? 'Điểm' : '%') + '">' +
              '<span style="font-size:12.5px;opacity:.8">' + (itPt ? 'điểm' : '%') + '</span>' +
            '</div>' +
          '</div>';
        }
      }

      return '<div class="ext-km-card">' +
        '<div class="ext-km-row">' +
          '<div style="flex:1;min-width:170px"><b>' + esc(it.ten) + '</b><div style="font-size:12px;opacity:.72;margin-top:2px">' + subLine + '</div></div>' +
          '<span class="ext-km-pct-pill" id="kfp-pct-' + esc(it.kho_id) + '">' + pctShow + '</span>' +
        '</div>' +
        actionRow +
      '</div>';
    }).join('');

    var noteHtml = '<div class="ext-km-card">' +
      '<label style="display:block;font-size:12.5px;font-weight:600;margin-bottom:5px">Ghi chú / Giải trình tuần</label>' +
      '<textarea id="kfp-nx" class="ext-km-ta" rows="2"' + (canSelf ? '' : ' disabled') + ' placeholder="Ghi chú ngắn gọn kết quả tuần (tùy chọn)...">' + esc(ph.nhan_xet_nv || '') + '</textarea>' +
    '</div>';

    var stickyHtml = canSelf
      ? '<div class="ext-kfp-sticky">' +
          '<div><small style="display:block;font-size:11px;opacity:.7">Tạm tính</small><b id="kfp-sticky-total" style="font-size:16px;color:var(--m,#2F7D4F)">' + esc(round2(ph.diem_tu_cham || 0)) + phU + '</b></div>' +
          '<div style="display:flex;gap:8px">' +
            '<button type="button" id="kfp-save" class="ext-km-btn sm">Lưu nháp</button>' +
            '<button type="button" id="kfp-submit" class="ext-km-btn sm pri">Gửi chấm</button>' +
          '</div>' +
        '</div>'
      : '<div class="ext-km-card soft" style="font-size:12.5px;text-align:center">Kỳ KPI này đã khóa hoặc đã duyệt, chỉ xem.</div>';

    return wkStripHtml + itemsHtml + noteHtml + stickyHtml;
  }

  function renderFormTabBody() {
    var d = fst.data;
    if (!d) return '<div class="ext-km-card">Đang tải danh sách form báo cáo...</div>';
    if (!d.ok) return '<div class="ext-hs-err">' + esc(d.error || 'Không tải được form báo cáo.') + '</div>';

    var forms = d.forms || [];
    if (!forms.length) {
      return '<div class="ext-km-card">Chưa có Form báo cáo nào gắn với KPI bạn được giao trong tháng này.</div>';
    }

    var curForm = forms.filter(function (f) { return f.id === fst.selectedFormId; })[0] || forms[0];
    fst.selectedFormId = curForm.id;

    var formChips = '<div class="ext-kfp-wk-strip">' + forms.map(function (f) {
      return '<button type="button" class="ext-kfp-wk-chip' + (f.id === curForm.id ? ' on' : '') + '" data-kfa-sel="' + esc(f.id) + '">' + esc(f.ten) + '</button>';
    }).join('') + '</div>';

    var editS = fst.editSub && fst.editSub.form_id === curForm.id ? fst.editSub : null;
    var editData = editS && editS.data ? editS.data : {};

    var fieldsHtml = (curForm.fields || []).map(function (f) {
      var req = f.required ? ' *' : '';
      var curV = editS ? editData[f.key] : (f.default_value != null && f.default_value !== '' ? f.default_value : undefined);
      if (!editS && f.type === 'date' && typeof curV === 'string' && curV.toLowerCase() === 'today') {
        curV = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      }
      var phAttr = f.placeholder ? (' placeholder="' + esc(f.placeholder) + '"') : '';
      var ctrl = '';
      if (f.type === 'text') {
        ctrl = '<input type="text" class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '" value="' + esc(curV == null ? '' : curV) + '"' + phAttr + '>';
      } else if (f.type === 'textarea') {
        ctrl = '<textarea rows="2" class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '"' + phAttr + '>' + esc(curV == null ? '' : curV) + '</textarea>';
      } else if (f.type === 'number') {
        ctrl = '<input type="number" inputmode="decimal" step="0.01" class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '" value="' + esc(curV == null ? '' : curV) + '"' + phAttr + '>';
      } else if (f.type === 'date') {
        ctrl = '<input type="date" class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '" value="' + esc(curV == null ? '' : curV) + '">';
      } else if (f.type === 'rating_5') {
        ctrl = '<select class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '"><option value="">-- Chọn số sao --</option>' +
          [5, 4, 3, 2, 1].map(function (n) { return '<option value="' + n + '"' + (String(curV) === String(n) ? ' selected' : '') + '>' + n + ' ★</option>'; }).join('') +
          '</select>';
      } else if (f.type === 'select') {
        ctrl = '<select class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '"><option value="">-- Chọn --</option>' +
          (f.options || []).map(function (o) {
            var v = o.value != null ? o.value : o.label;
            return '<option value="' + esc(v) + '"' + (String(curV) === String(v) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
          }).join('') +
          '</select>';
      } else if (f.type === 'radio') {
        ctrl = (f.options || []).map(function (o) {
          var v = o.value != null ? o.value : o.label;
          return '<label style="display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13.5px"><input type="radio" name="kfa-r-' + esc(f.key) + '" value="' + esc(v) + '"' + (String(curV) === String(v) ? ' checked' : '') + '> ' + esc(o.label) + '</label>';
        }).join('');
      } else if (f.type === 'checkbox') {
        ctrl = '<label style="display:flex;align-items:center;gap:8px;font-size:13.5px"><input type="checkbox" id="kfa-' + esc(f.key) + '"' + (curV ? ' checked' : '') + '> Có / Đạt</label>';
      } else if (f.type === 'checkbox_group') {
        var arrV = Array.isArray(curV) ? curV.map(String) : [];
        ctrl = (f.options || []).map(function (o) {
          var v = o.value != null ? o.value : o.label;
          return '<label style="display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13.5px"><input type="checkbox" class="kfa-cg-' + esc(f.key) + '" value="' + esc(v) + '"' + (arrV.indexOf(String(v)) >= 0 ? ' checked' : '') + '> ' + esc(o.label) + '</label>';
        }).join('');
      } else if (f.type === 'photo') {
        ctrl = '<input type="file" accept="image/*" capture="environment" class="ext-km-ta kfa-photo" id="kfa-' + esc(f.key) + '">' +
          (curV ? '<div style="font-size:11.5px;opacity:.7;margin-top:3px">Ảnh hiện tại: ' + esc(curV) + ' (chọn ảnh mới nếu muốn thay)</div>' : '');
      } else if (f.type === 'files') {
        var curFiles = Array.isArray(curV) ? curV : (curV ? [curV] : []);
        var curFileChips = curFiles.map(function (fn, idx) {
          var matchedObj = editS && Array.isArray(editS.files)
            ? (editS.files.filter(function (fl) { return fl && fl.field_key === f.key && fl.ten === fn; })[0] ||
               editS.files.filter(function (fl) { return fl && !fl.field_key && fl.ten === fn; })[0])
            : null;
          var lnk = matchedObj && matchedObj.key
            ? ('<a href="/api/ext/kpi/form/file?key=' + encodeURIComponent(matchedObj.key) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">' + esc(fn) + '</a>')
            : esc(fn);
          var rmBtn = editS
            ? (' <button type="button" data-kfa-rmfile="' + esc(f.key) + ':' + idx + '" style="border:0;background:none;color:#b91c1c;font-weight:700;cursor:pointer;padding:0 3px" title="Xóa file này">×</button>')
            : '';
          return '<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(148,163,184,.18);font-size:11.5px;margin:2px 4px 2px 0">📎 ' + lnk + rmBtn + '</span>';
        }).join('');
        ctrl = '<input type="file" multiple class="ext-km-ta kfa-files" id="kfa-' + esc(f.key) + '">' +
          (curFiles.length ? '<div style="margin-top:4px">' + curFileChips + '</div>' : '<div style="font-size:11.5px;opacity:.65;margin-top:3px">Có thể chọn nhiều file cùng lúc (Ctrl/Cmd + click).</div>');
      }
      return '<div style="margin-bottom:10px"><label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px">' + esc(f.label) + req + '</label>' + ctrl + '</div>';
    }).join('');

    var mySubs = (d.submissions || []).filter(function (s) { return s.form_id === curForm.id; });
    var adjs = d.adjustments || [];
    var subsHtml = mySubs.map(function (s) {
      var dataStr = Object.keys(s.data || {}).map(function (k) {
        var v = s.data[k];
        return esc(k) + ': <b>' + esc(Array.isArray(v) ? v.join(', ') : v) + '</b>';
      }).join(' · ');
      var fLinks = (s.files || []).map(function (fl) {
        var icon = (fl.mime && fl.mime.indexOf('image/') === 0) ? '📷' : '📎';
        return '<a href="/api/ext/kpi/form/file?key=' + encodeURIComponent(fl.key) + '" target="_blank" rel="noopener" style="font-size:12px;margin-right:8px">' + icon + ' ' + esc(fl.ten || 'Tệp') + '</a>';
      }).join('');
      var subAdjs = adjs.filter(function (a) { return a.sub_id === s.id; }).map(function (a) {
        return '<div class="ext-km-ql-box" style="margin-top:6px"><b>' + esc(a.vai_tro.toUpperCase()) + ' (' + esc(a.nguoi_tao) + '): ' + (a.diem_delta > 0 ? '+' : '') + esc(a.diem_delta) + '</b> — ' + esc(a.ly_do) + '</div>';
      }).join('');
      var lockBadge = s.locked
        ? '<span class="ext-km-badge ext-km-b-mut">Đã khóa</span>'
        : '<span class="ext-km-badge ext-km-b-ok">Chưa khóa</span>';
      var warnHtml = s.canh_bao
        ? '<div style="margin-top:5px;padding:5px 8px;border-radius:8px;background:rgba(245,158,11,.12);color:#b45309;font-size:12px">⚠️ ' + esc(s.canh_bao) + '</div>'
        : '';
      return '<div class="ext-km-card soft">' +
        '<div class="ext-km-row"><b>' + esc(fmtWeekShort(s.tuan, '')) + ' · ' + esc(fmtTs(s.tao)) + '</b><div style="display:flex;align-items:center;gap:6px">' + lockBadge + '<span>Điểm: <b>' + esc(s.diem_cuoi) + '</b>' + (s.diem_dieu_chinh ? (' (Gốc ' + esc(s.diem_goc) + ', ĐC ' + esc(s.diem_dieu_chinh) + ')') : '') + '</span></div></div>' +
        '<div style="font-size:12.5px;margin-top:4px">' + dataStr + '</div>' +
        (fLinks ? '<div style="margin-top:4px">' + fLinks + '</div>' : '') +
        warnHtml +
        subAdjs +
        (!s.locked ? '<div class="ext-km-row" style="justify-content:flex-end;margin-top:8px"><button type="button" class="ext-km-btn sm" data-kfa-edit="' + esc(s.id) + '">Sửa bản ghi</button></div>' : '') +
      '</div>';
    }).join('') || '<div class="ext-km-card soft">Chưa có bản ghi nào cho form này trong tháng ' + esc(fmtMonthVn(fst.thang)) + '.</div>';

    var curWk = d.current_tuan || (fst.kpiData && fst.kpiData.current_tuan) || '';
    var fSc = curForm.score_cfg || {};
    var wkDateKey = fSc.week_date_field || '';
    var hasWkDateField = !!(wkDateKey && (curForm.fields || []).some(function (f) { return f.key === wkDateKey && f.type === 'date'; }));
    var hideWkSel = !!(hasWkDateField && fSc.hide_week_select);
    var derivedWk = '';
    if (hasWkDateField) {
      var dfDef = null;
      for (var di = 0; di < (curForm.fields || []).length; di++) {
        if (curForm.fields[di].key === wkDateKey) { dfDef = curForm.fields[di]; break; }
      }
      var initDateV = editS ? editData[wkDateKey] : (dfDef && dfDef.default_value != null ? dfDef.default_value : '');
      if (!editS && typeof initDateV === 'string' && initDateV.toLowerCase() === 'today') {
        initDateV = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      }
      derivedWk = isoWeekFromYmd(initDateV);
    }
    var formWeeks = weeksInMonth(fst.thang, (editS && editS.tuan ? [editS.tuan] : []).concat(derivedWk ? [derivedWk] : []), curWk);
    var selTuan = derivedWk || (editS ? editS.tuan : fst.tuan);
    if (!selTuan || (formWeeks.length && formWeeks.indexOf(selTuan) < 0)) {
      selTuan = (curWk && formWeeks.indexOf(curWk) >= 0) ? curWk : (formWeeks[formWeeks.length - 1] || curWk || '');
    }
    var tuanOptsHtml = formWeeks.map(function (wk) {
      return '<option value="' + esc(wk) + '"' + (wk === selTuan ? ' selected' : '') + '>' + esc(isoWeekRangeLabel(wk, curWk)) + '</option>';
    }).join('');
    var tuanRowHtml = hideWkSel
      ? '<input type="hidden" id="kfa-tuan" value="' + esc(selTuan) + '">'
      : '<div class="ext-km-row" style="margin-bottom:10px;gap:8px"><label for="kfa-tuan" style="font-size:13px;font-weight:600;white-space:nowrap">Tuần nộp form:</label><select id="kfa-tuan" class="ext-km-ta" style="width:auto;min-width:190px;max-width:100%">' + tuanOptsHtml + '</select></div>';

    return formChips +
      '<div class="ext-km-card">' +
        '<div class="ext-km-row" style="margin-bottom:8px"><b>' + esc(editS ? ('Sửa: ' + curForm.ten) : curForm.ten) + '</b><span class="ext-km-badge ext-km-b-info">' + esc((curForm.che_do_tinh || 'avg').toUpperCase()) + '</span></div>' +
        (curForm.mo_ta ? '<div class="ext-kfp-mota">' + sanitizeRichHtmlEs5(curForm.mo_ta) + '</div>' : '') +
        tuanRowHtml +
        fieldsHtml +
        '<div id="kfa-live-preview" style="padding:8px 10px;border-radius:10px;background:rgba(47,125,79,.08);border:1px solid rgba(47,125,79,.22);font-size:13px;margin-bottom:10px"></div>' +
        '<div style="display:flex;gap:8px">' +
          (editS ? '<button type="button" id="kfa-cancel-edit" class="ext-km-btn" style="flex:1">Hủy sửa</button>' : '') +
          '<button type="button" id="kfa-submit" class="ext-km-btn pri" style="flex:2"' + (fst.uploading ? ' disabled' : '') + '>' + (fst.uploading ? 'Đang tải...' : (editS ? 'Cập nhật bản ghi' : 'Gửi báo cáo')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div style="font-size:13.5px;font-weight:700;margin-top:4px">Bản ghi đã nộp tháng ' + esc(fmtMonthVn(fst.thang)) + ' (' + mySubs.length + ')</div>' +
      subsHtml;
  }

  function renderPage() {
    if (!fst.open) return;
    var host = getHost();
    if (!host) return;
    toggleSiblings(host, true);

    var pg = document.getElementById('ext-kpi-form-page');
    if (!pg) {
      pg = document.createElement('div');
      pg.id = 'ext-kpi-form-page';
      host.appendChild(pg);
    }

    var hdr = '<header class="nvx-hd">' +
      '<button type="button" class="nvx-back" id="ext-kfp-back" aria-label="Quay lại">' +
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>' +
      '</button>' +
      '<h1 style="flex:1">Báo cáo công việc</h1>' +
      '<div class="ext-kfp-mnav">' +
        '<button type="button" id="kfp-m-prev" aria-label="Tháng trước">‹</button>' +
        '<span>' + esc(fmtMonthVn(fst.thang)) + '</span>' +
        '<button type="button" id="kfp-m-next" aria-label="Tháng sau">›</button>' +
      '</div>' +
    '</header>';

    var segHtml = '<div class="ext-kfp-seg">' +
      '<button type="button" class="' + (fst.tab === 'overview' ? 'on' : '') + '" data-kfptab="overview">Tháng</button>' +
      '<button type="button" class="' + (fst.tab === 'week' ? 'on' : '') + '" data-kfptab="week">Tuần</button>' +
      '<button type="button" class="' + (fst.tab === 'form' ? 'on' : '') + '" data-kfptab="form">Báo cáo</button>' +
    '</div>';

    var bodyHtml = fst.tab === 'overview'
      ? renderOverviewBody()
      : (fst.tab === 'form' ? renderFormTabBody() : renderWeekBody());

    pg.innerHTML = hdr +
      '<main class="nvx-main" id="ext-kpi-form-main">' +
        renderHeroCard() +
        segHtml +
        (fst.err ? '<div class="ext-hs-err">' + esc(fst.err) + '</div>' : '') +
        (fst.msg ? '<div class="ext-hs-ok">' + esc(fst.msg) + '</div>' : '') +
        bodyHtml +
      '</main>';

    document.getElementById('ext-kfp-back').onclick = function () { closeFormPage(false); };

    var mPrev = document.getElementById('kfp-m-prev');
    var mNext = document.getElementById('kfp-m-next');
    if (mPrev) mPrev.onclick = function () {
      if (!confirmDiscard()) return;
      fst.thang = shiftMonth(fst.thang, -1);
      fst.tuan = ''; fst.err = ''; fst.msg = '';
      loadAll();
    };
    if (mNext) mNext.onclick = function () {
      if (!confirmDiscard()) return;
      fst.thang = shiftMonth(fst.thang, 1);
      fst.tuan = ''; fst.err = ''; fst.msg = '';
      loadAll();
    };

    pg.querySelectorAll('[data-kfptab]').forEach(function (b) {
      b.onclick = function () {
        var nextT = b.getAttribute('data-kfptab');
        if (nextT === fst.tab) return;
        if (!confirmDiscard()) return;
        fst.dirty = false;
        fst.tab = nextT;
        fst.err = ''; fst.msg = '';
        renderPage();
        scrollPageTop();
      };
    });

    pg.querySelectorAll('[data-ov-go]').forEach(function (card) {
      card.onclick = function () {
        var tgt = card.getAttribute('data-ov-go') || 'week';
        if (tgt.indexOf('form:') === 0) {
          fst.selectedFormId = tgt.slice(5);
          fst.tab = 'form';
        } else {
          fst.tab = 'week';
        }
        renderPage();
        scrollPageTop();
      };
    });

    pg.querySelectorAll('[data-kfp-wk]').forEach(function (b) {
      b.onclick = function () {
        if (!confirmDiscard()) return;
        fst.dirty = false;
        fst.tuan = b.getAttribute('data-kfp-wk');
        renderPage();
      };
    });

    pg.querySelectorAll('[data-go-form]').forEach(function (b) {
      b.onclick = function () {
        fst.selectedFormId = b.getAttribute('data-go-form');
        fst.tab = 'form';
        renderPage();
        scrollPageTop();
      };
    });

    // Live provisional total calculation
    var ph = fst.kpiData && fst.kpiData.phieu;
    function recalcProvisionalTotal() {
      var outTotal = document.getElementById('kfp-self-total');
      var stickyTotal = document.getElementById('kfp-sticky-total');
      var heroBar = document.getElementById('kfp-hero-bar');
      if (!ph) return;
      var sum = 0;
      var actMap = {};
      var scMap = {};
      pg.querySelectorAll('.kfp-act-inp').forEach(function (el) { actMap[el.getAttribute('data-kho')] = el; });
      pg.querySelectorAll('.kfp-sc-inp').forEach(function (el) { scMap[el.getAttribute('data-kho')] = el; });
      (ph.chi_tiet || []).forEach(function (it) {
        if (it.tac_dong_luong === 0) return;
        var w = Number(it.trong_so) || 0;
        var sc = 0;
        if (it.loai === 'auto') {
          sc = Number(it.diem_auto) || 0;
        } else if (actMap[it.kho_id]) {
          var aEl = actMap[it.kho_id];
          var tgtRaw = aEl.getAttribute('data-tgt');
          var tgt = (tgtRaw === '' || tgtRaw == null) ? null : Number(tgtRaw);
          if (aEl.value !== '' && !(normHuong(it.huong_tinh) === 'tang' && (!tgt || tgt <= 0))) {
            var capA = aEl.getAttribute('data-cap');
            sc = calcScoreByDirEs5(aEl.value, tgt, it.huong_tinh, it.cong_thuc, capA === '' ? null : Number(capA));
          }
        } else if (scMap[it.kho_id]) {
          var sEl = scMap[it.kho_id];
          if (sEl.value !== '') {
            sc = Math.max(0, Number(sEl.value) || 0);
            var capS = sEl.getAttribute('data-cap');
            if (capS !== '' && Number(capS) > 0) sc = Math.min(sc, Number(capS));
          }
        } else {
          sc = Number(it.diem_tu_cham) || 0;
        }
        sum += round2((sc * w) / 100);
      });
      var rSum = round2(sum);
      var totU = (ph.phuong_phap_thuong === 'theo_moc_tien') ? ' điểm' : '%';
      if (outTotal) outTotal.textContent = rSum + totU;
      if (stickyTotal) stickyTotal.textContent = rSum + totU;
      if (heroBar && ph.phuong_phap_thuong !== 'theo_moc_tien') heroBar.style.width = Math.max(0, Math.min(100, rSum)) + '%';
    }

    var kfpItemByKho = {};
    if (ph && ph.chi_tiet) {
      ph.chi_tiet.forEach(function (it) { kfpItemByKho[it.kho_id] = it; });
    }
    pg.querySelectorAll('.kfp-act-inp').forEach(function (inp) {
      inp.oninput = function () {
        fst.dirty = true;
        var kid = inp.getAttribute('data-kho');
        var itObj = kfpItemByKho[kid] || {};
        var tgtRaw = inp.getAttribute('data-tgt');
        var tgt = (tgtRaw === '' || tgtRaw == null) ? null : Number(tgtRaw);
        var capRaw = inp.getAttribute('data-cap');
        var out = document.getElementById('kfp-pct-' + kid);
        if (out) {
          if (inp.value === '' || (normHuong(itObj.huong_tinh) === 'tang' && (!tgt || tgt <= 0))) {
            out.textContent = '–';
          } else {
            var pct = calcScoreByDirEs5(inp.value, tgt, itObj.huong_tinh, itObj.cong_thuc, capRaw === '' ? null : Number(capRaw));
            out.textContent = pct + '%';
          }
        }
        recalcProvisionalTotal();
      };
    });
    pg.querySelectorAll('.kfp-sc-inp').forEach(function (inp) {
      inp.oninput = function () {
        fst.dirty = true;
        var kid = inp.getAttribute('data-kho');
        var uTxt = inp.getAttribute('data-u') || '%';
        var out = document.getElementById('kfp-pct-' + kid);
        if (out) out.textContent = inp.value === '' ? '–' : (round2(inp.value) + uTxt);
        recalcProvisionalTotal();
      };
    });
    var nxEl = document.getElementById('kfp-nx');
    if (nxEl) nxEl.oninput = function () { fst.dirty = true; };

    function postKpiWeek(path, msgOk) {
      var scores = {};
      pg.querySelectorAll('.kfp-sc-inp').forEach(function (inp) { scores[inp.getAttribute('data-kho')] = inp.value; });
      var actuals = {};
      pg.querySelectorAll('.kfp-act-inp').forEach(function (inp) { actuals[inp.getAttribute('data-kho')] = inp.value; });
      var nx = document.getElementById('kfp-nx');
      api(path, {
        thang: fst.thang,
        tuan: fst.tuan || '',
        scores: scores,
        actuals: actuals,
        nhan_xet_nv: nx ? nx.value : ''
      }).then(function (r) {
        if (!r || !r.ok) { fst.err = (r && r.error) || 'Thao tác thất bại'; fst.msg = ''; renderPage(); return; }
        fst.err = ''; fst.msg = msgOk + ' (Tạm tính: ' + r.diem_tu_cham + '%)';
        loadAll();
      });
    }
    var saveK = document.getElementById('kfp-save');
    if (saveK) saveK.onclick = function () { postKpiWeek('/api/ext/kpi/me-save', 'Đã lưu nháp ' + fmtWeekShort(fst.tuan, '')); };
    var subK = document.getElementById('kfp-submit');
    if (subK) subK.onclick = function () { postKpiWeek('/api/ext/kpi/me-submit', 'Đã gửi phiếu tự chấm'); };

    // Form report bindings
    pg.querySelectorAll('[data-kfa-sel]').forEach(function (b) {
      b.onclick = function () {
        fst.selectedFormId = b.getAttribute('data-kfa-sel');
        fst.editSub = null;
        fst.err = ''; fst.msg = '';
        renderPage();
      };
    });

    pg.querySelectorAll('[data-kfa-edit]').forEach(function (b) {
      b.onclick = function () {
        var sid = b.getAttribute('data-kfa-edit');
        var list = (fst.data && fst.data.submissions) || [];
        fst.editSub = list.filter(function (x) { return x.id === sid; })[0] || null;
        fst.err = ''; fst.msg = '';
        renderPage();
        scrollPageTop();
      };
    });

    var cancelEdBtn = document.getElementById('kfa-cancel-edit');
    if (cancelEdBtn) cancelEdBtn.onclick = function () {
      fst.editSub = null;
      renderPage();
    };

    pg.querySelectorAll('[data-kfa-rmfile]').forEach(function (b) {
      b.onclick = function () {
        if (!fst.editSub) return;
        var parts = b.getAttribute('data-kfa-rmfile').split(':');
        var fKey = parts[0];
        var fIdx = Number(parts[1]);
        var dObj = fst.editSub.data || {};
        var arr = Array.isArray(dObj[fKey]) ? dObj[fKey] : [];
        var removedName = arr[fIdx];
        arr.splice(fIdx, 1);
        dObj[fKey] = arr;
        if (removedName && Array.isArray(fst.editSub.files)) {
          var rmIdx = -1;
          for (var ri = 0; ri < fst.editSub.files.length; ri++) {
            var rf = fst.editSub.files[ri];
            if (rf && rf.field_key === fKey && rf.ten === removedName) { rmIdx = ri; break; }
          }
          if (rmIdx < 0) {
            for (var rj = 0; rj < fst.editSub.files.length; rj++) {
              var rfb = fst.editSub.files[rj];
              if (rfb && !rfb.field_key && rfb.ten === removedName) { rmIdx = rj; break; }
            }
          }
          if (rmIdx >= 0) fst.editSub.files.splice(rmIdx, 1);
        }
        renderPage();
      };
    });

    function updateFormLivePreview() {
      var prevEl = document.getElementById('kfa-live-preview');
      if (!prevEl) return;
      var forms = (fst.data && fst.data.forms) || [];
      var curForm = forms.filter(function (f) { return f.id === fst.selectedFormId; })[0] || forms[0];
      if (!curForm) return;
      var editS = fst.editSub && fst.editSub.form_id === curForm.id ? fst.editSub : null;
      var editData = editS && editS.data ? editS.data : {};
      var vars = {};
      var totalFiles = 0;
      var chkChecked = 0;
      var chkTotal = 0;
      (curForm.fields || []).forEach(function (f) {
        if (f.type === 'number' || f.type === 'rating_5') {
          var el = document.getElementById('kfa-' + f.key);
          vars[f.key] = el && el.value !== '' ? (Number(el.value) || 0) : 0;
        } else if (f.type === 'photo') {
          var pEl = document.getElementById('kfa-' + f.key);
          var hasP = (pEl && pEl.files && pEl.files.length > 0) || !!(editS && editData[f.key]);
          vars[f.key] = hasP ? 1 : 0;
          if (hasP) totalFiles += 1;
        } else if (f.type === 'files') {
          var fEl = document.getElementById('kfa-' + f.key);
          var prevF = editS && Array.isArray(editData[f.key]) ? editData[f.key].length : 0;
          var newF = (fEl && fEl.files) ? fEl.files.length : 0;
          var cntF = prevF + newF;
          vars[f.key] = cntF;
          totalFiles += cntF;
        } else if (f.type === 'checkbox') {
          var cb = document.getElementById('kfa-' + f.key);
          var cVal = cb && cb.checked ? 1 : 0;
          vars[f.key] = cVal;
          chkTotal += 1;
          chkChecked += cVal;
        } else if (f.type === 'checkbox_group') {
          var cntCg = pg.querySelectorAll('.kfa-cg-' + f.key + ':checked').length;
          var totCg = (f.options && f.options.length) || cntCg || 0;
          vars[f.key] = cntCg;
          vars[f.key + '_pct'] = totCg > 0 ? round2((cntCg / totCg) * 100) : 0;
          chkTotal += totCg;
          chkChecked += cntCg;
        } else if (f.type === 'radio' || f.type === 'select') {
          var selVal = '';
          if (f.type === 'radio') {
            var rEl = pg.querySelector('input[name="kfa-r-' + f.key + '"]:checked');
            selVal = rEl ? rEl.value : '';
          } else {
            var sEl = document.getElementById('kfa-' + f.key);
            selVal = sEl ? sEl.value : '';
          }
          var matched = (f.options || []).filter(function (o) { return String(o.value != null ? o.value : o.label) === String(selVal); })[0];
          vars[f.key] = (matched && matched.score != null && matched.score !== '') ? (Number(matched.score) || 0) : (Number(selVal) || 0);
        }
      });
      vars.so_file = totalFiles;
      vars.files_count = totalFiles;
      var cfg = curForm.score_cfg || { mode: 'direct' };
      var est = 0;
      if (cfg.mode === 'checklist') {
        est = chkTotal > 0 ? round2((chkChecked / chkTotal) * 100) : 0;
      } else if (cfg.mode === 'formula') {
        est = evalFormFormulaEs5(cfg.formula || '', vars);
      } else if (cfg.field_key) {
        est = round2(vars[cfg.field_key] || 0);
      } else {
        for (var fi = 0; fi < (curForm.fields || []).length; fi++) {
          var ff = curForm.fields[fi];
          if (ff.type === 'number' || ff.type === 'rating_5' || ff.type === 'radio' || ff.type === 'select') {
            est = round2(vars[ff.key] || 0); break;
          }
        }
      }
      var warnTxt = '';
      var alCfg = cfg && cfg.alert_cfg && typeof cfg.alert_cfg === 'object' ? cfg.alert_cfg : null;
      if (alCfg && String(alCfg.formula || '').trim()) {
        var alVal = evalFormFormulaEs5(alCfg.formula, vars);
        var alMsg = String((alVal ? alCfg.msg_true : alCfg.msg_false) || '').trim();
        if (alMsg) {
          warnTxt = '<div style="color:#b45309;background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.35);padding:6px 9px;border-radius:8px;font-size:12.5px;margin-top:6px">⚠️ ' + esc(alMsg) + '</div>';
        }
      } else if (vars.so_kich_ban > 0 && totalFiles < vars.so_kich_ban) {
        warnTxt = '<div style="color:#b45309;font-size:12px;margin-top:3px">⚠️ Đính kèm ' + totalFiles + '/' + vars.so_kich_ban + ' file kịch bản — điểm hiện tính 50%</div>';
      }
      prevEl.innerHTML = 'Điểm tạm tính cho bản ghi này: <b style="color:var(--m,#2F7D4F);font-size:15px">' + esc(est) + '</b>' + warnTxt;
    }

    pg.querySelectorAll('.kfa-in, .kfa-files, .kfa-photo, input[type="checkbox"], input[type="radio"]').forEach(function (el) {
      el.addEventListener('input', updateFormLivePreview);
      el.addEventListener('change', updateFormLivePreview);
    });
    updateFormLivePreview();

    var tuanSel = document.getElementById('kfa-tuan');
    if (tuanSel && tuanSel.tagName === 'SELECT') tuanSel.onchange = function () {
      if (!fst.editSub && tuanSel.value) fst.tuan = tuanSel.value;
    };
    (function () {
      var forms = (fst.data && fst.data.forms) || [];
      var curForm = forms.filter(function (f) { return f.id === fst.selectedFormId; })[0] || forms[0];
      var wkDateKey = curForm && curForm.score_cfg && curForm.score_cfg.week_date_field;
      var dateEl = wkDateKey ? document.getElementById('kfa-' + wkDateKey) : null;
      if (dateEl && tuanSel) {
        var syncWeekFromDate = function () {
          var wk = isoWeekFromYmd(dateEl.value);
          if (!wk) return;
          if (tuanSel.tagName === 'SELECT') {
            var hasOpt = false;
            for (var oi = 0; oi < tuanSel.options.length; oi++) {
              if (tuanSel.options[oi].value === wk) { hasOpt = true; break; }
            }
            if (!hasOpt) {
              var opt = document.createElement('option');
              opt.value = wk;
              opt.textContent = isoWeekRangeLabel(wk, (fst.data && fst.data.current_tuan) || '');
              tuanSel.appendChild(opt);
            }
          }
          tuanSel.value = wk;
        };
        dateEl.addEventListener('change', syncWeekFromDate);
        dateEl.addEventListener('input', syncWeekFromDate);
      }
    })();

    var subBtn = document.getElementById('kfa-submit');
    if (subBtn) subBtn.onclick = function () {
      var forms = (fst.data && fst.data.forms) || [];
      var curForm = forms.filter(function (f) { return f.id === fst.selectedFormId; })[0] || forms[0];
      if (!curForm) return;
      var editS = fst.editSub && fst.editSub.form_id === curForm.id ? fst.editSub : null;
      var data = editS && editS.data ? JSON.parse(JSON.stringify(editS.data)) : {};
      var uploadJobs = [];
      for (var i = 0; i < (curForm.fields || []).length; i++) {
        var f = curForm.fields[i];
        if (f.type === 'photo') {
          var pEl = document.getElementById('kfa-' + f.key);
          if (pEl && pEl.files && pEl.files[0]) uploadJobs.push({ key: f.key, multi: false, file: pEl.files[0] });
          else if (f.required && !(editS && data[f.key])) { fst.err = 'Vui lòng đính kèm ảnh: ' + f.label; renderPage(); return; }
          continue;
        }
        if (f.type === 'files') {
          var fEl = document.getElementById('kfa-' + f.key);
          var prevList = Array.isArray(data[f.key]) ? data[f.key] : [];
          if (fEl && fEl.files && fEl.files.length) {
            for (var fi = 0; fi < Math.min(fEl.files.length, 10); fi++) {
              uploadJobs.push({ key: f.key, multi: true, file: fEl.files[fi] });
            }
          } else if (f.required && !prevList.length) {
            fst.err = 'Vui lòng đính kèm file: ' + f.label;
            renderPage();
            return;
          }
          continue;
        }
        var v = '';
        if (f.type === 'radio') {
          var rEl = pg.querySelector('input[name="kfa-r-' + f.key + '"]:checked');
          v = rEl ? rEl.value : '';
        } else if (f.type === 'checkbox') {
          var cb = document.getElementById('kfa-' + f.key);
          v = cb ? !!cb.checked : false;
        } else if (f.type === 'checkbox_group') {
          v = [];
          pg.querySelectorAll('.kfa-cg-' + f.key + ':checked').forEach(function (c) { v.push(c.value); });
        } else {
          var el = document.getElementById('kfa-' + f.key);
          v = el ? el.value : '';
        }
        if (f.required && (v === '' || v === null || (Array.isArray(v) && !v.length))) {
          fst.err = 'Vui lòng điền mục: ' + f.label;
          renderPage();
          return;
        }
        data[f.key] = v;
      }

      fst.uploading = true;
      fst.err = ''; fst.msg = '';
      renderPage();

      var uploadAll = Promise.all(uploadJobs.map(function (pf) {
        var fd = new FormData();
        fd.append('file', pf.file);
        fd.append('form_code', curForm.ma || curForm.id || 'general');
        fd.append('field_key', pf.key || '');
        return fetch('/api/ext/kpi/form/upload', { method: 'POST', credentials: 'same-origin', body: fd })
          .then(function (r) { return r.json(); })
          .then(function (ur) {
            if (!ur || !ur.ok) throw new Error((ur && ur.error) || 'Upload file thất bại');
            if (pf.multi) {
              if (!Array.isArray(data[pf.key])) data[pf.key] = [];
              data[pf.key].push(ur.ten);
            } else {
              data[pf.key] = ur.ten;
            }
            return { key: ur.key, ten: ur.ten, mime: ur.mime, size: ur.size, field_key: pf.key };
          });
      }));

      uploadAll.then(function (uploadedFiles) {
        var tuanEl = document.getElementById('kfa-tuan');
        if (editS) {
          var mergedFiles = (uploadedFiles && uploadedFiles.length) ? (editS.files || []).concat(uploadedFiles) : (editS.files || []);
          return api('/api/ext/kpi/form/update', {
            id: editS.id,
            tuan: tuanEl ? tuanEl.value : editS.tuan,
            data: data,
            files: mergedFiles
          });
        }
        var submitPayload = {
          form_id: curForm.id,
          thang: fst.thang,
          tuan: tuanEl ? tuanEl.value : fst.tuan,
          data: data,
          files: uploadedFiles
        };
        return api('/api/ext/kpi/form/submit', submitPayload).then(function (res) {
          if (res && res.duplicate && confirm(res.error + '\n\nBạn có chắc muốn nộp thêm bản ghi trùng này không?')) {
            submitPayload.force_dup = true;
            return api('/api/ext/kpi/form/submit', submitPayload);
          }
          return res;
        });
      }).then(function (res) {
        fst.uploading = false;
        if (!res || !res.ok) { fst.err = (res && res.error) || 'Lưu báo cáo thất bại'; renderPage(); return; }
        fst.msg = (editS ? 'Đã cập nhật bản ghi' : 'Đã gửi báo cáo') + ' (Điểm quy đổi: ' + res.diem_goc + ').';
        fst.editSub = null;
        loadAll();
      }).catch(function (err) {
        fst.uploading = false;
        fst.err = (err && err.message) || 'Lỗi tải ảnh hoặc gửi báo cáo.';
        renderPage();
      });
    };
  }

  function openFormPage() {
    fst.open = true;
    fst.err = '';
    fst.msg = '';
    if (location.hash !== '#ext-kpi-form') {
      try { history.pushState({ extKpiForm: 1 }, '', '#ext-kpi-form'); } catch (e) {}
    }
    renderPage();
    scrollPageTop();
    loadAll();
  }

  window.__extKpiFormOpenPage = openFormPage;

  window.addEventListener('popstate', function () {
    if (fst.open && location.hash !== '#ext-kpi-form') {
      if (!closeFormPage(true)) {
        try { history.pushState({ extKpiForm: 1 }, '', '#ext-kpi-form'); } catch (e) {}
      }
    }
  });

  function ensureFormMenuBtn() {
    var kpiBtn = document.getElementById('ext-kpi-menu-btn') || document.querySelector('#app button[data-sub="hs"]');
    if (!kpiBtn || !kpiBtn.parentNode) return;
    if (document.getElementById('ext-kpi-form-menu-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ext-kpi-form-menu-btn';
    btn.className = kpiBtn.className || 'it';
    btn.innerHTML =
      '<span class="ic c2"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg></span>' +
      '<span class="tx"><b>Báo cáo công việc</b><small>Tổng quan tháng, cập nhật tuần &amp; form báo cáo</small></span>' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    btn.onclick = openFormPage;
    kpiBtn.parentNode.insertBefore(btn, kpiBtn.nextSibling);
  }

  var appEl = document.getElementById('app');
  if (appEl && window.MutationObserver) {
    new MutationObserver(function (mutations) {
      var internalOnly = mutations && mutations.length && mutations.every(function (m) {
        var t = m.target;
        return t && t.nodeType === 1 && t.closest && (
          t.closest('#ext-kpi-form-page') || t.closest('#ext-kpi-form-menu-btn') ||
          t.closest('#ext-kpi-mgr-page') || t.closest('#ext-kpi-mgr-task') ||
          t.closest('#ext-kpi-page') || t.closest('#ext-kpi-menu-btn') || t.closest('#ext-kpi-home-task') ||
          t.closest('#ext-tram-pin-box') || t.closest('#ext-hs-box') || t.closest('#ext-hs-hist-box')
        );
      });
      if (!internalOnly) {
        if (fst.open && !document.getElementById('ext-kpi-form-page')) {
          fst.open = false;
          fst.dirty = false;
        }
        ensureFormMenuBtn();
      }
    }).observe(appEl, { childList: true, subtree: true });
    ensureFormMenuBtn();
  }
})();`;
