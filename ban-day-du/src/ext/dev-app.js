export const EXT_DEV_APP_JS = String.raw`;(function () {
  'use strict';
  if (window.__extDevAppLoaded) return;
  window.__extDevAppLoaded = true;

  var style = document.createElement('style');
  style.textContent = [
    '#ext-dev-ov{position:fixed;inset:0;z-index:500;background:rgba(15,20,12,.55);display:flex;align-items:flex-end;justify-content:center;padding:0}',
    '@media(min-width:600px){#ext-dev-ov{align-items:center;padding:16px}}',
    '#ext-dev-dlg{width:100%;max-width:480px;max-height:90vh;overflow:auto;background:var(--mcard,#fff);color:var(--ink,#1f2a1c);border-radius:20px 20px 0 0;padding:18px 18px 24px;box-shadow:0 24px 60px rgba(0,0,0,.35)}',
    '@media(min-width:600px){#ext-dev-dlg{border-radius:20px}}',
    '.ext-dev-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}',
    '.ext-dev-hd h3{margin:0;font-size:17px}',
    '.ext-dev-close{border:1px solid var(--mline,#cbd5e1);background:transparent;color:inherit;border-radius:10px;padding:5px 10px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}',
    '.ext-dev-card{border:1px solid var(--mline,#dbe3dc);border-radius:14px;padding:12px 14px;margin-bottom:12px;background:rgba(148,163,184,.05)}',
    '.ext-dev-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-top:1px solid var(--mline,rgba(0,0,0,.08))}',
    '.ext-dev-row:first-child{border-top:0;padding-top:0}',
    '.ext-dev-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700}',
    '.ext-dp-ok{background:#DCFCE7;color:#166534}',
    '.ext-dp-warn{background:#FEF3C7;color:#92400E}',
    '.ext-dp-bad{background:#FEE2E2;color:#991B1B}',
    '.ext-dev-btn{width:100%;padding:11px 14px;border-radius:12px;border:0;background:var(--m,#3F6B35);color:#fff;font:inherit;font-size:14.5px;font-weight:700;cursor:pointer;margin-top:8px}',
    '.ext-dev-btn.sec{background:transparent;color:inherit;border:1px solid var(--mline,#cbd5e1)}',
    '.ext-dev-btn:disabled{opacity:.55;cursor:not-allowed}',
    '.ext-dev-msg{padding:9px 11px;border-radius:10px;font-size:13px;margin-top:8px}',
    '.ext-dev-msg.ok{background:#DCFCE7;color:#166534}',
    '.ext-dev-msg.err{background:#FEE2E2;color:#991B1B}',
    '.ext-dev-msg.inf{background:#E0F2FE;color:#0369A1}'
  ].join('\n');
  document.head.appendChild(style);

  var state = { data: null, rev: 0, at: 0, loading: false, timer: null, busy: false, msg: '', msgType: 'inf' };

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

  function b64uToBuf(s) {
    var pad = '';
    var rem = String(s).length % 4;
    if (rem === 2) pad = '==';
    else if (rem === 3) pad = '=';
    var b64 = String(s).replace(/-/g, '+').replace(/_/g, '/') + pad;
    var bin = atob(b64);
    var u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }

  function bufToB64u(buf) {
    var u8 = new Uint8Array(buf);
    var s = '';
    for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function getFp() {
    try {
      var raw = [
        screen.width + 'x' + screen.height + 'x' + (screen.colorDepth || 0),
        navigator.platform || '',
        navigator.language || '',
        Intl.DateTimeFormat().resolvedOptions().timeZone || '',
        navigator.hardwareConcurrency || 0
      ].join('|');
      var h = 2166136261;
      for (var i = 0; i < raw.length; i++) {
        h ^= raw.charCodeAt(i);
        h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
      }
      return (h >>> 0).toString(16);
    } catch (e) {
      return '';
    }
  }

  function rawApi(url, body) {
    var opt = { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opt.headers['content-type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return window.__extOrigFetch(url, opt).then(function (r) {
      return r.json().catch(function () { return { ok: false, loi: 'Lỗi phản hồi (' + r.status + ')' }; });
    });
  }

  function loadMe(force) {
    if (!force && state.data && state.at && (Date.now() - state.at < 15000)) {
      return Promise.resolve(state.data);
    }
    if (state.loading && !force) return Promise.resolve(state.data);
    state.loading = true;
    return rawApi('/api/ext/dev/me').then(function (d) {
      state.loading = false;
      if (d && d.ok) {
        state.data = d;
        state.at = Date.now();
        state.rev++;
      }
      decorateMenu();
      return d;
    }).catch(function () {
      state.loading = false;
      return null;
    });
  }

  function doWebAuthnGet() {
    if (!window.PublicKeyCredential || !navigator.credentials) {
      return Promise.reject(new Error('Trình duyệt không hỗ trợ xác thực sinh trắc học (WebAuthn).'));
    }
    return rawApi('/api/ext/dev/wa/auth-options', {}).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.loi) || 'Không lấy được phiên xác thực.');
      if (j.skip) return null;
      var opt = j.options;
      var pubKey = {
        challenge: b64uToBuf(opt.challenge),
        rpId: opt.rpId,
        timeout: opt.timeout || 60000,
        userVerification: 'required',
        allowCredentials: (opt.allowCredentials || []).map(function (c) {
          return { type: 'public-key', id: b64uToBuf(c.id) };
        })
      };
      return navigator.credentials.get({ publicKey: pubKey }).then(function (cred) {
        if (!cred) throw new Error('Không nhận được phản hồi sinh trắc học.');
        return {
          id: cred.id,
          rawId: bufToB64u(cred.rawId),
          type: cred.type,
          response: {
            clientDataJSON: bufToB64u(cred.response.clientDataJSON),
            authenticatorData: bufToB64u(cred.response.authenticatorData),
            signature: bufToB64u(cred.response.signature)
          }
        };
      });
    });
  }

  // Intercept /api/cham transparently to attach fingerprint & WebAuthn assertion
  if (!window.__extOrigFetch && window.fetch) {
    window.__extOrigFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
      var method = (init && init.method ? init.method : 'GET').toUpperCase();
      if (url === '/api/cham' && method === 'POST') {
        return loadMe(false).then(function (me) {
          var payload = {};
          try { payload = init && init.body ? JSON.parse(init.body) : {}; } catch (e) { payload = {}; }
          payload.ext_fp = getFp();

          var cfg = me && me.cfg ? me.cfg : {};
          var hasPk = me && me.passkeys && me.passkeys.length > 0;
          var isTrusted = !!(me && me.cur_trusted && me.cur_trusted.trang_thai === 'active');
          var needWa = (cfg.mode === 'both' && (cfg.wa_req === '1' || hasPk)) || ((cfg.mode === 'device' || cfg.mode === 'both') && !isTrusted && hasPk);

          if (!needWa) {
            var nextInit = Object.assign({}, init || {}, { body: JSON.stringify(payload) });
            return window.__extOrigFetch(input, nextInit);
          }

          return doWebAuthnGet().then(function (assertion) {
            if (assertion) payload.ext_wa_assertion = assertion;
            var nextInit = Object.assign({}, init || {}, { body: JSON.stringify(payload) });
            return window.__extOrigFetch(input, nextInit).then(function (res) {
              if (!isTrusted && hasPk && res && res.ok) {
                res.clone().json().then(function (j) {
                  if (j && j.ok) {
                    loadMe(true);
                    showSwitchTrustedPrompt();
                  }
                }).catch(function () {});
              }
              return res;
            });
          }).catch(function (err) {
            var msg = (err && err.name === 'NotAllowedError')
              ? 'Đã hủy hoặc hết thời gian xác thực FaceID / Vân tay.'
              : ((err && err.message) || 'Xác thực sinh trắc học thất bại.');
            return new Response(JSON.stringify({ ok: false, loi: msg }), {
              status: 403,
              headers: { 'content-type': 'application/json' }
            });
          });
        });
      }
      return window.__extOrigFetch(input, init);
    };
  }

  function registerPasskey() {
    if (!window.PublicKeyCredential || !navigator.credentials) {
      state.msg = 'Trình duyệt này không hỗ trợ FaceID / Vân tay (WebAuthn). Hãy mở bằng Safari (iOS) hoặc Chrome (Android).';
      state.msgType = 'err';
      renderSheet();
      return;
    }
    state.busy = true;
    state.msg = 'Đang mở xác thực FaceID / Vân tay trên thiết bị…';
    state.msgType = 'inf';
    renderSheet();

    rawApi('/api/ext/dev/wa/reg-options', {}).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.loi) || 'Không tạo được phiên đăng ký.');
      var opt = j.options;
      var pubKey = {
        challenge: b64uToBuf(opt.challenge),
        rp: opt.rp,
        user: {
          id: b64uToBuf(opt.user.id),
          name: opt.user.name,
          displayName: opt.user.displayName
        },
        pubKeyCredParams: opt.pubKeyCredParams,
        authenticatorSelection: opt.authenticatorSelection,
        timeout: opt.timeout || 60000,
        attestation: 'none',
        excludeCredentials: (opt.excludeCredentials || []).map(function (c) {
          return { type: 'public-key', id: b64uToBuf(c.id) };
        })
      };
      return navigator.credentials.create({ publicKey: pubKey });
    }).then(function (cred) {
      if (!cred) throw new Error('Không tạo được khóa sinh trắc học.');
      var resp = cred.response;
      var pkBytes = resp.getPublicKey ? resp.getPublicKey() : null;
      var pkAlg = resp.getPublicKeyAlgorithm ? resp.getPublicKeyAlgorithm() : -7;
      return rawApi('/api/ext/dev/wa/reg-verify', {
        id: cred.id,
        rawId: bufToB64u(cred.rawId),
        type: cred.type,
        response: {
          clientDataJSON: bufToB64u(resp.clientDataJSON),
          attestationObject: bufToB64u(resp.attestationObject),
          publicKey: pkBytes ? bufToB64u(pkBytes) : null,
          publicKeyAlgorithm: pkAlg
        }
      });
    }).then(function (res) {
      state.busy = false;
      if (!res || !res.ok) {
        state.msg = (res && res.loi) || 'Đăng ký thất bại.';
        state.msgType = 'err';
      } else {
        state.msg = res.msg || 'Đã đăng ký FaceID / Vân tay thành công!';
        state.msgType = 'ok';
        loadMe(true).then(renderSheet);
        return;
      }
      renderSheet();
    }).catch(function (err) {
      state.busy = false;
      state.msg = (err && err.name === 'NotAllowedError')
        ? 'Bạn đã hủy hoặc thiết bị từ chối xác thực sinh trắc học.'
        : ((err && err.message) || 'Không thể đăng ký sinh trắc học.');
      state.msgType = 'err';
      renderSheet();
    });
  }

  function switchTrustedWithWa(onDone) {
    return doWebAuthnGet().then(function (assertion) {
      if (!assertion) throw new Error('Không nhận được xác thực sinh trắc học.');
      return rawApi('/api/ext/dev/trust-with-wa', {
        fp: getFp(),
        ext_wa_assertion: assertion
      });
    }).then(function (res) {
      if (res && res.ok) {
        return loadMe(true).then(function () {
          if (onDone) onDone(res);
          return res;
        });
      }
      if (onDone) onDone(res || { ok: false, loi: 'Không thể đổi thiết bị tin cậy.' });
      return res;
    });
  }

  function closeSwitchPrompt() {
    var ov = document.getElementById('ext-dev-sw-ov');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }

  function showSwitchTrustedPrompt() {
    if (document.getElementById('ext-dev-sw-ov')) return;
    var ov = document.createElement('div');
    ov.id = 'ext-dev-sw-ov';
    ov.style.cssText = 'position:fixed;inset:0;z-index:510;background:rgba(15,20,12,.55);display:flex;align-items:flex-end;justify-content:center;padding:12px';
    ov.onclick = function (e) { if (e.target === ov) closeSwitchPrompt(); };

    var dlg = document.createElement('div');
    dlg.style.cssText = 'width:100%;max-width:440px;background:var(--mcard,#fff);color:var(--ink,#1f2a1c);border-radius:18px;padding:18px;box-shadow:0 24px 60px rgba(0,0,0,.35)';
    dlg.innerHTML =
      '<div style="font-weight:700;font-size:16px;margin-bottom:6px">Đổi thiết bị tin cậy?</div>' +
      '<div style="font-size:13.5px;opacity:.85;line-height:1.45;margin-bottom:12px">' +
        'Bạn vừa chấm công bằng sinh trắc học trên thiết bị lạ. Bạn có muốn xác thực sinh trắc học thêm một bước để đặt thiết bị này làm thiết bị tin cậy không?' +
      '</div>' +
      '<div id="ext-dev-sw-msg" style="display:none;margin-bottom:10px"></div>' +
      '<button type="button" class="ext-dev-btn" id="ext-dev-sw-ok">Xác thực &amp; Đổi sang thiết bị này</button>' +
      '<button type="button" class="ext-dev-btn sec" id="ext-dev-sw-no">Để sau</button>';
    ov.appendChild(dlg);
    document.body.appendChild(ov);

    var okBtn = document.getElementById('ext-dev-sw-ok');
    var noBtn = document.getElementById('ext-dev-sw-no');
    var msgEl = document.getElementById('ext-dev-sw-msg');
    if (noBtn) noBtn.onclick = closeSwitchPrompt;
    if (okBtn) {
      okBtn.onclick = function () {
        okBtn.disabled = true;
        if (noBtn) noBtn.disabled = true;
        msgEl.style.display = 'block';
        msgEl.className = 'ext-dev-msg inf';
        msgEl.textContent = 'Đang xác thực FaceID / Vân tay…';
        switchTrustedWithWa(function (res) {
          if (res && res.ok) {
            msgEl.className = 'ext-dev-msg ok';
            msgEl.textContent = res.msg || 'Đã đổi thiết bị tin cậy thành công!';
            setTimeout(closeSwitchPrompt, 1400);
          } else {
            okBtn.disabled = false;
            if (noBtn) noBtn.disabled = false;
            msgEl.className = 'ext-dev-msg err';
            msgEl.textContent = (res && res.loi) || 'Không thể đổi thiết bị tin cậy.';
          }
        }).catch(function (err) {
          okBtn.disabled = false;
          if (noBtn) noBtn.disabled = false;
          msgEl.style.display = 'block';
          msgEl.className = 'ext-dev-msg err';
          msgEl.textContent = (err && err.name === 'NotAllowedError')
            ? 'Đã hủy hoặc hết thời gian xác thực FaceID / Vân tay.'
            : ((err && err.message) || 'Xác thực sinh trắc học thất bại.');
        });
      };
    }
  }

  function requestDevice() {
    var noteEl = document.getElementById('ext-dev-note');
    var note = noteEl ? noteEl.value.trim() : '';
    state.busy = true;
    state.msg = 'Đang gửi yêu cầu…';
    state.msgType = 'inf';
    renderSheet();
    rawApi('/api/ext/dev/request', { ghi_chu: note, fp: getFp() }).then(function (res) {
      state.busy = false;
      if (!res || !res.ok) {
        state.msg = (res && res.loi) || 'Không gửi được yêu cầu.';
        state.msgType = 'err';
        renderSheet();
      } else {
        state.msg = res.msg || 'Đã gửi yêu cầu.';
        state.msgType = 'ok';
        loadMe(true).then(renderSheet);
      }
    });
  }

  function closeSheet() {
    var ov = document.getElementById('ext-dev-ov');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }

  function renderSheet() {
    var ov = document.getElementById('ext-dev-ov');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ext-dev-ov';
      ov.onclick = function (e) { if (e.target === ov) closeSheet(); };
      document.body.appendChild(ov);
    }
    var d = state.data;
    var cfg = (d && d.cfg) || { mode: 'off' };
    var curT = d && d.cur_trusted;
    var pks = (d && d.passkeys) || [];
    var devs = (d && d.devices) || [];

    var devStatusHtml = '';
    if (!curT) {
      devStatusHtml = '<span class="ext-dev-pill ext-dp-warn">Chưa đăng ký</span>';
    } else if (curT.trang_thai === 'active') {
      devStatusHtml = '<span class="ext-dev-pill ext-dp-ok">Đã tin cậy</span>';
    } else if (curT.trang_thai === 'pending') {
      devStatusHtml = '<span class="ext-dev-pill ext-dp-warn">Chờ duyệt</span>';
    } else {
      devStatusHtml = '<span class="ext-dev-pill ext-dp-bad">Đã thu hồi</span>';
    }

    var modeLabel = {
      off: 'Chưa bật khóa thiết bị',
      warn: 'Chỉ theo dõi & cảnh báo',
      device: 'Khóa theo thiết bị tin cậy',
      both: 'Khóa thiết bị + Sinh trắc học (FaceID/Vân tay)'
    }[cfg.mode] || cfg.mode;

    var h = '<div id="ext-dev-dlg">' +
      '<div class="ext-dev-hd"><h3>Thiết bị & Sinh trắc học</h3><button type="button" class="ext-dev-close" id="ext-dev-x">Đóng</button></div>' +
      '<p style="font-size:13px;opacity:.78;margin:0 0 12px">Chế độ công ty: <b>' + esc(modeLabel) + '</b></p>';

    // Current device card
    h += '<div class="ext-dev-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">' +
        '<b>Thiết bị hiện tại</b>' + devStatusHtml +
      '</div>' +
      '<div style="font-size:13px;opacity:.8">' + esc((d && d.cur_ua) || 'Trình duyệt') + ' · Mã: <code>' + esc((d && d.cur_may) || '—') + '</code></div>';

    if (!curT || curT.trang_thai !== 'active') {
      if (pks.length > 0) {
        h += '<button type="button" class="ext-dev-btn" id="ext-dev-wa-trust"' + (state.busy ? ' disabled' : '') + '>Xác thực FaceID / Vân tay để tin cậy máy này</button>';
      }
      h += '<div style="margin-top:8px"><input id="ext-dev-note" placeholder="Lý do (VD: Đổi điện thoại mới)" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:1px solid var(--mline,#cbd5e1);font:inherit;font-size:13.5px;background:transparent;color:inherit"></div>' +
        '<button type="button" class="ext-dev-btn' + (pks.length > 0 ? ' sec' : '') + '" id="ext-dev-req"' + (state.busy ? ' disabled' : '') + '>' +
        (curT && curT.trang_thai === 'pending' ? 'Gửi lại yêu cầu quản lý duyệt' : 'Gửi yêu cầu quản lý duyệt thiết bị này') +
        '</button>';
    }
    h += '</div>';

    // Biometric (WebAuthn) card
    h += '<div class="ext-dev-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">' +
        '<b>FaceID / Vân tay (WebAuthn)</b>' +
        (pks.length ? '<span class="ext-dev-pill ext-dp-ok">Đã bật (' + pks.length + ')</span>' : '<span class="ext-dev-pill ext-dp-warn">Chưa bật</span>') +
      '</div>' +
      '<div style="font-size:13px;opacity:.8">Khóa sinh trắc học gắn chặt vào chip bảo mật của điện thoại, không thể chia sẻ cho người khác.</div>' +
      '<button type="button" class="ext-dev-btn" id="ext-dev-wa"' + (state.busy ? ' disabled' : '') + '>Đăng ký FaceID / Vân tay trên máy này</button>';

    if (pks.length) {
      h += '<div style="margin-top:10px">' + pks.map(function (p) {
        return '<div class="ext-dev-row"><span style="font-size:13px"><b>' + esc(p.nhan || 'Khóa sinh trắc học') + '</b><br><span style="opacity:.7;font-size:12px">Tạo: ' + fmtTs(p.tao_at) + '</span></span><span class="ext-dev-pill ext-dp-ok">Hoạt động</span></div>';
      }).join('') + '</div>';
    }
    h += '</div>';

    if (devs.length) {
      h += '<div class="ext-dev-card"><b style="display:block;margin-bottom:6px">Danh sách thiết bị của bạn (' + devs.length + ')</b>' +
        devs.map(function (x) {
          var st = x.trang_thai === 'active' ? ['ext-dp-ok', 'Tin cậy'] : (x.trang_thai === 'pending' ? ['ext-dp-warn', 'Chờ duyệt'] : ['ext-dp-bad', 'Thu hồi']);
          return '<div class="ext-dev-row"><span style="font-size:13px"><b>' + esc(x.nhan || x.may) + '</b><br><span style="opacity:.7;font-size:12px">Mã: ' + esc(x.may) + ' · ' + fmtTs(x.last_at || x.tao_at) + '</span></span><span class="ext-dev-pill ' + st[0] + '">' + st[1] + '</span></div>';
        }).join('') +
        '</div>';
    }

    if (state.msg) {
      h += '<div class="ext-dev-msg ' + esc(state.msgType || 'inf') + '">' + esc(state.msg) + '</div>';
    }

    h += '</div>';
    ov.innerHTML = h;

    var xBtn = document.getElementById('ext-dev-x');
    if (xBtn) xBtn.onclick = closeSheet;
    var waTrustBtn = document.getElementById('ext-dev-wa-trust');
    if (waTrustBtn) {
      waTrustBtn.onclick = function () {
        state.busy = true;
        state.msg = 'Đang mở xác thực FaceID / Vân tay…';
        state.msgType = 'inf';
        renderSheet();
        switchTrustedWithWa(function (res) {
          state.busy = false;
          if (res && res.ok) {
            state.msg = res.msg || 'Đã cập nhật thiết bị tin cậy!';
            state.msgType = 'ok';
          } else {
            state.msg = (res && res.loi) || 'Không thể đổi thiết bị tin cậy.';
            state.msgType = 'err';
          }
          renderSheet();
        }).catch(function (err) {
          state.busy = false;
          state.msg = (err && err.name === 'NotAllowedError')
            ? 'Bạn đã hủy hoặc thiết bị từ chối xác thực sinh trắc học.'
            : ((err && err.message) || 'Xác thực sinh trắc học thất bại.');
          state.msgType = 'err';
          renderSheet();
        });
      };
    }
    var reqBtn = document.getElementById('ext-dev-req');
    if (reqBtn) reqBtn.onclick = requestDevice;
    var waBtn = document.getElementById('ext-dev-wa');
    if (waBtn) waBtn.onclick = registerPasskey;
  }

  function openDeviceSheet() {
    state.msg = '';
    loadMe(true).then(function () { renderSheet(); });
    renderSheet();
  }

  function decorateMenu() {
    var hsBtn = document.querySelector('#app button[data-sub="hs"]');
    if (!hsBtn || !hsBtn.parentNode) return;
    var btn = document.getElementById('ext-dev-menu-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ext-dev-menu-btn';
      btn.className = hsBtn.className || 'nvx-m';
      btn.onclick = openDeviceSheet;
      hsBtn.parentNode.insertBefore(btn, hsBtn.nextSibling);
    }
    var rev = String(state.rev);
    if (btn.getAttribute('data-rev') === rev) return;
    btn.setAttribute('data-rev', rev);

    var d = state.data;
    var subTxt = 'Khóa thiết bị & FaceID / Vân tay chấm công';
    if (d && d.ok) {
      var devOk = d.cur_trusted && d.cur_trusted.trang_thai === 'active';
      var waOk = d.passkeys && d.passkeys.length > 0;
      subTxt = (devOk ? 'Máy tin cậy' : 'Chưa duyệt máy') + ' · ' + (waOk ? 'Đã bật FaceID/Vân tay' : 'Chưa bật sinh trắc học');
    }
    btn.innerHTML = '<span class="ic" style="background:#E0F2FE;color:#0369A1">🔐</span>' +
      '<span class="tx"><b>Thiết bị & Sinh trắc học</b><small>' + esc(subTxt) + '</small></span>' +
      '<span class="ar">›</span>';
  }

  function syncNvTabStorage() {
    var mainEl = document.querySelector('#app main.nvx-main');
    if (!mainEl || !mainEl.className) return;
    var m = /\bt-([a-z]+)\b/.exec(mainEl.className);
    if (m && m[1]) {
      try {
        if (sessionStorage.getItem('nv-tab') !== m[1]) {
          sessionStorage.setItem('nv-tab', m[1]);
        }
      } catch (e) {}
    }
  }

  var appEl = document.getElementById('app');
  if (appEl) {
    var mo = new MutationObserver(function (mutations) {
      var internalOnly = mutations && mutations.length && mutations.every(function (m) {
        var t = m.target;
        return t && t.nodeType === 1 && t.closest && (
          t.closest('#ext-hs-box') || t.closest('#ext-hs-hist-box') ||
          t.closest('#ext-kpi-page') || t.closest('#ext-kpi-menu-btn') || t.closest('#ext-kpi-home-task') ||
          t.closest('#ext-kpi-form-page') || t.closest('#ext-kpi-form-menu-btn') ||
          t.closest('#ext-kpi-mgr-page') || t.closest('#ext-kpi-mgr-task') || t.closest('#ext-tram-pin-box') ||
          t.closest('#ext-dev-menu-btn') || t.closest('#ext-dev-ov') || t.closest('#sheet')
        );
      });
      if (internalOnly) return;
      syncNvTabStorage();
      clearTimeout(state.timer);
      state.timer = setTimeout(function () {
        if (document.querySelector('#app button[data-sub="hs"]')) {
          decorateMenu();
          if (!state.data) loadMe(false);
        }
      }, 50);
    });
    mo.observe(appEl, { childList: true, subtree: true });
    syncNvTabStorage();
    if (document.querySelector('#app button[data-sub="hs"]')) {
      loadMe(false);
    }
  }
})();`;
