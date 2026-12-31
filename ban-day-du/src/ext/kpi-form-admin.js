export const EXT_KPI_FORM_ADMIN_JS = String.raw`;(function () {
  'use strict';
  if (window.__extKpiFormAdminLoaded) return;
  window.__extKpiFormAdminLoaded = true;

  var fst = {
    ctx: null,
    uid: '',
    subTab: 'builder', // builder | tickets | submissions
    forms: [],
    kho: [],
    tickets: [],
    submissions: [],
    adjustments: [],
    editForm: null,
    fltFormId: '',
    fltMaNv: '',
    thang: new Date().toISOString().slice(0, 7),
    loadedUid: '',
    msg: '',
    err: ''
  };

  function api(path, opts) {
    var o = opts || {};
    var headers = o.headers || {};
    if (o.body && typeof o.body === 'object' && !(o.body instanceof FormData)) {
      headers['content-type'] = 'application/json';
      o.body = JSON.stringify(o.body);
    }
    o.headers = headers;
    o.credentials = 'same-origin';
    return fetch(path, o).then(function (r) {
      return r.json().then(function (d) {
        if (d && !d.error && d.loi) d.error = d.loi;
        return d;
      }).catch(function () { return { ok: false, error: 'Lỗi phản hồi JSON (' + r.status + ')' }; });
    });
  }

  function globalUnitId() {
    var sel = document.getElementById('unitSel');
    if (!sel || !sel.value || sel.value === 'all') return '';
    return sel.value;
  }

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

  function loadAll(api, uid) {
    return Promise.all([
      api('/api/ext/kpi/forms?uid=' + encodeURIComponent(uid)),
      api('/api/ext/kpi/kho?uid=' + encodeURIComponent(uid)),
      api('/api/ext/kpi/forms/tickets?uid=' + encodeURIComponent(uid) + '&form_id=' + encodeURIComponent(fst.fltFormId)),
      api('/api/ext/kpi/form/submissions?uid=' + encodeURIComponent(uid) + '&thang=' + encodeURIComponent(fst.thang) + '&form_id=' + encodeURIComponent(fst.fltFormId) + '&ma_nv=' + encodeURIComponent(fst.fltMaNv))
    ]).then(function (rs) {
      fst.loadedUid = uid;
      if (rs[0] && rs[0].ok) fst.forms = rs[0].items || [];
      if (rs[1] && rs[1].ok) fst.kho = rs[1].items || [];
      if (rs[2] && rs[2].ok) fst.tickets = rs[2].items || [];
      if (rs[3] && rs[3].ok) {
        fst.submissions = rs[3].submissions || [];
        fst.adjustments = rs[3].adjustments || [];
      }
    });
  }

  window.__extKpiFormAdminMount = function (bd, st, api, redraw) {
    var uid = st.uid;
    if (!uid) { bd.innerHTML = '<div class="ext-kpi-box">Chưa chọn đơn vị.</div>'; return; }

    function render() {
      var perms = st.perms || {};
      var canForm = !!(perms.kpi_form || perms.kpi_template);
      var canQa = !!(perms.kpi_qa || perms.kpi_cham);
      var canCham = !!perms.kpi_cham;

      var subTabs =
        '<div class="ext-kpi-tabs" style="margin-bottom:12px">' +
          '<button type="button" class="btn ' + (fst.subTab === 'builder' ? 'btn-pri' : 'btn-soft') + '" data-fst="builder">Thiết kế Form (' + fst.forms.length + ')</button>' +
          '<button type="button" class="btn ' + (fst.subTab === 'tickets' ? 'btn-pri' : 'btn-soft') + '" data-fst="tickets">Vé QR / Link Public 1 lần</button>' +
          '<button type="button" class="btn ' + (fst.subTab === 'submissions' ? 'btn-pri' : 'btn-soft') + '" data-fst="submissions">Bản ghi nộp &amp; Chấm +/- (' + fst.submissions.length + ')</button>' +
        '</div>';

      var body = '';
      if (fst.subTab === 'builder') {
        var khoOpts = '<option value="">-- Không gắn tiêu chí --</option>' + (fst.kho || []).map(function (k) {
          return '<option value="' + esc(k.id) + '"' + (fst.editForm && fst.editForm.kho_id === k.id ? ' selected' : '') + '>' + esc(k.ma + ' - ' + k.ten) + '</option>';
        }).join('');

        var formEditor = '';
        if (canForm && fst.editForm) {
          var ef = fst.editForm;
          var sc = ef.score_cfg || { mode: 'direct', field_key: '', formula: '' };
          var fldRows = (ef.fields || []).map(function (f, idx) {
            var optStr = (f.options || []).map(function (o) {
              return o.label + (o.score != null && o.score !== '' ? ('|' + o.score) : '');
            }).join('\n');
            var needOpts = f.type === 'select' || f.type === 'radio' || f.type === 'checkbox_group';
            return '<div class="ext-kpi-box" style="margin-bottom:8px;padding:10px">' +
              '<div class="ext-kpi-row">' +
                '<input class="ext-kpi-inp kf-fkey" style="width:120px" placeholder="key (VD: so_hs)" value="' + esc(f.key || '') + '">' +
                '<input class="ext-kpi-inp kf-flbl" style="flex:1;min-width:160px" placeholder="Nhãn hiển thị *" value="' + esc(f.label || '') + '">' +
                '<select class="ext-kpi-inp kf-ftype" style="width:155px">' +
                  '<option value="text"' + (f.type === 'text' ? ' selected' : '') + '>Chữ ngắn (text)</option>' +
                  '<option value="textarea"' + (f.type === 'textarea' ? ' selected' : '') + '>Đoạn văn (textarea)</option>' +
                  '<option value="number"' + (f.type === 'number' ? ' selected' : '') + '>Số (number)</option>' +
                  '<option value="date"' + (f.type === 'date' ? ' selected' : '') + '>Ngày (date picker)</option>' +
                  '<option value="rating_5"' + (f.type === 'rating_5' ? ' selected' : '') + '>Đánh giá 1-5 sao</option>' +
                  '<option value="checkbox"' + (f.type === 'checkbox' ? ' selected' : '') + '>Checkbox đơn</option>' +
                  '<option value="checkbox_group"' + (f.type === 'checkbox_group' ? ' selected' : '') + '>Checklist nhiều mục</option>' +
                  '<option value="radio"' + (f.type === 'radio' ? ' selected' : '') + '>Chọn 1 (Radio)</option>' +
                  '<option value="select"' + (f.type === 'select' ? ' selected' : '') + '>Danh sách (Select)</option>' +
                  '<option value="photo"' + (f.type === 'photo' ? ' selected' : '') + '>Chụp / Tải ảnh (R2)</option>' +
                  '<option value="files"' + (f.type === 'files' ? ' selected' : '') + '>Đính kèm nhiều file (R2)</option>' +
                '</select>' +
                '<label style="display:inline-flex;align-items:center;gap:4px;font-size:12.5px"><input type="checkbox" class="kf-freq"' + (f.required ? ' checked' : '') + '> Bắt buộc</label>' +
                '<button type="button" class="btn btn-soft" title="Lên" data-kfup="' + idx + '"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
                '<button type="button" class="btn btn-soft" title="Xuống" data-kfdn="' + idx + '"' + (idx === (ef.fields.length - 1) ? ' disabled' : '') + '>↓</button>' +
                '<button type="button" class="btn btn-soft" title="Nhân bản" data-kfdup="' + idx + '">Nhân bản</button>' +
                '<button type="button" class="btn btn-soft" data-kfdel="' + idx + '">Xóa</button>' +
              '</div>' +
              '<div class="ext-kpi-row" style="margin-top:6px;margin-bottom:0">' +
                '<input class="ext-kpi-inp kf-fph" style="flex:1;min-width:160px" placeholder="Placeholder gợi ý (tùy chọn)" value="' + esc(f.placeholder || '') + '">' +
                '<input class="ext-kpi-inp kf-fdef" style="flex:1;min-width:160px" placeholder="Giá trị mặc định (VD: 1, today)" value="' + esc(f.default_value == null ? '' : f.default_value) + '">' +
              '</div>' +
              (needOpts ? ('<div style="margin-top:6px"><label class="ext-kpi-lbl">Các lựa chọn (mỗi dòng: <code>Nhãn</code> hoặc <code>Nhãn|điểm</code>)</label><textarea class="ext-kpi-inp kf-fopts" rows="3" style="width:100%">' + esc(optStr) + '</textarea></div>') : '<textarea class="kf-fopts" style="display:none"></textarea>') +
            '</div>';
          }).join('');

          formEditor =
            '<div class="ext-kpi-box">' +
              '<h3 style="margin:0 0 10px;font-size:15px">' + (ef.id ? 'Sửa Form báo cáo KPI' : 'Tạo Form báo cáo KPI mới') + '</h3>' +
              '<div class="ext-kpi-grid">' +
                '<div><label class="ext-kpi-lbl">Mã Form *</label><input id="kf-ma" class="ext-kpi-inp" style="width:100%" value="' + esc(ef.ma || '') + '" placeholder="VD: FORM_CSKH"></div>' +
                '<div><label class="ext-kpi-lbl">Tên Form *</label><input id="kf-ten" class="ext-kpi-inp" style="width:100%" value="' + esc(ef.ten || '') + '" placeholder="VD: Đánh giá hài lòng CSKH"></div>' +
                '<div><label class="ext-kpi-lbl">Loại Form</label><select id="kf-loai" class="ext-kpi-inp" style="width:100%">' +
                  '<option value="nv_report"' + (ef.loai_form === 'nv_report' ? ' selected' : '') + '>Nhân viên báo cáo công việc</option>' +
                  '<option value="public_rate"' + (ef.loai_form === 'public_rate' ? ' selected' : '') + '>Public QR/Link (Khách hàng/Phụ huynh)</option>' +
                '</select></div>' +
                '<div id="kf-pubmode-wrap" style="' + (ef.loai_form === 'public_rate' ? '' : 'display:none') + '"><label class="ext-kpi-lbl">Chế độ Public Link</label><select id="kf-pubmode" class="ext-kpi-inp" style="width:100%">' +
                  '<option value="open"' + (ef.public_mode !== 'ticket' ? ' selected' : '') + '>Mở tự do (chống spam theo IP)</option>' +
                  '<option value="ticket"' + (ef.public_mode === 'ticket' ? ' selected' : '') + '>Giới hạn vé 1 lần (QR riêng từng phiên)</option>' +
                '</select></div>' +
                '<div><label class="ext-kpi-lbl">Tiêu chí KPI liên kết</label><select id="kf-kho" class="ext-kpi-inp" style="width:100%">' + khoOpts + '</select></div>' +
                '<div><label class="ext-kpi-lbl">Tổng hợp điểm cuối tháng</label><select id="kf-chedo" class="ext-kpi-inp" style="width:100%">' +
                  '<option value="avg"' + (ef.che_do_tinh === 'avg' ? ' selected' : '') + '>Trung bình cộng (AVG)</option>' +
                  '<option value="sum"' + (ef.che_do_tinh === 'sum' ? ' selected' : '') + '>Tổng điểm / khối lượng (SUM)</option>' +
                  '<option value="max"' + (ef.che_do_tinh === 'max' ? ' selected' : '') + '>Thành tích cao nhất (MAX)</option>' +
                  '<option value="min"' + (ef.che_do_tinh === 'min' ? ' selected' : '') + '>Chỉ số thấp nhất (MIN)</option>' +
                  '<option value="count"' + (ef.che_do_tinh === 'count' ? ' selected' : '') + '>Đếm số lượt báo cáo (COUNT)</option>' +
                  '<option value="pct_target"' + (ef.che_do_tinh === 'pct_target' ? ' selected' : '') + '>% so với Mục tiêu tháng (SUM / Mục tiêu)</option>' +
                '</select></div>' +
              '</div>' +
              '<div style="margin-top:8px"><label class="ext-kpi-lbl">Mô tả / Hướng dẫn điền form (hỗ trợ định dạng chữ &amp; chèn ảnh)</label>' +
                '<div id="kf-mota-tb" style="display:flex;flex-wrap:wrap;gap:4px;padding:6px;border:1px solid var(--line,#cbd5e1);border-bottom:0;border-radius:8px 8px 0 0;background:#f8fafc;align-items:center">' +
                  '<button type="button" class="btn btn-soft" style="padding:3px 8px;font-weight:700" data-kf-cmd="bold" title="In đậm">B</button>' +
                  '<button type="button" class="btn btn-soft" style="padding:3px 8px;font-style:italic" data-kf-cmd="italic" title="In nghiêng">I</button>' +
                  '<button type="button" class="btn btn-soft" style="padding:3px 8px;text-decoration:underline" data-kf-cmd="underline" title="Gạch chân">U</button>' +
                  '<button type="button" class="btn btn-soft" style="padding:3px 8px" data-kf-cmd="insertUnorderedList" title="Danh sách gạch đầu dòng">• List</button>' +
                  '<button type="button" class="btn btn-soft" style="padding:3px 8px" data-kf-cmd="insertOrderedList" title="Danh sách đánh số">1. List</button>' +
                  '<select id="kf-mota-clr" class="ext-kpi-inp" style="padding:3px 6px;font-size:12px;width:auto" title="Màu chữ">' +
                    '<option value="">Màu chữ</option>' +
                    '<option value="#0f172a">Đen</option>' +
                    '<option value="#dc2626">Đỏ</option>' +
                    '<option value="#16a34a">Xanh lá</option>' +
                    '<option value="#2563eb">Xanh dương</option>' +
                    '<option value="#d97706">Cam</option>' +
                  '</select>' +
                  '<button type="button" class="btn btn-soft" style="padding:3px 8px" id="kf-mota-img-btn" title="Tải ảnh lên và chèn vào hướng dẫn">🖼 Chèn ảnh</button>' +
                  '<input type="file" id="kf-mota-img-in" accept="image/*" style="display:none">' +
                  '<button type="button" class="btn btn-soft" style="padding:3px 8px" data-kf-cmd="removeFormat" title="Xóa định dạng">Xóa style</button>' +
                '</div>' +
                '<div id="kf-mota-ed" contenteditable="true" class="ext-kpi-inp" style="width:100%;min-height:84px;max-height:260px;overflow-y:auto;border-radius:0 0 8px 8px;padding:8px 10px;line-height:1.5;background:#fff">' + (ef.mo_ta || '') + '</div>' +
              '</div>' +
              '<div style="margin-top:12px"><label class="ext-kpi-lbl">Các trường dữ liệu của Form (mỗi form có cấu trúc trường riêng)</label>' + fldRows +
              '<button type="button" id="kf-add-fld" class="btn btn-soft">+ Thêm trường</button></div>' +
              '<div class="ext-kpi-box" style="margin-top:12px;background:#fff">' +
                '<label class="ext-kpi-lbl">Cách tính điểm cho mỗi bản ghi (tách biệt với dữ liệu nhập)</label>' +
                '<div class="ext-kpi-grid">' +
                  '<div><label class="ext-kpi-lbl">Chế độ quy đổi điểm</label><select id="kf-scmode" class="ext-kpi-inp" style="width:100%">' +
                    '<option value="direct"' + (sc.mode === 'direct' ? ' selected' : '') + '>Lấy trực tiếp từ 1 trường</option>' +
                    '<option value="checklist"' + (sc.mode === 'checklist' ? ' selected' : '') + '>Tỷ lệ % Checklist đạt (tick hết = 100%)</option>' +
                    '<option value="formula"' + (sc.mode === 'formula' ? ' selected' : '') + '>Công thức tùy chỉnh (VD: so_hs * so_gio)</option>' +
                  '</select></div>' +
                  '<div><label class="ext-kpi-lbl">Tên biến trường (nếu lấy trực tiếp)</label><input id="kf-scfk" class="ext-kpi-inp" style="width:100%" value="' + esc(sc.field_key || '') + '" placeholder="VD: so_bai"></div>' +
                  '<div><label class="ext-kpi-lbl">Công thức (hỗ trợ +, -, *, /, &gt;=, &lt;, ==, if(đk, đúng, sai), so_file)</label><input id="kf-scfm" class="ext-kpi-inp" style="width:100%" value="' + esc(sc.formula || '') + '" placeholder="VD: if(file_kich_ban >= so_kich_ban, so_hs * thoi_luong, so_hs * thoi_luong * 0.5)"></div>' +
                '</div>' +
                (function () {
                  var dateFlds = (ef.fields || []).filter(function (f) { return f && f.type === 'date' && f.key; });
                  var wkOpts = '<option value="">-- Không (NV tự chọn tuần) --</option>' + dateFlds.map(function (df) {
                    return '<option value="' + esc(df.key) + '"' + (sc.week_date_field === df.key ? ' selected' : '') + '>' + esc((df.label || df.key) + ' (' + df.key + ')') + '</option>';
                  }).join('');
                  return '<div class="ext-kpi-grid" style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--line,#e2e8f0)">' +
                    '<div><label class="ext-kpi-lbl">Tự xác định Tuần nộp form theo trường Ngày</label><select id="kf-wk-df" class="ext-kpi-inp" style="width:100%">' + wkOpts + '</select></div>' +
                    '<div style="display:flex;align-items:flex-end;padding-bottom:6px"><label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer"><input type="checkbox" id="kf-wk-hide"' + (sc.hide_week_select ? ' checked' : '') + '> Ẩn ô chọn Tuần nộp form trên app NV</label></div>' +
                  '</div>';
                })() +
              '</div>' +
              (function () {
                var al = sc.alert_cfg || {};
                return '<div class="ext-kpi-box" style="margin-top:10px;background:#fff">' +
                  '<label class="ext-kpi-lbl">Thiết lập cảnh báo tự động (tùy chọn — hiển thị trên app nhân viên &amp; quản trị)</label>' +
                  '<div class="ext-kpi-grid">' +
                    '<div><label class="ext-kpi-lbl">Điều kiện cảnh báo (công thức if trả về true / false)</label><input id="kf-al-fm" class="ext-kpi-inp" style="width:100%" value="' + esc(al.formula || '') + '" placeholder="VD: if(file_kich_ban &lt; so_kich_ban, true, false)"></div>' +
                    '<div><label class="ext-kpi-lbl">Nội dung hiển thị khi kết quả TRUE</label><input id="kf-al-true" class="ext-kpi-inp" style="width:100%" value="' + esc(al.msg_true || '') + '" placeholder="VD: Thiếu file kịch bản — điểm chỉ tính 50%"></div>' +
                    '<div><label class="ext-kpi-lbl">Nội dung hiển thị khi kết quả FALSE</label><input id="kf-al-false" class="ext-kpi-inp" style="width:100%" value="' + esc(al.msg_false || '') + '" placeholder="Để trống nếu không cần hiện khi false"></div>' +
                  '</div>' +
                '</div>';
              })() +
              '<div class="ext-acts">' +
                '<button type="button" id="kf-cancel" class="btn btn-soft">Hủy</button>' +
                '<button type="button" id="kf-save" class="btn btn-pri">Lưu Form</button>' +
              '</div>' +
            '</div>';
        }

        var rows = (fst.forms || []).map(function (f) {
          var pubUrl = f.public_token ? (location.origin + '/f/' + f.public_token) : '';
          var linkHtml = f.loai_form === 'public_rate' && f.public_mode !== 'ticket' && pubUrl
            ? '<div class="ext-req-meta"><a href="' + esc(pubUrl) + '" target="_blank" rel="noopener">Mở link Public ↗</a></div>'
            : (f.loai_form === 'public_rate' ? '<div class="ext-req-meta">Chế độ vé 1 lần (tạo ở tab Vé QR)</div>' : '<div class="ext-req-meta">Form nội bộ nhân viên</div>');
          return '<tr>' +
            '<td><b>' + esc(f.ma) + '</b></td>' +
            '<td><b>' + esc(f.ten) + '</b>' + linkHtml + '</td>' +
            '<td>' + esc(f.loai_form === 'public_rate' ? 'Public QR/Link' : 'NV báo cáo') + '</td>' +
            '<td>' + esc((f.che_do_tinh || 'avg').toUpperCase()) + '</td>' +
            '<td>' + (f.fields ? f.fields.length : 0) + ' trường</td>' +
            '<td><span class="ext-kpi-badge ' + (f.active ? 'ext-kb-on' : 'ext-kb-off') + '">' + (f.active ? 'Đang dùng' : 'Đã tắt') + '</span></td>' +
            '<td>' + (canForm ? '<button type="button" class="btn btn-soft" data-kfedit="' + esc(f.id) + '">Sửa</button> ' +
              '<button type="button" class="btn btn-soft" data-kftog="' + esc(f.id) + '" data-act="' + (f.active ? '0' : '1') + '">' + (f.active ? 'Tắt' : 'Bật') + '</button>' : '') + '</td>' +
          '</tr>';
        }).join('') || '<tr><td colspan="7" style="color:var(--muted)">Chưa có Form nào.</td></tr>';

        body =
          (canForm && !fst.editForm ? '<div class="ext-kpi-row" style="margin-bottom:10px"><button type="button" id="kf-add-gv" class="btn btn-soft">+ Mẫu Báo cáo buổi dạy (Giáo viên)</button><button type="button" id="kf-add" class="btn btn-pri">+ Tạo Form báo cáo KPI</button></div>' : '') +
          formEditor +
          '<div class="ext-kpi-tbl-wrap"><table class="ext-tbl"><thead><tr><th>Mã</th><th>Tên Form</th><th>Loại</th><th>Tổng hợp</th><th>Số trường</th><th>Trạng thái</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
      } else if (fst.subTab === 'tickets') {
        var pubForms = (fst.forms || []).filter(function (f) { return f.loai_form === 'public_rate' && f.active; });
        var fOpts = pubForms.map(function (f) {
          return '<option value="' + esc(f.id) + '">' + esc(f.ten + ' (' + f.ma + ')') + '</option>';
        }).join('');
        var tkRows = (fst.tickets || []).map(function (t) {
          var fullUrl = location.origin + '/f/' + t.token;
          var used = Number(t.used_count) >= Number(t.max_uses);
          return '<tr>' +
            '<td><b>' + esc(t.ma_nv) + '</b></td>' +
            '<td>' + esc(t.ref_code || '–') + '</td>' +
            '<td><a href="' + esc(fullUrl) + '" target="_blank" rel="noopener">' + esc('/f/' + t.token) + '</a></td>' +
            '<td><span class="ext-kpi-badge ' + (used ? 'ext-kb-off' : 'ext-kb-on') + '">' + (used ? 'Đã dùng' : 'Chưa dùng') + '</span></td>' +
            '<td>' + esc(fmtTs(t.tao)) + '</td>' +
          '</tr>';
        }).join('') || '<tr><td colspan="5" style="color:var(--muted)">Chưa có vé nào được cấp.</td></tr>';

        body =
          '<div class="ext-kpi-box">' +
            '<h3 style="margin:0 0 8px;font-size:15px">Cấp link / QR đánh giá 1 lần cho khách hàng / phụ huynh</h3>' +
            '<div class="ext-kpi-grid">' +
              '<div><label class="ext-kpi-lbl">Form Public *</label><select id="ktk-form" class="ext-kpi-inp" style="width:100%">' + (fOpts || '<option value="">Chưa có Form Public</option>') + '</select></div>' +
              '<div><label class="ext-kpi-lbl">Mã nhân viên được đánh giá *</label><input id="ktk-nv" class="ext-kpi-inp" style="width:100%" placeholder="VD: NV001"></div>' +
              '<div><label class="ext-kpi-lbl">Mã phiên / Tên phụ huynh (phân biệt link)</label><input id="ktk-ref" class="ext-kpi-inp" style="width:100%" placeholder="VD: CSKH-2812-01"></div>' +
              '<div><label class="ext-kpi-lbl">Hiệu lực (giờ)</label><input id="ktk-ttl" type="number" class="ext-kpi-inp" style="width:100%" value="72"></div>' +
            '</div>' +
            '<div class="ext-acts"><button type="button" id="ktk-issue" class="btn btn-pri">Tạo link 1 lần</button></div>' +
          '</div>' +
          '<div class="ext-kpi-tbl-wrap"><table class="ext-tbl"><thead><tr><th>Mã NV</th><th>Mã phiên / Ref</th><th>Link đánh giá</th><th>Trạng thái</th><th>Ngày tạo</th></tr></thead><tbody>' + tkRows + '</tbody></table></div>';
      } else {
        var allFormOpts = '<option value="">-- Tất cả Form --</option>' + (fst.forms || []).map(function (f) {
          return '<option value="' + esc(f.id) + '"' + (fst.fltFormId === f.id ? ' selected' : '') + '>' + esc(f.ten) + '</option>';
        }).join('');
        var formNameMap = {};
        (fst.forms || []).forEach(function (f) { formNameMap[f.id] = f.ten; });

        var subRows = (fst.submissions || []).map(function (s) {
          var dataSummary = Object.keys(s.data || {}).map(function (k) {
            var v = s.data[k];
            return esc(k) + ': <b>' + esc(Array.isArray(v) ? v.join(', ') : v) + '</b>';
          }).join(' · ');
          var filesHtml = (s.files || []).map(function (fl) {
            return '<a href="/api/ext/kpi/form/file?key=' + encodeURIComponent(fl.key) + '" target="_blank" rel="noopener" style="margin-right:6px;font-size:12px">📷 ' + esc(fl.ten || 'Ảnh') + '</a>';
          }).join('');
          var adjHtml = (fst.adjustments || []).filter(function (a) { return a.sub_id === s.id; }).map(function (a) {
            var evLinks = (a.files || []).map(function (fl) {
              return ' <a href="/api/ext/kpi/form/file?key=' + encodeURIComponent(fl.key) + '" target="_blank" rel="noopener">[Ảnh bằng chứng]</a>';
            }).join('');
            return '<div class="ext-req-meta" style="color:#b45309">• ' + esc(a.vai_tro.toUpperCase()) + ' (' + esc(a.nguoi_tao) + '): <b>' + (a.diem_delta > 0 ? '+' : '') + esc(a.diem_delta) + '</b> — ' + esc(a.ly_do) + evLinks + '</div>';
          }).join('');
          var lockBadge = s.locked
            ? '<span class="ext-kpi-badge ext-kb-off">Đã khóa</span>'
            : '<span class="ext-kpi-badge ext-kb-on">Chưa khóa</span>';
          var actBtns = canQa
            ? '<button type="button" class="btn btn-soft" data-kadj="' + esc(s.id) + '" data-nv="' + esc(s.ma_nv) + '" data-kho="' + esc(s.kho_id) + '">+/- Điểm</button> ' +
              '<button type="button" class="btn btn-soft" data-klock="' + esc(s.id) + '" data-act="' + (s.locked ? '0' : '1') + '">' + (s.locked ? 'Mở khóa' : 'Khóa') + '</button>'
            : '';
          var warnHtml = s.canh_bao
            ? '<div class="ext-req-meta" style="color:#b45309;font-weight:600;margin-top:3px">⚠️ ' + esc(s.canh_bao) + '</div>'
            : '';
          return '<tr>' +
            '<td><b>' + esc(s.ma_nv) + '</b><div class="ext-req-meta">' + esc(s.tuan) + ' · ' + esc(fmtTs(s.tao)) + '</div><div>' + lockBadge + '</div></td>' +
            '<td><b>' + esc(formNameMap[s.form_id] || s.form_id) + '</b><div class="ext-req-meta">Nguồn: ' + esc(s.nguoi_nop) + '</div></td>' +
            '<td><div style="font-size:12.5px">' + dataSummary + '</div>' + filesHtml + warnHtml + adjHtml + '</td>' +
            '<td>Gốc: <b>' + esc(s.diem_goc) + '</b><br>Điều chỉnh: <b>' + esc(s.diem_dieu_chinh) + '</b><br>Cuối: <b style="color:var(--pri,#2F7D4F)">' + esc(s.diem_cuoi) + '</b></td>' +
            '<td>' + actBtns + '</td>' +
          '</tr>';
        }).join('') || '<tr><td colspan="5" style="color:var(--muted)">Chưa có bản ghi nào trong tháng này.</td></tr>';

        body =
          '<div class="ext-kpi-box">' +
            '<div class="ext-kpi-row">' +
              '<input id="kfs-thang" type="month" class="ext-kpi-inp" value="' + esc(fst.thang) + '">' +
              '<select id="kfs-form" class="ext-kpi-inp">' + allFormOpts + '</select>' +
              '<input id="kfs-nv" class="ext-kpi-inp" placeholder="Lọc mã NV..." value="' + esc(fst.fltMaNv) + '">' +
              '<button type="button" id="kfs-reload" class="btn btn-soft">Lọc</button>' +
              '<a id="kfs-export" class="btn btn-soft" href="/api/ext/kpi/form/submissions/export?uid=' + encodeURIComponent(uid) + '&thang=' + encodeURIComponent(fst.thang) + '&form_id=' + encodeURIComponent(fst.fltFormId) + '&ma_nv=' + encodeURIComponent(fst.fltMaNv) + '" target="_blank" rel="noopener">Xuất CSV</a>' +
              (canQa ? '<button type="button" id="kfs-adj-total" class="btn btn-pri">+/- Điểm tổng tháng</button>' : '') +
            '</div>' +
            (canQa ? '<div class="ext-kpi-row" style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--line,#e2e8f0)">' +
              '<span style="font-size:12.5px;font-weight:600">Khóa bản ghi theo tuần (sau khi check):</span>' +
              '<input id="kfs-lock-wk" type="week" class="ext-kpi-inp" value="' + esc(fst.lockWk || '') + '">' +
              '<button type="button" id="kfs-lock-wk-btn" class="btn btn-soft">Khóa cả tuần</button>' +
              '<button type="button" id="kfs-unlock-wk-btn" class="btn btn-soft">Mở khóa tuần</button>' +
            '</div>' : '') +
          '</div>' +
          '<div id="kfs-adj-box"></div>' +
          '<div class="ext-kpi-tbl-wrap"><table class="ext-tbl"><thead><tr><th>NV / Tuần</th><th>Form / Nguồn</th><th>Dữ liệu &amp; Bằng chứng</th><th>Điểm</th><th></th></tr></thead><tbody>' + subRows + '</tbody></table></div>';
      }

      bd.innerHTML = subTabs + body;

      bd.querySelectorAll('[data-fst]').forEach(function (b) {
        b.onclick = function () { fst.subTab = b.getAttribute('data-fst'); render(); };
      });

      // Builder events
      function syncFormEditor() {
        if (!fst.editForm) return;
        fst.editForm.ma = document.getElementById('kf-ma').value;
        fst.editForm.ten = document.getElementById('kf-ten').value;
        fst.editForm.loai_form = document.getElementById('kf-loai').value;
        var pm = document.getElementById('kf-pubmode');
        if (pm) fst.editForm.public_mode = pm.value;
        fst.editForm.kho_id = document.getElementById('kf-kho').value;
        fst.editForm.che_do_tinh = document.getElementById('kf-chedo').value;
        var motaEd = document.getElementById('kf-mota-ed');
        fst.editForm.mo_ta = motaEd ? motaEd.innerHTML : '';
        var alFm = document.getElementById('kf-al-fm');
        var alTrue = document.getElementById('kf-al-true');
        var alFalse = document.getElementById('kf-al-false');
        var wkDfEl = document.getElementById('kf-wk-df');
        var wkHideEl = document.getElementById('kf-wk-hide');
        var wkDfVal = wkDfEl ? wkDfEl.value : '';
        fst.editForm.score_cfg = {
          mode: document.getElementById('kf-scmode').value,
          field_key: document.getElementById('kf-scfk').value,
          formula: document.getElementById('kf-scfm').value,
          week_date_field: wkDfVal,
          hide_week_select: !!(wkDfVal && wkHideEl && wkHideEl.checked),
          alert_cfg: {
            formula: alFm ? alFm.value : '',
            msg_true: alTrue ? alTrue.value : '',
            msg_false: alFalse ? alFalse.value : ''
          }
        };
        var fkeys = bd.querySelectorAll('.kf-fkey');
        var flbls = bd.querySelectorAll('.kf-flbl');
        var ftypes = bd.querySelectorAll('.kf-ftype');
        var freqs = bd.querySelectorAll('.kf-freq');
        var fphs = bd.querySelectorAll('.kf-fph');
        var fdefs = bd.querySelectorAll('.kf-fdef');
        var fopts = bd.querySelectorAll('.kf-fopts');
        var arr = [];
        for (var i = 0; i < fkeys.length; i++) {
          var optLines = (fopts[i] ? fopts[i].value : '').split(/\r?\n/).map(function (ln) { return ln.trim(); }).filter(Boolean);
          var opts = optLines.map(function (ln) {
            var parts = ln.split('|');
            return { label: parts[0].trim(), value: parts[0].trim(), score: parts[1] != null && parts[1] !== '' ? Number(parts[1]) : null };
          });
          arr.push({
            key: fkeys[i].value,
            label: flbls[i].value,
            type: ftypes[i].value,
            required: !!(freqs[i] && freqs[i].checked),
            placeholder: fphs[i] ? fphs[i].value : '',
            default_value: fdefs[i] ? fdefs[i].value : '',
            options: opts
          });
        }
        fst.editForm.fields = arr;
      }

      var loaiSel = document.getElementById('kf-loai');
      if (loaiSel) loaiSel.onchange = function () {
        var wrap = document.getElementById('kf-pubmode-wrap');
        if (wrap) wrap.style.display = loaiSel.value === 'public_rate' ? '' : 'none';
      };
      bd.querySelectorAll('.kf-ftype').forEach(function (s) {
        s.onchange = function () { syncFormEditor(); render(); };
      });
      var motaEdEl = document.getElementById('kf-mota-ed');
      if (motaEdEl) {
        bd.querySelectorAll('[data-kf-cmd]').forEach(function (b) {
          b.onmousedown = function (ev) { ev.preventDefault(); };
          b.onclick = function () {
            motaEdEl.focus();
            try { document.execCommand(b.getAttribute('data-kf-cmd'), false, null); } catch (e) {}
          };
        });
        var clrSel = document.getElementById('kf-mota-clr');
        if (clrSel) clrSel.onchange = function () {
          if (!clrSel.value) return;
          motaEdEl.focus();
          try { document.execCommand('foreColor', false, clrSel.value); } catch (e) {}
          clrSel.value = '';
        };
        var imgBtn = document.getElementById('kf-mota-img-btn');
        var imgIn = document.getElementById('kf-mota-img-in');
        if (imgBtn && imgIn) {
          imgBtn.onclick = function () { imgIn.click(); };
          imgIn.onchange = function () {
            var file = imgIn.files && imgIn.files[0];
            if (!file) return;
            var fd = new FormData();
            fd.append('file', file);
            fd.append('form_code', 'guides');
            imgBtn.disabled = true;
            imgBtn.textContent = 'Đang tải...';
            fetch('/api/ext/kpi/form/upload', { method: 'POST', credentials: 'same-origin', body: fd })
              .then(function (r) { return r.json(); })
              .then(function (ur) {
                imgBtn.disabled = false;
                imgBtn.textContent = '🖼 Chèn ảnh';
                imgIn.value = '';
                if (!ur || !ur.ok) { alert((ur && ur.error) || 'Tải ảnh thất bại'); return; }
                var imgUrl = '/api/ext/kpi/form/file?key=' + encodeURIComponent(ur.key);
                motaEdEl.focus();
                try {
                  document.execCommand('insertHTML', false, '<img src="' + esc(imgUrl) + '" style="max-width:100%;border-radius:8px;margin:6px 0;display:block">');
                } catch (e) {
                  motaEdEl.innerHTML += '<img src="' + esc(imgUrl) + '" style="max-width:100%;border-radius:8px;margin:6px 0;display:block">';
                }
              })
              .catch(function () {
                imgBtn.disabled = false;
                imgBtn.textContent = '🖼 Chèn ảnh';
                imgIn.value = '';
                alert('Lỗi tải ảnh hướng dẫn.');
              });
          };
        }
      }
      var addF = document.getElementById('kf-add');
      if (addF) addF.onclick = function () {
        fst.editForm = { ma: '', ten: '', mo_ta: '', loai_form: 'nv_report', public_mode: 'open', kho_id: '', che_do_tinh: 'avg', fields: [{ key: 'diem', label: 'Kết quả / Điểm', type: 'number', required: true, options: [] }], score_cfg: { mode: 'direct', field_key: 'diem', formula: '' } };
        render();
      };
      var addGvF = document.getElementById('kf-add-gv');
      if (addGvF) addGvF.onclick = function () {
        fst.editForm = {
          ma: 'FORM_BUOI_DAY',
          ten: 'Báo cáo buổi dạy giáo viên',
          mo_ta: 'Giáo viên nhập sau mỗi buổi dạy để cộng điểm KPI tháng',
          loai_form: 'nv_report',
          public_mode: 'open',
          kho_id: '',
          che_do_tinh: 'sum',
          fields: [
            { key: 'ngay_day', label: 'Ngày dạy', type: 'date', required: true, placeholder: '', default_value: 'today', options: [] },
            { key: 'ten_lop', label: 'Tên lớp / Khóa học', type: 'text', required: true, placeholder: 'VD: Toán 9A', default_value: '', options: [] },
            { key: 'so_hs', label: 'Số lượng học sinh', type: 'number', required: true, placeholder: 'VD: 15', default_value: '', options: [] },
            { key: 'thoi_luong', label: 'Thời lượng buổi dạy (giờ)', type: 'number', required: true, placeholder: 'VD: 1.5', default_value: '1.5', options: [] },
            { key: 'so_kich_ban', label: 'Số lượng phiếu kịch bản giảng dạy', type: 'number', required: true, placeholder: 'VD: 1', default_value: '1', options: [] },
            { key: 'file_kich_ban', label: 'File kịch bản giảng dạy đính kèm', type: 'files', required: false, placeholder: '', default_value: '', options: [] }
          ],
          score_cfg: {
            mode: 'formula',
            field_key: '',
            formula: 'if(file_kich_ban >= so_kich_ban, so_hs * thoi_luong, so_hs * thoi_luong * 0.5)',
            alert_cfg: {
              formula: 'if(file_kich_ban < so_kich_ban, true, false)',
              msg_true: 'Thiếu file kịch bản đính kèm — điểm buổi dạy chỉ tính 50%',
              msg_false: ''
            }
          }
        };
        render();
      };
      var addFld = document.getElementById('kf-add-fld');
      if (addFld) addFld.onclick = function () {
        syncFormEditor();
        fst.editForm.fields.push({ key: 'f_' + (fst.editForm.fields.length + 1), label: '', type: 'text', required: false, options: [] });
        render();
      };
      bd.querySelectorAll('[data-kfup]').forEach(function (b) {
        b.onclick = function () {
          syncFormEditor();
          var idx = Number(b.getAttribute('data-kfup'));
          if (idx > 0) {
            var tmp = fst.editForm.fields[idx - 1];
            fst.editForm.fields[idx - 1] = fst.editForm.fields[idx];
            fst.editForm.fields[idx] = tmp;
            render();
          }
        };
      });
      bd.querySelectorAll('[data-kfdn]').forEach(function (b) {
        b.onclick = function () {
          syncFormEditor();
          var idx = Number(b.getAttribute('data-kfdn'));
          if (idx < fst.editForm.fields.length - 1) {
            var tmp = fst.editForm.fields[idx + 1];
            fst.editForm.fields[idx + 1] = fst.editForm.fields[idx];
            fst.editForm.fields[idx] = tmp;
            render();
          }
        };
      });
      bd.querySelectorAll('[data-kfdup]').forEach(function (b) {
        b.onclick = function () {
          syncFormEditor();
          var idx = Number(b.getAttribute('data-kfdup'));
          var copy = JSON.parse(JSON.stringify(fst.editForm.fields[idx]));
          copy.key = (copy.key || 'f') + '_copy';
          fst.editForm.fields.splice(idx + 1, 0, copy);
          render();
        };
      });
      bd.querySelectorAll('[data-kfdel]').forEach(function (b) {
        b.onclick = function () { syncFormEditor(); fst.editForm.fields.splice(Number(b.getAttribute('data-kfdel')), 1); render(); };
      });
      var cancelF = document.getElementById('kf-cancel');
      if (cancelF) cancelF.onclick = function () { fst.editForm = null; render(); };
      var saveF = document.getElementById('kf-save');
      if (saveF) saveF.onclick = function () {
        syncFormEditor();
        api('/api/ext/kpi/forms/save', { method: 'POST', body: Object.assign({ uid: uid }, fst.editForm) }).then(function (r) {
          if (!r || !r.ok) { st.err = (r && r.error) || 'Lưu form thất bại'; redraw(); return; }
          st.err = ''; st.msg = 'Đã lưu Form báo cáo KPI.'; fst.editForm = null;
          loadAll(api, uid).then(render);
        });
      };
      bd.querySelectorAll('[data-kfedit]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-kfedit');
          fst.editForm = JSON.parse(JSON.stringify(fst.forms.filter(function (x) { return x.id === id; })[0] || null));
          render();
        };
      });
      bd.querySelectorAll('[data-kftog]').forEach(function (b) {
        b.onclick = function () {
          api('/api/ext/kpi/forms/toggle', { method: 'POST', body: { uid: uid, id: b.getAttribute('data-kftog'), active: b.getAttribute('data-act') === '1' } }).then(function () {
            loadAll(api, uid).then(render);
          });
        };
      });

      // Tickets events
      var issueBtn = document.getElementById('ktk-issue');
      if (issueBtn) issueBtn.onclick = function () {
        api('/api/ext/kpi/forms/issue-ticket', {
          method: 'POST',
          body: {
            uid: uid,
            form_id: document.getElementById('ktk-form').value,
            ma_nv: document.getElementById('ktk-nv').value,
            ref_code: document.getElementById('ktk-ref').value,
            ttl_hours: Number(document.getElementById('ktk-ttl').value || 72)
          }
        }).then(function (r) {
          if (!r || !r.ok) { st.err = (r && r.error) || 'Cấp vé thất bại'; redraw(); return; }
          st.err = ''; st.msg = 'Đã tạo link 1 lần: ' + location.origin + r.path;
          loadAll(api, uid).then(render);
        });
      };

      // Submissions filter & QA/Manager +/- modal
      var relBtn = document.getElementById('kfs-reload');
      if (relBtn) relBtn.onclick = function () {
        fst.thang = document.getElementById('kfs-thang').value || fst.thang;
        fst.fltFormId = document.getElementById('kfs-form').value;
        fst.fltMaNv = document.getElementById('kfs-nv').value;
        loadAll(api, uid).then(render);
      };

      function openAdjBox(subId, maNv, khoId) {
        var box = document.getElementById('kfs-adj-box');
        if (!box) return;
        var khoSel = '<select id="ka-kho" class="ext-kpi-inp" style="width:100%">' + (fst.kho || []).map(function (k) {
          return '<option value="' + esc(k.id) + '"' + (khoId === k.id ? ' selected' : '') + '>' + esc(k.ma + ' - ' + k.ten) + '</option>';
        }).join('') + '</select>';
        box.innerHTML =
          '<div class="ext-kpi-box" style="border-color:#d97706">' +
            '<h4 style="margin:0 0 8px">' + (subId ? ('Điều chỉnh điểm bản ghi (' + esc(maNv) + ')') : 'Điều chỉnh +/- điểm tổng tháng của nhân viên') + '</h4>' +
            '<div class="ext-kpi-grid">' +
              (subId ? '' : '<div><label class="ext-kpi-lbl">Mã nhân viên *</label><input id="ka-nv" class="ext-kpi-inp" style="width:100%" value="' + esc(maNv || '') + '"></div>') +
              (subId ? '' : '<div><label class="ext-kpi-lbl">Tiêu chí KPI *</label>' + khoSel + '</div>') +
              '<div><label class="ext-kpi-lbl">Điểm cộng/trừ (' + (canCham ? '+/-' : 'chỉ số âm -') + ')</label><input id="ka-delta" type="number" step="0.5" class="ext-kpi-inp" style="width:100%" placeholder="VD: -10 hoặc +5"></div>' +
              '<div><label class="ext-kpi-lbl">Ảnh bằng chứng (R2, tùy chọn)</label><input id="ka-file" type="file" accept="image/*" class="ext-kpi-inp" style="width:100%"></div>' +
            '</div>' +
            '<div style="margin-top:8px"><label class="ext-kpi-lbl">Lý do / Phản hồi chất lượng *</label><input id="ka-lydo" class="ext-kpi-inp" style="width:100%" placeholder="VD: Phụ huynh phản hồi chấm sai bài..."></div>' +
            '<div class="ext-acts"><button type="button" id="ka-cancel" class="btn btn-soft">Hủy</button><button type="button" id="ka-save" class="btn btn-pri">Xác nhận</button></div>' +
          '</div>';
        document.getElementById('ka-cancel').onclick = function () { box.innerHTML = ''; };
        document.getElementById('ka-save').onclick = function () {
          var fEl = document.getElementById('ka-file');
          var doPost = function (files) {
            api('/api/ext/kpi/form/adj', {
              method: 'POST',
              body: {
                uid: uid,
                thang: fst.thang,
                sub_id: subId || '',
                ma_nv: subId ? maNv : document.getElementById('ka-nv').value,
                kho_id: subId ? khoId : document.getElementById('ka-kho').value,
                diem_delta: Number(document.getElementById('ka-delta').value || 0),
                ly_do: document.getElementById('ka-lydo').value,
                files: files || []
              }
            }).then(function (r) {
              if (!r || !r.ok) { alert((r && r.error) || 'Lưu thất bại'); return; }
              box.innerHTML = '';
              loadAll(api, uid).then(render);
            });
          };
          if (fEl && fEl.files && fEl.files[0]) {
            var fd = new FormData();
            fd.append('file', fEl.files[0]);
            fetch('/api/ext/kpi/form/upload', { method: 'POST', credentials: 'same-origin', body: fd })
              .then(function (r) { return r.json(); })
              .then(function (ur) {
                if (!ur || !ur.ok) { alert((ur && ur.error) || 'Upload ảnh thất bại'); return; }
                doPost([{ key: ur.key, ten: ur.ten, mime: ur.mime, size: ur.size }]);
              });
          } else {
            doPost([]);
          }
        };
      }

      bd.querySelectorAll('[data-kadj]').forEach(function (b) {
        b.onclick = function () { openAdjBox(b.getAttribute('data-kadj'), b.getAttribute('data-nv'), b.getAttribute('data-kho')); };
      });
      var adjTot = document.getElementById('kfs-adj-total');
      if (adjTot) adjTot.onclick = function () { openAdjBox('', fst.fltMaNv, ''); };

      bd.querySelectorAll('[data-klock]').forEach(function (b) {
        b.onclick = function () {
          api('/api/ext/kpi/form/lock', {
            method: 'POST',
            body: { uid: uid, id: b.getAttribute('data-klock'), lock: b.getAttribute('data-act') === '1' }
          }).then(function (r) {
            if (!r || !r.ok) { alert((r && r.error) || 'Thao tác thất bại'); return; }
            loadAll(api, uid).then(render);
          });
        };
      });

      function doBulkWeekLock(lock) {
        var wkEl = document.getElementById('kfs-lock-wk');
        var wk = wkEl ? wkEl.value : '';
        if (!wk) { alert('Vui lòng chọn tuần cần ' + (lock ? 'khóa' : 'mở khóa')); return; }
        fst.lockWk = wk;
        api('/api/ext/kpi/form/lock', {
          method: 'POST',
          body: { uid: uid, thang: fst.thang, tuan: wk, form_id: fst.fltFormId, ma_nv: fst.fltMaNv, lock: lock }
        }).then(function (r) {
          if (!r || !r.ok) { alert((r && r.error) || 'Thao tác thất bại'); return; }
          st.msg = (lock ? 'Đã khóa ' : 'Đã mở khóa ') + (r.updated || 0) + ' bản ghi tuần ' + wk;
          loadAll(api, uid).then(render);
        });
      }
      var lWkBtn = document.getElementById('kfs-lock-wk-btn');
      if (lWkBtn) lWkBtn.onclick = function () { doBulkWeekLock(true); };
      var ulWkBtn = document.getElementById('kfs-unlock-wk-btn');
      if (ulWkBtn) ulWkBtn.onclick = function () { doBulkWeekLock(false); };
    }

    if (fst.loadedUid !== uid || !fst.forms.length) {
      bd.innerHTML = '<div class="ext-kpi-box">Đang tải quản lý Form báo cáo...</div>';
      loadAll(api, uid).then(render);
    } else {
      render();
    }
  };

  function ensureFormNav() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    var grp = document.getElementById('ext-grp-danhgia');
    if (!grp) return;
    var body = grp.querySelector('.tg-b');
    if (!body) return;
    var isOn = location.hash === '#ext-kpi-forms';
    var btn = document.getElementById('ext-nav-kpi-forms');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ext-nav-kpi-forms';
      btn.className = 'nav-item' + (isOn ? ' active' : '');
      btn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>' +
        '<span>Form báo cáo KPI</span>';
      btn.onclick = function (e) {
        e.preventDefault();
        document.body.classList.remove('nav-open');
        if (location.hash !== '#ext-kpi-forms') location.hash = '#ext-kpi-forms';
        else renderStandalonePage();
      };
      body.appendChild(btn);
      var cntEl = grp.querySelector('.tg-n');
      if (cntEl) cntEl.textContent = String(body.querySelectorAll('.nav-item').length);
    }
    if (isOn) {
      grp.classList.remove('closed');
      grp.classList.add('cur');
      nav.querySelectorAll('.tg.cur').forEach(function (el) { if (el !== grp) el.classList.remove('cur'); });
      nav.querySelectorAll('.nav-item.active').forEach(function (el) {
        if (el !== btn) { el.classList.remove('active'); el.removeAttribute('aria-current'); }
      });
      btn.classList.add('active');
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.classList.remove('active');
      btn.removeAttribute('aria-current');
    }
  }

  function renderStandalonePage() {
    if (location.hash !== '#ext-kpi-forms') return;
    var pg = document.getElementById('page');
    if (!pg) return;
    ensureFormNav();
    var crumb = document.getElementById('crumb');
    if (crumb) crumb.innerHTML = 'Đánh giá nhân viên <i>/</i> <b>Form báo cáo KPI</b>';
    var br = document.getElementById('brName');
    document.title = 'Form báo cáo KPI · ' + ((br && br.textContent) || 'Quản lý nhân sự');

    var gUid = globalUnitId();
    if (!fst.ctx || (gUid && gUid !== fst.uid)) {
      pg.innerHTML = '<div id="ext-kpi-forms-loading" class="card card-pad">Đang tải cấu hình Form báo cáo KPI...</div>';
      var q = gUid ? ('?uid=' + encodeURIComponent(gUid)) : '';
      api('/api/ext/kpi/context' + q).then(function (r) {
        if (!r || !r.ok) {
          pg.innerHTML = '<div class="card card-pad"><div class="ext-err">' + esc((r && r.error) || 'Không tải được dữ liệu.') + '</div></div>';
          return;
        }
        fst.ctx = r;
        fst.uid = r.uid || (r.units && r.units[0] ? r.units[0].uid : '');
        renderStandalonePage();
      });
      return;
    }

    var notice = '';
    if (fst.err) notice += '<div class="ext-err" style="margin-bottom:10px">' + esc(fst.err) + '</div>';
    if (fst.msg) notice += '<div class="ext-ok" style="margin-bottom:10px">' + esc(fst.msg) + '</div>';

    pg.innerHTML =
      '<div class="page-head"><div><h1>Form báo cáo KPI</h1><p>Thiết kế form báo cáo động, cấp vé QR/Link Public 1 lần và chấm điểm +/- kèm bằng chứng.</p></div></div>' +
      '<div class="card card-pad">' +
        notice +
        '<div id="ext-kpi-forms-body"></div>' +
      '</div>';

    var bd = document.getElementById('ext-kpi-forms-body');
    if (bd) {
      window.__extKpiFormAdminMount(bd, { uid: fst.uid, perms: fst.ctx.perms || {}, err: fst.err, msg: fst.msg }, api, function () {
        renderStandalonePage();
      });
    }
  }

  function initStandalone() {
    ensureFormNav();
    if (location.hash === '#ext-kpi-forms') renderStandalonePage();
    var navEl = document.getElementById('nav');
    if (navEl && window.MutationObserver) {
      new MutationObserver(function () {
        ensureFormNav();
      }).observe(navEl, { childList: true, subtree: true });
    }
    var pgEl = document.getElementById('page');
    if (pgEl && window.MutationObserver) {
      new MutationObserver(function () {
        if (location.hash === '#ext-kpi-forms' && !document.getElementById('ext-kpi-forms-body') && !document.getElementById('ext-kpi-forms-loading')) {
          setTimeout(renderStandalonePage, 0);
        }
      }).observe(pgEl, { childList: true });
    }
    window.addEventListener('hashchange', function () {
      if (location.hash === '#ext-kpi-forms') setTimeout(renderStandalonePage, 0);
      else ensureFormNav();
    });
    document.addEventListener('change', function (e) {
      if (e && e.target && e.target.id === 'unitSel') {
        var gUid = globalUnitId();
        if (gUid && gUid !== fst.uid) {
          fst.uid = gUid;
          fst.ctx = null;
          fst.loadedUid = '';
          if (location.hash === '#ext-kpi-forms') renderStandalonePage();
        }
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initStandalone);
  else initStandalone();
})();`;
