export const EXT_KPI_FORM_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extKpiFormAppLoaded) return;
  window.__extKpiFormAppLoaded = true;

  var fst = {
    open: false,
    data: null,
    selectedFormId: '',
    thang: new Date().toISOString().slice(0, 7),
    msg: '',
    err: '',
    uploading: false
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtTs(ms) {
    if (!ms) return '';
    var d = new Date(Number(ms));
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function api(url, body) {
    var opt = { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opt.headers['content-type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return fetch(url, opt).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'Lỗi phản hồi (' + r.status + ')' }; });
    });
  }

  function getHost() {
    var scr = document.querySelector('#app .nvx-scr');
    if (scr) return scr;
    return document.getElementById('app') || document.body;
  }

  function toggleSiblings(host, hide) {
    if (!host) return;
    var ch = host.children;
    for (var i = 0; i < ch.length; i++) {
      var el = ch[i];
      if (el.id === 'ext-kpi-form-page' || el.classList.contains('nvx-sb')) continue;
      if (hide) el.classList.add('ext-kpi-hidden');
      else el.classList.remove('ext-kpi-hidden');
    }
  }

  function scrollPageTop() {
    var scr = document.querySelector('#app .nvx-scr');
    if (scr) scr.scrollTop = 0;
    window.scrollTo(0, 0);
  }

  function closeFormPage(skipHash) {
    fst.open = false;
    var pg = document.getElementById('ext-kpi-form-page');
    var host = pg ? pg.parentNode : getHost();
    if (pg && pg.parentNode) pg.parentNode.removeChild(pg);
    toggleSiblings(host, false);
    if (!skipHash && location.hash === '#ext-kpi-form') {
      try { history.back(); } catch (e) { location.hash = ''; }
    }
  }

  function load() {
    return api('/api/ext/kpi/form/my-forms?thang=' + encodeURIComponent(fst.thang)).then(function (r) {
      fst.data = r;
      if (r && r.ok && r.forms && r.forms.length && !fst.selectedFormId) {
        fst.selectedFormId = r.forms[0].id;
      }
      renderPage();
    });
  }

  function renderPage() {
    if (!fst.open) return;
    var host = getHost();
    if (!host) return;
    toggleSiblings(host, true);

    var pg = document.getElementById('ext-kpi-form-page');
    if (!pg) {
      pg = document.createElement('div');
      pg.id = 'ext-kpi-form-page';
      host.appendChild(pg);
    }

    var hdr = '<header class="nvx-hd">' +
      '<button type="button" class="nvx-back" id="ext-kfp-back" aria-label="Quay lại">' +
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>' +
      '</button>' +
      '<h1>Báo cáo công việc</h1>' +
    '</header>';

    var d = fst.data;
    if (!d) {
      pg.innerHTML = hdr + '<main class="nvx-main"><div class="ext-km-card">Đang tải danh sách form báo cáo...</div></main>';
      document.getElementById('ext-kfp-back').onclick = function () { closeFormPage(false); };
      return;
    }
    if (!d.ok) {
      pg.innerHTML = hdr + '<main class="nvx-main"><div class="ext-hs-err">' + esc(d.error || 'Không tải được form báo cáo.') + '</div></main>';
      document.getElementById('ext-kfp-back').onclick = function () { closeFormPage(false); };
      return;
    }

    var forms = d.forms || [];
    if (!forms.length) {
      pg.innerHTML = hdr + '<main class="nvx-main"><div class="ext-km-card">Đơn vị chưa cấu hình Form báo cáo công việc nào.</div></main>';
      document.getElementById('ext-kfp-back').onclick = function () { closeFormPage(false); };
      return;
    }

    var curForm = forms.filter(function (f) { return f.id === fst.selectedFormId; })[0] || forms[0];
    fst.selectedFormId = curForm.id;

    var formChips = '<div class="ext-km-hist">' + forms.map(function (f) {
      return '<button type="button" class="ext-km-chip' + (f.id === curForm.id ? ' on' : '') + '" data-kfa-sel="' + esc(f.id) + '">' + esc(f.ten) + '</button>';
    }).join('') + '</div>';

    var fieldsHtml = (curForm.fields || []).map(function (f) {
      var req = f.required ? ' *' : '';
      var ctrl = '';
      if (f.type === 'text') {
        ctrl = '<input type="text" class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '">';
      } else if (f.type === 'textarea') {
        ctrl = '<textarea rows="2" class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '"></textarea>';
      } else if (f.type === 'number') {
        ctrl = '<input type="number" step="0.01" class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '">';
      } else if (f.type === 'rating_5') {
        ctrl = '<select class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '"><option value="">-- Chọn số sao --</option><option value="5">5 ★</option><option value="4">4 ★</option><option value="3">3 ★</option><option value="2">2 ★</option><option value="1">1 ★</option></select>';
      } else if (f.type === 'select') {
        ctrl = '<select class="ext-km-ta kfa-in" id="kfa-' + esc(f.key) + '"><option value="">-- Chọn --</option>' +
          (f.options || []).map(function (o) { return '<option value="' + esc(o.value != null ? o.value : o.label) + '">' + esc(o.label) + '</option>'; }).join('') +
          '</select>';
      } else if (f.type === 'radio') {
        ctrl = (f.options || []).map(function (o) {
          var v = o.value != null ? o.value : o.label;
          return '<label style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:13.5px"><input type="radio" name="kfa-r-' + esc(f.key) + '" value="' + esc(v) + '"> ' + esc(o.label) + '</label>';
        }).join('');
      } else if (f.type === 'checkbox') {
        ctrl = '<label style="display:flex;align-items:center;gap:8px;font-size:13.5px"><input type="checkbox" id="kfa-' + esc(f.key) + '"> Có / Đạt</label>';
      } else if (f.type === 'checkbox_group') {
        ctrl = (f.options || []).map(function (o) {
          var v = o.value != null ? o.value : o.label;
          return '<label style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:13.5px"><input type="checkbox" class="kfa-cg-' + esc(f.key) + '" value="' + esc(v) + '"> ' + esc(o.label) + '</label>';
        }).join('');
      } else if (f.type === 'photo') {
        ctrl = '<input type="file" accept="image/*" capture="environment" class="ext-km-ta kfa-photo" id="kfa-' + esc(f.key) + '">';
      }
      return '<div style="margin-bottom:10px"><label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px">' + esc(f.label) + req + '</label>' + ctrl + '</div>';
    }).join('');

    var mySubs = (d.submissions || []).filter(function (s) { return s.form_id === curForm.id; });
    var adjs = d.adjustments || [];
    var subsHtml = mySubs.map(function (s) {
      var dataStr = Object.keys(s.data || {}).map(function (k) {
        var v = s.data[k];
        return esc(k) + ': <b>' + esc(Array.isArray(v) ? v.join(', ') : v) + '</b>';
      }).join(' · ');
      var fLinks = (s.files || []).map(function (fl) {
        return '<a href="/api/ext/kpi/form/file?key=' + encodeURIComponent(fl.key) + '" target="_blank" rel="noopener" style="font-size:12px;margin-right:6px">📷 ' + esc(fl.ten || 'Ảnh') + '</a>';
      }).join('');
      var subAdjs = adjs.filter(function (a) { return a.sub_id === s.id; }).map(function (a) {
        return '<div class="ext-km-ql-box" style="margin-top:6px"><b>' + esc(a.vai_tro.toUpperCase()) + ' (' + esc(a.nguoi_tao) + '): ' + (a.diem_delta > 0 ? '+' : '') + esc(a.diem_delta) + '</b> — ' + esc(a.ly_do) + '</div>';
      }).join('');
      return '<div class="ext-km-card soft">' +
        '<div class="ext-km-row"><b>' + esc(s.tuan) + ' · ' + esc(fmtTs(s.tao)) + '</b><span>Điểm: <b>' + esc(s.diem_cuoi) + '</b>' + (s.diem_dieu_chinh ? (' (Gốc ' + esc(s.diem_goc) + ', ĐC ' + esc(s.diem_dieu_chinh) + ')') : '') + '</span></div>' +
        '<div style="font-size:12.5px;margin-top:4px">' + dataStr + '</div>' +
        (fLinks ? '<div style="margin-top:4px">' + fLinks + '</div>' : '') +
        subAdjs +
      '</div>';
    }).join('') || '<div class="ext-km-card soft">Chưa có bản ghi nào cho form này trong tháng ' + esc(fst.thang) + '.</div>';

    pg.innerHTML = hdr +
      '<main class="nvx-main" id="ext-kpi-form-main">' +
        formChips +
        (fst.err ? '<div class="ext-hs-err">' + esc(fst.err) + '</div>' : '') +
        (fst.msg ? '<div class="ext-hs-ok">' + esc(fst.msg) + '</div>' : '') +
        '<div class="ext-km-card">' +
          '<div class="ext-km-row" style="margin-bottom:8px"><b>' + esc(curForm.ten) + '</b><span class="ext-km-badge ext-km-b-info">' + esc((curForm.che_do_tinh || 'avg').toUpperCase()) + '</span></div>' +
          (curForm.mo_ta ? '<div style="font-size:12.5px;opacity:.75;margin-bottom:10px">' + esc(curForm.mo_ta) + '</div>' : '') +
          '<div class="ext-km-row" style="margin-bottom:10px">' +
            '<label style="font-size:13px;font-weight:600">Tháng / Tuần:</label>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<input type="month" id="kfa-thang" class="ext-km-inp" style="width:auto" value="' + esc(fst.thang) + '">' +
              '<input type="week" id="kfa-tuan" class="ext-km-inp" style="width:auto" value="' + esc(d.current_tuan || '') + '">' +
            '</div>' +
          '</div>' +
          fieldsHtml +
          '<div class="ext-km-row" style="justify-content:flex-end;margin-top:10px"><button type="button" id="kfa-submit" class="ext-km-btn pri"' + (fst.uploading ? ' disabled' : '') + '>' + (fst.uploading ? 'Đang tải...' : 'Gửi báo cáo') + '</button></div>' +
        '</div>' +
        '<div style="font-size:13.5px;font-weight:700;margin-top:4px">Bản ghi đã nộp tháng ' + esc(fst.thang) + ' (' + mySubs.length + ')</div>' +
        subsHtml +
      '</main>';

    document.getElementById('ext-kfp-back').onclick = function () { closeFormPage(false); };

    var thEl = document.getElementById('kfa-thang');
    if (thEl) thEl.onchange = function () { fst.thang = thEl.value || fst.thang; load(); };

    pg.querySelectorAll('[data-kfa-sel]').forEach(function (b) {
      b.onclick = function () {
        fst.selectedFormId = b.getAttribute('data-kfa-sel');
        fst.err = ''; fst.msg = '';
        renderPage();
      };
    });

    var subBtn = document.getElementById('kfa-submit');
    if (subBtn) subBtn.onclick = function () {
      var data = {};
      var photoFiles = [];
      for (var i = 0; i < (curForm.fields || []).length; i++) {
        var f = curForm.fields[i];
        if (f.type === 'photo') {
          var pEl = document.getElementById('kfa-' + f.key);
          if (pEl && pEl.files && pEl.files[0]) photoFiles.push({ key: f.key, file: pEl.files[0] });
          else if (f.required) { fst.err = 'Vui lòng đính kèm ảnh: ' + f.label; renderPage(); return; }
          continue;
        }
        var v = '';
        if (f.type === 'radio') {
          var rEl = pg.querySelector('input[name="kfa-r-' + f.key + '"]:checked');
          v = rEl ? rEl.value : '';
        } else if (f.type === 'checkbox') {
          var cb = document.getElementById('kfa-' + f.key);
          v = cb ? !!cb.checked : false;
        } else if (f.type === 'checkbox_group') {
          v = [];
          pg.querySelectorAll('.kfa-cg-' + f.key + ':checked').forEach(function (c) { v.push(c.value); });
        } else {
          var el = document.getElementById('kfa-' + f.key);
          v = el ? el.value : '';
        }
        if (f.required && (v === '' || v === null || (Array.isArray(v) && !v.length))) {
          fst.err = 'Vui lòng điền mục: ' + f.label;
          renderPage();
          return;
        }
        data[f.key] = v;
      }

      fst.uploading = true;
      fst.err = ''; fst.msg = '';
      renderPage();

      var uploadAll = Promise.all(photoFiles.map(function (pf) {
        var fd = new FormData();
        fd.append('file', pf.file);
        return fetch('/api/ext/kpi/form/upload', { method: 'POST', credentials: 'same-origin', body: fd })
          .then(function (r) { return r.json(); })
          .then(function (ur) {
            if (!ur || !ur.ok) throw new Error((ur && ur.error) || 'Upload ảnh thất bại');
            data[pf.key] = ur.ten;
            return { key: ur.key, ten: ur.ten, mime: ur.mime, size: ur.size };
          });
      }));

      uploadAll.then(function (uploadedFiles) {
        var tuanEl = document.getElementById('kfa-tuan');
        return api('/api/ext/kpi/form/submit', {
          form_id: curForm.id,
          thang: fst.thang,
          tuan: tuanEl ? tuanEl.value : '',
          data: data,
          files: uploadedFiles
        });
      }).then(function (res) {
        fst.uploading = false;
        if (!res || !res.ok) { fst.err = (res && res.error) || 'Gửi báo cáo thất bại'; renderPage(); return; }
        fst.msg = 'Đã gửi báo cáo (Điểm quy đổi: ' + res.diem_goc + ').';
        load();
      }).catch(function (err) {
        fst.uploading = false;
        fst.err = (err && err.message) || 'Lỗi tải ảnh hoặc gửi báo cáo.';
        renderPage();
      });
    };
  }

  function openFormPage() {
    fst.open = true;
    fst.err = '';
    fst.msg = '';
    if (location.hash !== '#ext-kpi-form') {
      try { history.pushState({ extKpiForm: 1 }, '', '#ext-kpi-form'); } catch (e) {}
    }
    renderPage();
    scrollPageTop();
    load();
  }

  window.__extKpiFormOpenPage = openFormPage;

  window.addEventListener('popstate', function () {
    if (fst.open && location.hash !== '#ext-kpi-form') {
      closeFormPage(true);
    }
  });

  function ensureFormMenuBtn() {
    var kpiBtn = document.getElementById('ext-kpi-menu-btn') || document.querySelector('#app button[data-sub="hs"]');
    if (!kpiBtn || !kpiBtn.parentNode) return;
    if (document.getElementById('ext-kpi-form-menu-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ext-kpi-form-menu-btn';
    btn.className = kpiBtn.className || 'it';
    btn.innerHTML =
      '<span class="ic c2"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg></span>' +
      '<span class="tx"><b>Báo cáo công việc</b><small>Điền form báo cáo &amp; xem lịch sử đã nộp</small></span>' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    btn.onclick = openFormPage;
    kpiBtn.parentNode.insertBefore(btn, kpiBtn.nextSibling);
  }

  var appEl = document.getElementById('app');
  if (appEl && window.MutationObserver) {
    new MutationObserver(function (mutations) {
      var internalOnly = mutations && mutations.length && mutations.every(function (m) {
        var t = m.target;
        return t && t.nodeType === 1 && t.closest && (
          t.closest('#ext-kpi-form-page') || t.closest('#ext-kpi-form-menu-btn') ||
          t.closest('#ext-kpi-page') || t.closest('#ext-kpi-menu-btn') || t.closest('#ext-kpi-home-task') ||
          t.closest('#ext-tram-pin-box') || t.closest('#ext-hs-box') || t.closest('#ext-hs-hist-box')
        );
      });
      if (!internalOnly) {
        if (fst.open && !document.getElementById('ext-kpi-form-page')) {
          fst.open = false;
        }
        ensureFormMenuBtn();
      }
    }).observe(appEl, { childList: true, subtree: true });
    ensureFormMenuBtn();
  }
})();`;
