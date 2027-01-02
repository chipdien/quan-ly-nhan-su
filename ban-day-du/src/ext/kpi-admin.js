export const EXT_KPI_ADMIN_JS = String.raw`;(function () {
  'use strict';
  if (window.__extKpiAdminLoaded) return;
  window.__extKpiAdminLoaded = true;

  var style = document.createElement('style');
  style.textContent = [
    '#ext-kpi-body select{height:38px}',
    '.ext-kpi-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px}',
    '.ext-kpi-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}',
    '.ext-kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}',
    '.ext-kpi-box{border:1px solid var(--line,#e2e8f0);border-radius:12px;padding:12px 14px;background:var(--paper,#fbfcf9);margin-bottom:12px}',
    '.ext-kpi-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}',
    '.ext-kpi-inp{padding:6px 10px;border-radius:8px;border:1px solid var(--line,#cbd5e1);font:inherit;font-size:13px;background:var(--card,#fff);color:inherit;box-sizing:border-box}',
    'input.ext-kpi-inp,select.ext-kpi-inp{height:38px}',
    'select.ext-kpi-inp{-webkit-appearance:none;appearance:none;padding-right:28px;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 20 20%27 fill=%27none%27 stroke=%27%2364748b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M6 8l4 4 4-4%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 9px center;background-size:14px 14px}',
    'textarea.ext-kpi-inp{height:auto;min-height:60px}',
    '.ext-kpi-lbl{display:block;font-size:12px;font-weight:600;color:var(--muted,#64748b);margin-bottom:4px}',
    '.ext-kpi-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700}',
    '.ext-kb-auto{background:#DBEAFE;color:#1D4ED8}',
    '.ext-kb-man{background:#F1F5F9;color:#334155}',
    '.ext-kb-on{background:#DCFCE7;color:#166534}',
    '.ext-kb-off{background:#FEE2E2;color:#991B1B}',
    '.ext-kpi-tbl-wrap{overflow-x:auto;width:100%}',
    '.ext-kpi-colhd{font-size:11.5px;font-weight:700;color:var(--muted,#64748b)}',
    '.ext-kpi-tip{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:999px;background:#e2e8f0;color:#475569;font-size:10.5px;font-weight:700;cursor:help;margin-left:4px;vertical-align:middle}',
    '.ext-kpi-setup{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 12px;border-radius:10px;background:linear-gradient(90deg,#f0fdf4,#f8fafc);border:1px solid #bbf7d0;margin-bottom:12px}',
    '.ext-kpi-step{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:8px;font-size:12.5px;font-weight:600;background:#fff;border:1px solid #e2e8f0;cursor:pointer;color:#334155}',
    '.ext-kpi-step.done{border-color:#86efac;background:#f0fdf4;color:#166534}',
    '.ext-kpi-step.cur{border-color:var(--pri,#2F7D4F);box-shadow:0 0 0 1px var(--pri,#2F7D4F)}',
    '.ext-kpi-tabgrp{display:flex;gap:6px;align-items:center;flex-wrap:wrap}',
    '.ext-kpi-tabsep{width:1px;height:22px;background:var(--line,#cbd5e1);margin:0 4px}',
    '.ext-kpi-tablbl{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#64748b);margin-right:2px}',
    '.ext-kpi-empty{text-align:center;padding:24px 16px;border:1px dashed var(--line,#cbd5e1);border-radius:12px;background:var(--paper,#fbfcf9);color:var(--muted,#64748b)}',
    '.ext-kpi-warn{padding:8px 12px;border-radius:8px;background:#fef3c7;border:1px solid #fcd34d;color:#92400e;font-size:12.5px;margin-bottom:8px}',
    '.ext-kpi-modal-bg{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px}',
    '.ext-kpi-modal{background:var(--card,#fff);color:inherit;border-radius:14px;max-width:740px;width:100%;max-height:85vh;overflow:auto;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.2)}'
  ].join('\n');
  document.head.appendChild(style);

  function curYm() {
    var d = new Date();
    var m = d.getMonth() + 1;
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m;
  }

  function fmtVnd(n) {
    var x = Math.round(Number(n) || 0);
    return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ';
  }

  function normHuong(h) {
    if (h === 'giam' || h === 'dat_khong_dat' || h === 'bac') return h;
    return 'tang';
  }

  function huongLabel(h) {
    var v = normHuong(h);
    if (v === 'giam') return '↓ Giảm';
    if (v === 'dat_khong_dat') return '✓ Đạt/KĐ';
    if (v === 'bac') return '☷ Theo bậc';
    return '↑ Tăng';
  }

  function clampCapEs5(score, tranVuot) {
    var s = Math.max(0, Number(score) || 0);
    if (tranVuot == null || tranVuot === '' || !isFinite(Number(tranVuot))) {
      return Math.round(s * 100) / 100;
    }
    var cap = Math.max(0, Number(tranVuot));
    return Math.round(Math.min(s, cap) * 100) / 100;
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

  var st = {
    ctx: null,
    uid: '',
    tab: 'cham',
    thang: curYm(),
    fltPb: '',
    fltSt: '',
    fltQ: '',
    khoQ: '',
    khoLoai: '',
    kho: [],
    quytac: [],
    templates: [],
    perms: [],
    kys: [],
    phieus: [],
    selIds: {},
    gradePhieu: null,
    createPhieu: null,
    bangKe: [],
    bkCode: '',
    report: null,
    editKho: null,
    editQt: null,
    editTpl: null,
    showGuide: false,
    showSetup: true,
    setupMetaUid: '',
    msg: '',
    err: ''
  };

  function tip(txt) {
    return '<span class="ext-kpi-tip" title="' + esc(txt) + '" tabindex="0">?</span>';
  }

  function validateRanges(list, fromKey, toKey) {
    var arr = (list || []).map(function (it, idx) {
      var tu = it[fromKey] != null && it[fromKey] !== '' ? Number(it[fromKey]) : -Infinity;
      var den = it[toKey] != null && it[toKey] !== '' ? Number(it[toKey]) : Infinity;
      return { idx: idx + 1, tu: tu, den: den };
    }).sort(function (a, b) { return a.tu - b.tu; });
    var warns = [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].tu > arr[i].den) {
        warns.push('Dòng #' + arr[i].idx + ': "Từ" (' + arr[i].tu + ') đang lớn hơn "Đến" (' + arr[i].den + ').');
      }
      if (i > 0) {
        var prev = arr[i - 1];
        if (prev.den === Infinity) {
          warns.push('Có mốc phía trên đã mở đến vô cực (trống), các mốc sau sẽ không được xét.');
        } else if (arr[i].tu > prev.den) {
          warns.push('Bị hở khoảng từ ' + prev.den + ' đến ' + arr[i].tu + ' (điểm rơi vào khoảng này sẽ nhận 0).');
        } else if (arr[i].tu < prev.den) {
          warns.push('Bị chồng khoảng tại ' + arr[i].tu + ' – ' + prev.den + ' (hệ thống lấy dòng khớp đầu tiên).');
        }
      }
    }
    return warns;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function api(path, opts) {
    var o = opts || {};
    var headers = o.headers || {};
    if (o.body && typeof o.body === 'object' && !(o.body instanceof FormData)) {
      headers['content-type'] = 'application/json';
      o.body = JSON.stringify(o.body);
    }
    o.headers = headers;
    o.credentials = 'same-origin';
    return fetch(path, o).then(function (r) {
      return r.json().then(function (d) {
        if (d && !d.error && d.loi) d.error = d.loi;
        return d;
      }).catch(function () { return { ok: false, error: 'Lỗi phản hồi JSON (' + r.status + ')' }; });
    });
  }

  function hasAnyKpiAccess(ctx) {
    if (!ctx) return false;
    if (ctx.sys) return true;
    var p = ctx.perms || {};
    return !!(p.kpi_kho || p.kpi_bang_ke || p.kpi_template || p.kpi_ky || p.kpi_cham || p.kpi_baocao);
  }

  function globalUnitId() {
    var sel = document.getElementById('unitSel');
    if (sel && sel.value && sel.value !== 'all') return sel.value;
    return '';
  }

  function loadContext(uid) {
    var target = uid || globalUnitId();
    var q = target ? ('?uid=' + encodeURIComponent(target)) : '';
    return api('/api/ext/kpi/context' + q).then(function (res) {
      if (res && res.ok) {
        st.ctx = res;
        st.uid = res.uid || '';
      }
      return res;
    });
  }

  function isGrpClosed() {
    try { return localStorage.getItem('ext-kpi-grp-closed') === '1'; } catch (e) { return false; }
  }
  function setGrpClosed(v) {
    try { localStorage.setItem('ext-kpi-grp-closed', v ? '1' : '0'); } catch (e) {}
  }

  function ensureKpiNav() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    if (st.ctx && !hasAnyKpiAccess(st.ctx)) {
      var oldGrp = document.getElementById('ext-grp-danhgia');
      if (oldGrp && oldGrp.parentNode) oldGrp.parentNode.removeChild(oldGrp);
      return;
    }

    var isOn = location.hash === '#ext-kpi';
    var grp = document.getElementById('ext-grp-danhgia');
    if (!grp) {
      var closed = !isOn && isGrpClosed();
      grp = document.createElement('div');
      grp.id = 'ext-grp-danhgia';
      grp.className = 'tg' + (closed ? ' closed' : '') + (isOn ? ' cur' : '');
      grp.innerHTML =
        '<button type="button" class="tg-h" data-ext-tg="danhgia" aria-expanded="' + (!closed) + '" title="Đánh giá hiệu suất & KPI nhân viên">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>' +
          '<span>Đánh giá nhân viên</span>' +
          '<span class="tg-n">1</span>' +
          '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>' +
        '</button>' +
        '<div class="tg-b">' +
          '<button type="button" id="ext-nav-kpi" class="nav-item' + (isOn ? ' active' : '') + '"' + (isOn ? ' aria-current="page"' : '') + '>' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 14l4-4 3 3 5-6"/></svg>' +
            '<span>Quản lý KPI</span>' +
          '</button>' +
        '</div>';

      var lgBtn = nav.querySelector('[data-tg="lg"]');
      var lgGrp = lgBtn && lgBtn.closest ? lgBtn.closest('.tg') : null;
      var htBtn = nav.querySelector('[data-tg="ht"]');
      var htGrp = htBtn && htBtn.closest ? htBtn.closest('.tg') : null;
      if (lgGrp && lgGrp.parentNode === nav) nav.insertBefore(grp, lgGrp.nextSibling);
      else if (htGrp && htGrp.parentNode === nav) nav.insertBefore(grp, htGrp);
      else nav.appendChild(grp);

      var tgH = grp.querySelector('[data-ext-tg="danhgia"]');
      if (tgH) {
        tgH.onclick = function (e) {
          e.preventDefault();
          var nextClosed = !grp.classList.contains('closed');
          grp.classList.toggle('closed', nextClosed);
          tgH.setAttribute('aria-expanded', String(!nextClosed));
          setGrpClosed(nextClosed);
        };
      }
      var btn = document.getElementById('ext-nav-kpi');
      if (btn) {
        btn.onclick = function (e) {
          e.preventDefault();
          document.body.classList.remove('nav-open');
          if (location.hash !== '#ext-kpi') location.hash = '#ext-kpi';
          else renderKpiPage();
        };
      }
    }

    var existing = document.getElementById('ext-nav-kpi');
    if (isOn) {
      grp.classList.remove('closed');
      grp.classList.add('cur');
      nav.querySelectorAll('.tg.cur').forEach(function (el) { if (el !== grp) el.classList.remove('cur'); });
      nav.querySelectorAll('.nav-item.active').forEach(function (el) {
        if (el !== existing) { el.classList.remove('active'); el.removeAttribute('aria-current'); }
      });
      if (existing) {
        existing.classList.add('active');
        existing.setAttribute('aria-current', 'page');
      }
    } else {
      grp.classList.remove('cur');
      if (existing) {
        existing.classList.remove('active');
        existing.removeAttribute('aria-current');
      }
    }
  }

  function currentUnit() {
    if (!st.ctx || !st.ctx.units) return null;
    for (var i = 0; i < st.ctx.units.length; i++) {
      if (st.ctx.units[i].uid === st.uid) return st.ctx.units[i];
    }
    return st.ctx.units[0] || null;
  }

  function canPerm(k) {
    if (!st.ctx) return false;
    if (st.ctx.sys) return true;
    return !!(st.ctx.perms && st.ctx.perms[k]);
  }

  function loadTabData() {
    var uid = encodeURIComponent(st.uid || '');
    if (!st.uid) return Promise.resolve();
    if (st.tab === 'kho') {
      return Promise.all([
        api('/api/ext/kpi/kho?uid=' + uid),
        api('/api/ext/kpi/forms?uid=' + uid)
      ]).then(function (rs) {
        if (rs[0] && rs[0].ok) st.kho = rs[0].items || [];
        if (rs[1] && rs[1].ok) st.formsList = rs[1].items || [];
      });
    }
    if (st.tab === 'quytac') {
      return api('/api/ext/kpi/quytac?uid=' + uid).then(function (r) {
        if (r && r.ok) st.quytac = r.items || [];
      });
    }
    if (st.tab === 'template') {
      return Promise.all([
        api('/api/ext/kpi/kho?uid=' + uid),
        api('/api/ext/kpi/quytac?uid=' + uid),
        api('/api/ext/kpi/template?uid=' + uid)
      ]).then(function (rs) {
        if (rs[0] && rs[0].ok) st.kho = rs[0].items || [];
        if (rs[1] && rs[1].ok) st.quytac = rs[1].items || [];
        if (rs[2] && rs[2].ok) st.templates = rs[2].items || [];
      });
    }
    if (st.tab === 'cham') {
      var qPh = '/api/ext/kpi/phieu?uid=' + uid + '&thang=' + encodeURIComponent(st.thang || '');
      if (st.fltPb) qPh += '&pb=' + encodeURIComponent(st.fltPb);
      if (st.fltSt) qPh += '&trang_thai=' + encodeURIComponent(st.fltSt);
      return Promise.all([
        api('/api/ext/kpi/ky?uid=' + uid),
        api(qPh),
        api('/api/ext/kpi/template?uid=' + uid)
      ]).then(function (rs) {
        if (rs[0] && rs[0].ok) st.kys = rs[0].items || [];
        if (rs[1] && rs[1].ok) {
          st.phieus = rs[1].items || [];
          st.kqLogs = rs[1].kq_logs || [];
          st.currentTuan = rs[1].current_tuan || '';
        }
        if (rs[2] && rs[2].ok) st.templates = rs[2].items || [];
      });
    }
    if (st.tab === 'bangke') {
      var qBk = '/api/ext/kpi/bang-ke?uid=' + uid + '&thang=' + encodeURIComponent(st.thang || '');
      if (st.bkCode) qBk += '&ma_chi_so=' + encodeURIComponent(st.bkCode);
      return api(qBk).then(function (r) {
        if (r && r.ok) st.bangKe = r.items || [];
      });
    }
    if (st.tab === 'baocao') {
      return api('/api/ext/kpi/report?uid=' + uid + '&thang=' + encodeURIComponent(st.thang || '')).then(function (r) {
        st.report = (r && r.ok) ? r : null;
      });
    }
    return Promise.resolve();
  }

  function ensureSetupMeta() {
    if (!st.uid || st.setupMetaUid === st.uid) return Promise.resolve();
    var uid = encodeURIComponent(st.uid);
    return Promise.all([
      canPerm('kpi_kho') || canPerm('kpi_template') ? api('/api/ext/kpi/kho?uid=' + uid) : Promise.resolve(null),
      canPerm('kpi_template') ? api('/api/ext/kpi/quytac?uid=' + uid) : Promise.resolve(null),
      canPerm('kpi_template') || canPerm('kpi_ky') ? api('/api/ext/kpi/template?uid=' + uid) : Promise.resolve(null),
      canPerm('kpi_ky') || canPerm('kpi_cham') ? api('/api/ext/kpi/ky?uid=' + uid) : Promise.resolve(null)
    ]).then(function (rs) {
      st.setupMetaUid = st.uid;
      if (rs[0] && rs[0].ok) st.kho = rs[0].items || [];
      if (rs[1] && rs[1].ok) st.quytac = rs[1].items || [];
      if (rs[2] && rs[2].ok) st.templates = rs[2].items || [];
      if (rs[3] && rs[3].ok) st.kys = rs[3].items || [];
    });
  }

  function renderKpiPage() {
    if (location.hash !== '#ext-kpi') return;
    var pg = document.getElementById('page');
    if (!pg) return;
    ensureKpiNav();
    var crumb = document.getElementById('crumb');
    if (crumb) crumb.innerHTML = 'Đánh giá nhân viên <i>/</i> <b>Quản lý KPI</b>';
    var br = document.getElementById('brName');
    document.title = 'Quản lý KPI · ' + ((br && br.textContent) || 'Quản lý nhân sự');

    var gUid = globalUnitId();
    if (!st.ctx || (gUid && gUid !== st.uid)) {
      pg.innerHTML = '<div id="ext-kpi-loading" class="card card-pad">Đang tải cấu hình KPI...</div>';
      loadContext(gUid).then(function () {
        ensureKpiNav();
        Promise.all([ensureSetupMeta(), loadTabData()]).then(drawKpiWorkspace);
      });
      return;
    }
    Promise.all([ensureSetupMeta(), loadTabData()]).then(drawKpiWorkspace);
  }

  function drawKpiWorkspace() {
    var pg = document.getElementById('page');
    if (!pg || location.hash !== '#ext-kpi') return;
    if (!hasAnyKpiAccess(st.ctx)) {
      pg.innerHTML = '<div id="ext-kpi-err" class="card card-pad"><div class="ext-err">Tài khoản chưa được cấp quyền truy cập phân hệ KPI.</div></div>';
      return;
    }

    var gSel = document.getElementById('unitSel');
    var uCur = currentUnit();
    var allWarn = (gSel && gSel.value === 'all' && uCur)
      ? '<div class="ext-req-meta" style="margin-bottom:10px">Đang thao tác KPI cho đơn vị: <b>' + esc(uCur.ten) + '</b> (chọn từng công ty ở thanh trên để chuyển đổi).</div>'
      : '';

    var opTabs = [];
    var cfgTabs = [];
    if (canPerm('kpi_cham') || canPerm('kpi_ky')) opTabs.push({ id: 'cham', label: 'Chấm điểm tháng' });
    if (canPerm('kpi_bang_ke')) opTabs.push({ id: 'bangke', label: 'Bảng kê dữ liệu' });
    if (canPerm('kpi_baocao')) opTabs.push({ id: 'baocao', label: 'Báo cáo & Xuất CSV' });
    if (canPerm('kpi_kho') || canPerm('kpi_template')) cfgTabs.push({ id: 'kho', label: 'Kho tiêu chí' });
    if (canPerm('kpi_template')) {
      cfgTabs.push({ id: 'quytac', label: 'Quy tắc thưởng' });
      cfgTabs.push({ id: 'template', label: 'Template KPI' });
    }
    var tabs = opTabs.concat(cfgTabs);
    if (tabs.length && !tabs.some(function (t) { return t.id === st.tab; })) {
      st.tab = tabs[0].id;
    }

    function mkTabBtn(t) {
      return '<button type="button" class="ext-tab' + (st.tab === t.id ? ' on' : '') + '" data-ktab="' + esc(t.id) + '">' + esc(t.label) + '</button>';
    }
    var tabHtml = '<div class="ext-kpi-tabgrp">' +
      (opTabs.length ? '<span class="ext-kpi-tablbl">Vận hành:</span>' + opTabs.map(mkTabBtn).join('') : '') +
      (opTabs.length && cfgTabs.length ? '<span class="ext-kpi-tabsep"></span>' : '') +
      (cfgTabs.length ? '<span class="ext-kpi-tablbl">Thiết lập:</span>' + cfgTabs.map(mkTabBtn).join('') : '') +
    '</div>';

    var hasKyCur = (st.kys || []).some(function (k) { return k.thang === st.thang; });
    var setupBar = '';
    if (st.showSetup && (canPerm('kpi_kho') || canPerm('kpi_template') || canPerm('kpi_ky'))) {
      var s1Done = (st.kho || []).length > 0;
      var s2Done = (st.quytac || []).length > 0;
      var s3Done = (st.templates || []).length > 0;
      var s4Done = hasKyCur;
      setupBar = '<div class="ext-kpi-setup">' +
        '<span style="font-size:12.5px;font-weight:700;color:#166534">Lộ trình thiết lập:</span>' +
        (canPerm('kpi_kho') || canPerm('kpi_template') ? '<button type="button" class="ext-kpi-step' + (s1Done ? ' done' : '') + (st.tab === 'kho' ? ' cur' : '') + '" data-kstep="kho">' + (s1Done ? '✓' : '1.') + ' Kho tiêu chí (' + (st.kho || []).length + ')</button>' : '') +
        (canPerm('kpi_template') ? '<button type="button" class="ext-kpi-step' + (s2Done ? ' done' : '') + (st.tab === 'quytac' ? ' cur' : '') + '" data-kstep="quytac">' + (s2Done ? '✓' : '2.') + ' Quy tắc thưởng (' + (st.quytac || []).length + ')</button>' : '') +
        (canPerm('kpi_template') ? '<button type="button" class="ext-kpi-step' + (s3Done ? ' done' : '') + (st.tab === 'template' ? ' cur' : '') + '" data-kstep="template">' + (s3Done ? '✓' : '3.') + ' Template KPI (' + (st.templates || []).length + ')</button>' : '') +
        (canPerm('kpi_ky') || canPerm('kpi_cham') ? '<button type="button" class="ext-kpi-step' + (s4Done ? ' done' : '') + (st.tab === 'cham' ? ' cur' : '') + '" data-kstep="cham">' + (s4Done ? '✓' : '4.') + ' Mở kỳ ' + esc(st.thang) + '</button>' : '') +
        '<button type="button" id="kpi-hide-setup" class="btn btn-soft" style="margin-left:auto;padding:3px 9px;font-size:12px">Ẩn lộ trình</button>' +
      '</div>';
    }

    var guideModal = '';
    if (st.showGuide) {
      guideModal = '<div class="ext-kpi-modal-bg" id="kpi-guide-bg"><div class="ext-kpi-modal">' +
        '<div class="ext-kpi-row" style="justify-content:space-between;margin-bottom:10px">' +
          '<h3 style="margin:0;font-size:17px">Hướng dẫn thiết lập &amp; vận hành KPI</h3>' +
          '<button type="button" id="kpi-guide-close" class="btn btn-soft">Đóng</button>' +
        '</div>' +
        '<div class="ext-kpi-box">' +
          '<b style="color:var(--pri,#2F7D4F)">Kịch bản A — KPI theo % hoàn thành (Sales, Vận hành, Văn phòng)</b>' +
          '<ol style="margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.6">' +
            '<li><b>Kho tiêu chí</b>: Tạo tiêu chí (nhập tay hoặc tự động từ Bảng kê/Form), đặt <i>Mức chuẩn = 100%</i> (VD: 5 sao = 100%).</li>' +
            '<li><b>Quy tắc thưởng</b>: Chọn <i>Theo hạng xếp loại</i> hoặc <i>Tuyến tính theo đoạn</i> (thưởng % × Lương hiệu suất mục tiêu).</li>' +
            '<li><b>Template KPI</b>: Gắn các tiêu chí sao cho tổng trọng số tính lương = <b>100%</b>.</li>' +
            '<li><b>Chấm điểm tháng</b>: Bấm <i>Mở kỳ / Sinh phiếu</i> để tạo phiếu hàng loạt, duyệt và chốt kỳ.</li>' +
          '</ol>' +
        '</div>' +
        '<div class="ext-kpi-box" style="background:#f0fdf4;border-color:#bbf7d0">' +
          '<b style="color:#166534">Kịch bản B — KPI theo điểm đóng góp &amp; mốc thưởng VNĐ (Đội Giáo viên)</b>' +
          '<ol style="margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.6">' +
            '<li><b>Kho tiêu chí</b>: Tạo tiêu chí nguồn <i>Form báo cáo</i> hoặc <i>Bảng kê</i>, chọn hàm <b>Tổng (SUM)</b> và <b>để trống Mức chuẩn</b> để giữ nguyên số điểm cộng dồn. Có thể bấm nút <i>+ Mẫu Giáo viên</i>.</li>' +
            '<li><b>Quy tắc thưởng</b>: Chọn phương pháp <b>Theo mốc điểm → Thưởng tiền VNĐ</b> (VD: 0–500 điểm thưởng X đ, 500–2000 điểm thưởng Y đ). Không cần Lương HS mục tiêu.</li>' +
            '<li><b>Template KPI</b>: Chọn quy tắc vừa tạo, đặt trọng số mỗi tiêu chí = <b>100</b> (hệ số ×1 điểm, không bắt buộc tổng = 100%).</li>' +
            '<li><b>Chấm điểm tháng</b>: Mở kỳ KPI, tổng điểm các buổi dạy tự động quy đổi ra tiền thưởng theo mốc.</li>' +
          '</ol>' +
        '</div>' +
        '<div class="ext-kpi-box" style="margin-bottom:0">' +
          '<b>Phân biệt nhanh các nút ở tab Chấm điểm tháng:</b>' +
          '<ul style="margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.6">' +
            '<li><b>Tính lại điểm tự động</b>: Chỉ cập nhật lại số liệu mới từ Form / Bảng kê / Chấm công; <i>giữ nguyên</i> điểm quản lý đã nhập tay.</li>' +
            '<li><b>Regenerate cả kỳ</b>: Đồng bộ lại cấu trúc tiêu chí mới từ Template vào các phiếu chưa chốt (dùng khi vừa sửa Template).</li>' +
          '</ul>' +
        '</div>' +
      '</div></div>';
    }

    var notice = '';
    if (st.err) notice += '<div class="ext-err" style="margin-bottom:10px">' + esc(st.err) + '</div>';
    if (st.msg) notice += '<div class="ext-ok" style="margin-bottom:10px">' + esc(st.msg) + '</div>';

    pg.innerHTML =
      '<div class="page-head" style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">' +
        '<div><h1>Quản lý &amp; Tính điểm KPI</h1><p>Thiết lập tiêu chí, quy tắc thưởng (% hoặc mốc điểm VNĐ), template theo phòng ban và chấm điểm hàng tháng.</p></div>' +
        '<div class="ext-kpi-row" style="margin:0">' +
          (!st.showSetup ? '<button type="button" id="kpi-show-setup" class="btn btn-soft">Hiện lộ trình</button>' : '') +
          '<button type="button" id="kpi-open-guide" class="btn btn-soft">? Hướng dẫn nhanh</button>' +
        '</div>' +
      '</div>' +
      '<div class="card card-pad">' +
        allWarn +
        setupBar +
        '<div class="ext-kpi-tabs">' + tabHtml + '</div>' +
        notice +
        '<div id="ext-kpi-body"></div>' +
      '</div>' +
      guideModal;

    var openGuideBtn = document.getElementById('kpi-open-guide');
    if (openGuideBtn) openGuideBtn.onclick = function () { st.showGuide = true; drawKpiWorkspace(); };
    var closeGuideBtn = document.getElementById('kpi-guide-close');
    if (closeGuideBtn) closeGuideBtn.onclick = function () { st.showGuide = false; drawKpiWorkspace(); };
    var guideBg = document.getElementById('kpi-guide-bg');
    if (guideBg) guideBg.onclick = function (ev) { if (ev.target === guideBg) { st.showGuide = false; drawKpiWorkspace(); } };
    var hideSetupBtn = document.getElementById('kpi-hide-setup');
    if (hideSetupBtn) hideSetupBtn.onclick = function () { st.showSetup = false; drawKpiWorkspace(); };
    var showSetupBtn = document.getElementById('kpi-show-setup');
    if (showSetupBtn) showSetupBtn.onclick = function () { st.showSetup = true; drawKpiWorkspace(); };
    pg.querySelectorAll('[data-kstep]').forEach(function (b) {
      b.onclick = function () {
        st.tab = b.getAttribute('data-kstep');
        st.err = ''; st.msg = '';
        loadTabData().then(drawKpiWorkspace);
      };
    });

    pg.querySelectorAll('[data-ktab]').forEach(function (b) {
      b.onclick = function () {
        st.tab = b.getAttribute('data-ktab');
        st.err = ''; st.msg = '';
        loadTabData().then(drawKpiWorkspace);
      };
    });

    var bd = document.getElementById('ext-kpi-body');
    if (!bd) return;
    if (st.tab === 'cham') renderChamTab(bd);
    else if (st.tab === 'bangke') renderBangKeTab(bd);
    else if (st.tab === 'baocao') renderBaoCaoTab(bd);
    else if (st.tab === 'kho') renderKhoTab(bd);
    else if (st.tab === 'quytac') renderQuyTacTab(bd);
    else if (st.tab === 'template') renderTemplateTab(bd);
  }

  // ---------- TAB 1: KHO TIEU CHI ----------
  function renderKhoTab(bd) {
    var canEdit = canPerm('kpi_kho');
    var e = st.editKho;
    var formHtml = '';
    var allNhoms = ['Chuyên môn', 'Kỷ luật', 'Vận hành', 'Đào tạo', 'Chất lượng', 'Chung'];
    var allBoPhans = ['Kế toán', 'CSKH', 'Kinh doanh', 'Giảng dạy', 'Hành chính - Nhân sự', 'Vận hành', 'Chung'];
    var nhomSeen = {};
    var bpSeen = {};
    allNhoms.forEach(function (x) { nhomSeen[x.toLowerCase()] = true; });
    allBoPhans.forEach(function (x) { bpSeen[x.toLowerCase()] = true; });
    var khoNhoms = [];
    var khoBps = [];
    (st.kho || []).forEach(function (it) {
      var n = String(it.nhom || '').trim();
      var bp = String(it.bo_phan || '').trim();
      if (n) {
        if (khoNhoms.indexOf(n) < 0) khoNhoms.push(n);
        if (!nhomSeen[n.toLowerCase()]) { nhomSeen[n.toLowerCase()] = true; allNhoms.push(n); }
      }
      if (bp) {
        if (khoBps.indexOf(bp) < 0) khoBps.push(bp);
        if (!bpSeen[bp.toLowerCase()]) { bpSeen[bp.toLowerCase()] = true; allBoPhans.push(bp); }
      }
    });

    if (canEdit && e) {
      var cf = e.cong_thuc || {};
      var isAuto = e.loai === 'auto';
      var isForm = e.nguon === 'form';
      var isCc = e.nguon === 'cham_cong';
      var isBk = !isForm && !isCc;
      var hTinh = normHuong(e.huong_tinh);
      var bacList = Array.isArray(cf.bac_list) && cf.bac_list.length
        ? cf.bac_list
        : [{ nguong: 0, diem: 100 }, { nguong: 1, diem: 80 }, { nguong: 2, diem: 50 }];
      var bacRowsHtml = bacList.map(function (b, bIdx) {
        return '<div class="ext-kpi-row kk-bac-row" style="margin-bottom:6px">' +
          '<input type="number" step="0.01" class="ext-kpi-inp kk-bac-ng" style="width:130px" placeholder="Ngưỡng (Mốc)" value="' + esc(b.nguong == null ? '' : b.nguong) + '">' +
          '<input type="number" step="0.5" class="ext-kpi-inp kk-bac-diem" style="width:120px" placeholder="Điểm (%)" value="' + esc(b.diem == null ? '' : b.diem) + '">' +
          '<button type="button" class="btn btn-soft kk-bac-del" data-bidx="' + bIdx + '">Xóa</button>' +
        '</div>';
      }).join('');
      var nhomDl = '<datalist id="kk-nhom-list">' + allNhoms.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>';
      var bpDl = '<datalist id="kk-bophan-list">' + allBoPhans.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>';
      var presetBar = !e.id
        ? '<div class="ext-kpi-row" style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:#fff;border:1px dashed var(--line,#cbd5e1)">' +
            '<span style="font-size:12px;font-weight:700;color:var(--muted,#64748b)">Mẫu nhanh theo cách tính:</span>' +
            '<button type="button" class="btn btn-soft" style="padding:4px 10px;font-size:12px" data-kpreset="tang">↑ Tăng (Doanh số)</button>' +
            '<button type="button" class="btn btn-soft" style="padding:4px 10px;font-size:12px" data-kpreset="giam_tt">↓ Giảm (Tuyến tính đảo)</button>' +
            '<button type="button" class="btn btn-soft" style="padding:4px 10px;font-size:12px" data-kpreset="giam_tru">↓ Giảm (Trừ điểm từ 100%)</button>' +
            '<button type="button" class="btn btn-soft" style="padding:4px 10px;font-size:12px" data-kpreset="dkd">✓ Đạt / Không đạt</button>' +
            '<button type="button" class="btn btn-soft" style="padding:4px 10px;font-size:12px" data-kpreset="bac">☷ Theo bậc / Mốc điểm</button>' +
            '<button type="button" class="btn btn-soft" style="padding:4px 10px;font-size:12px" data-kpreset="gv">★ Điểm giảng dạy (GV)</button>' +
          '</div>'
        : '';

      formHtml =
        '<div class="ext-kpi-box">' +
          '<h3 style="margin:0 0 10px;font-size:15px">' + (e.id ? 'Sửa tiêu chí' : 'Thêm tiêu chí mới') + '</h3>' +
          presetBar +
          nhomDl + bpDl +
          '<div class="ext-kpi-grid">' +
            '<div><label class="ext-kpi-lbl">Mã tiêu chí *</label><input id="kk-ma" class="ext-kpi-inp" style="width:100%" value="' + esc(e.ma || '') + '" placeholder="VD: KPI_HAI_LONG"></div>' +
            '<div><label class="ext-kpi-lbl">Tên tiêu chí *</label><input id="kk-ten" class="ext-kpi-inp" style="width:100%" value="' + esc(e.ten || '') + '" placeholder="VD: Chỉ số hài lòng khách hàng"></div>' +
            '<div><label class="ext-kpi-lbl">Bộ phận áp dụng</label><input id="kk-bophan" list="kk-bophan-list" class="ext-kpi-inp" style="width:100%" value="' + esc(e.bo_phan || '') + '" placeholder="Kế toán / CSKH / Giảng dạy..."></div>' +
            '<div><label class="ext-kpi-lbl">Tính chất (Nhóm)</label><input id="kk-nhom" list="kk-nhom-list" class="ext-kpi-inp" style="width:100%" value="' + esc(e.nhom || '') + '" placeholder="Chuyên môn / Kỷ luật..."></div>' +
            '<div><label class="ext-kpi-lbl">Đơn vị tính (trống = chấm %)' + tip('VD: điểm, buổi, lỗi, phút. Để trống nếu chấm trực tiếp theo %.') + '</label><input id="kk-donvi" class="ext-kpi-inp" style="width:100%" value="' + esc(e.don_vi || '') + '" placeholder="VD: lỗi, phút, điểm, lead"></div>' +
            '<div><label class="ext-kpi-lbl">Hướng tính KPI' + tip('Tăng: càng cao càng tốt. Giảm: càng thấp càng tốt (VD số lỗi). Đạt/KĐ: 100% hoặc 0%. Theo bậc: tra bảng mốc điểm.') + '</label><select id="kk-huong" class="ext-kpi-inp" style="width:100%">' +
              '<option value="tang"' + (hTinh === 'tang' ? ' selected' : '') + '>↑ Tăng (Càng cao càng tốt)</option>' +
              '<option value="giam"' + (hTinh === 'giam' ? ' selected' : '') + '>↓ Giảm (Càng thấp càng tốt)</option>' +
              '<option value="dat_khong_dat"' + (hTinh === 'dat_khong_dat' ? ' selected' : '') + '>✓ Đạt / Không đạt (Ngưỡng)</option>' +
              '<option value="bac"' + (hTinh === 'bac' ? ' selected' : '') + '>☷ Theo bậc / Mốc điểm</option>' +
            '</select></div>' +
            '<div><label class="ext-kpi-lbl">Trần vượt (để trống = không giới hạn)' + tip('Giới hạn tối đa điểm/% đạt của tiêu chí này. Để trống nếu muốn cộng không giới hạn (khuyên dùng cho điểm giáo viên).') + '</label><input id="kk-tran" type="number" class="ext-kpi-inp" style="width:100%" value="' + esc(e.tran_vuot == null ? '' : e.tran_vuot) + '" placeholder="VD: 150 (trống = không chặn)"></div>' +
            '<div><label class="ext-kpi-lbl">Phân loại tác động lương' + tip('Tính lương: cộng vào tổng điểm KPI để tính thưởng. Chỉ đo đếm: chỉ hiện ở báo cáo tham khảo, không cộng tổng.') + '</label><select id="kk-tdl" class="ext-kpi-inp" style="width:100%">' +
              '<option value="1"' + (e.tac_dong_luong !== 0 ? ' selected' : '') + '>Tác động bảng tính lương</option>' +
              '<option value="0"' + (e.tac_dong_luong === 0 ? ' selected' : '') + '>Không tính lương (Chỉ đo đếm / Tham khảo)</option>' +
            '</select></div>' +
            '<div><label class="ext-kpi-lbl">Loại tiêu chí</label><select id="kk-loai" class="ext-kpi-inp" style="width:100%">' +
              '<option value="manual"' + (!isAuto ? ' selected' : '') + '>Tự nhập (Nhân viên / Quản lý)</option>' +
              '<option value="auto"' + (isAuto ? ' selected' : '') + '>Hệ thống tự tính</option>' +
            '</select></div>' +
            '<div id="kk-nguon-wrap" style="' + (isAuto ? '' : 'display:none') + '"><label class="ext-kpi-lbl">Nguồn dữ liệu</label><select id="kk-nguon" class="ext-kpi-inp" style="width:100%">' +
              '<option value="bang_ke"' + (isBk ? ' selected' : '') + '>Bảng kê dữ liệu ngoài (Rating/Doanh số...)</option>' +
              '<option value="cham_cong"' + (isCc ? ' selected' : '') + '>Chấm công nội bộ (Đi muộn/Vắng)</option>' +
              '<option value="form"' + (isForm ? ' selected' : '') + '>Từ Form báo cáo KPI (Public / NV)</option>' +
            '</select></div>' +
          '</div>' +
          '<div id="kk-dir-tang-hint" style="margin-top:8px;font-size:12px;color:var(--muted,#64748b);' + (hTinh === 'tang' ? '' : 'display:none') + '">' +
            '<b>Cách tính ↑ Tăng:</b> Điểm (%) = (Thực đạt ÷ Mục tiêu) × 100%, chặn trên theo Trần vượt. Nếu không giao Mục tiêu (hoặc ĐVT trống), nhập trực tiếp %/điểm.' +
          '</div>' +
          '<div id="kk-dir-giam" class="ext-kpi-box" style="margin-top:10px;background:#fff;' + (hTinh === 'giam' ? '' : 'display:none') + '">' +
            '<div style="font-size:12px;color:var(--muted,#64748b);margin-bottom:8px"><b>Cách tính ↓ Giảm:</b> Dùng cho chỉ số càng nhỏ càng tốt (số lỗi, thời gian phản hồi, tỉ lệ hủy...). Nếu mục tiêu = 0 lỗi, chọn <b>Trừ điểm từ gốc</b>.</div>' +
            '<div class="ext-kpi-grid">' +
              '<div><label class="ext-kpi-lbl">Công thức tính giảm</label><select id="kk-giam-kieu" class="ext-kpi-inp" style="width:100%">' +
                '<option value="tuyen_tinh"' + ((cf.giam_kieu || 'tuyen_tinh') === 'tuyen_tinh' ? ' selected' : '') + '>Tuyến tính đảo: 100% + (Mục tiêu - Thực đạt)/Mục tiêu</option>' +
                '<option value="nghich_dao"' + (cf.giam_kieu === 'nghich_dao' ? ' selected' : '') + '>Tỉ lệ nghịch: Mục tiêu / Thực đạt × 100%</option>' +
                '<option value="tru_diem"' + (cf.giam_kieu === 'tru_diem' ? ' selected' : '') + '>Trừ điểm từ gốc (dùng khi Mục tiêu = 0 lỗi)</option>' +
              '</select></div>' +
              '<div id="kk-giam-tru-wrap" style="' + (cf.giam_kieu === 'tru_diem' ? '' : 'display:none') + '"><label class="ext-kpi-lbl">Điểm gốc (%)</label><input id="kk-giam-goc" type="number" step="0.5" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.diem_goc == null ? '100' : cf.diem_goc) + '"></div>' +
              '<div id="kk-giam-tru2-wrap" style="' + (cf.giam_kieu === 'tru_diem' ? '' : 'display:none') + '"><label class="ext-kpi-lbl">Trừ mỗi đơn vị (%)</label><input id="kk-giam-tru" type="number" step="0.5" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.tru_moi_don_vi == null ? '10' : cf.tru_moi_don_vi) + '"></div>' +
            '</div>' +
          '</div>' +
          '<div id="kk-dir-dkd" class="ext-kpi-box" style="margin-top:10px;background:#fff;' + (hTinh === 'dat_khong_dat' ? '' : 'display:none') + '">' +
            '<div style="font-size:12px;color:var(--muted,#64748b);margin-bottom:8px"><b>Cách tính ✓ Đạt / Không đạt:</b> So sánh Thực đạt với Mục tiêu (VD: nộp báo cáo trước ngày 5 → đặt Mục tiêu = 5, điều kiện <code>&lt;=</code>). Đạt nhận điểm Đạt, ngược lại nhận điểm Không đạt.</div>' +
            '<div class="ext-kpi-grid">' +
              '<div><label class="ext-kpi-lbl">Điều kiện Đạt (so với Mục tiêu)</label><select id="kk-dkd-kieu" class="ext-kpi-inp" style="width:100%">' +
                '<option value="ge"' + ((cf.dkd_kieu || 'ge') === 'ge' ? ' selected' : '') + '>Thực đạt &gt;= Mục tiêu</option>' +
                '<option value="le"' + (cf.dkd_kieu === 'le' ? ' selected' : '') + '>Thực đạt &lt;= Mục tiêu (VD: &lt;= 0 lỗi)</option>' +
                '<option value="eq"' + (cf.dkd_kieu === 'eq' ? ' selected' : '') + '>Thực đạt = Mục tiêu</option>' +
              '</select></div>' +
              '<div><label class="ext-kpi-lbl">Điểm khi Đạt (%)</label><input id="kk-dkd-dat" type="number" step="0.5" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.diem_dat == null ? '100' : cf.diem_dat) + '"></div>' +
              '<div><label class="ext-kpi-lbl">Điểm Không đạt (%)</label><input id="kk-dkd-kdat" type="number" step="0.5" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.diem_khong_dat == null ? '0' : cf.diem_khong_dat) + '"></div>' +
            '</div>' +
          '</div>' +
          '<div id="kk-dir-bac" class="ext-kpi-box" style="margin-top:10px;background:#fff;' + (hTinh === 'bac' ? '' : 'display:none') + '">' +
            '<div style="font-size:12px;color:var(--muted,#64748b);margin-bottom:8px"><b>Cách tính ☷ Theo bậc:</b> Khai báo các mốc ngưỡng &amp; điểm % tương ứng (không cần đặt Mục tiêu). VD chiều giảm: <code>&lt;= 0</code> → 100%, <code>&lt;= 1</code> → 80%, <code>&lt;= 2</code> → 50%.</div>' +
            '<div class="ext-kpi-row" style="justify-content:space-between;margin-bottom:8px">' +
              '<div style="min-width:240px"><label class="ext-kpi-lbl">Chiều xét bậc</label><select id="kk-bac-chieu" class="ext-kpi-inp" style="width:100%">' +
                '<option value="tang"' + ((cf.bac_chieu || 'tang') === 'tang' ? ' selected' : '') + '>Số càng cao càng tốt (Thực đạt &gt;= Ngưỡng)</option>' +
                '<option value="giam"' + (cf.bac_chieu === 'giam' ? ' selected' : '') + '>Số càng thấp càng tốt (Thực đạt &lt;= Ngưỡng)</option>' +
              '</select></div>' +
              '<button type="button" id="kk-bac-add" class="btn btn-soft">+ Thêm bậc</button>' +
            '</div>' +
            '<div id="kk-bac-rows">' + bacRowsHtml + '</div>' +
          '</div>' +
          '<div id="kk-form-cfg" class="ext-kpi-grid" style="margin-top:10px;' + (isAuto && isForm ? '' : 'display:none') + '">' +
            '<div><label class="ext-kpi-lbl">Form báo cáo liên kết *</label><select id="kk-fid" class="ext-kpi-inp" style="width:100%">' +
              '<option value="">-- Chọn Form --</option>' +
              (st.formsList || []).map(function (fm) {
                return '<option value="' + esc(fm.id) + '"' + (cf.form_id === fm.id ? ' selected' : '') + '>' + esc(fm.ten + ' (' + fm.ma + ')') + '</option>';
              }).join('') +
            '</select></div>' +
            '<div><label class="ext-kpi-lbl">Tổng hợp từ bản ghi</label><select id="kk-fmode" class="ext-kpi-inp" style="width:100%">' +
              '<option value="avg"' + (cf.che_do_tinh === 'avg' ? ' selected' : '') + '>Trung bình cộng (AVG)</option>' +
              '<option value="sum"' + (cf.che_do_tinh === 'sum' ? ' selected' : '') + '>Tổng (SUM)</option>' +
              '<option value="max"' + (cf.che_do_tinh === 'max' ? ' selected' : '') + '>Cao nhất (MAX)</option>' +
              '<option value="min"' + (cf.che_do_tinh === 'min' ? ' selected' : '') + '>Thấp nhất (MIN)</option>' +
              '<option value="count"' + (cf.che_do_tinh === 'count' ? ' selected' : '') + '>Đếm lượt (COUNT)</option>' +
              '<option value="pct_target"' + (cf.che_do_tinh === 'pct_target' ? ' selected' : '') + '>% so với Mục tiêu</option>' +
            '</select></div>' +
            '<div><label class="ext-kpi-lbl">Mức chuẩn (=100%, trống = giữ nguyên)' + tip('Nhập số để quy đổi ra % (VD: 5 sao = 100%). Để trống nếu muốn giữ nguyên số điểm cộng dồn.') + '</label><input id="kk-fchuan" type="number" step="0.01" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.muc_chuan == null ? '' : cf.muc_chuan) + '" placeholder="VD: 5 (trống = giữ nguyên điểm)"></div>' +
          '</div>' +
          '<div id="kk-bk-cfg" class="ext-kpi-grid" style="margin-top:10px;' + (isAuto && isBk ? '' : 'display:none') + '">' +
            '<div><label class="ext-kpi-lbl">Mã chỉ số bảng kê *</label><input id="kk-mcs" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.ma_chi_so || '') + '" placeholder="VD: rating_kh"></div>' +
            '<div><label class="ext-kpi-lbl">Hàm tổng hợp</label><select id="kk-ham" class="ext-kpi-inp" style="width:100%">' +
              '<option value="avg"' + (cf.ham === 'avg' ? ' selected' : '') + '>Trung bình (AVG)</option>' +
              '<option value="sum"' + (cf.ham === 'sum' ? ' selected' : '') + '>Tổng (SUM)</option>' +
              '<option value="count"' + (cf.ham === 'count' ? ' selected' : '') + '>Đếm lượt (COUNT)</option>' +
              '<option value="pct_ge"' + (cf.ham === 'pct_ge' ? ' selected' : '') + '>Tỉ lệ % đạt ngưỡng (>=)</option>' +
            '</select></div>' +
            '<div><label class="ext-kpi-lbl">Mức chuẩn (=100%, trống = giữ nguyên)' + tip('Nhập số để quy đổi ra % (VD: 4.5 = 100%). Để trống nếu muốn giữ nguyên tổng điểm từ bảng kê.') + '</label><input id="kk-chuan" type="number" step="0.01" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.muc_chuan == null ? '' : cf.muc_chuan) + '" placeholder="VD: 4.5 (trống = giữ nguyên điểm)"></div>' +
            '<div><label class="ext-kpi-lbl">Ngưỡng đạt (cho pct_ge)</label><input id="kk-ngdat" type="number" step="0.01" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.nguong_dat == null ? '4' : cf.nguong_dat) + '"></div>' +
          '</div>' +
          '<div id="kk-cc-cfg" class="ext-kpi-grid" style="margin-top:10px;' + (isAuto && isCc ? '' : 'display:none') + '">' +
            '<div><label class="ext-kpi-lbl">Điểm gốc (%)</label><input id="kk-cc-goc" type="number" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.diem_goc == null ? '100' : cf.diem_goc) + '"></div>' +
            '<div><label class="ext-kpi-lbl">Trừ mỗi lần đi muộn</label><input id="kk-cc-muon" type="number" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.tru_di_muon == null ? '2' : cf.tru_di_muon) + '"></div>' +
            '<div><label class="ext-kpi-lbl">Trừ mỗi lần về sớm</label><input id="kk-cc-som" type="number" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.tru_ve_som == null ? '2' : cf.tru_ve_som) + '"></div>' +
            '<div><label class="ext-kpi-lbl">Trừ mỗi ngày vắng KP</label><input id="kk-cc-vang" type="number" class="ext-kpi-inp" style="width:100%" value="' + esc(cf.tru_vang_khong_phep == null ? '10' : cf.tru_vang_khong_phep) + '"></div>' +
          '</div>' +
          '<div style="margin-top:10px"><label class="ext-kpi-lbl">Mô tả</label><input id="kk-mota" class="ext-kpi-inp" style="width:100%" value="' + esc(e.mo_ta || '') + '"></div>' +
          '<div class="ext-acts">' +
            '<button type="button" id="kk-cancel" class="btn btn-soft">Hủy</button>' +
            '<button type="button" id="kk-save" class="btn btn-pri">Lưu tiêu chí</button>' +
          '</div>' +
        '</div>';
    }

    var khoQNorm = (st.khoQ || '').trim().toLowerCase();
    var khoList = (st.kho || []).filter(function (it) {
      if (st.khoBoPhan && String(it.bo_phan || '').trim() !== st.khoBoPhan) return false;
      if (st.khoNhom && String(it.nhom || '').trim() !== st.khoNhom) return false;
      if (st.khoHuong && normHuong(it.huong_tinh) !== st.khoHuong) return false;
      if (st.khoLoai && it.loai !== st.khoLoai) return false;
      if (khoQNorm && (String(it.ma + ' ' + it.ten + ' ' + (it.nhom || '') + ' ' + (it.bo_phan || '')).toLowerCase().indexOf(khoQNorm) < 0)) return false;
      return true;
    });

    var rowsHtml = khoList.map(function (it) {
      var badge = it.loai === 'auto'
        ? '<span class="ext-kpi-badge ext-kb-auto">Tự tính (' + esc(it.nguon) + ')</span>'
        : '<span class="ext-kpi-badge ext-kb-man">Tự nhập</span>';
      var stBadge = it.active
        ? '<span class="ext-kpi-badge ext-kb-on">Đang dùng</span>'
        : '<span class="ext-kpi-badge ext-kb-off">Đã tắt</span>';
      var tdlBadge = it.tac_dong_luong === 0
        ? '<span class="ext-kpi-badge ext-kb-off" style="margin-left:4px">Chỉ đo đếm</span>'
        : '<span class="ext-kpi-badge ext-kb-on" style="margin-left:4px">Tính lương</span>';
      var hBadge = '<span class="ext-kpi-badge ext-kb-man" style="margin-left:4px">' + esc(huongLabel(it.huong_tinh)) + '</span>';
      var metaParts = [];
      if (it.bo_phan) metaParts.push('BP: ' + esc(it.bo_phan));
      if (it.nhom) metaParts.push('TC: ' + esc(it.nhom));
      if (it.don_vi) metaParts.push('ĐVT: ' + esc(it.don_vi));
      return '<tr>' +
        '<td><b>' + esc(it.ma) + '</b></td>' +
        '<td>' + esc(it.ten) + (metaParts.length ? '<div class="ext-req-meta">' + metaParts.join(' · ') + '</div>' : '') + '</td>' +
        '<td>' + badge + hBadge + tdlBadge + '</td>' +
        '<td>' + (it.tran_vuot == null ? 'Không giới hạn' : esc(it.tran_vuot) + '%') + '</td>' +
        '<td>' + stBadge + '</td>' +
        '<td>' + (canEdit ? '<button type="button" class="btn btn-soft" data-kedit="' + esc(it.id) + '">Sửa</button> ' +
          '<button type="button" class="btn btn-soft" data-ktog="' + esc(it.id) + '" data-act="' + (it.active ? '0' : '1') + '">' + (it.active ? 'Tắt' : 'Bật') + '</button> ' +
          '<button type="button" class="btn btn-soft" data-kdel="' + esc(it.id) + '">Xóa</button>' : '') + '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="6" style="color:var(--muted)">Không có tiêu chí nào phù hợp.</td></tr>';

    var bpFltOpts = '<option value="">-- Tất cả bộ phận --</option>' + khoBps.map(function (b) {
      return '<option value="' + esc(b) + '"' + (st.khoBoPhan === b ? ' selected' : '') + '>' + esc(b) + '</option>';
    }).join('');
    var nhomFltOpts = '<option value="">-- Tất cả tính chất --</option>' + khoNhoms.map(function (n) {
      return '<option value="' + esc(n) + '"' + (st.khoNhom === n ? ' selected' : '') + '>' + esc(n) + '</option>';
    }).join('');

    var khoBar = '<div class="ext-kpi-row" style="justify-content:space-between;margin-bottom:10px">' +
      '<div class="ext-kpi-row" style="margin:0">' +
        '<input id="kk-flt-q" class="ext-kpi-inp" style="width:190px" placeholder="Tìm mã, tên, nhóm, BP..." value="' + esc(st.khoQ || '') + '">' +
        '<select id="kk-flt-bophan" class="ext-kpi-inp">' + bpFltOpts + '</select>' +
        '<select id="kk-flt-nhom" class="ext-kpi-inp">' + nhomFltOpts + '</select>' +
        '<select id="kk-flt-huong" class="ext-kpi-inp">' +
          '<option value="">-- Tất cả hướng --</option>' +
          '<option value="tang"' + (st.khoHuong === 'tang' ? ' selected' : '') + '>↑ Tăng</option>' +
          '<option value="giam"' + (st.khoHuong === 'giam' ? ' selected' : '') + '>↓ Giảm</option>' +
          '<option value="dat_khong_dat"' + (st.khoHuong === 'dat_khong_dat' ? ' selected' : '') + '>✓ Đạt/KĐ</option>' +
          '<option value="bac"' + (st.khoHuong === 'bac' ? ' selected' : '') + '>☷ Theo bậc</option>' +
        '</select>' +
        '<select id="kk-flt-loai" class="ext-kpi-inp">' +
          '<option value="">-- Tất cả loại --</option>' +
          '<option value="manual"' + (st.khoLoai === 'manual' ? ' selected' : '') + '>Tự nhập</option>' +
          '<option value="auto"' + (st.khoLoai === 'auto' ? ' selected' : '') + '>Hệ thống tự tính</option>' +
        '</select>' +
      '</div>' +
      (canEdit && !e ? '<div class="ext-kpi-row" style="margin:0"><button type="button" id="kk-add-gv" class="btn btn-soft">+ Mẫu Giáo viên (Điểm dạy)</button><button type="button" id="kk-add" class="btn btn-pri">+ Thêm tiêu chí KPI</button></div>' : '') +
    '</div>';

    var khoBodyHtml = khoList.length
      ? '<div class="ext-kpi-tbl-wrap"><table class="ext-tbl"><thead><tr><th>Mã</th><th>Tên tiêu chí</th><th>Loại</th><th>Trần vượt</th><th>Trạng thái</th><th></th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>'
      : '<div class="ext-kpi-empty"><div><b>Chưa có tiêu chí KPI nào phù hợp</b></div><div style="font-size:13px;margin:4px 0 10px">Bước 1: Tạo các tiêu chí đánh giá (hoặc dùng nhanh mẫu Điểm giảng dạy cho đội giáo viên).</div>' +
        (canEdit && !e ? '<button type="button" id="kk-empty-gv" class="btn btn-soft" style="margin-right:6px">+ Mẫu Giáo viên</button><button type="button" id="kk-empty-add" class="btn btn-pri">+ Thêm tiêu chí đầu tiên</button>' : '') + '</div>';

    bd.innerHTML = khoBar + formHtml + khoBodyHtml;

    var kkFltQ = document.getElementById('kk-flt-q');
    if (kkFltQ) kkFltQ.oninput = function () {
      var pos = kkFltQ.selectionStart;
      st.khoQ = kkFltQ.value;
      drawKpiWorkspace();
      var el2 = document.getElementById('kk-flt-q');
      if (el2) { el2.focus(); try { el2.setSelectionRange(pos, pos); } catch (ex) {} }
    };
    var kkFltBp = document.getElementById('kk-flt-bophan');
    if (kkFltBp) kkFltBp.onchange = function () { st.khoBoPhan = kkFltBp.value; drawKpiWorkspace(); };
    var kkFltNhom = document.getElementById('kk-flt-nhom');
    if (kkFltNhom) kkFltNhom.onchange = function () { st.khoNhom = kkFltNhom.value; drawKpiWorkspace(); };
    var kkFltHuong = document.getElementById('kk-flt-huong');
    if (kkFltHuong) kkFltHuong.onchange = function () { st.khoHuong = kkFltHuong.value; drawKpiWorkspace(); };
    var kkFltLoai = document.getElementById('kk-flt-loai');
    if (kkFltLoai) kkFltLoai.onchange = function () { st.khoLoai = kkFltLoai.value; drawKpiWorkspace(); };

    var khoPresets = {
      tang: {
        ma: 'KPI_DOANH_SO',
        ten: 'Doanh số hoàn thành',
        bo_phan: 'Kinh doanh',
        nhom: 'Chuyên môn',
        don_vi: 'triệu',
        huong_tinh: 'tang',
        loai: 'manual',
        nguon: 'bang_ke',
        tac_dong_luong: 1,
        tran_vuot: 150,
        mo_ta: 'Tính theo tỉ lệ (Thực đạt / Mục tiêu) × 100%, tối đa 150%.',
        cong_thuc: {}
      },
      giam_tt: {
        ma: 'KPI_PHAN_HOI_CSKH',
        ten: 'Thời gian phản hồi khách hàng TB',
        bo_phan: 'CSKH',
        nhom: 'Chất lượng',
        don_vi: 'phút',
        huong_tinh: 'giam',
        loai: 'manual',
        nguon: 'bang_ke',
        tac_dong_luong: 1,
        tran_vuot: 120,
        mo_ta: 'Càng nhanh càng tốt. VD mục tiêu 15 phút = 100%, nhanh hơn được cộng thêm (trần 120%).',
        cong_thuc: { giam_kieu: 'tuyen_tinh' }
      },
      giam_tru: {
        ma: 'KPI_LOI_KE_TOAN',
        ten: 'Số lỗi hạch toán / chứng từ',
        bo_phan: 'Kế toán',
        nhom: 'Kỷ luật',
        don_vi: 'lỗi',
        huong_tinh: 'giam',
        loai: 'manual',
        nguon: 'bang_ke',
        tac_dong_luong: 1,
        tran_vuot: 100,
        mo_ta: '0 lỗi = 100%, mỗi lỗi trừ 20% (đặt Mục tiêu = 0 trong Template).',
        cong_thuc: { giam_kieu: 'tru_diem', diem_goc: 100, tru_moi_don_vi: 20 }
      },
      dkd: {
        ma: 'KPI_NOP_BAO_CAO',
        ten: 'Nộp báo cáo tài chính đúng hạn',
        bo_phan: 'Kế toán',
        nhom: 'Kỷ luật',
        don_vi: 'ngày',
        huong_tinh: 'dat_khong_dat',
        loai: 'manual',
        nguon: 'bang_ke',
        tac_dong_luong: 1,
        tran_vuot: 100,
        mo_ta: 'Nộp trước/đúng ngày mục tiêu (VD <= 5) đạt 100%, trễ đạt 0%.',
        cong_thuc: { dkd_kieu: 'le', diem_dat: 100, diem_khong_dat: 0 }
      },
      bac: {
        ma: 'KPI_KHIEU_NAI_CSKH',
        ten: 'Số ca khiếu nại phát sinh',
        bo_phan: 'CSKH',
        nhom: 'Chất lượng',
        don_vi: 'ca',
        huong_tinh: 'bac',
        loai: 'manual',
        nguon: 'bang_ke',
        tac_dong_luong: 1,
        tran_vuot: 100,
        mo_ta: 'Chấm theo bậc: 0 ca = 100%, <=1 ca = 80%, <=2 ca = 50%, >=3 ca = 0%.',
        cong_thuc: {
          bac_chieu: 'giam',
          bac_list: [
            { nguong: 0, diem: 100 },
            { nguong: 1, diem: 80 },
            { nguong: 2, diem: 50 },
            { nguong: 3, diem: 0 }
          ]
        }
      },
      gv: {
        ma: 'KPI_GIANG_DAY',
        ten: 'Điểm đóng góp giảng dạy',
        bo_phan: 'Giảng dạy',
        nhom: 'Giảng dạy',
        don_vi: 'điểm',
        huong_tinh: 'tang',
        loai: 'auto',
        nguon: 'bang_ke',
        tac_dong_luong: 1,
        tran_vuot: null,
        mo_ta: 'Tổng điểm các buổi dạy trong tháng (giữ nguyên số điểm, không quy đổi %).',
        cong_thuc: { ma_chi_so: 'diem_giang_day', ham: 'sum', muc_chuan: null, nguong_dat: 0 }
      }
    };
    bd.querySelectorAll('[data-kpreset]').forEach(function (b) {
      b.onclick = function () {
        var key = b.getAttribute('data-kpreset');
        var p = khoPresets[key];
        if (!p) return;
        st.editKho = JSON.parse(JSON.stringify(p));
        drawKpiWorkspace();
      };
    });

    var addBtn = document.getElementById('kk-add') || document.getElementById('kk-empty-add');
    if (addBtn) addBtn.onclick = function () { st.editKho = { loai: 'manual', nguon: 'bang_ke', huong_tinh: 'tang', cong_thuc: {} }; drawKpiWorkspace(); };
    var addGvBtn = document.getElementById('kk-add-gv') || document.getElementById('kk-empty-gv');
    if (addGvBtn) addGvBtn.onclick = function () {
      st.editKho = JSON.parse(JSON.stringify(khoPresets.gv));
      drawKpiWorkspace();
    };

    var loaiSel = document.getElementById('kk-loai');
    var nguonSel = document.getElementById('kk-nguon');
    var huongSel = document.getElementById('kk-huong');
    var giamKieuSel = document.getElementById('kk-giam-kieu');
    function syncAutoVis() {
      var isA = loaiSel && loaiSel.value === 'auto';
      var nv = nguonSel ? nguonSel.value : 'bang_ke';
      var hv = huongSel ? huongSel.value : 'tang';
      var gkv = giamKieuSel ? giamKieuSel.value : 'tuyen_tinh';
      var nw = document.getElementById('kk-nguon-wrap');
      var bk = document.getElementById('kk-bk-cfg');
      var cc = document.getElementById('kk-cc-cfg');
      var fm = document.getElementById('kk-form-cfg');
      var th = document.getElementById('kk-dir-tang-hint');
      var dg = document.getElementById('kk-dir-giam');
      var dd = document.getElementById('kk-dir-dkd');
      var db = document.getElementById('kk-dir-bac');
      var gtw1 = document.getElementById('kk-giam-tru-wrap');
      var gtw2 = document.getElementById('kk-giam-tru2-wrap');
      if (nw) nw.style.display = isA ? '' : 'none';
      if (bk) bk.style.display = (isA && nv === 'bang_ke') ? '' : 'none';
      if (cc) cc.style.display = (isA && nv === 'cham_cong') ? '' : 'none';
      if (fm) fm.style.display = (isA && nv === 'form') ? '' : 'none';
      if (th) th.style.display = hv === 'tang' ? '' : 'none';
      if (dg) dg.style.display = hv === 'giam' ? '' : 'none';
      if (dd) dd.style.display = hv === 'dat_khong_dat' ? '' : 'none';
      if (db) db.style.display = hv === 'bac' ? '' : 'none';
      if (gtw1) gtw1.style.display = gkv === 'tru_diem' ? '' : 'none';
      if (gtw2) gtw2.style.display = gkv === 'tru_diem' ? '' : 'none';
    }
    if (loaiSel) loaiSel.onchange = syncAutoVis;
    if (nguonSel) nguonSel.onchange = syncAutoVis;
    if (huongSel) huongSel.onchange = syncAutoVis;
    if (giamKieuSel) giamKieuSel.onchange = syncAutoVis;

    function bindBacDel() {
      bd.querySelectorAll('.kk-bac-del').forEach(function (btn) {
        btn.onclick = function () {
          var row = btn.parentNode;
          if (row && row.parentNode) row.parentNode.removeChild(row);
        };
      });
    }
    bindBacDel();
    var bacAddBtn = document.getElementById('kk-bac-add');
    if (bacAddBtn) bacAddBtn.onclick = function () {
      var wrap = document.getElementById('kk-bac-rows');
      if (!wrap) return;
      var div = document.createElement('div');
      div.className = 'ext-kpi-row kk-bac-row';
      div.style.marginBottom = '6px';
      div.innerHTML = '<input type="number" step="0.01" class="ext-kpi-inp kk-bac-ng" style="width:130px" placeholder="Ngưỡng (Mốc)" value="">' +
        '<input type="number" step="0.5" class="ext-kpi-inp kk-bac-diem" style="width:120px" placeholder="Điểm (%)" value="100">' +
        '<button type="button" class="btn btn-soft kk-bac-del">Xóa</button>';
      wrap.appendChild(div);
      bindBacDel();
    };

    var cancelBtn = document.getElementById('kk-cancel');
    if (cancelBtn) cancelBtn.onclick = function () { st.editKho = null; drawKpiWorkspace(); };

    var saveBtn = document.getElementById('kk-save');
    if (saveBtn) {
      saveBtn.onclick = function () {
        var loai = loaiSel.value;
        var nguon = nguonSel ? nguonSel.value : 'bang_ke';
        var congThuc = {};
        if (loai === 'auto' && nguon === 'bang_ke') {
          var chEl = document.getElementById('kk-chuan');
          congThuc = {
            ma_chi_so: document.getElementById('kk-mcs').value,
            ham: document.getElementById('kk-ham').value,
            muc_chuan: (chEl && chEl.value !== '') ? Number(chEl.value) : null,
            nguong_dat: Number(document.getElementById('kk-ngdat').value || 0)
          };
        } else if (loai === 'auto' && nguon === 'form') {
          var fcEl = document.getElementById('kk-fchuan');
          congThuc = {
            form_id: document.getElementById('kk-fid').value,
            che_do_tinh: document.getElementById('kk-fmode').value,
            muc_chuan: fcEl && fcEl.value !== '' ? Number(fcEl.value) : null
          };
        } else if (loai === 'auto') {
          congThuc = {
            diem_goc: Number(document.getElementById('kk-cc-goc').value || 100),
            tru_di_muon: Number(document.getElementById('kk-cc-muon').value || 0),
            tru_ve_som: Number(document.getElementById('kk-cc-som').value || 0),
            tru_vang_khong_phep: Number(document.getElementById('kk-cc-vang').value || 0),
            min_diem: 0
          };
        }
        var huongVal = huongSel ? huongSel.value : 'tang';
        if (huongVal === 'giam') {
          congThuc.giam_kieu = giamKieuSel ? giamKieuSel.value : 'tuyen_tinh';
          congThuc.diem_goc = Number((document.getElementById('kk-giam-goc') || {}).value || 100);
          congThuc.tru_moi_don_vi = Number((document.getElementById('kk-giam-tru') || {}).value || 10);
        } else if (huongVal === 'dat_khong_dat') {
          congThuc.dkd_kieu = (document.getElementById('kk-dkd-kieu') || {}).value || 'ge';
          congThuc.diem_dat = Number((document.getElementById('kk-dkd-dat') || {}).value || 100);
          congThuc.diem_khong_dat = Number((document.getElementById('kk-dkd-kdat') || {}).value || 0);
        } else if (huongVal === 'bac') {
          congThuc.bac_chieu = (document.getElementById('kk-bac-chieu') || {}).value || 'tang';
          var bList = [];
          bd.querySelectorAll('.kk-bac-row').forEach(function (row) {
            var ngEl = row.querySelector('.kk-bac-ng');
            var dmEl = row.querySelector('.kk-bac-diem');
            if (ngEl && ngEl.value !== '') {
              bList.push({ nguong: Number(ngEl.value), diem: Number(dmEl ? dmEl.value : 0) });
            }
          });
          congThuc.bac_list = bList;
        }
        api('/api/ext/kpi/kho/save', {
          method: 'POST',
          body: {
            id: e.id || '',
            uid: st.uid,
            ma: document.getElementById('kk-ma').value,
            ten: document.getElementById('kk-ten').value,
            bo_phan: document.getElementById('kk-bophan').value,
            nhom: document.getElementById('kk-nhom').value,
            huong_tinh: huongVal,
            don_vi: document.getElementById('kk-donvi').value,
            tran_vuot: document.getElementById('kk-tran').value,
            tac_dong_luong: document.getElementById('kk-tdl') ? Number(document.getElementById('kk-tdl').value) : 1,
            mo_ta: document.getElementById('kk-mota').value,
            loai: loai,
            nguon: nguon,
            cong_thuc: congThuc
          }
        }).then(function (r) {
          if (!r || !r.ok) { st.err = (r && r.error) || 'Lưu thất bại'; st.msg = ''; drawKpiWorkspace(); return; }
          st.err = ''; st.msg = 'Đã lưu tiêu chí KPI.'; st.editKho = null;
          loadTabData().then(drawKpiWorkspace);
        });
      };
    }

    bd.querySelectorAll('[data-kedit]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-kedit');
        for (var i = 0; i < st.kho.length; i++) {
          if (st.kho[i].id === id) { st.editKho = JSON.parse(JSON.stringify(st.kho[i])); break; }
        }
        drawKpiWorkspace();
      };
    });
    bd.querySelectorAll('[data-ktog]').forEach(function (b) {
      b.onclick = function () {
        api('/api/ext/kpi/kho/toggle', {
          method: 'POST',
          body: { uid: st.uid, id: b.getAttribute('data-ktog'), active: b.getAttribute('data-act') === '1' }
        }).then(function () { loadTabData().then(drawKpiWorkspace); });
      };
    });
    bd.querySelectorAll('[data-kdel]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('Xóa tiêu chí này khỏi kho?')) return;
        api('/api/ext/kpi/kho/delete', {
          method: 'POST',
          body: { uid: st.uid, id: b.getAttribute('data-kdel') }
        }).then(function (r) {
          if (!r || !r.ok) { st.err = (r && r.error) || 'Không xóa được'; st.msg = ''; drawKpiWorkspace(); return; }
          st.err = ''; st.msg = 'Đã xóa tiêu chí KPI.';
          loadTabData().then(drawKpiWorkspace);
        });
      };
    });
  }

  // ---------- TAB 2: QUY TAC XEP LOAI & THUONG ----------
  function defaultQuyTac() {
    return {
      ten: '',
      xep_loai: [
        { hang: 'A', ten: 'Xuất sắc', tu: 95 },
        { hang: 'B', ten: 'Tốt', tu: 80 },
        { hang: 'C', ten: 'Đạt', tu: 60 },
        { hang: 'D', ten: 'Cần cải thiện', tu: 0 }
      ],
      phuong_phap_thuong: 'tuyen_tinh',
      nhan_ty_le_cong: false,
      lam_tron: 1000,
      thuong: {
        tran_thuong: 150,
        doan: [
          { tu: 0, den: 60, kieu: 'co_dinh', gia_tri: 0 },
          { tu: 60, den: 95, kieu: 'bang_diem' },
          { tu: 95, den: 95, kieu: 'co_dinh', gia_tri: 100 },
          { tu: 95, den: null, kieu: 'vuot_nguong', goc: 100, moc: 95, he_so: 1 }
        ]
      }
    };
  }

  function renderQuyTacTab(bd) {
    var canEdit = canPerm('kpi_template');
    var e = st.editQt;
    var formHtml = '';
    if (canEdit && e) {
      var gradesHtml = (e.xep_loai || []).map(function (g, idx) {
        return '<div class="ext-kpi-row">' +
          '<input class="ext-kpi-inp qt-g-hang" style="width:70px" placeholder="Hạng" value="' + esc(g.hang) + '">' +
          '<input class="ext-kpi-inp qt-g-ten" style="width:160px" placeholder="Tên xếp loại" value="' + esc(g.ten) + '">' +
          '<span style="font-size:12.5px">Từ điểm >=</span>' +
          '<input type="number" step="0.1" class="ext-kpi-inp qt-g-tu" style="width:90px" value="' + esc(g.tu) + '">' +
          '<button type="button" class="btn btn-soft" data-qt-delg="' + idx + '">Xóa</button>' +
        '</div>';
      }).join('');

      var pp = e.phuong_phap_thuong || 'theo_hang';
      var th = e.thuong || {};
      var bonusCfgHtml = '';
      if (pp === 'theo_hang') {
        bonusCfgHtml = '<div class="ext-kpi-row">' +
          (e.xep_loai || []).map(function (g) {
            var val = th[g.hang] != null ? th[g.hang] : 0;
            return '<div><label class="ext-kpi-lbl">Hạng ' + esc(g.hang) + ' (% thưởng)</label>' +
              '<input type="number" class="ext-kpi-inp qt-bh" data-hang="' + esc(g.hang) + '" style="width:110px" value="' + esc(val) + '"></div>';
          }).join('') +
        '</div>';
      } else if (pp === 'theo_moc_tien') {
        var moc = th.moc || [];
        var mocWarns = validateRanges(moc, 'tu', 'den');
        var mocWarnHtml = mocWarns.length
          ? '<div class="ext-kpi-warn"><b>Lưu ý khoảng mốc điểm:</b> ' + esc(mocWarns.join(' · ')) + '</div>'
          : '';
        var mocHead = '<div class="ext-kpi-row ext-kpi-colhd" style="margin-bottom:4px">' +
          '<span style="width:110px">Từ điểm (>=)</span>' +
          '<span style="width:120px">Đến điểm (<)</span>' +
          '<span style="width:170px">Tiền thưởng (VNĐ)</span>' +
          '<span>Diễn giải</span>' +
        '</div>';
        bonusCfgHtml =
          '<div style="margin-bottom:8px"><label class="ext-kpi-lbl">Trần tiền thưởng tối đa VNĐ (để trống = không chặn trên)</label>' +
          '<input id="qt-tran-tien" type="number" step="10000" class="ext-kpi-inp" style="width:180px" value="' + esc(th.tran_tien == null ? '' : th.tran_tien) + '" placeholder="Không giới hạn"></div>' +
          mocWarnHtml +
          (moc.length ? mocHead : '') +
          moc.map(function (m, idx) {
            var denTxt = (m.den == null || m.den === '') ? 'trở lên' : ('đến dưới ' + esc(m.den));
            var previewTxt = 'Từ ' + esc(m.tu == null ? 0 : m.tu) + ' ' + denTxt + ' điểm → ' + esc(fmtVnd(m.so_tien || 0));
            return '<div class="ext-kpi-row qt-moc-row">' +
              '<input type="number" step="0.1" class="ext-kpi-inp qt-m-tu" style="width:110px" placeholder="Từ điểm" value="' + esc(m.tu) + '">' +
              '<input type="number" step="0.1" class="ext-kpi-inp qt-m-den" style="width:120px" placeholder="Trống = ∞" value="' + esc(m.den == null ? '' : m.den) + '">' +
              '<input type="number" step="10000" min="0" class="ext-kpi-inp qt-m-tien" style="width:170px" placeholder="Số tiền VNĐ" value="' + esc(m.so_tien == null ? 0 : m.so_tien) + '">' +
              '<button type="button" class="btn btn-soft" data-qt-delm="' + idx + '">Xóa</button>' +
              '<span style="font-size:12px;color:var(--muted)">' + previewTxt + '</span>' +
            '</div>';
          }).join('') +
          '<button type="button" id="qt-add-moc" class="btn btn-soft">+ Thêm mốc thưởng</button>';
      } else {
        var doan = th.doan || [];
        var doanWarns = validateRanges(doan, 'tu', 'den');
        var doanWarnHtml = doanWarns.length
          ? '<div class="ext-kpi-warn"><b>Lưu ý khoảng điểm:</b> ' + esc(doanWarns.join(' · ')) + '</div>'
          : '';
        var doanHead = '<div class="ext-kpi-row ext-kpi-colhd" style="margin-bottom:4px">' +
          '<span style="width:75px">Từ điểm</span>' +
          '<span style="width:85px">Đến điểm</span>' +
          '<span style="width:230px">Kiểu tính</span>' +
          '<span style="width:85px">G.trị/Gốc %</span>' +
          '<span style="width:75px">Mốc %</span>' +
          '<span style="width:75px">Hệ số</span>' +
        '</div>';
        bonusCfgHtml =
          '<div style="margin-bottom:8px"><label class="ext-kpi-lbl">Trần thưởng tối đa % (để trống = không chặn trên)</label>' +
          '<input id="qt-tran-thuong" type="number" class="ext-kpi-inp" style="width:140px" value="' + esc(th.tran_thuong == null ? '' : th.tran_thuong) + '"></div>' +
          doanWarnHtml +
          (doan.length ? doanHead : '') +
          doan.map(function (d, idx) {
            var isVuot = d.kieu === 'vuot_nguong';
            var isBang = d.kieu === 'bang_diem';
            return '<div class="ext-kpi-row qt-doan-row">' +
              '<input type="number" step="0.1" class="ext-kpi-inp qt-d-tu" style="width:75px" placeholder="Từ" value="' + esc(d.tu) + '">' +
              '<input type="number" step="0.1" class="ext-kpi-inp qt-d-den" style="width:85px" placeholder="Trống=∞" value="' + esc(d.den == null ? '' : d.den) + '">' +
              '<select class="ext-kpi-inp qt-d-kieu" style="width:230px">' +
                '<option value="co_dinh"' + (d.kieu === 'co_dinh' ? ' selected' : '') + '>Cố định %</option>' +
                '<option value="bang_diem"' + (isBang ? ' selected' : '') + '>Bằng % điểm đạt</option>' +
                '<option value="vuot_nguong"' + (isVuot ? ' selected' : '') + '>Vượt ngưỡng (Gốc + (Điểm-Mốc)*Hệ số)</option>' +
              '</select>' +
              '<input type="number" step="0.1" class="ext-kpi-inp qt-d-val" style="width:85px;' + (isBang ? 'visibility:hidden' : '') + '" placeholder="G.trị/Gốc" value="' + esc(isVuot ? (d.goc == null ? 100 : d.goc) : (d.gia_tri == null ? '' : d.gia_tri)) + '"' + (isBang ? ' disabled' : '') + '>' +
              '<input type="number" step="0.1" class="ext-kpi-inp qt-d-moc" style="width:75px;' + (!isVuot ? 'visibility:hidden' : '') + '" placeholder="Mốc" value="' + esc(d.moc == null ? '' : d.moc) + '"' + (!isVuot ? ' disabled' : '') + '>' +
              '<input type="number" step="0.1" class="ext-kpi-inp qt-d-hs" style="width:75px;' + (!isVuot ? 'visibility:hidden' : '') + '" placeholder="Hệ số" value="' + esc(d.he_so == null ? '' : d.he_so) + '"' + (!isVuot ? ' disabled' : '') + '>' +
              '<button type="button" class="btn btn-soft" data-qt-deld="' + idx + '">Xóa</button>' +
            '</div>';
          }).join('') +
          '<button type="button" id="qt-add-doan" class="btn btn-soft">+ Thêm đoạn tính</button>';
      }

      formHtml =
        '<div class="ext-kpi-box">' +
          '<h3 style="margin:0 0 10px;font-size:15px">' + (e.id ? 'Sửa bộ quy tắc' : 'Thêm bộ quy tắc') + '</h3>' +
          '<div style="margin-bottom:10px"><label class="ext-kpi-lbl">Tên bộ quy tắc *</label>' +
          '<input id="qt-ten" class="ext-kpi-inp" style="width:min(420px,100%)" value="' + esc(e.ten || '') + '" placeholder="VD: Bộ quy tắc Sales 2026"></div>' +
          '<div style="margin-bottom:10px"><label class="ext-kpi-lbl">Ngưỡng xếp loại</label>' + gradesHtml +
          '<button type="button" id="qt-add-grade" class="btn btn-soft">+ Thêm hạng</button></div>' +
          '<div style="margin-bottom:10px"><label class="ext-kpi-lbl">Phương pháp tính thưởng</label>' +
          '<select id="qt-pp" class="ext-kpi-inp">' +
            '<option value="theo_hang"' + (pp === 'theo_hang' ? ' selected' : '') + '>Theo hạng xếp loại (A/B/C/D → % lương HS)</option>' +
            '<option value="tuyen_tinh"' + (pp === 'tuyen_tinh' ? ' selected' : '') + '>Theo đoạn tuyến tính (% lương HS)</option>' +
            '<option value="theo_moc_tien"' + (pp === 'theo_moc_tien' ? ' selected' : '') + '>Theo mốc điểm → Thưởng tiền VNĐ (Giáo viên / Đóng góp)</option>' +
          '</select></div>' +
          bonusCfgHtml +
          '<div class="ext-kpi-grid" style="margin-top:10px">' +
            '<div><label class="ext-kpi-lbl">Nhân tỉ lệ ngày công thực tế</label>' +
            '<select id="qt-cong" class="ext-kpi-inp" style="width:100%">' +
              '<option value="0"' + (!e.nhan_ty_le_cong ? ' selected' : '') + '>Không nhân (tính 100% theo % thưởng KPI)</option>' +
              '<option value="1"' + (e.nhan_ty_le_cong ? ' selected' : '') + '>Có (nhân thêm Công thực tế / Công chuẩn)</option>' +
            '</select></div>' +
            '<div><label class="ext-kpi-lbl">Làm tròn tiền thưởng KPI</label>' +
            '<select id="qt-round" class="ext-kpi-inp" style="width:100%">' +
              '<option value="1"' + (Number(e.lam_tron) === 1 ? ' selected' : '') + '>Làm tròn đến 1 đ</option>' +
              '<option value="100"' + (Number(e.lam_tron) === 100 ? ' selected' : '') + '>Làm tròn đến 100 đ</option>' +
              '<option value="1000"' + (!e.lam_tron || Number(e.lam_tron) === 1000 ? ' selected' : '') + '>Làm tròn đến 1.000 đ</option>' +
              '<option value="10000"' + (Number(e.lam_tron) === 10000 ? ' selected' : '') + '>Làm tròn đến 10.000 đ</option>' +
            '</select></div>' +
          '</div>' +
          '<div class="ext-kpi-box" style="margin-top:12px;background:var(--card,#fff)">' +
            '<div class="ext-kpi-row">' +
              '<b style="font-size:13px">Thử tính nhanh:</b>' +
              '<span style="font-size:12.5px">Điểm:</span>' +
              '<input id="qt-test-score" type="number" step="0.1" class="ext-kpi-inp" style="width:95px" value="' + (pp === 'theo_moc_tien' ? '750' : '105') + '">' +
              (pp === 'theo_moc_tien' ? '' : '<span style="font-size:12.5px">Lương HS:</span><input id="qt-test-hs" type="number" step="100000" class="ext-kpi-inp" style="width:120px" value="5000000">') +
              '<button type="button" id="qt-test-btn" class="btn btn-soft">Tính thử</button>' +
              '<span id="qt-test-out" style="font-size:13px;font-weight:600"></span>' +
            '</div>' +
          '</div>' +
          '<div class="ext-acts">' +
            '<button type="button" id="qt-cancel" class="btn btn-soft">Hủy</button>' +
            '<button type="button" id="qt-save" class="btn btn-pri">Lưu bộ quy tắc</button>' +
          '</div>' +
        '</div>';
    }

    var listHtml = (st.quytac || []).map(function (q) {
      var gTxt = (q.xep_loai || []).map(function (g) { return g.hang + ' (>=' + g.tu + ')'; }).join(' · ');
      var stBadge = q.active
        ? '<span class="ext-kpi-badge ext-kb-on">Đang dùng</span>'
        : '<span class="ext-kpi-badge ext-kb-off">Đã tắt</span>';
      var roundLbl = Number(q.lam_tron) > 1 ? ('Làm tròn ' + fmtVnd(q.lam_tron).replace(' đ', 'đ')) : 'Làm tròn 1đ';
      var extraInfo = (q.nhan_ty_le_cong ? 'Có nhân ngày công' : 'Không nhân công') + ' · ' + roundLbl;
      var ppLbl = q.phuong_phap_thuong === 'tuyen_tinh'
        ? 'Tuyến tính theo đoạn (%)'
        : (q.phuong_phap_thuong === 'theo_moc_tien' ? 'Theo mốc điểm (VNĐ)' : 'Theo hạng (%)');
      return '<tr>' +
        '<td><b>' + esc(q.ten) + '</b></td>' +
        '<td>' + esc(gTxt) + '</td>' +
        '<td>' + ppLbl + '<div class="ext-req-meta">' + esc(extraInfo) + '</div></td>' +
        '<td>' + stBadge + '</td>' +
        '<td>' + (canEdit ? '<button type="button" class="btn btn-soft" data-qtedit="' + esc(q.id) + '">Sửa</button> ' +
          '<button type="button" class="btn btn-soft" data-qttog="' + esc(q.id) + '" data-act="' + (q.active ? '0' : '1') + '">' + (q.active ? 'Tắt' : 'Bật') + '</button> ' +
          '<button type="button" class="btn btn-soft" data-qtdel="' + esc(q.id) + '">Xóa</button>' : '') + '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="5" style="color:var(--muted)">Chưa có bộ quy tắc nào.</td></tr>';

    var qtBar = (canEdit && !e)
      ? '<div class="ext-kpi-row" style="justify-content:flex-end;margin-bottom:10px">' +
          '<button type="button" id="qt-add-gv" class="btn btn-soft">+ Mẫu Giáo viên (Mốc điểm VNĐ)</button>' +
          '<button type="button" id="qt-add" class="btn btn-pri">+ Thêm bộ quy tắc</button>' +
        '</div>'
      : '';
    var qtBody = (st.quytac || []).length
      ? '<table class="ext-tbl"><thead><tr><th>Tên bộ quy tắc</th><th>Ngưỡng xếp loại</th><th>Cách tính thưởng</th><th>Trạng thái</th><th></th></tr></thead><tbody>' + listHtml + '</tbody></table>'
      : '<div class="ext-kpi-empty"><div><b>Chưa có bộ quy tắc thưởng nào</b></div><div style="font-size:13px;margin:4px 0 10px">Bước 2: Tạo bộ quy tắc để quy đổi điểm KPI sang xếp loại &amp; tiền thưởng.</div>' +
        (canEdit && !e ? '<button type="button" id="qt-empty-gv" class="btn btn-soft" style="margin-right:6px">+ Mẫu Giáo viên</button><button type="button" id="qt-empty-add" class="btn btn-pri">+ Thêm bộ quy tắc</button>' : '') + '</div>';

    bd.innerHTML = qtBar + formHtml + qtBody;

    function syncFormToState() {
      if (!st.editQt) return;
      var tenEl = document.getElementById('qt-ten');
      if (tenEl) st.editQt.ten = tenEl.value;
      var grades = [];
      var hs = bd.querySelectorAll('.qt-g-hang');
      var ts = bd.querySelectorAll('.qt-g-ten');
      var tus = bd.querySelectorAll('.qt-g-tu');
      for (var i = 0; i < hs.length; i++) {
        grades.push({ hang: hs[i].value, ten: ts[i].value, tu: Number(tus[i].value || 0) });
      }
      st.editQt.xep_loai = grades;
      var ppEl = document.getElementById('qt-pp');
      if (ppEl) st.editQt.phuong_phap_thuong = ppEl.value;
      var congEl = document.getElementById('qt-cong');
      if (congEl) st.editQt.nhan_ty_le_cong = congEl.value === '1';
      var roundEl = document.getElementById('qt-round');
      if (roundEl) st.editQt.lam_tron = Number(roundEl.value || 1000);
      if (st.editQt.phuong_phap_thuong === 'theo_hang') {
        var map = {};
        bd.querySelectorAll('.qt-bh').forEach(function (inp) {
          map[inp.getAttribute('data-hang')] = Number(inp.value || 0);
        });
        st.editQt.thuong = map;
      } else if (st.editQt.phuong_phap_thuong === 'theo_moc_tien') {
        var ttTien = document.getElementById('qt-tran-tien');
        var moc = [];
        var mtus = bd.querySelectorAll('.qt-m-tu');
        var mdens = bd.querySelectorAll('.qt-m-den');
        var mtiens = bd.querySelectorAll('.qt-m-tien');
        for (var mj = 0; mj < mtus.length; mj++) {
          moc.push({
            tu: Number(mtus[mj].value || 0),
            den: mdens[mj].value === '' ? null : Number(mdens[mj].value),
            so_tien: Number(mtiens[mj].value || 0)
          });
        }
        st.editQt.thuong = {
          tran_tien: (ttTien && ttTien.value !== '') ? Number(ttTien.value) : null,
          moc: moc
        };
      } else {
        var tt = document.getElementById('qt-tran-thuong');
        var doan = [];
        var dtus = bd.querySelectorAll('.qt-d-tu');
        var ddens = bd.querySelectorAll('.qt-d-den');
        var dk = bd.querySelectorAll('.qt-d-kieu');
        var dv = bd.querySelectorAll('.qt-d-val');
        var dm = bd.querySelectorAll('.qt-d-moc');
        var dhs = bd.querySelectorAll('.qt-d-hs');
        for (var j = 0; j < dtus.length; j++) {
          var kieu = dk[j].value;
          var item = {
            tu: Number(dtus[j].value || 0),
            den: ddens[j].value === '' ? null : Number(ddens[j].value),
            kieu: kieu
          };
          if (kieu === 'co_dinh') item.gia_tri = Number(dv[j].value || 0);
          else if (kieu === 'vuot_nguong') {
            item.goc = Number(dv[j].value || 100);
            item.moc = Number(dm[j].value || 95);
            item.he_so = Number(dhs[j].value || 1);
          }
          doan.push(item);
        }
        st.editQt.thuong = {
          tran_thuong: (tt && tt.value !== '') ? Number(tt.value) : null,
          doan: doan
        };
      }
    }

    var addBtn = document.getElementById('qt-add') || document.getElementById('qt-empty-add');
    if (addBtn) addBtn.onclick = function () { st.editQt = defaultQuyTac(); drawKpiWorkspace(); };
    var addGvQt = document.getElementById('qt-add-gv') || document.getElementById('qt-empty-gv');
    if (addGvQt) addGvQt.onclick = function () {
      st.editQt = {
        ten: 'Quy tắc thưởng Giáo viên (theo mốc điểm)',
        xep_loai: [
          { hang: 'A', ten: 'Xuất sắc', tu: 2000 },
          { hang: 'B', ten: 'Tốt', tu: 500 },
          { hang: 'C', ten: 'Cơ bản', tu: 0 }
        ],
        phuong_phap_thuong: 'theo_moc_tien',
        nhan_ty_le_cong: false,
        lam_tron: 1000,
        thuong: {
          tran_tien: null,
          moc: [
            { tu: 0, den: 500, so_tien: 500000 },
            { tu: 500, den: 2000, so_tien: 2000000 },
            { tu: 2000, den: null, so_tien: 5000000 }
          ]
        }
      };
      drawKpiWorkspace();
    };

    var ppSel = document.getElementById('qt-pp');
    if (ppSel) ppSel.onchange = function () {
      syncFormToState();
      if (st.editQt.phuong_phap_thuong === 'tuyen_tinh' && !st.editQt.thuong.doan) {
        st.editQt.thuong = defaultQuyTac().thuong;
      } else if (st.editQt.phuong_phap_thuong === 'theo_moc_tien' && !st.editQt.thuong.moc) {
        st.editQt.thuong = {
          tran_tien: null,
          moc: [
            { tu: 0, den: 500, so_tien: 0 },
            { tu: 500, den: 2000, so_tien: 1000000 },
            { tu: 2000, den: null, so_tien: 3000000 }
          ]
        };
      }
      drawKpiWorkspace();
    };

    var addG = document.getElementById('qt-add-grade');
    if (addG) addG.onclick = function () {
      syncFormToState();
      st.editQt.xep_loai.push({ hang: '', ten: '', tu: 0 });
      drawKpiWorkspace();
    };
    bd.querySelectorAll('[data-qt-delg]').forEach(function (b) {
      b.onclick = function () {
        syncFormToState();
        st.editQt.xep_loai.splice(Number(b.getAttribute('data-qt-delg')), 1);
        drawKpiWorkspace();
      };
    });

    var addM = document.getElementById('qt-add-moc');
    if (addM) addM.onclick = function () {
      syncFormToState();
      if (!st.editQt.thuong.moc) st.editQt.thuong.moc = [];
      st.editQt.thuong.moc.push({ tu: 0, den: null, so_tien: 0 });
      drawKpiWorkspace();
    };
    bd.querySelectorAll('[data-qt-delm]').forEach(function (b) {
      b.onclick = function () {
        syncFormToState();
        st.editQt.thuong.moc.splice(Number(b.getAttribute('data-qt-delm')), 1);
        drawKpiWorkspace();
      };
    });

    var addD = document.getElementById('qt-add-doan');
    if (addD) addD.onclick = function () {
      syncFormToState();
      st.editQt.thuong.doan.push({ tu: 0, den: null, kieu: 'bang_diem' });
      drawKpiWorkspace();
    };
    bd.querySelectorAll('[data-qt-deld]').forEach(function (b) {
      b.onclick = function () {
        syncFormToState();
        st.editQt.thuong.doan.splice(Number(b.getAttribute('data-qt-deld')), 1);
        drawKpiWorkspace();
      };
    });
    bd.querySelectorAll('.qt-d-kieu').forEach(function (sel) {
      sel.onchange = function () {
        var row = sel.parentNode;
        if (!row) return;
        var k = sel.value;
        var valEl = row.querySelector('.qt-d-val');
        var mocEl = row.querySelector('.qt-d-moc');
        var hsEl = row.querySelector('.qt-d-hs');
        if (valEl) { valEl.disabled = (k === 'bang_diem'); valEl.style.visibility = (k === 'bang_diem') ? 'hidden' : ''; }
        if (mocEl) { mocEl.disabled = (k !== 'vuot_nguong'); mocEl.style.visibility = (k !== 'vuot_nguong') ? 'hidden' : ''; }
        if (hsEl) { hsEl.disabled = (k !== 'vuot_nguong'); hsEl.style.visibility = (k !== 'vuot_nguong') ? 'hidden' : ''; }
      };
    });

    var testBtn = document.getElementById('qt-test-btn');
    if (testBtn) testBtn.onclick = function () {
      syncFormToState();
      api('/api/ext/kpi/quytac/preview', {
        method: 'POST',
        body: {
          score: Number(document.getElementById('qt-test-score').value || 0),
          luong_hs: Number((document.getElementById('qt-test-hs') && document.getElementById('qt-test-hs').value) || 0),
          nhan_ty_le_cong: !!st.editQt.nhan_ty_le_cong,
          lam_tron: Number(st.editQt.lam_tron || 1000),
          xep_loai: st.editQt.xep_loai,
          phuong_phap_thuong: st.editQt.phuong_phap_thuong,
          thuong: st.editQt.thuong
        }
      }).then(function (r) {
        var out = document.getElementById('qt-test-out');
        if (!out) return;
        if (r && r.ok) {
          if (st.editQt.phuong_phap_thuong === 'theo_moc_tien') {
            out.textContent = 'Hạng ' + r.grade.hang + ' (' + r.grade.ten + ') → Thưởng: ' + fmtVnd(r.tien_thuong || 0);
          } else {
            out.textContent = 'Hạng ' + r.grade.hang + ' (' + r.grade.ten + ') → Thưởng: ' + r.ti_le_thuong + '%' + (r.tien_thuong ? (' = ' + fmtVnd(r.tien_thuong)) : '');
          }
        }
        else out.textContent = (r && r.error) || 'Lỗi tính thử';
      });
    };

    var cancelBtn = document.getElementById('qt-cancel');
    if (cancelBtn) cancelBtn.onclick = function () { st.editQt = null; drawKpiWorkspace(); };

    var saveBtn = document.getElementById('qt-save');
    if (saveBtn) saveBtn.onclick = function () {
      syncFormToState();
      api('/api/ext/kpi/quytac/save', {
        method: 'POST',
        body: {
          id: st.editQt.id || '',
          uid: st.uid,
          ten: st.editQt.ten,
          xep_loai: st.editQt.xep_loai,
          phuong_phap_thuong: st.editQt.phuong_phap_thuong,
          nhan_ty_le_cong: !!st.editQt.nhan_ty_le_cong,
          lam_tron: Number(st.editQt.lam_tron || 1000),
          thuong: st.editQt.thuong
        }
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Lưu thất bại'; st.msg = ''; drawKpiWorkspace(); return; }
        st.err = ''; st.msg = 'Đã lưu bộ quy tắc KPI.'; st.editQt = null;
        loadTabData().then(drawKpiWorkspace);
      });
    };

    bd.querySelectorAll('[data-qtedit]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-qtedit');
        for (var i = 0; i < st.quytac.length; i++) {
          if (st.quytac[i].id === id) { st.editQt = JSON.parse(JSON.stringify(st.quytac[i])); break; }
        }
        drawKpiWorkspace();
      };
    });
    bd.querySelectorAll('[data-qttog]').forEach(function (b) {
      b.onclick = function () {
        api('/api/ext/kpi/quytac/toggle', {
          method: 'POST',
          body: { uid: st.uid, id: b.getAttribute('data-qttog'), active: b.getAttribute('data-act') === '1' }
        }).then(function () { loadTabData().then(drawKpiWorkspace); });
      };
    });
    bd.querySelectorAll('[data-qtdel]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('Xóa bộ quy tắc này?')) return;
        api('/api/ext/kpi/quytac/delete', {
          method: 'POST',
          body: { uid: st.uid, id: b.getAttribute('data-qtdel') }
        }).then(function (r) {
          if (!r || !r.ok) { st.err = (r && r.error) || 'Không xóa được'; st.msg = ''; drawKpiWorkspace(); return; }
          st.err = ''; st.msg = 'Đã xóa bộ quy tắc.';
          loadTabData().then(drawKpiWorkspace);
        });
      };
    });
  }

  // ---------- TAB 3: TEMPLATE KPI ----------
  function renderTemplateTab(bd) {
    var canEdit = canPerm('kpi_template');
    var u = currentUnit();
    var pbs = (u && u.phong_ban) || [];
    var cvs = (u && u.chuc_vu) || [];
    var e = st.editTpl;
    var formHtml = '';
    if (canEdit && e) {
      var pbOpts = '<option value="">-- Tất cả phòng ban --</option>' + pbs.map(function (p) {
        return '<option value="' + esc(p) + '"' + (e.phong_ban === p ? ' selected' : '') + '>' + esc(p) + '</option>';
      }).join('');
      var cvOpts = '<option value="">-- Tất cả chức vụ --</option>' + cvs.map(function (c) {
        return '<option value="' + esc(c) + '"' + (e.chuc_vu === c ? ' selected' : '') + '>' + esc(c) + '</option>';
      }).join('');
      var qtOpts = (st.quytac || []).map(function (q) {
        return '<option value="' + esc(q.id) + '"' + (e.quytac_id === q.id ? ' selected' : '') + '>' + esc(q.ten) + '</option>';
      }).join('');
      var khoOpts = function (selId) {
        return (st.kho || []).filter(function (k) { return k.active; }).map(function (k) {
          var tags = [];
          if (k.bo_phan) tags.push(k.bo_phan);
          if (k.nhom) tags.push(k.nhom);
          if (k.huong_tinh && k.huong_tinh !== 'tang') tags.push(huongLabel(k.huong_tinh));
          var lbl = k.ma + ' - ' + k.ten + (tags.length ? ' [' + tags.join(' · ') + ']' : '');
          return '<option value="' + esc(k.id) + '"' + (selId === k.id ? ' selected' : '') + '>' + esc(lbl) + '</option>';
        }).join('');
      };

      var khoUnitById = {};
      var khoTdlById = {};
      (st.kho || []).forEach(function (k) {
        khoUnitById[k.id] = k.don_vi || '';
        khoTdlById[k.id] = k.tac_dong_luong === 0 ? 0 : 1;
      });
      var sumW = 0;
      var itemsHead = '<div class="ext-kpi-row ext-kpi-colhd" style="margin-bottom:4px">' +
        '<span style="width:26px"></span>' +
        '<span style="min-width:220px">Tiêu chí KPI</span>' +
        '<span style="width:54px">ĐVT</span>' +
        '<span style="width:130px">Phân loại lương</span>' +
        '<span style="width:84px">Trọng số %</span>' +
        '<span style="width:100px">Trần riêng %</span>' +
        '<span style="width:115px">Mục tiêu mặc định</span>' +
      '</div>';
      var itemsHtml = '<div id="tpl-items-list">' + (e.tieu_chi || []).map(function (tc, idx) {
        var tdl = tc.tac_dong_luong != null ? (Number(tc.tac_dong_luong) ? 1 : 0) : (khoTdlById[tc.kho_id] === 0 ? 0 : 1);
        if (tdl !== 0) sumW += Number(tc.trong_so || 0);
        var dvTxt = khoUnitById[tc.kho_id] || '–';
        return '<div class="ext-kpi-row tpl-item-row" data-idx="' + idx + '" style="padding:4px 6px;border-radius:8px;border:1px solid transparent;transition:border-color .15s,background .15s">' +
          '<span class="tpl-drag-handle" title="Kéo thả để sắp xếp thứ tự" style="cursor:grab;width:22px;text-align:center;user-select:none;font-size:16px;opacity:.6">⋮⋮</span>' +
          '<select class="ext-kpi-inp tpl-k-id" style="min-width:220px">' + khoOpts(tc.kho_id) + '</select>' +
          '<span class="tpl-k-dv" style="width:54px;font-size:12px;color:var(--muted)">' + esc(dvTxt) + '</span>' +
          '<select class="ext-kpi-inp tpl-k-tdl" style="width:130px">' +
            '<option value="1"' + (tdl !== 0 ? ' selected' : '') + '>Tính lương</option>' +
            '<option value="0"' + (tdl === 0 ? ' selected' : '') + '>Chỉ đo đếm</option>' +
          '</select>' +
          '<input type="number" step="0.5" class="ext-kpi-inp tpl-k-w" style="width:84px" placeholder="Trọng số %" value="' + esc(tc.trong_so) + '">' +
          '<input type="number" class="ext-kpi-inp tpl-k-tv" style="width:100px" placeholder="Trần riêng %" value="' + esc(tc.tran_vuot_rieng == null ? '' : tc.tran_vuot_rieng) + '">' +
          '<input type="number" step="0.01" class="ext-kpi-inp tpl-k-ct" style="width:115px" placeholder="Chỉ tiêu" value="' + esc(tc.chi_tieu_mac_dinh == null ? '' : tc.chi_tieu_mac_dinh) + '">' +
          '<button type="button" class="btn btn-soft" data-tpl-del="' + idx + '">Xóa</button>' +
        '</div>';
      }).join('') + '</div>';
      var isPointQt = false;
      for (var qi = 0; qi < (st.quytac || []).length; qi++) {
        if (st.quytac[qi].id === e.quytac_id && st.quytac[qi].phuong_phap_thuong === 'theo_moc_tien') {
          isPointQt = true;
          break;
        }
      }
      var sumColor = isPointQt ? '#166534' : (Math.round(sumW * 100) === 10000 ? '#166534' : '#b91c1c');
      var sumNote = isPointQt
        ? ' — chế độ tính điểm: trọng số là hệ số nhân (100% = ×1 điểm), không bắt buộc tổng = 100%'
        : ' — yêu cầu 100%';

      formHtml =
        '<div class="ext-kpi-box">' +
          '<h3 style="margin:0 0 10px;font-size:15px">' + (e.id ? 'Sửa Template KPI' : 'Thêm Template KPI') + '</h3>' +
          '<div class="ext-kpi-grid">' +
            '<div><label class="ext-kpi-lbl">Tên template *</label><input id="tpl-ten" class="ext-kpi-inp" style="width:100%" value="' + esc(e.ten || '') + '"></div>' +
            '<div><label class="ext-kpi-lbl">Phòng ban áp dụng</label><select id="tpl-pb" class="ext-kpi-inp" style="width:100%">' + pbOpts + '</select></div>' +
            '<div><label class="ext-kpi-lbl">Chức vụ áp dụng</label><select id="tpl-cv" class="ext-kpi-inp" style="width:100%">' + cvOpts + '</select></div>' +
            '<div><label class="ext-kpi-lbl">Bộ quy tắc xếp loại & thưởng *</label><select id="tpl-qt" class="ext-kpi-inp" style="width:100%">' + qtOpts + '</select></div>' +
          '</div>' +
          '<div style="margin-top:12px"><label class="ext-kpi-lbl">Danh sách tiêu chí (Tổng trọng số hiện tại: <b id="tpl-sum-w" style="color:' + sumColor + '">' + sumW + '%</b>' + sumNote + ')</label>' +
          ((e.tieu_chi || []).length ? itemsHead : '') +
          itemsHtml +
          '<button type="button" id="tpl-add-item" class="btn btn-soft">+ Thêm tiêu chí</button></div>' +
          '<div class="ext-acts">' +
            '<button type="button" id="tpl-cancel" class="btn btn-soft">Hủy</button>' +
            '<button type="button" id="tpl-save" class="btn btn-pri">Lưu Template</button>' +
          '</div>' +
        '</div>';
    }

    var listHtml = (st.templates || []).map(function (t) {
      var stBadge = t.active
        ? '<span class="ext-kpi-badge ext-kb-on">Đang dùng</span>'
        : '<span class="ext-kpi-badge ext-kb-off">Đã tắt</span>';
      return '<tr>' +
        '<td><b>' + esc(t.ten) + '</b></td>' +
        '<td>' + esc(t.phong_ban || 'Tất cả') + '</td>' +
        '<td>' + esc(t.chuc_vu || 'Tất cả') + '</td>' +
        '<td>' + (t.tieu_chi ? t.tieu_chi.length : 0) + ' tiêu chí</td>' +
        '<td>' + stBadge + '</td>' +
        '<td>' + (canEdit ? '<button type="button" class="btn btn-soft" data-tpledit="' + esc(t.id) + '">Sửa</button> ' +
          '<button type="button" class="btn btn-soft" data-tpltog="' + esc(t.id) + '" data-act="' + (t.active ? '0' : '1') + '">' + (t.active ? 'Tắt' : 'Bật') + '</button> ' +
          '<button type="button" class="btn btn-soft" data-tpldel="' + esc(t.id) + '">Xóa</button>' : '') + '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="6" style="color:var(--muted)">Chưa có template KPI nào.</td></tr>';

    var tplBody = (st.templates || []).length
      ? '<table class="ext-tbl"><thead><tr><th>Tên template</th><th>Phòng ban</th><th>Chức vụ</th><th>Số tiêu chí</th><th>Trạng thái</th><th></th></tr></thead><tbody>' + listHtml + '</tbody></table>'
      : '<div class="ext-kpi-empty"><div><b>Chưa có Template KPI nào</b></div><div style="font-size:13px;margin:4px 0 10px">Bước 3: Tạo Template để gắn bộ tiêu chí &amp; quy tắc thưởng cho từng phòng ban/chức vụ.</div>' +
        (canEdit && !e ? '<button type="button" id="tpl-empty-add" class="btn btn-pri">+ Tạo Template KPI đầu tiên</button>' : '') + '</div>';

    bd.innerHTML =
      (canEdit && !e ? '<div style="margin-bottom:10px"><button type="button" id="tpl-add" class="btn btn-pri">+ Tạo Template KPI</button></div>' : '') +
      formHtml +
      tplBody;

    function syncTplToState() {
      if (!st.editTpl) return;
      st.editTpl.ten = document.getElementById('tpl-ten').value;
      st.editTpl.phong_ban = document.getElementById('tpl-pb').value;
      st.editTpl.chuc_vu = document.getElementById('tpl-cv').value;
      st.editTpl.quytac_id = document.getElementById('tpl-qt').value;
      var kids = bd.querySelectorAll('.tpl-k-id');
      var ktdls = bd.querySelectorAll('.tpl-k-tdl');
      var kws = bd.querySelectorAll('.tpl-k-w');
      var ktvs = bd.querySelectorAll('.tpl-k-tv');
      var kcts = bd.querySelectorAll('.tpl-k-ct');
      var arr = [];
      for (var i = 0; i < kids.length; i++) {
        arr.push({
          kho_id: kids[i].value,
          tac_dong_luong: ktdls[i] ? Number(ktdls[i].value) : 1,
          trong_so: Number(kws[i].value || 0),
          tran_vuot_rieng: ktvs[i].value === '' ? null : Number(ktvs[i].value),
          chi_tieu_mac_dinh: (kcts[i] && kcts[i].value !== '') ? Number(kcts[i].value) : null
        });
      }
      st.editTpl.tieu_chi = arr;
    }

    var addBtn = document.getElementById('tpl-add') || document.getElementById('tpl-empty-add');
    if (addBtn) addBtn.onclick = function () {
      var defQt = st.quytac[0] ? st.quytac[0].id : '';
      var defK = st.kho[0] ? st.kho[0].id : '';
      st.editTpl = { ten: '', phong_ban: '', chuc_vu: '', quytac_id: defQt, tieu_chi: defK ? [{ kho_id: defK, trong_so: 100, tran_vuot_rieng: null }] : [] };
      drawKpiWorkspace();
    };

    var addItemBtn = document.getElementById('tpl-add-item');
    if (addItemBtn) addItemBtn.onclick = function () {
      syncTplToState();
      var defK = st.kho[0] ? st.kho[0].id : '';
      st.editTpl.tieu_chi.push({ kho_id: defK, trong_so: 0, tran_vuot_rieng: null });
      drawKpiWorkspace();
    };

    bd.querySelectorAll('[data-tpl-del]').forEach(function (b) {
      b.onclick = function () {
        syncTplToState();
        st.editTpl.tieu_chi.splice(Number(b.getAttribute('data-tpl-del')), 1);
        drawKpiWorkspace();
      };
    });

    bd.querySelectorAll('.tpl-k-id').forEach(function (sel) {
      sel.onchange = function () {
        var row = sel.parentNode;
        var dvEl = row ? row.querySelector('.tpl-k-dv') : null;
        if (dvEl) {
          var foundDv = '–';
          for (var ki = 0; ki < (st.kho || []).length; ki++) {
            if (st.kho[ki].id === sel.value) { foundDv = st.kho[ki].don_vi || '–'; break; }
          }
          dvEl.textContent = foundDv;
        }
      };
    });

    function refreshTplSumW() {
      var s = 0;
      var kws = bd.querySelectorAll('.tpl-k-w');
      var ktdls = bd.querySelectorAll('.tpl-k-tdl');
      for (var i = 0; i < kws.length; i++) {
        var tdl = ktdls[i] ? Number(ktdls[i].value) : 1;
        if (tdl !== 0) s += Number(kws[i].value || 0);
      }
      var el = document.getElementById('tpl-sum-w');
      if (el) {
        var r = Math.round(s * 100) / 100;
        el.textContent = r + '%';
        el.style.color = Math.round(r * 100) === 10000 ? '#166534' : '#b91c1c';
      }
    }
    bd.querySelectorAll('.tpl-k-w').forEach(function (inp) { inp.oninput = refreshTplSumW; });
    bd.querySelectorAll('.tpl-k-tdl').forEach(function (sel) { sel.onchange = refreshTplSumW; });

    var tplQtSel = document.getElementById('tpl-qt');
    if (tplQtSel) tplQtSel.onchange = function () { syncTplToState(); drawKpiWorkspace(); };

    var dragFromIdx = -1;
    bd.querySelectorAll('.tpl-item-row').forEach(function (row) {
      var handle = row.querySelector('.tpl-drag-handle');
      if (handle) {
        handle.onmousedown = function () { row.setAttribute('draggable', 'true'); };
        handle.onmouseup = function () { row.removeAttribute('draggable'); };
      }
      row.ondragstart = function (ev) {
        dragFromIdx = Number(row.getAttribute('data-idx'));
        row.style.opacity = '0.5';
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = 'move';
          try { ev.dataTransfer.setData('text/plain', String(dragFromIdx)); } catch (ex) {}
        }
      };
      row.ondragover = function (ev) {
        ev.preventDefault();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
        row.style.borderColor = 'var(--pri,#2F7D4F)';
        row.style.background = 'rgba(47,125,79,.06)';
      };
      row.ondragleave = function () {
        row.style.borderColor = 'transparent';
        row.style.background = '';
      };
      row.ondrop = function (ev) {
        ev.preventDefault();
        row.style.borderColor = 'transparent';
        row.style.background = '';
        var toIdx = Number(row.getAttribute('data-idx'));
        if (dragFromIdx >= 0 && toIdx >= 0 && dragFromIdx !== toIdx && st.editTpl && st.editTpl.tieu_chi) {
          syncTplToState();
          var moved = st.editTpl.tieu_chi.splice(dragFromIdx, 1)[0];
          st.editTpl.tieu_chi.splice(toIdx, 0, moved);
          dragFromIdx = -1;
          drawKpiWorkspace();
        }
      };
      row.ondragend = function () {
        dragFromIdx = -1;
        row.style.opacity = '1';
        row.removeAttribute('draggable');
        bd.querySelectorAll('.tpl-item-row').forEach(function (r) {
          r.style.borderColor = 'transparent';
          r.style.background = '';
        });
      };
    });

    var cancelBtn = document.getElementById('tpl-cancel');
    if (cancelBtn) cancelBtn.onclick = function () { st.editTpl = null; drawKpiWorkspace(); };

    var saveBtn = document.getElementById('tpl-save');
    if (saveBtn) saveBtn.onclick = function () {
      syncTplToState();
      api('/api/ext/kpi/template/save', {
        method: 'POST',
        body: {
          id: st.editTpl.id || '',
          uid: st.uid,
          ten: st.editTpl.ten,
          phong_ban: st.editTpl.phong_ban,
          chuc_vu: st.editTpl.chuc_vu,
          quytac_id: st.editTpl.quytac_id,
          tieu_chi: st.editTpl.tieu_chi
        }
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Lưu thất bại'; st.msg = ''; drawKpiWorkspace(); return; }
        st.err = ''; st.msg = 'Đã lưu Template KPI.'; st.editTpl = null;
        loadTabData().then(drawKpiWorkspace);
      });
    };

    bd.querySelectorAll('[data-tpledit]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-tpledit');
        for (var i = 0; i < st.templates.length; i++) {
          if (st.templates[i].id === id) { st.editTpl = JSON.parse(JSON.stringify(st.templates[i])); break; }
        }
        drawKpiWorkspace();
      };
    });
    bd.querySelectorAll('[data-tpltog]').forEach(function (b) {
      b.onclick = function () {
        api('/api/ext/kpi/template/toggle', {
          method: 'POST',
          body: { uid: st.uid, id: b.getAttribute('data-tpltog'), active: b.getAttribute('data-act') === '1' }
        }).then(function () { loadTabData().then(drawKpiWorkspace); });
      };
    });
    bd.querySelectorAll('[data-tpldel]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('Xóa Template KPI này?')) return;
        api('/api/ext/kpi/template/delete', {
          method: 'POST',
          body: { uid: st.uid, id: b.getAttribute('data-tpldel') }
        }).then(function (r) {
          if (!r || !r.ok) { st.err = (r && r.error) || 'Không xóa được'; st.msg = ''; drawKpiWorkspace(); return; }
          st.err = ''; st.msg = 'Đã xóa Template KPI.';
          loadTabData().then(drawKpiWorkspace);
        });
      };
    });
  }

  // ---------- TAB 4: PHAN QUYEN KPI (SYS ONLY) ----------
  function renderPermTab(bd) {
    var defs = (st.ctx && st.ctx.perm_defs) || [];
    var pq = (st.ctx && st.ctx.pq) || { roles: [], users: [] };
    var savedMap = {};
    (st.perms || []).forEach(function (p) {
      savedMap[p.doi_tuong_loai + ':' + p.doi_tuong_id] = p.quyen || {};
    });

    function buildRows(loai, list, getId, getLabel) {
      return list.map(function (it) {
        var id = getId(it);
        var q = savedMap[loai + ':' + id] || {};
        var cells = defs.map(function (d) {
          return '<td style="text-align:center"><input type="checkbox" class="kp-chk" data-loai="' + loai + '" data-id="' + esc(id) + '" data-key="' + esc(d.key) + '"' + (q[d.key] ? ' checked' : '') + '></td>';
        }).join('');
        return '<tr><td><b>' + esc(getLabel(it)) + '</b></td>' + cells + '<td><button type="button" class="btn btn-soft kp-save-row" data-loai="' + loai + '" data-id="' + esc(id) + '">Lưu</button></td></tr>';
      }).join('');
    }

    var ths = defs.map(function (d) { return '<th style="text-align:center">' + esc(d.label) + '</th>'; }).join('');
    var roleRows = buildRows('role', (pq.roles || []).filter(function (r) { return !r.sys; }), function (r) { return r.id; }, function (r) { return 'Vai trò: ' + r.ten; });
    var userRows = buildRows('user', pq.users || [], function (u) { return u.id; }, function (u) { return 'Tài khoản: ' + u.user + (u.nv ? ' (' + u.nv + ')' : ''); });

    bd.innerHTML =
      '<p style="font-size:13px;color:var(--muted);margin-top:0">Quản trị viên hệ thống (sys) mặc định có toàn quyền. Quyền theo Tài khoản sẽ ghi đè quyền theo Vai trò; dữ liệu vẫn tự động giới hạn theo Đơn vị/Phòng ban của tài khoản.</p>' +
      '<table class="ext-tbl"><thead><tr><th>Đối tượng</th>' + ths + '<th></th></tr></thead><tbody>' + roleRows + userRows + '</tbody></table>';

    bd.querySelectorAll('.kp-save-row').forEach(function (btn) {
      btn.onclick = function () {
        var loai = btn.getAttribute('data-loai');
        var id = btn.getAttribute('data-id');
        var quyen = {};
        bd.querySelectorAll('.kp-chk[data-loai="' + loai + '"][data-id="' + id + '"]').forEach(function (c) {
          quyen[c.getAttribute('data-key')] = !!c.checked;
        });
        api('/api/ext/kpi/perms', {
          method: 'POST',
          body: { uid: st.uid, doi_tuong_loai: loai, doi_tuong_id: id, quyen: quyen }
        }).then(function (r) {
          if (!r || !r.ok) { st.err = (r && r.error) || 'Lưu phân quyền thất bại'; st.msg = ''; }
          else { st.err = ''; st.msg = 'Đã lưu phân quyền KPI cho ' + loai + ':' + id; }
          loadTabData().then(drawKpiWorkspace);
        });
      };
    });
  }

  // ---------- TAB 5: CHAM DIEM THANG ----------
  function statusBadge(s) {
    if (s === 'da_chot') return '<span class="ext-kpi-badge ext-kb-on">Đã chốt</span>';
    if (s === 'da_duyet') return '<span class="ext-kpi-badge ext-kb-auto">Đã duyệt</span>';
    if (s === 'da_gui') return '<span class="ext-kpi-badge" style="background:#FEF3C7;color:#92400E">Đã gửi tự chấm</span>';
    return '<span class="ext-kpi-badge ext-kb-man">Mới tạo</span>';
  }

  function renderChamTab(bd) {
    var canKy = canPerm('kpi_ky');
    var canCham = canPerm('kpi_cham');
    var u = currentUnit();
    var pbs = (u && u.phong_ban) || [];
    var kyCur = null;
    for (var i = 0; i < (st.kys || []).length; i++) {
      if (st.kys[i].thang === st.thang) { kyCur = st.kys[i]; break; }
    }
    var isLocked = kyCur && kyCur.trang_thai === 'khoa';

    var pbOpts = '<option value="">-- Tất cả phòng ban --</option>' + pbs.map(function (p) {
      return '<option value="' + esc(p) + '"' + (st.fltPb === p ? ' selected' : '') + '>' + esc(p) + '</option>';
    }).join('');
    var stOpts = [
      ['', '-- Tất cả trạng thái --'],
      ['nhap', 'Mới tạo'],
      ['da_gui', 'Đã gửi tự chấm'],
      ['da_duyet', 'Đã duyệt'],
      ['da_chot', 'Đã chốt']
    ].map(function (x) {
      return '<option value="' + x[0] + '"' + (st.fltSt === x[0] ? ' selected' : '') + '>' + x[1] + '</option>';
    }).join('');

    var kyBar = '<div class="ext-kpi-box">' +
      '<div class="ext-kpi-row" style="justify-content:space-between">' +
        '<div class="ext-kpi-row" style="margin:0">' +
          '<label style="font-size:13px;font-weight:600">Tháng:</label>' +
          '<input id="kc-thang" type="month" class="ext-kpi-inp" value="' + esc(st.thang) + '">' +
          '<input id="kc-q" class="ext-kpi-inp" style="width:165px" placeholder="Tìm tên, mã NV..." value="' + esc(st.fltQ || '') + '">' +
          '<select id="kc-pb" class="ext-kpi-inp">' + pbOpts + '</select>' +
          '<select id="kc-st" class="ext-kpi-inp">' + stOpts + '</select>' +
          (kyCur ? (isLocked ? '<span class="ext-kpi-badge ext-kb-off">Kỳ đang khóa</span>' : '<span class="ext-kpi-badge ext-kb-on">Kỳ đang mở</span>') : '<span class="ext-kpi-badge ext-kb-man">Chưa mở kỳ</span>') +
        '</div>' +
        (canKy && !isLocked ? '<div class="ext-kpi-row" style="margin:0"><span style="font-size:12px;color:var(--muted)">Hạn tự chấm:</span><input id="kc-han" type="date" class="ext-kpi-inp" title="Hạn nhân viên tự chấm" value="' + esc(kyCur && kyCur.han_tu_cham ? kyCur.han_tu_cham : '') + '"><button type="button" id="kc-open" class="btn btn-pri">Mở kỳ / Sinh phiếu</button></div>' : '') +
      '</div>' +
      ((canKy && (kyCur || !isLocked))
        ? '<div class="ext-kpi-row" style="margin:8px 0 0;padding-top:8px;border-top:1px dashed var(--line,#e2e8f0);justify-content:space-between">' +
            '<div class="ext-kpi-row" style="margin:0">' +
              (canKy && !isLocked ? '<button type="button" id="kc-add-one" class="btn btn-soft">+ Lập phiếu cá nhân</button>' : '') +
              (canKy && kyCur && !isLocked ? '<button type="button" id="kc-recalc" class="btn btn-soft" title="Cập nhật lại số liệu từ Form/Bảng kê/Chấm công, giữ nguyên điểm QL đã chấm">Tính lại điểm tự động</button>' : '') +
              (canKy && kyCur && !isLocked ? '<button type="button" id="kc-regen-all" class="btn btn-soft" title="Đồng bộ lại cấu trúc tiêu chí mới từ Template vào các phiếu chưa chốt">Regenerate cả kỳ</button>' : '') +
            '</div>' +
            '<div class="ext-kpi-row" style="margin:0">' +
              (canKy && kyCur && !isLocked ? '<button type="button" id="kc-lock" class="btn btn-soft" style="color:#991B1B;border-color:#fecaca">Chốt kỳ</button>' : '') +
              (canKy && kyCur && isLocked ? '<button type="button" id="kc-unlock" class="btn btn-soft">Mở khóa kỳ</button>' : '') +
            '</div>' +
          '</div>'
        : '') +
    '</div>';

    var activeTpls = (st.templates || []).filter(function (t) { return t.active; });
    function tplNameById(tid) {
      for (var ti = 0; ti < (st.templates || []).length; ti++) {
        if (st.templates[ti].id === tid) return st.templates[ti].ten;
      }
      return '';
    }

    function renderCreateTargetsHtml(tplId) {
      var tplObj = null;
      for (var ti = 0; ti < (st.templates || []).length; ti++) {
        if (st.templates[ti].id === tplId) { tplObj = st.templates[ti]; break; }
      }
      if (!tplObj || !(tplObj.tieu_chi || []).length) return '';
      var khoById = {};
      (st.kho || []).forEach(function (k) { khoById[k.id] = k; });
      var rows = tplObj.tieu_chi.map(function (tc) {
        var k = khoById[tc.kho_id] || {};
        var isA = k.loai === 'auto';
        var canTgt = !isA || k.nguon === 'form';
        var dv = k.don_vi ? (' <span style="font-size:12px;color:var(--muted)">' + esc(k.don_vi) + '</span>') : '';
        var tgtInp = canTgt
          ? '<div style="display:flex;align-items:center;gap:5px"><input type="number" step="0.01" class="ext-kpi-inp cp-tgt" data-kho="' + esc(tc.kho_id) + '" style="width:110px" placeholder="Trống = %" value="' + esc(tc.chi_tieu_mac_dinh == null ? '' : tc.chi_tieu_mac_dinh) + '">' + dv + '</div>'
          : '<span style="font-size:12px;color:var(--muted)">– (Tự tính)</span>';
        return '<tr><td><b>' + esc(k.ten || tc.kho_id) + '</b></td><td>' + esc(tc.trong_so) + '%</td><td>' + tgtInp + '</td></tr>';
      }).join('');
      return '<div style="margin-top:10px">' +
        '<div style="font-size:12.5px;font-weight:600;margin-bottom:4px">Mục tiêu giao riêng cho nhân viên này (có thể giữ mặc định hoặc sửa):</div>' +
        '<div class="ext-kpi-tbl-wrap"><table class="ext-tbl"><thead><tr><th>Tiêu chí</th><th>Trọng số</th><th>Mục tiêu giao</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</div>';
    }

    var createBox = '';
    if (st.createPhieu && !isLocked) {
      var cp = st.createPhieu;
      var candOpts = (cp.candidates || []).map(function (c) {
        return '<option value="' + esc(c.ma_nv) + '"' + (cp.ma_nv === c.ma_nv ? ' selected' : '') + '>' + esc(c.ma_nv + ' — ' + c.ten_nv + (c.pb ? ' (' + c.pb + ')' : '')) + '</option>';
      }).join('');
      var cpTplOpts = activeTpls.map(function (t) {
        return '<option value="' + esc(t.id) + '"' + (cp.template_id === t.id ? ' selected' : '') + '>' + esc(t.ten + (t.phong_ban ? ' [' + t.phong_ban + ']' : '')) + '</option>';
      }).join('');
      createBox = '<div class="ext-kpi-box" style="border-color:var(--pri,#2F7D4F)">' +
        '<h3 style="margin:0 0 10px;font-size:15px">Lập phiếu KPI cá nhân — Tháng ' + esc(st.thang) + '</h3>' +
        (!(cp.candidates || []).length
          ? '<p style="color:var(--muted);margin:0 0 10px">Tất cả nhân viên đang làm việc trong phạm vi quản lý đã có phiếu KPI tháng ' + esc(st.thang) + '.</p><div class="ext-acts"><button type="button" id="cp-cancel" class="btn btn-soft">Đóng</button></div>'
          : (!activeTpls.length
            ? '<p style="color:#b91c1c;margin:0 0 10px">Chưa có Template KPI nào đang bật. Hãy tạo Template trước.</p><div class="ext-acts"><button type="button" id="cp-cancel" class="btn btn-soft">Đóng</button></div>'
            : '<div class="ext-kpi-grid">' +
                '<div><label class="ext-kpi-lbl">Nhân viên *</label><select id="cp-emp" class="ext-kpi-inp" style="width:100%">' + candOpts + '</select></div>' +
                '<div><label class="ext-kpi-lbl">Template KPI áp dụng *</label><select id="cp-tpl" class="ext-kpi-inp" style="width:100%">' + cpTplOpts + '</select></div>' +
              '</div>' +
              '<div id="cp-targets-wrap">' + renderCreateTargetsHtml(cp.template_id) + '</div>' +
              '<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;margin-top:10px;cursor:pointer">' +
                '<input type="checkbox" id="cp-def"' + (cp.save_default ? ' checked' : '') + '> Lưu làm Template mặc định cho nhân viên này ở các tháng sau' +
              '</label>' +
              '<div class="ext-acts">' +
                '<button type="button" id="cp-cancel" class="btn btn-soft">Hủy</button>' +
                '<button type="button" id="cp-save" class="btn btn-pri">Lập phiếu KPI</button>' +
              '</div>')) +
      '</div>';
    }

    function isPointPh(ph) {
      if (!ph) return false;
      if (ph.phuong_phap_thuong === 'theo_moc_tien') return true;
      for (var qi = 0; qi < (st.quytac || []).length; qi++) {
        if (st.quytac[qi].id === ph.quytac_id) return st.quytac[qi].phuong_phap_thuong === 'theo_moc_tien';
      }
      return false;
    }

    var gradeBox = '';
    var gp = st.gradePhieu;
    if (gp) {
      var gpIsPt = isPointPh(gp);
      var gpU = gpIsPt ? ' điểm' : '%';
      var itemRows = (gp.chi_tiet || []).map(function (it) {
        var isA = it.loai === 'auto';
        var dv = it.don_vi ? (' ' + esc(it.don_vi)) : '';
        var nvCell = isA
          ? (it.gia_tri_tho == null ? '–' : (esc(it.gia_tri_tho) + dv))
          : (it.chi_tieu != null
            ? ((it.thuc_dat_nv == null ? '–' : esc(it.thuc_dat_nv) + dv) + ' → <b>' + (it.diem_tu_cham == null ? '–' : esc(it.diem_tu_cham) + gpU) + '</b>')
            : (it.diem_tu_cham == null ? '–' : esc(it.diem_tu_cham) + gpU));
        var disAttr = (gp.trang_thai === 'da_chot' || !canCham) ? ' disabled' : '';
        var hasTgt = itemUsesActualEs5(it);
        var canEditTgt = !isA || it.nguon === 'form';
        var tgtCell = !canEditTgt
          ? '–'
          : '<div style="display:flex;align-items:center;gap:4px"><input type="number" step="0.01" class="ext-kpi-inp gp-tgt" data-kho="' + esc(it.kho_id) + '" style="width:90px" placeholder="' + (gpIsPt ? 'Trống=điểm' : 'Trống=%') + '" value="' + esc(it.chi_tieu == null ? '' : it.chi_tieu) + '"' + disAttr + '>' + (it.don_vi ? '<span style="font-size:12px;color:var(--muted)">' + esc(it.don_vi) + '</span>' : '') + '</div>';
        var qlCell = '';
        if (isA) {
          qlCell = '<b>' + esc(it.diem_auto == null ? 0 : it.diem_auto) + gpU + '</b>';
        } else if (hasTgt) {
          var qlActVal = it.thuc_dat_ql != null ? it.thuc_dat_ql : (it.thuc_dat_nv != null ? it.thuc_dat_nv : '');
          var qlPctShow = it.diem_ql != null ? it.diem_ql : (it.diem_tu_cham != null ? it.diem_tu_cham : '');
          qlCell = '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">' +
            '<input type="number" step="0.01" class="ext-kpi-inp gp-act" data-kho="' + esc(it.kho_id) + '" data-tgt="' + esc(it.chi_tieu == null ? '' : it.chi_tieu) + '" data-cap="' + esc(it.tran_vuot == null ? '' : it.tran_vuot) + '" style="width:90px" placeholder="' + esc(it.don_vi || 'Thực đạt') + '" value="' + esc(qlActVal) + '"' + disAttr + '>' +
            (it.don_vi ? '<span style="font-size:12px;color:var(--muted)">' + esc(it.don_vi) + '</span>' : '') +
            '<span class="gp-act-pct" data-kho="' + esc(it.kho_id) + '" style="font-size:12.5px">→ <b>' + (qlPctShow === '' ? '–' : esc(qlPctShow) + '%') + '</b></span>' +
          '</div>';
        } else {
          qlCell = '<input type="number" step="0.5" class="ext-kpi-inp gp-inp" data-kho="' + esc(it.kho_id) + '" style="width:90px" value="' + esc(it.diem_ql == null ? (it.diem_tu_cham == null ? '' : it.diem_tu_cham) : it.diem_ql) + '"' + disAttr + '>';
        }
        var isRef = it.tac_dong_luong === 0;
        var gpLogs = (st.kqLogs || []).filter(function (lg) {
          return String(lg.ma_nv || '').toUpperCase() === String(gp.ma_nv || '').toUpperCase() && lg.kho_id === it.kho_id;
        });
        var gpWkHtml = '';
        if (gpLogs.length) {
          var wkMap = {};
          var wkKeys = [];
          gpLogs.forEach(function (lg) {
            if (!wkMap[lg.tuan]) wkKeys.push(lg.tuan);
            wkMap[lg.tuan] = lg;
          });
          gpWkHtml = '<details class="ext-req-meta" style="margin-top:4px"><summary style="cursor:pointer;font-weight:600">Lịch sử theo tuần (' + wkKeys.length + ' tuần)</summary><div style="margin-top:3px">' + wkKeys.map(function (wk) {
            var r = wkMap[wk];
            var v = r.thuc_dat != null ? (esc(r.thuc_dat) + (it.don_vi ? ' ' + esc(it.don_vi) : '')) : (r.diem_pct != null ? (esc(r.diem_pct) + '%') : '–');
            return '<b>' + esc(wk) + '</b>: ' + v + ' (L' + esc(r.lan_thu) + ')';
          }).join(' · ') + '</div></details>';
        }
        var tdlSelHtml = '<select class="ext-kpi-inp gp-tdl" data-kho="' + esc(it.kho_id) + '" style="margin-top:4px;font-size:11.5px;padding:2px 6px;height:auto"' + disAttr + '>' +
          '<option value="1"' + (!isRef ? ' selected' : '') + '>Tính bảng lương</option>' +
          '<option value="0"' + (isRef ? ' selected' : '') + '>Chỉ đo đếm (Không tính lương)</option>' +
        '</select>';
        return '<tr>' +
          '<td><b>' + esc(it.ten) + '</b>' + (isRef ? ' <span class="ext-kpi-badge ext-kb-off">Không tính lương</span>' : '') +
            '<div class="ext-req-meta">' + (isA ? 'Hệ thống tự tính (' + esc(it.nguon || '') + ')' : 'Tự nhập') + (it.huong_tinh && it.huong_tinh !== 'tang' ? ' · ' + esc(huongLabel(it.huong_tinh)) : '') + (it.don_vi ? ' · ĐVT: ' + esc(it.don_vi) : '') + (it.tran_vuot ? ' · Trần ' + it.tran_vuot + '%' : '') + '</div>' +
            tdlSelHtml + gpWkHtml +
          '</td>' +
          '<td>' + esc(it.trong_so) + '%' + (isRef ? '<div class="ext-req-meta">(Tham khảo)</div>' : '') + '</td>' +
          '<td>' + tgtCell + '</td>' +
          '<td>' + nvCell + '</td>' +
          '<td>' + qlCell + '</td>' +
          '<td><b>' + esc(it.diem_dong_gop == null ? 0 : it.diem_dong_gop) + '</b>' + (isRef ? '<div class="ext-req-meta">(Không cộng tổng)</div>' : '') + '</td>' +
        '</tr>';
      }).join('');
      var adjVal = Number(gp.diem_dieu_chinh || 0);
      var adjStr = adjVal > 0 ? ('+' + adjVal) : String(adjVal);
      var gpHsDef = Number(gp.luong_hs_muc_tieu) || 0;
      var gpHsOvr = gp.luong_hs_override != null ? Number(gp.luong_hs_override) : '';
      var gpHsEff = gpHsOvr !== '' ? gpHsOvr : gpHsDef;
      var gpCong = gp.he_so_cong != null ? Number(gp.he_so_cong) : 1;
      var gpTplOpts = (st.templates || []).filter(function (t) { return t.active || t.id === gp.template_id; }).map(function (t) {
        return '<option value="' + esc(t.id) + '"' + (gp.template_id === t.id ? ' selected' : '') + '>' + esc(t.ten + (!t.active ? ' (Đã tắt)' : '')) + '</option>';
      }).join('');
      var tplSwitchHtml = (gp.trang_thai !== 'da_chot' && canKy && gpTplOpts)
        ? '<div class="ext-kpi-row" style="margin:6px 0 10px;padding:8px 10px;border-radius:8px;background:var(--card,#fff);border:1px solid var(--line,#e2e8f0)">' +
            '<span style="font-size:12.5px;font-weight:600">Template áp dụng:</span>' +
            '<select id="gp-tpl" class="ext-kpi-inp" style="min-width:220px">' + gpTplOpts + '</select>' +
            '<label style="display:inline-flex;align-items:center;gap:5px;font-size:12.5px;cursor:pointer"><input type="checkbox" id="gp-tpl-def" checked> Lưu mặc định cho NV</label>' +
            '<button type="button" id="gp-tpl-apply" class="btn btn-soft">Đổi template</button>' +
          '</div>'
        : '<div style="font-size:12.5px;color:var(--muted);margin:4px 0 8px">Template: <b>' + esc(tplNameById(gp.template_id) || gp.template_id) + '</b></div>';
      var adjList = (gp.dieu_chinh_list && gp.dieu_chinh_list.length)
        ? gp.dieu_chinh_list
        : ((gp.diem_dieu_chinh || gp.ly_do_dieu_chinh) ? [{ diem: gp.diem_dieu_chinh || 0, ly_do: gp.ly_do_dieu_chinh || '' }] : [{ diem: 0, ly_do: '' }]);
      var adjDis = (gp.trang_thai === 'da_chot' || !canCham) ? ' disabled' : '';
      var adjRowsHtml = adjList.map(function (a, ai) {
        return '<div class="ext-kpi-row gp-adj-row" style="margin-bottom:6px">' +
          '<input type="number" step="0.5" class="ext-kpi-inp gp-adj-diem" style="width:100px" placeholder="+/- %" value="' + esc(a.diem == null ? 0 : a.diem) + '"' + adjDis + '>' +
          '<input class="ext-kpi-inp gp-adj-lydo" style="flex:1;min-width:200px" placeholder="Lý do (Thưởng sáng kiến / Vi phạm...)" value="' + esc(a.ly_do || '') + '"' + adjDis + '>' +
          (!adjDis ? '<button type="button" class="btn btn-soft gp-adj-del" data-idx="' + ai + '">Xóa</button>' : '') +
        '</div>';
      }).join('');
      gradeBox = '<div id="gp-box" class="ext-kpi-box" style="border-color:var(--pri,#2F7D4F)">' +
        '<div class="ext-kpi-row" style="justify-content:space-between">' +
          '<h3 style="margin:0;font-size:15px">Phiếu KPI: ' + esc(gp.ten_nv) + ' (' + esc(gp.ma_nv) + ') — ' + esc(gp.pb) + '</h3>' +
          '<div>Tiêu chí: <b>' + esc(gp.diem_ql) + gpU + '</b>' + (adjVal ? ' (' + esc(adjStr) + gpU + ')' : '') + ' → Tổng: <b>' + esc(gp.diem_chot) + gpU + '</b> · Hạng <b>' + esc(gp.xep_loai || '–') + '</b> · ' + (gpIsPt ? ('Thưởng: <b>' + esc(fmtVnd(gp.tien_thuong || 0)) + '</b>') : ('Thưởng <b>' + esc(gp.ti_le_thuong) + '%</b> = <b>' + esc(fmtVnd(gp.tien_thuong || 0)) + '</b>')) + '</div>' +
        '</div>' +
        tplSwitchHtml +
        (gp.nhan_xet_nv ? '<p style="font-size:13px;margin:6px 0"><b>Nhân viên tự nhận xét:</b> ' + esc(gp.nhan_xet_nv) + '</p>' : '') +
        '<div style="font-size:12px;color:var(--muted);margin:4px 0 6px">Nhập <b>Mục tiêu giao</b> và <b>Thực đạt</b> theo đơn vị; hệ thống tự tính <b>Tỉ lệ % = (Thực đạt ÷ Mục tiêu) × 100</b>. Để trống Mục tiêu nếu chấm trực tiếp %.</div>' +
        '<div class="ext-kpi-tbl-wrap"><table class="ext-tbl"><thead><tr><th>Tiêu chí</th><th>Trọng số</th><th>Mục tiêu giao</th><th>NV thực đạt / Tự chấm</th><th>QL xác nhận thực đạt</th><th>Đóng góp</th></tr></thead><tbody>' + itemRows + '</tbody></table></div>' +
        '<div class="ext-kpi-grid" style="margin-top:10px">' +
          '<div><label class="ext-kpi-lbl">Lương HS mục tiêu (HĐ/CCNS)</label><div class="ext-kpi-inp" style="background:var(--paper,#f8fafc)"><b>' + esc(fmtVnd(gpHsDef)) + '</b>' + (gpCong !== 1 ? (' · Hệ số công: <b>' + esc(Math.round(gpCong * 10000) / 100) + '%</b>') : '') + '</div></div>' +
          '<div><label class="ext-kpi-lbl">Nhập đè Lương HS mục tiêu (để trống = theo HĐ)</label><input id="gp-hs-ovr" type="number" step="100000" min="0" class="ext-kpi-inp" style="width:100%" value="' + esc(gpHsOvr) + '" placeholder="Theo HĐ: ' + esc(gpHsDef) + '"' + (gp.trang_thai === 'da_chot' || !canCham ? ' disabled' : '') + '></div>' +
          '<div><label class="ext-kpi-lbl">Tiền thưởng KPI tính được</label><div class="ext-kpi-inp" style="background:var(--paper,#f8fafc)"><b>' + esc(fmtVnd(gp.tien_thuong || 0)) + '</b> <span style="font-size:12px;color:var(--muted)">(Áp dụng: ' + esc(fmtVnd(gpHsEff)) + ')</span></div></div>' +
        '</div>' +
        '<div style="margin-top:10px">' +
          '<div class="ext-kpi-row" style="justify-content:space-between;margin-bottom:4px">' +
            '<label class="ext-kpi-lbl" style="margin:0">Cộng / Trừ điểm % trên tổng (có thể thêm nhiều dòng) · Tổng: <b id="gp-adj-sum">' + esc(adjStr) + '%</b></label>' +
            (!adjDis ? '<button type="button" id="gp-adj-add" class="btn btn-soft">+ Thêm dòng điều chỉnh</button>' : '') +
          '</div>' +
          '<div id="gp-adj-rows">' + adjRowsHtml + '</div>' +
        '</div>' +
        '<div style="margin-top:10px" class="ext-kpi-row">' +
          '<div style="flex:1;min-width:220px"><label class="ext-kpi-lbl">Nhận xét của quản lý</label>' +
          '<input id="gp-nx" class="ext-kpi-inp" style="width:100%" value="' + esc(gp.nhan_xet_ql || '') + '"' + (gp.trang_thai === 'da_chot' || !canCham ? ' disabled' : '') + '></div>' +
          '<div><label class="ext-kpi-lbl">Tuần ghi nhận cập nhật</label>' +
          '<input id="gp-tuan" type="week" class="ext-kpi-inp" value="' + esc(st.currentTuan || '') + '"' + (gp.trang_thai === 'da_chot' || !canCham ? ' disabled' : '') + '></div>' +
        '</div>' +
        '<div class="ext-acts">' +
          '<button type="button" id="gp-close" class="btn btn-soft">Đóng</button>' +
          (canKy && gp.trang_thai !== 'da_chot' ? '<button type="button" id="gp-regen" class="btn btn-soft">Regenerate</button><button type="button" id="gp-del" class="btn btn-soft">Xóa phiếu</button>' : '') +
          (canCham && gp.trang_thai !== 'da_chot' ? '<button type="button" id="gp-save" class="btn btn-soft">Lưu điểm</button><button type="button" id="gp-approve" class="btn btn-pri">Lưu & Duyệt</button>' : '') +
        '</div>' +
      '</div>';
    }

    var qNorm = (st.fltQ || '').trim().toLowerCase();
    var viewPhieus = (st.phieus || []).filter(function (ph) {
      if (!qNorm) return true;
      return String(ph.ma_nv + ' ' + ph.ten_nv + ' ' + (ph.chuc_vu || '')).toLowerCase().indexOf(qNorm) >= 0;
    });

    var selCount = 0;
    viewPhieus.forEach(function (ph) { if (st.selIds[ph.id]) selCount++; });
    var bulkBar = ((canCham || canKy) && !isLocked && viewPhieus.length)
      ? '<div class="ext-kpi-row" style="margin-bottom:8px;justify-content:space-between">' +
          '<span style="font-size:13px;color:var(--muted)">Đã chọn <b>' + selCount + '</b> phiếu</span>' +
          '<div class="ext-kpi-row" style="margin:0">' +
            (canCham ? '<button type="button" id="kc-approve-sel" class="btn btn-pri"' + (selCount ? '' : ' disabled') + '>Duyệt đã chọn</button>' : '') +
            (canKy ? '<button type="button" id="kc-regen-sel" class="btn btn-soft"' + (selCount ? '' : ' disabled') + '>Regenerate đã chọn</button>' : '') +
            (canKy ? '<button type="button" id="kc-del-sel" class="btn btn-soft"' + (selCount ? '' : ' disabled') + '>Xóa đã chọn</button>' : '') +
          '</div>' +
        '</div>'
      : '';

    var sumBonusMoney = 0;
    var rowsHtml = viewPhieus.map(function (ph) {
      var checked = st.selIds[ph.id] ? ' checked' : '';
      var disChk = ph.trang_thai === 'da_chot' ? ' disabled' : '';
      var hsDef = Number(ph.luong_hs_muc_tieu) || 0;
      var hasOvr = ph.luong_hs_override != null;
      var hsEff = hasOvr ? Number(ph.luong_hs_override) : hsDef;
      var money = Number(ph.tien_thuong) || 0;
      sumBonusMoney += money;
      var hsCell = esc(fmtVnd(hsEff)) + (hasOvr ? '<div class="ext-req-meta" style="color:#b45309">Đã nhập đè (HĐ: ' + esc(fmtVnd(hsDef)) + ')</div>' : '');
      var tplNm = tplNameById(ph.template_id);
      var subMeta = (ph.chuc_vu || '') + (tplNm ? ((ph.chuc_vu ? ' · ' : '') + tplNm) : '');
      var ptRow = isPointPh(ph);
      var rU = ptRow ? ' điểm' : '%';
      return '<tr>' +
        '<td><input type="checkbox" class="kc-sel" data-id="' + esc(ph.id) + '"' + checked + disChk + '></td>' +
        '<td><b>' + esc(ph.ma_nv) + '</b></td>' +
        '<td>' + esc(ph.ten_nv) + '<div class="ext-req-meta">' + esc(subMeta) + '</div></td>' +
        '<td>' + esc(ph.pb || '') + '</td>' +
        '<td>' + esc(ph.diem_tu_cham) + rU + '</td>' +
        '<td><b>' + esc(ph.diem_chot) + rU + '</b></td>' +
        '<td><b>' + esc(ph.xep_loai || '–') + '</b></td>' +
        '<td>' + (ptRow ? '<span style="color:var(--muted);font-size:12px">Theo mốc điểm</span>' : hsCell) + '</td>' +
        '<td>' + (ptRow ? '–' : (esc(ph.ti_le_thuong) + '%')) + '</td>' +
        '<td><b>' + esc(fmtVnd(money)) + '</b></td>' +
        '<td>' + statusBadge(ph.trang_thai) + '</td>' +
        '<td><button type="button" class="btn btn-soft" data-gp="' + esc(ph.id) + '">Chi tiết</button></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="12" style="color:var(--muted)">' + (qNorm ? 'Không tìm thấy nhân viên phù hợp.' : 'Chưa có phiếu KPI cho tháng này. Bấm "Mở kỳ / Sinh phiếu" để khởi tạo.') + '</td></tr>';

    var totalBar = viewPhieus.length
      ? '<div class="ext-kpi-row" style="justify-content:flex-end;margin-bottom:8px"><span style="font-size:13.5px">Tổng quỹ thưởng KPI (' + viewPhieus.length + ' phiếu): <b style="color:var(--pri,#2F7D4F)">' + esc(fmtVnd(sumBonusMoney)) + '</b></span></div>'
      : '';

    var phieuTableHtml = viewPhieus.length
      ? '<div class="ext-kpi-tbl-wrap"><table class="ext-tbl"><thead><tr><th><input type="checkbox" id="kc-sel-all"></th><th>Mã NV</th><th>Họ tên</th><th>Phòng ban</th><th>Tự chấm</th><th>Điểm KPI</th><th>Xếp loại</th><th>Lương HS mục tiêu</th><th>Thưởng %</th><th>Tiền thưởng KPI</th><th>Trạng thái</th><th></th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>'
      : '<div class="ext-kpi-empty"><div><b>' + (qNorm ? 'Không tìm thấy nhân viên phù hợp' : 'Chưa có phiếu KPI cho tháng ' + esc(st.thang)) + '</b></div>' +
        '<div style="font-size:13px;margin:4px 0 0">' + (qNorm ? 'Thử xóa từ khóa tìm kiếm hoặc đổi bộ lọc Phòng ban / Trạng thái.' : 'Bấm nút <b>Mở kỳ / Sinh phiếu</b> ở trên để tự động tạo phiếu KPI cho nhân viên theo Template.') + '</div></div>';

    bd.innerHTML = kyBar + createBox + gradeBox + bulkBar + totalBar + phieuTableHtml;

    var thInp = document.getElementById('kc-thang');
    if (thInp) thInp.onchange = function () { st.thang = thInp.value || curYm(); st.gradePhieu = null; st.createPhieu = null; st.selIds = {}; loadTabData().then(drawKpiWorkspace); };
    var qInp = document.getElementById('kc-q');
    if (qInp) qInp.oninput = function () {
      var pos = qInp.selectionStart;
      st.fltQ = qInp.value;
      drawKpiWorkspace();
      var el2 = document.getElementById('kc-q');
      if (el2) { el2.focus(); try { el2.setSelectionRange(pos, pos); } catch (ex) {} }
    };
    var pbSel = document.getElementById('kc-pb');
    if (pbSel) pbSel.onchange = function () { st.fltPb = pbSel.value; loadTabData().then(drawKpiWorkspace); };
    var stSel = document.getElementById('kc-st');
    if (stSel) stSel.onchange = function () { st.fltSt = stSel.value; loadTabData().then(drawKpiWorkspace); };

    var openBtn = document.getElementById('kc-open');
    if (openBtn) openBtn.onclick = function () {
      var hanEl = document.getElementById('kc-han');
      api('/api/ext/kpi/ky/open', { method: 'POST', body: { uid: st.uid, thang: st.thang, han_tu_cham: hanEl ? hanEl.value : '' } }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Mở kỳ thất bại'; st.msg = ''; }
        else { st.err = ''; st.msg = 'Đã mở kỳ ' + st.thang + ' (tạo mới ' + r.created + ' phiếu).'; }
        loadTabData().then(drawKpiWorkspace);
      });
    };
    var addOneBtn = document.getElementById('kc-add-one');
    if (addOneBtn) addOneBtn.onclick = function () {
      api('/api/ext/kpi/phieu/candidates?uid=' + encodeURIComponent(st.uid) + '&thang=' + encodeURIComponent(st.thang)).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Không tải được danh sách nhân viên'; drawKpiWorkspace(); return; }
        var cands = r.items || [];
        var first = cands[0] || null;
        var defTpl = (first && first.suggested_template_id) || (activeTpls[0] ? activeTpls[0].id : '');
        st.createPhieu = {
          candidates: cands,
          ma_nv: first ? first.ma_nv : '',
          template_id: defTpl,
          save_default: true
        };
        st.gradePhieu = null;
        drawKpiWorkspace();
      });
    };
    function syncCreateTargets() {
      var wrap = document.getElementById('cp-targets-wrap');
      if (wrap && st.createPhieu) wrap.innerHTML = renderCreateTargetsHtml(st.createPhieu.template_id);
    }
    var cpEmp = document.getElementById('cp-emp');
    if (cpEmp && st.createPhieu) cpEmp.onchange = function () {
      st.createPhieu.ma_nv = cpEmp.value;
      var cands = st.createPhieu.candidates || [];
      for (var ci = 0; ci < cands.length; ci++) {
        if (cands[ci].ma_nv === cpEmp.value && cands[ci].suggested_template_id) {
          st.createPhieu.template_id = cands[ci].suggested_template_id;
          var cpTplEl = document.getElementById('cp-tpl');
          if (cpTplEl) cpTplEl.value = st.createPhieu.template_id;
          syncCreateTargets();
          break;
        }
      }
    };
    var cpTpl = document.getElementById('cp-tpl');
    if (cpTpl && st.createPhieu) cpTpl.onchange = function () {
      st.createPhieu.template_id = cpTpl.value;
      syncCreateTargets();
    };
    var cpCancel = document.getElementById('cp-cancel');
    if (cpCancel) cpCancel.onclick = function () { st.createPhieu = null; drawKpiWorkspace(); };
    var cpSave = document.getElementById('cp-save');
    if (cpSave) cpSave.onclick = function () {
      var empEl = document.getElementById('cp-emp');
      var tplEl = document.getElementById('cp-tpl');
      var defEl = document.getElementById('cp-def');
      var cpTargets = {};
      bd.querySelectorAll('.cp-tgt').forEach(function (inp) {
        cpTargets[inp.getAttribute('data-kho')] = inp.value;
      });
      api('/api/ext/kpi/phieu/create', {
        method: 'POST',
        body: {
          uid: st.uid,
          thang: st.thang,
          ma_nv: empEl ? empEl.value : '',
          template_id: tplEl ? tplEl.value : '',
          save_default: !!(defEl && defEl.checked),
          targets: cpTargets
        }
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Lập phiếu thất bại'; st.msg = ''; drawKpiWorkspace(); return; }
        st.err = ''; st.msg = 'Đã lập phiếu KPI cá nhân.'; st.createPhieu = null;
        loadTabData().then(drawKpiWorkspace);
      });
    };
    var recalcBtn = document.getElementById('kc-recalc');
    if (recalcBtn) recalcBtn.onclick = function () {
      api('/api/ext/kpi/ky/recalc-auto', { method: 'POST', body: { uid: st.uid, thang: st.thang } }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Tính lại thất bại'; st.msg = ''; }
        else { st.err = ''; st.msg = 'Đã tính lại điểm tự động cho ' + r.updated + ' phiếu.'; }
        loadTabData().then(drawKpiWorkspace);
      });
    };
    var lockBtn = document.getElementById('kc-lock');
    if (lockBtn) lockBtn.onclick = function () {
      if (!confirm('Chốt kỳ KPI tháng ' + st.thang + '? Toàn bộ phiếu sẽ khóa sửa.')) return;
      api('/api/ext/kpi/ky/lock', { method: 'POST', body: { uid: st.uid, thang: st.thang } }).then(function (r) {
        if (r && r.ok) { st.err = ''; st.msg = 'Đã chốt kỳ ' + st.thang + '.'; st.gradePhieu = null; }
        loadTabData().then(drawKpiWorkspace);
      });
    };
    var unlockBtn = document.getElementById('kc-unlock');
    if (unlockBtn) unlockBtn.onclick = function () {
      api('/api/ext/kpi/ky/unlock', { method: 'POST', body: { uid: st.uid, thang: st.thang } }).then(function (r) {
        if (r && r.ok) { st.err = ''; st.msg = 'Đã mở khóa kỳ ' + st.thang + '.'; }
        loadTabData().then(drawKpiWorkspace);
      });
    };

    bd.querySelectorAll('[data-gp]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-gp');
        for (var j = 0; j < st.phieus.length; j++) {
          if (st.phieus[j].id === id) { st.gradePhieu = st.phieus[j]; break; }
        }
        drawKpiWorkspace();
        var gpEl = document.getElementById('gp-box');
        if (gpEl && gpEl.scrollIntoView) gpEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
    });

    var gpClose = document.getElementById('gp-close');
    if (gpClose) gpClose.onclick = function () { st.gradePhieu = null; drawKpiWorkspace(); };
    var gpTplApply = document.getElementById('gp-tpl-apply');
    if (gpTplApply && gp) gpTplApply.onclick = function () {
      var tplEl = document.getElementById('gp-tpl');
      var defEl = document.getElementById('gp-tpl-def');
      var newTid = tplEl ? tplEl.value : '';
      if (!newTid) return;
      api('/api/ext/kpi/phieu/set-template', {
        method: 'POST',
        body: {
          uid: st.uid,
          id: gp.id,
          template_id: newTid,
          save_default: !!(defEl && defEl.checked)
        }
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Đổi template thất bại'; st.msg = ''; drawKpiWorkspace(); return; }
        st.err = ''; st.msg = 'Đã đổi Template cho phiếu ' + gp.ma_nv + '.';
        loadTabData().then(function () {
          for (var j = 0; j < st.phieus.length; j++) {
            if (st.phieus[j].id === gp.id) { st.gradePhieu = st.phieus[j]; break; }
          }
          drawKpiWorkspace();
        });
      });
    };

    function runRegen(ids, label) {
      if (!confirm('Regenerate ' + label + ' theo Template hiện tại? Điểm tự chấm/quản lý của tiêu chí trùng vẫn được giữ lại.')) return;
      api('/api/ext/kpi/phieu/regenerate', {
        method: 'POST',
        body: { uid: st.uid, thang: st.thang, ids: ids }
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Regenerate thất bại'; st.msg = ''; drawKpiWorkspace(); return; }
        st.err = ''; st.msg = 'Đã regenerate ' + r.regenerated + ' phiếu' + (r.skipped ? ' (bỏ qua ' + r.skipped + ')' : '') + '.';
        st.selIds = {}; st.gradePhieu = null;
        loadTabData().then(drawKpiWorkspace);
      });
    }
    function runDelPhieu(ids) {
      if (!confirm('Xóa ' + ids.length + ' phiếu KPI đã chọn? Thao tác này không hoàn tác được.')) return;
      api('/api/ext/kpi/phieu/delete', {
        method: 'POST',
        body: { uid: st.uid, ids: ids }
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Xóa thất bại'; st.msg = ''; drawKpiWorkspace(); return; }
        st.err = ''; st.msg = 'Đã xóa ' + r.deleted + ' phiếu' + (r.skipped ? ' (bỏ qua ' + r.skipped + ')' : '') + '.';
        st.selIds = {}; st.gradePhieu = null;
        loadTabData().then(drawKpiWorkspace);
      });
    }

    var selAll = document.getElementById('kc-sel-all');
    if (selAll) selAll.onchange = function () {
      viewPhieus.forEach(function (ph) {
        if (ph.trang_thai !== 'da_chot') {
          if (selAll.checked) st.selIds[ph.id] = true;
          else delete st.selIds[ph.id];
        }
      });
      drawKpiWorkspace();
    };
    bd.querySelectorAll('.kc-sel').forEach(function (chk) {
      chk.onchange = function () {
        var id = chk.getAttribute('data-id');
        if (chk.checked) st.selIds[id] = true;
        else delete st.selIds[id];
        drawKpiWorkspace();
      };
    });
    var appSel = document.getElementById('kc-approve-sel');
    if (appSel) appSel.onclick = function () {
      var ids = Object.keys(st.selIds).filter(function (k) { return st.selIds[k]; });
      if (!ids.length || !confirm('Duyệt ' + ids.length + ' phiếu KPI đã chọn theo điểm hiện tại?')) return;
      api('/api/ext/kpi/phieu/approve-bulk', {
        method: 'POST',
        body: { uid: st.uid, ids: ids }
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Duyệt hàng loạt thất bại'; st.msg = ''; drawKpiWorkspace(); return; }
        st.err = ''; st.msg = 'Đã duyệt ' + r.approved + ' phiếu' + (r.skipped ? ' (bỏ qua ' + r.skipped + ')' : '') + '.';
        st.selIds = {}; st.gradePhieu = null;
        loadTabData().then(drawKpiWorkspace);
      });
    };
    var regenAll = document.getElementById('kc-regen-all');
    if (regenAll) regenAll.onclick = function () { runRegen([], 'toàn bộ phiếu chưa chốt kỳ ' + st.thang); };
    var regenSel = document.getElementById('kc-regen-sel');
    if (regenSel) regenSel.onclick = function () {
      var ids = Object.keys(st.selIds).filter(function (k) { return st.selIds[k]; });
      if (ids.length) runRegen(ids, ids.length + ' phiếu đã chọn');
    };
    var delSel = document.getElementById('kc-del-sel');
    if (delSel) delSel.onclick = function () {
      var ids = Object.keys(st.selIds).filter(function (k) { return st.selIds[k]; });
      if (ids.length) runDelPhieu(ids);
    };
    var gpRegen = document.getElementById('gp-regen');
    if (gpRegen && gp) gpRegen.onclick = function () { runRegen([gp.id], 'phiếu ' + gp.ma_nv); };
    var gpDel = document.getElementById('gp-del');
    if (gpDel && gp) gpDel.onclick = function () { runDelPhieu([gp.id]); };

    var gpItemByKho = {};
    if (gp && gp.chi_tiet) {
      gp.chi_tiet.forEach(function (it) { gpItemByKho[it.kho_id] = it; });
    }
    bd.querySelectorAll('.gp-act').forEach(function (inp) {
      inp.oninput = function () {
        var kid = inp.getAttribute('data-kho');
        var itObj = gpItemByKho[kid] || {};
        var tgtEl = bd.querySelector('.gp-tgt[data-kho="' + kid + '"]');
        var tgtRaw = tgtEl ? tgtEl.value : inp.getAttribute('data-tgt');
        var tgt = (tgtRaw === '' || tgtRaw == null) ? null : Number(tgtRaw);
        var capRaw = inp.getAttribute('data-cap');
        var out = bd.querySelector('.gp-act-pct[data-kho="' + kid + '"]');
        if (!out) return;
        if (inp.value === '' || (normHuong(itObj.huong_tinh) === 'tang' && (!tgt || tgt <= 0))) {
          out.innerHTML = '→ <b>–</b>'; return;
        }
        var pct = calcScoreByDirEs5(inp.value, tgt, itObj.huong_tinh, itObj.cong_thuc, capRaw === '' ? null : Number(capRaw));
        out.innerHTML = '→ <b>' + pct + '%</b>';
      };
    });
    bd.querySelectorAll('.gp-tgt').forEach(function (tEl) {
      tEl.oninput = function () {
        var kid = tEl.getAttribute('data-kho');
        var actEl = bd.querySelector('.gp-act[data-kho="' + kid + '"]');
        if (actEl && actEl.oninput) actEl.oninput();
      };
    });

    function refreshAdjSum() {
      var s = 0;
      bd.querySelectorAll('.gp-adj-diem').forEach(function (el) { s += Number(el.value || 0); });
      s = Math.round(s * 100) / 100;
      var sumEl = document.getElementById('gp-adj-sum');
      if (sumEl) sumEl.textContent = (s > 0 ? ('+' + s) : String(s)) + '%';
    }
    function bindAdjRowEvents() {
      bd.querySelectorAll('.gp-adj-diem').forEach(function (el) { el.oninput = refreshAdjSum; });
      bd.querySelectorAll('.gp-adj-del').forEach(function (btn) {
        btn.onclick = function () {
          var row = btn.parentNode;
          if (row && row.parentNode) row.parentNode.removeChild(row);
          refreshAdjSum();
        };
      });
    }
    bindAdjRowEvents();
    var adjAddBtn = document.getElementById('gp-adj-add');
    if (adjAddBtn) adjAddBtn.onclick = function () {
      var wrap = document.getElementById('gp-adj-rows');
      if (!wrap) return;
      var div = document.createElement('div');
      div.className = 'ext-kpi-row gp-adj-row';
      div.style.marginBottom = '6px';
      div.innerHTML = '<input type="number" step="0.5" class="ext-kpi-inp gp-adj-diem" style="width:100px" placeholder="+/- %" value="0">' +
        '<input class="ext-kpi-inp gp-adj-lydo" style="flex:1;min-width:200px" placeholder="Lý do (Thưởng sáng kiến / Vi phạm...)" value="">' +
        '<button type="button" class="btn btn-soft gp-adj-del">Xóa</button>';
      wrap.appendChild(div);
      bindAdjRowEvents();
    };

    function submitGrade(approve) {
      var scores = {};
      bd.querySelectorAll('.gp-inp').forEach(function (inp) {
        scores[inp.getAttribute('data-kho')] = inp.value;
      });
      var actualsQl = {};
      bd.querySelectorAll('.gp-act').forEach(function (inp) {
        actualsQl[inp.getAttribute('data-kho')] = inp.value;
      });
      var targets = {};
      bd.querySelectorAll('.gp-tgt').forEach(function (inp) {
        targets[inp.getAttribute('data-kho')] = inp.value;
      });
      var impacts = {};
      bd.querySelectorAll('.gp-tdl').forEach(function (sel) {
        impacts[sel.getAttribute('data-kho')] = Number(sel.value);
      });
      var tuanEl = document.getElementById('gp-tuan');
      var adjList = [];
      bd.querySelectorAll('.gp-adj-row').forEach(function (row) {
        var dEl = row.querySelector('.gp-adj-diem');
        var rEl = row.querySelector('.gp-adj-lydo');
        var d = dEl ? Number(dEl.value || 0) : 0;
        var r = rEl ? rEl.value.trim() : '';
        if (d || r) adjList.push({ diem: d, ly_do: r });
      });
      var nx = document.getElementById('gp-nx');
      var hsOvrEl = document.getElementById('gp-hs-ovr');
      var hsOvrRaw = hsOvrEl ? hsOvrEl.value.trim() : '';
      api('/api/ext/kpi/phieu/grade', {
        method: 'POST',
        body: {
          uid: st.uid,
          id: gp.id,
          scores: scores,
          actuals_ql: actualsQl,
          targets: targets,
          tac_dong_luong: impacts,
          tuan: tuanEl ? tuanEl.value : '',
          luong_hs_override: hsOvrRaw === '' ? null : Number(hsOvrRaw),
          dieu_chinh_list: adjList,
          nhan_xet_ql: nx ? nx.value : '',
          approve: approve
        }
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Lưu thất bại'; st.msg = ''; drawKpiWorkspace(); return; }
        st.err = '';
        st.msg = (approve ? 'Đã duyệt' : 'Đã lưu') + ' phiếu ' + gp.ma_nv + ': ' + r.diem_chot + '% (' + r.xep_loai + ') · Thưởng: ' + fmtVnd(r.tien_thuong || 0);
        st.gradePhieu = null;
        loadTabData().then(drawKpiWorkspace);
      });
    }
    var gpSave = document.getElementById('gp-save');
    if (gpSave) gpSave.onclick = function () { submitGrade(false); };
    var gpApp = document.getElementById('gp-approve');
    if (gpApp) gpApp.onclick = function () { submitGrade(true); };
  }

  // ---------- TAB 6: BANG KE DU LIEU NGOAI ----------
  function renderBangKeTab(bd) {
    var rowsHtml = (st.bangKe || []).map(function (r) {
      return '<tr>' +
        '<td><b>' + esc(r.ma_nv) + '</b></td>' +
        '<td>' + esc(r.ma_chi_so) + '</td>' +
        '<td><b>' + esc(r.gia_tri) + '</b></td>' +
        '<td>' + esc(r.ngay || '') + '</td>' +
        '<td>' + esc(r.nguon_day || '') + '</td>' +
        '<td>' + esc(r.ghi_chu || '') + '</td>' +
        '<td><button type="button" class="btn btn-soft" data-bkdel="' + esc(r.id) + '">Xóa</button></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="7" style="color:var(--muted)">Chưa có dữ liệu bảng kê cho tháng này.</td></tr>';

    bd.innerHTML =
      '<div class="ext-kpi-box">' +
        '<div class="ext-kpi-row">' +
          '<label style="font-size:13px;font-weight:600">Tháng:</label>' +
          '<input id="bk-thang" type="month" class="ext-kpi-inp" value="' + esc(st.thang) + '">' +
          '<input id="bk-code" class="ext-kpi-inp" placeholder="Lọc mã chỉ số (VD: rating)" value="' + esc(st.bkCode) + '">' +
          '<button type="button" id="bk-flt" class="btn btn-soft">Lọc</button>' +
        '</div>' +
        '<label class="ext-kpi-lbl" style="margin-top:8px">Import nhanh CSV / dán từ Excel (mỗi dòng: <code>ma_nv,ma_chi_so,gia_tri,ghi_chu</code>)</label>' +
        '<textarea id="bk-csv" class="ext-kpi-inp" rows="4" style="width:100%;font-family:monospace" placeholder="NV001,rating,5,Khach hang A khen&#10;NV001,rating,4.5,Khach hang B"></textarea>' +
        '<div class="ext-acts" style="justify-content:space-between">' +
          '<div class="ext-kpi-row" style="margin:0"><input id="bk-file" type="file" accept=".csv,.txt"><button type="button" id="bk-sample" class="btn btn-soft">Tải CSV mẫu</button></div>' +
          '<button type="button" id="bk-import" class="btn btn-pri">Nhập dữ liệu bảng kê</button>' +
        '</div>' +
      '</div>' +
      '<div class="ext-kpi-tbl-wrap"><table class="ext-tbl"><thead><tr><th>Mã NV</th><th>Mã chỉ số</th><th>Giá trị</th><th>Ngày</th><th>Nguồn</th><th>Ghi chú</th><th></th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';

    var bkSample = document.getElementById('bk-sample');
    if (bkSample) bkSample.onclick = function () {
      var csv = '\uFEFFma_nv,ma_chi_so,gia_tri,ghi_chu\r\nNV001,rating_kh,5,Khach hang danh gia tot\r\n';
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'mau_bang_ke_kpi.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };

    var thEl = document.getElementById('bk-thang');
    if (thEl) thEl.onchange = function () { st.thang = thEl.value || curYm(); loadTabData().then(drawKpiWorkspace); };
    var fltBtn = document.getElementById('bk-flt');
    if (fltBtn) fltBtn.onclick = function () {
      st.bkCode = document.getElementById('bk-code').value;
      loadTabData().then(drawKpiWorkspace);
    };
    var fileInp = document.getElementById('bk-file');
    if (fileInp) fileInp.onchange = function () {
      var f = fileInp.files && fileInp.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var ta = document.getElementById('bk-csv');
        if (ta) ta.value = String(rd.result || '');
      };
      rd.readAsText(f);
    };
    var impBtn = document.getElementById('bk-import');
    if (impBtn) impBtn.onclick = function () {
      var raw = (document.getElementById('bk-csv').value || '').trim();
      if (!raw) { st.err = 'Chưa có dữ liệu CSV để nhập.'; drawKpiWorkspace(); return; }
      var lines = raw.split(/\r?\n/);
      var items = [];
      for (var i = 0; i < lines.length; i++) {
        var ln = lines[i].trim();
        if (!ln) continue;
        var parts = ln.split(/[\t,;]/);
        if (i === 0 && /ma_nv/i.test(parts[0])) continue;
        if (parts.length < 3) continue;
        items.push({
          ma_nv: parts[0].trim(),
          ma_chi_so: parts[1].trim(),
          gia_tri: Number(parts[2].trim()),
          ghi_chu: (parts[3] || '').trim()
        });
      }
      api('/api/ext/kpi/bang-ke/import', {
        method: 'POST',
        body: { uid: st.uid, thang: st.thang, nguon_day: 'csv', items: items }
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Nhập thất bại'; st.msg = ''; drawKpiWorkspace(); return; }
        st.err = ''; st.msg = 'Đã nhập ' + r.inserted + ' dòng vào bảng kê.';
        loadTabData().then(drawKpiWorkspace);
      });
    };
    bd.querySelectorAll('[data-bkdel]').forEach(function (b) {
      b.onclick = function () {
        api('/api/ext/kpi/bang-ke/delete', {
          method: 'POST',
          body: { uid: st.uid, id: b.getAttribute('data-bkdel') }
        }).then(function () { loadTabData().then(drawKpiWorkspace); });
      };
    });
  }

  // ---------- TAB 7: BAO CAO & XUAT CSV ----------
  function renderBaoCaoTab(bd) {
    var rep = st.report;
    var sum = (rep && rep.summary) || { tong_nv: 0, da_duyet_chot: 0, diem_tb: 0, thuong_tb: 0, tong_tien_thuong: 0, by_grade: {} };
    var exportUrl = '/api/ext/kpi/report/export?uid=' + encodeURIComponent(st.uid) + '&thang=' + encodeURIComponent(st.thang);
    var exportWeeklyUrl = exportUrl + '&mode=weekly';

    var gradeChips = Object.keys(sum.by_grade || {}).sort().map(function (g) {
      return '<span class="ext-kpi-badge ext-kb-auto" style="margin-right:6px">' + esc(g) + ': ' + esc(sum.by_grade[g]) + '</span>';
    }).join('') || '<span style="color:var(--muted)">Chưa có dữ liệu</span>';

    var pbRows = ((rep && rep.by_pb) || []).map(function (p) {
      var gStr = Object.keys(p.grades || {}).sort().map(function (g) {
        return esc(g) + ': ' + esc(p.grades[g]);
      }).join(' · ');
      return '<tr>' +
        '<td><b>' + esc(p.pb) + '</b></td>' +
        '<td>' + esc(p.so_nv) + '</td>' +
        '<td><b>' + esc(p.diem_tb) + '%</b></td>' +
        '<td><b>' + esc(p.thuong_tb) + '%</b></td>' +
        '<td><b>' + esc(fmtVnd(p.tong_tien_thuong || 0)) + '</b></td>' +
        '<td>' + gStr + '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="6" style="color:var(--muted)">Chưa có phiếu KPI cho tháng này.</td></tr>';

    var refStats = (rep && rep.ref_stats) || [];
    var refRows = refStats.map(function (rs) {
      return '<tr>' +
        '<td><b>' + esc(rs.ten) + '</b></td>' +
        '<td>' + esc(rs.don_vi || '–') + '</td>' +
        '<td>' + esc(rs.so_co_kq) + ' / ' + esc(rs.so_nv) + '</td>' +
        '<td>' + (rs.thuc_dat_tb != null ? ('<b>' + esc(rs.thuc_dat_tb) + (rs.don_vi ? ' ' + esc(rs.don_vi) : '') + '</b>') : '–') + '</td>' +
        '<td><b>' + esc(rs.diem_tb_pct) + '%</b></td>' +
      '</tr>';
    }).join('');
    var refSection = refStats.length
      ? '<div class="ext-kpi-box" style="margin-top:14px">' +
          '<h3 style="margin:0 0 8px;font-size:15px">Thống kê tiêu chí tham khảo / vùng đệm (Không tác động bảng lương)</h3>' +
          '<div class="ext-kpi-tbl-wrap"><table class="ext-tbl"><thead><tr><th>Tiêu chí</th><th>ĐVT</th><th>Số NV có kết quả</th><th>Thực đạt TB</th><th>Đạt % TB</th></tr></thead><tbody>' + refRows + '</tbody></table></div>' +
        '</div>'
      : '';

    var wkRep = (rep && rep.weekly_report) || { weeks: [], rows: [] };
    var wkWeeks = wkRep.weeks || [];
    var wkFilter = st.repWkTdl || '';
    var wkRowsFiltered = (wkRep.rows || []).filter(function (r) {
      if (wkFilter === '1') return r.tac_dong_luong !== 0;
      if (wkFilter === '0') return r.tac_dong_luong === 0;
      return true;
    });
    var wkTh = wkWeeks.map(function (w) { return '<th>' + esc(w) + '</th>'; }).join('');
    var wkTr = wkRowsFiltered.map(function (r) {
      var dv = r.don_vi ? (' ' + esc(r.don_vi)) : '';
      var tdlB = r.tac_dong_luong === 0
        ? '<span class="ext-kpi-badge ext-kb-off">Chỉ đo đếm</span>'
        : '<span class="ext-kpi-badge ext-kb-on">Tính lương</span>';
      var wTds = wkWeeks.map(function (w) {
        var c = r.by_week && r.by_week[w];
        if (!c) return '<td style="color:var(--muted)">–</td>';
        var v = c.thuc_dat != null ? ('<b>' + esc(c.thuc_dat) + dv + '</b>') : (c.diem_pct != null ? ('<b>' + esc(c.diem_pct) + '%</b>') : '–');
        return '<td>' + v + '<div class="ext-req-meta">Lần ' + esc(c.lan_thu) + (c.so_lan > 1 ? ('/' + esc(c.so_lan) + ' lần') : '') + '</div></td>';
      }).join('');
      var logItems = (r.logs || []).slice().reverse().map(function (lg) {
        var v = lg.thuc_dat != null ? (esc(lg.thuc_dat) + dv + (lg.diem_pct != null ? ' (' + esc(lg.diem_pct) + '%)' : '')) : (lg.diem_pct != null ? (esc(lg.diem_pct) + '%') : '–');
        return '<li><b>' + esc(lg.tuan) + ' · Lần ' + esc(lg.lan_thu) + '</b>: ' + v + ' — ' + esc(lg.vai_tro === 'ql' ? 'QL' : 'NV') + ' ' + esc(lg.nguoi_nhap) + '</li>';
      }).join('');
      return '<tr>' +
        '<td><b>' + esc(r.ma_nv) + '</b><div class="ext-req-meta">' + esc(r.ten_nv) + (r.pb ? ' · ' + esc(r.pb) : '') + '</div></td>' +
        '<td><b>' + esc(r.ten_chi_so) + '</b><div>' + tdlB + '</div></td>' +
        wTds +
        '<td><details><summary style="cursor:pointer;font-size:12px;color:var(--pri,#2F7D4F);font-weight:600">' + (r.logs ? r.logs.length : 0) + ' lần nhập</summary><ul style="margin:4px 0 0;padding-left:16px;font-size:11.5px">' + logItems + '</ul></details></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="' + (3 + wkWeeks.length) + '" style="color:var(--muted)">Chưa có dữ liệu cập nhật kết quả theo tuần trong tháng này.</td></tr>';

    var weeklySection =
      '<div class="ext-kpi-box" style="margin-top:14px">' +
        '<div class="ext-kpi-row" style="justify-content:space-between;margin-bottom:8px">' +
          '<h3 style="margin:0;font-size:15px">Tổng hợp kết quả theo tuần &amp; Lịch sử cập nhật</h3>' +
          '<div class="ext-kpi-row" style="margin:0">' +
            '<select id="bc-wk-tdl" class="ext-kpi-inp">' +
              '<option value=""' + (wkFilter === '' ? ' selected' : '') + '>Tất cả phân loại</option>' +
              '<option value="1"' + (wkFilter === '1' ? ' selected' : '') + '>Tác động bảng lương</option>' +
              '<option value="0"' + (wkFilter === '0' ? ' selected' : '') + '>Chỉ đo đếm (Không tính lương)</option>' +
            '</select>' +
            '<a class="btn btn-soft" href="' + exportWeeklyUrl + '" target="_blank" rel="noopener">Xuất CSV theo tuần</a>' +
          '</div>' +
        '</div>' +
        '<div style="font-size:12px;color:var(--muted);margin-bottom:8px">Mỗi tuần lấy giá trị lần cập nhật mới nhất làm đại diện cho tuần đó; bấm vào cột Lịch sử để xem toàn bộ các lần cập nhật.</div>' +
        '<div class="ext-kpi-tbl-wrap"><table class="ext-tbl"><thead><tr><th>Nhân viên</th><th>Tiêu chí KPI</th>' + wkTh + '<th>Lịch sử</th></tr></thead><tbody>' + wkTr + '</tbody></table></div>' +
      '</div>';

    bd.innerHTML =
      '<div class="ext-kpi-box">' +
        '<div class="ext-kpi-row" style="justify-content:space-between">' +
          '<div class="ext-kpi-row" style="margin:0">' +
            '<label style="font-size:13px;font-weight:600">Tháng báo cáo:</label>' +
            '<input id="bc-thang" type="month" class="ext-kpi-inp" value="' + esc(st.thang) + '">' +
          '</div>' +
          '<a class="btn btn-pri" href="' + exportUrl + '" target="_blank" rel="noopener">Xuất CSV bảng lương thưởng KPI</a>' +
        '</div>' +
      '</div>' +
      '<div class="ext-kpi-grid" style="margin-bottom:12px">' +
        '<div class="ext-kpi-box"><div class="ext-kpi-lbl">Tổng số nhân viên</div><div style="font-size:22px;font-weight:700">' + esc(sum.tong_nv) + '</div></div>' +
        '<div class="ext-kpi-box"><div class="ext-kpi-lbl">Đã duyệt / Chốt</div><div style="font-size:22px;font-weight:700">' + esc(sum.da_duyet_chot) + ' / ' + esc(sum.tong_nv) + '</div></div>' +
        '<div class="ext-kpi-box"><div class="ext-kpi-lbl">Điểm KPI trung bình</div><div style="font-size:22px;font-weight:700">' + esc(sum.diem_tb) + '%</div></div>' +
        '<div class="ext-kpi-box"><div class="ext-kpi-lbl">Tỉ lệ thưởng trung bình</div><div style="font-size:22px;font-weight:700">' + esc(sum.thuong_tb) + '%</div></div>' +
        '<div class="ext-kpi-box"><div class="ext-kpi-lbl">Tổng quỹ thưởng KPI</div><div style="font-size:20px;font-weight:700;color:var(--pri,#2F7D4F)">' + esc(fmtVnd(sum.tong_tien_thuong || 0)) + '</div></div>' +
      '</div>' +
      '<div class="ext-kpi-box"><div class="ext-kpi-lbl">Phân bổ xếp loại toàn đơn vị</div><div>' + gradeChips + '</div></div>' +
      '<table class="ext-tbl"><thead><tr><th>Phòng ban</th><th>Số NV</th><th>Điểm KPI TB</th><th>Thưởng TB</th><th>Tổng thưởng KPI</th><th>Phân bổ hạng</th></tr></thead><tbody>' + pbRows + '</tbody></table>' +
      refSection +
      weeklySection;

    var thEl = document.getElementById('bc-thang');
    if (thEl) thEl.onchange = function () { st.thang = thEl.value || curYm(); loadTabData().then(drawKpiWorkspace); };
    var wkFltEl = document.getElementById('bc-wk-tdl');
    if (wkFltEl) wkFltEl.onchange = function () { st.repWkTdl = wkFltEl.value; drawKpiWorkspace(); };
  }

  function init() {
    ensureKpiNav();
    loadContext('').then(function () {
      ensureKpiNav();
      if (location.hash === '#ext-kpi') renderKpiPage();
    });
    var navEl = document.getElementById('nav');
    if (navEl && window.MutationObserver) {
      new MutationObserver(function () {
        ensureKpiNav();
      }).observe(navEl, { childList: true });
    }
    var pgEl = document.getElementById('page');
    if (pgEl && window.MutationObserver) {
      new MutationObserver(function () {
        if (location.hash === '#ext-kpi' && !document.getElementById('ext-kpi-body') && !document.getElementById('ext-kpi-loading') && !document.getElementById('ext-kpi-err')) {
          setTimeout(renderKpiPage, 0);
        }
      }).observe(pgEl, { childList: true });
    }
    window.addEventListener('hashchange', function () {
      if (location.hash === '#ext-kpi') setTimeout(renderKpiPage, 0);
      else ensureKpiNav();
    });
    document.addEventListener('change', function (e) {
      if (e && e.target && e.target.id === 'unitSel') {
        var gUid = globalUnitId();
        if (gUid && gUid !== st.uid) {
          st.uid = gUid;
          st.err = ''; st.msg = '';
          st.editKho = null; st.editQt = null; st.editTpl = null; st.gradePhieu = null; st.selIds = {};
          loadContext(st.uid).then(function () {
            ensureKpiNav();
            if (location.hash === '#ext-kpi') loadTabData().then(drawKpiWorkspace);
          });
        }
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();`;
