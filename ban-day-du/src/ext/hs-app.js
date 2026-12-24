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
    '.ext-hist-it{padding:10px 0;border-top:1px solid var(--mline,rgba(0,0,0,.08))}',
    '.ext-hist-it:first-child{padding-top:0;border-top:0}',
    'details.ext-hist-it summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;user-select:none}',
    'details.ext-hist-it summary::-webkit-details-marker{display:none}',
    '.ext-hist-sum-l{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}',
    '.ext-hist-sum-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.ext-hist-sum-sub{font-size:12px;color:var(--mmut,var(--text-muted,#64748b));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ext-hist-chev{font-size:12px;color:var(--mmut,var(--text-muted,#64748b));transition:transform .16s ease;flex-shrink:0}',
    'details.ext-hist-it[open] .ext-hist-chev{transform:rotate(180deg)}',
    '.ext-hist-body{margin-top:8px}',
    '.ext-hist-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px}',
    '.ext-hist-meta{font-size:12.5px;color:var(--mmut,var(--text-muted,#64748b))}',
    '.ext-hs-type{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700}',
    '.ext-tp-hs{background:#E0F2FE;color:#0369A1}',
    '.ext-tp-hv{background:#EDE9FE;color:#5B21B6}',
    '.ext-tp-gt{background:#FFEDD5;color:#9A3412}',
    '.ext-doc-it{padding:10px 0;border-top:1px solid var(--mline,rgba(0,0,0,.08));display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.ext-doc-it:first-child{padding-top:0;border-top:0}',
    '.ext-doc-files{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
    '.ext-doc-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:8px;border:1px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);font-size:12.5px;text-decoration:none;color:inherit}',
    '.ext-doc-box{border:1px dashed var(--mline,#94a3b8);border-radius:12px;padding:10px 12px;background:rgba(148,163,184,.06);margin-bottom:10px}',
    '.ext-doc-prev{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}',
    '.ext-doc-pitem{display:flex;align-items:center;gap:7px;padding:5px 8px;border-radius:9px;border:1px solid var(--mline,#cbd5e1);background:var(--mcard,#fff);font-size:12px;max-width:100%}',
    '.ext-doc-thumb{width:40px;height:40px;object-fit:cover;border-radius:6px;flex-shrink:0}',
    '.ext-hv-it{padding:11px 0;border-top:1px solid var(--mline,rgba(0,0,0,.08));display:flex;align-items:flex-start;justify-content:space-between;gap:10px}',
    '.ext-hv-it:first-child{padding-top:0;border-top:0}',
    '.ext-hv-body{flex:1;min-width:0;font-size:13.5px;line-height:1.45}',
    '.ext-hv-title{font-weight:700;font-size:14px}',
    '.ext-hv-sub{font-size:12.5px;color:var(--mmut,var(--text-muted,#64748b));margin-top:2px}',
    '.ext-hv-fixed{padding:10px 12px;border-radius:12px;border:1px solid var(--mline,#cbd5e1);background:rgba(148,163,184,.12);font-size:14px;font-weight:600}',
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

  function typeLabel(loai, changes) {
    var m = changes && changes._meta;
    if (loai === 'giay_to' || (m && m.loai === 'giay_to')) {
      return 'Giấy tờ' + (m && m.loai_gt ? ' · ' + m.loai_gt : '');
    }
    if (loai === 'hoc_van' || (m && m.loai === 'hoc_van')) {
      if (m && m.op === 'them') return 'Học vấn · Thêm mới';
      if (m && m.ma_dong) return 'Học vấn · Sửa ' + m.ma_dong;
      return 'Học vấn';
    }
    return 'Hồ sơ';
  }

  function typeBadgeHtml(loai, changes) {
    var m = changes && changes._meta;
    var isGt = loai === 'giay_to' || (m && m.loai === 'giay_to');
    var isHv = loai === 'hoc_van' || (m && m.loai === 'hoc_van');
    var cls = isGt ? 'ext-tp-gt' : (isHv ? 'ext-tp-hv' : 'ext-tp-hs');
    return '<span class="ext-hs-type ' + cls + '">' + esc(typeLabel(loai, changes)) + '</span>';
  }

  function fmtSize(b) {
    var n = Number(b) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(0) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }

  function roleLabel(vr) {
    if (vr === 'mat_truoc') return 'Mặt trước: ';
    if (vr === 'mat_sau') return 'Mặt sau: ';
    return '';
  }

  function diffHtml(changes, allowDocLinks) {
    var keys = Object.keys(changes || {}).filter(function (k) { return k !== '_meta'; });
    var m = changes && changes._meta;
    var html = '';
    if (keys.length) {
      html += '<div class="ext-diff">' + keys.map(function (k) {
        var c = changes[k] || {};
        var oldV = c.old == null || c.old === '' ? '(trống)' : String(c.old);
        var newV = c.new == null || c.new === '' ? '(bỏ trống)' : String(c.new);
        return '<div class="ext-diff-it"><b>' + esc(c.label || k) + '</b><span class="ext-diff-old">' + esc(oldV) + '</span> → <span class="ext-diff-new">' + esc(newV) + '</span></div>';
      }).join('') + '</div>';
    }
    if (allowDocLinks && m && m.loai === 'giay_to' && m.files && m.files.length) {
      html += '<div class="ext-doc-files">' + m.files.map(function (f) {
        var url = '/api/ext/hs-doc-file?id=' + encodeURIComponent(f.id);
        return '<a class="ext-doc-chip" href="' + url + '" target="_blank" rel="noopener">' + esc(roleLabel(f.vai_tro) + (f.ten || 'file')) + ' <small style="opacity:.7">(' + fmtSize(f.size) + ')</small></a>';
      }).join('') + '</div>';
    }
    return html;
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
        apiJson('/api/ext/hs-gui', { loai: 'ho_so', data: payload, ghi_chu: note }).then(function (res) {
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

  function compressImageFile(file) {
    return new Promise(function (resolve) {
      if (!file || !/^image\/(jpeg|png|webp)$/i.test(file.type || '') || file.size <= 450 * 1024) {
        resolve(file);
        return;
      }
      var objUrl = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          URL.revokeObjectURL(objUrl);
          var w = img.naturalWidth || img.width || 0;
          var h = img.naturalHeight || img.height || 0;
          var maxDim = 1600;
          if (!w || !h) { resolve(file); return; }
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
            else { w = Math.round(w * maxDim / h); h = maxDim; }
          }
          var cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          var ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          cv.toBlob(function (blob) {
            if (!blob || blob.size >= file.size) { resolve(file); return; }
            var nm = String(file.name || 'anh').replace(/\.[^.]+$/, '') + '.jpg';
            try {
              resolve(new File([blob], nm, { type: 'image/jpeg' }));
            } catch (e) {
              blob.name = nm;
              resolve(blob);
            }
          }, 'image/jpeg', 0.84);
        } catch (err) {
          resolve(file);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });
  }

  function isCccdType(loaiGt) {
    var s = String(loaiGt || '').toLowerCase();
    return s.indexOf('cccd') >= 0 || s.indexOf('căn cước') >= 0 || s.indexOf('can cuoc') >= 0;
  }

  function docHintText(loaiGt) {
    var s = String(loaiGt || '').toLowerCase();
    if (isCccdType(loaiGt)) return 'Chụp rõ nét đủ 4 góc mặt trước và mặt sau thẻ CCCD/CMND (ảnh JPG/PNG hoặc PDF).';
    if (s.indexOf('3x4') >= 0 || s.indexOf('chân dung') >= 0) return 'Ảnh chân dung nền sáng, rõ mặt (JPG/PNG/WebP).';
    if (s.indexOf('sơ yếu') >= 0) return 'Tải file PDF, Word (.doc/.docx) hoặc ảnh chụp các trang Sơ yếu lý lịch.';
    if (s.indexOf('sức khỏe') >= 0) return 'Chụp rõ các trang kết luận giấy khám sức khỏe (ảnh hoặc PDF).';
    if (s.indexOf('cư trú') >= 0) return 'Ảnh chụp hoặc file PDF giấy Xác nhận thông tin cư trú (CT07 / VNeID).';
    if (s.indexOf('bằng') >= 0 || s.indexOf('chứng chỉ') >= 0) return 'Có thể chọn nhiều ảnh/PDF bằng cấp, chứng chỉ trong cùng 1 lần nộp.';
    return 'Hỗ trợ ảnh (JPG, PNG, WebP), PDF hoặc Word (.doc, .docx), tối đa 5 MB/file (tối đa 6 file).';
  }

  function openDocSheet(d, defaultLoai) {
    var sh = document.getElementById('sheet');
    var shT = document.getElementById('sh-t');
    var shB = document.getElementById('sh-b');
    if (!sh || !shT || !shB || !d) return;

    var list = d.giay_to || [];
    var selDefault = defaultLoai || '';
    if (!selDefault) {
      var missOne = list.filter(function (x) { return x.st === 'miss' && !x.pending; })[0];
      selDefault = missOne ? missOne.loai_gt : (list[0] ? list[0].loai_gt : '');
    }

    var html = '<form id="ext-doc-form" class="nvx-form" autocomplete="off">';
    html += '<p class="nvx-note" style="margin:0 0 10px">Văn bản sau khi gửi sẽ chuyển tới bộ phận Nhân sự kiểm tra và phê duyệt trước khi cập nhật chính thức vào hồ sơ.</p>';
    html += '<div class="ext-fld"><label for="ext-doc-loai">Loại giấy tờ *</label><select id="ext-doc-loai">' + list.map(function (x) {
      var tag = x.pending ? ' (Đang chờ duyệt)' : (x.st === 'miss' ? ' (Còn thiếu)' : (x.st === 'ok' ? ' (' + x.label + ')' : ' (Không áp dụng)'));
      return '<option value="' + esc(x.loai_gt) + '"' + (x.loai_gt === selDefault ? ' selected' : '') + (x.pending ? ' disabled' : '') + '>' + esc(x.loai_gt + tag) + '</option>';
    }).join('') + '</select></div>';
    html += '<div id="ext-doc-inputs"></div>';
    html += '<div id="ext-doc-prev" class="ext-doc-prev"></div>';
    html += '<div class="ext-fld" style="margin-top:8px"><label for="ext-doc-note">Ghi chú thêm (tùy chọn)</label><textarea id="ext-doc-note" rows="2" maxlength="300" placeholder="VD: Bổ sung bản scan mới nhất…"></textarea></div>';
    html += '<div id="ext-doc-msg"></div>';
    html += '<div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="btn" id="ext-doc-cancel" style="flex:1">Đóng</button><button type="submit" class="btn pri" id="ext-doc-sub" style="flex:2">Gửi phê duyệt</button></div>';
    html += '</form>';

    shT.textContent = 'Nộp bổ sung giấy tờ';
    shB.innerHTML = html;
    sh.hidden = false;
    setTimeout(function () { sh.classList.add('on'); }, 10);

    var selEl = document.getElementById('ext-doc-loai');
    var inputsEl = document.getElementById('ext-doc-inputs');
    var prevEl = document.getElementById('ext-doc-prev');
    var form = document.getElementById('ext-doc-form');
    var cancelBtn = document.getElementById('ext-doc-cancel');
    if (cancelBtn) cancelBtn.onclick = closeSheet;

    function renderPreviews(items) {
      if (!prevEl) return;
      if (!items.length) { prevEl.innerHTML = ''; return; }
      prevEl.innerHTML = items.map(function (it) {
        var f = it.file;
        var isImg = /^image\//i.test(f.type || '');
        var thumb = isImg ? '<img class="ext-doc-thumb" src="' + URL.createObjectURL(f) + '" alt="">' : '<span style="font-size:20px">📄</span>';
        return '<div class="ext-doc-pitem">' + thumb + '<div style="min-width:0"><div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px">' + esc(roleLabel(it.role) + f.name) + '</div><div class="ext-hist-meta">' + fmtSize(f.size) + '</div></div></div>';
      }).join('');
    }

    function gatherSelected() {
      var loai = selEl ? selEl.value : '';
      var out = [];
      if (isCccdType(loai)) {
        var f1 = document.getElementById('ext-doc-front');
        var f2 = document.getElementById('ext-doc-back');
        if (f1 && f1.files && f1.files[0]) out.push({ file: f1.files[0], role: 'mat_truoc' });
        if (f2 && f2.files && f2.files[0]) out.push({ file: f2.files[0], role: 'mat_sau' });
      } else {
        var fm = document.getElementById('ext-doc-files');
        if (fm && fm.files) {
          for (var i = 0; i < fm.files.length; i++) out.push({ file: fm.files[i], role: 'chung' });
        }
      }
      return out;
    }

    function drawInputs() {
      var loai = selEl ? selEl.value : '';
      var hint = docHintText(loai);
      if (isCccdType(loai)) {
        inputsEl.innerHTML =
          '<div class="ext-doc-box">' +
          '<div class="ext-fld"><label for="ext-doc-front">Ảnh mặt trước CCCD *</label><input type="file" id="ext-doc-front" accept="image/*,application/pdf"></div>' +
          '<div class="ext-fld" style="margin-bottom:4px"><label for="ext-doc-back">Ảnh mặt sau CCCD *</label><input type="file" id="ext-doc-back" accept="image/*,application/pdf"></div>' +
          '<small>' + esc(hint) + '</small>' +
          '</div>';
      } else {
        inputsEl.innerHTML =
          '<div class="ext-doc-box">' +
          '<div class="ext-fld" style="margin-bottom:4px"><label for="ext-doc-files">Chọn file / ảnh chụp *</label><input type="file" id="ext-doc-files" multiple accept="image/*,application/pdf,.doc,.docx"><small>' + esc(hint) + '</small></div>' +
          '</div>';
      }
      renderPreviews([]);
      inputsEl.querySelectorAll('input[type="file"]').forEach(function (inp) {
        inp.onchange = function () { renderPreviews(gatherSelected()); };
      });
    }

    if (selEl) selEl.onchange = drawInputs;
    drawInputs();

    if (form) {
      form.onsubmit = function (ev) {
        ev.preventDefault();
        var loai = selEl ? selEl.value : '';
        var msg = document.getElementById('ext-doc-msg');
        var btn = document.getElementById('ext-doc-sub');
        var items = gatherSelected();
        if (!loai) {
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Vui lòng chọn loại giấy tờ.</div>';
          return;
        }
        if (isCccdType(loai) && items.length < 2) {
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Vui lòng chọn đủ cả ảnh mặt trước và mặt sau CCCD.</div>';
          return;
        }
        if (!items.length) {
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Vui lòng chọn ít nhất 1 file để tải lên.</div>';
          return;
        }
        if (items.length > 6) {
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Tối đa 6 file trong một lần nộp.</div>';
          return;
        }

        btn.disabled = true;
        btn.textContent = 'Đang xử lý & tải lên…';
        if (msg) msg.innerHTML = '';

        Promise.all(items.map(function (it) {
          return compressImageFile(it.file).then(function (cf) {
            return { file: cf, role: it.role };
          });
        })).then(function (ready) {
          var fd = new FormData();
          fd.append('loai_gt', loai);
          fd.append('ghi_chu', (document.getElementById('ext-doc-note') || {}).value || '');
          ready.forEach(function (it, idx) {
            fd.append('files', it.file, it.file.name || ('file_' + (idx + 1)));
            fd.append('roles', it.role || 'chung');
          });
          return fetch('/api/ext/hs-doc-gui', {
            method: 'POST',
            credentials: 'same-origin',
            body: fd
          }).then(function (r) {
            return r.json().catch(function () { return { ok: false, loi: 'Lỗi máy chủ (' + r.status + ').' }; });
          });
        }).then(function (res) {
          if (!res || !res.ok) {
            btn.disabled = false;
            btn.textContent = 'Gửi phê duyệt';
            if (msg) msg.innerHTML = '<div class="ext-hs-err">' + esc((res && res.loi) || 'Không tải lên được.') + '</div>';
            return;
          }
          closeSheet();
          loadAndRender(true);
        }).catch(function () {
          btn.disabled = false;
          btn.textContent = 'Gửi phê duyệt';
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Lỗi kết nối khi tải file lên.</div>';
        });
      };
    }
  }

  function openHocVanSheet(d, item) {
    var sh = document.getElementById('sheet');
    var shT = document.getElementById('sh-t');
    var shB = document.getElementById('sh-b');
    if (!sh || !shT || !shB || !d) return;

    var fields = (d.hv_fields && d.hv_fields.length) ? d.hv_fields : [
      { key: 'Loại quá trình', label: 'Loại quá trình', type: 'fixed', value: 'Học vấn' },
      { key: 'Từ tháng', label: 'Từ tháng (mm/yyyy)', type: 'ym', max: 7, placeholder: 'VD: 09/2018' },
      { key: 'Đến tháng', label: 'Đến tháng (mm/yyyy)', type: 'ym', max: 7, placeholder: 'VD: 06/2022' },
      { key: 'Nơi', label: 'Nơi (Trường học)', type: 'text', max: 160, placeholder: 'VD: Trường Đại học Bách khoa Hà Nội' },
      { key: 'Trình độ', label: 'Trình độ', type: 'select', options: ['Tiến sĩ', 'Thạc sĩ', 'Đại học', 'Cao đẳng', 'Trung cấp', 'Sơ cấp', 'THPT'] },
      { key: 'Chuyên ngành', label: 'Chuyên ngành', type: 'text', max: 120, placeholder: 'VD: Công nghệ thông tin' },
      { key: 'Nội dung', label: 'Nội dung', type: 'text', req: true, max: 200, placeholder: 'VD: Cử nhân Công nghệ thông tin' },
      { key: 'Ghi chú', label: 'Ghi chú', type: 'text', max: 300, placeholder: 'Tùy chọn' }
    ];

    var valMap = item ? {
      'Loại quá trình': 'Học vấn',
      'Từ tháng': item.tu_thang || '',
      'Đến tháng': item.den_thang || '',
      'Nơi': item.noi || '',
      'Trình độ': item.trinh_do || '',
      'Chuyên ngành': item.chuyen_nganh || '',
      'Nội dung': item.noi_dung || '',
      'Ghi chú': item.ghi_chu || ''
    } : { 'Loại quá trình': 'Học vấn' };

    var html = '<form id="ext-hv-form" class="nvx-form" autocomplete="off">';
    html += '<p class="nvx-note" style="margin:0 0 10px">' +
      (item ? 'Chỉnh sửa quá trình học vấn (' + esc(item.ma_dong) + '). ' : 'Thêm mới quá trình học vấn vào hồ sơ của bạn. ') +
      'Yêu cầu sẽ được chuyển tới Nhân sự phê duyệt trước khi cập nhật chính thức.</p>';

    fields.forEach(function (f) {
      var val = valMap[f.key] != null ? String(valMap[f.key]) : '';
      html += '<div class="ext-fld"><label for="ext_hv_' + esc(f.key) + '">' + esc(f.label) + (f.req ? ' *' : '') + '</label>';
      if (f.type === 'fixed') {
        html += '<div class="ext-hv-fixed">' + esc(f.value || 'Học vấn') + '</div>';
      } else if (f.type === 'select') {
        var opts = (f.options || []).slice();
        if (val && opts.indexOf(val) < 0) opts.unshift(val);
        html += '<select id="ext_hv_' + esc(f.key) + '" data-hvk="' + esc(f.key) + '"><option value="">-- Chọn --</option>' +
          opts.map(function (o) {
            return '<option value="' + esc(o) + '"' + (val === o ? ' selected' : '') + '>' + esc(o) + '</option>';
          }).join('') + '</select>';
      } else {
        html += '<input id="ext_hv_' + esc(f.key) + '" data-hvk="' + esc(f.key) + '" type="text" value="' + esc(val) + '"' +
          (f.max ? ' maxlength="' + f.max + '"' : '') +
          (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') +
          (f.type === 'ym' ? ' data-ym="1"' : '') +
          (f.req ? ' required' : '') + '>';
      }
      html += '</div>';
    });

    html += '<div class="ext-fgrp"><div class="ext-fld"><label for="ext_hv_note">Ghi chú / Lý do gửi phê duyệt</label><textarea id="ext_hv_note" rows="2" maxlength="300" placeholder="VD: Bổ sung bằng Thạc sĩ vừa tốt nghiệp..."></textarea></div></div>';
    html += '<div id="ext-hv-msg"></div>';
    html += '<button type="submit" class="btn pri full" id="ext-hv-sub" style="margin-top:8px">Gửi phê duyệt học vấn</button>';
    html += '</form>';

    shT.textContent = item ? 'Cập nhật quá trình học vấn' : 'Thêm quá trình học vấn';
    shB.innerHTML = html;
    sh.classList.remove('full');
    sh.hidden = false;
    requestAnimationFrame(function () { sh.classList.add('on'); });

    var form = document.getElementById('ext-hv-form');
    if (form) {
      form.querySelectorAll('[data-ym="1"]').forEach(function (inp) {
        inp.addEventListener('blur', function () {
          var v = String(inp.value || '').trim();
          if (/^\d{6}$/.test(v)) inp.value = v.slice(0, 2) + '/' + v.slice(2);
        });
      });
      form.onsubmit = function (ev) {
        ev.preventDefault();
        var btn = document.getElementById('ext-hv-sub');
        var msg = document.getElementById('ext-hv-msg');
        var payload = { 'Loại quá trình': 'Học vấn' };
        form.querySelectorAll('[data-hvk]').forEach(function (el) {
          payload[el.getAttribute('data-hvk')] = el.value;
        });
        var note = (document.getElementById('ext_hv_note') || {}).value || '';
        if (!String(payload['Nội dung'] || '').trim()) {
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Vui lòng nhập Nội dung (bắt buộc).</div>';
          return;
        }
        btn.disabled = true;
        btn.textContent = 'Đang gửi…';
        if (msg) msg.innerHTML = '';
        apiJson('/api/ext/hs-gui', {
          loai: 'hoc_van',
          ma_dong: item ? item.ma_dong : '',
          data: payload,
          ghi_chu: note
        }).then(function (res) {
          if (!res.ok) {
            btn.disabled = false;
            btn.textContent = 'Gửi phê duyệt học vấn';
            if (msg) msg.innerHTML = '<div class="ext-hs-err">' + esc(res.loi || 'Không gửi được yêu cầu.') + '</div>';
            return;
          }
          closeSheet();
          loadAndRender(true);
        });
      };
    }
  }

  function compressImageFile(file) {
    return new Promise(function (resolve) {
      if (!file || !/^image\/(jpeg|png|webp)$/i.test(file.type || '') || file.size <= 450 * 1024) {
        resolve(file);
        return;
      }
      var objUrl = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          URL.revokeObjectURL(objUrl);
          var w = img.naturalWidth || img.width || 0;
          var h = img.naturalHeight || img.height || 0;
          var maxDim = 1600;
          if (!w || !h) { resolve(file); return; }
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
            else { w = Math.round(w * maxDim / h); h = maxDim; }
          }
          var cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          var ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          cv.toBlob(function (blob) {
            if (!blob || blob.size >= file.size) { resolve(file); return; }
            var nm = String(file.name || 'anh').replace(/\.[^.]+$/, '') + '.jpg';
            try {
              resolve(new File([blob], nm, { type: 'image/jpeg' }));
            } catch (e) {
              blob.name = nm;
              resolve(blob);
            }
          }, 'image/jpeg', 0.84);
        } catch (err) {
          resolve(file);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });
  }

  function isCccdType(loaiGt) {
    var s = String(loaiGt || '').toLowerCase();
    return s.indexOf('cccd') >= 0 || s.indexOf('căn cước') >= 0 || s.indexOf('can cuoc') >= 0;
  }

  function docHintText(loaiGt) {
    var s = String(loaiGt || '').toLowerCase();
    if (isCccdType(loaiGt)) return 'Chụp rõ nét đủ 4 góc mặt trước và mặt sau thẻ CCCD/CMND (ảnh JPG/PNG hoặc PDF).';
    if (s.indexOf('3x4') >= 0 || s.indexOf('chân dung') >= 0) return 'Ảnh chân dung nền sáng, rõ mặt (JPG/PNG/WebP).';
    if (s.indexOf('sơ yếu') >= 0) return 'Tải file PDF, Word (.doc/.docx) hoặc ảnh chụp các trang Sơ yếu lý lịch.';
    if (s.indexOf('sức khỏe') >= 0) return 'Chụp rõ các trang kết luận giấy khám sức khỏe (ảnh hoặc PDF).';
    if (s.indexOf('cư trú') >= 0) return 'Ảnh chụp hoặc file PDF giấy Xác nhận thông tin cư trú (CT07 / VNeID).';
    if (s.indexOf('bằng') >= 0 || s.indexOf('chứng chỉ') >= 0) return 'Có thể chọn nhiều ảnh/PDF bằng cấp, chứng chỉ trong cùng 1 lần nộp.';
    return 'Hỗ trợ ảnh (JPG, PNG, WebP), PDF hoặc Word (.doc, .docx), tối đa 5 MB/file (tối đa 6 file).';
  }

  function openDocSheet(d, defaultLoai) {
    var sh = document.getElementById('sheet');
    var shT = document.getElementById('sh-t');
    var shB = document.getElementById('sh-b');
    if (!sh || !shT || !shB || !d) return;

    var list = d.giay_to || [];
    var selDefault = defaultLoai || '';
    if (!selDefault) {
      var missOne = list.filter(function (x) { return x.st === 'miss' && !x.pending; })[0];
      selDefault = missOne ? missOne.loai_gt : (list[0] ? list[0].loai_gt : '');
    }

    var html = '<form id="ext-doc-form" class="nvx-form" autocomplete="off">';
    html += '<p class="nvx-note" style="margin:0 0 10px">Văn bản sau khi gửi sẽ chuyển tới bộ phận Nhân sự kiểm tra và phê duyệt trước khi cập nhật chính thức vào hồ sơ.</p>';
    html += '<div class="ext-fld"><label for="ext-doc-loai">Loại giấy tờ *</label><select id="ext-doc-loai">' + list.map(function (x) {
      var tag = x.pending ? ' (Đang chờ duyệt)' : (x.st === 'miss' ? ' (Còn thiếu)' : (x.st === 'ok' ? ' (' + x.label + ')' : ' (Không áp dụng)'));
      return '<option value="' + esc(x.loai_gt) + '"' + (x.loai_gt === selDefault ? ' selected' : '') + (x.pending ? ' disabled' : '') + '>' + esc(x.loai_gt + tag) + '</option>';
    }).join('') + '</select></div>';
    html += '<div id="ext-doc-inputs"></div>';
    html += '<div id="ext-doc-prev" class="ext-doc-prev"></div>';
    html += '<div class="ext-fld" style="margin-top:8px"><label for="ext-doc-note">Ghi chú thêm (tùy chọn)</label><textarea id="ext-doc-note" rows="2" maxlength="300" placeholder="VD: Bổ sung bản scan mới nhất…"></textarea></div>';
    html += '<div id="ext-doc-msg"></div>';
    html += '<div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="btn" id="ext-doc-cancel" style="flex:1">Đóng</button><button type="submit" class="btn pri" id="ext-doc-sub" style="flex:2">Gửi phê duyệt</button></div>';
    html += '</form>';

    shT.textContent = 'Nộp bổ sung giấy tờ';
    shB.innerHTML = html;
    sh.hidden = false;
    setTimeout(function () { sh.classList.add('on'); }, 10);

    var selEl = document.getElementById('ext-doc-loai');
    var inputsEl = document.getElementById('ext-doc-inputs');
    var prevEl = document.getElementById('ext-doc-prev');
    var form = document.getElementById('ext-doc-form');
    var cancelBtn = document.getElementById('ext-doc-cancel');
    if (cancelBtn) cancelBtn.onclick = closeSheet;

    function renderPreviews(items) {
      if (!prevEl) return;
      if (!items.length) { prevEl.innerHTML = ''; return; }
      prevEl.innerHTML = items.map(function (it) {
        var f = it.file;
        var isImg = /^image\//i.test(f.type || '');
        var thumb = isImg ? '<img class="ext-doc-thumb" src="' + URL.createObjectURL(f) + '" alt="">' : '<span style="font-size:20px">📄</span>';
        return '<div class="ext-doc-pitem">' + thumb + '<div style="min-width:0"><div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px">' + esc(roleLabel(it.role) + f.name) + '</div><div class="ext-hist-meta">' + fmtSize(f.size) + '</div></div></div>';
      }).join('');
    }

    function gatherSelected() {
      var loai = selEl ? selEl.value : '';
      var out = [];
      if (isCccdType(loai)) {
        var f1 = document.getElementById('ext-doc-front');
        var f2 = document.getElementById('ext-doc-back');
        if (f1 && f1.files && f1.files[0]) out.push({ file: f1.files[0], role: 'mat_truoc' });
        if (f2 && f2.files && f2.files[0]) out.push({ file: f2.files[0], role: 'mat_sau' });
      } else {
        var fm = document.getElementById('ext-doc-files');
        if (fm && fm.files) {
          for (var i = 0; i < fm.files.length; i++) out.push({ file: fm.files[i], role: 'chung' });
        }
      }
      return out;
    }

    function drawInputs() {
      var loai = selEl ? selEl.value : '';
      var hint = docHintText(loai);
      if (isCccdType(loai)) {
        inputsEl.innerHTML =
          '<div class="ext-doc-box">' +
          '<div class="ext-fld"><label for="ext-doc-front">Ảnh mặt trước CCCD *</label><input type="file" id="ext-doc-front" accept="image/*,application/pdf"></div>' +
          '<div class="ext-fld" style="margin-bottom:4px"><label for="ext-doc-back">Ảnh mặt sau CCCD *</label><input type="file" id="ext-doc-back" accept="image/*,application/pdf"></div>' +
          '<small>' + esc(hint) + '</small>' +
          '</div>';
      } else {
        inputsEl.innerHTML =
          '<div class="ext-doc-box">' +
          '<div class="ext-fld" style="margin-bottom:4px"><label for="ext-doc-files">Chọn file / ảnh chụp *</label><input type="file" id="ext-doc-files" multiple accept="image/*,application/pdf,.doc,.docx"><small>' + esc(hint) + '</small></div>' +
          '</div>';
      }
      renderPreviews([]);
      inputsEl.querySelectorAll('input[type="file"]').forEach(function (inp) {
        inp.onchange = function () { renderPreviews(gatherSelected()); };
      });
    }

    if (selEl) selEl.onchange = drawInputs;
    drawInputs();

    if (form) {
      form.onsubmit = function (ev) {
        ev.preventDefault();
        var loai = selEl ? selEl.value : '';
        var msg = document.getElementById('ext-doc-msg');
        var btn = document.getElementById('ext-doc-sub');
        var items = gatherSelected();
        if (!loai) {
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Vui lòng chọn loại giấy tờ.</div>';
          return;
        }
        if (isCccdType(loai) && items.length < 2) {
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Vui lòng chọn đủ cả ảnh mặt trước và mặt sau CCCD.</div>';
          return;
        }
        if (!items.length) {
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Vui lòng chọn ít nhất 1 file để tải lên.</div>';
          return;
        }
        if (items.length > 6) {
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Tối đa 6 file trong một lần nộp.</div>';
          return;
        }

        btn.disabled = true;
        btn.textContent = 'Đang xử lý & tải lên…';
        if (msg) msg.innerHTML = '';

        Promise.all(items.map(function (it) {
          return compressImageFile(it.file).then(function (cf) {
            return { file: cf, role: it.role };
          });
        })).then(function (ready) {
          var fd = new FormData();
          fd.append('loai_gt', loai);
          fd.append('ghi_chu', (document.getElementById('ext-doc-note') || {}).value || '');
          ready.forEach(function (it, idx) {
            fd.append('files', it.file, it.file.name || ('file_' + (idx + 1)));
            fd.append('roles', it.role || 'chung');
          });
          return fetch('/api/ext/hs-doc-gui', {
            method: 'POST',
            credentials: 'same-origin',
            body: fd
          }).then(function (r) {
            return r.json().catch(function () { return { ok: false, loi: 'Lỗi máy chủ (' + r.status + ').' }; });
          });
        }).then(function (res) {
          if (!res || !res.ok) {
            btn.disabled = false;
            btn.textContent = 'Gửi phê duyệt';
            if (msg) msg.innerHTML = '<div class="ext-hs-err">' + esc((res && res.loi) || 'Không tải lên được.') + '</div>';
            return;
          }
          closeSheet();
          loadAndRender(true);
        }).catch(function () {
          btn.disabled = false;
          btn.textContent = 'Gửi phê duyệt';
          if (msg) msg.innerHTML = '<div class="ext-hs-err">Lỗi kết nối khi tải file lên.</div>';
        });
      };
    }
  }

  function histSummaryText(it) {
    var ch = it.thay_doi || {};
    var keys = Object.keys(ch).filter(function (k) { return k !== '_meta'; });
    var labels = keys.slice(0, 3).map(function (k) { return (ch[k] && ch[k].label) || k; });
    var parts = [];
    if (labels.length) parts.push(labels.join(', ') + (keys.length > 3 ? ' (+' + (keys.length - 3) + ')' : ''));
    if (it.nguoi_ten) parts.push(it.nguoi_ten);
    return parts.join(' · ');
  }

  function renderPanel(host, histHost, d) {
    if (!host) return;
    var rev = String(state.rev);
    if (host.getAttribute('data-rev') === rev && (!histHost || histHost.getAttribute('data-rev') === rev)) return;
    host.setAttribute('data-rev', rev);
    if (histHost) histHost.setAttribute('data-rev', rev);
    if (!d || !d.ok) {
      host.innerHTML = '<section class="nvx-card"><p class="nvx-note" style="margin:0">' + esc((d && d.loi) || 'Chưa tải được tính năng cập nhật hồ sơ.') + '</p></section>';
      if (histHost) histHost.innerHTML = '';
      return;
    }

    var pendings = d.pendings || (d.pending ? [d.pending] : []);
    var hasPendingHoSo = pendings.some(function (p) { return !p.loai || p.loai === 'ho_so'; });
    var pendingHvMap = {};
    pendings.forEach(function (p) {
      var m = p.thay_doi && p.thay_doi._meta;
      if (p.loai === 'hoc_van' && m && m.ma_dong) pendingHvMap[m.ma_dong] = true;
    });

    var h = '';
    if (pendings.length) {
      h += '<div class="nvx-sec">Yêu cầu đang chờ duyệt (' + pendings.length + ')</div>';
      pendings.forEach(function (p) {
        h += '<section class="nvx-card" style="margin-bottom:8px">';
        h += '<div class="ext-hs-top"><div><b>Đã gửi lúc ' + esc(fmtTs(p.tao)) + '</b><div style="margin-top:4px">' + typeBadgeHtml(p.loai, p.thay_doi) + '</div></div><span class="ext-hs-badge ext-st-cho">Chờ phê duyệt</span></div>';
        if (p.ghi_chu) h += '<p class="nvx-note" style="margin:6px 0 0">Ghi chú: ' + esc(p.ghi_chu) + '</p>';
        h += diffHtml(p.thay_doi, true);
        h += '<div style="margin-top:12px"><button type="button" class="btn full ext-hs-cancel-btn" data-id="' + esc(p.id) + '">Hủy yêu cầu đang chờ</button></div>';
        h += '<div class="ext-hs-pmsg" data-pmsg="' + esc(p.id) + '"></div>';
        h += '</section>';
      });
    }

    if (!hasPendingHoSo) {
      h += '<section class="nvx-card"><div class="ext-hs-top"><div><b>Tự cập nhật hồ sơ</b><div class="ext-hist-meta">Thay đổi sẽ được cập nhật chính thức sau khi Nhân sự phê duyệt</div></div><button type="button" class="btn pri" id="ext-hs-open">Cập nhật hồ sơ</button></div></section>';
    }

    var hvList = d.hoc_van || [];
    h += '<div class="nvx-sec">Trình độ học vấn</div>';
    h += '<section class="nvx-card">';
    h += '<div class="ext-hs-top" style="margin-bottom:10px"><div><b>Quá trình học vấn (' + hvList.length + ')</b><div class="ext-hist-meta">Bổ sung hoặc chỉnh sửa bằng cấp, trường học, chuyên ngành</div></div><button type="button" class="btn" id="ext-hv-add">+ Thêm học vấn</button></div>';
    if (!hvList.length) {
      h += '<p class="nvx-note" style="margin:0">Chưa có quá trình học vấn nào được ghi nhận.</p>';
    } else {
      h += hvList.map(function (hv) {
        var range = [hv.tu_thang, hv.den_thang].filter(Boolean).join(' – ');
        var title = [hv.trinh_do, hv.noi_dung].filter(Boolean).join(' · ') || hv.ma_dong;
        var sub = [hv.noi, hv.chuyen_nganh, range].filter(Boolean).join(' · ');
        return '<div class="ext-hv-it">' +
          '<div class="ext-hv-body">' +
          '<div class="ext-hv-title">' + esc(title) + '</div>' +
          (sub ? '<div class="ext-hv-sub">' + esc(sub) + '</div>' : '') +
          (hv.ghi_chu ? '<div class="ext-hv-sub">Ghi chú: ' + esc(hv.ghi_chu) + '</div>' : '') +
          '</div>' +
          (pendingHvMap[hv.ma_dong]
            ? '<span class="ext-hs-badge ext-st-cho">Đang chờ duyệt</span>'
            : '<button type="button" class="btn" data-ext-hv-edit="' + esc(hv.ma_dong) + '">Sửa</button>') +
          '</div>';
      }).join('');
    }
    h += '</section>';

    var gtList = (d.giay_to || []).slice().sort(function (a, b) {
      var rank = function (x) { return x.pending ? 1 : (x.st === 'miss' ? 0 : (x.st === 'ok' ? 2 : 3)); };
      return rank(a) - rank(b);
    });
    var missCount = gtList.filter(function (x) { return x.st === 'miss' && !x.pending; }).length;
    h += '<div class="nvx-sec">Giấy tờ hồ sơ' + (missCount ? ' (còn thiếu ' + missCount + ')' : '') + '</div>';
    h += '<section class="nvx-card">';
    h += '<div class="ext-hs-top" style="margin-bottom:10px"><div><b>Nộp bổ sung văn bản, giấy tờ</b><div class="ext-hist-meta">Ảnh CCCD, bằng cấp, giấy khám sức khỏe, ảnh 3x4, cư trú, sơ yếu lý lịch…</div></div><button type="button" class="btn pri" id="ext-doc-add">+ Nộp giấy tờ</button></div>';
    if (!gtList.length) {
      h += '<p class="nvx-note" style="margin:0">Chưa có danh mục giấy tờ của đơn vị.</p>';
    } else {
      h += gtList.map(function (gt) {
        var badgeCls = gt.pending ? 'ext-st-cho' : (gt.st === 'ok' ? 'ext-st-duyet' : (gt.st === 'miss' ? 'ext-st-tuchoi' : 'ext-st-huy'));
        var badgeTxt = gt.pending ? 'Đang chờ duyệt' : gt.label;
        var sub = gt.file_count ? ('Đã lưu ' + gt.file_count + ' file trên hệ thống') : (gt.st === 'miss' ? 'Chưa nộp bản mềm / cần bổ sung' : '');
        return '<div class="ext-doc-it">' +
          '<div class="ext-hv-body">' +
          '<div class="ext-hv-title">' + esc(gt.loai_gt) + '</div>' +
          '<div style="margin-top:3px"><span class="ext-hs-badge ' + badgeCls + '">' + esc(badgeTxt) + '</span>' + (sub ? ' <span class="ext-hist-meta">' + esc(sub) + '</span>' : '') + '</div>' +
          '</div>' +
          (gt.pending
            ? '<span class="ext-hist-meta">Chờ duyệt</span>'
            : '<button type="button" class="btn" data-ext-doc-up="' + esc(gt.loai_gt) + '">' + (gt.st === 'miss' ? 'Nộp bổ sung' : 'Nộp lại') + '</button>') +
          '</div>';
      }).join('');
    }
    h += '</section>';

    host.innerHTML = h;

    if (histHost) {
      var histList = d.history || [];
      var hh = '<div class="nvx-sec">Lịch sử thay đổi hồ sơ' + (histList.length ? ' (' + histList.length + ')' : '') + '</div>';
      hh += '<section class="nvx-card">';
      if (!histList.length) {
        hh += '<p class="nvx-note" style="margin:0">Chưa có lịch sử yêu cầu thay đổi hồ sơ nào.</p>';
      } else {
        hh += histList.map(function (it) {
          var subTxt = histSummaryText(it);
          return '<details class="ext-hist-it">' +
            '<summary>' +
            '<div class="ext-hist-sum-l">' +
            '<div class="ext-hist-sum-top"><span class="ext-hs-badge ' + stClass(it.hanh_dong) + '">' + esc(actLabel(it.hanh_dong)) + '</span>' + typeBadgeHtml(it.loai, it.thay_doi) + '<span class="ext-hist-meta">' + esc(fmtTs(it.at)) + '</span></div>' +
            (subTxt ? '<div class="ext-hist-sum-sub">' + esc(subTxt) + '</div>' : '') +
            '</div>' +
            '<span class="ext-hist-chev" aria-hidden="true">▾</span>' +
            '</summary>' +
            '<div class="ext-hist-body">' +
            (it.nguoi_ten ? '<div class="ext-hist-meta" style="margin-bottom:4px">Thực hiện: ' + esc(it.nguoi_ten) + '</div>' : '') +
            (it.ghi_chu ? '<div style="font-size:13px;margin:4px 0">Ghi chú: ' + esc(it.ghi_chu) + '</div>' : '') +
            diffHtml(it.thay_doi) +
            '</div>' +
            '</details>';
        }).join('');
      }
      hh += '</section>';
      histHost.innerHTML = hh;
    }

    var openBtn = document.getElementById('ext-hs-open');
    if (openBtn) openBtn.onclick = function () { openEditSheet(d); };

    var addHvBtn = document.getElementById('ext-hv-add');
    if (addHvBtn) addHvBtn.onclick = function () { openHocVanSheet(d, null); };

    var addDocBtn = document.getElementById('ext-doc-add');
    if (addDocBtn) addDocBtn.onclick = function () { openDocSheet(d, ''); };

    host.querySelectorAll('[data-ext-doc-up]').forEach(function (dbtn) {
      dbtn.onclick = function () {
        openDocSheet(d, dbtn.getAttribute('data-ext-doc-up'));
      };
    });

    host.querySelectorAll('[data-ext-hv-edit]').forEach(function (eb) {
      eb.onclick = function () {
        var md = eb.getAttribute('data-ext-hv-edit');
        var found = hvList.filter(function (x) { return x.ma_dong === md; })[0] || null;
        if (found) openHocVanSheet(d, found);
      };
    });

    host.querySelectorAll('.ext-hs-cancel-btn').forEach(function (cancelBtn) {
      cancelBtn.onclick = function () {
        if (!window.confirm('Bạn muốn hủy yêu cầu đang chờ duyệt này?')) return;
        var yid = cancelBtn.getAttribute('data-id');
        cancelBtn.disabled = true;
        cancelBtn.textContent = 'Đang hủy…';
        apiJson('/api/ext/hs-huy', { id: yid }).then(function (res) {
          if (!res.ok) {
            cancelBtn.disabled = false;
            cancelBtn.textContent = 'Hủy yêu cầu đang chờ';
            var pm = host.querySelector('[data-pmsg="' + yid + '"]');
            if (pm) pm.innerHTML = '<div class="ext-hs-err">' + esc(res.loi || 'Không hủy được.') + '</div>';
            return;
          }
          loadAndRender(true);
        });
      };
    });
  }

  function ensureHosts() {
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
    var histHost = document.getElementById('ext-hs-hist-box');
    if (!histHost) {
      histHost = document.createElement('div');
      histHost.id = 'ext-hs-hist-box';
      histHost.className = 'ext-hs-wrap';
      main.appendChild(histHost);
    }
    return { host: host, histHost: histHost };
  }

  function decorateMenu() {
    var hsBtn = document.querySelector('#app button[data-sub="hs"] .tx small');
    if (!hsBtn || !state.data || !state.data.ok) return;
    var hasP = (state.data.pendings && state.data.pendings.length) || state.data.pending;
    if (hasP && hsBtn.textContent.indexOf('Chờ duyệt') < 0) {
      hsBtn.innerHTML = 'Thông tin, giấy tờ đã nộp · <b style="color:#B45309">Đang chờ duyệt cập nhật</b>';
    }
  }

  function loadAndRender(force) {
    var hosts = ensureHosts();
    decorateMenu();
    if (!hosts && !document.querySelector('#app button[data-sub="hs"]')) return;
    var stale = !state.at || (Date.now() - state.at > 15000);
    if (state.data && !force) {
      if (hosts) renderPanel(hosts.host, hosts.histHost, state.data);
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
      var h2 = ensureHosts();
      if (h2) renderPanel(h2.host, h2.histHost, d);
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
        return t && t.nodeType === 1 && t.closest && (t.closest('#ext-hs-box') || t.closest('#ext-hs-hist-box') || t.closest('#ext-kpi-menu-btn') || t.closest('#sheet'));
      });
      if (internalOnly) return;
      clearTimeout(state.timer);
      state.timer = setTimeout(function () { loadAndRender(false); }, 40);
    });
    mo.observe(appEl, { childList: true, subtree: true });
    loadAndRender(false);
  }
})();`;
