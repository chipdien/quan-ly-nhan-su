export const EXT_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extHsAppLoaded) return;
  window.__extHsAppLoaded = true;

  var style = document.createElement('style');
  style.textContent = [
    '.ext-hs-wrap{display:flex;flex-direction:column;gap:12px;margin-top:14px}',
    '.ext-hs-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
    '.ext-hs-badge{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:700}',
    '.ext-st-cho{background:#FEF3C7;color:#92400E}',
    '.ext-st-duyet{background:#DCFCE7;color:#166534}',
    '.ext-st-tuchoi{background:#FEE2E2;color:#991B1B}',
    '.ext-st-huy{background:#F1F5F9;color:#475569}',
    '.ext-diff{display:flex;flex-direction:column;gap:8px;margin-top:10px}',
    '.ext-diff-it{padding:9px 11px;border-radius:12px;background:rgba(148,163,184,.08);font-size:13.5px;line-height:1.45}',
    '.ext-diff-it b{display:block;font-size:12.5px;color:var(--mmut,var(--text-muted,#64748b));margin-bottom:2px}',
    '.ext-diff-old{text-decoration:line-through;opacity:.7;margin-right:6px}',
    '.ext-diff-new{font-weight:700;color:var(--m,#2F7D4F)}',
    '.ext-fgrp{margin-top:12px;padding-top:10px;border-top:1px solid var(--mline,rgba(0,0,0,.08))}',
    '.ext-fgrp:first-child{margin-top:0;padding-top:0;border-top:0}',
    '.ext-fgrp h4{margin:0 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.03em;color:var(--mmut,var(--text-muted,#64748b))}',
    '.ext-fld{margin-bottom:10px}',
    '.ext-fld label{display:block;font-size:13px;font-weight:600;margin-bottom:4px}',
    '.ext-fld small{display:block;font-size:12px;color:var(--mmut,var(--text-muted,#64748b));margin-top:3px}',
    '.ext-fld input,.ext-fld select,.ext-fld textarea{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);color:inherit;font:inherit;font-size:15px}',
    '.ext-hist-it{padding:11px 0;border-top:1px solid var(--mline,rgba(0,0,0,.08))}',
    '.ext-hist-it:first-child{padding-top:0;border-top:0}',
    '.ext-hist-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px}',
    '.ext-hist-meta{font-size:12.5px;color:var(--mmut,var(--text-muted,#64748b))}',
    '.ext-hs-err{margin-top:10px;padding:10px 12px;border-radius:12px;background:#FEE2E2;color:#991B1B;font-size:13.5px}',
    '.ext-hs-ok{margin-top:10px;padding:10px 12px;border-radius:12px;background:#DCFCE7;color:#166534;font-size:13.5px}'
  ].join('\n');
  document.head.appendChild(style);

  var state = { data: null, rev: 0, at: 0, loading: false, timer: null };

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

  function stClass(st) {
    if (st === 'Chờ duyệt' || st === 'gui') return 'ext-st-cho';
    if (st === 'Đã duyệt' || st === 'duyet') return 'ext-st-duyet';
    if (st === 'Từ chối' || st === 'tu_choi') return 'ext-st-tuchoi';
    return 'ext-st-huy';
  }

  function actLabel(a) {
    return { gui: 'Gửi yêu cầu', duyet: 'Đã duyệt', tu_choi: 'Từ chối', huy: 'Đã hủy' }[a] || a;
  }

  function apiJson(url, body) {
    var opt = { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opt.headers['content-type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return fetch(url, opt).then(function (r) {
      return r.json().catch(function () { return { ok: false, loi: 'Lỗi phản hồi máy chủ (' + r.status + ').' }; });
    });
  }

  function diffHtml(changes) {
    var keys = Object.keys(changes || {});
    if (!keys.length) return '';
    return '<div class="ext-diff">' + keys.map(function (k) {
      var c = changes[k] || {};
      var oldV = c.old == null || c.old === '' ? '(trống)' : String(c.old);
      var newV = c.new == null || c.new === '' ? '(bỏ trống)' : String(c.new);
      return '<div class="ext-diff-it"><b>' + esc(c.label || k) + '</b><span class="ext-diff-old">' + esc(oldV) + '</span> → <span class="ext-diff-new">' + esc(newV) + '</span></div>';
    }).join('') + '</div>';
  }

  function closeSheet() {
    var sh = document.getElementById('sheet');
    if (!sh) return;
    sh.classList.remove('on');
    setTimeout(function () { sh.hidden = true; }, 180);
  }

  function openEditSheet(d) {
    var sh = document.getElementById('sheet');
    var shT = document.getElementById('sh-t');
    var shB = document.getElementById('sh-b');
    if (!sh || !shT || !shB || !d) return;

    var groups = [
      { id: 'co_ban', title: 'Thông tin cá nhân' },
      { id: 'lien_he', title: 'Liên hệ & Địa chỉ' },
      { id: 'giay_to', title: 'Giấy tờ & Ngân hàng' },
      { id: 'gia_dinh', title: 'Gia đình & Người thân liên hệ' }
    ];

    var html = '<form id="ext-hs-form" class="nvx-form" autocomplete="off">';
    html += '<p class="nvx-note" style="margin:0 0 8px">Chỉ điền hoặc sửa những thông tin bạn muốn cập nhật. Yêu cầu sẽ được chuyển tới bộ phận Nhân sự phê duyệt trước khi áp dụng chính thức.</p>';

    groups.forEach(function (g) {
      var fields = (d.fields || []).filter(function (f) { return f.group === g.id; });
      if (!fields.length) return;
      html += '<div class="ext-fgrp"><h4>' + esc(g.title) + '</h4>';
      fields.forEach(function (f) {
        var val = d.cur && d.cur[f.key] != null ? String(d.cur[f.key]) : '';
        var maskedHint = f.sens && d.cur_masked && d.cur_masked[f.key] ? 'Hiện tại: ' + d.cur_masked[f.key] + ' (để trống nếu không đổi)' : '';
        html += '<div class="ext-fld"><label for="ext_f_' + esc(f.key) + '">' + esc(f.label) + (f.req ? ' *' : '') + '</label>';
        if (f.type === 'select') {
          html += '<select id="ext_f_' + esc(f.key) + '" data-extk="' + esc(f.key) + '"><option value="">-- Chọn --</option>' +
            (f.options || []).map(function (o) {
              return '<option value="' + esc(o) + '"' + (val === o ? ' selected' : '') + '>' + esc(o) + '</option>';
            }).join('') + '</select>';
        } else {
          var itype = f.type === 'date' ? 'date' : f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'text';
          var ph = f.sens ? (maskedHint || 'Nhập giá trị mới nếu cần đổi') : (f.placeholder || '');
          html += '<input id="ext_f_' + esc(f.key) + '" data-extk="' + esc(f.key) + '" type="' + itype + '" value="' + esc(f.sens ? '' : val) + '"' +
            (f.max ? ' maxlength="' + f.max + '"' : '') +
            (ph ? ' placeholder="' + esc(ph) + '"' : '') +
            (f.type === 'num' ? ' inputmode="numeric"' : '') + '>';
        }
        if (f.hint && !f.sens) html += '<small>' + esc(f.hint) + '</small>';
        else if (maskedHint) html += '<small>' + esc(maskedHint) + '</small>';
        html += '</div>';
      });
      html += '</div>';
    });

    html += '<div class="ext-fgrp"><div class="ext-fld"><label for="ext_hs_note">Ghi chú / Lý do cập nhật</label><textarea id="ext_hs_note" rows="2" maxlength="300" placeholder="Ví dụ: Đổi số điện thoại mới, cập nhật nơi ở hiện tại..."></textarea></div></div>';
    html += '<div id="ext-hs-msg"></div>';
    html += '<button type="submit" class="btn pri full" id="ext-hs-sub" style="margin-top:8px">Gửi yêu cầu phê duyệt</button>';
    html += '</form>';

    shT.textContent = 'Cập nhật hồ sơ cá nhân';
    shB.innerHTML = html;
    sh.classList.remove('full');
    sh.hidden = false;
    requestAnimationFrame(function () { sh.classList.add('on'); });

    var form = document.getElementById('ext-hs-form');
    if (form) {
      form.onsubmit = function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('ext-hs-sub');
        var msg = document.getElementById('ext-hs-msg');
        var payload = {};
        form.querySelectorAll('[data-extk]').forEach(function (el) {
          payload[el.getAttribute('data-extk')] = el.value;
        });
        var note = (document.getElementById('ext_hs_note') || {}).value || '';
        btn.disabled = true;
        btn.textContent = 'Đang gửi…';
        if (msg) msg.innerHTML = '';
        apiJson('/api/ext/hs-gui', { data: payload, ghi_chu: note }).then(function (res) {
          if (!res.ok) {
            btn.disabled = false;
            btn.textContent = 'Gửi yêu cầu phê duyệt';
            if (msg) msg.innerHTML = '<div class="ext-hs-err">' + esc(res.loi || 'Không gửi được yêu cầu.') + '</div>';
            return;
          }
          closeSheet();
          loadAndRender(true);
        });
      };
    }
  }

  function renderPanel(host, d) {
    if (!host) return;
    var rev = String(state.rev);
    if (host.getAttribute('data-rev') === rev) return;
    host.setAttribute('data-rev', rev);
    if (!d || !d.ok) {
      host.innerHTML = '<section class="nvx-card"><p class="nvx-note" style="margin:0">' + esc((d && d.loi) || 'Chưa tải được tính năng cập nhật hồ sơ.') + '</p></section>';
      return;
    }

    var h = '';
    if (d.pending) {
      var p = d.pending;
      h += '<div class="nvx-sec">Yêu cầu đang chờ duyệt</div>';
      h += '<section class="nvx-card">';
      h += '<div class="ext-hs-top"><b>Đã gửi lúc ' + esc(fmtTs(p.tao)) + '</b><span class="ext-hs-badge ext-st-cho">Chờ phê duyệt</span></div>';
      if (p.ghi_chu) h += '<p class="nvx-note" style="margin:6px 0 0">Ghi chú: ' + esc(p.ghi_chu) + '</p>';
      h += diffHtml(p.thay_doi);
      h += '<div style="margin-top:12px"><button type="button" class="btn full" id="ext-hs-cancel" data-id="' + esc(p.id) + '">Hủy yêu cầu đang chờ</button></div>';
      h += '<div id="ext-hs-pmsg"></div>';
      h += '</section>';
    } else {
      h += '<section class="nvx-card"><div class="ext-hs-top"><div><b>Tự cập nhật hồ sơ</b><div class="ext-hist-meta">Thay đổi sẽ được cập nhật chính thức sau khi Nhân sự phê duyệt</div></div><button type="button" class="btn pri" id="ext-hs-open">Cập nhật hồ sơ</button></div></section>';
    }

    h += '<div class="nvx-sec">Lịch sử thay đổi hồ sơ</div>';
    h += '<section class="nvx-card">';
    if (!(d.history || []).length) {
      h += '<p class="nvx-note" style="margin:0">Chưa có lịch sử yêu cầu thay đổi hồ sơ nào.</p>';
    } else {
      h += (d.history || []).map(function (it) {
        return '<div class="ext-hist-it">' +
          '<div class="ext-hist-hd"><span class="ext-hs-badge ' + stClass(it.hanh_dong) + '">' + esc(actLabel(it.hanh_dong)) + '</span><span class="ext-hist-meta">' + esc(fmtTs(it.at)) + (it.nguoi_ten ? ' · ' + esc(it.nguoi_ten) : '') + '</span></div>' +
          (it.ghi_chu ? '<div style="font-size:13px;margin:4px 0">Ghi chú: ' + esc(it.ghi_chu) + '</div>' : '') +
          diffHtml(it.thay_doi) +
          '</div>';
      }).join('');
    }
    h += '</section>';

    host.innerHTML = h;

    var openBtn = document.getElementById('ext-hs-open');
    if (openBtn) openBtn.onclick = function () { openEditSheet(d); };

    var cancelBtn = document.getElementById('ext-hs-cancel');
    if (cancelBtn) {
      cancelBtn.onclick = function () {
        if (!window.confirm('Bạn muốn hủy yêu cầu cập nhật hồ sơ đang chờ duyệt này?')) return;
        cancelBtn.disabled = true;
        cancelBtn.textContent = 'Đang hủy…';
        apiJson('/api/ext/hs-huy', { id: cancelBtn.getAttribute('data-id') }).then(function (res) {
          if (!res.ok) {
            cancelBtn.disabled = false;
            cancelBtn.textContent = 'Hủy yêu cầu đang chờ';
            var pm = document.getElementById('ext-hs-pmsg');
            if (pm) pm.innerHTML = '<div class="ext-hs-err">' + esc(res.loi || 'Không hủy được.') + '</div>';
            return;
          }
          loadAndRender(true);
        });
      };
    }
  }

  function ensureHost() {
    var hd = document.querySelector('#app .nvx-hd h1');
    if (!hd || hd.textContent.trim() !== 'Hồ sơ cá nhân') return null;
    var main = document.querySelector('#app .nvx-main');
    if (!main) return null;
    var host = document.getElementById('ext-hs-box');
    if (!host) {
      host = document.createElement('div');
      host.id = 'ext-hs-box';
      host.className = 'ext-hs-wrap';
      host.innerHTML = '<section class="nvx-card"><p class="nvx-note" style="margin:0">Đang tải thông tin cập nhật hồ sơ…</p></section>';
      var firstCard = main.querySelector('section.nvx-card');
      if (firstCard && firstCard.nextSibling) main.insertBefore(host, firstCard.nextSibling);
      else main.appendChild(host);
    }
    return host;
  }

  function decorateMenu() {
    var hsBtn = document.querySelector('#app button[data-sub="hs"] .tx small');
    if (!hsBtn || !state.data || !state.data.ok) return;
    if (state.data.pending && hsBtn.textContent.indexOf('Chờ duyệt') < 0) {
      hsBtn.innerHTML = 'Thông tin, giấy tờ đã nộp · <b style="color:#B45309">Đang chờ duyệt cập nhật</b>';
    }
  }

  function loadAndRender(force) {
    var host = ensureHost();
    decorateMenu();
    if (!host && !document.querySelector('#app button[data-sub="hs"]')) return;
    var stale = !state.at || (Date.now() - state.at > 15000);
    if (state.data && !force) {
      if (host) renderPanel(host, state.data);
      decorateMenu();
      if (!stale) return;
    }
    if (state.loading) return;
    state.loading = true;
    apiJson('/api/ext/hs-me').then(function (d) {
      state.loading = false;
      state.data = d;
      state.at = Date.now();
      state.rev++;
      var h2 = ensureHost();
      if (h2) renderPanel(h2, d);
      decorateMenu();
    }).catch(function () {
      state.loading = false;
    });
  }

  var appEl = document.getElementById('app');
  if (appEl) {
    var mo = new MutationObserver(function (mutations) {
      var internalOnly = mutations && mutations.length && mutations.every(function (m) {
        var t = m.target;
        return t && t.nodeType === 1 && t.closest && (t.closest('#ext-hs-box') || t.closest('#sheet'));
      });
      if (internalOnly) return;
      clearTimeout(state.timer);
      state.timer = setTimeout(function () { loadAndRender(false); }, 40);
    });
    mo.observe(appEl, { childList: true, subtree: true });
    loadAndRender(false);
  }
})();`;
