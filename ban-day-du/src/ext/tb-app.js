export const EXT_TB_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extTbAppLoaded) return;
  window.__extTbAppLoaded = true;

  var LINKS = {};
  var TB_LIST = [];
  var TBA_LIST = [];
  var lastTbId = '';
  var linksLoaded = false;

  var style = document.createElement('style');
  style.textContent =
    '.ext-tb-li{display:block;padding-left:14px;position:relative;margin:2px 0}' +
    '.ext-tb-dot{position:absolute;left:2px;font-weight:700}' +
    '.tbp-b p,.tb-dt .nd{white-space:normal}';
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

  function readRawFromEl(el) {
    if (!el) return '';
    if (el.innerHTML && /<br\s*\/?>/i.test(el.innerHTML)) {
      var tmp = document.createElement('div');
      tmp.innerHTML = el.innerHTML.replace(/<br\s*\/?>/gi, '\n');
      return tmp.textContent || '';
    }
    return el.textContent || '';
  }

  function formatBodyEl(el, rawOverride) {
    if (!el || el.getAttribute('data-ext-fmt') === '1') return;
    el.setAttribute('data-ext-fmt', '1');
    var raw = rawOverride != null ? rawOverride : readRawFromEl(el);
    el.innerHTML = formatTbText(raw);
  }

  function origFetch(input, init) {
    var fn = window.__extTbAppOrigFetch || window.fetch;
    return fn(input, init);
  }

  function fetchLinks() {
    return origFetch('/api/ext/tb-links', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok && j.links) {
          LINKS = j.links;
          linksLoaded = true;
          enhanceAll();
        }
      })
      .catch(function () {});
  }

  function markRead(id) {
    if (!id) return;
    for (var i = 0; i < TB_LIST.length; i++) {
      if (TB_LIST[i] && TB_LIST[i].id === id && !TB_LIST[i].doc_at) {
        TB_LIST[i].doc_at = Date.now();
      }
    }
    var n = 0;
    for (var k = 0; k < TB_LIST.length; k++) {
      if (TB_LIST[k] && !TB_LIST[k].doc_at) n++;
    }
    var bells = document.querySelectorAll('.nvx-bell');
    for (var j = 0; j < bells.length; j++) {
      var badge = bells[j].querySelector('i');
      if (n > 0) {
        if (!badge) {
          badge = document.createElement('i');
          bells[j].appendChild(badge);
        }
        badge.textContent = n > 9 ? '9+' : String(n);
      } else if (badge) {
        badge.remove();
      }
    }
    origFetch('/api/tb', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: id })
    }).catch(function () {});
  }

  function findPopupItem(ov) {
    var img = ov.querySelector('img[src*="/api/tb-anh"]');
    if (img) {
      var m = /[?&]id=([^&]+)/.exec(img.getAttribute('src') || '');
      if (m && m[1]) {
        var dec = decodeURIComponent(m[1]);
        for (var i = 0; i < TB_LIST.length; i++) {
          if (TB_LIST[i] && TB_LIST[i].id === dec) return TB_LIST[i];
        }
      }
    }
    var h3 = ov.querySelector('.tbp-b h3');
    var titleTxt = h3 ? h3.textContent : '';
    for (var j = 0; j < TB_LIST.length; j++) {
      var x = TB_LIST[j];
      if (x && x.popup && !x.doc_at && (!titleTxt || x.tieu_de === titleTxt)) {
        return x;
      }
    }
    return null;
  }

  function findSheetItemId(dt) {
    if (lastTbId && LINKS[lastTbId]) return lastTbId;
    var img = dt.querySelector('img[src*="/api/tb-anh"]');
    if (img) {
      var m = /[?&]id=([^&]+)/.exec(img.getAttribute('src') || '');
      if (m && m[1]) return decodeURIComponent(m[1]);
    }
    var h3 = dt.querySelector('h3');
    var titleTxt = h3 ? h3.textContent : '';
    if (titleTxt) {
      for (var i = 0; i < TB_LIST.length; i++) {
        if (TB_LIST[i] && TB_LIST[i].tieu_de === titleTxt && LINKS[TB_LIST[i].id]) {
          return TB_LIST[i].id;
        }
      }
      for (var j = 0; j < TBA_LIST.length; j++) {
        if (TBA_LIST[j] && TBA_LIST[j].tieu_de === titleTxt && LINKS[TBA_LIST[j].id]) {
          return TBA_LIST[j].id;
        }
      }
    }
    return lastTbId || '';
  }

  function enhancePopup() {
    var ov = document.querySelector('.tbp');
    if (!ov) return;
    var pop = findPopupItem(ov);
    var pEl = ov.querySelector('.tbp-b p');
    if (pEl) formatBodyEl(pEl, pop ? pop.noi_dung : null);
    if (ov.getAttribute('data-ext-tb') === '1') return;
    if (!linksLoaded) return;
    if (!pop) return;
    var lk = LINKS[pop.id];
    ov.setAttribute('data-ext-tb', '1');
    if (!lk || !lk.url) return;

    var footer = ov.querySelector('.tbp-f');
    if (!footer) return;
    var okBtn = footer.querySelector('[data-tbp="ok"]');
    if (okBtn) okBtn.remove();

    var a = document.createElement('a');
    a.className = 'btn pri';
    a.setAttribute('data-ext-tblink', '1');
    a.href = lk.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = lk.title || 'Mở liên kết';
    a.onclick = function () {
      markRead(pop.id);
      ov.remove();
    };
    footer.appendChild(a);
    a.focus();
  }

  function findRawContentById(id) {
    if (!id) return null;
    for (var i = 0; i < TB_LIST.length; i++) {
      if (TB_LIST[i] && TB_LIST[i].id === id) return TB_LIST[i].noi_dung || '';
    }
    for (var j = 0; j < TBA_LIST.length; j++) {
      if (TBA_LIST[j] && TBA_LIST[j].id === id) return TBA_LIST[j].noi_dung || '';
    }
    return null;
  }

  function enhanceSheet() {
    var shb = document.getElementById('sh-b');
    if (!shb) return;
    var dt = shb.querySelector('.tb-dt');
    if (!dt) return;
    var id = findSheetItemId(dt);
    var ndEl = dt.querySelector('p.nd');
    if (ndEl) formatBodyEl(ndEl, findRawContentById(id));
    if (dt.getAttribute('data-ext-tb') === '1') return;
    if (!linksLoaded) return;
    dt.setAttribute('data-ext-tb', '1');
    if (!id || !LINKS[id] || !LINKS[id].url) return;
    var lk = LINKS[id];

    var a = document.createElement('a');
    a.className = 'btn pri full';
    a.setAttribute('data-ext-tblink', '1');
    a.style.marginBottom = '8px';
    a.href = lk.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = lk.title || 'Mở liên kết';
    a.onclick = function () {
      markRead(id);
    };

    var nav = dt.querySelector('.nvx-2') || dt.querySelector('#tba-back');
    if (nav) dt.insertBefore(a, nav);
    else dt.appendChild(a);
  }

  function enhanceAll() {
    enhancePopup();
    enhanceSheet();
  }

  if (window.fetch && !window.__extTbAppOrigFetch) {
    window.__extTbAppOrigFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
      if (/^\/api\/trang-thai(?:\?|$)/.test(url)) {
        var linksReq = fetchLinks();
        return Promise.all([window.__extTbAppOrigFetch(input, init), linksReq]).then(function (arr) {
          var res = arr[0];
          var clone = res.clone();
          clone.json().then(function (j) {
            if (j && Array.isArray(j.tb)) {
              TB_LIST = j.tb;
              setTimeout(enhanceAll, 0);
            }
          }).catch(function () {});
          return res;
        });
      }
      if (/^\/api\/tb-luu(?:\?|$)/.test(url)) {
        return window.__extTbAppOrigFetch(input, init).then(function (res) {
          var clone = res.clone();
          clone.json().then(function (j) {
            if (j && Array.isArray(j.list)) {
              TBA_LIST = TBA_LIST.concat(j.list);
            }
          }).catch(function () {});
          if (!linksLoaded) fetchLinks();
          return res;
        });
      }
      return window.__extTbAppOrigFetch(input, init);
    };
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-tbo],[data-tba]') : null;
    if (t) {
      lastTbId = t.getAttribute('data-tbo') || t.getAttribute('data-tba') || '';
    }
  }, true);

  var appEl = document.getElementById('app');
  var sheetEl = document.getElementById('sheet');
  if (window.MutationObserver && (appEl || sheetEl)) {
    var obsFn = function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        if (t && t.closest && t.closest('.ext-tb-card-link, .ext-tb-sheet-link')) return;
      }
      enhanceAll();
    };
    if (appEl) new MutationObserver(obsFn).observe(appEl, { childList: true, subtree: true });
    if (sheetEl) new MutationObserver(obsFn).observe(sheetEl, { childList: true, subtree: true });
  }
  if (!linksLoaded) fetchLinks();
})();`;
