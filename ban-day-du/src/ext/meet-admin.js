export const EXT_MEET_ADMIN_JS = String.raw`
(function(){
  if (window.__extMeetAdminLoaded) return;
  window.__extMeetAdminLoaded = true;

  var isAdminMeetPage = (window.location.pathname === '/quan-ly/cuoc-hop');

  var state = {
    meetings: [],
    stats: { total: 0, total_r2_bytes: 0, locked: 0, deleted: 0 },
    q: '',
    filter: 'all'
  };

  function api(path, opts) {
    opts = opts || {};
    opts.credentials = 'same-origin';
    return fetch(path, opts).then(function(r){
      return r.json().catch(function(){ return { ok: false, error: 'HTTP ' + r.status }; });
    });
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

  function injectStyle() {
    if (document.getElementById('ext-meet-adm-css')) return;
    var st = document.createElement('style');
    st.id = 'ext-meet-adm-css';
    st.textContent =
      '.ext-ma-wrap{max-width:1360px;margin:0 auto;padding:20px 24px 60px;}' +
      '.ext-ma-hd{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding-bottom:14px;border-bottom:1px solid var(--line,#D8E1DB);margin-bottom:18px;}' +
      '.ext-ma-card{background:var(--surface,#fff);border:1px solid var(--line,#D8E1DB);border-radius:var(--r-lg,14px);padding:16px 18px;}' +
      '.ext-ma-btn{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:8px;border:1px solid var(--line-2,#B4C3BA);background:var(--surface,#fff);color:var(--ink,#16241D);font-size:12.5px;font-weight:600;cursor:pointer;text-decoration:none;}' +
      '.ext-ma-btn.pri{background:var(--pri,#3A6B56);color:#fff;border-color:var(--pri,#3A6B56);}' +
      '.ext-ma-btn.bad{background:var(--danger-soft,#F6D3CC);color:var(--danger,#B3261A);border-color:var(--danger-soft,#F6D3CC);}' +
      '.ext-ma-tag{display:inline-flex;align-items:center;padding:2px 8px;border-radius:6px;font-size:11.5px;font-weight:600;}' +
      '.ext-ma-tag.ok{background:var(--pri-soft,#DFEBE4);color:var(--pri-ink,#2B5444);}' +
      '.ext-ma-tag.warn{background:var(--warn-soft,#F8DFB5);color:var(--warn,#8F4F00);}' +
      '.ext-ma-tag.bad{background:var(--danger-soft,#F6D3CC);color:var(--danger,#B3261A);}' +
      '.ext-ma-inp{height:38px;padding:0 12px;border:1px solid var(--line-2,#B4C3BA);border-radius:9px;background:var(--surface,#fff);color:var(--ink,#16241D);font-size:13.5px;}';
    document.head.appendChild(st);
  }

  function injectLauncher() {
    if (isAdminMeetPage) return;
    if (document.getElementById('ext-meet-admin-fab')) return;
    var btn = document.createElement('a');
    btn.id = 'ext-meet-admin-fab';
    btn.href = '/quan-ly/cuoc-hop';
    btn.textContent = '🎙️ Quản lý Cuộc họp';
    btn.style.cssText = 'position:fixed;right:18px;bottom:76px;z-index:9990;background:var(--pri,#3A6B56);color:#fff;border:none;border-radius:999px;padding:10px 16px;font-weight:600;font-size:13px;box-shadow:0 4px 14px rgba(22,36,29,0.22);cursor:pointer;text-decoration:none;';
    document.body.appendChild(btn);
  }

  function loadList() {
    api('/api/ext/meet/admin/list').then(function(res){
      if (res && res.ok) {
        state.meetings = res.meetings || [];
        state.stats = res.stats || state.stats;
      }
      renderPage();
    });
  }

  function renderPage() {
    var root = document.getElementById('ext-meet-admin-page');
    if (!root) return;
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
        ? '<span class="ext-ma-tag bad">Đã xóa (Soft)</span>'
        : (m.is_locked
          ? '<span class="ext-ma-tag warn">🔒 Đã khóa</span>'
          : '<span class="ext-ma-tag ok">Đang mở</span>');

      var actions = '<button class="ext-ma-btn adm-act-view" data-id="' + esc(m.id) + '">Xem</button> ';
      if (m.deleted_at) {
        actions += '<button class="ext-ma-btn pri adm-act-restore" data-id="' + esc(m.id) + '">Khôi phục</button> ';
        actions += '<button class="ext-ma-btn bad adm-act-hard" data-id="' + esc(m.id) + '">Xóa vĩnh viễn</button>';
      } else {
        actions += '<button class="ext-ma-btn adm-act-lock" data-id="' + esc(m.id) + '" data-lk="' + (m.is_locked ? '1' : '0') + '">' + (m.is_locked ? 'Mở khóa' : 'Khóa') + '</button> ';
        actions += '<button class="ext-ma-btn adm-act-owner" data-id="' + esc(m.id) + '">Đổi Owner</button>';
      }

      rowsHtml +=
        '<tr style="border-bottom:1px solid var(--line,#D8E1DB);">' +
          '<td style="padding:10px 12px;"><strong>' + esc(m.title) + '</strong></td>' +
          '<td style="padding:10px 12px;">' + esc(m.owner_name || m.owner_ma) + ' <span style="color:var(--muted,#4A5C52);font-size:11.5px;">(' + esc(m.owner_ma) + ')</span></td>' +
          '<td style="padding:10px 12px;">' + esc(m.pb || '-') + '</td>' +
          '<td style="padding:10px 12px;font-variant-numeric:tabular-nums;">' + fmtSize(m.r2_size) + '</td>' +
          '<td style="padding:10px 12px;">' + statusBadge + '</td>' +
          '<td style="padding:10px 12px;white-space:nowrap;">' + actions + '</td>' +
        '</tr>';
    }
    if (!rowsHtml) rowsHtml = '<tr><td colspan="6" style="padding:20px;text-align:center;color:var(--muted,#4A5C52);">Không có dữ liệu phù hợp.</td></tr>';

    root.innerHTML =
      '<div class="ext-ma-wrap">' +
        '<div class="ext-ma-hd">' +
          '<div><h1 style="margin:0;font-size:22px;font-weight:600;">🛡️ Quản lý Tổng thể Cuộc họp &amp; File Âm thanh R2</h1><div style="font-size:12.5px;color:var(--muted,#4A5C52);">Theo dõi dung lượng R2, mở khóa, đổi owner và khôi phục bản soft-delete</div></div>' +
          '<a href="/quan-ly" class="ext-ma-btn">← Quay lại Quản lý</a>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:16px;">' +
          '<div class="ext-ma-card"><div style="font-size:12px;color:var(--muted,#4A5C52);">Tổng cuộc họp</div><div style="font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;">' + st.total + '</div></div>' +
          '<div class="ext-ma-card"><div style="font-size:12px;color:var(--muted,#4A5C52);">Dung lượng R2</div><div style="font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;">' + fmtSize(st.total_r2_bytes) + '</div></div>' +
          '<div class="ext-ma-card"><div style="font-size:12px;color:var(--muted,#4A5C52);">Đang khóa</div><div style="font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;">' + st.locked + '</div></div>' +
          '<div class="ext-ma-card"><div style="font-size:12px;color:var(--muted,#4A5C52);">Đã xóa (Soft)</div><div style="font-size:22px;font-weight:700;color:var(--danger,#B3261A);font-variant-numeric:tabular-nums;">' + st.deleted + '</div></div>' +
        '</div>' +
        '<div class="ext-ma-card">' +
          '<div style="display:flex;gap:10px;margin-bottom:14px;flex-wrap:wrap;">' +
            '<input id="adm-meet-q" class="ext-ma-inp" value="' + esc(state.q) + '" placeholder="🔍 Tìm tên cuộc họp, mã NV..." style="flex:1;min-width:220px;">' +
            '<select id="adm-meet-flt" class="ext-ma-inp">' +
              '<option value="all"' + (state.filter === 'all' ? ' selected' : '') + '>Tất cả trạng thái</option>' +
              '<option value="open"' + (state.filter === 'open' ? ' selected' : '') + '>Đang mở</option>' +
              '<option value="locked"' + (state.filter === 'locked' ? ' selected' : '') + '>Đã khóa</option>' +
              '<option value="deleted"' + (state.filter === 'deleted' ? ' selected' : '') + '>Đã xóa (Soft delete)</option>' +
            '</select>' +
          '</div>' +
          '<div style="overflow-x:auto;border:1px solid var(--line,#D8E1DB);border-radius:10px;">' +
            '<table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left;">' +
              '<thead><tr style="background:var(--surface-2,#E7EDE9);border-bottom:1px solid var(--line,#D8E1DB);color:var(--muted,#4A5C52);font-size:12px;">' +
                '<th style="padding:10px 12px;">Cuộc họp</th><th style="padding:10px 12px;">Owner</th><th style="padding:10px 12px;">Phòng ban</th><th style="padding:10px 12px;">R2</th><th style="padding:10px 12px;">Trạng thái</th><th style="padding:10px 12px;">Hành động</th>' +
              '</tr></thead>' +
              '<tbody>' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById('adm-meet-q').oninput = function(){ state.q = this.value; renderPage(); };
    document.getElementById('adm-meet-flt').onchange = function(){ state.filter = this.value; renderPage(); };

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

  function init() {
    injectStyle();
    if (isAdminMeetPage) {
      loadList();
    } else {
      injectLauncher();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
`;
