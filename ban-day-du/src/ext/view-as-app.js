export const EXT_VIEW_AS_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extViewAsAppLoaded) return;
  window.__extViewAsAppLoaded = true;

  var css = document.createElement('style');
  css.textContent =
    '#ext-va-banner{position:sticky;top:0;z-index:9998;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;background:#fef3c7;color:#92400e;border-bottom:1px solid #f59e0b;font-size:12.5px;font-weight:600;line-height:1.35}' +
    '#ext-va-banner button{border:1px solid #d97706;background:#fff;color:#92400e;border-radius:7px;padding:4px 10px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}' +
    '#ext-va-banner button:hover{background:#fffbeb}';
  if (document.head) document.head.appendChild(css);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderBanner(info) {
    if (!info || !info.active) return;
    var el = document.getElementById('ext-va-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ext-va-banner';
      if (document.body.firstChild) {
        document.body.insertBefore(el, document.body.firstChild);
      } else {
        document.body.appendChild(el);
      }
    }
    var rev = String(info.ma || '');
    if (el.getAttribute('data-rev') === rev) return;
    el.setAttribute('data-rev', rev);
    el.innerHTML =
      '<span>Đang xem thử: <b>' + esc(info.ma + ' - ' + (info.ten || '')) + '</b> (Chỉ xem)</span>' +
      '<button type="button" id="ext-va-exit">Thoát</button>';
    var exitBtn = document.getElementById('ext-va-exit');
    if (exitBtn) {
      exitBtn.onclick = function () {
        fetch('/api/ext/view-as/stop', { method: 'POST', credentials: 'same-origin' })
          .then(function () {
            if (window.parent && window.parent !== window) {
              el.innerHTML = '<span>Đã thoát chế độ xem thử.</span>';
            } else {
              location.href = '/quan-tri';
            }
          })
          .catch(function () {
            location.reload();
          });
      };
    }
  }

  function checkViewAs() {
    fetch('/api/ext/view-as/status', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok && j.active) renderBanner(j);
      })
      .catch(function () { });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkViewAs);
  } else {
    checkViewAs();
  }
})();
`;
