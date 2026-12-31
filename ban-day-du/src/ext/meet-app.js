export const EXT_MEET_APP_JS = String.raw`
(function(){
  if (window.__extMeetAppLoaded) return;
  window.__extMeetAppLoaded = true;

  var state = {
    meetings: [],
    current: null,
    myRole: 'viewer',
    shares: [],
    employees: [],
    subTab: 'transcript',
    recording: false,
    mediaRec: null,
    recChunks: [],
    recStart: 0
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
    return (b / 1048576).toFixed(2) + ' MB';
  }

  function injectLauncher() {
    if (document.getElementById('ext-meet-fab')) return;
    var btn = document.createElement('button');
    btn.id = 'ext-meet-fab';
    btn.textContent = '🎙️ Cuộc họp';
    btn.style.cssText = 'position:fixed;right:18px;bottom:76px;z-index:9990;background:#2563eb;color:#fff;border:none;border-radius:999px;padding:10px 16px;font-weight:600;font-size:13px;box-shadow:0 4px 14px rgba(37,99,235,0.35);cursor:pointer;';
    btn.onclick = openMeetModal;
    document.body.appendChild(btn);
  }

  function ensureModal() {
    var ov = document.getElementById('ext-meet-overlay');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'ext-meet-overlay';
    ov.style.cssText = 'display:none;position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.55);padding:16px;overflow:auto;';
    ov.innerHTML =
      '<div style="max-width:1080px;margin:0 auto;background:#fff;color:#0f172a;border-radius:12px;border:1px solid #e2e8f0;padding:18px;box-shadow:0 20px 40px rgba(0,0,0,0.2);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:12px;border-bottom:1px solid #e2e8f0;margin-bottom:14px;">' +
          '<div><strong style="font-size:16px;">🎙️ Cuộc họp &amp; Chuyển đổi Âm thanh (tinyasr WASM + R2)</strong></div>' +
          '<button id="ext-meet-close" style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:5px 10px;cursor:pointer;font-weight:600;">✕ Đóng</button>' +
        '</div>' +
        '<div id="ext-meet-body">Đang tải...</div>' +
      '</div>';
    document.body.appendChild(ov);
    document.getElementById('ext-meet-close').onclick = function(){ ov.style.display = 'none'; };
    return ov;
  }

  function openMeetModal() {
    var ov = ensureModal();
    ov.style.display = 'block';
    loadAll();
  }

  function loadAll() {
    Promise.all([
      api('/api/ext/meet/list'),
      api('/api/ext/meet/employees')
    ]).then(function(res){
      if (res[0] && res[0].ok) state.meetings = res[0].meetings || [];
      if (res[1] && res[1].ok) state.employees = res[1].employees || [];
      if (state.current) {
        loadDetail(state.current.id);
      } else if (state.meetings.length > 0) {
        loadDetail(state.meetings[0].id);
      } else {
        render();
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
      render();
    });
  }

  function render() {
    var body = document.getElementById('ext-meet-body');
    if (!body) return;

    var listHtml = '';
    for (var i = 0; i < state.meetings.length; i++) {
      var m = state.meetings[i];
      var active = state.current && state.current.id === m.id;
      listHtml +=
        '<div data-mid="' + esc(m.id) + '" class="ext-m-item" style="padding:10px;border-radius:8px;border:1px solid ' + (active ? '#2563eb' : '#e2e8f0') + ';background:' + (active ? '#eff6ff' : '#f8fafc') + ';margin-bottom:8px;cursor:pointer;">' +
          '<div style="font-weight:600;font-size:13px;margin-bottom:3px;">' + esc(m.title) + '</div>' +
          '<div style="font-size:11px;color:#64748b;display:flex;justify-content:space-between;">' +
            '<span>' + esc(m.owner_name || m.owner_ma) + '</span>' +
            '<span>' + (m.is_locked ? '🔒 Đã khóa' : (m.my_role === 'owner' ? 'Owner' : 'Chia sẻ')) + '</span>' +
          '</div>' +
        '</div>';
    }
    if (!listHtml) listHtml = '<div style="color:#64748b;font-size:12.5px;">Chưa có cuộc họp nào.</div>';

    var detailHtml = '<div style="color:#64748b;padding:20px;text-align:center;">Chọn hoặc tạo cuộc họp mới để bắt đầu.</div>';
    if (state.current) {
      var c = state.current;
      var isOwner = state.myRole === 'owner';
      var canEdit = !c.is_locked && (isOwner || state.myRole === 'editor');

      var shareNames = [];
      for (var s = 0; s < state.shares.length; s++) {
        shareNames.push(esc(state.shares[s].ten_nv || state.shares[s].ma_nv) + ' (' + state.shares[s].role + ')');
      }

      var audioHtml = c.r2_key
        ? '<div style="display:flex;align-items:center;gap:10px;background:#f1f5f9;padding:8px 12px;border-radius:8px;margin-bottom:12px;flex-wrap:wrap;">' +
            '<audio controls src="/api/ext/meet/audio?id=' + encodeURIComponent(c.id) + '" style="height:34px;flex:1;min-width:220px;"></audio>' +
            '<span style="font-size:11.5px;color:#475569;">R2: ' + fmtSize(c.r2_size) + '</span>' +
          '</div>'
        : '<div style="background:#f8fafc;border:1px dashed #cbd5e1;padding:10px;border-radius:8px;margin-bottom:12px;font-size:12.5px;color:#64748b;">Chưa có file ghi âm trên R2. Bạn có thể ghi âm trực tiếp hoặc upload file âm thanh.</div>';

      var recBtnText = state.recording ? '⏹ Dừng &amp; Lưu R2' : '● Ghi âm trực tiếp';
      var recBtnBg = state.recording ? '#ef4444' : '#2563eb';

      var tabContent = '';
      if (state.subTab === 'transcript') {
        tabContent =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">' +
            '<span style="font-size:12px;color:#64748b;">Văn bản từ tinyasr (WASM) / chỉnh sửa trực tiếp:</span>' +
            '<div style="display:flex;gap:6px;">' +
              (canEdit ? '<button id="ext-btn-spell" style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:4px 9px;font-size:12px;cursor:pointer;">🪄 Sửa chính tả AI</button>' : '') +
              (canEdit ? '<button id="ext-btn-save-txt" style="border:none;background:#2563eb;color:#fff;border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer;font-weight:600;">💾 Lưu</button>' : '') +
            '</div>' +
          '</div>' +
          '<textarea id="ext-meet-transcript" ' + (canEdit ? '' : 'readonly') + ' style="width:100%;min-height:180px;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;line-height:1.6;">' + esc(c.transcript === '[]' ? '' : c.transcript) + '</textarea>';
      } else if (state.subTab === 'summary') {
        tabContent =
          '<div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px;">' +
            (canEdit ? '<button id="ext-btn-ai-sum" style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:4px 9px;font-size:12px;cursor:pointer;">✨ Tóm tắt AI</button>' : '') +
            (canEdit ? '<button id="ext-btn-ai-min" style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:4px 9px;font-size:12px;cursor:pointer;">📄 Soạn biên bản AI</button>' : '') +
            (canEdit ? '<button id="ext-btn-save-sum" style="border:none;background:#2563eb;color:#fff;border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer;font-weight:600;">💾 Lưu</button>' : '') +
          '</div>' +
          '<label style="font-size:12px;font-weight:600;">Tóm tắt:</label>' +
          '<textarea id="ext-meet-summary" ' + (canEdit ? '' : 'readonly') + ' style="width:100%;min-height:80px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;margin:4px 0 10px;">' + esc(c.summary) + '</textarea>' +
          '<label style="font-size:12px;font-weight:600;">Biên bản cuộc họp:</label>' +
          '<textarea id="ext-meet-minutes" ' + (canEdit ? '' : 'readonly') + ' style="width:100%;min-height:110px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;margin-top:4px;">' + esc(c.minutes) + '</textarea>';
      } else {
        tabContent =
          '<div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px;">' +
            (canEdit ? '<button id="ext-btn-ai-act" style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:4px 9px;font-size:12px;cursor:pointer;">✅ Trích xuất Action Items AI</button>' : '') +
            (canEdit ? '<button id="ext-btn-save-act" style="border:none;background:#2563eb;color:#fff;border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer;font-weight:600;">💾 Lưu</button>' : '') +
          '</div>' +
          '<textarea id="ext-meet-actions" ' + (canEdit ? '' : 'readonly') + ' style="width:100%;min-height:170px;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;font-family:monospace;">' + esc(c.action_items) + '</textarea>';
      }

      detailHtml =
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;margin-bottom:12px;flex-wrap:wrap;">' +
          '<div>' +
            '<div style="font-size:16px;font-weight:700;">' + esc(c.title) + '</div>' +
            '<div style="font-size:12px;color:#64748b;margin-top:3px;">Owner: <strong>' + esc(c.owner_name || c.owner_ma) + '</strong> • ' + (c.is_locked ? '<span style="color:#b45309;font-weight:600;">🔒 Đã khóa</span>' : '<span style="color:#15803d;font-weight:600;">Đang mở</span>') + '</div>' +
            (shareNames.length ? '<div style="font-size:11.5px;color:#475569;margin-top:3px;">Chia sẻ: ' + shareNames.join(', ') + '</div>' : '') +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            (isOwner ? '<button id="ext-btn-share" style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:5px 9px;font-size:12px;cursor:pointer;">👥 Chia sẻ</button>' : '') +
            (isOwner ? '<button id="ext-btn-owner" style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:5px 9px;font-size:12px;cursor:pointer;">🔄 Đổi Owner</button>' : '') +
            (isOwner ? '<button id="ext-btn-lock" style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:5px 9px;font-size:12px;cursor:pointer;">' + (c.is_locked ? '🔓 Mở khóa' : '🔒 Khóa') + '</button>' : '') +
            (isOwner ? '<button id="ext-btn-del" style="border:1px solid #fecaca;background:#fef2f2;color:#b91c1c;border-radius:6px;padding:5px 9px;font-size:12px;cursor:pointer;">🗑 Xóa</button>' : '') +
          '</div>' +
        '</div>' +
        (canEdit ? '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;">' +
          '<button id="ext-btn-rec" style="border:none;background:' + recBtnBg + ';color:#fff;border-radius:6px;padding:6px 12px;font-size:12.5px;font-weight:600;cursor:pointer;">' + recBtnText + '</button>' +
          '<label style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:6px 12px;font-size:12.5px;font-weight:600;cursor:pointer;">⬆ Upload file âm thanh<input id="ext-file-up" type="file" accept="audio/*" style="display:none;"></label>' +
        '</div>' : '') +
        audioHtml +
        '<div style="display:flex;gap:6px;border-bottom:1px solid #e2e8f0;margin-bottom:10px;">' +
          '<button class="ext-subtab" data-tab="transcript" style="padding:6px 10px;border:none;background:transparent;cursor:pointer;font-weight:600;border-bottom:2px solid ' + (state.subTab === 'transcript' ? '#2563eb;color:#2563eb' : 'transparent;color:#64748b') + ';">📝 Văn bản</button>' +
          '<button class="ext-subtab" data-tab="summary" style="padding:6px 10px;border:none;background:transparent;cursor:pointer;font-weight:600;border-bottom:2px solid ' + (state.subTab === 'summary' ? '#2563eb;color:#2563eb' : 'transparent;color:#64748b') + ';">✨ Tóm tắt &amp; Biên bản</button>' +
          '<button class="ext-subtab" data-tab="actions" style="padding:6px 10px;border:none;background:transparent;cursor:pointer;font-weight:600;border-bottom:2px solid ' + (state.subTab === 'actions' ? '#2563eb;color:#2563eb' : 'transparent;color:#64748b') + ';">✅ Action Items</button>' +
        '</div>' +
        tabContent;
    }

    body.innerHTML =
      '<div style="display:grid;grid-template-columns:260px 1fr;gap:14px;">' +
        '<div>' +
          '<button id="ext-btn-new-meet" style="width:100%;margin-bottom:10px;border:none;background:#2563eb;color:#fff;border-radius:8px;padding:8px 12px;font-weight:600;cursor:pointer;">+ Tạo cuộc họp mới</button>' +
          listHtml +
        '</div>' +
        '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:14px;">' + detailHtml + '</div>' +
      '</div>';

    bindEvents();
  }

  function bindEvents() {
    var btnNew = document.getElementById('ext-btn-new-meet');
    if (btnNew) btnNew.onclick = function() {
      var title = prompt('Nhập tên cuộc họp:');
      if (!title) return;
      api('/api/ext/meet/create', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ title: title }) })
        .then(function(r){ if (r && r.ok) { state.current = { id: r.id }; loadAll(); } });
    };

    var items = document.querySelectorAll('.ext-m-item');
    for (var i = 0; i < items.length; i++) {
      items[i].onclick = function(){ loadDetail(this.getAttribute('data-mid')); };
    }

    var tabs = document.querySelectorAll('.ext-subtab');
    for (var j = 0; j < tabs.length; j++) {
      tabs[j].onclick = function(){ state.subTab = this.getAttribute('data-tab'); render(); };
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
        .then(function(r){ if (r && r.ok) loadDetail(state.current.id); else alert(r.error || 'Lỗi'); });
    };

    var btnShare = document.getElementById('ext-btn-share');
    if (btnShare) btnShare.onclick = function() {
      var ma = prompt('Nhập Mã NV cần chia sẻ quyền xem:');
      if (!ma) return;
      var isEd = confirm('Cho phép nhân viên này chỉnh sửa? (OK = Editor, Cancel = Chỉ xem)');
      api('/api/ext/meet/share', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ id: state.current.id, ma_nv: ma.trim(), role: isEd ? 'editor' : 'viewer' }) })
        .then(function(r){ if (r && r.ok) loadDetail(state.current.id); else alert(r.error || 'Lỗi'); });
    };

    var fileUp = document.getElementById('ext-file-up');
    if (fileUp) fileUp.onchange = function() {
      var f = this.files && this.files[0];
      if (!f) return;
      fetch('/api/ext/meet/upload?id=' + encodeURIComponent(state.current.id) + '&name=' + encodeURIComponent(f.name), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': f.type || 'audio/webm' },
        body: f
      }).then(function(r){ return r.json(); }).then(function(res){
        if (res && res.ok) loadDetail(state.current.id);
        else alert((res && res.error) || 'Upload thất bại');
      });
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
          } else alert((r && r.error) || 'Lỗi AI');
        });
    };
  }

  function toggleRecord() {
    if (state.recording && state.mediaRec) {
      state.mediaRec.stop();
      state.recording = false;
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Trình duyệt không hỗ trợ ghi âm.');
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream){
      state.recChunks = [];
      state.recStart = Date.now();
      var mr = new MediaRecorder(stream);
      state.mediaRec = mr;
      state.recording = true;
      mr.ondataavailable = function(e){ if (e.data && e.data.size > 0) state.recChunks.push(e.data); };
      mr.onstop = function() {
        stream.getTracks().forEach(function(t){ t.stop(); });
        var blob = new Blob(state.recChunks, { type: 'audio/webm' });
        var dur = Math.round((Date.now() - state.recStart) / 1000);
        fetch('/api/ext/meet/upload?id=' + encodeURIComponent(state.current.id) + '&name=record.webm&duration=' + dur, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'audio/webm' },
          body: blob
        }).then(function(r){ return r.json(); }).then(function(){ loadDetail(state.current.id); });
      };
      mr.start();
      render();
    }).catch(function(err){
      alert('Không thể mở micro: ' + (err && err.message ? err.message : err));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectLauncher);
  } else {
    injectLauncher();
  }
})();
`;
