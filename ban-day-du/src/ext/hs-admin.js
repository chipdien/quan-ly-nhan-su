export const EXT_ADMIN_JS = String.raw`;(function () {
  'use strict';
  if (window.__extHsAdminLoaded) return;
  window.__extHsAdminLoaded = true;

  var style = document.createElement('style');
  style.textContent = [
    '#ext-hs-navbtn{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:10px;border:1px solid var(--line,#dbe3dc);background:var(--card,#fff);color:inherit;font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}',
    '#ext-hs-navbtn:hover{border-color:var(--pri,#2F7D4F)}',
    '#ext-hs-navbtn .ext-cnt{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#D97706;color:#fff;font-size:11px;font-weight:700}',
    '#ext-hs-navbtn.zero .ext-cnt{background:var(--muted,#94a3b8)}',
    '#ext-hs-ov{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.52);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;padding:16px}',
    '#ext-hs-dlg{background:var(--card,#fff);color:var(--ink,#1f2a1c);width:min(960px,100%);max-height:88vh;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.22);display:flex;flex-direction:column;overflow:hidden}',
    '#ext-hs-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid var(--line,#e2e8f0)}',
    '#ext-hs-hd h3{margin:0;font-size:17px}',
    '#ext-hs-tabs{display:flex;gap:8px;padding:10px 20px;border-bottom:1px solid var(--line,#e2e8f0);align-items:center;flex-wrap:wrap}',
    '.ext-tab{padding:6px 13px;border-radius:999px;border:1px solid var(--line,#cbd5e1);background:transparent;font:inherit;font-size:13px;font-weight:600;cursor:pointer;color:inherit}',
    '.ext-tab.on{background:var(--pri,#2F7D4F);border-color:var(--pri,#2F7D4F);color:#fff}',
    '#ext-hs-bd{padding:16px 20px;overflow:auto;flex:1;display:flex;flex-direction:column;gap:12px}',
    '.ext-req{border:1px solid var(--line,#e2e8f0);border-radius:14px;padding:14px 16px;background:var(--paper,#fbfcf9)}',
    '.ext-req-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px}',
    '.ext-req-meta{font-size:12.5px;color:var(--muted,#64748b)}',
    '.ext-tbl{width:100%;border-collapse:collapse;font-size:13.5px;margin-top:8px}',
    '.ext-tbl th,.ext-tbl td{padding:7px 10px;border-bottom:1px solid var(--line,#e2e8f0);text-align:left;vertical-align:top}',
    '.ext-tbl th{font-size:12px;color:var(--muted,#64748b);font-weight:600}',
    '.ext-old{color:var(--muted,#64748b);text-decoration:line-through}',
    '.ext-new{color:var(--pri,#2F7D4F);font-weight:700}',
    '.ext-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px;justify-content:flex-end}',
    '.ext-pill{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700}',
    '.ext-p-cho{background:#FEF3C7;color:#92400E}',
    '.ext-p-duyet{background:#DCFCE7;color:#166534}',
    '.ext-p-tuchoi{background:#FEE2E2;color:#991B1B}',
    '.ext-p-huy{background:#F1F5F9;color:#475569}',
    '.ext-flt{display:flex;gap:8px;flex-wrap:wrap;align-items:center}',
    '.ext-flt input,.ext-flt select{padding:6px 10px;border-radius:10px;border:1px solid var(--line,#cbd5e1);font:inherit;font-size:13px;background:var(--card,#fff);color:inherit}',
    '.ext-err{padding:10px 12px;border-radius:10px;background:#FEE2E2;color:#991B1B;font-size:13px}',
    '.ext-ok{padding:10px 12px;border-radius:10px;background:#DCFCE7;color:#166534;font-size:13px}'
  ].join('\n');
  document.head.appendChild(style);

  var state = { tab: 'cho', q: '', act: '', showSens: false, count: 0, allowed: false, approvedAny: false };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtTs(ts) {
    if (!ts) return '';
    var d = new Date(Number(ts));
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ' ' + p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function pillHtml(st) {
    var map = {
      'Chờ duyệt': ['ext-p-cho', 'Chờ duyệt'],
      'Đã duyệt': ['ext-p-duyet', 'Đã duyệt'],
      'Từ chối': ['ext-p-tuchoi', 'Từ chối'],
      'Đã hủy': ['ext-p-huy', 'Đã hủy'],
      gui: ['ext-p-cho', 'Gửi yêu cầu'],
      duyet: ['ext-p-duyet', 'Đã duyệt'],
      tu_choi: ['ext-p-tuchoi', 'Từ chối'],
      huy: ['ext-p-huy', 'Đã hủy']
    };
    var x = map[st] || ['ext-p-huy', st];
    return '<span class="ext-pill ' + x[0] + '">' + esc(x[1]) + '</span>';
  }

  function api(url, body) {
    var opt = { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opt.headers['content-type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return fetch(url, opt).then(function (r) {
      return r.json().catch(function () { return { ok: false, loi: 'Lỗi phản hồi (' + r.status + ')' }; });
    });
  }

  function ensureButton() {
    var tools = document.querySelector('.top-tools');
    if (!tools) return null;
    var btn = document.getElementById('ext-hs-navbtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'ext-hs-navbtn';
      btn.type = 'button';
      btn.title = 'Duyệt yêu cầu cập nhật hồ sơ & xem lịch sử thay đổi';
      btn.onclick = openModal;
      tools.insertBefore(btn, tools.firstChild);
    }
    btn.hidden = !state.allowed;
    btn.className = state.count > 0 ? '' : 'zero';
    if (btn.getAttribute('data-cnt') !== String(state.count)) {
      btn.setAttribute('data-cnt', String(state.count));
      btn.innerHTML = '<span>Duyệt hồ sơ</span><span class="ext-cnt">' + state.count + '</span>';
    }
    return btn;
  }

  function refreshCount() {
    api('/api/ext/hs-ds?summary=1').then(function (j) {
      if (!j || !j.ok) {
        state.allowed = false;
        ensureButton();
        return;
      }
      state.allowed = true;
      state.count = j.pending_count || 0;
      ensureButton();
    }).catch(function () { });
  }

  function closeModal() {
    var ov = document.getElementById('ext-hs-ov');
    if (ov) ov.remove();
    if (state.approvedAny) {
      state.approvedAny = false;
      var reloadBtn = document.querySelector('[data-act="sv-reload"]');
      if (reloadBtn) reloadBtn.click();
      else if (!document.querySelector('#svSt.busy')) location.reload();
    }
  }

  function renderModalBody() {
    var bd = document.getElementById('ext-hs-bd');
    if (!bd) return;
    bd.innerHTML = '<div class="ext-req-meta">Đang tải dữ liệu…</div>';
    var url = '/api/ext/hs-ds?q=' + encodeURIComponent(state.q) + (state.act ? '&act=' + encodeURIComponent(state.act) : '');
    api(url).then(function (j) {
      if (!document.getElementById('ext-hs-bd')) return;
      if (!j || !j.ok) {
        bd.innerHTML = '<div class="ext-err">' + esc((j && j.loi) || 'Không tải được dữ liệu.') + '</div>';
        return;
      }
      state.count = j.pending_count || 0;
      ensureButton();
      var tabCho = document.getElementById('ext-t-cho');
      if (tabCho) tabCho.textContent = 'Chờ duyệt (' + state.count + ')';

      var h = '';
      if (state.approvedAny) {
        h += '<div class="ext-ok">Đã duyệt và áp dụng thay đổi lên máy chủ. Khi đóng hộp thoại này trang quản trị sẽ tự tải lại dữ liệu mới.</div>';
      }

      if (state.tab === 'cho') {
        var reqs = (j.requests || []).filter(function (r) { return r.trang_thai === 'Chờ duyệt'; });
        h += '<div class="ext-flt">' +
          '<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer"><input type="checkbox" id="ext-sens-ck"' + (state.showSens ? ' checked' : '') + '> Hiện đầy đủ số CCCD / BHXH / Tài khoản</label>' +
          '</div>';
        if (!reqs.length) {
          h += '<div class="ext-req"><div class="ext-req-meta">Hiện không có yêu cầu cập nhật hồ sơ nào đang chờ duyệt.</div></div>';
        } else {
          h += reqs.map(function (r) {
            var ch = (state.showSens && r.thay_doi_raw) ? r.thay_doi_raw : r.thay_doi;
            var keys = Object.keys(ch || {});
            return '<div class="ext-req" data-yc="' + esc(r.id) + '">' +
              '<div class="ext-req-hd"><div><b>' + esc(r.ten || r.ma) + '</b> <span class="ext-req-meta">(' + esc(r.ma) + (r.pb ? ' · ' + esc(r.pb) : '') + (r.cty ? ' · ' + esc(r.cty) : '') + ')</span>' +
              '<div class="ext-req-meta">Gửi lúc ' + esc(fmtTs(r.tao)) + '</div></div>' + pillHtml(r.trang_thai) + '</div>' +
              (r.ghi_chu ? '<div style="font-size:13px;margin-bottom:6px"><b>Ghi chú nhân viên:</b> ' + esc(r.ghi_chu) + '</div>' : '') +
              '<table class="ext-tbl"><thead><tr><th>Trường thông tin</th><th>Hiện tại</th><th>Đề xuất mới</th></tr></thead><tbody>' +
              keys.map(function (k) {
                var c = ch[k] || {};
                return '<tr><td><b>' + esc(c.label || k) + '</b></td><td class="ext-old">' + esc(c.old === '' || c.old == null ? '(trống)' : c.old) + '</td><td class="ext-new">' + esc(c.new === '' || c.new == null ? '(bỏ trống)' : c.new) + '</td></tr>';
              }).join('') +
              '</tbody></table>' +
              (j.can_duyet ? '<div class="ext-acts"><button type="button" class="btn btn-sm" data-ext-tc="' + esc(r.id) + '">Từ chối</button><button type="button" class="btn btn-sm btn-primary" data-ext-dy="' + esc(r.id) + '">Duyệt & áp dụng</button></div>' : '<div class="ext-req-meta" style="margin-top:8px">Tài khoản chỉ có quyền xem, không thể duyệt.</div>') +
              '<div class="ext-msg" style="margin-top:8px"></div>' +
              '</div>';
          }).join('');
        }
      } else {
        h += '<form class="ext-flt" id="ext-hist-flt">' +
          '<input type="search" id="ext-hq" value="' + esc(state.q) + '" placeholder="Tìm theo Mã NV hoặc tên…">' +
          '<select id="ext-hact"><option value="">Tất cả thao tác</option><option value="duyet"' + (state.act === 'duyet' ? ' selected' : '') + '>Đã duyệt</option><option value="tu_choi"' + (state.act === 'tu_choi' ? ' selected' : '') + '>Từ chối</option><option value="gui"' + (state.act === 'gui' ? ' selected' : '') + '>Gửi yêu cầu</option><option value="huy"' + (state.act === 'huy' ? ' selected' : '') + '>Đã hủy</option></select>' +
          '<button type="submit" class="btn btn-sm">Lọc</button>' +
          '</form>';
        var hist = j.history || [];
        if (!hist.length) {
          h += '<div class="ext-req"><div class="ext-req-meta">Chưa có bản ghi lịch sử thay đổi hồ sơ nào khớp bộ lọc.</div></div>';
        } else {
          h += hist.map(function (it) {
            var ch = it.thay_doi || {};
            var keys = Object.keys(ch);
            return '<div class="ext-req">' +
              '<div class="ext-req-hd"><div><b>' + esc(it.ten || it.ma) + '</b> <span class="ext-req-meta">(' + esc(it.ma) + (it.pb ? ' · ' + esc(it.pb) : '') + ')</span>' +
              '<div class="ext-req-meta">' + esc(fmtTs(it.at)) + (it.nguoi_ten ? ' · Thực hiện: ' + esc(it.nguoi_ten) : '') + '</div></div>' + pillHtml(it.hanh_dong) + '</div>' +
              (it.ghi_chu ? '<div style="font-size:13px;margin-bottom:6px">' + esc(it.ghi_chu) + '</div>' : '') +
              '<table class="ext-tbl"><thead><tr><th>Trường thông tin</th><th>Giá trị cũ</th><th>Giá trị mới</th></tr></thead><tbody>' +
              keys.map(function (k) {
                var c = ch[k] || {};
                return '<tr><td><b>' + esc(c.label || k) + '</b></td><td class="ext-old">' + esc(c.old === '' || c.old == null ? '(trống)' : c.old) + '</td><td class="ext-new">' + esc(c.new === '' || c.new == null ? '(bỏ trống)' : c.new) + '</td></tr>';
              }).join('') +
              '</tbody></table></div>';
          }).join('');
        }
      }

      bd.innerHTML = h;

      var sensCk = document.getElementById('ext-sens-ck');
      if (sensCk) sensCk.onchange = function () { state.showSens = sensCk.checked; renderModalBody(); };

      var flt = document.getElementById('ext-hist-flt');
      if (flt) flt.onsubmit = function (ev) {
        ev.preventDefault();
        state.q = (document.getElementById('ext-hq') || {}).value || '';
        state.act = (document.getElementById('ext-hact') || {}).value || '';
        renderModalBody();
      };

      bd.querySelectorAll('[data-ext-dy]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-ext-dy');
          var card = b.closest('.ext-req');
          var msg = card ? card.querySelector('.ext-msg') : null;
          b.disabled = true;
          b.textContent = 'Đang áp dụng…';
          api('/api/ext/hs-duyet', { id: id }).then(function (res) {
            if (!res.ok) {
              b.disabled = false;
              b.textContent = 'Duyệt & áp dụng';
              if (msg) msg.innerHTML = '<div class="ext-err">' + esc(res.loi || 'Không duyệt được.') + '</div>';
              return;
            }
            state.approvedAny = true;
            renderModalBody();
          });
        };
      });

      bd.querySelectorAll('[data-ext-tc]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-ext-tc');
          var ly = window.prompt('Nhập lý do từ chối (nhân viên sẽ thấy lý do này):', '');
          if (ly === null) return;
          var card = b.closest('.ext-req');
          var msg = card ? card.querySelector('.ext-msg') : null;
          b.disabled = true;
          b.textContent = 'Đang từ chối…';
          api('/api/ext/hs-tu-choi', { id: id, ly_do: ly }).then(function (res) {
            if (!res.ok) {
              b.disabled = false;
              b.textContent = 'Từ chối';
              if (msg) msg.innerHTML = '<div class="ext-err">' + esc(res.loi || 'Không từ chối được.') + '</div>';
              return;
            }
            renderModalBody();
          });
        };
      });
    });
  }

  function openModal() {
    if (document.getElementById('ext-hs-ov')) return;
    var ov = document.createElement('div');
    ov.id = 'ext-hs-ov';
    ov.innerHTML = '<div id="ext-hs-dlg" role="dialog" aria-modal="true">' +
      '<div id="ext-hs-hd"><h3>Phê duyệt & Lịch sử thay đổi hồ sơ nhân viên</h3><button type="button" class="btn btn-sm" id="ext-hs-close">Đóng</button></div>' +
      '<div id="ext-hs-tabs"><button type="button" class="ext-tab' + (state.tab === 'cho' ? ' on' : '') + '" id="ext-t-cho">Chờ duyệt (' + state.count + ')</button><button type="button" class="ext-tab' + (state.tab === 'hist' ? ' on' : '') + '" id="ext-t-hist">Lịch sử thay đổi</button></div>' +
      '<div id="ext-hs-bd"></div></div>';
    document.body.appendChild(ov);
    ov.onclick = function (e) { if (e.target === ov) closeModal(); };
    document.getElementById('ext-hs-close').onclick = closeModal;
    document.getElementById('ext-t-cho').onclick = function () {
      state.tab = 'cho';
      document.getElementById('ext-t-cho').classList.add('on');
      document.getElementById('ext-t-hist').classList.remove('on');
      renderModalBody();
    };
    document.getElementById('ext-t-hist').onclick = function () {
      state.tab = 'hist';
      document.getElementById('ext-t-hist').classList.add('on');
      document.getElementById('ext-t-cho').classList.remove('on');
      renderModalBody();
    };
    renderModalBody();
  }

  function init() {
    if (!document.querySelector('.top-tools')) return;
    refreshCount();
    setInterval(function () {
      if (document.visibilityState === 'visible') refreshCount();
    }, 60000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();`;
