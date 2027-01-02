export const EXT_KPI_MGR_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extKpiMgrAppLoaded) return;
  window.__extKpiMgrAppLoaded = true;

  var style = document.createElement('style');
  style.textContent = [
    '.ext-kmg-stats{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}',
    '@media(min-width:680px){.ext-kmg-stats{grid-template-columns:repeat(4,1fr)}}',
    '.ext-kmg-stat{background:var(--mcard,#fff);border:1px solid var(--mline,rgba(0,0,0,.08));border-radius:14px;padding:10px 12px}',
    '.ext-kmg-stat small{display:block;font-size:11.5px;opacity:.7}',
    '.ext-kmg-stat b{font-size:17px}',
    '.ext-kmg-emp{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid var(--mline,rgba(0,0,0,.1));border-radius:14px;padding:11px 13px;background:var(--mcard,#fff);cursor:pointer;transition:border-color .15s}',
    '.ext-kmg-emp.on{border-color:var(--m,#2F7D4F);background:rgba(47,125,79,.06)}',
    '.ext-kmg-emp-main{flex:1;min-width:0}',
    '.ext-kmg-emp-chev{flex:none;opacity:.45;font-size:18px;font-weight:700;line-height:1}',
    '.ext-kmg-subbar{position:sticky;top:0;z-index:12;background:var(--mcard,#fff);border:1px solid var(--mline,rgba(0,0,0,.1));border-radius:14px;padding:10px 12px;box-shadow:0 4px 14px rgba(15,23,42,.06)}',
    '.ext-kmg-navrow{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--mline,rgba(0,0,0,.1))}',
    '.ext-kmg-subrec{padding:8px 10px;border-radius:10px;background:rgba(148,163,184,.06);border:1px dashed var(--mline,#cbd5e1);margin-top:6px;font-size:12.5px}',
    '.ext-kmg-adjbox{margin-top:8px;padding:10px;border-radius:11px;background:#fffbeb;border:1px solid #fcd34d;color:#1b241d;font-size:12.5px}',
    '.ext-kmg-violbox{margin-top:8px;padding:10px;border-radius:11px;background:#fef2f2;border:1px solid #fca5a5;color:#1b241d;font-size:12.5px}',
    '.ext-kmg-viol-item{margin-top:6px;padding:7px 9px;border-radius:9px;background:#fef2f2;border-left:3px solid #ef4444;font-size:12px;color:#991b1b}',
    '.ext-km-btn.err{background:#FEE2E2;border-color:#EF4444;color:#991B1B}',
    '.ext-km-btn.warn{background:#FEF3C7;border-color:#F59E0B;color:#92400E}'
  ].join('\n');
  document.head.appendChild(style);

  var mst = {
    open: false,
    accessChecked: false,
    isMgr: false,
    thang: new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7),
    tuan: '',
    flt: 'all', // all | pending | locked
    q: '',
    view: 'list', // list | detail
    selMa: '',
    activeAdj: null, // { kind:'sub'|'viol', cIdx, sIdx?, subId?, khoId }
    data: null,
    msg: '',
    err: ''
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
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

  function weeksInMonth(ym, curWk) {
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
    if (curWk && !seen[curWk] && !out.length) { seen[curWk] = 1; out.push(curWk); }
    return out.sort();
  }

  function fmtWeekShort(wk, curWk) {
    var m = /^(\d{4})-W(\d{2})$/.exec(String(wk || ''));
    var base = m ? ('Tuần ' + Number(m[2])) : String(wk || '');
    return (curWk && wk === curWk) ? (base + ' (Nay)') : base;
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
      if (el.id === 'ext-kpi-mgr-page' || el.classList.contains('nvx-sb')) continue;
      if (hide) el.classList.add('ext-kpi-hidden');
      else el.classList.remove('ext-kpi-hidden');
    }
  }

  function scrollPageTop() {
    var scr = document.querySelector('#app .nvx-scr');
    if (scr) scr.scrollTop = 0;
    window.scrollTo(0, 0);
  }

  function closePage(skipHash) {
    mst.open = false;
    mst.activeAdj = null;
    var pg = document.getElementById('ext-kpi-mgr-page');
    var host = pg ? pg.parentNode : getHost();
    if (pg && pg.parentNode) pg.parentNode.removeChild(pg);
    toggleSiblings(host, false);
    if (!skipHash && location.hash === '#ext-kpi-mgr') {
      try { history.back(); } catch (e) { location.hash = ''; }
    }
  }

  function loadOverview() {
    var q = '?thang=' + encodeURIComponent(mst.thang) + (mst.tuan ? ('&tuan=' + encodeURIComponent(mst.tuan)) : '');
    return api('/api/ext/kpi/mgr/overview' + q).then(function (r) {
      mst.data = r;
      if (r && r.ok) {
        if (r.thang) mst.thang = r.thang;
        if (!mst.tuan && r.tuan) mst.tuan = r.tuan;
        if (r.employees && r.employees.length && !mst.selMa) {
          mst.selMa = r.employees[0].ma_nv;
        }
      }
      renderPage();
    });
  }

  function renderPage() {
    if (!mst.open) return;
    var host = getHost();
    if (!host) return;
    toggleSiblings(host, true);

    var pg = document.getElementById('ext-kpi-mgr-page');
    if (!pg) {
      pg = document.createElement('div');
      pg.id = 'ext-kpi-mgr-page';
      host.appendChild(pg);
    }

    var hdr = '<header class="nvx-hd">' +
      '<button type="button" class="nvx-back" id="ext-kmg-back" aria-label="Quay lại">' +
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>' +
      '</button>' +
      '<h1 style="flex:1">Đánh giá KPI</h1>' +
      '<div class="ext-kfp-mnav">' +
        '<button type="button" id="kmg-m-prev" aria-label="Tháng trước">‹</button>' +
        '<span>' + esc(fmtMonthVn(mst.thang)) + '</span>' +
        '<button type="button" id="kmg-m-next" aria-label="Tháng sau">›</button>' +
      '</div>' +
    '</header>';

    var d = mst.data;
    if (!d) {
      pg.innerHTML = hdr + '<main class="nvx-main"><div class="ext-km-card">Đang tải danh sách nhân viên bộ phận...</div></main>';
      document.getElementById('ext-kmg-back').onclick = function () { closePage(false); };
      return;
    }
    if (!d.ok) {
      pg.innerHTML = hdr + '<main class="nvx-main"><div class="ext-hs-err">' + esc(d.error || 'Không tải được dữ liệu.') + '</div></main>';
      document.getElementById('ext-kmg-back').onclick = function () { closePage(false); };
      return;
    }

    var sysCurWk = d.current_tuan || '';
    var allWeeks = weeksInMonth(mst.thang, sysCurWk);
    if (!mst.tuan || (allWeeks.length && allWeeks.indexOf(mst.tuan) < 0)) {
      mst.tuan = (sysCurWk && allWeeks.indexOf(sysCurWk) >= 0) ? sysCurWk : (allWeeks[allWeeks.length - 1] || sysCurWk);
    }

    var wkStrip = '<div class="ext-kfp-wk-strip">' + allWeeks.map(function (wk) {
      return '<button type="button" class="ext-kfp-wk-chip' + (wk === mst.tuan ? ' on' : '') + '" data-kmg-wk="' + esc(wk) + '">' +
        esc(fmtWeekShort(wk, sysCurWk)) +
      '</button>';
    }).join('') + '</div>';

    var emps = d.employees || [];
    var tot = emps.length;
    var lockedCnt = emps.filter(function (e) { return e.tuan_trang_thai === 'da_chot'; }).length;
    var pendCnt = tot - lockedCnt;
    var avg = tot ? Math.round((emps.reduce(function (s, e) { return s + (Number(e.diem_chot) || 0); }, 0) / tot) * 10) / 10 : 0;

    var statsHtml = '<div class="ext-kmg-stats">' +
      '<div class="ext-kmg-stat"><small>Nhân sự bộ phận</small><b>' + tot + ' NV</b></div>' +
      '<div class="ext-kmg-stat"><small>Chờ chốt tuần</small><b style="color:#b45309">' + pendCnt + '</b></div>' +
      '<div class="ext-kmg-stat"><small>Đã chốt ' + esc(fmtWeekShort(mst.tuan, '')) + '</small><b style="color:#166534">' + lockedCnt + ' / ' + tot + '</b></div>' +
      '<div class="ext-kmg-stat"><small>Điểm TB bộ phận</small><b style="color:var(--m,#2F7D4F)">' + avg + '%</b></div>' +
    '</div>';

    var fltBar = '<div class="ext-km-row">' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
        '<button type="button" class="ext-kfp-wk-chip' + (mst.flt === 'all' ? ' on' : '') + '" data-kmg-flt="all">Tất cả (' + tot + ')</button>' +
        '<button type="button" class="ext-kfp-wk-chip' + (mst.flt === 'pending' ? ' on' : '') + '" data-kmg-flt="pending">Chờ chốt (' + pendCnt + ')</button>' +
        '<button type="button" class="ext-kfp-wk-chip' + (mst.flt === 'locked' ? ' on' : '') + '" data-kmg-flt="locked">Đã chốt (' + lockedCnt + ')</button>' +
      '</div>' +
      '<button type="button" id="kmg-lock-all" class="ext-km-btn sm warn">Chốt cả tuần</button>' +
    '</div>';

    var qNorm = (mst.q || '').trim().toLowerCase();
    var viewEmps = emps.filter(function (e) {
      if (mst.flt === 'pending' && e.tuan_trang_thai === 'da_chot') return false;
      if (mst.flt === 'locked' && e.tuan_trang_thai !== 'da_chot') return false;
      if (qNorm) {
        var hay = (String(e.ma_nv || '') + ' ' + String(e.ten_nv || '') + ' ' + String(e.pb || '')).toLowerCase();
        if (hay.indexOf(qNorm) < 0) return false;
      }
      return true;
    });

    var searchHtml = '<div style="margin:2px 0"><input id="kmg-q" type="search" class="ext-km-ta" style="height:40px;padding:8px 12px" placeholder="Tìm tên hoặc mã nhân viên..." value="' + esc(mst.q || '') + '"></div>';

    var empListHtml = viewEmps.map(function (e) {
      var isL = e.tuan_trang_thai === 'da_chot';
      var violCnt = (e.items || []).reduce(function (s, it) { return s + (it.viols ? it.viols.length : 0); }, 0);
      var eU = e.phuong_phap_thuong === 'theo_moc_tien' ? ' điểm' : '%';
      return '<div class="ext-kmg-emp' + (e.ma_nv === mst.selMa ? ' on' : '') + '" data-kmg-emp="' + esc(e.ma_nv) + '">' +
        '<div class="ext-kmg-emp-main">' +
          '<div class="ext-km-row"><div><b>' + esc(e.ten_nv) + '</b> <small style="opacity:.7">(' + esc(e.ma_nv) + ')</small></div>' +
          '<span class="ext-km-badge ' + (isL ? 'ext-km-b-ok' : 'ext-km-b-warn') + '">' + (isL ? 'Đã chốt tuần' : 'Chờ chốt') + '</span></div>' +
          '<div class="ext-km-row" style="margin-top:5px;font-size:12.5px">' +
            '<span>Tự chấm: <b>' + esc(e.diem_tu_cham) + eU + '</b> · QL/Chốt: <b style="color:var(--m,#2F7D4F)">' + esc(e.diem_chot) + eU + '</b></span>' +
            (violCnt ? ('<span class="ext-km-badge" style="background:#FEE2E2;color:#991B1B">' + violCnt + ' vi phạm</span>') : '') +
          '</div>' +
        '</div>' +
        '<span class="ext-kmg-emp-chev" aria-hidden="true">›</span>' +
      '</div>';
    }).join('') || '<div class="ext-km-card soft">Không có nhân viên phù hợp.</div>';

    var cur = emps.filter(function (e) { return e.ma_nv === mst.selMa; })[0] || null;
    if (mst.view === 'detail' && !cur) {
      cur = viewEmps[0] || emps[0] || null;
      if (cur) mst.selMa = cur.ma_nv;
      else mst.view = 'list';
    }
    var detailHtml = '';
    if (mst.view === 'detail' && cur) {
      var navList = viewEmps.length ? viewEmps : emps;
      var curIdx = -1;
      for (var ni = 0; ni < navList.length; ni++) {
        if (navList[ni].ma_nv === cur.ma_nv) { curIdx = ni; break; }
      }
      if (curIdx < 0) { navList = emps; for (var nj = 0; nj < emps.length; nj++) { if (emps[nj].ma_nv === cur.ma_nv) { curIdx = nj; break; } } }
      var prevEmp = curIdx > 0 ? navList[curIdx - 1] : null;
      var nextEmp = (curIdx >= 0 && curIdx < navList.length - 1) ? navList[curIdx + 1] : null;
      var empSelOpts = navList.map(function (e) {
        var stMark = e.tuan_trang_thai === 'da_chot' ? ' ✓' : '';
        return '<option value="' + esc(e.ma_nv) + '"' + (e.ma_nv === cur.ma_nv ? ' selected' : '') + '>' + esc(e.ten_nv + ' (' + e.ma_nv + ')' + stMark) + '</option>';
      }).join('');
      var isL = cur.tuan_trang_thai === 'da_chot';
      var itemsHtml = (cur.items || []).map(function (it, cIdx) {
        var isA = it.loai === 'auto';
        var hasTgt = !isA && it.chi_tieu != null && Number(it.chi_tieu) > 0;
        var dv = it.don_vi ? (' ' + esc(it.don_vi)) : '';
        var bodyPart = '';

        if (isA && it.nguon === 'form') {
          var subs = it.subs || [];
          bodyPart = '<div style="font-size:12.5px;opacity:.8;margin-top:4px">Điểm tự động từ Form: <b>' + esc(it.diem_auto == null ? 0 : it.diem_auto) + '%</b> (' + subs.length + ' bản ghi)</div>' +
            subs.map(function (s, sIdx) {
              var dataStr = Object.keys(s.data || {}).map(function (k) {
                var v = s.data[k];
                return esc(k) + ': <b>' + esc(Array.isArray(v) ? v.join(', ') : v) + '</b>';
              }).join(' · ');
              var fLinks = (s.files || []).map(function (fl) {
                return '<a href="/api/ext/kpi/form/file?key=' + encodeURIComponent(fl.key) + '" target="_blank" rel="noopener" style="font-size:11.5px;margin-right:6px">📷 ' + esc(fl.ten || 'Ảnh') + '</a>';
              }).join('');
              var adjNotes = (s.adjs || []).map(function (a) {
                return '<div style="color:#b45309;margin-top:3px">• <b>' + (a.diem_delta > 0 ? '+' : '') + esc(a.diem_delta) + '</b>: ' + esc(a.ly_do) + '</div>';
              }).join('');
              var inlineAdj = (mst.activeAdj && mst.activeAdj.kind === 'sub' && mst.activeAdj.cIdx === cIdx && mst.activeAdj.sIdx === sIdx)
                ? '<div class="ext-kmg-adjbox">' +
                    '<div class="ext-km-row" style="margin-bottom:6px"><b>Điều chỉnh bản ghi thành phần</b><button type="button" class="ext-km-btn sm" id="kmg-adj-x">Đóng</button></div>' +
                    '<div class="ext-km-row"><input id="kmg-adj-d" type="number" step="0.5" class="ext-km-inp" style="width:86px" placeholder="+/-" value="-5"><input id="kmg-adj-r" class="ext-km-ta" style="flex:1;min-width:150px" placeholder="Lý do điều chỉnh..."></div>' +
                    '<div class="ext-km-row" style="margin-top:6px"><input id="kmg-adj-f" type="file" accept="image/*" style="font-size:11.5px;max-width:180px"><button type="button" class="ext-km-btn sm pri" id="kmg-adj-ok">Áp dụng</button></div>' +
                  '</div>'
                : '';
              return '<div class="ext-kmg-subrec">' +
                '<div class="ext-km-row"><span><b>' + esc(s.tuan) + '</b> · ' + dataStr + ' → <b>' + esc(s.diem_cuoi) + '</b></span>' +
                (!isL ? '<button type="button" class="ext-km-btn sm" data-kmg-subadj="' + cIdx + ':' + sIdx + ':' + esc(s.id) + ':' + esc(it.kho_id) + '">+/- Bản ghi</button>' : '') +
                '</div>' + fLinks + adjNotes + inlineAdj +
              '</div>';
            }).join('');
        } else if (isA) {
          bodyPart = '<div style="font-size:12.5px;margin-top:4px;opacity:.8">Hệ thống tự tính: <b>' + esc(it.diem_auto == null ? 0 : it.diem_auto) + '%</b></div>';
        } else if (hasTgt) {
          bodyPart = '<div class="ext-kfp-inp-row">' +
            '<span style="font-size:12px;opacity:.8">Mục tiêu: ' + esc(it.chi_tieu) + dv + ' · NV: <b>' + esc(it.thuc_dat_nv == null ? '–' : it.thuc_dat_nv) + '</b></span>' +
            '<div style="display:flex;align-items:center;gap:5px">' +
              '<input type="number" step="0.01" class="ext-km-inp kmg-act-inp" data-kho="' + esc(it.kho_id) + '" value="' + esc(it.thuc_dat_ql != null ? it.thuc_dat_ql : (it.thuc_dat_nv != null ? it.thuc_dat_nv : '')) + '" placeholder="QL"' + (isL ? ' disabled' : '') + '>' +
              '<b>' + esc(it.diem_ql == null ? '–' : (it.diem_ql + '%')) + '</b>' +
            '</div>' +
          '</div>';
        } else {
          bodyPart = '<div class="ext-kfp-inp-row">' +
            '<span style="font-size:12px;opacity:.8">NV tự chấm: <b>' + esc(it.diem_tu_cham == null ? '–' : (it.diem_tu_cham + '%')) + '</b></span>' +
            '<div style="display:flex;align-items:center;gap:5px">' +
              '<input type="number" step="0.5" class="ext-km-inp kmg-sc-inp" data-kho="' + esc(it.kho_id) + '" value="' + esc(it.diem_ql != null ? it.diem_ql : (it.diem_tu_cham != null ? it.diem_tu_cham : '')) + '" placeholder="%"' + (isL ? ' disabled' : '') + '>' +
              '<span>%</span>' +
            '</div>' +
          '</div>';
        }

        var violList = (it.viols || []).map(function (v) {
          var ev = (v.files || []).map(function (fl) {
            return ' <a href="/api/ext/kpi/form/file?key=' + encodeURIComponent(fl.key) + '" target="_blank" rel="noopener">[Ảnh]</a>';
          }).join('');
          return '<div class="ext-kmg-viol-item"><b>Vi phạm (' + esc(v.diem_delta) + '):</b> ' + esc(v.ly_do) + ev + '</div>';
        }).join('');

        var violBox = (mst.activeAdj && mst.activeAdj.kind === 'viol' && mst.activeAdj.cIdx === cIdx)
          ? '<div class="ext-kmg-violbox">' +
              '<div class="ext-km-row" style="margin-bottom:6px"><b style="color:#991b1b">Trừ điểm vi phạm để lại hậu quả</b><button type="button" class="ext-km-btn sm" id="kmg-adj-x">Đóng</button></div>' +
              '<div class="ext-km-row"><input id="kmg-adj-d" type="number" step="0.5" class="ext-km-inp" style="width:86px" placeholder="-10" value="-10"><input id="kmg-adj-r" class="ext-km-ta" style="flex:1;min-width:150px" placeholder="Mô tả vi phạm &amp; hậu quả..."></div>' +
              '<div class="ext-km-row" style="margin-top:6px"><input id="kmg-adj-f" type="file" accept="image/*" style="font-size:11.5px;max-width:180px"><button type="button" class="ext-km-btn sm err" id="kmg-adj-ok">Trừ điểm</button></div>' +
            '</div>'
          : '';

        return '<div class="ext-km-card">' +
          '<div class="ext-km-row">' +
            '<div><b>' + esc(it.ten) + '</b> <small style="opacity:.7">(' + esc(it.trong_so) + '%)</small></div>' +
            (!isL ? '<button type="button" class="ext-km-btn sm err" data-kmg-viol="' + cIdx + ':' + esc(it.kho_id) + '">- Vi phạm</button>' : '') +
          '</div>' +
          bodyPart + violList + violBox +
        '</div>';
      }).join('');

      var curU = cur.phuong_phap_thuong === 'theo_moc_tien' ? ' điểm' : '%';
      detailHtml =
        '<div class="ext-kmg-subbar">' +
          '<div class="ext-km-row">' +
            '<div><b style="font-size:15px">' + esc(cur.ten_nv) + ' (' + esc(cur.ma_nv) + ')</b><div style="font-size:12px;opacity:.75">' + esc(cur.pb) + ' · ' + esc(fmtWeekShort(mst.tuan, sysCurWk)) + ' · Điểm KPI: <b style="color:var(--m,#2F7D4F)">' + esc(cur.diem_chot) + curU + '</b></div></div>' +
            '<span class="ext-km-badge ' + (isL ? 'ext-km-b-ok' : 'ext-km-b-warn') + '">' + (isL ? 'Đã khóa tuần' : 'Đang mở') + '</span>' +
          '</div>' +
          '<div class="ext-kmg-navrow">' +
            '<button type="button" id="kmg-to-list" class="ext-km-btn sm">‹ Danh sách</button>' +
            '<select id="kmg-emp-sel" class="ext-km-ta" style="flex:1;min-width:0;height:34px;padding:4px 8px;font-size:12.5px">' + empSelOpts + '</select>' +
            '<div style="display:flex;gap:4px">' +
              '<button type="button" id="kmg-prev-emp" class="ext-km-btn sm"' + (prevEmp ? (' data-go="' + esc(prevEmp.ma_nv) + '"') : ' disabled') + ' title="NV trước">‹</button>' +
              '<button type="button" id="kmg-next-emp" class="ext-km-btn sm"' + (nextEmp ? (' data-go="' + esc(nextEmp.ma_nv) + '"') : ' disabled') + ' title="NV sau">›</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        (itemsHtml || '<div class="ext-km-card soft">Nhân viên chưa có phiếu KPI tháng này.</div>') +
        '<div class="ext-km-card">' +
          '<label style="display:block;font-size:12.5px;font-weight:600;margin-bottom:5px">Nhận xét của quản lý cho ' + esc(fmtWeekShort(mst.tuan, '')) + '</label>' +
          '<textarea id="kmg-nx" class="ext-km-ta" rows="2"' + (isL ? ' disabled' : '') + ' placeholder="Nhận xét, góp ý cho nhân viên...">' + esc(cur.nhan_xet_ql || '') + '</textarea>' +
          '<div class="ext-km-row" style="justify-content:flex-end;margin-top:10px">' +
            (isL
              ? '<button type="button" id="kmg-unlock" class="ext-km-btn sm">Mở khóa tuần</button>'
              : '<button type="button" id="kmg-save" class="ext-km-btn sm">Lưu nháp</button><button type="button" id="kmg-lock" class="ext-km-btn sm pri">Chốt &amp; Khóa tuần</button>') +
          '</div>' +
        '</div>';
    }

    var bodyHtml = mst.view === 'detail' && cur
      ? (wkStrip +
          (mst.err ? '<div class="ext-hs-err">' + esc(mst.err) + '</div>' : '') +
          (mst.msg ? '<div class="ext-hs-ok">' + esc(mst.msg) + '</div>' : '') +
          detailHtml)
      : (wkStrip +
          statsHtml +
          (mst.err ? '<div class="ext-hs-err">' + esc(mst.err) + '</div>' : '') +
          (mst.msg ? '<div class="ext-hs-ok">' + esc(mst.msg) + '</div>' : '') +
          fltBar +
          searchHtml +
          empListHtml);

    pg.innerHTML = hdr +
      '<main class="nvx-main" id="ext-kpi-mgr-main">' +
        bodyHtml +
      '</main>';

    document.getElementById('ext-kmg-back').onclick = function () {
      if (mst.view === 'detail') {
        mst.view = 'list';
        mst.activeAdj = null;
        renderPage();
        return;
      }
      closePage(false);
    };
    document.getElementById('kmg-m-prev').onclick = function () { mst.thang = shiftMonth(mst.thang, -1); mst.tuan = ''; mst.activeAdj = null; loadOverview(); };
    document.getElementById('kmg-m-next').onclick = function () { mst.thang = shiftMonth(mst.thang, 1); mst.tuan = ''; mst.activeAdj = null; loadOverview(); };

    pg.querySelectorAll('[data-kmg-wk]').forEach(function (b) {
      b.onclick = function () { mst.tuan = b.getAttribute('data-kmg-wk'); mst.activeAdj = null; loadOverview(); };
    });
    pg.querySelectorAll('[data-kmg-flt]').forEach(function (b) {
      b.onclick = function () { mst.flt = b.getAttribute('data-kmg-flt'); renderPage(); };
    });
    var qEl = document.getElementById('kmg-q');
    if (qEl) qEl.oninput = function () {
      var pos = qEl.selectionStart;
      mst.q = qEl.value;
      renderPage();
      var q2 = document.getElementById('kmg-q');
      if (q2) { q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (_) {} }
    };
    function openEmpDetail(ma) {
      if (!ma) return;
      mst.selMa = ma;
      mst.view = 'detail';
      mst.activeAdj = null;
      mst.err = '';
      mst.msg = '';
      renderPage();
      var scrEl = document.querySelector('#app .nvx-scr');
      if (scrEl) scrEl.scrollTop = 0;
    }
    pg.querySelectorAll('[data-kmg-emp]').forEach(function (el) {
      el.onclick = function () { openEmpDetail(el.getAttribute('data-kmg-emp')); };
    });
    var toListBtn = document.getElementById('kmg-to-list');
    if (toListBtn) toListBtn.onclick = function () { mst.view = 'list'; mst.activeAdj = null; renderPage(); };
    var empSel = document.getElementById('kmg-emp-sel');
    if (empSel) empSel.onchange = function () { openEmpDetail(empSel.value); };
    var prevEmpBtn = document.getElementById('kmg-prev-emp');
    if (prevEmpBtn && !prevEmpBtn.disabled) prevEmpBtn.onclick = function () { openEmpDetail(prevEmpBtn.getAttribute('data-go')); };
    var nextEmpBtn = document.getElementById('kmg-next-emp');
    if (nextEmpBtn && !nextEmpBtn.disabled) nextEmpBtn.onclick = function () { openEmpDetail(nextEmpBtn.getAttribute('data-go')); };

    pg.querySelectorAll('[data-kmg-subadj]').forEach(function (b) {
      b.onclick = function () {
        var p = b.getAttribute('data-kmg-subadj').split(':');
        mst.activeAdj = { kind: 'sub', cIdx: Number(p[0]), sIdx: Number(p[1]), subId: p[2], khoId: p[3] };
        renderPage();
      };
    });
    pg.querySelectorAll('[data-kmg-viol]').forEach(function (b) {
      b.onclick = function () {
        var p = b.getAttribute('data-kmg-viol').split(':');
        mst.activeAdj = { kind: 'viol', cIdx: Number(p[0]), khoId: p[1] };
        renderPage();
      };
    });

    var adjX = document.getElementById('kmg-adj-x');
    if (adjX) adjX.onclick = function () { mst.activeAdj = null; renderPage(); };
    var adjOk = document.getElementById('kmg-adj-ok');
    if (adjOk) adjOk.onclick = function () {
      var dVal = Number(document.getElementById('kmg-adj-d').value || 0);
      var rVal = (document.getElementById('kmg-adj-r').value || '').trim();
      if (!dVal || !rVal) { mst.err = 'Vui lòng nhập số điểm và lý do.'; renderPage(); return; }
      var fEl = document.getElementById('kmg-adj-f');
      var sendAdj = function (files) {
        var path = mst.activeAdj.kind === 'sub' ? '/api/ext/kpi/mgr/sub-adj' : '/api/ext/kpi/mgr/viol';
        api(path, {
          thang: mst.thang,
          ma_nv: cur.ma_nv,
          kho_id: mst.activeAdj.khoId,
          sub_id: mst.activeAdj.subId || '',
          diem_delta: dVal,
          ly_do: rVal,
          files: files || []
        }).then(function (res) {
          if (!res || !res.ok) { mst.err = (res && res.error) || 'Lưu thất bại'; renderPage(); return; }
          mst.activeAdj = null;
          mst.err = ''; mst.msg = 'Đã cập nhật điều chỉnh điểm.';
          loadOverview();
        });
      };
      if (fEl && fEl.files && fEl.files[0]) {
        var fd = new FormData();
        fd.append('file', fEl.files[0]);
        fetch('/api/ext/kpi/form/upload', { method: 'POST', credentials: 'same-origin', body: fd })
          .then(function (r) { return r.json(); })
          .then(function (ur) {
            if (!ur || !ur.ok) { mst.err = (ur && ur.error) || 'Upload ảnh thất bại'; renderPage(); return; }
            sendAdj([{ key: ur.key, ten: ur.ten, mime: ur.mime, size: ur.size }]);
          });
      } else {
        sendAdj([]);
      }
    };

    function saveWeek(lockFlag, unlockFlag) {
      if (!cur) return;
      var actualsQl = {};
      pg.querySelectorAll('.kmg-act-inp').forEach(function (el) { actualsQl[el.getAttribute('data-kho')] = el.value; });
      var scores = {};
      pg.querySelectorAll('.kmg-sc-inp').forEach(function (el) { scores[el.getAttribute('data-kho')] = el.value; });
      var nxEl = document.getElementById('kmg-nx');
      api('/api/ext/kpi/mgr/save-week', {
        thang: mst.thang,
        tuan: mst.tuan,
        ma_nv: cur.ma_nv,
        actuals_ql: actualsQl,
        scores: scores,
        nhan_xet_ql: nxEl ? nxEl.value : '',
        lock: !!lockFlag,
        unlock: !!unlockFlag
      }).then(function (r) {
        if (!r || !r.ok) { mst.err = (r && r.error) || 'Lưu thất bại'; renderPage(); return; }
        mst.err = '';
        mst.msg = lockFlag ? ('Đã chốt & khóa ' + fmtWeekShort(mst.tuan, '') + ' cho ' + cur.ten_nv) : (unlockFlag ? 'Đã mở khóa tuần' : 'Đã lưu nháp đánh giá');
        loadOverview();
      });
    }

    var saveB = document.getElementById('kmg-save');
    if (saveB) saveB.onclick = function () { saveWeek(false, false); };
    var lockB = document.getElementById('kmg-lock');
    if (lockB) lockB.onclick = function () { saveWeek(true, false); };
    var unlB = document.getElementById('kmg-unlock');
    if (unlB) unlB.onclick = function () { saveWeek(false, true); };

    var lockAllB = document.getElementById('kmg-lock-all');
    if (lockAllB) lockAllB.onclick = function () {
      if (!confirm('Chốt và khóa toàn bộ số liệu ' + fmtWeekShort(mst.tuan, '') + ' cho bộ phận?')) return;
      api('/api/ext/kpi/mgr/lock-all-week', { thang: mst.thang, tuan: mst.tuan, lock: true }).then(function (r) {
        if (!r || !r.ok) { mst.err = (r && r.error) || 'Thao tác thất bại'; renderPage(); return; }
        mst.err = ''; mst.msg = 'Đã chốt & khóa ' + fmtWeekShort(mst.tuan, '') + ' cho ' + (r.updated || 0) + ' nhân viên.';
        loadOverview();
      });
    };
  }

  function openMgrPage() {
    mst.open = true;
    mst.err = '';
    mst.msg = '';
    if (location.hash !== '#ext-kpi-mgr') {
      try { history.pushState({ extKpiMgr: 1 }, '', '#ext-kpi-mgr'); } catch (e) {}
    }
    renderPage();
    scrollPageTop();
    loadOverview();
  }

  window.addEventListener('popstate', function () {
    if (mst.open && location.hash !== '#ext-kpi-mgr') {
      closePage(true);
    }
  });

  function insertMgrTaskBtn() {
    if (!mst.isMgr) return;
    var taskWrap = document.querySelector('#app .hb-task');
    if (!taskWrap) return;
    if (document.getElementById('ext-kpi-mgr-task')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ext-kpi-mgr-task';
    btn.className = 'nvx-task';
    btn.innerHTML =
      '<span class="ti warn"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></span>' +
      '<span class="tx"><b>Đánh giá KPI</b><small>Duyệt, nhận xét &amp; chốt số liệu bộ phận</small></span>' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    btn.onclick = openMgrPage;

    var homeTask = document.getElementById('ext-kpi-home-task');
    if (homeTask && homeTask.parentNode === taskWrap) {
      taskWrap.insertBefore(btn, homeTask.nextSibling);
    } else {
      var secEl = taskWrap.querySelector('.nvx-sec');
      if (secEl && secEl.parentNode === taskWrap) taskWrap.insertBefore(btn, secEl.nextSibling);
      else taskWrap.appendChild(btn);
    }
  }

  function ensureMgrTaskBtn() {
    if (!document.querySelector('#app .hb-task')) return;
    if (mst.accessChecked) {
      insertMgrTaskBtn();
      return;
    }
    mst.accessChecked = true;
    api('/api/ext/kpi/mgr/access').then(function (r) {
      if (r && r.ok && r.is_mgr) {
        mst.isMgr = true;
        insertMgrTaskBtn();
      }
    });
  }

  var appEl = document.getElementById('app');
  if (appEl && window.MutationObserver) {
    new MutationObserver(function (mutations) {
      var internalOnly = mutations && mutations.length && mutations.every(function (m) {
        var t = m.target;
        return t && t.nodeType === 1 && t.closest && (
          t.closest('#ext-kpi-mgr-page') || t.closest('#ext-kpi-mgr-task') ||
          t.closest('#ext-kpi-form-page') || t.closest('#ext-kpi-form-menu-btn') ||
          t.closest('#ext-kpi-page') || t.closest('#ext-kpi-menu-btn') || t.closest('#ext-kpi-home-task') ||
          t.closest('#ext-tram-pin-box') || t.closest('#ext-hs-box') || t.closest('#ext-hs-hist-box')
        );
      });
      if (!internalOnly) {
        if (mst.open && !document.getElementById('ext-kpi-mgr-page')) {
          mst.open = false;
        }
        ensureMgrTaskBtn();
      }
    }).observe(appEl, { childList: true, subtree: true });
    ensureMgrTaskBtn();
  }
})();`;
