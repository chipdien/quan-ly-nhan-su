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
    '.ext-km-chip.on{border-color:var(--m,#2F7D4F);background:rgba(47,125,79,.1);font-weight:700}'
  ].join('\n');
  document.head.appendChild(style);

  var st = { thang: '', data: null, msg: '', err: '' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtVnd(n) {
    var x = Math.round(Number(n) || 0);
    return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ';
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
      if (r && r.ok && r.thang) st.thang = r.thang;
      return r;
    });
  }

  function closeModal() {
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
      return '<button type="button" class="ext-km-chip' + (h.thang === d.thang ? ' on' : '') + '" data-kmth="' + esc(h.thang) + '">' +
        esc(h.thang) + ' · ' + esc(h.diem_chot) + '% (' + esc(h.xep_loai || '–') + ')' +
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
      var itemsHtml = (ph.chi_tiet || []).map(function (it) {
        var isA = it.loai === 'auto';
        var hasTgt = !isA && it.chi_tieu != null && Number(it.chi_tieu) > 0;
        var right = '';
        if (isA) {
          right = '<div><b>' + esc(it.diem_auto == null ? 0 : it.diem_auto) + '%</b> <small style="opacity:.7">(Tự động)</small></div>';
        } else if (canSelf) {
          if (hasTgt) {
            right = '<div style="display:flex;align-items:center;gap:6px">' +
              '<input type="number" step="0.01" class="ext-km-inp km-act-inp" data-kho="' + esc(it.kho_id) + '" data-tgt="' + esc(it.chi_tieu) + '" data-cap="' + esc(it.tran_vuot == null ? '' : it.tran_vuot) + '" value="' + esc(it.thuc_dat_nv == null ? '' : it.thuc_dat_nv) + '" placeholder="' + esc(it.don_vi || 'Số lượng') + '">' +
              (it.don_vi ? '<span style="font-size:12.5px;opacity:.8">' + esc(it.don_vi) + '</span>' : '') +
              '<span style="font-size:12.5px;min-width:60px" id="km-pct-' + esc(it.kho_id) + '">' + (it.diem_tu_cham == null ? '–' : '<b>' + esc(it.diem_tu_cham) + '%</b>') + '</span>' +
            '</div>';
          } else {
            right = '<input type="number" step="0.5" class="ext-km-inp km-sc-inp" data-kho="' + esc(it.kho_id) + '" value="' + esc(it.diem_tu_cham == null ? '' : it.diem_tu_cham) + '" placeholder="%">';
          }
        } else {
          var nvTxt = hasTgt && it.thuc_dat_nv != null
            ? (esc(it.thuc_dat_nv) + '/' + esc(it.chi_tieu) + ' ' + esc(it.don_vi || '') + ' (' + esc(it.diem_tu_cham == null ? 0 : it.diem_tu_cham) + '%)')
            : (it.diem_tu_cham == null ? '–' : esc(it.diem_tu_cham) + '%');
          right = '<div>Tự chấm: <b>' + nvTxt + '</b> · QL: <b>' + esc(it.diem_ql == null ? '–' : it.diem_ql + '%') + '</b></div>';
        }
        return '<div class="ext-km-card">' +
          '<div class="ext-km-row">' +
            '<div style="flex:1;min-width:180px"><b>' + esc(it.ten) + '</b> <small style="opacity:.75">(' + esc(it.trong_so) + '%)</small>' +
            (hasTgt ? '<div style="font-size:12px;opacity:.8">Chỉ tiêu giao: <b>' + esc(it.chi_tieu) + (it.don_vi ? ' ' + esc(it.don_vi) : '') + '</b></div>' : '') +
            (isA && it.gia_tri_tho != null ? '<div style="font-size:12px;opacity:.75">Giá trị ghi nhận: ' + esc(it.gia_tri_tho) + (it.don_vi ? ' ' + esc(it.don_vi) : '') + '</div>' : '') +
            '</div>' +
            right +
          '</div>' +
        '</div>';
      }).join('');

      var adjVal = Number(ph.diem_dieu_chinh || 0);
      var adjTxt = adjVal ? (' · Điều chỉnh: <b>' + (adjVal > 0 ? '+' : '') + esc(adjVal) + '%</b>' + (ph.ly_do_dieu_chinh ? ' (' + esc(ph.ly_do_dieu_chinh) + ')' : '')) : '';
      var hsEff = ph.luong_hs_override != null ? Number(ph.luong_hs_override) : (Number(ph.luong_hs_muc_tieu) || 0);
      var congTxt = (ph.nhan_ty_le_cong && ph.he_so_cong != null && Number(ph.he_so_cong) !== 1)
        ? (' · Công: <b>' + esc(Math.round(Number(ph.he_so_cong) * 10000) / 100) + '%</b>')
        : '';
      var moneyTxt = hsEff > 0
        ? ('<div style="margin-top:6px;font-size:13px">Lương HS mục tiêu: <b>' + esc(fmtVnd(hsEff)) + '</b>' + congTxt + ' · Tiền thưởng KPI: <b style="color:var(--m,#2F7D4F)">' + esc(fmtVnd(ph.tien_thuong || 0)) + '</b></div>')
        : '';

      bodyHtml +=
        '<div class="ext-km-card">' +
          '<div class="ext-km-row">' +
            '<div><b>Tháng ' + esc(ph.thang) + '</b> · ' + esc(stLabel(ph.trang_thai)) + '</div>' +
            '<div>Điểm KPI: <b>' + esc(ph.diem_chot) + '%</b>' + adjTxt + ' · Hạng <b>' + esc(ph.xep_loai || '–') + '</b> · Thưởng <b>' + esc(ph.ti_le_thuong) + '%</b></div>' +
          '</div>' +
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
        st.err = ''; st.msg = '';
        loadMe(b.getAttribute('data-kmth')).then(drawModal);
      };
    });

    ov.querySelectorAll('.km-act-inp').forEach(function (inp) {
      inp.oninput = function () {
        var kid = inp.getAttribute('data-kho');
        var tgt = Number(inp.getAttribute('data-tgt') || 0);
        var capRaw = inp.getAttribute('data-cap');
        var out = document.getElementById('km-pct-' + kid);
        if (!out) return;
        if (inp.value === '' || !tgt) { out.innerHTML = '–'; return; }
        var pct = Math.max(0, (Number(inp.value) / tgt) * 100);
        if (capRaw !== '' && Number(capRaw) > 0) pct = Math.min(pct, Number(capRaw));
        out.innerHTML = '<b>' + (Math.round(pct * 100) / 100) + '%</b>';
      };
    });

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
    btn.className = hsBtn.className || '';
    btn.style.marginTop = '8px';
    btn.innerHTML = '<div class="tx"><b>KPI của tôi</b><small>Xem điểm KPI hàng tháng & tự đánh giá</small></div>';
    btn.onclick = function () {
      st.err = ''; st.msg = '';
      drawModal();
      loadMe(st.thang).then(drawModal);
    };
    hsBtn.parentNode.insertBefore(btn, hsBtn.nextSibling);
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
