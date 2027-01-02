export const EXT_KL_TPL_ADMIN_JS = String.raw`;(function () {
  'use strict';
  if (window.__extKlTplAdminLoaded) return;
  window.__extKlTplAdminLoaded = true;

  var state = {
    loaded: false,
    templates: { bb: null, hop: null },
    defaults: { bb: '', hop: '' },
    activeTab: 'bb',
    drafts: { bb: '', hop: '' },
    saving: false,
    err: '',
    msg: ''
  };

  var VARS_HELP = [
    ['ten_cong_ty', 'Tên công ty'],
    ['dia_danh', 'Địa danh'],
    ['ho_ten', 'Họ và tên NV'],
    ['ma_nv', 'Mã NV'],
    ['chuc_danh', 'Chức danh'],
    ['phong_ban', 'Phòng ban'],
    ['ong_ba', 'Ông / Bà'],
    ['ong_ba_thuong', 'ông / bà'],
    ['kl_ngay_bb_chu', 'Ngày lập BB (chữ)'],
    ['kl_ngay_vp', 'Ngày vi phạm'],
    ['kl_hv', 'Hành vi vi phạm'],
    ['kl_nq', 'Điều khoản vi phạm'],
    ['kl_hop_chu', 'Ngày họp (chữ)'],
    ['kl_hop_gio', 'Giờ họp'],
    ['kl_hop_noi', 'Địa điểm họp'],
    ['kl_chuc_vu_hoa', 'Chức vụ ký (HOA)'],
    ['nguoi_dai_dien', 'Người đại diện']
  ];

  var css = document.createElement('style');
  css.textContent =
    '.ext-kl-ov{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.52);display:flex;align-items:center;justify-content:center;padding:14px}' +
    '.ext-kl-mod{width:100%;max-width:880px;max-height:92vh;background:var(--surface,#fff);color:var(--ink,#16241D);border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--line,#D8E1DB)}' +
    '.ext-kl-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line,#D8E1DB);font-weight:700;font-size:15px}' +
    '.ext-kl-bd{padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:10px}' +
    '.ext-kl-tabs{display:flex;gap:8px;border-bottom:1px solid var(--line,#D8E1DB);padding-bottom:8px}' +
    '.ext-kl-tab{padding:6px 12px;border-radius:8px;border:1px solid var(--line-2,#B4C3BA);background:var(--surface,#fff);color:inherit;font:inherit;font-size:13px;font-weight:600;cursor:pointer}' +
    '.ext-kl-tab.act{background:var(--pri,#3A6B56);color:#fff;border-color:var(--pri,#3A6B56)}' +
    '.ext-kl-chips{display:flex;flex-wrap:wrap;gap:5px}' +
    '.ext-kl-chip{padding:3px 8px;border-radius:6px;border:1px solid var(--line,#D8E1DB);background:var(--bg,#f8fafc);color:inherit;font:inherit;font-size:11.5px;cursor:pointer}' +
    '.ext-kl-chip:hover{border-color:var(--pri,#3A6B56)}' +
    '.ext-kl-ta{width:100%;box-sizing:border-box;min-height:320px;padding:10px 12px;border-radius:10px;border:1px solid var(--line-2,#B4C3BA);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;line-height:1.5;background:var(--surface,#fff);color:inherit;resize:vertical}' +
    '.ext-kl-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 16px;border-top:1px solid var(--line,#D8E1DB);background:var(--bg,#f8fafc)}' +
    '.ext-kl-doc{background:#fff;color:#000;padding:28px 34px;border:1px solid #cbd5e1;border-radius:8px;font-family:"Times New Roman",Times,serif;font-size:13pt;line-height:1.45;max-width:740px;margin:0 auto}' +
    '.ext-kl-doc p{margin:0 0 5pt;text-align:justify;white-space:pre-wrap}' +
    '.ext-kl-doc h1{font-size:15pt;font-weight:bold;text-align:center;margin:8pt 0 2pt}' +
    '.ext-kl-doc h2{font-size:13.5pt;font-weight:bold;margin:8pt 0 4pt}';
  if (document.head) document.head.appendChild(css);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function api(path, body) {
    var opt = { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opt.headers['content-type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return fetch(path, opt).then(function (r) {
      return r.json().catch(function () { return { ok: false, loi: 'Lỗi phản hồi (' + r.status + ')' }; });
    });
  }

  function loadTemplates(cb) {
    api('/api/ext/kl-tpl').then(function (res) {
      if (res && res.ok) {
        state.loaded = true;
        state.templates = res.templates || { bb: null, hop: null };
        state.defaults = res.defaults || { bb: '', hop: '' };
        state.drafts.bb = state.templates.bb != null ? state.templates.bb : state.defaults.bb;
        state.drafts.hop = state.templates.hop != null ? state.templates.hop : state.defaults.hop;
      }
      if (cb) cb(res);
    }).catch(function () {
      if (cb) cb(null);
    });
  }

  function ensureEditButton() {
    if (location.hash !== '#kyluat') return;
    var pg = document.getElementById('page');
    if (!pg) return;
    var newBtn = pg.querySelector('[data-act="kl-new"]');
    if (!newBtn || !newBtn.parentNode) return;
    if (document.getElementById('ext-kl-tpl-btn')) return;

    var btn = document.createElement('button');
    btn.id = 'ext-kl-tpl-btn';
    btn.type = 'button';
    btn.className = 'btn';
    btn.style.marginRight = '8px';
    btn.textContent = 'Sửa mẫu biên bản';
    btn.onclick = function () { openEditorModal('bb'); };
    newBtn.parentNode.insertBefore(btn, newBtn);
  }

  function renderEditorModal() {
    var bd = document.getElementById('ext-kl-ed-bd');
    if (!bd) return;
    var k = state.activeTab;
    var isCustom = state.templates[k] != null;

    var chipsHtml = '';
    for (var i = 0; i < VARS_HELP.length; i++) {
      chipsHtml += '<button type="button" class="ext-kl-chip" data-var="' + VARS_HELP[i][0] + '" title="Chèn {{' + VARS_HELP[i][0] + '}}">' + esc(VARS_HELP[i][1]) + '</button>';
    }

    bd.innerHTML =
      '<div class="ext-kl-tabs">' +
        '<button type="button" class="ext-kl-tab' + (k === 'bb' ? ' act' : '') + '" data-tab="bb">Biên bản vi phạm' + (state.templates.bb != null ? ' •' : '') + '</button>' +
        '<button type="button" class="ext-kl-tab' + (k === 'hop' ? ' act' : '') + '" data-tab="hop">Thông báo họp kỷ luật' + (state.templates.hop != null ? ' •' : '') + '</button>' +
      '</div>' +
      '<div style="font-size:12px;opacity:.8">Bấm biến bên dưới để chèn vào vị trí con trỏ. Ký hiệu đầu dòng: <code>#</code> tiêu đề, <code>^</code> căn giữa đậm, <code>~</code> căn giữa nghiêng, <code>_</code> nghiêng, <code>---</code> kẻ ngang, <code>§al=right§</code> căn phải, <code>? </code> ẩn dòng nếu biến trống, <code>**chữ**</code> in đậm.</div>' +
      '<div class="ext-kl-chips">' + chipsHtml + '</div>' +
      '<textarea id="ext-kl-ta" class="ext-kl-ta">' + esc(state.drafts[k] || '') + '</textarea>' +
      '<div style="font-size:12px;display:flex;justify-content:space-between;align-items:center">' +
        '<span>Trạng thái: <b>' + (isCustom ? 'Đang dùng mẫu tùy chỉnh' : 'Đang dùng mẫu mặc định') + '</b></span>' +
        (state.err ? '<span style="color:#b91c1c">' + esc(state.err) + '</span>' : (state.msg ? '<span style="color:#15803d">' + esc(state.msg) + '</span>' : '')) +
      '</div>';

    var ta = document.getElementById('ext-kl-ta');
    if (ta) {
      ta.oninput = function () { state.drafts[k] = ta.value; };
    }

    bd.querySelectorAll('[data-tab]').forEach(function (el) {
      el.onclick = function () {
        state.activeTab = el.getAttribute('data-tab');
        state.err = '';
        state.msg = '';
        renderEditorModal();
      };
    });

    bd.querySelectorAll('[data-var]').forEach(function (el) {
      el.onclick = function () {
        var token = '{{' + el.getAttribute('data-var') + '}}';
        if (!ta) return;
        var s = ta.selectionStart || 0;
        var e = ta.selectionEnd || 0;
        ta.value = ta.value.slice(0, s) + token + ta.value.slice(e);
        state.drafts[k] = ta.value;
        ta.focus();
        ta.selectionStart = ta.selectionEnd = s + token.length;
      };
    });
  }

  function openEditorModal(initialTab) {
    if (initialTab) state.activeTab = initialTab;
    state.err = '';
    state.msg = '';

    var old = document.getElementById('ext-kl-ed-ov');
    if (old) old.remove();

    var ov = document.createElement('div');
    ov.id = 'ext-kl-ed-ov';
    ov.className = 'ext-kl-ov';
    ov.innerHTML =
      '<div class="ext-kl-mod">' +
        '<div class="ext-kl-hd">' +
          '<span>Tùy chỉnh mẫu biên bản kỷ luật</span>' +
          '<button type="button" class="btn btn-sm" id="ext-kl-ed-x">Đóng</button>' +
        '</div>' +
        '<div class="ext-kl-bd" id="ext-kl-ed-bd">Đang tải mẫu…</div>' +
        '<div class="ext-kl-ft">' +
          '<button type="button" class="btn btn-sm" id="ext-kl-ed-reset">Khôi phục mặc định</button>' +
          '<div style="display:flex;gap:8px">' +
            '<button type="button" class="btn btn-sm" id="ext-kl-ed-close">Đóng</button>' +
            '<button type="button" class="btn btn-primary btn-sm" id="ext-kl-ed-save">Lưu mẫu</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);

    var closeFn = function () { ov.remove(); };
    ov.onclick = function (e) { if (e.target === ov) closeFn(); };
    document.getElementById('ext-kl-ed-x').onclick = closeFn;
    document.getElementById('ext-kl-ed-close').onclick = closeFn;

    document.getElementById('ext-kl-ed-reset').onclick = function () {
      if (state.saving) return;
      state.saving = true;
      state.err = '';
      state.msg = '';
      api('/api/ext/kl-tpl', { k: state.activeTab, reset: true }).then(function (res) {
        state.saving = false;
        if (res && res.ok) {
          state.templates = res.templates || state.templates;
          state.defaults = res.defaults || state.defaults;
          state.drafts[state.activeTab] = state.defaults[state.activeTab] || '';
          state.msg = 'Đã khôi phục mẫu mặc định.';
        } else {
          state.err = (res && res.loi) || 'Không khôi phục được.';
        }
        renderEditorModal();
      });
    };

    document.getElementById('ext-kl-ed-save').onclick = function () {
      if (state.saving) return;
      var k = state.activeTab;
      state.saving = true;
      state.err = '';
      state.msg = '';
      api('/api/ext/kl-tpl', { k: k, content: state.drafts[k] }).then(function (res) {
        state.saving = false;
        if (res && res.ok) {
          state.templates = res.templates || state.templates;
          state.msg = 'Đã lưu mẫu thành công.';
        } else {
          state.err = (res && res.loi) || 'Lưu mẫu thất bại.';
        }
        renderEditorModal();
      });
    };

    if (!state.loaded) {
      loadTemplates(function () { renderEditorModal(); });
    } else {
      renderEditorModal();
    }
  }

  function renderTemplateHtml(tpl, vars) {
    function inlineFmt(t) {
      var parts = String(t).split('**');
      var out = '';
      for (var i = 0; i < parts.length; i++) {
        var s = esc(parts[i]).replace(/\{\{\s*([a-z_]+)\s*\}\}/g, function (_, k) {
          var v = vars[k];
          return v != null && v !== '' ? esc(v) : '';
        });
        out += (i % 2 && s) ? '<strong>' + s + '</strong>' : s;
      }
      return out;
    }

    var lines = String(tpl || '').replace(/\r/g, '').split('\n');
    var html = '';
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      var align = '';
      var mm = /^§([^§]*)§\s?/.exec(ln);
      if (mm) {
        if (mm[1].indexOf('al=right') >= 0) align = 'right';
        else if (mm[1].indexOf('al=center') >= 0) align = 'center';
        ln = ln.slice(mm[0].length);
      }
      if (/^\?\s*/.test(ln)) {
        ln = ln.replace(/^\?\s*/, '');
        var mk = ln.match(/\{\{\s*([a-z_]+)\s*\}\}/);
        if (mk && (!vars[mk[1]] || !String(vars[mk[1]]).trim())) continue;
      }
      var t = ln.trim();
      var tag = '';
      if (t === '') tag = '<p>&nbsp;</p>';
      else if (t === '---') tag = '<p style="text-align:center">———————</p>';
      else if (t.indexOf('## ') === 0) tag = '<h2>' + inlineFmt(t.slice(3)) + '</h2>';
      else if (t.indexOf('# ') === 0) tag = '<h1>' + inlineFmt(t.slice(2)) + '</h1>';
      else if (t.indexOf('^ ') === 0) tag = '<p style="text-align:center"><strong>' + inlineFmt(t.slice(2)) + '</strong></p>';
      else if (t.indexOf('~ ') === 0) tag = '<p style="text-align:center"><em>' + inlineFmt(t.slice(2)) + '</em></p>';
      else if (t.indexOf('_ ') === 0) tag = '<p><em>' + inlineFmt(t.slice(2)) + '</em></p>';
      else tag = '<p>' + inlineFmt(t) + '</p>';

      if (align) {
        tag = tag.replace(/^<(p|h1|h2)/, '<$1 style="text-align:' + align + '"');
      }
      html += tag;
    }
    return html;
  }

  function extractCaseFromModal(qvModal) {
    var out = { ma: '', ten: '', ngay: '', hv: '', nq: '', bb_chu: '', hop_ngay: '', hop_gio: '' };
    if (!qvModal) return out;
    var rows = qvModal.querySelectorAll('.qv-kv tr');
    for (var i = 0; i < rows.length; i++) {
      var th = rows[i].querySelector('th,td:first-child');
      var td = rows[i].querySelector('td:last-child');
      if (!th || !td) continue;
      var k = (th.textContent || '').trim();
      var v = (td.textContent || '').trim();
      if (k === 'Người vi phạm') {
        var ps = v.split('·');
        out.ten = (ps[0] || '').trim();
        out.ma = (ps[1] || '').trim();
      } else if (k === 'Ngày vi phạm') out.ngay = v;
      else if (k === 'Hành vi') out.hv = v;
      else if (k === 'Điều khoản') out.nq = v;
    }
    var lis = qvModal.querySelectorAll('.kl-steps li');
    if (lis[0]) {
      var m1 = /(\d{2})\/(\d{2})\/(\d{4})/.exec(lis[0].textContent || '');
      if (m1) out.bb_chu = 'ngày ' + m1[1] + ' tháng ' + m1[2] + ' năm ' + m1[3];
    }
    if (lis[1]) {
      var m2 = /họp\s+(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\S+))?/.exec(lis[1].textContent || '');
      if (m2) {
        out.hop_ngay = 'ngày ' + m2[1] + ' tháng ' + m2[2] + ' năm ' + m2[3];
        if (m2[4]) out.hop_gio = m2[4];
      }
    }
    return out;
  }

  function openCustomPreview(k, qvModal) {
    var info = extractCaseFromModal(qvModal);
    var title = (k === 'bb' ? 'Biên bản vi phạm kỷ luật' : 'Thông báo họp xử lý kỷ luật') + ' – ' + (info.ten || info.ma);
    var fname = (k === 'bb' ? 'Bien_ban_vi_pham_' : 'Thong_bao_hop_ky_luat_') + (info.ma || 'NV') + '.doc';

    var old = document.getElementById('ext-kl-pv-ov');
    if (old) old.remove();

    var ov = document.createElement('div');
    ov.id = 'ext-kl-pv-ov';
    ov.className = 'ext-kl-ov';
    ov.innerHTML =
      '<div class="ext-kl-mod" style="max-width:860px">' +
        '<div class="ext-kl-hd">' +
          '<span>' + esc(title) + '</span>' +
          '<button type="button" class="btn btn-sm" id="ext-kl-pv-x">Đóng</button>' +
        '</div>' +
        '<div class="ext-kl-bd" style="background:#eef2f6"><div class="ext-kl-doc" id="ext-kl-pv-doc">Đang tạo văn bản…</div></div>' +
        '<div class="ext-kl-ft">' +
          '<button type="button" class="btn btn-sm" id="ext-kl-pv-edit">Sửa mẫu này</button>' +
          '<div style="display:flex;gap:8px">' +
            '<button type="button" class="btn btn-sm" id="ext-kl-pv-close">Đóng</button>' +
            '<button type="button" class="btn btn-sm" id="ext-kl-pv-pr">In</button>' +
            '<button type="button" class="btn btn-primary btn-sm" id="ext-kl-pv-dl">Tải về (.doc)</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);

    var closeFn = function () { ov.remove(); };
    ov.onclick = function (e) { if (e.target === ov) closeFn(); };
    document.getElementById('ext-kl-pv-x').onclick = closeFn;
    document.getElementById('ext-kl-pv-close').onclick = closeFn;
    document.getElementById('ext-kl-pv-edit').onclick = function () {
      closeFn();
      openEditorModal(k);
    };

    var docHtml = '';
    api('/api/ext/kl-tpl/vars?ma=' + encodeURIComponent(info.ma) + '&ngay=' + encodeURIComponent(info.ngay)).then(function (res) {
      var vars = (res && res.ok && res.vars) ? res.vars : {};
      if (info.ten && !vars.ho_ten) vars.ho_ten = info.ten;
      if (info.ma && !vars.ma_nv) vars.ma_nv = info.ma;
      if (info.ngay) vars.kl_ngay_vp = info.ngay;
      if (info.hv) vars.kl_hv = info.hv;
      if (info.nq) vars.kl_nq = info.nq;
      if (info.bb_chu) vars.kl_ngay_bb_chu = info.bb_chu;
      if (info.hop_ngay) vars.kl_hop_chu = info.hop_ngay;
      if (info.hop_gio) vars.kl_hop_gio = info.hop_gio;

      docHtml = renderTemplateHtml(state.templates[k], vars);
      var box = document.getElementById('ext-kl-pv-doc');
      if (box) box.innerHTML = docHtml;
    });

    document.getElementById('ext-kl-pv-pr').onclick = function () {
      if (!docHtml) return;
      var w = window.open('', '_blank');
      if (!w) return;
      w.document.open();
      w.document.write(
        '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
        '<style>@page{size:A4 portrait;margin:2cm 2cm 1.8cm 3cm}body{margin:0;font-family:"Times New Roman",Times,serif;font-size:13pt;line-height:1.45;color:#000}p{margin:0 0 5pt;text-align:justify;white-space:pre-wrap}h1{font-size:15pt;font-weight:bold;text-align:center;margin:8pt 0 2pt}h2{font-size:13.5pt;font-weight:bold;margin:8pt 0 4pt}</style>' +
        '</head><body>' + docHtml + '<script>window.onload=function(){window.print()}<\/script></body></html>'
      );
      w.document.close();
    };

    document.getElementById('ext-kl-pv-dl').onclick = function () {
      if (!docHtml) return;
      var wordHtml =
        '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
        '<head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
        '<style>@page{size:A4;margin:2cm 2cm 1.8cm 3cm}body{font-family:"Times New Roman",Times,serif;font-size:13pt;line-height:1.45}p{margin:0 0 5pt;text-align:justify}h1{font-size:15pt;font-weight:bold;text-align:center;margin:8pt 0 2pt}h2{font-size:13.5pt;font-weight:bold;margin:8pt 0 4pt}</style>' +
        '</head><body>' + docHtml + '</body></html>';
      var blob = new Blob(['\ufeff' + wordHtml], { type: 'application/msword;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    };
  }

  function init() {
    loadTemplates();
    ensureEditButton();

    var pg = document.getElementById('page');
    if (pg && window.MutationObserver) {
      new MutationObserver(function () {
        ensureEditButton();
      }).observe(pg, { childList: true });
    }
    window.addEventListener('hashchange', function () {
      setTimeout(ensureEditButton, 0);
    });

    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('#klBbDoc, #klHopDoc') : null;
      if (!btn) return;
      var k = btn.id === 'klBbDoc' ? 'bb' : 'hop';
      if (!state.loaded || state.templates[k] == null) return;
      e.preventDefault();
      e.stopPropagation();
      openCustomPreview(k, btn.closest('.modal'));
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
`;
