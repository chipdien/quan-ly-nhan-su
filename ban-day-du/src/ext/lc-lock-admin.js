export const EXT_LC_LOCK_ADMIN_JS = String.raw`;(function () {
  'use strict';
  if (window.__extLcLockAdminLoaded) return;
  window.__extLcLockAdminLoaded = true;

  var state = {
    unitId: '',
    unitsLoaded: false,
    kyKey: '',
    kyMode: 'tuan',
    allLocks: {},    // ky_key|dept -> lock row
    locks: {},       // dept -> lock row (for current kyKey)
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
    '.ext-lc-grp{display:inline-flex;align-items:center;gap:3px}' +
    '.ext-lc-ntf{display:inline-flex;align-items:center;gap:3px;padding:4px 8px;border-radius:999px;border:1px solid var(--pri,#2563eb);background:var(--pri,#2563eb);color:#fff;font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;transition:.15s}' +
    '.ext-lc-ntf.done{background:var(--surface,#fff);color:var(--ok,#15803d);border-color:color-mix(in srgb,#15803d 40%,var(--line,#cbd5e1))}' +
    '.ext-lc-ntf:hover{filter:brightness(1.06)}' +
    '.ext-lc-ntf:disabled{opacity:.65;cursor:default}' +
    '.ext-lc-badge{display:inline-block;margin-left:8px;padding:1px 7px;border-radius:999px;font-size:11px;font-weight:600;background:color-mix(in srgb,#b91c1c 12%,transparent);color:#b91c1c;vertical-align:middle}' +
    'td.lc-c.ext-lc-cell-locked{position:relative;box-shadow:inset 0 0 0 1px color-mix(in srgb,#b91c1c 32%,transparent);background:repeating-linear-gradient(135deg,color-mix(in srgb,#b91c1c 6%,transparent) 0 5px,transparent 5px 10px)}' +
    'td.lc-c.ext-lc-cell-locked button{opacity:.76;cursor:not-allowed}' +
    '.ext-lc-cell-lk{position:absolute;top:1px;left:2px;font-size:9px;line-height:1;pointer-events:none;opacity:.85}' +
    '.ext-vp-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:8px 12px;margin:0 0 10px;border:1px solid var(--line,#e2e8f0);border-radius:10px;background:var(--paper,#f8fafc);font-size:12.5px}' +
    '.ext-vp-btn{margin-left:6px}' +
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

  function resolveUnitId() {
    var activeBtn = document.querySelector('.tl-useg button.on[data-id]');
    if (activeBtn) {
      var id = activeBtn.getAttribute('data-id') || '';
      if (id) {
        state.unitId = id;
        return id;
      }
    }
    return state.unitId || '';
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

  function p2(n) { return (n < 10 ? '0' : '') + n; }

  function isoToKyKey(kyMode, iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return '';
    if (kyMode === 'ngay') return iso;
    if (kyMode === 'thang') return iso.slice(0, 7) + '-01';
    var y = Number(iso.slice(0, 4));
    var m = Number(iso.slice(5, 7));
    var d = Number(iso.slice(8, 10));
    var dt = new Date(Date.UTC(y, m - 1, d));
    var dow = dt.getUTCDay();
    var mon = new Date(dt.getTime() - ((dow + 6) % 7) * 86400000);
    return mon.getUTCFullYear() + '-' + p2(mon.getUTCMonth() + 1) + '-' + p2(mon.getUTCDate());
  }

  function rebuildCurrentLocks(kyKey) {
    state.kyKey = kyKey;
    var map = {};
    var prefix = kyKey + '|';
    var keys = Object.keys(state.allLocks);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k.indexOf(prefix) === 0) {
        var row = state.allLocks[k];
        if (row && row.dept) map[row.dept] = row;
      }
    }
    state.locks = map;
  }

  function loadLocks(unitId, kyKey) {
    var sig = (unitId || '_');
    if (!kyKey || state.loading) return;
    if (state.loadedSig === sig) {
      if (state.kyKey !== kyKey) {
        rebuildCurrentLocks(kyKey);
      }
      return;
    }
    state.loading = true;
    var q = unitId ? ('unit_id=' + encodeURIComponent(unitId)) : '';
    api('/api/ext/lc-lock/list' + (q ? '?' + q : ''))
      .then(function (res) {
        state.loading = false;
        if (res && res.ok) {
          if (res.unit_id) state.unitId = res.unit_id;
          if (res.ky_mode) state.kyMode = res.ky_mode;
          state.loadedSig = state.unitId || '_';
          state.canManage = !!res.can_manage;
          var allMap = {};
          (res.locks || []).forEach(function (r) {
            if (r && r.ky_key && r.dept) allMap[r.ky_key + '|' + r.dept] = r;
          });
          state.allLocks = allMap;
          rebuildCurrentLocks(kyKey);
          renderBar();
          applyTableLocks();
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

  function notifyDeptLock(dept) {
    if (!state.canManage || !state.unitId || !state.kyKey || state.busyDept) return;
    if (!state.locks[dept]) {
      showToast('Cần khóa lịch phòng ban "' + dept + '" trước khi thông báo.');
      return;
    }
    state.busyDept = dept;
    renderBar();
    api('/api/ext/lc-lock/notify', {
      unit_id: state.unitId,
      ky_key: state.kyKey,
      dept: dept
    }).then(function (res) {
      state.busyDept = '';
      if (!res || !res.ok) {
        showToast((res && res.loi) || 'Không thông báo được lịch phòng ban.');
        renderBar();
        return;
      }
      state.loadedSig = '';
      loadLocks(state.unitId, state.kyKey);
      showToast('Đã thông báo lịch phòng ban "' + dept + '" (' + (res.emp_count || 0) + ' người, ' + (res.cell_count || 0) + ' ô) tới app nhân viên.');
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
      if (curDept) {
        var btns = tr.querySelectorAll('td.lc-c button[data-lc]');
        for (var j = 0; j < btns.length; j++) {
          var b0 = btns[j];
          var td0 = b0.parentNode;
          var val = b0.getAttribute('data-lc') || '';
          var iso = val.split('|')[1] || '';
          var cellKy = isoToKyKey(state.kyMode, iso);
          var lk = cellKy ? state.allLocks[cellKy + '|' + curDept] : null;
          var oldIcon = td0.querySelector('.ext-lc-cell-lk');
          if (lk) {
            td0.classList.add('ext-lc-cell-locked');
            td0.setAttribute('data-locked-dept', curDept);
            td0.setAttribute('data-locked-ky', cellKy);
            if (!oldIcon) {
              var ic = document.createElement('span');
              ic.className = 'ext-lc-cell-lk';
              ic.textContent = '🔒';
              ic.title = 'Đã khóa phòng ban "' + curDept + '" (kỳ ' + cellKy + ')';
              td0.appendChild(ic);
            }
          } else {
            td0.classList.remove('ext-lc-cell-locked');
            td0.removeAttribute('data-locked-dept');
            td0.removeAttribute('data-locked-ky');
            if (oldIcon) oldIcon.remove();
          }
        }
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

    var ntfSig = depts.map(function (d) { return state.locks[d] ? (state.locks[d].notified_at || '') : ''; }).join(',');
    var sig = state.unitId + '|' + kyKey + '|' + depts.join(',') + '|' + Object.keys(state.locks).sort().join(',') + '|' + ntfSig + '|' + (state.canManage ? '1' : '0') + '|' + state.busyDept;
    if (bar.getAttribute('data-sig') === sig) return;
    bar.setAttribute('data-sig', sig);

    var html = '<span class="ext-lc-lbl">Khóa theo phòng ban (kỳ ' + esc(kyKey) + '):</span>';
    for (var i = 0; i < depts.length; i++) {
      var d = depts[i];
      var lk = state.locks[d];
      var tip = lk
        ? ('Đã khóa bởi ' + lk.locked_by + ' lúc ' + lk.locked_at + (state.canManage ? ' – bấm để mở khóa' : ''))
        : (state.canManage ? 'Bấm để khóa lịch phòng ban này trong kỳ ' + kyKey : 'Chưa khóa');
      html += '<span class="ext-lc-grp"><button type="button" class="ext-lc-chip' + (lk ? ' on' : '') + '" data-ext-dept="' + esc(d) + '" title="' + esc(tip) + '"' + ((!state.canManage || state.busyDept === d) ? ' disabled' : '') + '>' +
        (lk ? '🔒 ' : '') + esc(d) + '</button>';
      if (lk && state.canManage) {
        var nDone = !!lk.notified_at;
        var nTip = nDone
          ? ('Đã thông báo lịch phòng ban này lúc ' + lk.notified_at + ' (' + (lk.notified_by || '') + ') – bấm để thông báo lại')
          : ('Gửi lịch phòng ban "' + d + '" (kỳ ' + kyKey + ') tới app nhân viên');
        html += '<button type="button" class="ext-lc-ntf' + (nDone ? ' done' : '') + '" data-ext-ntf="' + esc(d) + '" title="' + esc(nTip) + '"' + (state.busyDept === d ? ' disabled' : '') + '>' +
          (nDone ? '✓ Đã báo' : '📣 Thông báo') + '</button>';
      }
      html += '</span>';
    }
    bar.innerHTML = html;

    var btns = bar.querySelectorAll('button[data-ext-dept]');
    for (var j = 0; j < btns.length; j++) {
      btns[j].addEventListener('click', function () {
        var dept = this.getAttribute('data-ext-dept');
        if (dept) toggleDeptLock(dept);
      });
    }
    var nBtns = bar.querySelectorAll('button[data-ext-ntf]');
    for (var k = 0; k < nBtns.length; k++) {
      nBtns[k].addEventListener('click', function () {
        var dept = this.getAttribute('data-ext-ntf');
        if (dept) notifyDeptLock(dept);
      });
    }
  }

  function currentYmStr() {
    var d = new Date(Date.now() + 7 * 3600000);
    return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1);
  }

  function notifyVpDept(dept, btnEl, onDone) {
    var ymEl = document.getElementById('ext-vp-ym');
    var ym = (ymEl && ymEl.value) || currentYmStr();
    var uid = resolveUnitId();
    if (btnEl) btnEl.disabled = true;
    api('/api/ext/lc-lock/notify-vp', {
      unit_id: uid,
      dept: dept,
      ym: ym
    }).then(function (res) {
      if (btnEl) btnEl.disabled = false;
      if (!res || !res.ok) {
        showToast((res && res.loi) || 'Không đẩy được lịch phòng ban "' + dept + '".');
        if (onDone) onDone(false, res);
        return;
      }
      if (!onDone) {
        showToast('Đã đẩy lịch tháng ' + ym.slice(5) + '/' + ym.slice(0, 4) + ' của phòng "' + dept + '" (' + (res.emp_count || 0) + ' người, ' + (res.cell_count || 0) + ' ô) lên app nhân viên.');
      } else {
        onDone(true, res);
      }
    }).catch(function () {
      if (btnEl) btnEl.disabled = false;
      showToast('Lỗi kết nối máy chủ.');
      if (onDone) onDone(false, null);
    });
  }

  function syncVpLichUI() {
    if (!window.QTT_SV || !window.QTT_SV.api) return;
    var tbl = document.querySelector('table.tl-ltbl');
    if (!tbl) return;
    var tblWrap = tbl.closest('.tbl-wrap');
    if (tblWrap && !document.getElementById('ext-vp-ntf-bar')) {
      var bar = document.createElement('div');
      bar.id = 'ext-vp-ntf-bar';
      bar.className = 'ext-vp-bar';
      bar.innerHTML = '<span class="ext-lc-lbl">Đẩy lịch hành chính lên app nhân viên:</span>' +
        '<label style="display:inline-flex;align-items:center;gap:6px">Tháng <input type="month" class="input" id="ext-vp-ym" value="' + currentYmStr() + '" style="height:30px;padding:2px 8px;width:auto"></label>' +
        '<button type="button" class="btn btn-sm btn-primary" id="ext-vp-all">📣 Thông báo tất cả phòng ban</button>' +
        '<span class="faint" style="font-size:12px">Áp dụng cho cả phòng ban không có ca sản xuất (giữ nguyên ca sản xuất nếu có).</span>';
      tblWrap.parentNode.insertBefore(bar, tblWrap);
      var allBtn = document.getElementById('ext-vp-all');
      if (allBtn) {
        allBtn.addEventListener('click', function () {
          var rows = tbl.querySelectorAll('tbody tr button[data-ext-vp-dept]');
          if (!rows.length) return;
          allBtn.disabled = true;
          var idx = 0, okCnt = 0, empTot = 0;
          function next() {
            if (idx >= rows.length) {
              allBtn.disabled = false;
              var ymEl = document.getElementById('ext-vp-ym');
              var ym = (ymEl && ymEl.value) || currentYmStr();
              showToast('Đã đẩy lịch tháng ' + ym.slice(5) + '/' + ym.slice(0, 4) + ' cho ' + okCnt + '/' + rows.length + ' phòng ban (' + empTot + ' nhân sự) lên app nhân viên.');
              return;
            }
            var b = rows[idx++];
            var d = b.getAttribute('data-ext-vp-dept');
            notifyVpDept(d, b, function (ok, res) {
              if (ok) { okCnt++; empTot += (res && res.emp_count) || 0; }
              next();
            });
          }
          next();
        });
      }
    }

    var trs = tbl.querySelectorAll('tbody tr');
    for (var i = 0; i < trs.length; i++) {
      var tr = trs[i];
      var linkBtn = tr.querySelector('button[data-act="tlcc-ld"]');
      var lastTd = tr.querySelector('td:last-child');
      if (!linkBtn || !lastTd) continue;
      if (lastTd.querySelector('button[data-ext-vp-dept]')) continue;
      var dept = linkBtn.getAttribute('data-id') || '';
      if (!dept) continue;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm ext-vp-btn';
      btn.setAttribute('data-ext-vp-dept', dept);
      btn.textContent = '📣 Thông báo lịch';
      btn.title = 'Đẩy lịch làm việc của phòng "' + dept + '" lên app nhân viên';
      btn.addEventListener('click', (function (d, el) {
        return function () { notifyVpDept(d, el); };
      })(dept, btn));
      lastTd.appendChild(btn);
    }
  }

  function syncUI() {
    if (!window.QTT_SV || !window.QTT_SV.api) return;
    syncVpLichUI();
    var kySel = document.getElementById('lcKy');
    var deptSel = document.getElementById('lcDept');
    if (!kySel || !deptSel) return;
    var kyKey = kySel.value || '';
    if (!kyKey) return;

    var uid = resolveUnitId();
    loadLocks(uid, kyKey);
    renderBar();
    applyTableLocks();
  }

  function blockIfLockedCell(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var btn = t.closest('button[data-lc]');
    if (!btn) return;
    var td = btn.closest('td.ext-lc-cell-locked');
    if (!td) return;
    var dept = td.getAttribute('data-locked-dept') || '';
    var ky = td.getAttribute('data-locked-ky') || state.kyKey;
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (e.type === 'click' || e.type === 'keydown') {
      showToast('Phòng ban "' + dept + '" đã khóa lịch kỳ ' + ky + (state.canManage ? ' – bấm mở khóa phòng ban ở trên để sửa.' : '.'));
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
        if (t && t.closest && (t.closest('#ext-lc-dept-bar') || t.closest('#ext-lc-toast') || t.closest('#ext-vp-ntf-bar'))) continue;
        if (document.getElementById('lcKy') || document.querySelector('table.tl-ltbl')) {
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
