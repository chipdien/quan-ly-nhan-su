export const EXT_VER_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extVerAppLoaded) return;
  window.__extVerAppLoaded = true;

  var LAST_CHECK = 0;
  var CHECK_MS = 60000;
  var PERIOD_MS = 5 * 60000;
  var RELOADING = false;

  // Clean up cache-busting query param after reload
  try {
    var sp = new URLSearchParams(location.search);
    if (sp.has('_v')) {
      sp.delete('_v');
      var qs = sp.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  } catch (e) { }

  function clientVer() {
    var v = typeof window.VER === 'string' ? window.VER : '';
    if (!v || v.indexOf('{{') >= 0) return '';
    return v;
  }

  function clearCachesAndReload(newVer) {
    if (RELOADING) return;
    RELOADING = true;

    try {
      var prev = sessionStorage.getItem('ext_ver_reload') || '';
      var prevAt = Number(sessionStorage.getItem('ext_ver_reload_at') || 0);
      if (prev === newVer && Date.now() - prevAt < 30000) {
        return;
      }
      sessionStorage.setItem('ext_ver_reload', newVer);
      sessionStorage.setItem('ext_ver_reload_at', String(Date.now()));
    } catch (e) { }

    try {
      var msg = document.createElement('div');
      msg.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99999;background:#1e293b;color:#fff;padding:10px 16px;border-radius:12px;font-size:13px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.25);white-space:nowrap';
      msg.textContent = 'Đang cập nhật phiên bản mới (' + newVer + ')…';
      if (document.body) document.body.appendChild(msg);
    } catch (e) { }

    var tasks = [];
    try {
      if (window.caches && caches.keys) {
        tasks.push(
          caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (k) { return caches.delete(k); }));
          }).catch(function () { })
        );
      }
    } catch (e) { }

    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        tasks.push(
          navigator.serviceWorker.getRegistrations().then(function (regs) {
            return Promise.all(regs.map(function (r) { return r.update().catch(function () { }); }));
          }).catch(function () { })
        );
      }
    } catch (e) { }

    var go = function () {
      try {
        var sp2 = new URLSearchParams(location.search);
        sp2.set('_v', newVer);
        location.replace(location.pathname + '?' + sp2.toString() + location.hash);
      } catch (e) {
        location.reload();
      }
    };

    Promise.all(tasks).then(function () {
      setTimeout(go, 350);
    }, function () {
      setTimeout(go, 350);
    });
  }

  function checkVersion(force) {
    var cur = clientVer();
    if (!cur || RELOADING) return;
    var now = Date.now();
    if (!force && now - LAST_CHECK < CHECK_MS) return;
    LAST_CHECK = now;

    var fn = window.__extLcOrigFetch || window.__extTbAppOrigFetch || window.__extOrigFetch || window.fetch;
    if (!fn) return;
    fn('/api/ext/app-ver?t=' + now, { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok && j.ver && j.ver !== cur) {
          clearCachesAndReload(String(j.ver));
        }
      })
      .catch(function () { });
  }

  function ensureVerFooter() {
    var v = clientVer();
    if (!v) return;
    var scr = document.querySelector('.nvx-scr');
    var main = document.querySelector('main.nvx-main');
    if (!scr || !main) return;
    var el = document.getElementById('ext-ver-foot');
    if (!el) {
      el = document.createElement('p');
      el.id = 'ext-ver-foot';
      el.className = 'faint';
      el.style.cssText = 'text-align:center;font-size:10px;line-height:1.4;margin:14px 0 8px;opacity:.7';
      scr.appendChild(el);
    } else if (el.parentNode !== scr) {
      scr.appendChild(el);
    }
    if (el.getAttribute('data-rev') !== v) {
      el.setAttribute('data-rev', v);
      el.textContent = 'Phiên bản ' + v;
    }
  }

  var appEl = document.getElementById('app');
  if (appEl && window.MutationObserver) {
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        if (t && t.closest && t.closest('#ext-ver-foot')) return;
      }
      ensureVerFooter();
    }).observe(appEl, { childList: true, subtree: true });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') checkVersion(false);
  });
  window.addEventListener('focus', function () { checkVersion(false); });
  setInterval(function () {
    if (document.visibilityState === 'visible') checkVersion(false);
  }, PERIOD_MS);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { ensureVerFooter(); setTimeout(function () { checkVersion(true); }, 1500); });
  } else {
    ensureVerFooter();
    setTimeout(function () { checkVersion(true); }, 1500);
  }
})();
`;
