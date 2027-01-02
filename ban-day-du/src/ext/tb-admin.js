export const EXT_TB_ADMIN_JS = String.raw`;(function () {
  'use strict';
  if (window.__extTbAdminLoaded) return;
  window.__extTbAdminLoaded = true;

  var state = { url: '', title: '', links: {}, linksAt: 0 };

  var style = document.createElement('style');
  style.textContent =
    '.ext-tb-li{display:block;padding-left:14px;position:relative;margin:2px 0}' +
    '.ext-tb-dot{position:absolute;left:2px;font-weight:700}' +
    '.ext-tb-fmt{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}' +
    '.ext-tb-fmt button{border:1px solid var(--line,#d0d7de);background:var(--paper,#fff);color:inherit;border-radius:6px;padding:3px 9px;font:inherit;font-size:12px;cursor:pointer}' +
    '.ext-tb-fmt button:hover{background:rgba(0,0,0,.04)}';
  if (document.head) document.head.appendChild(style);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formatInline(escapedLine) {
    return escapedLine
      .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_\n]+?)__/g, '<u>$1</u>')
      .replace(/~~([^~\n]+?)~~/g, '<del>$1</del>')
      .replace(/(^|[\s(>])\*([^*\n]+?)\*(?=[\s.,!?;:)<]|$)/g, '$1<em>$2</em>');
  }

  function formatTbText(raw) {
    var s = String(raw == null ? '' : raw).replace(/\r\n?/g, '\n');
    var lines = s.split('\n');
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      var m = /^\s*[-•]\s+(.*)$/.exec(ln);
      if (m) {
        out.push('<span class="ext-tb-li"><span class="ext-tb-dot">•</span>' + formatInline(esc(m[1])) + '</span>');
      } else {
        out.push(formatInline(esc(ln)));
      }
    }
    var html = '';
    for (var j = 0; j < out.length; j++) {
      if (j > 0 && out[j - 1].indexOf('<span class="ext-tb-li">') !== 0 && out[j].indexOf('<span class="ext-tb-li">') !== 0) {
        html += '<br>';
      }
      html += out[j];
    }
    return html;
  }

  function normUrl(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s) && /^[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) {
      s = 'https://' + s;
    }
    if (!/^https?:\/\/[^\s<>"']+$/i.test(s)) return '';
    return s;
  }

  function getLinkState() {
    var uEl = document.getElementById('extTbLinkUrl');
    var tEl = document.getElementById('extTbLinkTitle');
    if (uEl) state.url = normUrl(uEl.value);
    if (tEl) state.title = String(tEl.value || '').trim().slice(0, 80);
    return { url: state.url, title: state.title };
  }

  function updateComposePreview() {
    var lk = getLinkState();
    var btn2 = document.querySelector('.tb-pv .tb-pop .tb-btn2');
    if (btn2) {
      if (lk.url) {
        var lbl = lk.title || 'Mở liên kết';
        btn2.innerHTML = '<span>Để sau</span><span class="pri">' + esc(lbl) + '</span>';
      } else {
        btn2.innerHTML = '<span>Để sau</span><span class="pri">Đã xem</span>';
      }
    }
    var pvN = document.getElementById('pvN');
    var tbN = document.getElementById('tbN');
    if (pvN && tbN) {
      pvN.innerHTML = formatTbText(tbN.value || 'Nội dung hiện ở đây…');
    }
  }

  function applyWrapFormat(ta, before, after, placeholder) {
    if (!ta) return;
    var s = ta.selectionStart || 0;
    var e = ta.selectionEnd || 0;
    var val = ta.value || '';
    var sel = val.slice(s, e) || placeholder;
    ta.value = val.slice(0, s) + before + sel + after + val.slice(e);
    ta.focus();
    ta.setSelectionRange(s + before.length, s + before.length + sel.length);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function applyBulletFormat(ta) {
    if (!ta) return;
    var s = ta.selectionStart || 0;
    var e = ta.selectionEnd || 0;
    var val = ta.value || '';
    var lineStart = val.lastIndexOf('\n', s - 1) + 1;
    var lineEnd = val.indexOf('\n', e);
    if (lineEnd < 0) lineEnd = val.length;
    var block = val.slice(lineStart, lineEnd);
    var lines = block.split('\n').map(function (ln) {
      return /^\s*[-•]\s+/.test(ln) ? ln : '- ' + ln;
    }).join('\n');
    ta.value = val.slice(0, lineStart) + lines + val.slice(lineEnd);
    ta.focus();
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function mountComposeFields() {
    var form = document.getElementById('tbForm');
    if (!form || form.getAttribute('data-ext-tb-mounted') === '1') return;
    form.setAttribute('data-ext-tb-mounted', '1');

    var tbN = document.getElementById('tbN');
    if (tbN && tbN.parentNode) {
      var bar = document.createElement('div');
      bar.className = 'ext-tb-fmt';
      bar.innerHTML =
        '<button type="button" data-fmt="b" title="In đậm (**chữ**)"><b>B</b></button>' +
        '<button type="button" data-fmt="i" title="In nghiêng (*chữ*)"><i>I</i></button>' +
        '<button type="button" data-fmt="u" title="Gạch chân (__chữ__)"><u>U</u></button>' +
        '<button type="button" data-fmt="s" title="Gạch ngang (~~chữ~~)"><s>S</s></button>' +
        '<button type="button" data-fmt="li" title="Gạch đầu dòng (- )">• Danh sách</button>';
      tbN.parentNode.insertBefore(bar, tbN);
      bar.addEventListener('click', function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest('button[data-fmt]') : null;
        if (!btn) return;
        var k = btn.getAttribute('data-fmt');
        if (k === 'b') applyWrapFormat(tbN, '**', '**', 'chữ đậm');
        else if (k === 'i') applyWrapFormat(tbN, '*', '*', 'chữ nghiêng');
        else if (k === 'u') applyWrapFormat(tbN, '__', '__', 'gạch chân');
        else if (k === 's') applyWrapFormat(tbN, '~~', '~~', 'gạch ngang');
        else if (k === 'li') applyBulletFormat(tbN);
      });

      var hint = document.createElement('p');
      hint.className = 'faint';
      hint.style.fontSize = '11.5px';
      hint.style.margin = '4px 0 0';
      hint.textContent = 'Định dạng nhẹ: **đậm**, *nghiêng*, __gạch chân__, ~~gạch ngang~~, - đầu dòng, xuống dòng.';
      tbN.parentNode.appendChild(hint);

      tbN.addEventListener('input', function () {
        setTimeout(updateComposePreview, 0);
      });
    }

    var popLabel = document.getElementById('tbPop');
    var anchor = popLabel ? popLabel.closest('label') : null;

    var wrap = document.createElement('div');
    wrap.id = 'extTbLinkBox';
    wrap.style.marginTop = '12px';
    wrap.style.padding = '10px 12px';
    wrap.style.border = '1px solid var(--line, #e2e8f0)';
    wrap.style.borderRadius = '10px';
    wrap.style.background = 'var(--paper, #f8fafc)';
    wrap.innerHTML =
      '<div class="field"><label for="extTbLinkUrl">Link đính kèm <small class="faint">(tùy chọn)</small></label>' +
      '<input class="input" id="extTbLinkUrl" type="url" maxlength="1000" placeholder="https://..." value="' + esc(state.url) + '"></div>' +
      '<div class="field" style="margin-top:8px"><label for="extTbLinkTitle">Tiêu đề nút link <small class="faint">(tùy chọn, mặc định: Mở liên kết)</small></label>' +
      '<input class="input" id="extTbLinkTitle" maxlength="80" placeholder="Ví dụ: Điền khảo sát, Xem chi tiết…" value="' + esc(state.title) + '"></div>' +
      '<p class="faint" style="font-size:12px;margin:6px 0 0">Khi có link đính kèm, nhân viên sẽ không thấy nút <b>Đã xem</b> mà thấy nút theo tiêu đề trên; bấm vào sẽ tự động xác nhận đã xem và mở trang web.</p>';

    if (anchor && anchor.parentNode === form) {
      form.insertBefore(wrap, anchor);
    } else {
      form.appendChild(wrap);
    }

    var uEl = document.getElementById('extTbLinkUrl');
    var tEl = document.getElementById('extTbLinkTitle');
    if (uEl) uEl.addEventListener('input', updateComposePreview);
    if (tEl) tEl.addEventListener('input', updateComposePreview);

    var clr = document.getElementById('tbClr');
    if (clr) {
      clr.addEventListener('click', function () {
        state.url = '';
        state.title = '';
        if (uEl) uEl.value = '';
        if (tEl) tEl.value = '';
        setTimeout(updateComposePreview, 0);
      });
    }

    setTimeout(updateComposePreview, 0);
  }

  function enhancePreviewModal() {
    var pvw = document.querySelector('.tb-pvw');
    if (!pvw || pvw.getAttribute('data-ext-tb-pv') === '1') return;
    pvw.setAttribute('data-ext-tb-pv', '1');

    var pEl = pvw.querySelector('.tb-pop p');
    if (pEl) {
      pEl.innerHTML = formatTbText(pEl.textContent || '');
    }

    var lk = getLinkState();
    if (!lk.url) return;

    var btn2 = pvw.querySelector('.tb-pop .tb-btn2');
    if (btn2) {
      btn2.innerHTML = '<span>Để sau</span><span class="pri">' + esc(lk.title || 'Mở liên kết') + '</span>';
    }
    var sum = pvw.querySelector('.tb-sum');
    if (sum) {
      var row = document.createElement('div');
      row.innerHTML = '<span>Link đính kèm</span><b style="word-break:break-all">' + esc(lk.title ? lk.title + ' (' + lk.url + ')' : lk.url) + '</b>';
      var note = sum.querySelector('p');
      if (note) sum.insertBefore(row, note);
      else sum.appendChild(row);
    }
  }

  function loadAdminLinks() {
    if (Date.now() - state.linksAt < 10000) return;
    state.linksAt = Date.now();
    var fn = window.__extTbAdminOrigFetch || window.fetch;
    fn('/api/ext/tb-links', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok && j.links) {
          state.links = j.links;
          decorateSentTable();
        }
      })
      .catch(function () {});
  }

  function decorateSentTable() {
    var area = document.getElementById('vbArea');
    if (!area) return;
    var btns = area.querySelectorAll('[data-act="vb-thu"][data-id]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var id = b.getAttribute('data-id');
      var lk = state.links[id];
      if (!lk || !lk.url) continue;
      var tr = b.closest('tr');
      if (!tr || tr.getAttribute('data-ext-tb-row') === '1') continue;
      tr.setAttribute('data-ext-tb-row', '1');
      var tds = tr.querySelectorAll('td');
      if (tds.length >= 3) {
        var badge = document.createElement('span');
        badge.className = 'tag tag-info';
        badge.style.marginLeft = '4px';
        badge.title = lk.url;
        badge.textContent = lk.title ? 'Link: ' + lk.title : 'Có link';
        tds[2].appendChild(badge);
      }
    }
  }

  if (window.fetch && !window.__extTbAdminOrigFetch) {
    window.__extTbAdminOrigFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
      var method = (init && init.method ? init.method : 'GET').toUpperCase();
      var isTbPost = method === 'POST' && /\/api\/(?:sync|demo)\/tb(?:\?|$)/.test(url);
      if (!isTbPost) {
        return window.__extTbAdminOrigFetch(input, init);
      }
      var lk = getLinkState();
      var authHeader = '';
      if (init && init.headers) {
        if (typeof init.headers.get === 'function') authHeader = init.headers.get('authorization') || '';
        else authHeader = init.headers.authorization || init.headers.Authorization || '';
      }
      return window.__extTbAdminOrigFetch(input, init).then(function (res) {
        if (!lk.url) return res;
        var clone = res.clone();
        return clone.json().then(function (j) {
          if (j && j.ok && j.id) {
            var headers = { 'content-type': 'application/json' };
            if (authHeader) headers.authorization = authHeader;
            return window.__extTbAdminOrigFetch('/api/ext/tb-link', {
              method: 'POST',
              credentials: 'same-origin',
              headers: headers,
              body: JSON.stringify({ id: j.id, url: lk.url, title: lk.title })
            }).then(function () {
              state.links[j.id] = { url: lk.url, title: lk.title };
              state.url = '';
              state.title = '';
              var uEl = document.getElementById('extTbLinkUrl');
              var tEl = document.getElementById('extTbLinkTitle');
              if (uEl) uEl.value = '';
              if (tEl) tEl.value = '';
              return res;
            }, function () {
              return res;
            });
          }
          return res;
        }).catch(function () {
          return res;
        });
      });
    };
  }

  function tick() {
    mountComposeFields();
    enhancePreviewModal();
    if (document.getElementById('vbArea')) {
      loadAdminLinks();
      decorateSentTable();
    }
  }

  if (document.body && window.MutationObserver) {
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        if (t && t.closest && t.closest('#ext-tb-compose-box, #ext-tb-preview-link')) return;
      }
      tick();
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tick);
  } else {
    tick();
  }
})();`;
