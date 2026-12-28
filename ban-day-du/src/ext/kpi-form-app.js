export const EXT_KPI_FORM_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extKpiFormAppLoaded) return;
  window.__extKpiFormAppLoaded = true;

  var fst = {
    open: false,
    tab: 'kpi_week', // kpi_week | form
    data: null,      // my-forms data
    kpiData: null,   // /api/ext/kpi/me data
    selectedFormId: '',
    thang: new Date().toISOString().slice(0, 7),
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

  function round2(n) {
    var x = Number(n);
    return isFinite(x) ? Math.round(x * 100) / 100 : 0;
  }

  function fmtVnd(n) {
    var x = Math.round(Number(n) || 0);
    return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ';
  }

  function fmtWeekVn(wk) {
    var m = /^(\d{4})-W(\d{2})$/.exec(String(wk || ''));
    return m ? ('Tuần ' + Number(m[2]) + '/' + m[1]) : String(wk || '');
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

  function renderKpiWeekBody() {
    var kd = fst.kpiData;
    if (!kd) return '<div class="ext-km-card">Đang tải dữ liệu KPI được giao...</div>';
    if (!kd.ok) return '<div class="ext-hs-err">' + esc(kd.error || 'Không tải được phiếu KPI.') + '</div>';

    var ph = kd.phieu;
    if (!ph) {
      return '<div class="ext-km-card">Chưa có phiếu KPI được giao cho tháng <b>' + esc(fst.thang) + '</b>.</div>';
    }

    var canSelf = kd.ky && kd.ky.trang_thai === 'mo' && ph.trang_thai !== 'da_duyet' && ph.trang_thai !== 'da_chot';
    var curWk = fst.tuan || kd.current_tuan || '';

    var logsByKho = {};
    (kd.kq_logs || []).forEach(function (lg) {
      if (!logsByKho[lg.kho_id]) logsByKho[lg.kho_id] = [];
      logsByKho[lg.kho_id].push(lg);
    });

    var hsEff = ph.luong_hs_override != null ? Number(ph.luong_hs_override) : (Number(ph.luong_hs_muc_tieu) || 0);
    var summaryCard =
      '<div class="ext-km-card">' +
        '<div class="ext-km-row">' +
          '<div><b>Tháng ' + esc(ph.thang) + '</b> · <span class="ext-km-badge ' + (ph.trang_thai === 'da_duyet' || ph.trang_thai === 'da_chot' ? 'ext-km-b-ok' : (ph.trang_thai === 'da_gui' ? 'ext-km-b-info' : 'ext-km-b-warn')) + '">' + esc(stLabel(ph.trang_thai)) + '</span></div>' +
          '<div>Hạng <b>' + esc(ph.xep_loai || '–') + '</b> · Thưởng <b>' + esc(ph.ti_le_thuong) + '%</b></div>' +
        '</div>' +
        '<div class="ext-km-grid">' +
          '<div class="ext-km-cell"><small>Điểm KPI tạm tính (Tự chấm)</small><b id="kfp-self-total" style="color:var(--m,#2F7D4F);font-size:16px">' + esc(ph.diem_tu_cham) + '%</b></div>' +
          '<div class="ext-km-cell"><small>Điểm KPI hiện tại (QL/Hệ thống)</small><b>' + esc(ph.diem_chot) + '%</b></div>' +
          (hsEff > 0 ? '<div class="ext-km-cell"><small>Thưởng KPI dự kiến</small><b>' + esc(fmtVnd(ph.tien_thuong || 0)) + '</b></div>' : '') +
        '</div>' +
      '</div>';

    var itemsHtml = (ph.chi_tiet || []).map(function (it) {
      var isA = it.loai === 'auto';
      var isRef = it.tac_dong_luong === 0;
      var hasTgt = !isA && it.chi_tieu != null && Number(it.chi_tieu) > 0;
      var dv = it.don_vi ? (' ' + esc(it.don_vi)) : '';
      var metaParts = ['Trọng số ' + esc(it.trong_so) + '%'];
      if (it.tran_vuot) metaParts.push('Trần ' + esc(it.tran_vuot) + '%');
      var refBadge = isRef
        ? ' <span class="ext-km-badge ext-km-b-mut">Chỉ đo đếm (Không tính lương)</span>'
        : '';

      var right = '';
      var calcBox = '';
      if (isA) {
        right = '<div><b>' + esc(it.diem_auto == null ? 0 : it.diem_auto) + '%</b> <small style="opacity:.7">(Tự động)</small></div>';
      } else if (canSelf) {
        if (hasTgt) {
          var pctText = it.diem_tu_cham == null ? '–' : (esc(it.diem_tu_cham) + '%');
          var fHint = (it.thuc_dat_nv != null) ? (esc(it.thuc_dat_nv) + ' ÷ ' + esc(it.chi_tieu) + ' = ' + esc(it.diem_tu_cham) + '%') : 'Nhập số thực đạt để tính %';
          calcBox = '<div class="ext-km-calc">' +
            '<div class="ext-km-cell"><small>Mục tiêu giao</small><b>' + esc(it.chi_tieu) + dv + '</b></div>' +
            '<div class="ext-km-cell"><small>Thực đạt tuần này</small>' +
              '<div style="display:flex;align-items:center;gap:6px">' +
                '<input type="number" step="0.01" class="ext-km-inp kfp-act-inp" data-kho="' + esc(it.kho_id) + '" data-tgt="' + esc(it.chi_tieu) + '" data-cap="' + esc(it.tran_vuot == null ? '' : it.tran_vuot) + '" data-w="' + esc(it.trong_so) + '" value="' + esc(it.thuc_dat_nv == null ? '' : it.thuc_dat_nv) + '" placeholder="' + esc(it.don_vi || 'Nhập số') + '">' +
                (it.don_vi ? '<span style="font-size:12.5px;opacity:.8">' + esc(it.don_vi) + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="ext-km-cell"><small>Tỉ lệ đạt</small><span class="ext-km-pct-pill" id="kfp-pct-' + esc(it.kho_id) + '">' + pctText + '</span><div id="kfp-hint-' + esc(it.kho_id) + '" style="font-size:11px;opacity:.7;margin-top:2px">' + fHint + '</div></div>' +
          '</div>';
        } else {
          right = '<div style="text-align:right"><small style="display:block;font-size:11px;opacity:.7;margin-bottom:2px">Tự chấm (%)</small><input type="number" step="0.5" class="ext-km-inp kfp-sc-inp" data-kho="' + esc(it.kho_id) + '" data-cap="' + esc(it.tran_vuot == null ? '' : it.tran_vuot) + '" data-w="' + esc(it.trong_so) + '" value="' + esc(it.diem_tu_cham == null ? '' : it.diem_tu_cham) + '" placeholder="%"></div>';
        }
      } else {
        right = '<div><b>' + esc(it.diem_tu_cham == null ? '–' : (it.diem_tu_cham + '%')) + '</b></div>';
      }

      var itemLogs = logsByKho[it.kho_id] || [];
      var wkHtml = '';
      if (itemLogs.length) {
        var wkRep = {};
        var wkKeys = [];
        itemLogs.forEach(function (lg) {
          if (!wkRep[lg.tuan]) wkKeys.push(lg.tuan);
          wkRep[lg.tuan] = lg;
        });
        wkHtml = '<div class="ext-km-wk-box"><div class="ext-km-wk-pills">' + wkKeys.map(function (wk) {
          var r = wkRep[wk];
          var vTxt = r.thuc_dat != null ? (esc(r.thuc_dat) + dv) : (r.diem_pct != null ? (esc(r.diem_pct) + '%') : '–');
          return '<span class="ext-km-wk-pill"><b>' + esc(fmtWeekVn(wk)) + '</b>: ' + vTxt + ' <small style="opacity:.7;margin-left:3px">(L' + esc(r.lan_thu) + ')</small></span>';
        }).join('') + '</div></div>';
      }

      return '<div class="ext-km-card">' +
        '<div class="ext-km-row">' +
          '<div style="flex:1;min-width:180px"><b>' + esc(it.ten) + '</b>' + refBadge + ' <small style="opacity:.75">(' + metaParts.join(' · ') + ')</small></div>' +
          right +
        '</div>' +
        calcBox +
        wkHtml +
      '</div>';
    }).join('');

    var ctrlCard = '<div class="ext-km-card">' +
      '<div class="ext-km-row" style="margin-bottom:8px">' +
        '<label for="kfp-kpi-tuan" style="font-size:13px;font-weight:600">Tuần báo cáo:</label>' +
        '<input type="week" id="kfp-kpi-tuan" class="ext-km-inp" style="width:auto" value="' + esc(curWk) + '"' + (canSelf ? '' : ' disabled') + '>' +
      '</div>' +
      '<label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px">Giải trình / Ghi chú tuần</label>' +
      '<textarea id="kfp-nx" class="ext-km-ta" rows="2"' + (canSelf ? '' : ' disabled') + '>' + esc(ph.nhan_xet_nv || '') + '</textarea>' +
      (canSelf ? '<div class="ext-km-row" style="justify-content:flex-end;margin-top:10px">' +
        '<button type="button" id="kfp-save" class="ext-km-btn">Lưu nháp tuần</button>' +
        '<button type="button" id="kfp-submit" class="ext-km-btn pri">Gửi tự chấm</button>' +
      '</div>' : '<div style="margin-top:6px;font-size:12px;opacity:.75">Kỳ KPI này đã khóa hoặc đã duyệt, chỉ xem.</div>') +
    '</div>';

    return summaryCard + itemsHtml + ctrlCard;
  }

  function renderFormTabBody() {
    var d = fst.data;
    if (!d) return '<div class="ext-km-card">Đang tải danh sách form báo cáo...</div>';
    if (!d.ok) return '<div class="ext-hs-err">' + esc(d.error || 'Không tải được form báo cáo.') + '</div>';

    var forms = d.forms || [];
    if (!forms.length) {
      return '<div class="ext-km-card">Đơn vị chưa cấu hình Form báo cáo công việc nào.</div>';
    }

    var curForm = forms.filter(function (f) { return f.id === fst.selectedFormId; })[0] || forms[0];
    fst.selectedFormId = curForm.id;

    var formChips = '<div class="ext-km-hist">' + forms.map(function (f) {
      return '<button type="button" class="ext-km-chip' + (f.id === curForm.id ? ' on' : '') + '" data-kfa-sel="' + esc(f.id) + '">' + esc(f.ten) + '</button>';
    }).join('') + '</div>';

    var fieldsHtml = (curForm.fields || []).map(function (f) {
      var req = f.required ? ' *' : '';
      var ctrl = '';
      if (f.type === 'text') {
        ctrl = '<input type="text" class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '">';
      } else if (f.type === 'textarea') {
        ctrl = '<textarea rows="2" class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '"></textarea>';
      } else if (f.type === 'number') {
        ctrl = '<input type="number" step="0.01" class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '">';
      } else if (f.type === 'rating_5') {
        ctrl = '<select class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '"><option value="">-- Chọn số sao --</option><option value="5">5 ★</option><option value="4">4 ★</option><option value="3">3 ★</option><option value="2">2 ★</option><option value="1">1 ★</option></select>';
      } else if (f.type === 'select') {
        ctrl = '<select class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '"><option value="">-- Chọn --</option>' +
          (f.options || []).map(function (o) { return '<option value="' + esc(o.value != null ? o.value : o.label) + '">' + esc(o.label) + '</option>'; }).join('') +
          '</select>';
      } else if (f.type === 'radio') {
        ctrl = (f.options || []).map(function (o) {
          var v = o.value != null ? o.value : o.label;
          return '<label style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:13.5px"><input type="radio" name="kfa-r-' + esc(f.key) + '" value="' + esc(v) + '"> ' + esc(o.label) + '</label>';
        }).join('');
      } else if (f.type === 'checkbox') {
        ctrl = '<label style="display:flex;align-items:center;gap:8px;font-size:13.5px"><input type="checkbox" id="kfa-' + esc(f.key) + '"> Có / Đạt</label>';
      } else if (f.type === 'checkbox_group') {
        ctrl = (f.options || []).map(function (o) {
          var v = o.value != null ? o.value : o.label;
          return '<label style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:13.5px"><input type="checkbox" class="kfa-cg-' + esc(f.key) + '" value="' + esc(v) + '"> ' + esc(o.label) + '</label>';
        }).join('');
      } else if (f.type === 'photo') {
        ctrl = '<input type="file" accept="image/*" capture="environment" class="ext-km-ta kfa-photo" id="kfa-' + esc(f.key) + '">';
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
        return '<a href="/api/ext/kpi/form/file?key=' + encodeURIComponent(fl.key) + '" target="_blank" rel="noopener" style="font-size:12px;margin-right:6px">📷 ' + esc(fl.ten || 'Ảnh') + '</a>';
      }).join('');
      var subAdjs = adjs.filter(function (a) { return a.sub_id === s.id; }).map(function (a) {
        return '<div class="ext-km-ql-box" style="margin-top:6px"><b>' + esc(a.vai_tro.toUpperCase()) + ' (' + esc(a.nguoi_tao) + '): ' + (a.diem_delta > 0 ? '+' : '') + esc(a.diem_delta) + '</b> — ' + esc(a.ly_do) + '</div>';
      }).join('');
      return '<div class="ext-km-card soft">' +
        '<div class="ext-km-row"><b>' + esc(s.tuan) + ' · ' + esc(fmtTs(s.tao)) + '</b><span>Điểm: <b>' + esc(s.diem_cuoi) + '</b>' + (s.diem_dieu_chinh ? (' (Gốc ' + esc(s.diem_goc) + ', ĐC ' + esc(s.diem_dieu_chinh) + ')') : '') + '</span></div>' +
        '<div style="font-size:12.5px;margin-top:4px">' + dataStr + '</div>' +
        (fLinks ? '<div style="margin-top:4px">' + fLinks + '</div>' : '') +
        subAdjs +
      '</div>';
    }).join('') || '<div class="ext-km-card soft">Chưa có bản ghi nào cho form này trong tháng ' + esc(fst.thang) + '.</div>';

    return formChips +
      '<div class="ext-km-card">' +
        '<div class="ext-km-row" style="margin-bottom:8px"><b>' + esc(curForm.ten) + '</b><span class="ext-km-badge ext-km-b-info">' + esc((curForm.che_do_tinh || 'avg').toUpperCase()) + '</span></div>' +
        (curForm.mo_ta ? '<div style="font-size:12.5px;opacity:.75;margin-bottom:10px">' + esc(curForm.mo_ta) + '</div>' : '') +
        '<div class="ext-km-row" style="margin-bottom:10px"><label style="font-size:13px;font-weight:600">Tuần nộp form:</label><input type="week" id="kfa-tuan" class="ext-km-inp" style="width:auto" value="' + esc(fst.tuan || d.current_tuan || '') + '"></div>' +
        fieldsHtml +
        '<div class="ext-km-row" style="justify-content:flex-end;margin-top:10px"><button type="button" id="kfa-submit" class="ext-km-btn pri"' + (fst.uploading ? ' disabled' : '') + '>' + (fst.uploading ? 'Đang tải...' : 'Gửi báo cáo') + '</button></div>' +
      '</div>' +
      '<div style="font-size:13.5px;font-weight:700;margin-top:4px">Bản ghi đã nộp tháng ' + esc(fst.thang) + ' (' + mySubs.length + ')</div>' +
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
      '<h1>Báo cáo công việc</h1>' +
    '</header>';

    var topBar =
      '<div class="ext-km-row" style="justify-content:space-between">' +
        '<label style="font-size:13px;font-weight:600">Tháng làm việc:</label>' +
        '<input type="month" id="kfp-thang" class="ext-km-inp" style="width:auto" value="' + esc(fst.thang) + '">' +
      '</div>' +
      '<div class="ext-km-tabs">' +
        '<button type="button" class="ext-km-tab' + (fst.tab === 'kpi_week' ? ' on' : '') + '" data-kfptab="kpi_week">Chấm KPI theo tuần</button>' +
        '<button type="button" class="ext-km-tab' + (fst.tab === 'form' ? ' on' : '') + '" data-kfptab="form">Form báo cáo</button>' +
      '</div>';

    var bodyHtml = fst.tab === 'form' ? renderFormTabBody() : renderKpiWeekBody();

    pg.innerHTML = hdr +
      '<main class="nvx-main" id="ext-kpi-form-main">' +
        topBar +
        (fst.err ? '<div class="ext-hs-err">' + esc(fst.err) + '</div>' : '') +
        (fst.msg ? '<div class="ext-hs-ok">' + esc(fst.msg) + '</div>' : '') +
        bodyHtml +
      '</main>';

    document.getElementById('ext-kfp-back').onclick = function () { closeFormPage(false); };

    var thEl = document.getElementById('kfp-thang');
    if (thEl) thEl.onchange = function () {
      if (!confirmDiscard()) { thEl.value = fst.thang; return; }
      fst.thang = thEl.value || fst.thang;
      fst.err = ''; fst.msg = '';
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

    // KPI week scoring bindings
    var ph = fst.kpiData && fst.kpiData.phieu;
    function recalcProvisionalTotal() {
      var outTotal = document.getElementById('kfp-self-total');
      if (!outTotal || !ph) return;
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
          var tgt = Number(aEl.getAttribute('data-tgt') || 0);
          if (aEl.value !== '' && tgt > 0) {
            sc = Math.max(0, (Number(aEl.value) / tgt) * 100);
            var capA = aEl.getAttribute('data-cap');
            if (capA !== '' && Number(capA) > 0) sc = Math.min(sc, Number(capA));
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
      outTotal.textContent = round2(sum) + '%';
    }

    pg.querySelectorAll('.kfp-act-inp').forEach(function (inp) {
      inp.oninput = function () {
        fst.dirty = true;
        var kid = inp.getAttribute('data-kho');
        var tgt = Number(inp.getAttribute('data-tgt') || 0);
        var capRaw = inp.getAttribute('data-cap');
        var out = document.getElementById('kfp-pct-' + kid);
        var hint = document.getElementById('kfp-hint-' + kid);
        if (out) {
          if (inp.value === '' || !tgt) {
            out.textContent = '–';
            if (hint) hint.textContent = 'Nhập số thực đạt để tính %';
          } else {
            var pct = Math.max(0, (Number(inp.value) / tgt) * 100);
            if (capRaw !== '' && Number(capRaw) > 0) pct = Math.min(pct, Number(capRaw));
            var rPct = round2(pct);
            out.textContent = rPct + '%';
            if (hint) hint.textContent = inp.value + ' ÷ ' + tgt + ' = ' + rPct + '%';
          }
        }
        recalcProvisionalTotal();
      };
    });
    pg.querySelectorAll('.kfp-sc-inp').forEach(function (inp) {
      inp.oninput = function () { fst.dirty = true; recalcProvisionalTotal(); };
    });
    var nxEl = document.getElementById('kfp-nx');
    if (nxEl) nxEl.oninput = function () { fst.dirty = true; };

    function postKpiWeek(path, msgOk) {
      var scores = {};
      pg.querySelectorAll('.kfp-sc-inp').forEach(function (inp) { scores[inp.getAttribute('data-kho')] = inp.value; });
      var actuals = {};
      pg.querySelectorAll('.kfp-act-inp').forEach(function (inp) { actuals[inp.getAttribute('data-kho')] = inp.value; });
      var nx = document.getElementById('kfp-nx');
      var tuanEl = document.getElementById('kfp-kpi-tuan');
      if (tuanEl && tuanEl.value) fst.tuan = tuanEl.value;
      api(path, {
        thang: fst.thang,
        tuan: tuanEl ? tuanEl.value : '',
        scores: scores,
        actuals: actuals,
        nhan_xet_nv: nx ? nx.value : ''
      }).then(function (r) {
        if (!r || !r.ok) { fst.err = (r && r.error) || 'Thao tác thất bại'; fst.msg = ''; renderPage(); return; }
        fst.err = ''; fst.msg = msgOk + ' (Điểm KPI tạm tính: ' + r.diem_tu_cham + '%)';
        loadAll();
      });
    }
    var saveK = document.getElementById('kfp-save');
    if (saveK) saveK.onclick = function () { postKpiWeek('/api/ext/kpi/me-save', 'Đã lưu nháp tuần'); };
    var subK = document.getElementById('kfp-submit');
    if (subK) subK.onclick = function () { postKpiWeek('/api/ext/kpi/me-submit', 'Đã gửi phiếu tự chấm'); };

    // Form report bindings
    pg.querySelectorAll('[data-kfa-sel]').forEach(function (b) {
      b.onclick = function () {
        fst.selectedFormId = b.getAttribute('data-kfa-sel');
        fst.err = ''; fst.msg = '';
        renderPage();
      };
    });

    var subBtn = document.getElementById('kfa-submit');
    if (subBtn) subBtn.onclick = function () {
      var forms = (fst.data && fst.data.forms) || [];
      var curForm = forms.filter(function (f) { return f.id === fst.selectedFormId; })[0] || forms[0];
      if (!curForm) return;
      var data = {};
      var photoFiles = [];
      for (var i = 0; i < (curForm.fields || []).length; i++) {
        var f = curForm.fields[i];
        if (f.type === 'photo') {
          var pEl = document.getElementById('kfa-' + f.key);
          if (pEl && pEl.files && pEl.files[0]) photoFiles.push({ key: f.key, file: pEl.files[0] });
          else if (f.required) { fst.err = 'Vui lòng đính kèm ảnh: ' + f.label; renderPage(); return; }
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

      var uploadAll = Promise.all(photoFiles.map(function (pf) {
        var fd = new FormData();
        fd.append('file', pf.file);
        return fetch('/api/ext/kpi/form/upload', { method: 'POST', credentials: 'same-origin', body: fd })
          .then(function (r) { return r.json(); })
          .then(function (ur) {
            if (!ur || !ur.ok) throw new Error((ur && ur.error) || 'Upload ảnh thất bại');
            data[pf.key] = ur.ten;
            return { key: ur.key, ten: ur.ten, mime: ur.mime, size: ur.size };
          });
      }));

      uploadAll.then(function (uploadedFiles) {
        var tuanEl = document.getElementById('kfa-tuan');
        return api('/api/ext/kpi/form/submit', {
          form_id: curForm.id,
          thang: fst.thang,
          tuan: tuanEl ? tuanEl.value : '',
          data: data,
          files: uploadedFiles
        });
      }).then(function (res) {
        fst.uploading = false;
        if (!res || !res.ok) { fst.err = (res && res.error) || 'Gửi báo cáo thất bại'; renderPage(); return; }
        fst.msg = 'Đã gửi báo cáo (Điểm quy đổi: ' + res.diem_goc + ').';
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
      '<span class="tx"><b>Báo cáo công việc</b><small>Chấm KPI theo tuần &amp; điền form báo cáo</small></span>' +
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
