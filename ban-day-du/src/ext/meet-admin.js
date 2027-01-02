export const EXT_MEET_ADMIN_JS = String.raw`
(function(){
  if (window.__extMeetAdminLoaded) return;
  window.__extMeetAdminLoaded = true;

  var isAdminMeetPage = (window.location.pathname === '/quan-ly/cuoc-hop');
  var HASH_MEET = '#ext-cuoc-hop';
  var NAV_CLOSED_KEY = 'ext-congcu-nav-closed';

  var state = {
    meetings: [],
    stats: { total: 0, total_r2_bytes: 0, locked: 0, deleted: 0 },
    q: '',
    filter: 'all',
    loaded: false,
    loading: false,
    err: ''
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

  function isGrpClosed() {
    try { return localStorage.getItem(NAV_CLOSED_KEY) === '1'; } catch (e) { return false; }
  }

  function setGrpClosed(v) {
    try {
      if (v) localStorage.setItem(NAV_CLOSED_KEY, '1');
      else localStorage.removeItem(NAV_CLOSED_KEY);
    } catch (e) {}
  }

  function ensureToolsNav() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    var isOn = location.hash === HASH_MEET;
    var grp = document.getElementById('ext-grp-congcu');
    if (!grp) {
      var closed = !isOn && isGrpClosed();
      grp = document.createElement('div');
      grp.id = 'ext-grp-congcu';
      grp.className = 'tg' + (closed ? ' closed' : '') + (isOn ? ' cur' : '');
      grp.innerHTML =
        '<button type="button" class="tg-h" data-ext-tg="congcu" aria-expanded="' + (!closed) + '" title="Các công cụ hỗ trợ">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>' +
          '<span>Công cụ</span>' +
          '<span class="tg-n">1</span>' +
          '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>' +
        '</button>' +
        '<div class="tg-b">' +
          '<button type="button" id="ext-nav-cuoc-hop" class="nav-item' + (isOn ? ' active' : '') + '"' + (isOn ? ' aria-current="page"' : '') + '>' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>' +
            '<span>Quản lý cuộc họp</span>' +
          '</button>' +
        '</div>';

      var htBtn = nav.querySelector('[data-tg="ht"]');
      var htGrp = htBtn && htBtn.closest ? htBtn.closest('.tg') : null;
      if (htGrp && htGrp.parentNode === nav) nav.insertBefore(grp, htGrp);
      else nav.appendChild(grp);

      var tgH = grp.querySelector('[data-ext-tg="congcu"]');
      if (tgH) {
        tgH.onclick = function (e) {
          e.preventDefault();
          var nextClosed = !grp.classList.contains('closed');
          grp.classList.toggle('closed', nextClosed);
          tgH.setAttribute('aria-expanded', String(!nextClosed));
          setGrpClosed(nextClosed);
        };
      }
      var btn = document.getElementById('ext-nav-cuoc-hop');
      if (btn) {
        btn.onclick = function (e) {
          e.preventDefault();
          document.body.classList.remove('nav-open');
          if (location.hash !== HASH_MEET) location.hash = HASH_MEET;
          else renderInPage();
        };
      }
    }

    var existing = document.getElementById('ext-nav-cuoc-hop');
    if (isOn) {
      if (grp.classList.contains('closed')) grp.classList.remove('closed');
      if (!grp.classList.contains('cur')) grp.classList.add('cur');
      var curTgs = nav.querySelectorAll('.tg.cur');
      for (var i = 0; i < curTgs.length; i++) {
        if (curTgs[i] !== grp) curTgs[i].classList.remove('cur');
      }
      var actItems = nav.querySelectorAll('.nav-item.active');
      for (var j = 0; j < actItems.length; j++) {
        if (actItems[j] !== existing) {
          actItems[j].classList.remove('active');
          actItems[j].removeAttribute('aria-current');
        }
      }
      if (existing) {
        if (!existing.classList.contains('active')) existing.classList.add('active');
        if (existing.getAttribute('aria-current') !== 'page') existing.setAttribute('aria-current', 'page');
      }
    } else {
      if (grp.classList.contains('cur')) grp.classList.remove('cur');
      if (existing) {
        if (existing.classList.contains('active')) existing.classList.remove('active');
        if (existing.hasAttribute('aria-current')) existing.removeAttribute('aria-current');
      }
    }
  }

  function loadList() {
    if (state.loading) return;
    state.loading = true;
    state.err = '';
    api('/api/ext/meet/admin/list').then(function(res){
      state.loading = false;
      state.loaded = true;
      if (res && res.ok) {
        state.meetings = res.meetings || [];
        state.stats = res.stats || state.stats;
      } else {
        state.err = (res && (res.loi || res.error)) || 'Không tải được danh sách cuộc họp.';
      }
      renderPage();
    });
  }

  function renderInPage() {
    if (location.hash !== HASH_MEET) return;
    var pg = document.getElementById('page');
    if (!pg) return;
    ensureToolsNav();
    var crumb = document.getElementById('crumb');
    if (crumb) crumb.innerHTML = 'Công cụ <i>/</i> <b>Quản lý cuộc họp</b>';
    var br = document.getElementById('brName');
    document.title = 'Quản lý cuộc họp · ' + ((br && br.textContent) || 'Quản lý nhân sự');

    if (!document.getElementById('ext-meet-admin-page')) {
      pg.innerHTML = '<div id="ext-meet-admin-page"></div>';
    }
    if (!state.loaded) {
      loadList();
    } else {
      renderPage();
    }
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
          '<td style="padding:10px 12px;">' + esc(m.owner_name || m.owner_ma) + '<span style="color:var(--muted,#4A5C52);font-size:11.5px;">(' + esc(m.owner_ma) + ')</span></td>' +
          '<td style="padding:10px 12px;">' + esc(m.pb || '-') + '</td>' +
          '<td style="padding:10px 12px;font-variant-numeric:tabular-nums;">' + fmtSize(m.r2_size) + '</td>' +
          '<td style="padding:10px 12px;">' + statusBadge + '</td>' +
          '<td style="padding:10px 12px;white-space:nowrap;">' + actions + '</td>' +
        '</tr>';
    }
    if (!rowsHtml) {
      rowsHtml = state.loading
        ? '<tr><td colspan="6" style="padding:20px;text-align:center;color:var(--muted,#4A5C52);">Đang tải danh sách cuộc họp...</td></tr>'
        : '<tr><td colspan="6" style="padding:20px;text-align:center;color:var(--muted,#4A5C52);">Không có dữ liệu phù hợp.</td></tr>';
    }

    var errBanner = state.err
      ? '<div style="margin-bottom:14px;padding:10px 14px;border-radius:10px;background:var(--danger-soft,#F6D3CC);color:var(--danger,#B3261A);font-size:13px;font-weight:600;">' + esc(state.err) + '</div>'
      : '';

    var headerHtml = isAdminMeetPage
      ? '<div class="ext-ma-hd">' +
          '<div><h1 style="margin:0;font-size:22px;font-weight:600;">🛡️ Quản lý Tổng thể Cuộc họp &amp; File Âm thanh R2</h1><div style="font-size:12.5px;color:var(--muted,#4A5C52);">Theo dõi dung lượng R2, mở khóa, đổi owner và khôi phục bản soft-delete</div></div>' +
          '<a href="/quan-ly" class="ext-ma-btn">← Quay lại Quản lý</a>' +
        '</div>'
      : '<div class="page-head"><div><h1>Quản lý cuộc họp</h1><p>Theo dõi dung lượng R2, mở khóa, đổi owner và khôi phục bản soft-delete</p></div></div>';

    var wrapCls = isAdminMeetPage ? 'ext-ma-wrap' : '';
    root.innerHTML =
      '<div class="' + wrapCls + '">' +
        headerHtml +
        errBanner +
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

    document.getElementById('adm-meet-q').oninput = function(){ var pos = this.selectionStart; state.q = this.value; renderPage(); var el = document.getElementById('adm-meet-q'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } };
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
      return;
    }
    ensureToolsNav();
    if (location.hash === HASH_MEET) renderInPage();
    var navEl = document.getElementById('nav');
    if (navEl && window.MutationObserver) {
      new MutationObserver(function () {
        ensureToolsNav();
      }).observe(navEl, { childList: true });
    }
    var pgEl = document.getElementById('page');
    if (pgEl && window.MutationObserver) {
      new MutationObserver(function () {
        if (location.hash === HASH_MEET && !document.getElementById('ext-meet-admin-page')) {
          setTimeout(renderInPage, 0);
        }
      }).observe(pgEl, { childList: true });
    }
    window.addEventListener('hashchange', function () {
      if (location.hash === HASH_MEET) setTimeout(renderInPage, 0);
      else ensureToolsNav();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
`;
