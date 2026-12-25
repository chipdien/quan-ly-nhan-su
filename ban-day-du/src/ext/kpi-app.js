export const EXT_KPI_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extKpiAppLoaded) return;
  window.__extKpiAppLoaded = true;

  var style = document.createElement('style');
  style.textContent = [
    '#ext-kpi-me-ov{position:fixed;inset:0;z-index:9998;background:rgba(15,23,42,.52);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;padding:12px}',
    '#ext-kpi-me-dlg{background:var(--mcard,#fff);color:inherit;width:min(720px,100%);max-height:90vh;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.22);display:flex;flex-direction:column;overflow:hidden}',
    '#ext-kpi-me-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px;border-bottom:1px solid var(--mline,rgba(0,0,0,.08))}',
    '#ext-kpi-me-hd h3{margin:0;font-size:16px}',
    '#ext-kpi-me-bd{padding:14px 18px;overflow:auto;flex:1;display:flex;flex-direction:column;gap:12px}',
    '.ext-km-card{border:1px solid var(--mline,rgba(0,0,0,.1));border-radius:14px;padding:12px 14px;background:rgba(148,163,184,.06)}',
    '.ext-km-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
    '.ext-km-inp{width:90px;padding:6px 9px;border-radius:10px;border:1px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);color:inherit;font:inherit;font-size:14px}',
    '.ext-km-ta{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:1px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);color:inherit;font:inherit;font-size:14px}',
    '.ext-km-btn{padding:8px 14px;border-radius:10px;border:1px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);color:inherit;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}',
    '.ext-km-btn.pri{background:var(--m,#2F7D4F);border-color:var(--m,#2F7D4F);color:#fff}',
    '.ext-km-hist{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}',
    '.ext-km-chip{padding:6px 10px;border-radius:10px;border:1px solid var(--mline,#cbd5e1);font-size:12.5px;cursor:pointer;white-space:nowrap;background:var(--mcard,#fff);color:inherit}',
    '.ext-km-chip.on{border-color:var(--m,#2F7D4F);background:rgba(47,125,79,.1);font-weight:700}',
    '.ext-km-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700}',
    '.ext-km-b-warn{background:#FEF3C7;color:#92400E}',
    '.ext-km-b-ok{background:#DCFCE7;color:#166534}',
    '.ext-km-b-info{background:#DBEAFE;color:#1D4ED8}',
    '.ext-km-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--mline,rgba(0,0,0,.1))}',
    '.ext-km-cell small{display:block;font-size:11.5px;opacity:.7;margin-bottom:2px}',
    '.ext-km-calc{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;align-items:center;margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--mcard,#fff);border:1px solid var(--mline,rgba(0,0,0,.08))}',
    '.ext-km-pct-pill{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;background:rgba(47,125,79,.12);color:var(--m,#2F7D4F);font-weight:700;font-size:13.5px}',
    '.ext-km-adj-list{margin:6px 0 0;padding-left:16px;font-size:12.5px;opacity:.9}'
  ].join('\n');
  document.head.appendChild(style);

  var st = { thang: '', data: null, msg: '', err: '', dirty: false, badgeLoaded: false };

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
      bEl.innerHTML = '<span class="ext-km-badge ext-km-b-ok">' + esc(ph.diem_chot) + '%</span>';
    } else {
      bEl.innerHTML = '';
    }
  }

  function confirmDiscard() {
    if (!st.dirty) return true;
    return confirm('Bạn có thay đổi chưa lưu nháp. Bỏ qua thay đổi?');
  }

  function closeModal() {
    if (!confirmDiscard()) return;
    st.dirty = false;
    var ov = document.getElementById('ext-kpi-me-ov');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }

  function drawModal() {
    var ov = document.getElementById('ext-kpi-me-ov');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ext-kpi-me-ov';
      ov.onclick = function (e) { if (e.target === ov) closeModal(); };
      document.body.appendChild(ov);
    }

    var d = st.data;
    if (!d) {
      ov.innerHTML = '<div id="ext-kpi-me-dlg"><div id="ext-kpi-me-hd"><h3>KPI của tôi</h3><button type="button" class="ext-km-btn" id="ext-km-x">Đóng</button></div><div id="ext-kpi-me-bd">Đang tải...</div></div>';
      document.getElementById('ext-km-x').onclick = closeModal;
      return;
    }

    if (!d.ok) {
      ov.innerHTML = '<div id="ext-kpi-me-dlg"><div id="ext-kpi-me-hd"><h3>KPI của tôi</h3><button type="button" class="ext-km-btn" id="ext-km-x">Đóng</button></div><div id="ext-kpi-me-bd"><div class="ext-hs-err">' + esc(d.error || 'Không tải được KPI') + '</div></div></div>';
      document.getElementById('ext-km-x').onclick = closeModal;
      return;
    }

    var histHtml = (d.history || []).map(function (h) {
      var mTxt = Number(h.tien_thuong) > 0 ? (' · ' + fmtVnd(h.tien_thuong)) : '';
      return '<button type="button" class="ext-km-chip' + (h.thang === d.thang ? ' on' : '') + '" data-kmth="' + esc(h.thang) + '">' +
        esc(h.thang) + ' · ' + esc(h.diem_chot) + '% (' + esc(h.xep_loai || '–') + ')' + esc(mTxt) +
      '</button>';
    }).join('');

    var bodyHtml = '';
    if (st.err) bodyHtml += '<div class="ext-hs-err">' + esc(st.err) + '</div>';
    if (st.msg) bodyHtml += '<div class="ext-hs-ok">' + esc(st.msg) + '</div>';

    var ph = d.phieu;
    if (!ph) {
      bodyHtml += '<div class="ext-km-card">Chưa có phiếu KPI cho tháng <b>' + esc(d.thang) + '</b>.</div>';
    } else {
      var canSelf = d.ky && d.ky.trang_thai === 'mo' && ph.trang_thai !== 'da_duyet' && ph.trang_thai !== 'da_chot';
      var hanTxt = '';
      if (d.ky && d.ky.han_tu_cham) {
        var todayIso = new Date().toISOString().slice(0, 10);
        var isLate = canSelf && d.ky.han_tu_cham < todayIso;
        hanTxt = ' <span class="ext-km-badge ' + (isLate ? 'ext-km-b-warn' : 'ext-km-b-info') + '">Hạn tự chấm: ' + esc(fmtDateVn(d.ky.han_tu_cham)) + '</span>';
      }

      var itemsHtml = (ph.chi_tiet || []).map(function (it) {
        var isA = it.loai === 'auto';
        var hasTgt = !isA && it.chi_tieu != null && Number(it.chi_tieu) > 0;
        var dv = it.don_vi ? (' ' + esc(it.don_vi)) : '';
        var metaParts = ['Trọng số ' + esc(it.trong_so) + '%'];
        if (it.tran_vuot) metaParts.push('Trần ' + esc(it.tran_vuot) + '%');
        if (it.diem_dong_gop != null) metaParts.push('Đóng góp: ' + esc(it.diem_dong_gop));

        var right = '';
        var selfCalcBox = '';
        if (isA) {
          right = '<div><b>' + esc(it.diem_auto == null ? 0 : it.diem_auto) + '%</b> <small style="opacity:.7">(Hệ thống tự tính)</small></div>';
        } else if (canSelf) {
          if (hasTgt) {
            var pctText = it.diem_tu_cham == null ? '–' : (esc(it.diem_tu_cham) + '%');
            var fHint = (it.thuc_dat_nv != null) ? (esc(it.thuc_dat_nv) + ' ÷ ' + esc(it.chi_tieu) + ' = ' + esc(it.diem_tu_cham) + '%') : 'Nhập số thực đạt để tự tính %';
            selfCalcBox = '<div class="ext-km-calc">' +
              '<div class="ext-km-cell"><small>Mục tiêu đã giao</small><b>' + esc(it.chi_tieu) + dv + '</b></div>' +
              '<div class="ext-km-cell"><small>Số liệu thực đạt của bạn</small>' +
                '<div style="display:flex;align-items:center;gap:6px">' +
                  '<input type="number" step="0.01" class="ext-km-inp km-act-inp" data-kho="' + esc(it.kho_id) + '" data-tgt="' + esc(it.chi_tieu) + '" data-cap="' + esc(it.tran_vuot == null ? '' : it.tran_vuot) + '" data-w="' + esc(it.trong_so) + '" value="' + esc(it.thuc_dat_nv == null ? '' : it.thuc_dat_nv) + '" placeholder="' + esc(it.don_vi || 'Nhập số') + '">' +
                  (it.don_vi ? '<span style="font-size:12.5px;opacity:.8">' + esc(it.don_vi) + '</span>' : '') +
                '</div>' +
              '</div>' +
              '<div class="ext-km-cell"><small>Tỉ lệ đạt (tự tính)</small><span class="ext-km-pct-pill" id="km-pct-' + esc(it.kho_id) + '">' + pctText + '</span><div id="km-hint-' + esc(it.kho_id) + '" style="font-size:11px;opacity:.7;margin-top:2px">' + fHint + '</div></div>' +
            '</div>';
          } else {
            right = '<div style="text-align:right"><small style="display:block;font-size:11px;opacity:.7;margin-bottom:2px">Tự đánh giá (%)</small><input type="number" step="0.5" class="ext-km-inp km-sc-inp" data-kho="' + esc(it.kho_id) + '" data-cap="' + esc(it.tran_vuot == null ? '' : it.tran_vuot) + '" data-w="' + esc(it.trong_so) + '" value="' + esc(it.diem_tu_cham == null ? '' : it.diem_tu_cham) + '" placeholder="%"></div>';
          }
        }

        var detailGrid = '';
        if (!canSelf) {
          var nvCell = isA
            ? (it.gia_tri_tho == null ? '–' : (esc(it.gia_tri_tho) + dv))
            : (hasTgt && it.thuc_dat_nv != null
              ? ('<b>' + esc(it.thuc_dat_nv) + dv + '</b> → <span class="ext-km-pct-pill" style="padding:1px 7px;font-size:12px">' + esc(it.diem_tu_cham == null ? 0 : it.diem_tu_cham) + '%</span>')
              : (it.diem_tu_cham == null ? '–' : ('<b>' + esc(it.diem_tu_cham) + '%</b>')));
          var qlCell = isA
            ? ('<b>' + esc(it.diem_auto == null ? 0 : it.diem_auto) + '%</b>')
            : (hasTgt && it.thuc_dat_ql != null
              ? ('<b>' + esc(it.thuc_dat_ql) + dv + '</b> → <b>' + esc(it.diem_ql == null ? '–' : it.diem_ql + '%') + '</b>')
              : ('<b>' + esc(it.diem_ql == null ? '–' : it.diem_ql + '%') + '</b>'));
          detailGrid = '<div class="ext-km-grid">' +
            (hasTgt ? '<div class="ext-km-cell"><small>Mục tiêu đã giao</small><b>' + esc(it.chi_tieu) + dv + '</b></div>' : '') +
            '<div class="ext-km-cell"><small>' + (isA ? 'Số liệu ghi nhận' : 'NV thực đạt / Tự chấm') + '</small>' + nvCell + '</div>' +
            '<div class="ext-km-cell"><small>Quản lý duyệt</small>' + qlCell + '</div>' +
          '</div>';
        }

        return '<div class="ext-km-card">' +
          '<div class="ext-km-row">' +
            '<div style="flex:1;min-width:180px"><b>' + esc(it.ten) + '</b> <small style="opacity:.75">(' + metaParts.join(' · ') + ')</small>' +
            (canSelf && !isA && !hasTgt ? '<div style="font-size:11.5px;opacity:.7">Chưa đặt mục tiêu số lượng — nhập trực tiếp %</div>' : '') +
            (canSelf && isA && it.gia_tri_tho != null ? '<div style="font-size:12px;opacity:.75">Giá trị ghi nhận: ' + esc(it.gia_tri_tho) + dv + '</div>' : '') +
            '</div>' +
            right +
          '</div>' +
          selfCalcBox +
          detailGrid +
        '</div>';
      }).join('');

      var adjList = Array.isArray(ph.dieu_chinh_list) && ph.dieu_chinh_list.length
        ? ph.dieu_chinh_list
        : ((ph.diem_dieu_chinh || ph.ly_do_dieu_chinh) ? [{ diem: ph.diem_dieu_chinh || 0, ly_do: ph.ly_do_dieu_chinh || '' }] : []);
      var adjVal = Number(ph.diem_dieu_chinh || 0);
      var adjTxt = adjVal ? (' · Điều chỉnh: <b>' + (adjVal > 0 ? '+' : '') + esc(adjVal) + '%</b>') : '';
      var adjDetailHtml = adjList.length
        ? '<ul class="ext-km-adj-list">' + adjList.map(function (a) {
            var dNum = Number(a.diem) || 0;
            return '<li><b>' + (dNum > 0 ? '+' : '') + esc(dNum) + '%</b>' + (a.ly_do ? ': ' + esc(a.ly_do) : '') + '</li>';
          }).join('') + '</ul>'
        : '';

      var hsEff = ph.luong_hs_override != null ? Number(ph.luong_hs_override) : (Number(ph.luong_hs_muc_tieu) || 0);
      var isFinal = ph.trang_thai === 'da_duyet' || ph.trang_thai === 'da_chot';
      var bonusTitle = isFinal ? 'Tiền thưởng KPI' : 'Thưởng dự kiến';
      var congPct = ph.he_so_cong != null ? Math.round(Number(ph.he_so_cong) * 10000) / 100 : 100;
      var formulaTxt = fmtVnd(hsEff) + ' × ' + esc(ph.ti_le_thuong) + '%' + (ph.nhan_ty_le_cong ? (' × ' + congPct + '% công') : '');
      var moneyTxt = hsEff > 0
        ? ('<div style="margin-top:6px;font-size:13px">' + bonusTitle + ': <b style="color:var(--m,#2F7D4F)">' + esc(fmtVnd(ph.tien_thuong || 0)) + '</b> <small style="opacity:.75">(' + esc(formulaTxt) + ')</small></div>')
        : '';

      bodyHtml +=
        '<div class="ext-km-card">' +
          '<div class="ext-km-row">' +
            '<div><b>Tháng ' + esc(ph.thang) + '</b> · ' + esc(stLabel(ph.trang_thai)) + hanTxt + '</div>' +
            '<div>' + (canSelf ? ('Tạm tính tự chấm: <b id="km-self-total">' + esc(ph.diem_tu_cham) + '%</b> · ') : '') + 'Điểm KPI: <b>' + esc(ph.diem_chot) + '%</b>' + adjTxt + ' · Hạng <b>' + esc(ph.xep_loai || '–') + '</b> · Thưởng <b>' + esc(ph.ti_le_thuong) + '%</b></div>' +
          '</div>' +
          adjDetailHtml +
          moneyTxt +
          (ph.nhan_xet_ql ? '<div style="margin-top:8px;font-size:13px"><b>Nhận xét quản lý:</b> ' + esc(ph.nhan_xet_ql) + '</div>' : '') +
        '</div>' +
        itemsHtml +
        '<div><label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px">Giải trình / Tự nhận xét</label>' +
        '<textarea id="km-nx" class="ext-km-ta" rows="2"' + (canSelf ? '' : ' disabled') + '>' + esc(ph.nhan_xet_nv || '') + '</textarea></div>' +
        (canSelf ? '<div class="ext-km-row" style="justify-content:flex-end">' +
          '<button type="button" id="km-save" class="ext-km-btn">Lưu nháp</button>' +
          '<button type="button" id="km-submit" class="ext-km-btn pri">Gửi tự chấm</button>' +
        '</div>' : '');
    }

    ov.innerHTML =
      '<div id="ext-kpi-me-dlg">' +
        '<div id="ext-kpi-me-hd"><h3>KPI của tôi</h3><button type="button" class="ext-km-btn" id="ext-km-x">Đóng</button></div>' +
        '<div id="ext-kpi-me-bd">' +
          (histHtml ? '<div class="ext-km-hist">' + histHtml + '</div>' : '') +
          bodyHtml +
        '</div>' +
      '</div>';

    document.getElementById('ext-km-x').onclick = closeModal;
    ov.querySelectorAll('[data-kmth]').forEach(function (b) {
      b.onclick = function () {
        if (!confirmDiscard()) return;
        st.dirty = false;
        st.err = ''; st.msg = '';
        loadMe(b.getAttribute('data-kmth')).then(drawModal);
      };
    });

    function recalcSelfTotal() {
      var outTotal = document.getElementById('km-self-total');
      if (!outTotal || !ph) return;
      var sum = 0;
      var actMap = {};
      var scMap = {};
      ov.querySelectorAll('.km-act-inp').forEach(function (el) { actMap[el.getAttribute('data-kho')] = el; });
      ov.querySelectorAll('.km-sc-inp').forEach(function (el) { scMap[el.getAttribute('data-kho')] = el; });
      (ph.chi_tiet || []).forEach(function (it) {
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

    ov.querySelectorAll('.km-act-inp').forEach(function (inp) {
      inp.oninput = function () {
        st.dirty = true;
        var kid = inp.getAttribute('data-kho');
        var tgt = Number(inp.getAttribute('data-tgt') || 0);
        var capRaw = inp.getAttribute('data-cap');
        var out = document.getElementById('km-pct-' + kid);
        var hint = document.getElementById('km-hint-' + kid);
        if (out) {
          if (inp.value === '' || !tgt) {
            out.textContent = '–';
            if (hint) hint.textContent = 'Nhập số thực đạt để tự tính %';
          } else {
            var pct = Math.max(0, (Number(inp.value) / tgt) * 100);
            if (capRaw !== '' && Number(capRaw) > 0) pct = Math.min(pct, Number(capRaw));
            var rPct = round2(pct);
            out.textContent = rPct + '%';
            if (hint) hint.textContent = inp.value + ' ÷ ' + tgt + ' = ' + rPct + '%';
          }
        }
        recalcSelfTotal();
      };
    });
    ov.querySelectorAll('.km-sc-inp').forEach(function (inp) {
      inp.oninput = function () { st.dirty = true; recalcSelfTotal(); };
    });
    var nxEl = document.getElementById('km-nx');
    if (nxEl) nxEl.oninput = function () { st.dirty = true; };

    function postSelf(path, msgOk) {
      var scores = {};
      ov.querySelectorAll('.km-sc-inp').forEach(function (inp) {
        scores[inp.getAttribute('data-kho')] = inp.value;
      });
      var actuals = {};
      ov.querySelectorAll('.km-act-inp').forEach(function (inp) {
        actuals[inp.getAttribute('data-kho')] = inp.value;
      });
      var nx = document.getElementById('km-nx');
      api(path, {
        thang: st.thang,
        scores: scores,
        actuals: actuals,
        nhan_xet_nv: nx ? nx.value : ''
      }).then(function (r) {
        if (!r || !r.ok) { st.err = (r && r.error) || 'Thao tác thất bại'; st.msg = ''; drawModal(); return; }
        st.err = ''; st.msg = msgOk + ' (Điểm tự chấm: ' + r.diem_tu_cham + '%)';
        loadMe(st.thang).then(drawModal);
      });
    }
    var saveB = document.getElementById('km-save');
    if (saveB) saveB.onclick = function () { postSelf('/api/ext/kpi/me-save', 'Đã lưu nháp tự chấm'); };
    var subB = document.getElementById('km-submit');
    if (subB) subB.onclick = function () { postSelf('/api/ext/kpi/me-submit', 'Đã gửi phiếu tự chấm'); };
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
      '<span class="tx"><b>KPI của tôi <span id="ext-kpi-menu-badge" style="margin-left:4px;vertical-align:middle"></span></b><small>Xem điểm KPI hàng tháng &amp; tự đánh giá</small></span>' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    btn.onclick = function () {
      st.err = ''; st.msg = '';
      drawModal();
      loadMe(st.thang).then(drawModal);
    };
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
        return t && t.nodeType === 1 && t.closest && (t.closest('#ext-kpi-menu-btn') || t.closest('#ext-tram-pin-box') || t.closest('#ext-hs-box') || t.closest('#ext-hs-hist-box'));
      });
      if (!internalOnly) {
        ensureMenuBtn();
        ensureTramPinBox();
      }
    }).observe(appEl, { childList: true, subtree: true });
    ensureMenuBtn();
    ensureTramPinBox();
  }
})();`;
