export const EXT_LC_LOCK_ADMIN_JS = String.raw`;(function () {
  'use strict';
  if (window.__extLcLockAdminLoaded) return;
  window.__extLcLockAdminLoaded = true;

  var state = {
    unitId: '',
    unitsLoaded: false,
    kyKey: '',
    locks: {},       // dept -> lock row
    canManage: false,
    loading: false,
    loadedSig: '',
    busyDept: ''
  };

  var style = document.createElement('style');
  style.textContent =
    '.ext-lc-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:8px 12px;margin:0 0 8px;border:1px solid var(--line,#e2e8f0);border-radius:10px;background:var(--paper,#f8fafc);font-size:12.5px}' +
    '.ext-lc-lbl{font-weight:600;color:var(--muted,#64748b);margin-right:2px}' +
    '.ext-lc-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;border:1px solid var(--line-2,#cbd5e1);background:var(--surface,#fff);color:var(--ink,#0f172a);font:inherit;font-size:12px;font-weight:600;cursor:pointer;transition:.15s}' +
    '.ext-lc-chip:hover{border-color:var(--pri,#2563eb)}' +
    '.ext-lc-chip.on{background:color-mix(in srgb,#b91c1c 10%,var(--surface,#fff));border-color:color-mix(in srgb,#b91c1c 45%,var(--line,#cbd5e1));color:#b91c1c}' +
    '.ext-lc-chip:disabled{opacity:.65;cursor:default}' +
    '.ext-lc-badge{display:inline-block;margin-left:8px;padding:1px 7px;border-radius:999px;font-size:11px;font-weight:600;background:color-mix(in srgb,#b91c1c 12%,transparent);color:#b91c1c;vertical-align:middle}' +
    'tr.ext-lc-locked td.lc-c button{opacity:.68;cursor:not-allowed}' +
    '.ext-lc-toast{position:fixed;bottom:18px;right:18px;z-index:9999;max-width:380px;padding:10px 14px;border-radius:10px;background:#0f172a;color:#fff;font-size:13px;box-shadow:0 10px 28px rgba(0,0,0,.22)}';
  if (document.head) document.head.appendChild(style);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('ext-lc-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ext-lc-toast';
      el.className = 'ext-lc-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (el) el.style.display = 'none';
    }, 3500);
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

  function resolveUnitId(cb) {
    var activeBtn = document.querySelector('.tl-useg button.on[data-id]');
    if (activeBtn) {
      var id = activeBtn.getAttribute('data-id') || '';
      if (id) {
        state.unitId = id;
        cb(id);
        return;
      }
    }
    if (state.unitId) {
      cb(state.unitId);
      return;
    }
    if (state.unitsLoaded) {
      cb('');
      return;
    }
    state.unitsLoaded = true;
    api('/api/qt/kv?k=units').then(function (res) {
      if (res && res.ok && res.v) {
        try {
          var arr = JSON.parse(res.v);
          if (Array.isArray(arr) && arr.length) {
            state.unitId = String(arr[0] && arr[0].id ? arr[0].id : arr[0]);
          }
        } catch (e) { }
      }
      cb(state.unitId);
    }).catch(function () { cb(''); });
  }

  function getDeptsFromSelect(sel) {
    var out = [];
    if (!sel || !sel.options) return out;
    for (var i = 0; i < sel.options.length; i++) {
      var v = sel.options[i].value;
      if (v) out.push(v);
    }
    return out;
  }

  function loadLocks(unitId, kyKey) {
    var sig = unitId + '|' + kyKey;
    if (!unitId || !kyKey || state.loading || state.loadedSig === sig) return;
    state.loading = true;
    api('/api/ext/lc-lock/list?unit_id=' + encodeURIComponent(unitId) + '&ky_key=' + encodeURIComponent(kyKey))
      .then(function (res) {
        state.loading = false;
        if (res && res.ok) {
          state.loadedSig = sig;
          state.kyKey = kyKey;
          state.canManage = !!res.can_manage;
          var map = {};
          (res.locks || []).forEach(function (r) {
            if (r && r.dept) map[r.dept] = r;
          });
          state.locks = map;
          syncUI();
        }
      })
      .catch(function () { state.loading = false; });
  }

  function toggleDeptLock(dept) {
    if (!state.canManage || !state.unitId || !state.kyKey || state.busyDept) return;
    var cur = !!state.locks[dept];
    var nextLock = !cur;
    var note = '';
    if (!nextLock) {
      note = window.prompt('Lý do mở khóa phòng ban "' + dept + '" (tùy chọn):', '');
      if (note === null) return;
    }
    state.busyDept = dept;
    renderBar();
    api('/api/ext/lc-lock/toggle', {
      unit_id: state.unitId,
      ky_key: state.kyKey,
      dept: dept,
      lock: nextLock,
      note: note
    }).then(function (res) {
      state.busyDept = '';
      if (!res || !res.ok) {
        showToast((res && res.loi) || 'Không cập nhật được trạng thái khóa phòng ban.');
        renderBar();
        return;
      }
      state.loadedSig = '';
      loadLocks(state.unitId, state.kyKey);
      showToast((nextLock ? 'Đã khóa lịch phòng ban "' : 'Đã mở khóa lịch phòng ban "') + dept + '" cho kỳ ' + state.kyKey);
    }).catch(function () {
      state.busyDept = '';
      showToast('Lỗi kết nối máy chủ.');
      renderBar();
    });
  }

  function applyTableLocks() {
    var tbl = document.querySelector('table.lc');
    if (!tbl) return;
    var deptSel = document.getElementById('lcDept');
    var fixedDept = deptSel ? deptSel.value : '';
    var rows = tbl.querySelectorAll('tbody tr');
    var curDept = fixedDept;
    for (var i = 0; i < rows.length; i++) {
      var tr = rows[i];
      if (tr.classList.contains('lc-g')) {
        var td = tr.querySelector('td');
        if (td) {
          var rawName = td.getAttribute('data-dept-name');
          if (!rawName) {
            rawName = (td.textContent || '').trim();
            td.setAttribute('data-dept-name', rawName);
          }
          curDept = rawName;
          var oldBadge = td.querySelector('.ext-lc-badge');
          if (state.locks[curDept]) {
            if (!oldBadge) {
              var b = document.createElement('span');
              b.className = 'ext-lc-badge';
              b.textContent = '🔒 Đã khóa phòng ban';
              td.appendChild(b);
            }
          } else if (oldBadge) {
            oldBadge.remove();
          }
        }
        continue;
      }
      if (curDept && state.locks[curDept]) {
        tr.classList.add('ext-lc-locked');
        tr.setAttribute('data-locked-dept', curDept);
      } else {
        tr.classList.remove('ext-lc-locked');
        tr.removeAttribute('data-locked-dept');
      }
    }
  }

  function renderBar() {
    var kyBar = document.querySelector('.lc-kybar');
    var kySel = document.getElementById('lcKy');
    var deptSel = document.getElementById('lcDept');
    if (!kyBar || !kySel || !deptSel) return;

    var kyKey = kySel.value || '';
    var depts = getDeptsFromSelect(deptSel);
    if (!kyKey || !depts.length) return;

    var bar = document.getElementById('ext-lc-dept-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ext-lc-dept-bar';
      bar.className = 'ext-lc-bar';
      kyBar.parentNode.insertBefore(bar, kyBar.nextSibling);
    }

    var sig = state.unitId + '|' + kyKey + '|' + depts.join(',') + '|' + Object.keys(state.locks).sort().join(',') + '|' + (state.canManage ? '1' : '0') + '|' + state.busyDept;
    if (bar.getAttribute('data-sig') === sig) return;
    bar.setAttribute('data-sig', sig);

    var html = '<span class="ext-lc-lbl">Khóa theo phòng ban (kỳ ' + esc(kyKey) + '):</span>';
    for (var i = 0; i < depts.length; i++) {
      var d = depts[i];
      var lk = state.locks[d];
      var tip = lk
        ? ('Đã khóa bởi ' + lk.locked_by + ' lúc ' + lk.locked_at + (state.canManage ? ' – bấm để mở khóa' : ''))
        : (state.canManage ? 'Bấm để khóa lịch phòng ban này trong kỳ ' + kyKey : 'Chưa khóa');
      html += '<button type="button" class="ext-lc-chip' + (lk ? ' on' : '') + '" data-ext-dept="' + esc(d) + '" title="' + esc(tip) + '"' + ((!state.canManage || state.busyDept === d) ? ' disabled' : '') + '>' +
        (lk ? '🔒 ' : '') + esc(d) + '</button>';
    }
    bar.innerHTML = html;

    var btns = bar.querySelectorAll('button[data-ext-dept]');
    for (var j = 0; j < btns.length; j++) {
      btns[j].addEventListener('click', function () {
        var dept = this.getAttribute('data-ext-dept');
        if (dept) toggleDeptLock(dept);
      });
    }
  }

  function syncUI() {
    if (!window.QTT_SV || !window.QTT_SV.api) return;
    var kySel = document.getElementById('lcKy');
    var deptSel = document.getElementById('lcDept');
    if (!kySel || !deptSel) return;
    var kyKey = kySel.value || '';
    if (!kyKey) return;

    resolveUnitId(function (uid) {
      if (!uid) return;
      loadLocks(uid, kyKey);
      renderBar();
      applyTableLocks();
    });
  }

  function blockIfLockedCell(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var btn = t.closest('button[data-lc]');
    if (!btn) return;
    var tr = btn.closest('tr.ext-lc-locked');
    if (!tr) return;
    var dept = tr.getAttribute('data-locked-dept') || '';
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (e.type === 'click' || e.type === 'keydown') {
      showToast('Phòng ban "' + dept + '" đã khóa lịch kỳ ' + state.kyKey + (state.canManage ? ' – bấm mở khóa phòng ban ở trên để sửa.' : '.'));
    }
  }

  document.addEventListener('mousedown', blockIfLockedCell, true);
  document.addEventListener('click', blockIfLockedCell, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Delete' || e.key === 'Backspace') {
      blockIfLockedCell(e);
    }
  }, true);

  document.addEventListener('change', function (e) {
    if (e.target && (e.target.id === 'lcKy' || e.target.id === 'lcDept')) {
      setTimeout(syncUI, 30);
    }
  }, true);

  var obsTimer = null;
  function scheduleSync() {
    clearTimeout(obsTimer);
    obsTimer = setTimeout(syncUI, 50);
  }

  if (window.MutationObserver && document.body) {
    var obs = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        if (t && t.closest && (t.closest('#ext-lc-dept-bar') || t.closest('#ext-lc-toast'))) continue;
        if (document.getElementById('lcKy')) {
          scheduleSync();
          break;
        }
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  window.addEventListener('hashchange', scheduleSync);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleSync);
  } else {
    scheduleSync();
  }
})();`;
