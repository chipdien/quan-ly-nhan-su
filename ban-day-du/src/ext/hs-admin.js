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
    '.ext-sec{margin-bottom:16px}',
    '.ext-sec-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}',
    '.ext-sec-hd h3{margin:0;font-size:16px}',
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
    '.ext-type{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700;margin-left:6px}',
    '.ext-t-hs{background:#E0F2FE;color:#0369A1}',
    '.ext-t-hv{background:#EDE9FE;color:#5B21B6}',
    '.ext-t-gt{background:#FFEDD5;color:#9A3412}',
    '.ext-doc-files{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}',
    '.ext-doc-chip{display:inline-flex;align-items:center;gap:7px;padding:5px 10px;border-radius:10px;border:1px solid var(--line,#cbd5e1);background:var(--card,#fff);font-size:12.5px;text-decoration:none;color:inherit}',
    '.ext-doc-chip:hover{border-color:var(--pri,#2F7D4F)}',
    '.ext-doc-thumb{width:40px;height:40px;object-fit:cover;border-radius:6px;border:1px solid var(--line,#e2e8f0)}',
    '.ext-ver{font-size:12px;color:var(--muted,#64748b);font-weight:600;margin-left:8px}',
    '.ext-flt{display:flex;gap:8px;flex-wrap:wrap;align-items:center}',
    '.ext-flt input,.ext-flt select{padding:6px 10px;border-radius:10px;border:1px solid var(--line,#cbd5e1);font:inherit;font-size:13px;background:var(--card,#fff);color:inherit}',
    '.ext-err{padding:10px 12px;border-radius:10px;background:#FEE2E2;color:#991B1B;font-size:13px}',
    '.ext-ok{padding:10px 12px;border-radius:10px;background:#DCFCE7;color:#166534;font-size:13px}'
  ].join('\n');
  document.head.appendChild(style);

  var state = { tab: 'cho', q: '', act: '', showSens: false, count: 0, allowed: false, approvedAny: false, ver: '', r2Busy: false, r2Stop: false, r2Log: [], r2BackupBusy: false, r2BackupMsg: '', r2BackupErr: '', r2Backups: null, largeSyncBusy: false, largeTimer: null, kpiPerm: { tab: 'tk', q: '', uid: '', ctx: null, items: [], editUser: null, msg: '', err: '' }, tramPin: { list: null, lastPin: null, msg: '', err: '', busy: false } };

  function updateBrandVer() {
    var v = (window.QTT_SV && window.QTT_SV.ext_v) || state.ver;
    if (!v) return;
    var sub = document.getElementById('brSub');
    if (sub && sub.textContent) {
      var cur = sub.textContent;
      if (cur.indexOf('bản ') >= 0) sub.textContent = cur.replace(/bản\s+\S+/, 'bản ' + v);
      else if (cur.indexOf(v) < 0) sub.textContent = cur + ' · ' + v;
    }
    var mver = document.getElementById('ext-hs-ver');
    if (mver) mver.textContent = 'Phiên bản ' + v;
  }

  function typePillHtml(loai, ch) {
    var m = ch && ch._meta;
    if (loai === 'giay_to' || (m && m.loai === 'giay_to')) {
      return '<span class="ext-type ext-t-gt">' + esc('Giấy tờ' + (m && m.loai_gt ? ' · ' + m.loai_gt : '')) + '</span>';
    }
    if (loai === 'hoc_van' || (m && m.loai === 'hoc_van')) {
      var txt = 'Học vấn';
      if (m && m.op === 'them') txt = 'Học vấn · Thêm mới';
      else if (m && m.ma_dong) txt = 'Học vấn · Sửa ' + m.ma_dong;
      return '<span class="ext-type ext-t-hv">' + esc(txt) + '</span>';
    }
    return '<span class="ext-type ext-t-hs">Hồ sơ</span>';
  }

  function docFilesHtml(ch) {
    var m = ch && ch._meta;
    if (!m || m.loai !== 'giay_to' || !m.files || !m.files.length) return '';
    return '<div class="ext-doc-files">' + m.files.map(function (f) {
      var url = '/api/ext/hs-doc-file?id=' + encodeURIComponent(f.id);
      var role = f.vai_tro === 'mat_truoc' ? 'Mặt trước: ' : (f.vai_tro === 'mat_sau' ? 'Mặt sau: ' : '');
      var isImg = /^image\//i.test(f.mime || '');
      var thumb = isImg ? '<img class="ext-doc-thumb" src="' + url + '" alt="">' : '<span style="font-size:18px">📄</span>';
      return '<a class="ext-doc-chip" href="' + url + '" target="_blank" rel="noopener">' + thumb +
        '<span><b>' + esc(role + (f.ten || 'file')) + '</b><br><span class="ext-req-meta">' + fmtBytes(f.size) + ' · Bấm để xem</span></span></a>';
    }).join('') + '</div>';
  }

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
      if (j.ver) state.ver = j.ver;
      updateBrandVer();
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

  function fmtBytes(b) {
    var n = Number(b) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }

  function renderR2Section(host) {
    host.innerHTML = '<div class="ext-req-meta">Đang kiểm tra trạng thái lưu trữ R2…</div>';
    api('/api/ext/r2-status').then(function (j) {
      if (!document.getElementById('ext-r2-sec') || location.hash !== '#ext-caidat') return;
      if (!j || !j.ok) {
        host.innerHTML = '<div class="ext-err">' + esc((j && j.loi) || 'Chỉ Quản trị hệ thống mới xem được mục này.') + '</div>';
        return;
      }
      var st = j.stats || { items: [], total_d1_n: 0, total_r2_n: 0, total_d1_b: 0, total_r2_b: 0 };
      var h = '';
      if (!j.r2_enabled) {
        h += '<div class="ext-err" style="margin-bottom:12px">Chưa phát hiện binding <b>R2</b> (<code>env.R2</code>) trên Worker. Hãy kiểm tra cấu hình <code>r2_buckets</code> trong <code>wrangler.jsonc</code> và tạo bucket trên Cloudflare.</div>';
      } else {
        h += '<div class="ext-ok" style="margin-bottom:12px">Binding <b>R2</b> đã sẵn sàng. Các file mới (kho hồ sơ, ảnh đại diện, văn bản) sẽ lưu trực tiếp lên R2; dữ liệu cũ trong D1 vẫn đọc được và có thể chuyển sang R2 bên dưới.</div>';
      }
      h += '<div class="ext-sec-hd"><div><h3>Thống kê file đính kèm (D1 vs R2)</h3>' +
        '<div class="ext-req-meta">Còn trên D1: <b>' + st.total_d1_n + '</b> mục (~' + fmtBytes(st.total_d1_b) + ') · Đã trên R2: <b>' + st.total_r2_n + '</b> mục (' + fmtBytes(st.total_r2_b) + ')</div></div>' +
        (j.r2_enabled ? '<div style="display:flex;gap:8px;align-items:center">' +
          '<button type="button" class="btn btn-sm" id="ext-r2-refresh"' + (state.r2Busy ? ' disabled' : '') + '>Làm mới</button>' +
          (state.r2Busy
            ? '<button type="button" class="btn btn-sm" id="ext-r2-stop">Dừng</button>'
            : '<button type="button" class="btn btn-sm btn-primary" id="ext-r2-go"' + (st.total_d1_n ? '' : ' disabled') + '>' + (st.total_d1_n ? 'Chuyển toàn bộ sang R2' : 'Đã chuyển hết sang R2') + '</button>') +
        '</div>' : '') +
        '</div>' +
        '<table class="ext-tbl"><thead><tr><th>Loại dữ liệu</th><th>Còn trên D1</th><th>Đã trên R2</th><th>Dung lượng D1</th><th>Dung lượng R2</th><th>Thao tác</th></tr></thead><tbody>' +
        (st.items || []).map(function (it) {
          return '<tr><td><b>' + esc(it.label) + '</b></td>' +
            '<td>' + it.d1_n + '</td>' +
            '<td>' + it.r2_n + '</td>' +
            '<td>' + fmtBytes(it.d1_b) + '</td>' +
            '<td>' + fmtBytes(it.r2_b) + '</td>' +
            '<td>' + (j.r2_enabled && it.d1_n > 0 ? '<button type="button" class="btn btn-sm" data-r2-kind="' + esc(it.key) + '"' + (state.r2Busy ? ' disabled' : '') + '>Chuyển nhóm này</button>' : '<span class="ext-req-meta">' + (it.d1_n ? 'Chờ R2' : 'Xong') + '</span>') + '</td></tr>';
        }).join('') +
        '</tbody></table>' +
        (state.r2Log.length ? '<div style="margin-top:12px;padding:10px 12px;background:var(--paper,#fbfcf9);border:1px solid var(--line,#e2e8f0);border-radius:10px;font-size:12.5px;max-height:180px;overflow:auto">' + state.r2Log.map(function (ln) { return '<div>' + esc(ln) + '</div>'; }).join('') + '</div>' : '');

      if (j.r2_enabled) {
        h += '<div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line,#e2e8f0)">' +
          '<div class="ext-sec-hd"><div><h3>Sao lưu cơ sở dữ liệu (D1 → R2)</h3>' +
            '<div class="ext-req-meta">Tạo bản sao lưu toàn bộ bảng dữ liệu D1 (nhân sự, chấm công, KPI, cấu hình...) dưới dạng file JSON nén gzip (.json.gz) lưu trên Cloudflare R2.</div></div>' +
            '<button type="button" class="btn btn-primary" id="ext-r2-backup-btn"' + (state.r2BackupBusy ? ' disabled' : '') + '>' + (state.r2BackupBusy ? 'Đang sao lưu…' : 'Sao lưu CSDL lên R2') + '</button>' +
          '</div>';
        if (state.r2BackupErr) h += '<div class="ext-err" style="margin-bottom:10px">' + esc(state.r2BackupErr) + '</div>';
        if (state.r2BackupMsg) h += '<div class="ext-ok" style="margin-bottom:10px">' + esc(state.r2BackupMsg) + '</div>';
        if (state.r2Backups && state.r2Backups.length) {
          h += '<table class="ext-tbl"><thead><tr><th>Bản sao lưu trên R2</th><th>Dung lượng</th><th>Thời gian</th><th></th></tr></thead><tbody>' +
            state.r2Backups.map(function (b) {
              var dl = '/api/ext/r2-backup-dl?key=' + encodeURIComponent(b.key);
              return '<tr><td><code>' + esc(b.name) + '</code></td><td>' + fmtBytes(b.size) + '</td><td>' + esc(fmtTs(b.uploaded)) + '</td>' +
                '<td><a class="btn btn-sm" href="' + dl + '" target="_blank" rel="noopener">Tải về</a></td></tr>';
            }).join('') +
            '</tbody></table>';
        } else {
          h += '<div class="ext-req-meta">Chưa có bản sao lưu nào trên R2.</div>';
        }
        h += '</div>';
      }

      host.innerHTML = h;

      var rf = document.getElementById('ext-r2-refresh');
      if (rf) rf.onclick = function () { renderR2Section(host); };
      var stp = document.getElementById('ext-r2-stop');
      if (stp) stp.onclick = function () { state.r2Stop = true; };
      var go = document.getElementById('ext-r2-go');
      if (go) go.onclick = function () { runR2Migrate(host, 'all'); };
      host.querySelectorAll('[data-r2-kind]').forEach(function (b) {
        b.onclick = function () { runR2Migrate(host, b.getAttribute('data-r2-kind')); };
      });
      var bkBtn = document.getElementById('ext-r2-backup-btn');
      if (bkBtn) {
        bkBtn.onclick = function () {
          if (state.r2BackupBusy) return;
          state.r2BackupBusy = true;
          state.r2BackupErr = '';
          state.r2BackupMsg = '';
          renderR2Section(host);
          api('/api/ext/r2-backup', {}).then(function (res) {
            state.r2BackupBusy = false;
            if (!res || !res.ok) {
              state.r2BackupErr = (res && (res.error || res.loi)) || 'Sao lưu thất bại.';
            } else {
              state.r2BackupMsg = 'Đã sao lưu thành công: ' + res.key + ' (' + res.table_count + ' bảng, ' + res.total_rows + ' dòng, ' + fmtBytes(res.size) + ').';
              state.r2Backups = null;
            }
            renderR2Section(host);
          }).catch(function (e) {
            state.r2BackupBusy = false;
            state.r2BackupErr = 'Lỗi kết nối: ' + (e && e.message || e);
            renderR2Section(host);
          });
        };
      }
      if (j.r2_enabled && state.r2Backups === null) {
        state.r2Backups = [];
        api('/api/ext/r2-backups').then(function (br) {
          if (br && br.ok) {
            state.r2Backups = br.items || [];
            if (document.getElementById('ext-r2-sec') && location.hash === '#ext-caidat') renderR2Section(host);
          }
        });
      }
    });
  }

  function runR2Migrate(host, loai) {
    if (state.r2Busy) return;
    state.r2Busy = true;
    state.r2Stop = false;
    state.r2Log.unshift('Bắt đầu chuyển (' + loai + ')…');
    renderR2Section(host);

    function step() {
      if (state.r2Stop) {
        state.r2Busy = false;
        state.r2Log.unshift('Đã tạm dừng theo yêu cầu.');
        renderR2Section(host);
        return;
      }
      api('/api/ext/r2-migrate', { loai: loai, limit: 10 }).then(function (res) {
        if (!res || !res.ok) {
          state.r2Busy = false;
          state.r2Log.unshift('Lỗi: ' + ((res && res.loi) || 'Không chuyển được.'));
          renderR2Section(host);
          return;
        }
        if (res.errors && res.errors.length) {
          res.errors.forEach(function (e) { state.r2Log.unshift('Lỗi item: ' + e); });
        }
        if (res.moved > 0) {
          state.r2Log.unshift('Đã chuyển ' + res.moved + ' mục (' + fmtBytes(res.bytes) + ').');
          if (state.r2Log.length > 30) state.r2Log.length = 30;
          setTimeout(step, 80);
          return;
        }
        state.r2Busy = false;
        state.r2Log.unshift('Hoàn tất chuyển dữ liệu (' + loai + ').');
        renderR2Section(host);
      }).catch(function (e) {
        state.r2Busy = false;
        state.r2Log.unshift('Lỗi kết nối: ' + (e && e.message || e));
        renderR2Section(host);
      });
    }
    step();
  }

  function renderExtSettingsPage() {
    if (location.hash !== '#ext-caidat') return;
    var pg = document.getElementById('page');
    if (!pg) return;
    var nav = document.getElementById('nav');
    if (nav) {
      nav.querySelectorAll('.nav-item.active').forEach(function (el) {
        el.classList.remove('active');
        el.removeAttribute('aria-current');
      });
      var extNav = document.getElementById('ext-nav-caidat');
      if (extNav) {
        extNav.classList.add('active');
        extNav.setAttribute('aria-current', 'page');
      }
    }
    var crumb = document.getElementById('crumb');
    if (crumb) crumb.innerHTML = 'Cài đặt hệ thống <i>/</i> <b>Cài đặt mở rộng</b>';
    var br = document.getElementById('brName');
    document.title = 'Cài đặt mở rộng · ' + ((br && br.textContent) || 'Quản lý nhân sự');

    pg.innerHTML = '<div class="page-head"><div><h1>Cài đặt mở rộng</h1><p>Các thiết lập bổ sung của hệ thống (khóa thiết bị chấm công, lưu trữ Cloudflare R2, phân quyền KPI và mã PIN kích hoạt máy trạm).</p></div></div>' +
      '<div class="card card-pad ext-sec"><h2 style="margin:0 0 8px;font-size:18px">Bảo mật chấm công: Khóa thiết bị & Sinh trắc học (WebAuthn)</h2><div id="ext-dev-sec"></div></div>' +
      '<div class="card card-pad ext-sec"><h2 style="margin:0 0 8px;font-size:18px">Lưu trữ file trên Cloudflare R2</h2><div id="ext-r2-sec"></div></div>' +
      '<div class="card card-pad ext-sec"><h2 style="margin:0 0 8px;font-size:18px">Mã PIN kích hoạt máy trạm (/tram)</h2><div id="ext-tram-pin-sec"></div></div>' +
      '<div class="card card-pad ext-sec"><h2 style="margin:0 0 8px;font-size:18px">Phân quyền quản lý KPI</h2><div id="ext-kpi-perm-sec"></div></div>';
    var sec = document.getElementById('ext-r2-sec');
    if (sec) renderR2Section(sec);
    var tpSec = document.getElementById('ext-tram-pin-sec');
    if (tpSec) renderTramPinSection(tpSec);
    var kpSec = document.getElementById('ext-kpi-perm-sec');
    if (kpSec) renderKpiPermSection(kpSec);
    window.scrollTo(0, 0);
  }

  function renderTramPinSection(host) {
    var tp = state.tramPin;
    function draw() {
      var now = Date.now();
      var h = '<p class="ext-req-meta" style="margin-top:0">Tạo mã PIN 6 số dùng <b>1 lần duy nhất</b> để nhân viên tại chi nhánh tự kích hoạt màn hình Mã QR chấm công tại <code>/tram</code> mà không cần mật khẩu quản trị.</p>';
      h += '<div class="ext-flt" style="margin-bottom:12px">' +
        '<input id="tp-cn" placeholder="Tên chi nhánh / địa điểm (VD: CN Cầu Giấy)" style="min-width:240px">' +
        '<select id="tp-ttl">' +
          '<option value="1">Hiệu lực 1 giờ</option>' +
          '<option value="4">Hiệu lực 4 giờ</option>' +
          '<option value="24" selected>Hiệu lực 24 giờ</option>' +
          '<option value="168">Hiệu lực 7 ngày</option>' +
        '</select>' +
        '<button type="button" class="btn btn-primary" id="tp-create"' + (tp.busy ? ' disabled' : '') + '>' + (tp.busy ? 'Đang tạo…' : 'Tạo mã PIN 1 lần') + '</button>' +
      '</div>';

      if (tp.err) h += '<div class="ext-err" style="margin-bottom:10px">' + esc(tp.err) + '</div>';
      if (tp.lastPin) {
        h += '<div class="ext-ok" style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
          '<div>Mã PIN kích hoạt 1 lần' + (tp.lastPin.chi_nhanh ? ' (' + esc(tp.lastPin.chi_nhanh) + ')' : '') + ': <b style="font-size:20px;letter-spacing:3px;margin:0 6px">' + esc(tp.lastPin.pin) + '</b>' +
          '<div style="font-size:12px;opacity:.85">Hết hạn lúc: ' + esc(fmtTs(tp.lastPin.het_han_at)) + ' · Chỉ hiện 1 lần, hãy copy gửi ngay cho chi nhánh.</div></div>' +
          '<button type="button" class="btn btn-sm" id="tp-copy">Copy mã & hướng dẫn</button>' +
        '</div>';
      } else if (tp.msg) {
        h += '<div class="ext-ok" style="margin-bottom:10px">' + esc(tp.msg) + '</div>';
      }

      if (tp.list && tp.list.length) {
        h += '<table class="ext-tbl"><thead><tr><th>Chi nhánh / Địa điểm</th><th>Mã</th><th>Người tạo</th><th>Hết hạn</th><th>Trạng thái</th><th></th></tr></thead><tbody>' +
          tp.list.map(function (it) {
            var stHtml = '';
            if (it.dung_at) stHtml = '<span class="ext-pill ext-p-duyet">Đã dùng (' + esc(fmtTs(it.dung_at)) + ')</span>';
            else if (it.het_han_at <= now) stHtml = '<span class="ext-pill ext-p-huy">Hết hạn</span>';
            else stHtml = '<span class="ext-pill ext-p-cho">Chờ dùng</span>';
            var canRev = !it.dung_at && it.het_han_at > now;
            return '<tr>' +
              '<td><b>' + esc(it.chi_nhanh || '–') + '</b></td>' +
              '<td><code>' + esc(it.pin_hint) + '</code></td>' +
              '<td>' + esc(it.tao_boi) + '</td>' +
              '<td>' + esc(fmtTs(it.het_han_at)) + '</td>' +
              '<td>' + stHtml + '</td>' +
              '<td>' + (canRev ? '<button type="button" class="btn btn-sm" data-tp-rev="' + esc(it.id) + '">Hủy</button>' : '') + '</td>' +
            '</tr>';
          }).join('') +
          '</tbody></table>';
      } else if (tp.list) {
        h += '<div class="ext-req-meta">Chưa có mã PIN kích hoạt trạm nào được tạo.</div>';
      }

      host.innerHTML = h;

      var cr = document.getElementById('tp-create');
      if (cr) {
        cr.onclick = function () {
          tp.busy = true; tp.err = ''; tp.msg = '';
          var cn = document.getElementById('tp-cn');
          var ttl = document.getElementById('tp-ttl');
          draw();
          api('/api/ext/tram-pin/create', {
            chi_nhanh: cn ? cn.value : '',
            ttl_hours: ttl ? Number(ttl.value || 24) : 24
          }).then(function (r) {
            tp.busy = false;
            if (!r || !r.ok) { tp.err = (r && (r.error || r.loi)) || 'Không tạo được mã PIN.'; draw(); return; }
            tp.lastPin = r;
            renderTramPinSection(host);
          }).catch(function () { tp.busy = false; tp.err = 'Lỗi kết nối.'; draw(); });
        };
      }
      var cp = document.getElementById('tp-copy');
      if (cp && tp.lastPin) {
        cp.onclick = function () {
          var txt = 'Truy cập ' + location.origin + '/tram và nhập mã PIN kích hoạt 1 lần: ' + tp.lastPin.pin + (tp.lastPin.chi_nhanh ? ' (' + tp.lastPin.chi_nhanh + ')' : '');
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt).then(function () { cp.textContent = 'Đã copy!'; });
          } else {
            prompt('Copy hướng dẫn:', txt);
          }
        };
      }
      host.querySelectorAll('[data-tp-rev]').forEach(function (b) {
        b.onclick = function () {
          api('/api/ext/tram-pin/revoke', { id: b.getAttribute('data-tp-rev') }).then(function () {
            tp.lastPin = null;
            tp.msg = 'Đã hủy mã PIN.';
            renderTramPinSection(host);
          });
        };
      });
    }

    if (tp.list === null) host.innerHTML = '<div class="ext-req-meta">Đang tải danh sách mã PIN…</div>';
    api('/api/ext/tram-pins').then(function (r) {
      if (!document.getElementById('ext-tram-pin-sec') || location.hash !== '#ext-caidat') return;
      if (!r || !r.ok) {
        host.innerHTML = '<div class="ext-req-meta">' + esc((r && (r.error || r.loi)) || 'Chỉ quản trị viên mới quản lý được mã PIN máy trạm.') + '</div>';
        return;
      }
      tp.list = r.items || [];
      draw();
    });
  }

  function globalUnitId() {
    var sel = document.getElementById('unitSel');
    if (sel && sel.value && sel.value !== 'all') return sel.value;
    return '';
  }

  function drawKpiPermSection(host) {
    var kp = state.kpiPerm;
    var ctx = kp.ctx;
    if (!ctx || !ctx.ok) {
      host.innerHTML = '<div class="ext-err">' + esc((ctx && ctx.error) || 'Không tải được cấu hình phân quyền KPI.') + '</div>';
      return;
    }
    if (!ctx.sys) {
      host.innerHTML = '<div class="ext-req-meta">Chỉ Quản trị viên hệ thống (sys) mới được thiết lập phân quyền KPI.</div>';
      return;
    }

    var defs = ctx.perm_defs || [];
    var pq = ctx.pq || { roles: [], users: [] };
    var roles = (pq.roles || []).filter(function (r) { return !r.sys; });
    var users = pq.users || [];
    var roleNameMap = {};
    (pq.roles || []).forEach(function (r) { roleNameMap[r.id] = r.ten || r.id; });

    var savedMap = {};
    (kp.items || []).forEach(function (p) {
      savedMap[p.doi_tuong_loai + ':' + p.doi_tuong_id] = p.quyen || {};
    });

    function effUserPerms(u) {
      var uOv = savedMap['user:' + u.id];
      if (uOv) return { isCustom: true, quyen: uOv };
      var rOv = savedMap['role:' + u.role];
      return { isCustom: false, quyen: rOv || {} };
    }

    function permChips(q) {
      var list = defs.filter(function (d) { return !!q[d.key]; });
      if (!list.length) return '<span class="tag tag-mute">Chưa cấp quyền KPI</span>';
      return list.map(function (d) {
        return '<span class="tag tag-info" style="margin:2px 4px 2px 0">' + esc(d.label) + '</span>';
      }).join('');
    }

    var uCur = null;
    (ctx.units || []).forEach(function (x) { if (x.uid === kp.uid) uCur = x; });
    var unitNote = uCur ? ('Đơn vị đang thiết lập: <b>' + esc(uCur.ten) + '</b>') : '';

    var h =
      '<div class="notice" style="margin-bottom:14px"><div>' +
        '<b>Nguyên tắc phân quyền KPI:</b> Quản trị viên hệ thống mặc định có toàn quyền. ' +
        'Quyền theo <b>Tài khoản</b> sẽ ghi đè quyền theo <b>Vai trò</b>; phạm vi Đơn vị & Phòng ban vẫn tự động kế thừa từ mục Phân quyền tài khoản gốc.' +
        (unitNote ? '<div style="margin-top:4px">' + unitNote + '</div>' : '') +
      '</div></div>';

    if (kp.err) h += '<div class="ext-err" style="margin-bottom:10px">' + esc(kp.err) + '</div>';
    if (kp.msg) h += '<div class="ext-ok" style="margin-bottom:10px">' + esc(kp.msg) + '</div>';

    h +=
      '<div class="pq-tabs" role="tablist" style="margin-bottom:14px">' +
        '<button type="button" role="tab" aria-selected="' + (kp.tab === 'tk') + '" class="' + (kp.tab === 'tk' ? 'on' : '') + '" data-kp-tab="tk">' +
          '<span class="tx"><b>Tài khoản <i>' + users.length + '</i></b><small>Xem quyền hiệu lực và chỉnh riêng cho từng tài khoản</small></span>' +
        '</button>' +
        '<button type="button" role="tab" aria-selected="' + (kp.tab === 'vt') + '" class="' + (kp.tab === 'vt' ? 'on' : '') + '" data-kp-tab="vt">' +
          '<span class="tx"><b>Vai trò và quyền <i>' + roles.length + '</i></b><small>Thiết lập bộ quyền KPI mặc định cho từng vai trò</small></span>' +
        '</button>' +
      '</div>';

    if (kp.tab === 'tk') {
      if (kp.editUser) {
        var eu = kp.editUser;
        var ef = effUserPerms(eu);
        var chks = defs.map(function (d) {
          return '<label style="display:flex;align-items:center;gap:8px;padding:6px 10px;border:1px solid var(--line,#e2e8f0);border-radius:10px;background:var(--card,#fff);cursor:pointer">' +
            '<input type="checkbox" class="kp-u-chk" data-key="' + esc(d.key) + '"' + (ef.quyen[d.key] ? ' checked' : '') + '>' +
            '<span style="font-size:13px;font-weight:600">' + esc(d.label) + '</span>' +
          '</label>';
        }).join('');
        h +=
          '<div class="ext-req" style="margin-bottom:14px;border-color:var(--pri,#2F7D4F)">' +
            '<div class="ext-req-hd">' +
              '<div><b>Chỉnh quyền KPI riêng: ' + esc(eu.name || eu.user) + (eu.nv ? ' (' + esc(eu.nv) + ')' : '') + '</b>' +
              '<div class="ext-req-meta">Vai trò gốc: ' + esc(roleNameMap[eu.role] || eu.role || '–') + ' · ' + (ef.isCustom ? 'Đang dùng thiết lập riêng' : 'Đang kế thừa theo vai trò') + '</div></div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-top:8px">' + chks + '</div>' +
            '<div class="ext-acts">' +
              '<button type="button" class="btn btn-sm" id="kp-u-cancel">Đóng</button>' +
              (ef.isCustom ? '<button type="button" class="btn btn-sm" id="kp-u-reset">Về theo vai trò</button>' : '') +
              '<button type="button" class="btn btn-sm btn-primary" id="kp-u-save">Lưu quyền riêng</button>' +
            '</div>' +
          '</div>';
      }

      var qStr = String(kp.q || '').toLowerCase().trim();
      var filtUsers = users.filter(function (u) {
        if (!qStr) return true;
        var hay = ((u.name || '') + ' ' + (u.user || '') + ' ' + (u.nv || '') + ' ' + (roleNameMap[u.role] || u.role || '')).toLowerCase();
        return hay.indexOf(qStr) >= 0;
      });

      function userSubLine(u) {
        var sub = u.nv || u.user || '';
        if (u.nv && u.user && u.nv !== u.user) sub = u.user + ' · ' + u.nv;
        return sub ? '<div class="ext-req-meta">' + esc(sub) + '</div>' : '';
      }

      h +=
        '<div class="ext-flt" style="margin-bottom:10px">' +
          '<input id="kp-u-q" placeholder="Tìm tên tài khoản, mã NV, vai trò…" value="' + esc(kp.q || '') + '" style="min-width:260px">' +
        '</div>' +
        '<table class="ext-tbl"><thead><tr><th>Tài khoản</th><th>Vai trò</th><th>Quyền KPI hiệu lực</th><th>Nguồn</th><th></th></tr></thead><tbody>' +
        (filtUsers.map(function (u) {
          var dispName = u.name || u.user || u.nv;
          var isSysRole = false;
          (pq.roles || []).forEach(function (r) { if (r.id === u.role && r.sys) isSysRole = true; });
          if (isSysRole) {
            return '<tr><td><b>' + esc(dispName) + '</b>' + userSubLine(u) + '</td>' +
              '<td>' + esc(roleNameMap[u.role] || u.role) + '</td>' +
              '<td><span class="tag tag-ok">Toàn quyền KPI</span></td>' +
              '<td><span class="ext-req-meta">Quản trị hệ thống</span></td><td></td></tr>';
          }
          var ef = effUserPerms(u);
          return '<tr>' +
            '<td><b>' + esc(dispName) + '</b>' + userSubLine(u) + '</td>' +
            '<td>' + esc(roleNameMap[u.role] || u.role || '–') + '</td>' +
            '<td>' + permChips(ef.quyen) + '</td>' +
            '<td>' + (ef.isCustom ? '<span class="tag tag-warn">Chỉnh riêng</span>' : '<span class="ext-req-meta">Theo vai trò</span>') + '</td>' +
            '<td><button type="button" class="btn btn-sm" data-kp-uedit="' + esc(u.id) + '">Chỉnh quyền</button></td>' +
          '</tr>';
        }).join('') || '<tr><td colspan="5" style="color:var(--muted)">Không có tài khoản nào phù hợp.</td></tr>') +
        '</tbody></table>';
    } else {
      var ths = defs.map(function (d) { return '<th style="text-align:center">' + esc(d.label) + '</th>'; }).join('');
      var rRows = roles.map(function (r) {
        var q = savedMap['role:' + r.id] || {};
        var cells = defs.map(function (d) {
          return '<td style="text-align:center"><input type="checkbox" class="kp-r-chk" data-rid="' + esc(r.id) + '" data-key="' + esc(d.key) + '"' + (q[d.key] ? ' checked' : '') + '></td>';
        }).join('');
        return '<tr><td><b>' + esc(r.ten || r.id) + '</b></td>' + cells +
          '<td><button type="button" class="btn btn-sm btn-primary kp-r-save" data-rid="' + esc(r.id) + '">Lưu</button></td></tr>';
      }).join('') || '<tr><td colspan="' + (defs.length + 2) + '">Chưa có vai trò tùy chỉnh nào.</td></tr>';

      h += '<table class="ext-tbl"><thead><tr><th>Vai trò</th>' + ths + '<th></th></tr></thead><tbody>' + rRows + '</tbody></table>';
    }

    host.innerHTML = h;

    host.querySelectorAll('[data-kp-tab]').forEach(function (b) {
      b.onclick = function () {
        kp.tab = b.getAttribute('data-kp-tab');
        kp.err = ''; kp.msg = '';
        drawKpiPermSection(host);
      };
    });

    var qInp = document.getElementById('kp-u-q');
    if (qInp) {
      qInp.oninput = function () {
        kp.q = qInp.value;
        drawKpiPermSection(host);
        var nextQ = document.getElementById('kp-u-q');
        if (nextQ) { nextQ.focus(); nextQ.setSelectionRange(nextQ.value.length, nextQ.value.length); }
      };
    }

    host.querySelectorAll('[data-kp-uedit]').forEach(function (b) {
      b.onclick = function () {
        var uid2 = b.getAttribute('data-kp-uedit');
        for (var i = 0; i < users.length; i++) {
          if (users[i].id === uid2) { kp.editUser = users[i]; break; }
        }
        kp.err = ''; kp.msg = '';
        drawKpiPermSection(host);
      };
    });

    var uCancel = document.getElementById('kp-u-cancel');
    if (uCancel) uCancel.onclick = function () { kp.editUser = null; drawKpiPermSection(host); };

    var uReset = document.getElementById('kp-u-reset');
    if (uReset && kp.editUser) {
      uReset.onclick = function () {
        api('/api/ext/kpi/perms', {
          uid: kp.uid, doi_tuong_loai: 'user', doi_tuong_id: kp.editUser.id, reset: true
        }).then(function (r) {
          if (!r || !r.ok) { kp.err = (r && r.error) || 'Không đặt lại được.'; kp.msg = ''; drawKpiPermSection(host); return; }
          kp.err = ''; kp.msg = 'Đã đưa tài khoản ' + kp.editUser.user + ' về quyền mặc định theo vai trò.';
          kp.editUser = null;
          renderKpiPermSection(host);
        });
      };
    }

    var uSave = document.getElementById('kp-u-save');
    if (uSave && kp.editUser) {
      uSave.onclick = function () {
        var quyen = {};
        host.querySelectorAll('.kp-u-chk').forEach(function (c) { quyen[c.getAttribute('data-key')] = !!c.checked; });
        api('/api/ext/kpi/perms', {
          uid: kp.uid, doi_tuong_loai: 'user', doi_tuong_id: kp.editUser.id, quyen: quyen
        }).then(function (r) {
          if (!r || !r.ok) { kp.err = (r && r.error) || 'Lưu thất bại.'; kp.msg = ''; drawKpiPermSection(host); return; }
          kp.err = ''; kp.msg = 'Đã lưu quyền KPI riêng cho tài khoản ' + kp.editUser.user + '.';
          kp.editUser = null;
          renderKpiPermSection(host);
        });
      };
    }

    host.querySelectorAll('.kp-r-save').forEach(function (btn) {
      btn.onclick = function () {
        var rid = btn.getAttribute('data-rid');
        var quyen = {};
        host.querySelectorAll('.kp-r-chk[data-rid="' + rid + '"]').forEach(function (c) {
          quyen[c.getAttribute('data-key')] = !!c.checked;
        });
        api('/api/ext/kpi/perms', {
          uid: kp.uid, doi_tuong_loai: 'role', doi_tuong_id: rid, quyen: quyen
        }).then(function (r) {
          if (!r || !r.ok) { kp.err = (r && r.error) || 'Lưu thất bại.'; kp.msg = ''; drawKpiPermSection(host); return; }
          kp.err = ''; kp.msg = 'Đã lưu quyền KPI cho vai trò ' + (roleNameMap[rid] || rid) + '.';
          renderKpiPermSection(host);
        });
      };
    });
  }

  function renderKpiPermSection(host) {
    var kp = state.kpiPerm;
    var gUid = globalUnitId();
    var q = gUid ? ('?uid=' + encodeURIComponent(gUid)) : '';
    host.innerHTML = '<div class="ext-req-meta">Đang tải phân quyền KPI…</div>';
    api('/api/ext/kpi/context' + q).then(function (ctx) {
      kp.ctx = ctx;
      kp.uid = (ctx && ctx.uid) || gUid || '';
      if (!ctx || !ctx.ok || !ctx.sys || !kp.uid) {
        drawKpiPermSection(host);
        return;
      }
      api('/api/ext/kpi/perms?uid=' + encodeURIComponent(kp.uid)).then(function (pr) {
        kp.items = (pr && pr.ok && pr.items) || [];
        if (document.getElementById('ext-kpi-perm-sec') && location.hash === '#ext-caidat') {
          drawKpiPermSection(host);
        }
      });
    });
  }

  function ensureExtNav() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    var caidatBtn = nav.querySelector('[data-go="caidat"]');
    if (!caidatBtn) return;
    var existing = document.getElementById('ext-nav-caidat');
    if (!existing) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ext-nav-caidat';
      btn.className = 'nav-item' + (location.hash === '#ext-caidat' ? ' active' : '');
      if (location.hash === '#ext-caidat') btn.setAttribute('aria-current', 'page');
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg><span>Cài đặt mở rộng</span>';
      btn.onclick = function (e) {
        e.preventDefault();
        document.body.classList.remove('nav-open');
        if (location.hash !== '#ext-caidat') location.hash = '#ext-caidat';
        else renderExtSettingsPage();
      };
      caidatBtn.parentNode.insertBefore(btn, caidatBtn.nextSibling);
    } else if (location.hash === '#ext-caidat') {
      nav.querySelectorAll('.nav-item.active').forEach(function (el) {
        if (el !== existing) { el.classList.remove('active'); el.removeAttribute('aria-current'); }
      });
      existing.classList.add('active');
      existing.setAttribute('aria-current', 'page');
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
      if (j.ver) state.ver = j.ver;
      updateBrandVer();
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
            var keys = Object.keys(ch || {}).filter(function (k) { return k !== '_meta'; });
            return '<div class="ext-req" data-yc="' + esc(r.id) + '">' +
              '<div class="ext-req-hd"><div><b>' + esc(r.ten || r.ma) + '</b> <span class="ext-req-meta">(' + esc(r.ma) + (r.pb ? ' · ' + esc(r.pb) : '') + (r.cty ? ' · ' + esc(r.cty) : '') + ')</span>' + typePillHtml(r.loai, ch) +
              '<div class="ext-req-meta">Gửi lúc ' + esc(fmtTs(r.tao)) + '</div></div>' + pillHtml(r.trang_thai) + '</div>' +
              (r.ghi_chu ? '<div style="font-size:13px;margin-bottom:6px"><b>Ghi chú nhân viên:</b> ' + esc(r.ghi_chu) + '</div>' : '') +
              '<table class="ext-tbl"><thead><tr><th>Trường thông tin</th><th>Hiện tại</th><th>Đề xuất mới</th></tr></thead><tbody>' +
              keys.map(function (k) {
                var c = ch[k] || {};
                return '<tr><td><b>' + esc(c.label || k) + '</b></td><td class="ext-old">' + esc(c.old === '' || c.old == null ? '(trống)' : c.old) + '</td><td class="ext-new">' + esc(c.new === '' || c.new == null ? '(bỏ trống)' : c.new) + '</td></tr>';
              }).join('') +
              '</tbody></table>' +
              docFilesHtml(ch) +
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
            var keys = Object.keys(ch).filter(function (k) { return k !== '_meta'; });
            return '<div class="ext-req">' +
              '<div class="ext-req-hd"><div><b>' + esc(it.ten || it.ma) + '</b> <span class="ext-req-meta">(' + esc(it.ma) + (it.pb ? ' · ' + esc(it.pb) : '') + ')</span>' + typePillHtml(it.loai, ch) +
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
    var v = (window.QTT_SV && window.QTT_SV.ext_v) || state.ver;
    ov.innerHTML = '<div id="ext-hs-dlg" role="dialog" aria-modal="true">' +
      '<div id="ext-hs-hd"><div><h3>Phê duyệt & Lịch sử thay đổi hồ sơ nhân viên</h3><span class="ext-ver" id="ext-hs-ver">' + (v ? 'Phiên bản ' + esc(v) : '') + '</span></div><button type="button" class="btn btn-sm" id="ext-hs-close">Đóng</button></div>' +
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

  function readLargeKhoFromIdb() {
    return new Promise(function (resolve) {
      if (!window.indexedDB) { resolve([]); return; }
      try {
        var rq = indexedDB.open('qtt-nhan-su-chinh-thuc-kho', 1);
        rq.onupgradeneeded = function () {
          try {
            var db = rq.result;
            if (!db.objectStoreNames.contains('files')) {
              var st = db.createObjectStore('files', { keyPath: 'id' });
              st.createIndex('u', 'u');
            }
          } catch (e) { }
        };
        rq.onerror = function () { resolve([]); };
        rq.onsuccess = function () {
          var db = rq.result;
          try {
            if (!db.objectStoreNames.contains('files')) { db.close(); resolve([]); return; }
            var tx = db.transaction('files', 'readonly');
            var gr = tx.objectStore('files').getAll();
            gr.onsuccess = function () {
              var all = gr.result || [];
              db.close();
              resolve(all.filter(function (f) {
                return f && (f.kho === 'hoso' || f.kho === 'hd') && f.blob && (f.size || f.blob.size || 0) > 1200000 && (f.size || f.blob.size || 0) <= 10485760;
              }));
            };
            gr.onerror = function () { db.close(); resolve([]); };
          } catch (e) { try { db.close(); } catch (x) { } resolve([]); }
        };
      } catch (e) { resolve([]); }
    });
  }

  function blobToB64(blob) {
    return new Promise(function (resolve) {
      try {
        var rd = new FileReader();
        rd.onload = function () { resolve(String(rd.result || '').split(',')[1] || ''); };
        rd.onerror = function () { resolve(''); };
        rd.readAsDataURL(blob);
      } catch (e) { resolve(''); }
    });
  }

  function syncLargeKhoFiles() {
    if (state.largeSyncBusy) return;
    state.largeSyncBusy = true;
    readLargeKhoFromIdb().then(function (recs) {
      if (!recs.length) { state.largeSyncBusy = false; return; }
      return api('/api/ext/kho-large-ids').then(function (j) {
        if (!j || !j.ok || !j.r2_enabled) { state.largeSyncBusy = false; return; }
        var have = {};
        (j.ids || []).forEach(function (id) { have[id] = 1; });
        var todo = recs.filter(function (f) { return !have[f.id]; });
        if (!todo.length) { state.largeSyncBusy = false; return; }
        var uploaded = 0;
        var chain = Promise.resolve();
        todo.forEach(function (f) {
          chain = chain.then(function () {
            return blobToB64(f.blob).then(function (b64) {
              if (!b64) return;
              return api('/api/qt/kho-file', {
                id: f.id,
                ma: f.nv,
                kho: f.kho,
                ref: f.ref || '',
                ten: f.name || 'file',
                loai: f.type || '',
                data: b64
              }).then(function (res) {
                if (res && res.ok) uploaded++;
              });
            });
          });
        });
        return chain.then(function () {
          state.largeSyncBusy = false;
          if (uploaded > 0 && location.hash === '#ext-caidat') {
            var sec = document.getElementById('ext-r2-sec');
            if (sec) renderR2Section(sec);
          }
        });
      });
    }).catch(function () {
      state.largeSyncBusy = false;
    });
  }

  function scheduleLargeSync(ms) {
    if (state.largeTimer) clearTimeout(state.largeTimer);
    state.largeTimer = setTimeout(function () {
      state.largeTimer = null;
      syncLargeKhoFiles();
    }, ms || 2500);
  }

  function decorateKhoModal() {
    var khB = document.getElementById('khB');
    if (!khB) return;
    var grid = khB.querySelector('.kho-grid');
    if (!grid || grid.getAttribute('data-ext-hl')) return;
    var ma = state.lastKhoMa || '';
    if (!ma) return;
    grid.setAttribute('data-ext-hl', '1');
    api('/api/ext/hs-kho-status?ma=' + encodeURIComponent(ma)).then(function (j) {
      if (!j || !j.ok || !j.map) return;
      var cards = khB.querySelectorAll('.kf[data-f]');
      cards.forEach(function (card) {
        var fid = card.getAttribute('data-f');
        if (!(fid in j.map)) return;
        var b = card.querySelector('.kf-b');
        if (!b || b.querySelector('.ext-hl-tag')) return;
        var isActive = j.map[fid] === 1;
        var tag = document.createElement('div');
        tag.className = 'ext-hl-tag';
        tag.style.margin = '2px 0';
        tag.innerHTML = isActive
          ? '<span class="ext-pill ext-p-duyet">Đang hiệu lực</span>'
          : '<span class="ext-pill ext-p-huy">Bản cũ</span>';
        var acts = b.querySelector('.kf-a');
        if (acts) b.insertBefore(tag, acts);
        else b.appendChild(tag);
        if (!isActive) card.style.opacity = '0.72';
      });
    });
  }

  function init() {
    updateBrandVer();
    ensureExtNav();
    var navEl = document.getElementById('nav');
    if (navEl && window.MutationObserver) {
      new MutationObserver(function () {
        ensureExtNav();
      }).observe(navEl, { childList: true });
    }
    var pgEl = document.getElementById('page');
    if (pgEl && window.MutationObserver) {
      new MutationObserver(function () {
        if (location.hash === '#ext-caidat' && !document.getElementById('ext-r2-sec')) {
          setTimeout(renderExtSettingsPage, 0);
        }
      }).observe(pgEl, { childList: true });
    }
    window.addEventListener('hashchange', function () {
      document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-act="kho"]') : null;
      if (btn) state.lastKhoMa = btn.getAttribute('data-id') || '';
    }, true);
    if (document.body && window.MutationObserver) {
      new MutationObserver(function () {
        if (document.getElementById('khB')) decorateKhoModal();
      }).observe(document.body, { childList: true, subtree: true });
    }
    if (location.hash === '#ext-caidat') setTimeout(renderExtSettingsPage, 0);
      else ensureExtNav();
    });
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.tagName === 'INPUT' && t.type === 'file') scheduleLargeSync(2500);
      if (t && t.id === 'unitSel' && location.hash === '#ext-caidat') {
        state.kpiPerm.editUser = null;
        state.kpiPerm.msg = '';
        state.kpiPerm.err = '';
        var kpSec = document.getElementById('ext-kpi-perm-sec');
        if (kpSec) renderKpiPermSection(kpSec);
      }
    }, true);
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-act="kho"]') : null;
      if (btn) state.lastKhoMa = btn.getAttribute('data-id') || '';
    }, true);
    if (document.body && window.MutationObserver) {
      new MutationObserver(function () {
        if (document.getElementById('khB')) decorateKhoModal();
      }).observe(document.body, { childList: true, subtree: true });
    }
    if (location.hash === '#ext-caidat') setTimeout(renderExtSettingsPage, 0);
    if (!document.querySelector('.top-tools')) return;
    refreshCount();
    scheduleLargeSync(2500);
    setInterval(function () {
      if (document.visibilityState === 'visible') {
        refreshCount();
        syncLargeKhoFiles();
      }
    }, 60000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();`;
