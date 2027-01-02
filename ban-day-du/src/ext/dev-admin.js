export const EXT_DEV_ADMIN_JS = String.raw`;(function () {
  'use strict';
  if (window.__extDevAdminLoaded) return;
  window.__extDevAdminLoaded = true;

  var state = { tab: 'alerts', q: '', data: null, loading: false, msg: '', err: '' };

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

  function api(url, body) {
    var opt = { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opt.headers['content-type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return fetch(url, opt).then(function (r) {
      return r.json().catch(function () { return { ok: false, loi: 'Lỗi phản hồi (' + r.status + ')' }; });
    });
  }

  function loadOverview(host) {
    if (state.loading) return;
    state.loading = true;
    api('/api/ext/dev/admin/overview').then(function (res) {
      state.loading = false;
      if (!res || !res.ok) {
        state.err = (res && res.loi) || 'Không tải được dữ liệu bảo mật thiết bị.';
      } else {
        state.data = res;
        state.err = '';
      }
      draw(host);
    }).catch(function () {
      state.loading = false;
      state.err = 'Lỗi kết nối máy chủ.';
      draw(host);
    });
  }

  function draw(host) {
    if (!host || !document.body.contains(host)) return;
    if (!state.data && !state.err) {
      host.innerHTML = '<p class="ext-req-meta">Đang tải cấu hình khóa thiết bị & cảnh báo…</p>';
      return;
    }
    var d = state.data || { cfg: {}, devices: [], passkeys: [], alerts: [], can_manage: false };
    var cfg = d.cfg || {};
    var can = !!d.can_manage;
    var q = (state.q || '').trim().toLowerCase();

    var unresolvedAlerts = (d.alerts || []).filter(function (a) { return !a.xu_ly; }).length;
    var pendingDevs = (d.devices || []).filter(function (x) { return x.trang_thai === 'pending'; }).length;

    var h = '';
    if (state.err) h += '<div class="ext-err" style="margin-bottom:10px">' + esc(state.err) + '</div>';
    if (state.msg) h += '<div class="ext-ok" style="margin-bottom:10px">' + esc(state.msg) + '</div>';

    // Policy form
    h += '<div style="padding:12px 14px;border:1px solid var(--line,#e2e8f0);border-radius:12px;margin-bottom:14px;background:var(--paper,#fbfcf9)">' +
      '<div class="ext-flt" style="gap:12px;align-items:flex-end">' +
        '<div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px">Chế độ kiểm soát</label>' +
          '<select id="dev-cfg-mode"' + (can ? '' : ' disabled') + '>' +
            '<option value="off"' + (cfg.mode === 'off' ? ' selected' : '') + '>Tắt</option>' +
            '<option value="warn"' + (cfg.mode === 'warn' ? ' selected' : '') + '>Chỉ cảnh báo (không chặn)</option>' +
            '<option value="device"' + (cfg.mode === 'device' ? ' selected' : '') + '>Khóa theo thiết bị tin cậy</option>' +
            '<option value="both"' + (cfg.mode === 'both' ? ' selected' : '') + '>Khóa thiết bị + FaceID/Vân tay (WebAuthn)</option>' +
          '</select></div>' +
        '<div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px">Số máy tối đa / NV</label>' +
          '<select id="dev-cfg-max"' + (can ? '' : ' disabled') + '>' +
            [1, 2, 3, 5].map(function (n) {
              return '<option value="' + n + '"' + (String(cfg.max_dev || '1') === String(n) ? ' selected' : '') + '>' + n + ' máy</option>';
            }).join('') +
          '</select></div>' +
        '<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer"><input type="checkbox" id="dev-cfg-auto"' + (cfg.auto_first === '1' ? ' checked' : '') + (can ? '' : ' disabled') + '> Tự duyệt máy đầu tiên</label>' +
        '<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer"><input type="checkbox" id="dev-cfg-shared"' + (cfg.block_shared === '1' ? ' checked' : '') + (can ? '' : ' disabled') + '> Chặn máy dùng chung</label>' +
        '<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer"><input type="checkbox" id="dev-cfg-wa"' + (cfg.wa_req === '1' ? ' checked' : '') + (can ? '' : ' disabled') + '> Bắt buộc FaceID/Vân tay</label>' +
        (can ? '<button type="button" class="btn btn-primary btn-sm" id="dev-cfg-save">Lưu cấu hình</button>' : '') +
      '</div>' +
    '</div>';

    // Sub-tabs + search
    h += '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button type="button" class="ext-tab' + (state.tab === 'alerts' ? ' on' : '') + '" data-dev-tab="alerts">Cảnh báo gian lận (' + unresolvedAlerts + ' mới)</button>' +
        '<button type="button" class="ext-tab' + (state.tab === 'devices' ? ' on' : '') + '" data-dev-tab="devices">Thiết bị tin cậy (' + pendingDevs + ' chờ duyệt)</button>' +
        '<button type="button" class="ext-tab' + (state.tab === 'passkeys' ? ' on' : '') + '" data-dev-tab="passkeys">Khóa sinh trắc học (' + (d.passkeys || []).length + ')</button>' +
      '</div>' +
      '<div class="ext-flt"><input id="dev-q" placeholder="Tìm mã NV, họ tên, mã máy…" value="' + esc(state.q) + '" style="min-width:220px">' +
      (state.tab === 'alerts' && can && unresolvedAlerts > 0 ? '<button type="button" class="btn btn-sm" id="dev-al-all">Đánh dấu đã xử lý hết</button>' : '') +
      '</div>' +
    '</div>';

    if (state.tab === 'alerts') {
      var alList = (d.alerts || []).filter(function (a) {
        if (!q) return true;
        return ((a.ma || '') + ' ' + (a.ten || '') + ' ' + (a.may || '') + ' ' + (a.chi_tiet || '')).toLowerCase().indexOf(q) >= 0;
      });
      var loaiMap = {
        shared_device: 'Dùng chung máy',
        untrusted_device: 'Thiết bị lạ',
        webauthn_fail: 'Lỗi sinh trắc học',
        req_device: 'Yêu cầu duyệt máy'
      };
      h += '<table class="ext-tbl"><thead><tr><th>Thời gian</th><th>Nhân viên</th><th>Loại cảnh báo</th><th>Chi tiết</th><th>Trạng thái</th><th></th></tr></thead><tbody>' +
        (alList.map(function (a) {
          var badge = a.muc_do === 'high' ? 'ext-p-tuchoi' : (a.muc_do === 'warn' ? 'ext-p-cho' : 'ext-p-huy');
          return '<tr>' +
            '<td style="white-space:nowrap">' + fmtTs(a.tao_at) + '</td>' +
            '<td><b>' + esc(a.ma) + '</b>' + (a.ten ? '<br><span class="ext-req-meta">' + esc(a.ten) + '</span>' : '') + '</td>' +
            '<td><span class="ext-pill ' + badge + '">' + esc(loaiMap[a.loai] || a.loai) + '</span></td>' +
            '<td>' + esc(a.chi_tiet) + (a.may ? '<br><span class="ext-req-meta">Máy: <code>' + esc(a.may) + '</code> · IP: ' + esc(a.ip || '—') + '</span>' : '') + '</td>' +
            '<td>' + (a.xu_ly ? '<span class="ext-pill ext-p-duyet">Đã xử lý</span>' : '<span class="ext-pill ext-p-cho">Chưa xử lý</span>') + '</td>' +
            '<td>' + (!a.xu_ly && can ? '<button type="button" class="btn btn-sm dev-al-ok" data-id="' + esc(a.id) + '">Đã xem</button>' : '') + '</td>' +
          '</tr>';
        }).join('') || '<tr><td colspan="6" style="color:var(--muted)">Chưa có cảnh báo nào.</td></tr>') +
        '</tbody></table>';
    } else if (state.tab === 'devices') {
      var devList = (d.devices || []).filter(function (x) {
        if (!q) return true;
        return ((x.ma || '') + ' ' + (x.ten || '') + ' ' + (x.may || '') + ' ' + (x.nhan || '')).toLowerCase().indexOf(q) >= 0;
      });
      var groupsMap = {};
      var groups = [];
      devList.forEach(function (x) {
        var key = x.ma || '';
        if (!groupsMap[key]) {
          groupsMap[key] = { ma: key, ten: x.ten || '', items: [], pending: 0, active: 0, revoked: 0 };
          groups.push(groupsMap[key]);
        }
        var g = groupsMap[key];
        if (!g.ten && x.ten) g.ten = x.ten;
        g.items.push(x);
        if (x.trang_thai === 'pending') g.pending++;
        else if (x.trang_thai === 'active') g.active++;
        else g.revoked++;
      });
      groups.sort(function (a, b) {
        if ((b.pending > 0) !== (a.pending > 0)) return b.pending > 0 ? 1 : -1;
        if ((b.active > 0) !== (a.active > 0)) return b.active > 0 ? 1 : -1;
        return a.ma.localeCompare(b.ma);
      });
      h += '<table class="ext-tbl"><thead><tr><th>Thiết bị / Mã máy</th><th>Trạng thái</th><th>Cập nhật</th><th>Thao tác</th></tr></thead><tbody>' +
        (groups.map(function (g) {
          var badges = [];
          if (g.active) badges.push('<span class="ext-pill ext-p-duyet">' + g.active + ' tin cậy</span>');
          if (g.pending) badges.push('<span class="ext-pill ext-p-cho">' + g.pending + ' chờ duyệt</span>');
          if (g.revoked) badges.push('<span class="ext-pill ext-p-tuchoi">' + g.revoked + ' thu hồi</span>');
          var hdr = '<tr style="background:var(--paper,#f8fafc)">' +
            '<td colspan="4" style="padding:9px 10px">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
                '<div><b>' + esc(g.ma) + '</b>' + (g.ten ? ' · <span>' + esc(g.ten) + '</span>' : '') + ' <span class="ext-req-meta">(' + g.items.length + ' thiết bị)</span></div>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap">' + badges.join('') + '</div>' +
              '</div>' +
            '</td>' +
          '</tr>';
          var rows = g.items.map(function (x) {
            var st = x.trang_thai === 'active' ? ['ext-p-duyet', 'Tin cậy'] : (x.trang_thai === 'pending' ? ['ext-p-cho', 'Chờ duyệt'] : ['ext-p-tuchoi', 'Thu hồi']);
            var acts = '';
            if (can) {
              if (x.trang_thai !== 'active') acts += '<button type="button" class="btn btn-sm btn-primary dev-act" data-act="approve" data-id="' + esc(x.id) + '">Duyệt</button> ';
              if (x.trang_thai === 'active') acts += '<button type="button" class="btn btn-sm dev-act" data-act="revoke" data-id="' + esc(x.id) + '">Thu hồi</button> ';
              acts += '<button type="button" class="btn btn-sm dev-act" data-act="delete" data-id="' + esc(x.id) + '">Xóa</button>';
            }
            var duyetInfo = x.duyet_boi ? ' · Duyệt: ' + esc(x.duyet_boi === 'auto' ? 'Tự động' : (x.duyet_boi === 'wa' ? 'Sinh trắc học' : x.duyet_boi)) : '';
            return '<tr>' +
              '<td style="padding-left:20px"><b>' + esc(x.nhan || 'Thiết bị') + '</b><br><span class="ext-req-meta">Mã: <code>' + esc(x.may) + '</code>' + (x.ghi_chu ? ' · ' + esc(x.ghi_chu) : '') + duyetInfo + '</span></td>' +
              '<td><span class="ext-pill ' + st[0] + '">' + st[1] + '</span></td>' +
              '<td style="white-space:nowrap">' + fmtTs(x.last_at || x.tao_at) + '</td>' +
              '<td style="white-space:nowrap">' + acts + '</td>' +
            '</tr>';
          }).join('');
          return hdr + rows;
        }).join('') || '<tr><td colspan="4" style="color:var(--muted)">Chưa có thiết bị nào được đăng ký.</td></tr>') +
        '</tbody></table>';
    } else {
      var pkList = (d.passkeys || []).filter(function (x) {
        if (!q) return true;
        return ((x.ma || '') + ' ' + (x.ten || '') + ' ' + (x.nhan || '')).toLowerCase().indexOf(q) >= 0;
      });
      h += '<table class="ext-tbl"><thead><tr><th>Nhân viên</th><th>Thiết bị sinh trắc học</th><th>Ngày tạo</th><th>Dùng gần nhất</th><th></th></tr></thead><tbody>' +
        (pkList.map(function (x) {
          return '<tr>' +
            '<td><b>' + esc(x.ma) + '</b>' + (x.ten ? '<br><span class="ext-req-meta">' + esc(x.ten) + '</span>' : '') + '</td>' +
            '<td>' + esc(x.nhan || 'Passkey') + '</td>' +
            '<td>' + fmtTs(x.tao_at) + '</td>' +
            '<td>' + fmtTs(x.last_at || x.tao_at) + '</td>' +
            '<td>' + (can ? '<button type="button" class="btn btn-sm dev-pk-rev" data-id="' + esc(x.cred_id) + '">Gỡ khóa</button>' : '') + '</td>' +
          '</tr>';
        }).join('') || '<tr><td colspan="5" style="color:var(--muted)">Chưa có nhân viên nào đăng ký FaceID / Vân tay.</td></tr>') +
        '</tbody></table>';
    }

    host.innerHTML = h;

    // Bind events
    var saveBtn = document.getElementById('dev-cfg-save');
    if (saveBtn) {
      saveBtn.onclick = function () {
        state.msg = ''; state.err = '';
        api('/api/ext/dev/admin/cfg', {
          mode: document.getElementById('dev-cfg-mode').value,
          max_dev: document.getElementById('dev-cfg-max').value,
          auto_first: document.getElementById('dev-cfg-auto').checked ? '1' : '0',
          block_shared: document.getElementById('dev-cfg-shared').checked ? '1' : '0',
          wa_req: document.getElementById('dev-cfg-wa').checked ? '1' : '0'
        }).then(function (r) {
          if (!r || !r.ok) state.err = (r && r.loi) || 'Lưu thất bại.';
          else { state.msg = 'Đã lưu cấu hình bảo mật thiết bị.'; if (state.data) state.data.cfg = r.cfg; }
          draw(host);
        });
      };
    }

    host.querySelectorAll('[data-dev-tab]').forEach(function (b) {
      b.onclick = function () { state.tab = b.getAttribute('data-dev-tab'); draw(host); };
    });

    var qIn = document.getElementById('dev-q');
    if (qIn) {
      qIn.oninput = function () { var pos = qIn.selectionStart; state.q = qIn.value; draw(host); var el = document.getElementById('dev-q'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } };
    }

    var alAll = document.getElementById('dev-al-all');
    if (alAll) {
      alAll.onclick = function () {
        api('/api/ext/dev/admin/alert-resolve', { all: true }).then(function () { loadOverview(host); });
      };
    }

    host.querySelectorAll('.dev-al-ok').forEach(function (b) {
      b.onclick = function () {
        api('/api/ext/dev/admin/alert-resolve', { id: b.getAttribute('data-id') }).then(function () { loadOverview(host); });
      };
    });

    host.querySelectorAll('.dev-act').forEach(function (b) {
      b.onclick = function () {
        api('/api/ext/dev/admin/device-action', { id: b.getAttribute('data-id'), act: b.getAttribute('data-act') }).then(function () {
          loadOverview(host);
        });
      };
    });

    host.querySelectorAll('.dev-pk-rev').forEach(function (b) {
      b.onclick = function () {
        api('/api/ext/dev/admin/passkey-revoke', { cred_id: b.getAttribute('data-id') }).then(function () {
          loadOverview(host);
        });
      };
    });
  }

  function tryMount() {
    var host = document.getElementById('ext-dev-sec');
    if (!host || host.getAttribute('data-dev-init')) return;
    host.setAttribute('data-dev-init', '1');
    loadOverview(host);
  }

  if (document.body && window.MutationObserver) {
    new MutationObserver(function () { tryMount(); }).observe(document.body, { childList: true, subtree: true });
  }
  tryMount();
})();`;
