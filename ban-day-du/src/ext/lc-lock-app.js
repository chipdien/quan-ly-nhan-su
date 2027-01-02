export const EXT_LC_LOCK_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extLcLockAppLoaded) return;
  window.__extLcLockAppLoaded = true;

  var cachedTodayCa = '';
  var lastFetchAt = 0;
  var fetching = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function origFetch(input, init) {
    var fn = window.__extLcOrigFetch || window.fetch;
    return fn(input, init);
  }

  function applyHeroShift(text) {
    if (!text) return;
    var heroIn = document.querySelector('.nvx-hero .in');
    if (!heroIn) return;
    var r3 = heroIn.querySelector('.r3');
    if (!r3) {
      r3 = document.createElement('div');
      r3.className = 'r3';
      r3.setAttribute('data-ext-lc-fb', '1');
      heroIn.appendChild(r3);
    }
    var caEl = r3.querySelector('.ca');
    var svg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    if (!caEl) {
      r3.setAttribute('data-ext-lc-fb', '1');
      r3.innerHTML = '<span class="ca" data-ext-ca="' + esc(text) + '">' + svg + esc(text) + '</span>';
    } else if (!caEl.querySelector('svg') || caEl.getAttribute('data-ext-ca') !== text) {
      caEl.setAttribute('data-ext-ca', text);
      caEl.innerHTML = svg + esc(text);
    }
  }

  function syncHeroShift(force) {
    var heroIn = document.querySelector('.nvx-hero .in');
    if (!heroIn) return;
    if (cachedTodayCa) applyHeroShift(cachedTodayCa);
    var now = Date.now();
    if (fetching || (!force && now - lastFetchAt < 30000)) return;
    fetching = true;
    lastFetchAt = now;
    origFetch('/api/ext/lich-me', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        fetching = false;
        if (j && j.ok && j.today_ca) {
          cachedTodayCa = j.today_ca;
          applyHeroShift(cachedTodayCa);
        }
      })
      .catch(function () { fetching = false; });
  }

  if (window.fetch && !window.__extLcOrigFetch) {
    window.__extLcOrigFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var p = origFetch(input, init);
      if (url.indexOf('/api/trang-thai') < 0) return p;

      return p.then(function (res) {
        if (!res || !res.ok) return res;
        return res.clone().json().then(function (data) {
          if (!data || !data.ok) return res;
          setTimeout(function () { syncHeroShift(true); }, 50);
          return res;
        }).catch(function () { return res; });
      });
    };
  }

  var appEl = document.getElementById('app');
  if (appEl && window.MutationObserver) {
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        if (t && t.closest && (t.closest('[data-ext-lc-fb]') || t.closest('[data-ext-ca]'))) return;
      }
      if (document.querySelector('.nvx-hero .in')) {
        syncHeroShift(false);
      }
    }).observe(appEl, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { syncHeroShift(true); });
  } else {
    syncHeroShift(true);
  }
})();
`;
