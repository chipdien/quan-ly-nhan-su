export const EXT_KPI_FORM_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extKpiFormAppLoaded) return;
  window.__extKpiFormAppLoaded = true;

  var fst = {
    data: null,
    selectedFormId: '',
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

  window.__extKpiFormAppMount = function (wrap, st, api) {
    var thang = st.thang || new Date().toISOString().slice(0, 7);

    function load() {
      return api('/api/ext/kpi/form/my-forms?thang=' + encodeURIComponent(thang)).then(function (r) {
        fst.data = r;
        if (r && r.ok && r.forms && r.forms.length && !fst.selectedFormId) {
          fst.selectedFormId = r.forms[0].id;
        }
        render();
      });
    }

    function render() {
      var d = fst.data;
      if (!d) {
        wrap.innerHTML = '<div class="ext-km-card">Đang tải danh sách form báo cáo...</div>';
        return;
      }
      if (!d.ok) {
        wrap.innerHTML = '<div class="ext-hs-err">' + esc(d.error || 'Không tải được form báo cáo.') + '</div>';
        return;
      }

      var forms = d.forms || [];
      if (!forms.length) {
        wrap.innerHTML = '<div class="ext-km-card">Đơn vị chưa cấu hình Form báo cáo công việc nào.</div>';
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
      }).join('') || '<div class="ext-km-card soft">Chưa có bản ghi nào cho form này trong tháng ' + esc(thang) + '.</div>';

      wrap.innerHTML =
        formChips +
        (fst.err ? '<div class="ext-hs-err">' + esc(fst.err) + '</div>' : '') +
        (fst.msg ? '<div class="ext-hs-ok">' + esc(fst.msg) + '</div>' : '') +
        '<div class="ext-km-card">' +
          '<div class="ext-km-row" style="margin-bottom:8px"><b>' + esc(curForm.ten) + '</b><span class="ext-km-badge ext-km-b-info">' + esc((curForm.che_do_tinh || 'avg').toUpperCase()) + '</span></div>' +
          (curForm.mo_ta ? '<div style="font-size:12.5px;opacity:.75;margin-bottom:10px">' + esc(curForm.mo_ta) + '</div>' : '') +
          '<div class="ext-km-row" style="margin-bottom:10px"><label style="font-size:13px;font-weight:600">Tuần báo cáo:</label><input type="week" id="kfa-tuan" class="ext-km-inp" style="width:auto" value="' + esc(d.current_tuan || '') + '"></div>' +
          fieldsHtml +
          '<div class="ext-km-row" style="justify-content:flex-end;margin-top:10px"><button type="button" id="kfa-submit" class="ext-km-btn pri"' + (fst.uploading ? ' disabled' : '') + '>' + (fst.uploading ? 'Đang tải...' : 'Gửi báo cáo') + '</button></div>' +
        '</div>' +
        '<div style="font-size:13.5px;font-weight:700;margin-top:4px">Bản ghi đã nộp tháng ' + esc(thang) + ' (' + mySubs.length + ')</div>' +
        subsHtml;

      wrap.querySelectorAll('[data-kfa-sel]').forEach(function (b) {
        b.onclick = function () {
          fst.selectedFormId = b.getAttribute('data-kfa-sel');
          fst.err = ''; fst.msg = '';
          render();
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
            else if (f.required) { fst.err = 'Vui lòng đính kèm ảnh: ' + f.label; render(); return; }
            continue;
          }
          var v = '';
          if (f.type === 'radio') {
            var rEl = wrap.querySelector('input[name="kfa-r-' + f.key + '"]:checked');
            v = rEl ? rEl.value : '';
          } else if (f.type === 'checkbox') {
            var cb = document.getElementById('kfa-' + f.key);
            v = cb ? !!cb.checked : false;
          } else if (f.type === 'checkbox_group') {
            v = [];
            wrap.querySelectorAll('.kfa-cg-' + f.key + ':checked').forEach(function (c) { v.push(c.value); });
          } else {
            var el = document.getElementById('kfa-' + f.key);
            v = el ? el.value : '';
          }
          if (f.required && (v === '' || v === null || (Array.isArray(v) && !v.length))) {
            fst.err = 'Vui lòng điền mục: ' + f.label;
            render();
            return;
          }
          data[f.key] = v;
        }

        fst.uploading = true;
        fst.err = ''; fst.msg = '';
        render();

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
            thang: thang,
            tuan: tuanEl ? tuanEl.value : '',
            data: data,
            files: uploadedFiles
          });
        }).then(function (res) {
          fst.uploading = false;
          if (!res || !res.ok) { fst.err = (res && res.error) || 'Gửi báo cáo thất bại'; render(); return; }
          fst.msg = 'Đã gửi báo cáo (Điểm quy đổi: ' + res.diem_goc + ').';
          load();
        }).catch(function (err) {
          fst.uploading = false;
          fst.err = (err && err.message) || 'Lỗi tải ảnh hoặc gửi báo cáo.';
          render();
        });
      };
    }

    if (!fst.data) {
      render();
      load();
    } else {
      render();
    }
  };
})();`;
