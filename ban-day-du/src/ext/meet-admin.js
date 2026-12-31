export const EXT_MEET_ADMIN_JS = String.raw`
(function(){
  if (window.__extMeetAdminLoaded) return;
  window.__extMeetAdminLoaded = true;

  var state = {
    meetings: [],
    stats: { total: 0, total_r2_bytes: 0, locked: 0, deleted: 0 },
    q: '',
    filter: 'all'
  };

  function api(path, opts) {
    opts = opts || {};
    opts.credentials = 'same-origin';
    return fetch(path, opts).then(function(r){ return r.json(); });
  }

  function esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function fmtSize(b) {
    b = Number(b || 0);
    if (!b) return '0 B';
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    if (b < 1073741824) return (b / 1048576).toFixed(2) + ' MB';
    return (b / 1073741824).toFixed(2) + ' GB';
  }

  function injectLauncher() {
    if (document.getElementById('ext-meet-admin-fab')) return;
    var btn = document.createElement('button');
    btn.id = 'ext-meet-admin-fab';
    btn.textContent = '🎙️ Quản lý Cuộc họp';
    btn.style.cssText = 'position:fixed;right:18px;bottom:76px;z-index:9990;background:#0f172a;color:#fff;border:none;border-radius:999px;padding:10px 16px;font-weight:600;font-size:13px;box-shadow:0 4px 14px rgba(15,23,42,0.35);cursor:pointer;';
    btn.onclick = openModal;
    document.body.appendChild(btn);
  }

  function ensureModal() {
    var ov = document.getElementById('ext-meet-admin-ov');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'ext-meet-admin-ov';
    ov.style.cssText = 'display:none;position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.55);padding:16px;overflow:auto;';
    ov.innerHTML =
      '<div style="max-width:1120px;margin:0 auto;background:#fff;color:#0f172a;border-radius:12px;border:1px solid #e2e8f0;padding:18px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:12px;border-bottom:1px solid #e2e8f0;margin-bottom:14px;">' +
          '<strong style="font-size:16px;">🛡️ Quản lý Tổng thể Cuộc họp &amp; File Âm thanh R2</strong>' +
          '<button id="ext-meet-adm-close" style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:5px 10px;cursor:pointer;font-weight:600;">✕ Đóng</button>' +
        '</div>' +
        '<div id="ext-meet-adm-body">Đang tải...</div>' +
      '</div>';
    document.body.appendChild(ov);
    document.getElementById('ext-meet-adm-close').onclick = function(){ ov.style.display = 'none'; };
    return ov;
  }

  function openModal() {
    var ov = ensureModal();
    ov.style.display = 'block';
    loadList();
  }

  function loadList() {
    api('/api/ext/meet/admin/list').then(function(res){
      if (res && res.ok) {
        state.meetings = res.meetings || [];
        state.stats = res.stats || state.stats;
      }
      render();
    });
  }

  function render() {
    var body = document.getElementById('ext-meet-adm-body');
    if (!body) return;
    var st = state.stats;

    var rowsHtml = '';
    var q = state.q.toLowerCase();
    for (var i = 0; i < state.meetings.length; i++) {
      var m = state.meetings[i];
      if (q && (String(m.title).toLowerCase().indexOf(q) === -1 && String(m.owner_ma).toLowerCase().indexOf(q) === -1 && String(m.owner_name).toLowerCase().indexOf(q) === -1)) continue;
      if (state.filter === 'open' && (m.deleted_at || m.is_locked)) continue;
      if (state.filter === 'locked' && (m.deleted_at || !m.is_locked)) continue;
      if (state.filter === 'deleted' && !m.deleted_at) continue;

      var statusBadge = m.deleted_at
        ? '<span style="background:#fee2e2;color:#991b1b;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;">Đã xóa (Soft)</span>'
        : (m.is_locked
          ? '<span style="background:#fef3c7;color:#92400e;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;">🔒 Đã khóa</span>'
          : '<span style="background:#dcfce7;color:#166534;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;">Đang mở</span>');

      var actions = '<button class="adm-act-view" data-id="' + esc(m.id) + '" style="border:1px solid #cbd5e1;background:#fff;border-radius:5px;padding:3px 8px;font-size:11.5px;cursor:pointer;">Xem</button> ';
      if (m.deleted_at) {
        actions += '<button class="adm-act-restore" data-id="' + esc(m.id) + '" style="border:1px solid #bbf7d0;background:#f0fdf4;color:#166534;border-radius:5px;padding:3px 8px;font-size:11.5px;cursor:pointer;">Khôi phục</button> ';
        actions += '<button class="adm-act-hard" data-id="' + esc(m.id) + '" style="border:1px solid #fecaca;background:#fef2f2;color:#b91c1c;border-radius:5px;padding:3px 8px;font-size:11.5px;cursor:pointer;">Xóa vĩnh viễn</button>';
      } else {
        actions += '<button class="adm-act-lock" data-id="' + esc(m.id) + '" data-lk="' + (m.is_locked ? '1' : '0') + '" style="border:1px solid #cbd5e1;background:#fff;border-radius:5px;padding:3px 8px;font-size:11.5px;cursor:pointer;">' + (m.is_locked ? 'Mở khóa' : 'Khóa') + '</button> ';
        actions += '<button class="adm-act-owner" data-id="' + esc(m.id) + '" style="border:1px solid #cbd5e1;background:#fff;border-radius:5px;padding:3px 8px;font-size:11.5px;cursor:pointer;">Đổi Owner</button>';
      }

      rowsHtml +=
        '<tr style="border-bottom:1px solid #e2e8f0;">' +
          '<td style="padding:9px 10px;"><strong>' + esc(m.title) + '</strong></td>' +
          '<td style="padding:9px 10px;">' + esc(m.owner_name || m.owner_ma) + ' <span style="color:#64748b;font-size:11px;">(' + esc(m.owner_ma) + ')</span></td>' +
          '<td style="padding:9px 10px;">' + esc(m.pb || '-') + '</td>' +
          '<td style="padding:9px 10px;">' + fmtSize(m.r2_size) + '</td>' +
          '<td style="padding:9px 10px;">' + statusBadge + '</td>' +
          '<td style="padding:9px 10px;white-space:nowrap;">' + actions + '</td>' +
        '</tr>';
    }
    if (!rowsHtml) rowsHtml = '<tr><td colspan="6" style="padding:18px;text-align:center;color:#64748b;">Không có dữ liệu phù hợp.</td></tr>';

    body.innerHTML =
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:14px;">' +
        '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:12px;"><div style="font-size:12px;color:#64748b;">Tổng cuộc họp</div><div style="font-size:20px;font-weight:700;">' + st.total + '</div></div>' +
        '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:12px;"><div style="font-size:12px;color:#64748b;">Dung lượng R2</div><div style="font-size:20px;font-weight:700;">' + fmtSize(st.total_r2_bytes) + '</div></div>' +
        '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:12px;"><div style="font-size:12px;color:#64748b;">Đang khóa</div><div style="font-size:20px;font-weight:700;">' + st.locked + '</div></div>' +
        '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:12px;"><div style="font-size:12px;color:#64748b;">Đã xóa (Soft)</div><div style="font-size:20px;font-weight:700;color:#b91c1c;">' + st.deleted + '</div></div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">' +
        '<input id="adm-meet-q" value="' + esc(state.q) + '" placeholder="🔍 Tìm tên cuộc họp, mã NV..." style="flex:1;min-width:200px;padding:7px 10px;border:1px solid #cbd5e1;border-radius:6px;">' +
        '<select id="adm-meet-flt" style="padding:7px 10px;border:1px solid #cbd5e1;border-radius:6px;">' +
          '<option value="all"' + (state.filter === 'all' ? ' selected' : '') + '>Tất cả trạng thái</option>' +
          '<option value="open"' + (state.filter === 'open' ? ' selected' : '') + '>Đang mở</option>' +
          '<option value="locked"' + (state.filter === 'locked' ? ' selected' : '') + '>Đã khóa</option>' +
          '<option value="deleted"' + (state.filter === 'deleted' ? ' selected' : '') + '>Đã xóa (Soft delete)</option>' +
        '</select>' +
      '</div>' +
      '<div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:8px;">' +
        '<table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left;">' +
          '<thead><tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;">' +
            '<th style="padding:9px 10px;">Cuộc họp</th><th style="padding:9px 10px;">Owner</th><th style="padding:9px 10px;">Phòng ban</th><th style="padding:9px 10px;">R2</th><th style="padding:9px 10px;">Trạng thái</th><th style="padding:9px 10px;">Hành động</th>' +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>';

    document.getElementById('adm-meet-q').oninput = function(){ state.q = this.value; render(); };
    document.getElementById('adm-meet-flt').onchange = function(){ state.filter = this.value; render(); };

    bindRowActions();
  }

  function bindRowActions() {
    document.querySelectorAll('.adm-act-lock').forEach(function(b){
      b.onclick = function() {
        var id = this.getAttribute('data-id');
        var lk = this.getAttribute('data-lk') === '1';
        api('/api/ext/meet/lock', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: id, locked: !lk }) })
          .then(loadList);
      };
    });
    document.querySelectorAll('.adm-act-owner').forEach(function(b){
      b.onclick = function() {
        var id = this.getAttribute('data-id');
        var ma = prompt('Nhập Mã NV Owner mới:');
        if (!ma) return;
        api('/api/ext/meet/owner', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: id, new_owner_ma: ma.trim() }) })
          .then(loadList);
      };
    });
    document.querySelectorAll('.adm-act-restore').forEach(function(b){
      b.onclick = function() {
        var id = this.getAttribute('data-id');
        api('/api/ext/meet/restore', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: id }) })
          .then(loadList);
      };
    });
    document.querySelectorAll('.adm-act-hard').forEach(function(b){
      b.onclick = function() {
        var id = this.getAttribute('data-id');
        if (!confirm('Xóa VĨNH VIỄN cuộc họp và file âm thanh trên R2? Không thể khôi phục!')) return;
        api('/api/ext/meet/delete', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: id, hard: true }) })
          .then(loadList);
      };
    });
    document.querySelectorAll('.adm-act-view').forEach(function(b){
      b.onclick = function() {
        var id = this.getAttribute('data-id');
        api('/api/ext/meet/detail?id=' + encodeURIComponent(id)).then(function(r){
          if (!r || !r.ok) return alert('Không tải được chi tiết');
          var m = r.meeting;
          alert('Tiêu đề: ' + m.title + '\nOwner: ' + m.owner_ma + '\nTóm tắt: ' + (m.summary || '(trống)') + '\nVăn bản: ' + String(m.transcript || '').slice(0, 300));
        });
      };
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectLauncher);
  } else {
    injectLauncher();
  }
})();
`;
