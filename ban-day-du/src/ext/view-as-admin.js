export const EXT_VIEW_AS_ADMIN_JS = String.raw`;(function () {
  'use strict';
  if (window.__extViewAsAdminLoaded) return;
  window.__extViewAsAdminLoaded = true;

  var state = {
    allowed: false,
    loaded: false,
    employees: [],
    query: '',
    activeMa: '',
    activeTen: '',
    loading: false,
    err: ''
  };

  var css = document.createElement('style');
  css.textContent =
    '#ext-va-ov{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.52);display:flex;align-items:center;justify-content:center;padding:14px}' +
    '#ext-va-mod{width:100%;max-width:960px;max-height:92vh;background:var(--card,#fff);color:var(--ink,#1e293b);border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--line,#e2e8f0)}' +
    '.ext-va-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line,#e2e8f0);font-weight:700;font-size:15px}' +
    '.ext-va-bd{display:grid;grid-template-columns:320px 1fr;min-height:520px;max-height:calc(92vh - 54px);overflow:hidden}' +
    '@media(max-width:760px){.ext-va-bd{grid-template-columns:1fr;grid-template-rows:220px 1fr}}' +
    '.ext-va-side{border-right:1px solid var(--line,#e2e8f0);display:flex;flex-direction:column;overflow:hidden;background:var(--bg,#f8fafc)}' +
    '.ext-va-search{padding:10px;border-bottom:1px solid var(--line,#e2e8f0)}' +
    '.ext-va-search input{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:9px;border:1px solid var(--line,#cbd5e1);font:inherit;font-size:13px;background:var(--card,#fff);color:inherit}' +
    '.ext-va-list{flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:6px}' +
    '.ext-va-item{text-align:left;padding:9px 10px;border-radius:10px;border:1px solid transparent;background:var(--card,#fff);color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:2px}' +
    '.ext-va-item:hover{border-color:var(--pri,#2F7D4F)}' +
    '.ext-va-item.act{border-color:var(--pri,#2F7D4F);background:rgba(47,125,79,.08)}' +
    '.ext-va-item b{font-size:13px}' +
    '.ext-va-item small{font-size:11.5px;opacity:.75}' +
    '.ext-va-main{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px;background:#eef2f6;overflow:auto;position:relative}' +
    '.ext-va-bar{width:100%;max-width:410px;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-size:12.5px}' +
    '.ext-va-phone{width:390px;max-width:100%;height:680px;max-height:calc(92vh - 120px);border:8px solid #1e293b;border-radius:26px;background:#fff;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,.18)}' +
    '.ext-va-phone iframe{width:100%;height:100%;border:0;display:block}' +
    '.ext-va-btn{padding:6px 11px;border-radius:8px;border:1px solid var(--line,#cbd5e1);background:var(--card,#fff);color:inherit;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}' +
    '.ext-va-btn.pri{background:var(--pri,#2F7D4F);color:#fff;border-color:var(--pri,#2F7D4F)}' +
    '.ext-va-empty{text-align:center;max-width:300px;color:#475569;font-size:13.5px;line-height:1.5}';
  if (document.head) document.head.appendChild(css);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function api(path, body) {
    var opt = { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opt.headers['content-type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return fetch(path, opt).then(function (r) {
      return r.json().catch(function () { return { ok: false, loi: 'Lỗi phản hồi (' + r.status + ')' }; });
    });
  }

  function updateToolsCount(grp) {
    var body = grp && grp.querySelector('.tg-b');
    var cntEl = grp && grp.querySelector('.tg-n');
    if (body && cntEl) cntEl.textContent = String(body.querySelectorAll('.nav-item').length);
  }

  function ensureMenuLink() {
    var existing = document.getElementById('ext-nav-view-as');
    var grp = document.getElementById('ext-grp-congcu');
    if (!state.allowed) {
      if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
        if (grp) updateToolsCount(grp);
      }
      return;
    }
    if (!grp) return;
    var body = grp.querySelector('.tg-b');
    if (!body) return;
    if (!existing) {
      var btn = document.createElement('button');
      btn.id = 'ext-nav-view-as';
      btn.type = 'button';
      btn.className = 'nav-item';
      btn.title = 'Xem thử ứng dụng nhân viên dưới góc nhìn từng người (Chỉ xem)';
      btn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>' +
        '<span>Xem thử App NV</span>';
      btn.onclick = function (e) {
        e.preventDefault();
        document.body.classList.remove('nav-open');
        openModal();
      };
      body.appendChild(btn);
      updateToolsCount(grp);
    }
  }

  function checkCan() {
    api('/api/ext/view-as/can').then(function (j) {
      state.allowed = !!(j && j.ok && j.allowed);
      ensureMenuLink();
    }).catch(function () {
      state.allowed = false;
      ensureMenuLink();
    });
  }

  function loadEmployees() {
    api('/api/ext/view-as/employees').then(function (j) {
      if (j && j.ok) {
        state.allowed = true;
        state.employees = j.employees || [];
        state.loaded = true;
        renderModalBody();
      } else {
        state.err = (j && j.loi) || 'Không tải được danh sách nhân viên.';
        renderModalBody();
      }
      ensureMenuLink();
    }).catch(function () {
      state.err = 'Lỗi kết nối máy chủ.';
      renderModalBody();
    });
  }

  function startViewAs(ma) {
    state.loading = true;
    state.err = '';
    renderModalBody();
    api('/api/ext/view-as/start', { ma: ma }).then(function (j) {
      state.loading = false;
      if (!j || !j.ok) {
        state.err = (j && j.loi) || 'Không thể bật chế độ xem thử.';
        renderModalBody();
        return;
      }
      state.activeMa = j.ma;
      state.activeTen = j.ten || '';
      renderModalBody();
    }).catch(function () {
      state.loading = false;
      state.err = 'Lỗi kết nối máy chủ.';
      renderModalBody();
    });
  }

  function stopViewAs(andClose) {
    api('/api/ext/view-as/stop', {}).then(function () {
      state.activeMa = '';
      state.activeTen = '';
      if (andClose) {
        var ov = document.getElementById('ext-va-ov');
        if (ov) ov.remove();
      } else {
        renderModalBody();
      }
    }).catch(function () {
      if (andClose) {
        var ov = document.getElementById('ext-va-ov');
        if (ov) ov.remove();
      }
    });
  }

  function filteredEmployees() {
    var q = String(state.query || '').trim().toLowerCase();
    if (!q) return state.employees;
    var out = [];
    for (var i = 0; i < state.employees.length; i++) {
      var e = state.employees[i];
      var hay = (e.ma + ' ' + e.ten + ' ' + (e.pb || '') + ' ' + (e.cd || '')).toLowerCase();
      if (hay.indexOf(q) >= 0) out.push(e);
    }
    return out;
  }

  function renderList() {
    var box = document.getElementById('ext-va-list');
    if (!box) return;
    var list = filteredEmployees();
    if (!list.length) {
      box.innerHTML = '<div style="padding:14px;text-align:center;font-size:12.5px;opacity:.7">Không tìm thấy nhân viên phù hợp.</div>';
      return;
    }
    var h = '';
    for (var i = 0; i < list.length && i < 200; i++) {
      var e = list[i];
      var cls = 'ext-va-item' + (state.activeMa === e.ma ? ' act' : '');
      var sub = [e.ma, e.pb, e.cd].filter(Boolean).join(' · ');
      h += '<button type="button" class="' + cls + '" data-ma="' + esc(e.ma) + '">' +
        '<b>' + esc(e.ten) + '</b>' +
        '<small>' + esc(sub) + '</small>' +
        '</button>';
    }
    box.innerHTML = h;
    box.querySelectorAll('.ext-va-item').forEach(function (btn) {
      btn.onclick = function () {
        startViewAs(btn.getAttribute('data-ma'));
      };
    });
  }

  function renderModalBody() {
    renderList();
    var main = document.getElementById('ext-va-main');
    if (!main) return;
    if (state.loading) {
      main.innerHTML = '<div class="ext-va-empty">Đang khởi tạo phiên xem thử…</div>';
      return;
    }
    if (state.err) {
      main.innerHTML = '<div class="ext-va-empty" style="color:#b91c1c">' + esc(state.err) + '</div>';
      return;
    }
    if (!state.activeMa) {
      main.innerHTML = '<div class="ext-va-empty">Chọn một nhân viên ở danh sách bên trái để xem giao diện App nhân viên của người đó.<br><br><small>Chế độ chỉ xem: mọi thao tác chấm công, gửi/duyệt đơn, sửa hồ sơ đều bị khóa an toàn.</small></div>';
      return;
    }
    var frameSrc = '/?_va=' + encodeURIComponent(state.activeMa) + '&t=' + Date.now();
    main.innerHTML =
      '<div class="ext-va-bar">' +
        '<span>Đang xem: <b>' + esc(state.activeMa + ' - ' + state.activeTen) + '</b></span>' +
        '<div style="display:flex;gap:6px">' +
          '<button type="button" class="ext-va-btn" id="ext-va-tab">Mở tab mới</button>' +
          '<button type="button" class="ext-va-btn" id="ext-va-reload">Tải lại</button>' +
        '</div>' +
      '</div>' +
      '<div class="ext-va-phone"><iframe id="ext-va-iframe" src="' + esc(frameSrc) + '" title="App nhân viên"></iframe></div>';

    var tabBtn = document.getElementById('ext-va-tab');
    if (tabBtn) tabBtn.onclick = function () { window.open('/?_va=' + encodeURIComponent(state.activeMa), '_blank'); };
    var relBtn = document.getElementById('ext-va-reload');
    if (relBtn) relBtn.onclick = function () {
      var fr = document.getElementById('ext-va-iframe');
      if (fr) fr.src = '/?_va=' + encodeURIComponent(state.activeMa) + '&t=' + Date.now();
    };
  }

  function openModal() {
    var old = document.getElementById('ext-va-ov');
    if (old) old.remove();

    var ov = document.createElement('div');
    ov.id = 'ext-va-ov';
    ov.innerHTML =
      '<div id="ext-va-mod">' +
        '<div class="ext-va-hd">' +
          '<span>Xem thử App nhân viên (Chỉ xem)</span>' +
          '<button type="button" class="ext-va-btn" id="ext-va-close">Đóng</button>' +
        '</div>' +
        '<div class="ext-va-bd">' +
          '<div class="ext-va-side">' +
            '<div class="ext-va-search"><input id="ext-va-q" type="search" placeholder="Tìm mã NV, tên, phòng ban..." value="' + esc(state.query) + '"></div>' +
            '<div class="ext-va-list" id="ext-va-list"></div>' +
          '</div>' +
          '<div class="ext-va-main" id="ext-va-main"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);
    ov.onclick = function (e) { if (e.target === ov) stopViewAs(true); };
    document.getElementById('ext-va-close').onclick = function () { stopViewAs(true); };
    var qEl = document.getElementById('ext-va-q');
    qEl.oninput = function () {
      state.query = qEl.value;
      renderList();
    };
    renderModalBody();
    if (!state.loaded) loadEmployees();
  }

  function init() {
    checkCan();
    var navEl = document.getElementById('nav');
    if (navEl && window.MutationObserver) {
      new MutationObserver(function () {
        ensureMenuLink();
      }).observe(navEl, { childList: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
`;
