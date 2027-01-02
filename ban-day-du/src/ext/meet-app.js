export const EXT_MEET_APP_JS = String.raw`
(function(){
  if (window.__extMeetAppLoaded) return;
  window.__extMeetAppLoaded = true;

  var isMeetPage = (window.location.pathname === '/cuoc-hop');

  var state = {
    meetings: [],
    current: null,
    myRole: 'viewer',
    shares: [],
    subTab: 'transcript',
    recording: false,
    uploading: false,
    recError: '',
    mediaRec: null,
    recChunks: [],
    recStart: 0,
    recTimer: null,
    recSec: 0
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
    return (b / 1048576).toFixed(2) + ' MB';
  }

  function fmtSec(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function injectStyle() {
    if (document.getElementById('ext-meet-css')) return;
    var st = document.createElement('style');
    st.id = 'ext-meet-css';
    st.textContent =
      '.ext-m-wrap{max-width:1120px;margin:0 auto;padding:16px 16px 60px;}' +
      '.ext-m-hd{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding-bottom:14px;border-bottom:1px solid var(--mline,#EAE6DA);margin-bottom:16px;}' +
      '.ext-m-grid{display:grid;grid-template-columns:280px 1fr;gap:16px;align-items:start;}' +
      '@media(max-width:820px){.ext-m-grid{grid-template-columns:1fr;}}' +
      '.ext-m-card{background:var(--mcard,#fff);border:1px solid var(--mline,#EAE6DA);border-radius:16px;padding:16px;}' +
      '.ext-m-btn{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:0 12px;border-radius:10px;border:1px solid var(--mline,#EAE6DA);background:var(--mcard,#fff);color:var(--mtx,#1F2A1C);font-size:13px;font-weight:600;cursor:pointer;text-decoration:none;}' +
      '.ext-m-btn.pri{background:var(--m,#3F6B35);color:#fff;border-color:var(--m,#3F6B35);}' +
      '.ext-m-btn.err{background:var(--merr,#FDE7E7);color:var(--merrt,#B42318);border-color:var(--merr,#FDE7E7);}' +
      '.ext-m-pill{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:600;}' +
      '.ext-m-pill.ok{background:var(--mws,#E3EFD9);color:var(--mwt,#2F6B2A);}' +
      '.ext-m-pill.warn{background:var(--mwarns,#FCEFD9);color:var(--mwarnt,#A35F0F);}' +
      '.ext-m-item{padding:11px 12px;border-radius:12px;border:1px solid var(--mline,#EAE6DA);background:var(--mbg,#F4F2EA);margin-bottom:8px;cursor:pointer;}' +
      '.ext-m-item.active{background:var(--mcard,#fff);border-color:var(--m,#3F6B35);box-shadow:0 0 0 1px var(--m,#3F6B35);}' +
      '.ext-m-ta{width:100%;padding:10px 12px;border:1px solid var(--mline,#EAE6DA);border-radius:10px;background:var(--mbg,#F4F2EA);color:var(--mtx,#1F2A1C);font-size:14px;line-height:1.55;font-family:inherit;}' +
      '.nvx-wrap.dk .nvx-main.up{grid-template-areas:"msg msg" "kpi punch" "task up" "tools tools" "link link";}' +
      '.nvx-wrap.dk .nvx-main.up:not(:has(.hb-up:not(:empty))){grid-template-areas:"msg msg" "kpi punch" "task task" "tools tools" "link link";}' +
      '.nvx-wrap.dk .hb-tools{grid-area:tools;background:var(--moff);border:1px solid var(--mline);border-radius:24px;padding:18px 18px 20px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;align-items:stretch;}' +
      '.nvx-wrap.dk .hb-tools>.nvx-sec{grid-column:1/-1;}' +
      '.nvx-wrap.dk .hb-tools>*{margin:0!important;min-width:0;}';
    document.head.appendChild(st);
  }

  function mountToolsSection() {
    if (isMeetPage) return;
    var mainEl = document.querySelector('#app main.nvx-main.t-home');
    if (!mainEl) return;
    if (document.getElementById('ext-tools-sec')) return;

    var kpiEl = mainEl.querySelector('.hb-kpi');
    var taskEl = mainEl.querySelector('.hb-task');
    if (!kpiEl && !taskEl) return;

    var sec = document.createElement('div');
    sec.id = 'ext-tools-sec';
    sec.className = 'hb hb-tools';
    sec.innerHTML =
      '<div class="nvx-sec">Công cụ</div>' +
      '<a class="nvx-task" id="ext-meet-tool-btn" href="/cuoc-hop" style="text-decoration:none;color:inherit">' +
        '<span class="ti" style="background:#E0F2FE;color:#0369A1">🎙️</span>' +
        '<span class="tx"><b>Ghi âm cuộc họp</b><small>Ghi âm, chuyển văn bản &amp; tóm tắt biên bản AI</small></span>' +
        '<span style="opacity:.45;font-size:18px;font-weight:700">›</span>' +
      '</a>';

    if (kpiEl && kpiEl.parentNode === mainEl) {
      mainEl.insertBefore(sec, kpiEl);
    } else if (taskEl && taskEl.parentNode === mainEl) {
      mainEl.insertBefore(sec, taskEl.nextSibling);
    } else {
      mainEl.appendChild(sec);
    }
  }

  function loadAll() {
    api('/api/ext/meet/list').then(function(res){
      if (res && res.ok) state.meetings = res.meetings || [];
      if (state.current) {
        loadDetail(state.current.id);
      } else if (state.meetings.length > 0) {
        loadDetail(state.meetings[0].id);
      } else {
        renderPage();
      }
    });
  }

  function loadDetail(id) {
    api('/api/ext/meet/detail?id=' + encodeURIComponent(id)).then(function(res){
      if (res && res.ok) {
        state.current = res.meeting;
        state.myRole = res.my_role || 'viewer';
        state.shares = res.shares || [];
      }
      renderPage();
    });
  }

  function renderPage() {
    var root = document.getElementById('ext-meet-page');
    if (!root) return;

    var listHtml = '';
    for (var i = 0; i < state.meetings.length; i++) {
      var m = state.meetings[i];
      var active = state.current && state.current.id === m.id;
      listHtml +=
        '<div data-mid="' + esc(m.id) + '" class="ext-m-item' + (active ? ' active' : '') + '">' +
          '<div style="font-weight:600;font-size:13.5px;margin-bottom:4px;">' + esc(m.title) + '</div>' +
          '<div style="font-size:11.5px;color:var(--mmut,#5F6B5A);display:flex;justify-content:space-between;">' +
            '<span>' + esc(m.owner_name || m.owner_ma) + '</span>' +
            '<span>' + (m.is_locked ? '🔒 Đã khóa' : (m.my_role === 'owner' ? 'Owner' : 'Chia sẻ')) + '</span>' +
          '</div>' +
        '</div>';
    }
    if (!listHtml) listHtml = '<div style="color:var(--mmut,#5F6B5A);font-size:13px;">Chưa có cuộc họp nào.</div>';

    var detailHtml = '<div style="color:var(--mmut,#5F6B5A);padding:24px;text-align:center;">Chọn hoặc tạo cuộc họp mới để bắt đầu.</div>';
    if (state.current) {
      var c = state.current;
      var isOwner = state.myRole === 'owner';
      var canEdit = !c.is_locked && (isOwner || state.myRole === 'editor');

      var shareNames = [];
      for (var s = 0; s < state.shares.length; s++) {
        shareNames.push(esc(state.shares[s].ten_nv || state.shares[s].ma_nv) + ' (' + state.shares[s].role + ')');
      }

      var audios = [];
      try { audios = JSON.parse(c.audios || '[]'); } catch (e) {}
      if (!Array.isArray(audios)) audios = [];
      if (audios.length === 0 && c.r2_key) {
        audios.push({ id: 'legacy', name: 'audio', size: c.r2_size || 0 });
      }
      var audioHtml = '';
      if (audios.length > 0) {
        for (var ai = 0; ai < audios.length; ai++) {
          var au = audios[ai];
          audioHtml +=
            '<div style="display:flex;align-items:center;gap:8px;background:var(--moff,#F1EFE8);padding:8px 12px;border-radius:10px;margin-bottom:8px;flex-wrap:wrap;">' +
              '<audio controls src="/api/ext/meet/audio?id=' + encodeURIComponent(c.id) + '&aid=' + encodeURIComponent(au.id) + '" style="height:34px;flex:1;min-width:200px;"></audio>' +
              '<span style="font-size:12px;color:var(--mmut,#5F6B5A);">' + esc(au.name || 'audio') + ' (' + fmtSize(au.size) + ')</span>' +
              (canEdit ? '<button class="ext-m-btn pri ext-btn-asr-one" data-aid="' + esc(au.id) + '" style="min-height:32px;padding:0 10px;font-size:12px;">🗣️ Chuyển văn bản</button>' : '') +
              (canEdit ? '<button class="ext-m-btn err ext-btn-del-aud" data-aid="' + esc(au.id) + '" style="min-height:32px;padding:0 10px;font-size:12px;">🗑</button>' : '') +
            '</div>';
        }
      } else {
        audioHtml = '<div style="background:var(--moff,#F1EFE8);border:1px dashed var(--mline,#EAE6DA);padding:10px 12px;border-radius:10px;margin-bottom:12px;font-size:12.5px;color:var(--mmut,#5F6B5A);">Chưa có file ghi âm trên R2. Bạn có thể ghi âm trực tiếp hoặc upload nhiều file âm thanh.</div>';
      }

      var recControls = '';
      if (canEdit) {
        recControls =
          '<div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;align-items:center;">' +
            '<button id="ext-btn-rec" class="ext-m-btn ' + (state.recording ? 'err' : 'pri') + '">' + (state.recording ? '⏹ Dừng &amp; Lưu R2' : '● Ghi âm trực tiếp') + '</button>' +
            (state.recording ? '<span id="ext-rec-timer" class="ext-m-pill warn">● Đang ghi: ' + fmtSec(state.recSec) + '</span>' : '') +
            (state.uploading ? '<span class="ext-m-pill ok">⏳ Đang lưu lên R2...</span>' : '') +
            '<label class="ext-m-btn">⬆ Upload file âm thanh<input id="ext-file-up" type="file" accept="audio/*" style="display:none;"></label>' +
          '</div>' +
          (state.recError ? '<div style="background:var(--merr,#FDE7E7);color:var(--merrt,#B42318);padding:8px 12px;border-radius:8px;font-size:12.5px;margin-bottom:10px;">' + esc(state.recError) + '</div>' : '');
      }

      var tabContent = '';
      if (state.subTab === 'transcript') {
        tabContent =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">' +
            '<span style="font-size:12px;color:var(--mmut,#5F6B5A);">Văn bản cuộc họp (chỉnh sửa trực tiếp):</span>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              (canEdit && c.r2_key ? '<button id="ext-btn-asr" class="ext-m-btn pri">🗣️ Chuyển âm thanh sang văn bản</button>' : '') +
              (canEdit ? '<button id="ext-btn-spell" class="ext-m-btn">🪄 Sửa chính tả AI</button>' : '') +
              (canEdit ? '<button id="ext-btn-save-txt" class="ext-m-btn pri">💾 Lưu</button>' : '') +
            '</div>' +
          '</div>' +
          '<textarea id="ext-meet-transcript" class="ext-m-ta" ' + (canEdit ? '' : 'readonly') + ' style="min-height:200px;">' + esc(c.transcript === '[]' ? '' : c.transcript) + '</textarea>';
      } else if (state.subTab === 'summary') {
        tabContent =
          '<div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px;flex-wrap:wrap;">' +
            (canEdit ? '<button id="ext-btn-ai-sum" class="ext-m-btn">✨ Tóm tắt AI</button>' : '') +
            (canEdit ? '<button id="ext-btn-ai-min" class="ext-m-btn">📄 Soạn biên bản AI</button>' : '') +
            (canEdit ? '<button id="ext-btn-save-sum" class="ext-m-btn pri">💾 Lưu</button>' : '') +
          '</div>' +
          '<label style="font-size:12px;font-weight:600;">Tóm tắt:</label>' +
          '<textarea id="ext-meet-summary" class="ext-m-ta" ' + (canEdit ? '' : 'readonly') + ' style="min-height:86px;margin:4px 0 10px;">' + esc(c.summary) + '</textarea>' +
          '<label style="font-size:12px;font-weight:600;">Biên bản cuộc họp:</label>' +
          '<textarea id="ext-meet-minutes" class="ext-m-ta" ' + (canEdit ? '' : 'readonly') + ' style="min-height:130px;margin-top:4px;">' + esc(c.minutes) + '</textarea>';
      } else {
        tabContent =
          '<div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px;">' +
            (canEdit ? '<button id="ext-btn-ai-act" class="ext-m-btn">✅ Trích xuất Action Items AI</button>' : '') +
            (canEdit ? '<button id="ext-btn-save-act" class="ext-m-btn pri">💾 Lưu</button>' : '') +
          '</div>' +
          '<textarea id="ext-meet-actions" class="ext-m-ta" ' + (canEdit ? '' : 'readonly') + ' style="min-height:180px;font-family:monospace;">' + esc(c.action_items) + '</textarea>';
      }

      detailHtml =
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding-bottom:12px;border-bottom:1px solid var(--mline,#EAE6DA);margin-bottom:12px;flex-wrap:wrap;">' +
          '<div>' +
            '<div style="font-size:17px;font-weight:700;">' + esc(c.title) + '</div>' +
            '<div style="font-size:12.5px;color:var(--mmut,#5F6B5A);margin-top:4px;">Owner: <strong>' + esc(c.owner_name || c.owner_ma) + '</strong> • ' + (c.is_locked ? '<span class="ext-m-pill warn">🔒 Đã khóa</span>' : '<span class="ext-m-pill ok">Đang mở</span>') + '</div>' +
            (shareNames.length ? '<div style="font-size:12px;color:var(--mmut,#5F6B5A);margin-top:4px;">Chia sẻ: ' + shareNames.join(', ') + '</div>' : '') +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            (isOwner ? '<button id="ext-btn-share" class="ext-m-btn">👥 Chia sẻ</button>' : '') +
            (isOwner ? '<button id="ext-btn-owner" class="ext-m-btn">🔄 Đổi Owner</button>' : '') +
            (isOwner ? '<button id="ext-btn-lock" class="ext-m-btn">' + (c.is_locked ? '🔓 Mở khóa' : '🔒 Khóa') + '</button>' : '') +
            (isOwner ? '<button id="ext-btn-del" class="ext-m-btn err">🗑 Xóa</button>' : '') +
          '</div>' +
        '</div>' +
        recControls +
        audioHtml +
        '<div style="display:flex;gap:6px;border-bottom:1px solid var(--mline,#EAE6DA);margin-bottom:12px;">' +
          '<button class="ext-subtab" data-tab="transcript" style="padding:8px 12px;border:none;background:transparent;cursor:pointer;font-weight:600;border-bottom:2px solid ' + (state.subTab === 'transcript' ? 'var(--m,#3F6B35);color:var(--m,#3F6B35)' : 'transparent;color:var(--mmut,#5F6B5A)') + ';">📝 Văn bản</button>' +
          '<button class="ext-subtab" data-tab="summary" style="padding:8px 12px;border:none;background:transparent;cursor:pointer;font-weight:600;border-bottom:2px solid ' + (state.subTab === 'summary' ? 'var(--m,#3F6B35);color:var(--m,#3F6B35)' : 'transparent;color:var(--mmut,#5F6B5A)') + ';">✨ Tóm tắt &amp; Biên bản</button>' +
          '<button class="ext-subtab" data-tab="actions" style="padding:8px 12px;border:none;background:transparent;cursor:pointer;font-weight:600;border-bottom:2px solid ' + (state.subTab === 'actions' ? 'var(--m,#3F6B35);color:var(--m,#3F6B35)' : 'transparent;color:var(--mmut,#5F6B5A)') + ';">✅ Action Items</button>' +
        '</div>' +
        tabContent;
    }

    root.innerHTML =
      '<div class="ext-m-wrap">' +
        '<div class="ext-m-hd">' +
          '<div><h1 style="margin:0;font-size:20px;font-weight:700;">🎙️ Cuộc họp &amp; Chuyển đổi Âm thanh</h1><div style="font-size:12.5px;color:var(--mmut,#5F6B5A);">tinyasr (WASM) + Lưu trữ R2</div></div>' +
          '<a href="/" class="ext-m-btn">← Quay lại App</a>' +
        '</div>' +
        '<div class="ext-m-grid">' +
          '<div class="ext-m-card">' +
            '<button id="ext-btn-new-meet" class="ext-m-btn pri" style="width:100%;justify-content:center;margin-bottom:12px;">+ Tạo cuộc họp mới</button>' +
            listHtml +
          '</div>' +
          '<div class="ext-m-card">' + detailHtml + '</div>' +
        '</div>' +
      '</div>';

    bindEvents();
  }

  function bindEvents() {
    var btnNew = document.getElementById('ext-btn-new-meet');
    if (btnNew) btnNew.onclick = function() {
      var title = prompt('Nhập tên cuộc họp:');
      if (!title) return;
      api('/api/ext/meet/create', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ title: title }) })
        .then(function(r){ if (r && r.ok) { state.current = { id: r.id }; loadAll(); } else alert((r && (r.loi || r.error)) || 'Lỗi tạo cuộc họp'); });
    };

    var items = document.querySelectorAll('.ext-m-item');
    for (var i = 0; i < items.length; i++) {
      items[i].onclick = function(){ loadDetail(this.getAttribute('data-mid')); };
    }

    var tabs = document.querySelectorAll('.ext-subtab');
    for (var j = 0; j < tabs.length; j++) {
      tabs[j].onclick = function(){ state.subTab = this.getAttribute('data-tab'); renderPage(); };
    }

    var btnLock = document.getElementById('ext-btn-lock');
    if (btnLock) btnLock.onclick = function() {
      api('/api/ext/meet/lock', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: state.current.id, locked: !state.current.is_locked }) })
        .then(function(){ loadDetail(state.current.id); });
    };

    var btnDel = document.getElementById('ext-btn-del');
    if (btnDel) btnDel.onclick = function() {
      if (!confirm('Xóa cuộc họp này? (Quản trị viên vẫn có thể xem lại và khôi phục)')) return;
      api('/api/ext/meet/delete', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: state.current.id }) })
        .then(function(){ state.current = null; loadAll(); });
    };

    var btnOwner = document.getElementById('ext-btn-owner');
    if (btnOwner) btnOwner.onclick = function() {
      var ma = prompt('Nhập Mã NV của Owner mới:');
      if (!ma) return;
      api('/api/ext/meet/owner', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: state.current.id, new_owner_ma: ma.trim() }) })
        .then(function(r){ if (r && r.ok) loadDetail(state.current.id); else alert((r && (r.loi || r.error)) || 'Lỗi'); });
    };

    var btnShare = document.getElementById('ext-btn-share');
    if (btnShare) btnShare.onclick = function() {
      var ma = prompt('Nhập Mã NV cần chia sẻ quyền xem:');
      if (!ma) return;
      var isEd = confirm('Cho phép nhân viên này chỉnh sửa? (OK = Editor, Cancel = Chỉ xem)');
      api('/api/ext/meet/share', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: state.current.id, ma_nv: ma.trim(), role: isEd ? 'editor' : 'viewer' }) })
        .then(function(r){ if (r && r.ok) loadDetail(state.current.id); else alert((r && (r.loi || r.error)) || 'Lỗi'); });
    };

    var fileUp = document.getElementById('ext-file-up');
    if (fileUp) fileUp.onchange = function() {
      var f = this.files && this.files[0];
      if (!f) return;
      uploadAudioBlob(f, f.name, 0);
    };

    var btnRec = document.getElementById('ext-btn-rec');
    if (btnRec) btnRec.onclick = toggleRecord;

    var saveTxt = document.getElementById('ext-btn-save-txt');
    if (saveTxt) saveTxt.onclick = function() {
      var v = document.getElementById('ext-meet-transcript').value;
      api('/api/ext/meet/update', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: state.current.id, transcript: v }) })
        .then(function(){ loadDetail(state.current.id); });
    };

    var saveSum = document.getElementById('ext-btn-save-sum');
    if (saveSum) saveSum.onclick = function() {
      var s = document.getElementById('ext-meet-summary').value;
      var m = document.getElementById('ext-meet-minutes').value;
      api('/api/ext/meet/update', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: state.current.id, summary: s, minutes: m }) })
        .then(function(){ loadDetail(state.current.id); });
    };

    var saveAct = document.getElementById('ext-btn-save-act');
    if (saveAct) saveAct.onclick = function() {
      var a = document.getElementById('ext-meet-actions').value;
      api('/api/ext/meet/update', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: state.current.id, action_items: a }) })
        .then(function(){ loadDetail(state.current.id); });
    };

    bindAiBtn('ext-btn-spell', 'spellcheck', 'ext-meet-transcript');
    bindAiBtn('ext-btn-ai-sum', 'summary', 'ext-meet-summary');
    bindAiBtn('ext-btn-ai-min', 'minutes', 'ext-meet-minutes');
    bindAiBtn('ext-btn-ai-act', 'actions', 'ext-meet-actions');

    var btnAsr = document.getElementById('ext-btn-asr');
    if (btnAsr) btnAsr.onclick = function() {
      runTinyAsrFromR2(btnAsr, '');
    };
    var asrOnes = document.querySelectorAll('.ext-btn-asr-one');
    for (var k = 0; k < asrOnes.length; k++) {
      asrOnes[k].onclick = function() {
        runTinyAsrFromR2(this, this.getAttribute('data-aid'));
      };
    }
    var delAuds = document.querySelectorAll('.ext-btn-del-aud');
    for (var d = 0; d < delAuds.length; d++) {
      delAuds[d].onclick = function() {
        var aid = this.getAttribute('data-aid');
        if (!confirm('Xóa file ghi âm này khỏi R2?')) return;
        api('/api/ext/meet/audio/delete', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: state.current.id, aid: aid }) })
          .then(function(r){ if (r && r.ok) loadDetail(state.current.id); else alert((r && (r.loi || r.error)) || 'Lỗi xóa file'); });
      };
    }
  }

  function fetchCachedAsset(file, onStatus) {
    var url = '/api/ext/meet/tinyasr-asset?file=' + encodeURIComponent(file);
    if (!window.caches) {
      return fetch(url, { credentials: 'same-origin' }).then(function(r){
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.arrayBuffer();
      });
    }
    return caches.open('ext-tinyasr-v1').then(function(cache){
      return cache.match(url).then(function(hit){
        if (hit) return hit.arrayBuffer();
        if (onStatus) onStatus('⏳ Đang tải ' + file + '...');
        return fetch(url, { credentials: 'same-origin' }).then(function(r){
          if (!r.ok) throw new Error('HTTP ' + r.status);
          cache.put(url, r.clone());
          return r.arrayBuffer();
        });
      });
    });
  }

  function decodeAudioTo16kMono(buf) {
    var AC = window.AudioContext || window.webkitAudioContext;
    var ctx = new AC();
    return ctx.decodeAudioData(buf).then(function(ab){
      var len = Math.ceil(ab.duration * 16000);
      var off = new OfflineAudioContext(1, len, 16000);
      var src = off.createBufferSource();
      src.buffer = ab;
      src.connect(off.destination);
      src.start(0);
      return off.startRendering();
    }).then(function(rendered){
      try { ctx.close(); } catch (e) {}
      return rendered.getChannelData(0);
    });
  }

  function runTinyAsrFromR2(btn, aid) {
    btn.disabled = true;
    var setSt = function(t){ btn.textContent = t; };
    setSt('⏳ Đang tải tinyasr WASM...');

    var audioUrl = '/api/ext/meet/audio?id=' + encodeURIComponent(state.current.id) + (aid ? '&aid=' + encodeURIComponent(aid) : '');
    Promise.all([
      fetchCachedAsset('tinyasr.wasm', setSt),
      fetchCachedAsset('vi.tzf', setSt),
      fetchCachedAsset('silero_vad.onnx', setSt),
      fetch(audioUrl, { credentials: 'same-origin' }).then(function(r){
        if (!r.ok) throw new Error('Không tải được file audio từ R2');
        return r.arrayBuffer();
      })
    ]).then(function(res){
      setSt('⏳ Đang giải mã âm thanh...');
      var wasmBuf = res[0];
      var modelBuf = res[1];
      var vadBuf = res[2];
      return decodeAudioTo16kMono(res[3]).then(function(pcm){
        setSt('⏳ tinyasr đang nhận diện...');
        return WebAssembly.instantiate(wasmBuf, { env: { now: function(){ return performance.now(); } } }).then(function(inst){
          var ex = inst.instance.exports;
          var mem = function(){ return new Uint8Array(ex.memory.buffer); };
          var mBytes = new Uint8Array(modelBuf);
          var mPtr = ex.tinyasr_alloc(mBytes.length);
          mem().set(mBytes, mPtr);
          var vBytes = new Uint8Array(vadBuf);
          var vPtr = ex.tinyasr_alloc(vBytes.length);
          mem().set(vBytes, vPtr);
          var errPtr = ex.tinyasr_alloc(256);
          var modelsPtr = ex.tinyasr_load(mPtr, mBytes.length, vPtr, vBytes.length, errPtr, 256);
          ex.tinyasr_dealloc(mPtr, mBytes.length);
          ex.tinyasr_dealloc(vPtr, vBytes.length);
          if (!modelsPtr) {
            var eb = mem().subarray(errPtr, errPtr + 256);
            var ez = eb.indexOf(0);
            var emsg = new TextDecoder().decode(ez >= 0 ? eb.subarray(0, ez) : eb);
            ex.tinyasr_dealloc(errPtr, 256);
            throw new Error(emsg || 'Không khởi tạo được model tinyasr vi.tzf');
          }

          var langBytes = new TextEncoder().encode('vi\0');
          var langPtr = ex.tinyasr_alloc(langBytes.length);
          mem().set(langBytes, langPtr);
          var filePtr = ex.tinyasr_file_new(modelsPtr, langPtr, 1, errPtr, 256);
          ex.tinyasr_dealloc(langPtr, langBytes.length);
          ex.tinyasr_dealloc(errPtr, 256);
          if (!filePtr) throw new Error('Không tạo được phiên nhận diện tinyasr');

          var parts = [];
          var readCStr = function(ptr) {
            if (!ptr) return '';
            var u8 = mem();
            var end = ptr;
            while (u8[end] !== 0) end++;
            return new TextDecoder().decode(u8.subarray(ptr, end));
          };
          var drain = function() {
            var r;
            while ((r = ex.tinyasr_file_next(filePtr))) {
              var raw = readCStr(r);
              try {
                var words = JSON.parse(raw);
                if (Array.isArray(words)) {
                  for (var wi = 0; wi < words.length; wi++) {
                    var w = words[wi];
                    parts.push(typeof w === 'string' ? w : (w.text || w.word || ''));
                  }
                }
              } catch (e) {
                if (raw) parts.push(raw);
              }
            }
          };

          var chunkSamples = 80000;
          for (var off = 0; off < pcm.length; off += chunkSamples) {
            var end = Math.min(pcm.length, off + chunkSamples);
            var n = end - off;
            var pPtr = ex.tinyasr_alloc(n * 4);
            new Float32Array(ex.memory.buffer, pPtr, n).set(pcm.subarray(off, end));
            ex.tinyasr_file_push(filePtr, pPtr, n);
            ex.tinyasr_dealloc(pPtr, n * 4);
            drain();
          }

          ex.tinyasr_file_finish(filePtr);
          drain();
          ex.tinyasr_file_free(filePtr);

          var text = parts.join(' ').trim();
          if (!text) throw new Error('Không nhận diện được lời nói trong file âm thanh.');
          return api('/api/ext/meet/update', {
            method: 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({ id: state.current.id, transcript: text })
          }).then(function(){
            btn.disabled = false;
            btn.textContent = '🗣️ Chuyển âm thanh sang văn bản';
            loadDetail(state.current.id);
          });
        });
      });
    }).catch(function(err){
      btn.disabled = false;
      btn.textContent = '🗣️ Chuyển âm thanh sang văn bản';
      alert('Lỗi tinyasr: ' + (err && err.message ? err.message : err));
    });
  }

  function bindAiBtn(btnId, task, targetId) {
    var b = document.getElementById(btnId);
    if (!b) return;
    b.onclick = function() {
      var srcText = (state.current && state.current.transcript && state.current.transcript !== '[]') ? state.current.transcript : '';
      if (!srcText && document.getElementById('ext-meet-transcript')) srcText = document.getElementById('ext-meet-transcript').value;
      if (!srcText) { alert('Chưa có văn bản gốc để AI xử lý.'); return; }
      b.disabled = true;
      api('/api/ext/meet/ai', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: state.current.id, task: task, text: srcText }) })
        .then(function(r){
          b.disabled = false;
          if (r && r.ok) {
            var el = document.getElementById(targetId);
            if (el) el.value = r.result;
          } else alert((r && (r.loi || r.error)) || 'Lỗi AI');
        });
    };
  }

  function uploadAudioBlob(blob, name, dur) {
    if (!blob || !blob.size) {
      state.recError = 'Dữ liệu ghi âm rỗng (0 bytes), không thể lưu R2.';
      renderPage();
      return;
    }
    state.uploading = true;
    state.recError = '';
    renderPage();
    fetch('/api/ext/meet/upload?id=' + encodeURIComponent(state.current.id) + '&name=' + encodeURIComponent(name || 'record.webm') + '&duration=' + (dur || 0), {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': blob.type || 'audio/webm' },
      body: blob
    }).then(function(r){
      return r.json().catch(function(){ return { ok: false, error: 'HTTP ' + r.status }; });
    }).then(function(res){
      state.uploading = false;
      if (res && res.ok) {
        loadDetail(state.current.id);
      } else {
        state.recError = 'Lỗi lưu R2: ' + ((res && (res.loi || res.error)) || 'Không xác định');
        renderPage();
      }
    }).catch(function(err){
      state.uploading = false;
      state.recError = 'Lỗi mạng khi lưu R2: ' + (err && err.message ? err.message : err);
      renderPage();
    });
  }

  function toggleRecord() {
    if (state.recording && state.mediaRec) {
      if (state.recTimer) { clearInterval(state.recTimer); state.recTimer = null; }
      state.recording = false;
      try { state.mediaRec.stop(); } catch (e) { state.recError = 'Lỗi dừng ghi âm: ' + e.message; renderPage(); }
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      state.recError = 'Trình duyệt không hỗ trợ ghi âm (cần HTTPS).';
      renderPage();
      return;
    }
    state.recError = '';
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream){
      state.recChunks = [];
      state.recStart = Date.now();
      state.recSec = 0;
      var mr = new MediaRecorder(stream);
      state.mediaRec = mr;
      state.recording = true;
      mr.ondataavailable = function(e){ if (e.data && e.data.size > 0) state.recChunks.push(e.data); };
      mr.onstop = function() {
        stream.getTracks().forEach(function(t){ t.stop(); });
        var blob = new Blob(state.recChunks, { type: mr.mimeType || 'audio/webm' });
        var dur = Math.round((Date.now() - state.recStart) / 1000);
        uploadAudioBlob(blob, 'record.webm', dur);
      };
      mr.start(1000);
      state.recTimer = setInterval(function(){
        state.recSec = Math.round((Date.now() - state.recStart) / 1000);
        var el = document.getElementById('ext-rec-timer');
        if (el) el.textContent = '● Đang ghi: ' + fmtSec(state.recSec);
      }, 500);
      renderPage();
    }).catch(function(err){
      state.recError = 'Không thể mở micro: ' + (err && err.message ? err.message : err);
      renderPage();
    });
  }

  function init() {
    injectStyle();
    if (isMeetPage) {
      loadAll();
    } else {
      mountToolsSection();
      var appEl = document.getElementById('app');
      if (appEl && window.MutationObserver) {
        var mo = new MutationObserver(function(mutations) {
          var internalOnly = mutations && mutations.length && mutations.every(function(m) {
            var t = m.target;
            return t && t.nodeType === 1 && t.closest && (
              t.closest('#ext-tools-sec') || t.closest('#ext-hs-box') || t.closest('#ext-hs-hist-box') || t.closest('#sheet')
            );
          });
          if (internalOnly) return;
          mountToolsSection();
        });
        mo.observe(appEl, { childList: true, subtree: true });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
`;
