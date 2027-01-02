export const EXT_LC_LOCK_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extLcLockAppLoaded) return;
  window.__extLcLockAppLoaded = true;

  var lastFallbackCa = '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function origFetch(input, init) {
    var fn = window.__extLcOrigFetch || window.fetch;
    return fn(input, init);
  }

  function vnNowParts() {
    var d = new Date(Date.now() + 7 * 3600e3);
    return { iso: d.toISOString().slice(0, 10), wd: d.getUTCDay() };
  }

  function computeOfficeToday(data) {
    var hs = data && data.hs;
    var l = hs && hs.lich;
    var ca = l && l.ca;
    if (!ca || !ca.vao) return '';
    var now = vnNowParts();
    var le = (hs && hs.le) || {};
    if (le[now.iso]) return 'Nghỉ lễ – ' + le[now.iso];
    var tuan = (l.tuan && l.tuan.length) ? l.tuan : [1, 2, 3, 4, 5];
    if (tuan.indexOf(now.wd) < 0) return 'Ngày nghỉ hằng tuần';
    var ng = ca.ngay && ca.ngay[now.wd];
    var vao = ng ? ng.vao : ca.vao;
    var ra = ng ? ng.ra : ca.ra;
    return (ca.ten || 'Ca hành chính') + ' ' + vao + '–' + ra;
  }

  function ensureHeroShiftFallback() {
    if (!lastFallbackCa) return;
    var heroIn = document.querySelector('.nvx-hero .in');
    if (!heroIn || heroIn.querySelector('.r3')) return;
    var r3 = document.createElement('div');
    r3.className = 'r3';
    r3.setAttribute('data-ext-lc-fb', '1');
    r3.innerHTML = '<span class="ca"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' + esc(lastFallbackCa) + '</span>';
    heroIn.appendChild(r3);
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
          lastFallbackCa = '';
          if (data.lich) {
            return res;
          }
          return origFetch('/api/ext/lich-me', { credentials: 'same-origin' })
            .then(function (r2) { return r2.json(); })
            .then(function (j2) {
              if (!j2 || !j2.ok || !j2.lich || !j2.lich.d || !j2.lich.d.length) {
                return res;
              }
              data.lich = j2.lich;
              var hasToday = false;
              var t0 = j2.lich.hom_nay;
              for (var i = 0; i < j2.lich.d.length; i++) {
                if (j2.lich.d[i] && j2.lich.d[i].ngay === t0) {
                  hasToday = true;
                  break;
                }
              }
              if (!hasToday && !(data.hs && data.hs.lich && data.hs.lich.sx)) {
                lastFallbackCa = computeOfficeToday(data);
              }
              return new Response(JSON.stringify(data), {
                status: res.status,
                statusText: res.statusText,
                headers: res.headers
              });
            })
            .catch(function () { return res; });
        }).catch(function () { return res; });
      });
    };
  }

  var appEl = document.getElementById('app');
  if (appEl && window.MutationObserver) {
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        if (t && t.closest && t.closest('[data-ext-lc-fb]')) return;
      }
      ensureHeroShiftFallback();
    }).observe(appEl, { childList: true, subtree: true });
  }
})();
`;
