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
    '.ext-bd-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-bottom:14px}' +
    '.ext-bd-kpi{background:var(--surface,#fff);border:1px solid var(--line,#e2e8f0);border-radius:12px;padding:12px 14px}' +
    '.ext-bd-kpi small{display:block;font-size:12px;color:var(--muted,#64748b)}' +
    '.ext-bd-kpi b{display:block;font-size:20px;margin-top:2px;font-variant-numeric:tabular-nums}' +
    '.ext-bd-kpi span{font-size:11.5px;color:var(--muted,#64748b)}' +
    '.ext-bd-wrap{overflow:auto;border:1px solid var(--line,#e2e8f0);border-radius:10px;max-height:66vh;background:var(--surface,#fff)}' +
    '.ext-bd-tbl{border-collapse:separate;border-spacing:0;width:100%;font-size:12px}' +
    '.ext-bd-tbl th,.ext-bd-tbl td{border-bottom:1px solid var(--line,#e2e8f0);border-right:1px solid var(--line,#e2e8f0);padding:0;text-align:center;white-space:nowrap}' +
    '.ext-bd-tbl thead th{position:sticky;top:0;z-index:3;background:var(--paper,#f1f5f9);padding:6px 4px;font-weight:600;min-width:36px}' +
    '.ext-bd-tbl thead th small{display:block;font-size:10px;font-weight:500;opacity:.75}' +
    '.ext-bd-tbl thead th.sun{color:#b91c1c}' +
    '.ext-bd-tbl thead th.hol{background:color-mix(in srgb,#7c3aed 14%,var(--paper,#f1f5f9));color:#6d28d9}' +
    '.ext-bd-tbl th.st-nm,.ext-bd-tbl td.st-nm{position:sticky;left:0;z-index:2;min-width:190px;max-width:190px;text-align:left;padding:6px 10px;background:var(--surface,#fff)}' +
    '.ext-bd-tbl thead th.st-nm{z-index:4;background:var(--paper,#f1f5f9)}' +
    '.ext-bd-tbl td.st-nm b{display:block;font-size:12.5px;overflow:hidden;text-overflow:ellipsis}' +
    '.ext-bd-tbl td.st-nm small{display:block;font-size:11px;color:var(--muted,#64748b)}' +
    '.ext-bd-tbl th.st-sum,.ext-bd-tbl td.st-sum{min-width:52px;padding:4px 6px;font-variant-numeric:tabular-nums;background:color-mix(in srgb,var(--paper,#f8fafc) 60%,var(--surface,#fff))}' +
    '.ext-bd-tbl tr.grp td{background:var(--paper,#f8fafc);text-align:left;padding:7px 10px;font-weight:700;font-size:12.5px}' +
    '.ext-bd-tbl td.c{height:34px;min-width:36px}' +
    '.ext-bd-tbl td.c button{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;height:100%;cursor:pointer;font-weight:700;font-size:11px;padding:0 2px}' +
    '.ext-bd-tbl td.c button:hover{outline:2px solid var(--pri,#2563eb);outline-offset:-2px}' +
    '.ext-bd-tbl td.c.draft{opacity:.52;background:repeating-linear-gradient(135deg,rgba(148,163,184,.14) 0 4px,transparent 4px 8px)}' +
    '.ext-bd-tbl td.c.ca-w{background:color-mix(in srgb,#2563eb 14%,transparent);color:#1d4ed8}' +
    '.ext-bd-tbl td.c.ca-vp{background:color-mix(in srgb,#0f766e 13%,transparent);color:#0f766e}' +
    '.ext-bd-tbl td.c.ca-n{background:color-mix(in srgb,#64748b 9%,transparent);color:#64748b;font-weight:500}' +
    '.ext-bd-tbl td.c.ca-l{background:color-mix(in srgb,#7c3aed 18%,transparent);color:#5b21b6}' +
    '.ext-bd-tbl td.c.ca-p{background:color-mix(in srgb,#0284c7 14%,transparent);color:#0369a1}' +
    '.ext-bd-tbl tfoot td{background:var(--paper,#f1f5f9);padding:5px 4px;font-weight:700;font-variant-numeric:tabular-nums}' +
    '.ext-bd-detail{margin-top:10px;padding:10px 14px;border-radius:10px;border:1px solid var(--line,#cbd5e1);background:var(--paper,#f8fafc);font-size:13px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}' +
    '.ext-bd-mbg{position:fixed;inset:0;z-index:9998;background:rgba(15,23,42,.52);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.ext-bd-m{background:var(--surface,#fff);color:var(--ink,#0f172a);width:min(560px,100%);max-height:86vh;overflow:auto;border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.24);padding:18px 20px}' +
    '.ext-bd-mhd{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--line,#e2e8f0);margin-bottom:12px}' +
    '.ext-bd-mhd h3{margin:0;font-size:16.5px}' +
    '.ext-bd-kv{display:grid;grid-template-columns:155px 1fr;gap:8px 12px;font-size:13px;margin:0}' +
    '.ext-bd-kv dt{color:var(--muted,#64748b);font-weight:600}' +
    '.ext-bd-kv dd{margin:0}' +
    '.ext-bd-box{margin-top:12px;padding:10px 12px;border-radius:10px;border:1px solid var(--line,#e2e8f0);background:var(--paper,#f8fafc)}' +
    '.ext-bd-box h4{margin:0 0 8px;font-size:12.5px;color:var(--muted,#64748b);text-transform:uppercase;letter-spacing:.03em}' +
    '.ext-bd-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:700}' +
    '.ext-bd-pill.ok{background:#dcfce7;color:#166534}' +
    '.ext-bd-pill.warn{background:#fef3c7;color:#92400e}' +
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

  var boardState = {
    unitId: '',
    ym: '',
    khoi: '',
    dept: '',
    status: 'locked',
    q: '',
    data: null,
    loading: false,
    err: ''
  };

  function ensureBoardNav() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    var anchor = nav.querySelector('[data-go="tlsx"]') || nav.querySelector('[data-go="cc"]');
    if (!anchor) return;
    var btn = document.getElementById('ext-nav-lich-thang');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ext-nav-lich-thang';
      btn.className = 'nav-item' + (location.hash === '#ext-lich-thang' ? ' active' : '');
      if (location.hash === '#ext-lich-thang') btn.setAttribute('aria-current', 'page');
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg><span>Lịch phân ca tháng</span>';
      btn.onclick = function (e) {
        e.preventDefault();
        document.body.classList.remove('nav-open');
        if (location.hash !== '#ext-lich-thang') location.hash = '#ext-lich-thang';
        else renderBoardPage();
      };
      anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    } else if (location.hash === '#ext-lich-thang') {
      nav.querySelectorAll('.nav-item.active').forEach(function (el) {
        if (el !== btn) { el.classList.remove('active'); el.removeAttribute('aria-current'); }
      });
      btn.classList.add('active');
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.classList.remove('active');
      btn.removeAttribute('aria-current');
    }
  }

  function boardDaysOfMonth(ym) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    var n = new Date(Date.UTC(y, m, 0)).getUTCDate(), out = [];
    for (var i = 1; i <= n; i++) out.push(ym + '-' + p2(i));
    return out;
  }

  function isBoardWorkCode(code) {
    return !!code && code !== 'N' && code !== 'L' && code !== 'P' && code !== 'KL' && code !== 'Ô' && code !== 'TS' && code !== 'R';
  }

  function shiftOnIso(sh, iso) {
    if (!sh) return null;
    if (iso && sh.dayOvr) {
      var dw = new Date(iso + 'T00:00:00Z').getUTCDay();
      if (sh.dayOvr[dw]) {
        return { id: sh.id, name: sh.name, inT: sh.dayOvr[dw].inT, outT: sh.dayOvr[dw].outT, hours: sh.dayOvr[dw].hours, k: sh.k };
      }
    }
    return sh;
  }

  function formatShiftDesc(shiftsMap, code, iso) {
    if (!code) return '–';
    var special = {
      N: 'Nghỉ theo lịch (nghỉ hằng tuần)',
      L: 'Nghỉ lễ, tết (hưởng lương)',
      P: 'Nghỉ phép năm (đơn đã duyệt)',
      'Ô': 'Nghỉ ốm (BHXH)',
      TS: 'Nghỉ thai sản (BHXH)',
      KL: 'Nghỉ không lương (đơn đã duyệt)',
      R: 'Nghỉ việc riêng có lương'
    };
    if (special[code]) return code + ' – ' + special[code];
    var parts = String(code).split('+');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var sh = shiftOnIso(shiftsMap[parts[i]], iso);
      if (sh) {
        out.push(sh.id + ' (' + sh.name + (sh.inT && sh.outT ? ' · ' + sh.inT + '–' + sh.outT : '') + (sh.hours ? ' · ' + sh.hours + 'h' : '') + ')');
      } else {
        out.push(parts[i]);
      }
    }
    return out.join(' + ');
  }

  function openBoardCellModal(emp, iso, cell, shiftsMap) {
    var old = document.getElementById('ext-bd-modal-bg');
    if (old) old.remove();
    var dowArr = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    var dw = new Date(iso + 'T00:00:00Z').getUTCDay();
    var vnIso = iso.split('-').reverse().join('/');
    var srcLabels = {
      lich: 'Lịch đã khóa & đồng bộ lên app nhân viên (bảng lich)',
      locked: 'Lịch đã khóa trên phần mềm (Khóa lịch / Khóa phòng ban)',
      vp: 'Lịch hành chính mặc định của phòng ban',
      don: 'Đơn xin nghỉ đã duyệt (ưu tiên cao hơn lịch làm việc)',
      hol: 'Ngày nghỉ lễ, tết theo quy định (BLLĐ Điều 112)',
      draft: 'Lịch nháp trên bảng Xếp ca làm (chưa khóa)'
    };

    var activeHtml = !cell
      ? '<span class="faint">Không có lịch phân ca ngày này</span>'
      : '<b>' + esc(formatShiftDesc(shiftsMap, cell.k, iso)) + '</b> ' +
        (cell.locked ? '<span class="ext-bd-pill ok">🔒 Đã chốt & hiệu lực</span>' : '<span class="ext-bd-pill warn">⏳ Nháp (chưa chốt)</span>');

    var bg = document.createElement('div');
    bg.id = 'ext-bd-modal-bg';
    bg.className = 'ext-bd-mbg';
    bg.innerHTML =
      '<div class="ext-bd-m" role="dialog" aria-modal="true">' +
        '<div class="ext-bd-mhd">' +
          '<div><h3>Chi tiết phân ca · ' + esc(emp.name) + '</h3><small class="faint">' + esc(emp.id + ' · ' + (emp.dept || '') + ' · ' + (emp.khoi === 'sx' ? 'Khối sản xuất, vận hành' : 'Khối văn phòng')) + '</small></div>' +
          '<button type="button" class="btn btn-sm" id="extBdMClose">✕</button>' +
        '</div>' +
        '<dl class="ext-bd-kv">' +
          '<dt>Ngày</dt><dd><b>' + dowArr[dw] + ', ' + esc(vnIso) + '</b>' + (cell && cell.ky ? ' <small class="faint">(kỳ ' + esc(cell.ky) + ')</small>' : '') + '</dd>' +
          '<dt>Ca có hiệu lực</dt><dd>' + activeHtml + '</dd>' +
          '<dt>Nguồn quyết định</dt><dd>' + esc(cell ? (srcLabels[cell.src] || cell.src) : 'Chưa xếp ca') + '</dd>' +
          (cell && cell.lock_info ? '<dt>Trạng thái khóa</dt><dd>' + esc(cell.lock_info) + '</dd>' : '') +
        '</dl>' +
        (cell ? '<div class="ext-bd-box"><h4>Đối chiếu các lớp dữ liệu ngày ' + esc(vnIso) + '</h4><dl class="ext-bd-kv">' +
          '<dt>Lịch app nhân viên</dt><dd>' + (cell.d1_ca ? '<b>' + esc(formatShiftDesc(shiftsMap, cell.d1_ca, iso)) + '</b>' : '<span class="faint">Chưa đẩy lên app</span>') + '</dd>' +
          '<dt>Xếp ca trên phần mềm</dt><dd>' + (cell.sx_ca ? '<b>' + esc(formatShiftDesc(shiftsMap, cell.sx_ca, iso)) + '</b>' : '<span class="faint">Không xếp ca riêng</span>') + '</dd>' +
          '<dt>Ca hành chính phòng</dt><dd>' + (cell.vp_ca ? esc(formatShiftDesc(shiftsMap, cell.vp_ca, iso)) : '<span class="faint">Không áp dụng (khối sản xuất)</span>') + '</dd>' +
          '<dt>Đơn nghỉ đã duyệt</dt><dd>' + (cell.don_ca ? '<b>' + esc(formatShiftDesc(shiftsMap, cell.don_ca, iso)) + '</b>' : '<span class="faint">Không có</span>') + '</dd>' +
          '<dt>Ngày lễ, tết</dt><dd>' + (cell.hol ? '<b>' + esc(cell.hol) + '</b>' : '<span class="faint">Không phải ngày lễ</span>') + '</dd>' +
        '</dl></div>' : '') +
        '<div style="display:flex;justify-content:flex-end;margin-top:14px"><button type="button" class="btn btn-sm btn-primary" id="extBdMOk">Đóng</button></div>' +
      '</div>';

    document.body.appendChild(bg);
    var close = function () { bg.remove(); };
    document.getElementById('extBdMClose').onclick = close;
    document.getElementById('extBdMOk').onclick = close;
    bg.onclick = function (ev) { if (ev.target === bg) close(); };
  }

  function boardShiftHours(shiftsMap, code, iso) {
    if (!code || code === 'N' || code === 'L' || code === 'P' || code === 'KL' || code === 'Ô' || code === 'TS' || code === 'R') return 0;
    var parts = String(code).split('+'), tot = 0;
    for (var i = 0; i < parts.length; i++) {
      var sh = shiftOnIso(shiftsMap[parts[i]], iso);
      if (sh && sh.hours) tot += +sh.hours;
    }
    return tot;
  }

  function boardCellClass(cell, shiftsMap) {
    if (!cell || !cell.k) return '';
    if (cell.k === 'N') return 'ca-n';
    if (cell.k === 'L' || cell.src === 'hol') return 'ca-l';
    if (cell.src === 'don' || cell.k === 'P' || cell.k === 'Ô' || cell.k === 'TS' || cell.k === 'KL' || cell.k === 'R') return 'ca-p';
    var sh = shiftsMap[String(cell.k).split('+')[0]];
    if (cell.src === 'vp' || (sh && sh.k !== 'sx')) return 'ca-vp';
    return 'ca-w';
  }

  function exportBoardCsv(d, days, filteredRows) {
    var escCsv = function (v) {
      var s = String(v == null ? '' : v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    var lines = [];
    var header = ['Phòng ban', 'Mã NV', 'Họ và tên', 'Chức danh', 'Khối', 'Số ca', 'Giờ dự kiến'].concat(days.map(function (iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }));
    lines.push(header.map(escCsv).join(','));
    for (var i = 0; i < filteredRows.length; i++) {
      var r = filteredRows[i];
      var nCa = 0, hrs = 0;
      var cols = days.map(function (iso) {
        var c = r.days && r.days[iso];
        if (!c || (boardState.status === 'locked' && !c.locked)) return '';
        var h = boardShiftHours(d.shifts || {}, c.k, iso);
        if (isBoardWorkCode(c.k)) { nCa++; hrs += h; }
        return c.k || '';
      });
      var row = [r.dept, r.id, r.name, r.role, r.khoi === 'sx' ? 'Sản xuất' : 'Văn phòng', nCa, Math.round(hrs * 100) / 100].concat(cols);
      if (nCa > 0) lines.push(row.map(escCsv).join(','));
    }
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'lich-phan-ca-' + d.ym + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function getTopUnitId() {
    var sel = document.getElementById('unitSel');
    return sel && sel.value ? String(sel.value) : '';
  }

  function loadBoardData() {
    if (boardState.loading) return;
    boardState.loading = true;
    boardState.err = '';
    if (!boardState.ym) boardState.ym = currentYmStr();
    var topUid = getTopUnitId();
    if (topUid) boardState.unitId = topUid;
    var q = 'ym=' + encodeURIComponent(boardState.ym) + (boardState.unitId ? '&unit_id=' + encodeURIComponent(boardState.unitId) : '');
    drawBoardPage();
    api('/api/ext/lc-lock/board?' + q).then(function (res) {
      boardState.loading = false;
      if (!res || !res.ok) {
        boardState.err = (res && res.loi) || 'Không tải được dữ liệu lịch phân ca.';
      } else {
        boardState.data = res;
        boardState.unitId = res.unit_id || boardState.unitId;
        boardState.ym = res.ym || boardState.ym;
      }
      drawBoardPage();
    }).catch(function () {
      boardState.loading = false;
      boardState.err = 'Lỗi kết nối máy chủ.';
      drawBoardPage();
    });
  }

  function drawBoardPage() {
    if (location.hash !== '#ext-lich-thang') return;
    var main = document.getElementById('page');
    if (!main) return;
    ensureBoardNav();

    var d = boardState.data;
    if (boardState.loading && !d) {
      main.innerHTML = '<div class="page-head"><div><h1>Lịch phân ca toàn công ty (Đã chốt)</h1><p>Đang tải dữ liệu tháng ' + esc(boardState.ym || currentYmStr()) + '…</p></div></div>';
      return;
    }
    if (boardState.err && !d) {
      main.innerHTML = '<div class="page-head"><div><h1>Lịch phân ca toàn công ty (Đã chốt)</h1></div></div><div class="notice bad">' + esc(boardState.err) + '</div>';
      return;
    }
    if (!d) return;

    var days = boardDaysOfMonth(d.ym);
    var shiftsMap = d.shifts || {};
    var rows = d.rows || [];
    var depts = [];
    var deptSeen = {};
    for (var i = 0; i < rows.length; i++) {
      var dp = rows[i].dept || '(Chưa phân phòng)';
      if (!deptSeen[dp]) { deptSeen[dp] = 1; depts.push(dp); }
    }
    depts.sort();

    var qTxt = (boardState.q || '').trim().toLowerCase();
    var filtered = rows.filter(function (r) {
      if (boardState.khoi && r.khoi !== boardState.khoi) return false;
      if (boardState.dept && (r.dept || '(Chưa phân phòng)') !== boardState.dept) return false;
      if (qTxt && (r.id + ' ' + r.name + ' ' + r.role).toLowerCase().indexOf(qTxt) < 0) return false;
      return true;
    });

    var totHours = 0, lockedEmps = 0, shownEmps = 0, hiddenDraftEmps = 0, dayCnt = {};
    days.forEach(function (iso) { dayCnt[iso] = 0; });

    var dowNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    var head = '<thead><tr><th class="st-nm">Nhân viên</th><th class="st-sum">Ca</th><th class="st-sum">Giờ</th>' +
      days.map(function (iso) {
        var dw = new Date(iso + 'T00:00:00Z').getUTCDay();
        var hol = (d.holidays || {})[iso];
        return '<th class="' + (hol ? 'hol' : dw === 0 ? 'sun' : '') + '"' + (hol ? ' title="' + esc(hol) + '"' : '') + '>' + (+iso.slice(8)) + '<small>' + dowNames[dw] + '</small></th>';
      }).join('') + '</tr></thead>';

    var body = '';
    var lastDept = null;
    for (var rIdx = 0; rIdx < filtered.length; rIdx++) {
      var r = filtered[rIdx];
      var nCa = 0, hrs = 0, hasLocked = false, hasDraftWork = false;
      var empDayAdds = [];
      var cells = days.map(function (iso) {
        var c = r.days && r.days[iso];
        if (!c) return '<td class="c"></td>';
        if (c.locked) hasLocked = true;
        if (!c.locked && isBoardWorkCode(c.k)) hasDraftWork = true;
        if (boardState.status === 'locked' && !c.locked) {
          return '<td class="c draft"><button type="button" data-bd-cell="' + esc(r.id + '|' + iso) + '" title="Chưa chốt lịch">–</button></td>';
        }
        var h = boardShiftHours(shiftsMap, c.k, iso);
        if (isBoardWorkCode(c.k)) { nCa++; hrs += h; empDayAdds.push({ iso: iso, h: h }); }
        var cls = boardCellClass(c, shiftsMap) + (!c.locked ? ' draft' : '');
        return '<td class="c ' + cls + '"><button type="button" data-bd-cell="' + esc(r.id + '|' + iso) + '">' + esc(c.k) + '</button></td>';
      }).join('');
      if (!nCa) {
        if (boardState.status === 'locked' && hasDraftWork) hiddenDraftEmps++;
        continue;
      }
      for (var aIdx = 0; aIdx < empDayAdds.length; aIdx++) {
        totHours += empDayAdds[aIdx].h;
        dayCnt[empDayAdds[aIdx].iso]++;
      }
      shownEmps++;
      if (hasLocked) lockedEmps++;
      var dpName = r.dept || '(Chưa phân phòng)';
      if (dpName !== lastDept) {
        lastDept = dpName;
        body += '<tr class="grp"><td colspan="' + (days.length + 3) + '">' + esc(dpName) + ' · <small class="faint">' + (r.khoi === 'sx' ? 'Khối sản xuất' : 'Khối văn phòng') + '</small></td></tr>';
      }
      body += '<tr><td class="st-nm"><b>' + esc(r.name) + '</b><small>' + esc(r.id + (r.role ? ' · ' + r.role : '')) + '</small></td>' +
        '<td class="st-sum"><b>' + nCa + '</b></td><td class="st-sum">' + (Math.round(hrs * 10) / 10) + 'h</td>' + cells + '</tr>';
    }

    var foot = '<tfoot><tr><td class="st-nm">Tổng nhân sự đi làm / ngày</td><td class="st-sum">–</td><td class="st-sum">' + (Math.round(totHours * 10) / 10) + 'h</td>' +
      days.map(function (iso) { return '<td>' + (dayCnt[iso] || '·') + '</td>'; }).join('') + '</tr></tfoot>';

    var holKeys = Object.keys(d.holidays || {}).sort();

    main.innerHTML = '<div id="ext-bd-root">' +
      '<div class="page-head"><div><h1>Lịch phân ca toàn công ty (Đã chốt)</h1><p>' + esc(d.unit_name) + ' · Tháng ' + esc(d.ym.slice(5) + '/' + d.ym.slice(0, 4)) + ' · Tổng hợp lịch đã khóa của cả khối sản xuất và khối văn phòng</p></div>' +
      '<div class="page-acts"><button type="button" class="btn btn-sm" id="bdRefresh">↻ Làm mới</button><button type="button" class="btn btn-sm" id="bdPrint">In</button><button type="button" class="btn btn-sm btn-primary" id="bdXls">Xuất Excel (CSV)</button></div></div>' +
      '<div class="ext-bd-kpis">' +
        '<div class="ext-bd-kpi"><small>Nhân sự đang hiển thị</small><b>' + shownEmps + '</b><span>Có ngày làm việc trong tháng</span></div>' +
        '<div class="ext-bd-kpi"><small>Có lịch đã chốt / hành chính</small><b>' + lockedEmps + '</b><span>Hiển thị trên app nhân viên</span></div>' +
        '<div class="ext-bd-kpi"><small>Tổng giờ phân ca</small><b>' + (Math.round(totHours * 10) / 10) + 'h</b><span>Theo bộ lọc hiện tại</span></div>' +
        '<div class="ext-bd-kpi"><small>Ngày lễ trong tháng</small><b>' + holKeys.length + '</b><span>' + (holKeys.length ? esc(holKeys.map(function (k) { return k.slice(8, 10) + '/' + k.slice(5, 7); }).join(', ')) : 'Không có') + '</span></div>' +
      '</div>' +
      '<div class="card card-pad" style="margin-bottom:12px"><div class="filters" style="margin:0">' +
        '<div class="field"><label for="bdYm">Tháng</label><input class="input" type="month" id="bdYm" value="' + esc(d.ym) + '"></div>' +
        '<div class="field"><label for="bdKhoi">Khối</label><select class="input" id="bdKhoi"><option value="">Tất cả khối</option><option value="sx"' + (boardState.khoi === 'sx' ? ' selected' : '') + '>Khối sản xuất, vận hành</option><option value="vp"' + (boardState.khoi === 'vp' ? ' selected' : '') + '>Khối văn phòng</option></select></div>' +
        '<div class="field"><label for="bdDept">Phòng ban</label><select class="input" id="bdDept"><option value="">Tất cả phòng ban</option>' + depts.map(function (dp) { return '<option value="' + esc(dp) + '"' + (boardState.dept === dp ? ' selected' : '') + '>' + esc(dp) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="bdStatus">Trạng thái</label><select class="input" id="bdStatus"><option value="locked"' + (boardState.status === 'locked' ? ' selected' : '') + '>Chỉ lịch đã chốt</option><option value="all"' + (boardState.status === 'all' ? ' selected' : '') + '>Tất cả (cả nháp)</option></select></div>' +
        '<div class="field" style="flex:1;min-width:180px"><label for="bdQ">Tìm nhân viên</label><input class="input" id="bdQ" value="' + esc(boardState.q) + '" placeholder="Tên hoặc mã NV…"></div>' +
      '</div></div>' +
      '<div class="card card-pad">' +
      (hiddenDraftEmps ? '<div class="notice" style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>Đang ẩn <b>' + hiddenDraftEmps + '</b> nhân viên (gồm phân ca sản xuất) vì lịch mới ở trạng thái <b>nháp chưa chốt</b>.</span><button type="button" class="btn btn-sm" id="bdShowDraft">Xem cả lịch nháp</button></div>' : '') +
      '<div class="ext-bd-wrap"><table class="ext-bd-tbl">' + head + '<tbody>' + (body || '<tr><td colspan="' + (days.length + 3) + '" style="padding:20px">Không có nhân viên phù hợp bộ lọc.</td></tr>') + '</tbody>' + foot + '</table></div>' +
      '<div class="lc-leg" style="margin-top:10px"><span>Ô xanh dương: ca sản xuất</span><span>Ô xanh ngọc: ca hành chính</span><span>Ô tím: nghỉ lễ</span><span>Ô xanh nhạt: đơn nghỉ duyệt</span><span>Ô mờ sọc: lịch nháp chưa chốt · bấm vào từng ô để xem chi tiết ca có hiệu lực</span></div></div>' +
      '</div>';

    document.getElementById('bdYm').onchange = function () { boardState.ym = this.value; loadBoardData(); };
    document.getElementById('bdKhoi').onchange = function () { boardState.khoi = this.value; drawBoardPage(); };
    document.getElementById('bdDept').onchange = function () { boardState.dept = this.value; drawBoardPage(); };
    document.getElementById('bdStatus').onchange = function () { boardState.status = this.value; drawBoardPage(); };
    document.getElementById('bdQ').oninput = function () { var pos = this.selectionStart; boardState.q = this.value; drawBoardPage(); var el = document.getElementById('bdQ'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } };
    document.getElementById('bdRefresh').onclick = function () { loadBoardData(); };
    document.getElementById('bdPrint').onclick = function () { window.print(); };
    document.getElementById('bdXls').onclick = function () { exportBoardCsv(d, days, filtered); };
    var showDraftBtn = document.getElementById('bdShowDraft');
    if (showDraftBtn) showDraftBtn.onclick = function () { boardState.status = 'all'; drawBoardPage(); };

    var cellBtns = main.querySelectorAll('button[data-bd-cell]');
    for (var cIdx = 0; cIdx < cellBtns.length; cIdx++) {
      cellBtns[cIdx].onclick = function () {
        var parts = this.getAttribute('data-bd-cell').split('|');
        var empId = parts[0], iso = parts[1];
        var emp = filtered.filter(function (x) { return x.id === empId; })[0];
        var cell = emp && emp.days && emp.days[iso];
        if (!emp) return;
        openBoardCellModal(emp, iso, cell, shiftsMap);
      };
    }
  }

  function renderBoardPage() {
    if (!window.QTT_SV || !window.QTT_SV.api) return;
    var topUid = getTopUnitId();
    if (topUid && boardState.data && boardState.unitId !== topUid && !boardState.loading) {
      boardState.unitId = topUid;
      boardState.dept = '';
      loadBoardData();
      return;
    }
    if (!boardState.data && !boardState.loading) loadBoardData();
    else if (!document.getElementById('ext-bd-root')) drawBoardPage();
  }

  function syncUI() {
    if (!window.QTT_SV || !window.QTT_SV.api) return;
    ensureBoardNav();
    if (location.hash === '#ext-lich-thang') {
      renderBoardPage();
      return;
    }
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
    if (e.target && e.target.id === 'unitSel' && location.hash === '#ext-lich-thang') {
      boardState.unitId = e.target.value || '';
      boardState.dept = '';
      loadBoardData();
      return;
    }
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
        if (t && t.closest && (t.closest('#ext-lc-dept-bar') || t.closest('#ext-lc-toast') || t.closest('#ext-vp-ntf-bar') || t.closest('#ext-bd-root'))) continue;
        if (document.getElementById('nav') || document.getElementById('lcKy') || document.querySelector('table.tl-ltbl') || location.hash === '#ext-lich-thang') {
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
