export const EXT_KPI_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extKpiAppLoaded) return;
  window.__extKpiAppLoaded = true;

  var style = document.createElement('style');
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
    '.ext-kpi-hidden{display:none!important}',
    '#ext-kpi-page{display:block;width:100%;min-height:100%}',
    '.ext-km-tabs{display:flex;gap:8px;background:rgba(148,163,184,.12);padding:4px;border-radius:14px}',
    '.ext-km-tab{flex:1;padding:9px 12px;border-radius:11px;border:0;background:transparent;color:inherit;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;text-align:center;opacity:.75;transition:background .15s,opacity .15s}',
    '.ext-km-tab.on{background:var(--mcard,#fff);opacity:1;box-shadow:0 2px 8px rgba(15,23,42,.08);color:var(--m,#2F7D4F)}',
    '.ext-km-card{border:1px solid var(--mline,rgba(0,0,0,.08));border-radius:16px;padding:14px 16px;background:var(--mcard,#fff);box-shadow:var(--shadow,0 2px 10px rgba(15,23,42,.04))}',
    '.ext-km-card.soft{background:rgba(148,163,184,.06);box-shadow:none}',
    '.ext-km-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
    '.ext-km-inp{width:96px;padding:7px 10px;border-radius:10px;border:1px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);color:inherit;font:inherit;font-size:14px}',
    '.ext-km-ta{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);color:inherit;font:inherit;font-size:14px}',
    '.ext-km-btn{padding:9px 15px;border-radius:12px;border:1px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);color:inherit;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}',
    '.ext-km-btn.sm{padding:6px 12px;font-size:12.5px;border-radius:10px}',
    '.ext-km-btn.pri{background:var(--m,#2F7D4F);border-color:var(--m,#2F7D4F);color:#fff}',
    '.ext-km-hist{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}',
    '.ext-km-chip{padding:7px 11px;border-radius:11px;border:1px solid var(--mline,#cbd5e1);font-size:12.5px;cursor:pointer;white-space:nowrap;background:var(--mcard,#fff);color:inherit}',
    '.ext-km-chip.on{border-color:var(--m,#2F7D4F);background:rgba(47,125,79,.1);color:var(--m,#2F7D4F);font-weight:700}',
    '.ext-km-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700}',
    '.ext-km-b-warn{background:#FEF3C7;color:#92400E}',
    '.ext-km-b-ok{background:#DCFCE7;color:#166534}',
    '.ext-km-b-info{background:#DBEAFE;color:#1D4ED8}',
    '.ext-km-b-mut{background:rgba(148,163,184,.18);color:inherit}',
    '.ext-km-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;margin-top:10px;padding-top:10px;border-top:1px dashed var(--mline,rgba(0,0,0,.1))}',
    '.ext-km-cell small{display:block;font-size:11.5px;opacity:.7;margin-bottom:2px}',
    '.ext-km-calc{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;align-items:center;margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(148,163,184,.06);border:1px solid var(--mline,rgba(0,0,0,.08))}',
    '.ext-km-pct-pill{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;background:rgba(47,125,79,.12);color:var(--m,#2F7D4F);font-weight:700;font-size:13.5px}',
    '.ext-km-adj-list{margin:8px 0 0;padding-left:16px;font-size:12.5px;opacity:.9}',
    '.ext-km-ql-box{margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(59,130,246,.07);border-left:3px solid #2563EB;font-size:13px;line-height:1.45}',
    '.ext-km-ql-box.empty{background:rgba(148,163,184,.08);border-left-color:rgba(148,163,184,.5);opacity:.78}',
    '.ext-km-nv-box{margin-top:8px;padding:8px 12px;border-radius:10px;background:rgba(148,163,184,.07);font-size:12.5px;line-height:1.4}',
    '.ext-km-wk-box{margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(148,163,184,.06);font-size:12px;line-height:1.5}',
    '.ext-km-wk-pills{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}',
    '.ext-km-wk-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:8px;background:var(--mcard,#fff);border:1px solid var(--mline,rgba(0,0,0,.1));font-size:12px}',
    '.ext-km-wk-det summary{cursor:pointer;color:var(--m,#2F7D4F);font-weight:600;margin-top:6px;font-size:12px}',
    '.ext-km-wk-list{margin:6px 0 0;padding-left:16px;font-size:11.5px;opacity:.85}'
  ].join('\n');
  document.head.appendChild(style);

  var st = {
    open: false,
    view: 'detail',
    thang: '',
    data: null,
    msg: '',
    err: '',
    dirty: false,
    badgeLoaded: false
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtVnd(n) {
    var x = Math.round(Number(n) || 0);
    return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ';
  }

  function fmtDateVn(iso) {
    var s = String(iso || '').trim();
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : s;
  }

  function fmtMonthVn(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
    return m ? ('Tháng ' + m[2] + '/' + m[1]) : String(ym || '');
  }

  function fmtWeekVn(wk) {
    var m = /^(\d{4})-W(\d{2})$/.exec(String(wk || ''));
    return m ? ('Tuần ' + Number(m[2]) + '/' + m[1]) : String(wk || '');
  }

  function fmtTsVn(ms) {
    if (!ms) return '';
    var d = new Date(Number(ms));
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function round2(n) {
    var x = Number(n);
    return isFinite(x) ? Math.round(x * 100) / 100 : 0;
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

  function stLabel(s) {
    if (s === 'da_chot') return 'Đã chốt';
    if (s === 'da_duyet') return 'Đã duyệt';
    if (s === 'da_gui') return 'Đã gửi tự chấm';
    return 'Chờ tự chấm';
  }

  function stBadgeClass(s) {
    if (s === 'da_chot' || s === 'da_duyet') return 'ext-km-b-ok';
    if (s === 'da_gui') return 'ext-km-b-info';
    return 'ext-km-b-warn';
  }

  function loadMe(thang) {
    var q = thang ? ('?thang=' + encodeURIComponent(thang)) : '';
    return api('/api/ext/kpi/me' + q).then(function (r) {
      st.data = r;
      st.dirty = false;
      if (r && r.ok && r.thang) st.thang = r.thang;
      updateMenuBadge(r);
      return r;
    });
  }

  function updateMenuBadge(r) {
    var bEl = document.getElementById('ext-kpi-menu-badge');
    if (!bEl) return;
    if (!r || !r.ok || !r.phieu) { bEl.innerHTML = ''; return; }
    var ph = r.phieu;
    var kyOpen = r.ky && r.ky.trang_thai === 'mo';
    if (kyOpen && ph.trang_thai === 'nhap') {
      bEl.innerHTML = '<span class="ext-km-badge ext-km-b-warn">Chờ tự chấm</span>';
    } else if (ph.trang_thai === 'da_gui') {
      bEl.innerHTML = '<span class="ext-km-badge ext-km-b-info">Đã gửi</span>';
    } else if (ph.trang_thai === 'da_duyet' || ph.trang_thai === 'da_chot') {
      var bU = ph.phuong_phap_thuong === 'theo_moc_tien' ? ' điểm' : '%';
      bEl.innerHTML = '<span class="ext-km-badge ext-km-b-ok">' + esc(ph.diem_chot) + bU + '</span>';
    } else {
      bEl.innerHTML = '';
    }
  }

  function confirmDiscard() {
    if (!st.dirty) return true;
    return confirm('Bạn có thay đổi chưa lưu nháp. Bỏ qua thay đổi?');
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
      if (el.id === 'ext-kpi-page' || el.classList.contains('nvx-sb')) continue;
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
    if (!confirmDiscard()) return false;
    st.open = false;
    st.dirty = false;
    var pg = document.getElementById('ext-kpi-page');
    var host = pg ? pg.parentNode : getHost();
    if (pg && pg.parentNode) pg.parentNode.removeChild(pg);
    toggleSiblings(host, false);
    if (!skipHash && location.hash === '#ext-kpi') {
      try { history.back(); } catch (e) { location.hash = ''; }
    }
    return true;
  }

  function renderHeader() {
    return '<header class="nvx-hd">' +
      '<button type="button" class="nvx-back" id="ext-km-back" aria-label="Quay lại">' +
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>' +
      '</button>' +
      '<h1>KPI của tôi</h1>' +
    '</header>';
  }

  function renderDetailBody(d) {
    var histHtml = (d.history || []).map(function (h) {
      var hU = h.phuong_phap_thuong === 'theo_moc_tien' ? ' điểm' : '%';
      var mTxt = Number(h.tien_thuong) > 0 ? (' · ' + fmtVnd(h.tien_thuong)) : '';
      return '<button type="button" class="ext-km-chip' + (h.thang === d.thang ? ' on' : '') + '" data-kmth="' + esc(h.thang) + '">' +
        esc(h.thang) + ' · ' + esc(h.diem_chot) + hU + ' (' + esc(h.xep_loai || '–') + ')' + esc(mTxt) +
      '</button>';
    }).join('');

    var bodyHtml = '';
    if (histHtml) bodyHtml += '<div class="ext-km-hist">' + histHtml + '</div>';
    if (st.err) bodyHtml += '<div class="ext-hs-err">' + esc(st.err) + '</div>';
    if (st.msg) bodyHtml += '<div class="ext-hs-ok">' + esc(st.msg) + '</div>';

    var ph = d.phieu;
    if (!ph) {
      bodyHtml += '<div class="ext-km-card">Chưa có phiếu KPI cho <b>' + esc(fmtMonthVn(d.thang)) + '</b>.</div>';
      return bodyHtml;
    }

    var canSelf = d.ky && d.ky.trang_thai === 'mo' && ph.trang_thai !== 'da_duyet' && ph.trang_thai !== 'da_chot';
    var hanTxt = '';
    if (d.ky && d.ky.han_tu_cham) {
      var todayIso = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      var isLate = canSelf && d.ky.han_tu_cham < todayIso;
      hanTxt = ' <span class="ext-km-badge ' + (isLate ? 'ext-km-b-warn' : 'ext-km-b-info') + '">Hạn tự chấm: ' + esc(fmtDateVn(d.ky.han_tu_cham)) + '</span>';
    }

    var isPointMode = ph.phuong_phap_thuong === 'theo_moc_tien';
    var uLbl = isPointMode ? ' điểm' : '%';
    var adjList = Array.isArray(ph.dieu_chinh_list) && ph.dieu_chinh_list.length
      ? ph.dieu_chinh_list
      : ((ph.diem_dieu_chinh || ph.ly_do_dieu_chinh) ? [{ diem: ph.diem_dieu_chinh || 0, ly_do: ph.ly_do_dieu_chinh || '' }] : []);
    var adjVal = Number(ph.diem_dieu_chinh || 0);
    var adjTxt = adjVal ? (' (' + (adjVal > 0 ? '+' : '') + esc(adjVal) + uLbl + ' điều chỉnh)') : '';
    var adjDetailHtml = adjList.length
      ? '<ul class="ext-km-adj-list">' + adjList.map(function (a) {
          var dNum = Number(a.diem) || 0;
          return '<li><b>' + (dNum > 0 ? '+' : '') + esc(dNum) + uLbl + '</b>' + (a.ly_do ? ': ' + esc(a.ly_do) : '') + '</li>';
        }).join('') + '</ul>'
      : '';

    var hsEff = ph.luong_hs_override != null ? Number(ph.luong_hs_override) : (Number(ph.luong_hs_muc_tieu) || 0);
    var isFinal = ph.trang_thai === 'da_duyet' || ph.trang_thai === 'da_chot';
    var bonusTitle = isFinal ? 'Tiền thưởng KPI' : 'Thưởng dự kiến';
    var congPct = ph.he_so_cong != null ? Math.round(Number(ph.he_so_cong) * 10000) / 100 : 100;
    var formulaTxt = fmtVnd(hsEff) + ' × ' + esc(ph.ti_le_thuong) + '%' + (ph.nhan_ty_le_cong ? (' × ' + congPct + '% công') : '');
    var moneyTxt = isPointMode
      ? ('<div style="margin-top:8px;font-size:13.5px">' + bonusTitle + ': <b style="color:var(--m,#2F7D4F)">' + esc(fmtVnd(ph.tien_thuong || 0)) + '</b> <small style="opacity:.75">(Theo mốc điểm' + (ph.nhan_ty_le_cong ? (' × ' + congPct + '% công') : '') + ')</small></div>')
      : (hsEff > 0
        ? ('<div style="margin-top:8px;font-size:13.5px">' + bonusTitle + ': <b style="color:var(--m,#2F7D4F)">' + esc(fmtVnd(ph.tien_thuong || 0)) + '</b> <small style="opacity:.75">(' + esc(formulaTxt) + ')</small></div>')
        : '');

    var qlBox = '';
    if (ph.nhan_xet_ql) {
      qlBox = '<div class="ext-km-ql-box">' +
        '<b>Nhận xét của quản lý' + (ph.nguoi_duyet ? (' (' + esc(ph.nguoi_duyet) + ')') : '') + ':</b> ' +
        esc(ph.nhan_xet_ql) +
      '</div>';
    } else if (isFinal) {
      qlBox = '<div class="ext-km-ql-box empty">Quản lý chưa để lại nhận xét cho tháng này.</div>';
    }

    var summaryCard =
      '<div class="ext-km-card">' +
        '<div class="ext-km-row">' +
          '<div><b>' + esc(fmtMonthVn(ph.thang)) + '</b> · <span class="ext-km-badge ' + stBadgeClass(ph.trang_thai) + '">' + esc(stLabel(ph.trang_thai)) + '</span>' + hanTxt + '</div>' +
          '<div>Hạng <b>' + esc(ph.xep_loai || '–') + '</b>' + (isPointMode ? (' · Thưởng <b>' + esc(fmtVnd(ph.tien_thuong || 0)) + '</b>') : (' · Thưởng <b>' + esc(ph.ti_le_thuong) + '%</b>')) + '</div>' +
        '</div>' +
        '<div class="ext-km-grid">' +
          '<div class="ext-km-cell"><small>Tự chấm</small><b id="km-self-total">' + esc(ph.diem_tu_cham) + uLbl + '</b></div>' +
          '<div class="ext-km-cell"><small>Quản lý chấm</small><b>' + (ph.diem_ql != null && (ph.diem_ql > 0 || isFinal) ? (esc(ph.diem_ql) + uLbl) : '–') + '</b></div>' +
          '<div class="ext-km-cell"><small>Điểm KPI chốt</small><b>' + esc(ph.diem_chot) + uLbl + adjTxt + '</b></div>' +
        '</div>' +
        adjDetailHtml +
        moneyTxt +
        qlBox +
      '</div>';

    var logsByKho = {};
    (d.kq_logs || []).forEach(function (lg) {
      if (!logsByKho[lg.kho_id]) logsByKho[lg.kho_id] = [];
      logsByKho[lg.kho_id].push(lg);
    });

    var itemsHtml = (ph.chi_tiet || []).map(function (it) {
      var isA = it.loai === 'auto';
      var isRef = it.tac_dong_luong === 0;
      var hasTgt = itemUsesActualEs5(it);
      var dv = it.don_vi ? (' ' + esc(it.don_vi)) : '';
      var itPt = isPointMode || String(it.don_vi || '').toLowerCase() === 'điểm';
      var itU = itPt ? ' điểm' : '%';
      var metaParts = ['Trọng số ' + esc(it.trong_so) + '%'];
      if (it.huong_tinh && it.huong_tinh !== 'tang') metaParts.push(huongLabel(it.huong_tinh));
      if (it.tran_vuot) metaParts.push('Trần ' + esc(it.tran_vuot) + itU);
      if (it.diem_dong_gop != null) metaParts.push('Đóng góp: ' + esc(it.diem_dong_gop) + (itPt ? ' điểm' : ''));
      var refBadge = isRef
        ? ' <span class="ext-km-badge ext-km-b-mut" title="Chỉ đo đếm &amp; báo cáo, không tính vào bảng lương">Chỉ đo đếm (Không tính lương)</span>'
        : '';

      var right = '';
      var selfCalcBox = '';
      if (isA) {
        right = '<div><b>' + esc(it.diem_auto == null ? 0 : it.diem_auto) + itU + '</b> <small style="opacity:.7">(Hệ thống tự tính)</small></div>';
      } else if (canSelf) {
        if (hasTgt) {
          var pctText = it.diem_tu_cham == null ? '–' : (esc(it.diem_tu_cham) + '%');
          var fHint = (it.thuc_dat_nv != null) ? (esc(it.thuc_dat_nv) + dv + ' → ' + esc(it.diem_tu_cham) + '%') : 'Nhập số thực đạt để tự tính %';
          selfCalcBox = '<div class="ext-km-calc">' +
            '<div class="ext-km-cell"><small>Mục tiêu đã giao</small><b>' + (it.chi_tieu != null && it.chi_tieu !== '' ? (esc(it.chi_tieu) + dv) : huongLabel(it.huong_tinh)) + '</b></div>' +
            '<div class="ext-km-cell"><small>Số liệu thực đạt của bạn</small>' +
              '<div style="display:flex;align-items:center;gap:6px">' +
                '<input type="number" step="0.01" class="ext-km-inp km-act-inp" data-kho="' + esc(it.kho_id) + '" data-tgt="' + esc(it.chi_tieu == null ? '' : it.chi_tieu) + '" data-cap="' + esc(it.tran_vuot == null ? '' : it.tran_vuot) + '" data-w="' + esc(it.trong_so) + '" value="' + esc(it.thuc_dat_nv == null ? '' : it.thuc_dat_nv) + '" placeholder="' + esc(it.don_vi || 'Nhập số') + '">' +
                (it.don_vi ? '<span style="font-size:12.5px;opacity:.8">' + esc(it.don_vi) + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="ext-km-cell"><small>Tỉ lệ đạt (tự tính)</small><span class="ext-km-pct-pill" id="km-pct-' + esc(it.kho_id) + '">' + pctText + '</span><div id="km-hint-' + esc(it.kho_id) + '" style="font-size:11px;opacity:.7;margin-top:2px">' + fHint + '</div></div>' +
          '</div>';
        } else {
          right = '<div style="text-align:right"><small style="display:block;font-size:11px;opacity:.7;margin-bottom:2px">Tự đánh giá (' + (itPt ? 'điểm' : '%') + ')</small><input type="number" step="0.5" class="ext-km-inp km-sc-inp" data-kho="' + esc(it.kho_id) + '" data-cap="' + esc(it.tran_vuot == null ? '' : it.tran_vuot) + '" data-w="' + esc(it.trong_so) + '" value="' + esc(it.diem_tu_cham == null ? '' : it.diem_tu_cham) + '" placeholder="' + (itPt ? 'Điểm' : '%') + '"></div>';
        }
      }

      var detailGrid = '';
      if (!canSelf) {
        var nvCell = isA
          ? (it.gia_tri_tho == null ? '–' : (esc(it.gia_tri_tho) + dv))
          : (hasTgt && it.thuc_dat_nv != null
            ? ('<b>' + esc(it.thuc_dat_nv) + dv + '</b> → <span class="ext-km-pct-pill" style="padding:1px 7px;font-size:12px">' + esc(it.diem_tu_cham == null ? 0 : it.diem_tu_cham) + '%</span>')
            : (it.diem_tu_cham == null ? '–' : ('<b>' + esc(it.diem_tu_cham) + itU + '</b>')));
        var qlCell = isA
          ? ('<b>' + esc(it.diem_auto == null ? 0 : it.diem_auto) + itU + '</b>')
          : (hasTgt && it.thuc_dat_ql != null
            ? ('<b>' + esc(it.thuc_dat_ql) + dv + '</b> → <b>' + esc(it.diem_ql == null ? '–' : it.diem_ql + '%') + '</b>')
            : ('<b>' + esc(it.diem_ql == null ? '–' : it.diem_ql + itU) + '</b>'));
        detailGrid = '<div class="ext-km-grid">' +
          (hasTgt ? '<div class="ext-km-cell"><small>Mục tiêu đã giao</small><b>' + esc(it.chi_tieu) + dv + '</b></div>' : '') +
          '<div class="ext-km-cell"><small>' + (isA ? 'Số liệu ghi nhận' : 'NV thực đạt / Tự chấm') + '</small>' + nvCell + '</div>' +
          '<div class="ext-km-cell"><small>Quản lý duyệt</small>' + qlCell + '</div>' +
        '</div>';
      }

      var itemLogs = logsByKho[it.kho_id] || [];
      var wkBoxHtml = '';
      if (itemLogs.length) {
        var wkRep = {};
        var wkOrder = [];
        itemLogs.forEach(function (lg) {
          if (!wkRep[lg.tuan]) wkOrder.push(lg.tuan);
          wkRep[lg.tuan] = lg;
        });
        var wkPills = wkOrder.map(function (wk) {
          var r = wkRep[wk];
          var vTxt = r.thuc_dat != null ? (esc(r.thuc_dat) + dv) : (r.diem_pct != null ? (esc(r.diem_pct) + itU) : '–');
          return '<span class="ext-km-wk-pill"><b>' + esc(fmtWeekVn(wk)) + '</b>: ' + vTxt + ' <small style="opacity:.7;margin-left:3px">(Lần ' + esc(r.lan_thu) + ')</small></span>';
        }).join('');
        var allLi = itemLogs.slice().reverse().map(function (lg) {
          var vTxt = lg.thuc_dat != null ? (esc(lg.thuc_dat) + dv + (lg.diem_pct != null ? ' (' + esc(lg.diem_pct) + itU + ')' : '')) : (lg.diem_pct != null ? (esc(lg.diem_pct) + itU) : '–');
          return '<li><b>' + esc(fmtWeekVn(lg.tuan)) + ' · Lần ' + esc(lg.lan_thu) + '</b>: ' + vTxt + ' <small style="opacity:.7">(' + esc(lg.vai_tro === 'ql' ? 'QL' : 'NV') + ': ' + esc(lg.nguoi_nhap) + ' · ' + esc(fmtTsVn(lg.tao)) + ')</small></li>';
        }).join('');
        wkBoxHtml = '<div class="ext-km-wk-box">' +
          '<div><b>Tổng hợp theo tuần</b> (lấy lần cập nhật mới nhất mỗi tuần):</div>' +
          '<div class="ext-km-wk-pills">' + wkPills + '</div>' +
          '<details class="ext-km-wk-det"><summary>Lịch sử tất cả ' + itemLogs.length + ' lần cập nhật</summary><ul class="ext-km-wk-list">' + allLi + '</ul></details>' +
        '</div>';
      }

      return '<div class="ext-km-card">' +
        '<div class="ext-km-row">' +
          '<div style="flex:1;min-width:180px"><b>' + esc(it.ten) + '</b>' + refBadge + ' <small style="opacity:.75">(' + metaParts.join(' · ') + ')</small>' +
          (canSelf && !isA && !hasTgt ? '<div style="font-size:11.5px;opacity:.7">Chưa đặt mục tiêu số lượng — nhập trực tiếp ' + (itPt ? 'điểm' : '%') + '</div>' : '') +
          (canSelf && isA && it.gia_tri_tho != null ? '<div style="font-size:12px;opacity:.75">Giá trị ghi nhận: ' + esc(it.gia_tri_tho) + dv + '</div>' : '') +
          '</div>' +
          right +
        '</div>' +
        selfCalcBox +
        detailGrid +
        wkBoxHtml +
      '</div>';
    }).join('');

    var weekPickHtml = canSelf
      ? '<div class="ext-km-row" style="margin-bottom:10px">' +
          '<label for="km-tuan" style="font-size:13px;font-weight:600">Tuần ghi nhận kết quả:</label>' +
          '<input type="week" id="km-tuan" class="ext-km-inp" style="width:auto" value="' + esc(d.current_tuan || '') + '">' +
        '</div>'
      : '';

    var selfNoteBlock = '<div class="ext-km-card">' +
      weekPickHtml +
      '<label style="display:block;font-size:13px;font-weight:600;margin-bottom:6px">Giải trình / Tự nhận xét</label>' +
      '<textarea id="km-nx" class="ext-km-ta" rows="2"' + (canSelf ? '' : ' disabled') + '>' + esc(ph.nhan_xet_nv || '') + '</textarea>' +
      (canSelf ? '<div class="ext-km-row" style="justify-content:flex-end;margin-top:10px">' +
        '<button type="button" id="km-save" class="ext-km-btn">Lưu nháp</button>' +
        '<button type="button" id="km-submit" class="ext-km-btn pri">Gửi tự chấm</button>' +
      '</div>' : '') +
    '</div>';

    return bodyHtml + summaryCard + itemsHtml + selfNoteBlock;
  }

  function renderHistoryBody(d) {
    var list = d.history || [];
    if (!list.length) {
      return '<div class="ext-km-card">Chưa có lịch sử chấm điểm và đánh giá KPI của các tháng trước.</div>';
    }
    return list.map(function (h) {
      var isFinal = h.trang_thai === 'da_duyet' || h.trang_thai === 'da_chot';
      var adjVal = Number(h.diem_dieu_chinh || 0);
      var adjTxt = adjVal ? (' (' + (adjVal > 0 ? '+' : '') + esc(adjVal) + '%)') : '';
      var adjList = Array.isArray(h.dieu_chinh_list) && h.dieu_chinh_list.length
        ? h.dieu_chinh_list
        : ((h.diem_dieu_chinh || h.ly_do_dieu_chinh) ? [{ diem: h.diem_dieu_chinh || 0, ly_do: h.ly_do_dieu_chinh || '' }] : []);
      var adjHtml = adjList.length
        ? '<ul class="ext-km-adj-list">' + adjList.map(function (a) {
            var dNum = Number(a.diem) || 0;
            return '<li><b>' + (dNum > 0 ? '+' : '') + esc(dNum) + '%</b>' + (a.ly_do ? ': ' + esc(a.ly_do) : '') + '</li>';
          }).join('') + '</ul>'
        : '';

      var hIsPt = h.phuong_phap_thuong === 'theo_moc_tien';
      var hU = hIsPt ? ' điểm' : '%';
      var bonusCell = hIsPt
        ? ('<b style="color:var(--m,#2F7D4F)">' + esc(fmtVnd(h.tien_thuong || 0)) + '</b>')
        : (Number(h.tien_thuong) > 0
          ? ('<b>' + esc(h.ti_le_thuong) + '%</b> <small style="display:block;color:var(--m,#2F7D4F);font-weight:700">' + esc(fmtVnd(h.tien_thuong)) + '</small>')
          : ('<b>' + esc(h.ti_le_thuong || 0) + '%</b>'));

      var qlHtml = h.nhan_xet_ql
        ? '<div class="ext-km-ql-box"><b>Nhận xét quản lý' + (h.nguoi_duyet ? (' (' + esc(h.nguoi_duyet) + ')') : '') + ':</b> ' + esc(h.nhan_xet_ql) + '</div>'
        : '<div class="ext-km-ql-box empty">Chưa có nhận xét của quản lý.</div>';

      var nvHtml = h.nhan_xet_nv
        ? '<div class="ext-km-nv-box"><b>Tự nhận xét của bạn:</b> ' + esc(h.nhan_xet_nv) + '</div>'
        : '';

      return '<div class="ext-km-card">' +
        '<div class="ext-km-row">' +
          '<div><b>' + esc(fmtMonthVn(h.thang)) + '</b> <span class="ext-km-badge ' + stBadgeClass(h.trang_thai) + '">' + esc(stLabel(h.trang_thai)) + '</span></div>' +
          '<div>' + (h.xep_loai ? '<span class="ext-km-badge ext-km-b-mut">Hạng ' + esc(h.xep_loai) + '</span>' : '') + '</div>' +
        '</div>' +
        '<div class="ext-km-grid">' +
          '<div class="ext-km-cell"><small>Tự chấm</small><b>' + esc(h.diem_tu_cham) + hU + '</b></div>' +
          '<div class="ext-km-cell"><small>Quản lý chấm</small><b>' + (h.diem_ql != null && (h.diem_ql > 0 || isFinal) ? (esc(h.diem_ql) + hU) : '–') + '</b></div>' +
          '<div class="ext-km-cell"><small>Điểm KPI chốt</small><b>' + esc(h.diem_chot) + hU + adjTxt + '</b></div>' +
          '<div class="ext-km-cell"><small>Thưởng</small>' + bonusCell + '</div>' +
        '</div>' +
        adjHtml +
        qlHtml +
        nvHtml +
        '<div class="ext-km-row" style="justify-content:flex-end;margin-top:10px">' +
          '<button type="button" class="ext-km-btn sm" data-kopen="' + esc(h.thang) + '">Xem chi tiết tiêu chí →</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function drawPage() {
    if (!st.open) return;
    var host = getHost();
    if (!host) return;
    toggleSiblings(host, true);

    var pg = document.getElementById('ext-kpi-page');
    if (!pg) {
      pg = document.createElement('div');
      pg.id = 'ext-kpi-page';
      host.appendChild(pg);
    }

    var d = st.data;
    if (!d) {
      pg.innerHTML = renderHeader() + '<main class="nvx-main"><div class="ext-km-card">Đang tải dữ liệu KPI...</div></main>';
      var bk0 = document.getElementById('ext-km-back');
      if (bk0) bk0.onclick = function () { closePage(false); };
      return;
    }

    if (!d.ok) {
      pg.innerHTML = renderHeader() + '<main class="nvx-main"><div class="ext-hs-err">' + esc(d.error || 'Không tải được KPI') + '</div></main>';
      var bk1 = document.getElementById('ext-km-back');
      if (bk1) bk1.onclick = function () { closePage(false); };
      return;
    }

    var histCount = (d.history || []).length;
    var tabsHtml = '<div class="ext-km-tabs">' +
      '<button type="button" class="ext-km-tab' + (st.view === 'detail' ? ' on' : '') + '" data-kview="detail">Tự đánh giá &amp; Chi tiết</button>' +
      '<button type="button" class="ext-km-tab' + (st.view === 'history' ? ' on' : '') + '" data-kview="history">Lịch sử các tháng' + (histCount ? ' (' + histCount + ')' : '') + '</button>' +
    '</div>';

    var mainHtml = tabsHtml + (st.view === 'history' ? renderHistoryBody(d) : renderDetailBody(d));

    pg.innerHTML = renderHeader() + '<main class="nvx-main" id="ext-kpi-main">' + mainHtml + '</main>';

    var bk = document.getElementById('ext-km-back');
    if (bk) bk.onclick = function () { closePage(false); };

    pg.querySelectorAll('[data-kview]').forEach(function (b) {
      b.onclick = function () {
        var nextV = b.getAttribute('data-kview');
        if (nextV === st.view) return;
        if (st.view === 'detail' && !confirmDiscard()) return;
        st.dirty = false;
        st.view = nextV;
        drawPage();
        scrollPageTop();
      };
    });

    pg.querySelectorAll('[data-kmth]').forEach(function (b) {
      b.onclick = function () {
        if (!confirmDiscard()) return;
        st.dirty = false;
        st.err = ''; st.msg = '';
        loadMe(b.getAttribute('data-kmth')).then(drawPage);
      };
    });

    pg.querySelectorAll('[data-kopen]').forEach(function (b) {
      b.onclick = function () {
        st.dirty = false;
        st.err = ''; st.msg = '';
        st.view = 'detail';
        loadMe(b.getAttribute('data-kopen')).then(function () {
          drawPage();
          scrollPageTop();
        });
      };
    });

    var ph = d.phieu;
    var itemByKho = {};
    if (ph && ph.chi_tiet) {
      ph.chi_tiet.forEach(function (it) { itemByKho[it.kho_id] = it; });
    }
    function recalcSelfTotal() {
      var outTotal = document.getElementById('km-self-total');
      if (!outTotal || !ph) return;
      var sum = 0;
      var actMap = {};
      var scMap = {};
      pg.querySelectorAll('.km-act-inp').forEach(function (el) { actMap[el.getAttribute('data-kho')] = el; });
      pg.querySelectorAll('.km-sc-inp').forEach(function (el) { scMap[el.getAttribute('data-kho')] = el; });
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
      outTotal.textContent = round2(sum) + (ph.phuong_phap_thuong === 'theo_moc_tien' ? ' điểm' : '%');
    }

    pg.querySelectorAll('.km-act-inp').forEach(function (inp) {
      inp.oninput = function () {
        st.dirty = true;
        var kid = inp.getAttribute('data-kho');
        var itObj = itemByKho[kid] || {};
        var tgtRaw = inp.getAttribute('data-tgt');
        var tgt = (tgtRaw === '' || tgtRaw == null) ? null : Number(tgtRaw);
        var capRaw = inp.getAttribute('data-cap');
        var out = document.getElementById('km-pct-' + kid);
        var hint = document.getElementById('km-hint-' + kid);
        if (out) {
          if (inp.value === '' || (normHuong(itObj.huong_tinh) === 'tang' && (!tgt || tgt <= 0))) {
            out.textContent = '–';
            if (hint) hint.textContent = 'Nhập số thực đạt để tự tính %';
          } else {
            var rPct = calcScoreByDirEs5(inp.value, tgt, itObj.huong_tinh, itObj.cong_thuc, capRaw === '' ? null : Number(capRaw));
            out.textContent = rPct + '%';
            if (hint) hint.textContent = inp.value + ' → ' + rPct + '%';
          }
        }
        recalcSelfTotal();
      };
    });
    pg.querySelectorAll('.km-sc-inp').forEach(function (inp) {
      inp.oninput = function () { st.dirty = true; recalcSelfTotal(); };
    });
    var nxEl = document.getElementById('km-nx');
    if (nxEl) nxEl.oninput = function () { st.dirty = true; };

    function postSelf(path, msgOk) {
      var scores = {};
      pg.querySelectorAll('.km-sc-inp').forEach(function (inp) {
        scores[inp.getAttribute('data-kho')] = inp.value;
      });
      var actuals = {};
      pg.querySelectorAll('.km-act-inp').forEach(function (inp) {
        actuals[inp.getAttribute('data-kho')] = inp.value;
      });
      var nx = document.getElementById('km-nx');
      var tuanEl = document.getElementById('km-tuan');
      api(path, {
        thang: st.thang,
        tuan: tuanEl ? tuanEl.value : '',
        scores: scores,
        actuals: actuals,
        nhan_xet_nv: nx ? nx.value : ''
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Thao tác thất bại'; st.msg = ''; drawPage(); return; }
        st.err = ''; st.msg = msgOk + ' (Điểm tự chấm: ' + r.diem_tu_cham + '%)';
        loadMe(st.thang).then(drawPage);
      });
    }
    var saveB = document.getElementById('km-save');
    if (saveB) saveB.onclick = function () { postSelf('/api/ext/kpi/me-save', 'Đã lưu nháp tự chấm'); };
    var subB = document.getElementById('km-submit');
    if (subB) subB.onclick = function () { postSelf('/api/ext/kpi/me-submit', 'Đã gửi phiếu tự chấm'); };
  }

  function openKpiPage() {
    st.open = true;
    st.view = 'detail';
    st.err = '';
    st.msg = '';
    if (location.hash !== '#ext-kpi') {
      try { history.pushState({ extKpi: 1 }, '', '#ext-kpi'); } catch (e) {}
    }
    drawPage();
    scrollPageTop();
    loadMe(st.thang).then(drawPage);
  }

  window.addEventListener('popstate', function () {
    if (st.open && location.hash !== '#ext-kpi') {
      if (!closePage(true)) {
        try { history.pushState({ extKpi: 1 }, '', '#ext-kpi'); } catch (e) {}
      }
    }
  });

  function ensureHomeTaskBtn() {
    var taskWrap = document.querySelector('#app .hb-task');
    if (!taskWrap) return;
    if (document.getElementById('ext-kpi-home-task')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ext-kpi-home-task';
    btn.className = 'nvx-task';
    btn.innerHTML =
      '<span class="ti acc"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/></svg></span>' +
      '<span class="tx"><b>Báo cáo công việc</b><small>Điền form báo cáo &amp; tự chấm KPI</small></span>' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    btn.onclick = function () {
      if (typeof window.__extKpiFormOpenPage === 'function') window.__extKpiFormOpenPage();
      else openKpiPage();
    };
    var secEl = taskWrap.querySelector('.nvx-sec');
    if (secEl && secEl.parentNode === taskWrap) {
      taskWrap.insertBefore(btn, secEl.nextSibling);
    } else {
      taskWrap.appendChild(btn);
    }
  }

  function ensureMenuBtn() {
    var hsBtn = document.querySelector('#app button[data-sub="hs"]');
    if (!hsBtn || !hsBtn.parentNode) return;
    if (document.getElementById('ext-kpi-menu-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ext-kpi-menu-btn';
    btn.className = hsBtn.className || 'it';
    btn.innerHTML =
      '<span class="ic c3"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/></svg></span>' +
      '<span class="tx"><b>KPI của tôi <span id="ext-kpi-menu-badge" style="margin-left:4px;vertical-align:middle"></span></b><small>Tự đánh giá &amp; lịch sử nhận xét của quản lý</small></span>' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    btn.onclick = openKpiPage;
    hsBtn.parentNode.insertBefore(btn, hsBtn.nextSibling);
    if (!st.badgeLoaded) {
      st.badgeLoaded = true;
      api('/api/ext/kpi/me').then(function (r) {
        if (r && r.ok) {
          if (!st.data) st.data = r;
          updateMenuBadge(r);
        }
      });
    } else if (st.data) {
      updateMenuBadge(st.data);
    }
  }

  function ensureTramPinBox() {
    if (location.pathname.replace(/\/+$/, '') !== '/tram') return;
    var pinEl = document.getElementById('pin');
    var goEl = document.getElementById('go');
    if (!pinEl || !goEl) return;
    var card = pinEl.closest ? pinEl.closest('.card') : null;
    if (!card || !card.parentNode) return;
    if (document.getElementById('ext-tram-pin-box')) return;

    var box = document.createElement('div');
    box.id = 'ext-tram-pin-box';
    box.className = 'card';
    box.style.marginTop = '12px';
    box.innerHTML =
      '<h2 style="font-size:18px;margin:0 0 6px">Kích hoạt bằng mã PIN 1 lần</h2>' +
      '<p class="muted" style="margin:0 0 10px">Nếu không có mật khẩu quản trị, hãy nhập mã PIN 6 số dùng 1 lần do quản trị viên cấp cho chi nhánh.</p>' +
      '<label class="lbl" for="ext-tpin">Mã PIN 1 lần (6 số)</label>' +
      '<input id="ext-tpin" type="text" inputmode="numeric" maxlength="8" autocomplete="one-time-code" placeholder="VD: 482910">' +
      '<div style="margin-top:12px"><button type="button" class="btn pri full" id="ext-tpin-go">Kích hoạt bằng PIN 1 lần</button></div>' +
      '<div id="ext-tpin-out"></div>';
    card.parentNode.insertBefore(box, card.nextSibling);

    var btn = document.getElementById('ext-tpin-go');
    var inp = document.getElementById('ext-tpin');
    var out = document.getElementById('ext-tpin-out');
    if (btn && inp) {
      btn.onclick = function () {
        var val = String(inp.value || '').replace(/\s+/g, '');
        if (!val) { if (out) out.innerHTML = '<div class="msg err">Vui lòng nhập mã PIN 1 lần.</div>'; return; }
        btn.disabled = true;
        if (out) out.innerHTML = '';
        api('/api/ext/tram-pin/activate', { pin: val }).then(function (r) {
          btn.disabled = false;
          if (!r || !r.ok) {
            if (out) out.innerHTML = '<div class="msg err">' + esc((r && (r.error || r.loi)) || 'Mã PIN không hợp lệ.') + '</div>';
            return;
          }
          if (typeof window.tramBoot === 'function') window.tramBoot();
          else location.reload();
        }).catch(function () {
          btn.disabled = false;
          if (out) out.innerHTML = '<div class="msg err">Lỗi kết nối máy chủ.</div>';
        });
      };
    }
  }

  var appEl = document.getElementById('app');
  if (appEl && window.MutationObserver) {
    new MutationObserver(function (mutations) {
      var internalOnly = mutations && mutations.length && mutations.every(function (m) {
        var t = m.target;
        return t && t.nodeType === 1 && t.closest && (
          t.closest('#ext-kpi-page') || t.closest('#ext-kpi-menu-btn') || t.closest('#ext-kpi-home-task') ||
          t.closest('#ext-kpi-form-page') || t.closest('#ext-kpi-form-menu-btn') ||
          t.closest('#ext-kpi-mgr-page') || t.closest('#ext-kpi-mgr-task') ||
          t.closest('#ext-tram-pin-box') || t.closest('#ext-hs-box') || t.closest('#ext-hs-hist-box')
        );
      });
      if (!internalOnly) {
        if (st.open && !document.getElementById('ext-kpi-page')) {
          st.open = false;
          st.dirty = false;
        }
        ensureMenuBtn();
        ensureHomeTaskBtn();
        ensureTramPinBox();
      }
    }).observe(appEl, { childList: true, subtree: true });
    ensureMenuBtn();
    ensureHomeTaskBtn();
    ensureTramPinBox();
  }
})();`;
