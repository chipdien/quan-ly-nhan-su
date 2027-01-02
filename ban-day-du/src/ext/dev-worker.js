// Device Lock, WebAuthn (Biometrics) & Anti-Cheating Alerts (isolated in ban-day-du/src/ext/)

export const DEV_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ext_dev_trusted (
    id TEXT PRIMARY KEY,
    ma TEXT NOT NULL,
    may TEXT NOT NULL,
    nhan TEXT DEFAULT '',
    fp TEXT DEFAULT '',
    trang_thai TEXT NOT NULL DEFAULT 'active',
    tao_at INTEGER NOT NULL,
    duyet_at INTEGER,
    duyet_boi TEXT DEFAULT '',
    last_at INTEGER,
    ghi_chu TEXT DEFAULT ''
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ext_dev_trusted_ma_may ON ext_dev_trusted (ma, may)`,
  `CREATE INDEX IF NOT EXISTS ext_dev_trusted_may ON ext_dev_trusted (may, trang_thai)`,
  `CREATE TABLE IF NOT EXISTS ext_dev_passkey (
    cred_id TEXT PRIMARY KEY,
    ma TEXT NOT NULL,
    may TEXT DEFAULT '',
    alg INTEGER NOT NULL DEFAULT -7,
    pub_spki TEXT NOT NULL,
    sign_count INTEGER DEFAULT 0,
    nhan TEXT DEFAULT '',
    tao_at INTEGER NOT NULL,
    last_at INTEGER,
    trang_thai TEXT NOT NULL DEFAULT 'active'
  )`,
  `CREATE INDEX IF NOT EXISTS ext_dev_passkey_ma ON ext_dev_passkey (ma, trang_thai)`,
  `CREATE TABLE IF NOT EXISTS ext_dev_challenge (
    ch TEXT PRIMARY KEY,
    ma TEXT NOT NULL,
    kind TEXT NOT NULL,
    exp INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ext_dev_challenge_exp ON ext_dev_challenge (exp)`,
  `CREATE TABLE IF NOT EXISTS ext_dev_alert (
    id TEXT PRIMARY KEY,
    loai TEXT NOT NULL,
    muc_do TEXT NOT NULL DEFAULT 'warn',
    ma TEXT NOT NULL,
    may TEXT DEFAULT '',
    ip TEXT DEFAULT '',
    chi_tiet TEXT DEFAULT '',
    tao_at INTEGER NOT NULL,
    xu_ly INTEGER DEFAULT 0,
    xu_ly_boi TEXT DEFAULT '',
    xu_ly_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS ext_dev_alert_st ON ext_dev_alert (xu_ly, tao_at DESC)`,
  `CREATE INDEX IF NOT EXISTS ext_dev_alert_ma ON ext_dev_alert (ma, tao_at DESC)`
];

export async function devEnsureSchema(db) {
  await db.batch(DEV_SCHEMA.map(s => db.prepare(s)));
}

const DEF_CFG = {
  mode: 'off',          // 'off' | 'warn' | 'device' | 'both'
  wa_req: '0',          // '1' = require FaceID/Fingerprint on every punch
  max_dev: '1',         // max active trusted devices per employee
  auto_first: '1',      // '1' = auto-trust first unused device
  block_shared: '1'     // '1' = block if device is bound/used by another employee
};

async function getDevCfg(db) {
  const { results } = await db.prepare("SELECT k, v FROM cfg WHERE k LIKE 'ext_dev_%'").all();
  const o = { ...DEF_CFG };
  for (const r of results || []) {
    const k = r.k.slice(8);
    if (k in o) o[k] = String(r.v);
  }
  return o;
}

async function setDevCfg(db, patch) {
  const stmts = [];
  for (const [k, v] of Object.entries(patch)) {
    if (k in DEF_CFG) {
      stmts.push(
        db.prepare('INSERT INTO cfg (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
          .bind('ext_dev_' + k, String(v))
      );
    }
  }
  if (stmts.length) await db.batch(stmts);
}

function cleanStr(v, max = 120) {
  return String(v == null ? '' : v).replace(/[\x00-\x1f]/g, '').trim().slice(0, max);
}

function shortUA(ua) {
  const s = String(ua || '');
  let os = 'Thiết bị';
  if (/iPhone/i.test(s)) os = 'iPhone';
  else if (/iPad/i.test(s)) os = 'iPad';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/Windows/i.test(s)) os = 'Windows';
  else if (/Macintosh/i.test(s)) os = 'Mac';
  let br = '';
  if (/CriOS|Chrome/i.test(s) && !/Edg/i.test(s)) br = 'Chrome';
  else if (/Safari/i.test(s) && !/Chrome|CriOS/i.test(s)) br = 'Safari';
  else if (/Edg/i.test(s)) br = 'Edge';
  else if (/Firefox/i.test(s)) br = 'Firefox';
  return (os + (br ? ' · ' + br : '')).slice(0, 60);
}

// ---------- Base64url & Crypto Helpers ----------

function b64uToBytes(s) {
  const pad = '='.repeat((4 - (String(s).length % 4)) % 4);
  const b64 = String(s).replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64u(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randB64u(n = 32) {
  const u8 = new Uint8Array(n);
  crypto.getRandomValues(u8);
  return bytesToB64u(u8);
}

async function sha256Bytes(data) {
  const buf = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  return new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
}

function eqBytes(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// Convert ASN.1 DER ECDSA signature to 64-byte raw (r || s) for Web Crypto
function derToRawEcdsa(der) {
  if (der.length === 64) return der;
  if (der[0] !== 0x30) throw new Error('Invalid DER signature');
  let off = 2;
  if (der[1] & 0x80) off = 2 + (der[1] & 0x7f);
  if (der[off] !== 0x02) throw new Error('Invalid DER r');
  const rLen = der[off + 1];
  const r = der.slice(off + 2, off + 2 + rLen);
  off = off + 2 + rLen;
  if (der[off] !== 0x02) throw new Error('Invalid DER s');
  const sLen = der[off + 1];
  const s = der.slice(off + 2, off + 2 + sLen);

  const out = new Uint8Array(64);
  const rTrim = r.length > 32 ? r.slice(r.length - 32) : r;
  const sTrim = s.length > 32 ? s.slice(s.length - 32) : s;
  out.set(rTrim, 32 - rTrim.length);
  out.set(sTrim, 64 - sTrim.length);
  return out;
}

// Minimal CBOR decoder for WebAuthn attestationObject & COSE public key
function decodeCbor(buf, offset = 0) {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  function need(pos, n) {
    if (pos < 0 || n < 0 || pos + n > buf.byteLength) throw new Error('CBOR out of bounds');
  }
  function readLen(ai, pos) {
    if (ai < 24) return [ai, pos];
    if (ai === 24) { need(pos, 1); return [view.getUint8(pos), pos + 1]; }
    if (ai === 25) { need(pos, 2); return [view.getUint16(pos), pos + 2]; }
    if (ai === 26) { need(pos, 4); return [view.getUint32(pos), pos + 4]; }
    throw new Error('Unsupported CBOR len');
  }
  function next(pos, depth = 0) {
    if (depth > 12) throw new Error('CBOR too deep');
    need(pos, 1);
    const b = view.getUint8(pos++);
    const mt = b >> 5;
    const ai = b & 0x1f;
    if (mt === 0) { const [v, p] = readLen(ai, pos); return [v, p]; }
    if (mt === 1) { const [v, p] = readLen(ai, pos); return [-1 - v, p]; }
    if (mt === 2) { const [l, p] = readLen(ai, pos); need(p, l); return [buf.slice(p, p + l), p + l]; }
    if (mt === 3) { const [l, p] = readLen(ai, pos); need(p, l); return [new TextDecoder().decode(buf.slice(p, p + l)), p + l]; }
    if (mt === 4) {
      const [l, p0] = readLen(ai, pos);
      if (l > 256) throw new Error('CBOR array too large');
      const arr = [];
      let p = p0;
      for (let i = 0; i < l; i++) { const [val, np] = next(p, depth + 1); arr.push(val); p = np; }
      return [arr, p];
    }
    if (mt === 5) {
      const [l, p0] = readLen(ai, pos);
      if (l > 256) throw new Error('CBOR map too large');
      const obj = Object.create(null);
      let p = p0;
      for (let i = 0; i < l; i++) {
        const [k, kp] = next(p, depth + 1);
        const [v, vp] = next(kp, depth + 1);
        obj[k] = v;
        p = vp;
      }
      return [obj, p];
    }
    if (mt === 7) {
      if (ai === 20) return [false, pos];
      if (ai === 21) return [true, pos];
      if (ai === 22) return [null, pos];
    }
    throw new Error('Unsupported CBOR type ' + mt);
  }
  return next(offset, 0)[0];
}

// Fixed P-256 SPKI prefix (26 bytes) + 65-byte uncompressed point (0x04 || x || y)
const P256_SPKI_PREFIX = new Uint8Array([
  0x30, 0x59, 0x30, 0x13, 0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01,
  0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07, 0x03, 0x42, 0x00
]);

function coseP256ToSpki(coseObj) {
  const x = coseObj[-2];
  const y = coseObj[-3];
  if (!(x instanceof Uint8Array) || !(y instanceof Uint8Array) || x.length !== 32 || y.length !== 32) {
    throw new Error('Invalid P-256 COSE key');
  }
  const out = new Uint8Array(P256_SPKI_PREFIX.length + 65);
  out.set(P256_SPKI_PREFIX, 0);
  out[P256_SPKI_PREFIX.length] = 0x04;
  out.set(x, P256_SPKI_PREFIX.length + 1);
  out.set(y, P256_SPKI_PREFIX.length + 33);
  return out;
}

async function importWaPublicKey(spkiBytes, alg) {
  if (alg === -7) {
    return crypto.subtle.importKey('spki', spkiBytes, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  }
  if (alg === -257) {
    return crypto.subtle.importKey('spki', spkiBytes, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  }
  throw new Error('Unsupported WebAuthn alg: ' + alg);
}

async function verifyWaSignature(spkiBytes, alg, sigBytes, signedData) {
  const key = await importWaPublicKey(spkiBytes, alg);
  if (alg === -7) {
    const raw = derToRawEcdsa(sigBytes);
    return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, raw, signedData);
  }
  if (alg === -257) {
    return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sigBytes, signedData);
  }
  return false;
}

async function logAlert(db, { loai, muc_do = 'warn', ma, may = '', ip = '', chi_tiet = '' }, helpers) {
  const id = 'AL-' + helpers.randHex(6);
  await db.prepare(
    'INSERT INTO ext_dev_alert (id, loai, muc_do, ma, may, ip, chi_tiet, tao_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(id, loai, muc_do, ma, may || '', ip || '', cleanStr(chi_tiet, 300), Date.now()).run();
}

async function enforceMaxTrustedDevices(db, ma, keepId, maxDev) {
  const limit = Math.max(1, Math.min(5, Number(maxDev) || 1));
  const rows = (await db.prepare(
    "SELECT id FROM ext_dev_trusted WHERE ma = ? AND trang_thai = 'active' ORDER BY COALESCE(duyet_at, tao_at) DESC, COALESCE(last_at, tao_at) DESC, tao_at DESC"
  ).bind(ma).all()).results || [];
  const ordered = [];
  if (keepId && rows.some(r => r.id === keepId)) ordered.push(keepId);
  for (const r of rows) {
    if (r.id !== keepId) ordered.push(r.id);
  }
  const toRevoke = ordered.slice(limit);
  for (const revId of toRevoke) {
    await db.prepare("UPDATE ext_dev_trusted SET trang_thai = 'revoked' WHERE id = ?").bind(revId).run();
  }
  return toRevoke.length;
}

async function checkSharedDevice(db, ma, may) {
  if (!may) return null;
  const otherTrusted = await db.prepare(
    "SELECT ma FROM ext_dev_trusted WHERE may = ? AND ma != ? AND trang_thai = 'active' LIMIT 1"
  ).bind(may, ma).first();
  if (otherTrusted) return { ma: otherTrusted.ma, source: 'trusted' };
  const otherSeen = await db.prepare(
    'SELECT ma FROM may_nv WHERE may = ? AND ma != ? LIMIT 1'
  ).bind(may, ma).first();
  if (otherSeen) return { ma: otherSeen.ma, source: 'may_nv' };
  return null;
}

async function verifyAssertion(db, ma, assertion, url, now) {
  if (!assertion || !assertion.id || !assertion.response) return { ok: false, err: 'Thiếu dữ liệu xác thực sinh trắc học.' };
  const credId = String(assertion.id);
  const pk = await db.prepare(
    "SELECT * FROM ext_dev_passkey WHERE cred_id = ? AND ma = ? AND trang_thai = 'active'"
  ).bind(credId, ma).first();
  if (!pk) return { ok: false, err: 'Khóa sinh trắc học không khớp với tài khoản ' + ma + '.' };

  let clientData;
  let clientDataBytes;
  try {
    clientDataBytes = b64uToBytes(assertion.response.clientDataJSON);
    clientData = JSON.parse(new TextDecoder().decode(clientDataBytes));
  } catch {
    return { ok: false, err: 'Dữ liệu clientDataJSON không hợp lệ.' };
  }
  if (clientData.type !== 'webauthn.get') return { ok: false, err: 'Loại xác thực WebAuthn không đúng.' };
  if (clientData.origin !== url.origin) return { ok: false, err: 'Origin WebAuthn không khớp.' };

  const chRow = await db.prepare(
    "DELETE FROM ext_dev_challenge WHERE ch = ? AND ma = ? AND kind = 'auth' AND exp >= ? RETURNING ch"
  ).bind(String(clientData.challenge || ''), ma, now).first();
  if (!chRow) return { ok: false, err: 'Phiên xác thực sinh trắc học đã hết hạn. Vui lòng thử lại.' };

  const authData = b64uToBytes(assertion.response.authenticatorData);
  if (authData.length < 37) return { ok: false, err: 'authenticatorData không hợp lệ.' };

  const expectedRpHash = await sha256Bytes(url.hostname);
  if (!eqBytes(authData.slice(0, 32), expectedRpHash)) return { ok: false, err: 'RP ID không khớp.' };

  const flags = authData[32];
  if ((flags & 0x01) === 0 || (flags & 0x04) === 0) {
    return { ok: false, err: 'Thiết bị chưa xác nhận sinh trắc học (FaceID / Vân tay).' };
  }

  const signCount = new DataView(authData.buffer, authData.byteOffset + 33, 4).getUint32(0);
  const sigBytes = b64uToBytes(assertion.response.signature);
  const cdHash = await sha256Bytes(clientDataBytes);
  const signedData = new Uint8Array(authData.length + cdHash.length);
  signedData.set(authData, 0);
  signedData.set(cdHash, authData.length);

  let valid = false;
  try {
    valid = await verifyWaSignature(b64uToBytes(pk.pub_spki), pk.alg, sigBytes, signedData);
  } catch {
    valid = false;
  }
  if (!valid) return { ok: false, err: 'Chữ ký sinh trắc học không hợp lệ.' };

  const cloneWarn = pk.sign_count > 0 && signCount > 0 && signCount <= pk.sign_count;
  await db.prepare('UPDATE ext_dev_passkey SET sign_count = ?, last_at = ? WHERE cred_id = ?')
    .bind(Math.max(pk.sign_count, signCount), now, credId).run();

  return { ok: true, credId, cloneWarn };
}

// ---------- Main Router ----------

export async function devFetch(req, env, url, helpers) {
  const p = url.pathname;
  const db = env.DB;
  const now = Date.now();
  const demo = helpers.isDemo(env, url);
  const { json, bad } = helpers;
  const ip = req.headers.get('cf-connecting-ip') || '';
  const ua = req.headers.get('user-agent') || '';

  // 1. Intercept POST /api/cham when device lock or WebAuthn is enabled
  if (p === '/api/cham' && req.method === 'POST') {
    if (demo) return null;
    await helpers.ensureSchema(db);
    const cfg = await getDevCfg(db);
    if (cfg.mode === 'off') return null;

    const s = await helpers.session(db, req, 'nv');
    if (!s) return null; // let core api() return 401

    const ma = s.nv.ma;
    const may = req.may || '';
    const body = await req.clone().json().catch(() => ({}));
    const fp = cleanStr(body.ext_fp || '', 64);

    // Check shared device
    const shared = await checkSharedDevice(db, ma, may);
    if (shared) {
      await logAlert(db, {
        loai: 'shared_device',
        muc_do: 'high',
        ma,
        may,
        ip,
        chi_tiet: `Thiết bị ${may} đã gắn/dùng bởi ${shared.ma} (${shared.source}) · ${shortUA(ua)}`
      }, helpers);
      if (cfg.block_shared === '1' && (cfg.mode === 'device' || cfg.mode === 'both')) {
        return json({
          ok: false,
          loi: `Thiết bị này đã từng gắn với nhân viên ${shared.ma}. Không thể dùng chung thiết bị để chấm công.`
        }, 403);
      }
    }

    // Check WebAuthn status early so untrusted devices can still verify via biometrics
    const pkCountRow = await db.prepare(
      "SELECT COUNT(*) AS n FROM ext_dev_passkey WHERE ma = ? AND trang_thai = 'active'"
    ).bind(ma).first();
    const hasPasskey = Number(pkCountRow ? pkCountRow.n : 0) > 0;
    let waVerified = false;

    // Check trusted device
    const maxDev = Math.max(1, Math.min(5, Number(cfg.max_dev) || 1));
    let trusted = may
      ? await db.prepare('SELECT * FROM ext_dev_trusted WHERE ma = ? AND may = ?').bind(ma, may).first()
      : null;

    if (!trusted || trusted.trang_thai !== 'active') {
      const activeCountRow = await db.prepare(
        "SELECT COUNT(*) AS n FROM ext_dev_trusted WHERE ma = ? AND trang_thai = 'active'"
      ).bind(ma).first();
      const activeCount = Number(activeCountRow ? activeCountRow.n : 0);

      if (!trusted && activeCount === 0 && cfg.auto_first === '1' && !shared && may) {
        const id = 'DV-' + helpers.randHex(6);
        await db.prepare(
          "INSERT INTO ext_dev_trusted (id, ma, may, nhan, fp, trang_thai, tao_at, duyet_at, duyet_boi, last_at) VALUES (?, ?, ?, ?, ?, 'active', ?, ?, 'auto', ?)"
        ).bind(id, ma, may, shortUA(ua), fp, now, now, now).run();
        await enforceMaxTrustedDevices(db, ma, id, maxDev);
        trusted = { id, ma, may, trang_thai: 'active' };
      } else if ((cfg.mode === 'device' || cfg.mode === 'both') && hasPasskey && body.ext_wa_assertion) {
        const resWa = await verifyAssertion(db, ma, body.ext_wa_assertion, url, now);
        if (!resWa.ok) {
          await logAlert(db, {
            loai: 'webauthn_fail',
            muc_do: 'high',
            ma,
            may,
            ip,
            chi_tiet: resWa.err
          }, helpers);
          return json({ ok: false, ext_need_wa: 1, loi: resWa.err }, 403);
        }
        waVerified = true;
        await logAlert(db, {
          loai: 'untrusted_device',
          muc_do: 'info',
          ma,
          may,
          ip,
          chi_tiet: `Chấm công từ thiết bị lạ đã xác thực sinh trắc học (${shortUA(ua)})`
        }, helpers);
        if (resWa.cloneWarn) {
          await logAlert(db, {
            loai: 'webauthn_fail',
            muc_do: 'high',
            ma,
            may,
            ip,
            chi_tiet: 'Cảnh báo signCount WebAuthn bất thường (nghi vấn sao chép khóa).'
          }, helpers);
        }
      } else {
        await logAlert(db, {
          loai: 'untrusted_device',
          muc_do: activeCount > 0 ? 'high' : 'warn',
          ma,
          may,
          ip,
          chi_tiet: activeCount >= maxDev
            ? `Chấm công từ thiết bị lạ (${shortUA(ua)}), đã có ${activeCount}/${maxDev} thiết bị tin cậy`
            : `Thiết bị chưa được duyệt (${shortUA(ua)})`
        }, helpers);

        if (cfg.mode === 'device' || cfg.mode === 'both') {
          if (hasPasskey) {
            return json({
              ok: false,
              ext_need_wa: 1,
              ext_need_device: 1,
              loi: 'Thiết bị này chưa được tin cậy. Vui lòng xác thực FaceID / Vân tay để chấm công hoặc gửi yêu cầu duyệt thiết bị.'
            }, 403);
          }
          return json({
            ok: false,
            ext_need_device: 1,
            loi: trusted && trusted.trang_thai === 'pending'
              ? 'Thiết bị này đang chờ quản lý duyệt. Vui lòng báo quản lý duyệt thiết bị trước khi chấm công.'
              : 'Thiết bị này chưa được cấp quyền chấm công cho tài khoản ' + ma + '. Vào mục Bạn → Thiết bị & Sinh trắc học để gửi yêu cầu duyệt.'
          }, 403);
        }
      }
    } else {
      await db.prepare("UPDATE ext_dev_trusted SET last_at = ?, fp = COALESCE(NULLIF(?, ''), fp) WHERE id = ?")
        .bind(now, fp, trusted.id).run();
    }

    // Check WebAuthn (if mode === 'both' or wa_req === '1', or employee has active passkeys)
    const needWa = (cfg.mode === 'both' && cfg.wa_req === '1') || (cfg.mode === 'both' && hasPasskey);

    if (needWa && !waVerified) {
      if (!hasPasskey) {
        return json({
          ok: false,
          ext_need_wa: 1,
          loi: 'Công ty yêu cầu xác thực FaceID / Vân tay khi chấm công. Vào mục Bạn → Thiết bị & Sinh trắc học để đăng ký.'
        }, 403);
      }
      const resWa = await verifyAssertion(db, ma, body.ext_wa_assertion, url, now);
      if (!resWa.ok) {
        await logAlert(db, {
          loai: 'webauthn_fail',
          muc_do: 'high',
          ma,
          may,
          ip,
          chi_tiet: resWa.err
        }, helpers);
        return json({ ok: false, ext_need_wa: 1, loi: resWa.err }, 403);
      }
      if (resWa.cloneWarn) {
        await logAlert(db, {
          loai: 'webauthn_fail',
          muc_do: 'high',
          ma,
          may,
          ip,
          chi_tiet: 'Cảnh báo signCount WebAuthn bất thường (nghi vấn sao chép khóa).'
        }, helpers);
      }
    }

    return null; // Passed all checks -> proceed to core /api/cham
  }

  // 2. Passive alert on login from a shared device
  if (p === '/api/dang-nhap' && req.method === 'POST') {
    if (demo || !req.may) return null;
    await helpers.ensureSchema(db);
    const body = await req.clone().json().catch(() => null);
    const ma = body && body.ma ? String(body.ma).trim().toUpperCase() : '';
    if (ma) {
      const shared = await checkSharedDevice(db, ma, req.may);
      if (shared) {
        await logAlert(db, {
          loai: 'shared_device',
          muc_do: 'warn',
          ma,
          may: req.may,
          ip,
          chi_tiet: `Đăng nhập trên thiết bị đã gắn với ${shared.ma} · ${shortUA(ua)}`
        }, helpers);
      }
    }
    return null;
  }

  if (!p.startsWith('/api/ext/dev/')) return null;

  await helpers.ensureSchema(db);
  if (demo) return bad('Tính năng bảo mật thiết bị chưa bật ở bản dùng thử.', 403);

  // ---------- Employee Endpoints ----------
  if (p === '/api/ext/dev/me' && req.method === 'GET') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const ma = s.nv.ma;
    const cfg = await getDevCfg(db);
    const devices = (await db.prepare(
      'SELECT id, may, nhan, trang_thai, tao_at, duyet_at, duyet_boi, last_at, ghi_chu FROM ext_dev_trusted WHERE ma = ? ORDER BY tao_at DESC'
    ).bind(ma).all()).results || [];
    const passkeys = (await db.prepare(
      "SELECT cred_id, may, alg, nhan, tao_at, last_at FROM ext_dev_passkey WHERE ma = ? AND trang_thai = 'active' ORDER BY tao_at DESC"
    ).bind(ma).all()).results || [];
    const curMay = req.may || '';
    const curTrusted = devices.find(d => d.may === curMay) || null;
    return json({
      ok: true,
      cfg,
      cur_may: curMay,
      cur_ua: shortUA(ua),
      cur_trusted: curTrusted,
      devices,
      passkeys
    });
  }

  if (p === '/api/ext/dev/request' && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const ma = s.nv.ma;
    const may = req.may || '';
    if (!may) return bad('Không nhận diện được mã thiết bị.');

    const body = await req.json().catch(() => ({}));
    const ghiChu = cleanStr(body.ghi_chu || '', 150);
    const fp = cleanStr(body.fp || '', 64);

    const shared = await checkSharedDevice(db, ma, may);
    if (shared) {
      await logAlert(db, {
        loai: 'req_device',
        muc_do: 'high',
        ma,
        may,
        ip,
        chi_tiet: `Yêu cầu duyệt thiết bị đang gắn với ${shared.ma}: ${ghiChu || shortUA(ua)}`
      }, helpers);
    }

    const existing = await db.prepare('SELECT * FROM ext_dev_trusted WHERE ma = ? AND may = ?').bind(ma, may).first();
    if (existing && existing.trang_thai === 'active') return json({ ok: true, status: 'active' });

    const cfg = await getDevCfg(db);
    const activeCountRow = await db.prepare(
      "SELECT COUNT(*) AS n FROM ext_dev_trusted WHERE ma = ? AND trang_thai = 'active'"
    ).bind(ma).first();
    const activeCount = Number(activeCountRow ? activeCountRow.n : 0);

    // Auto-approve if first device, auto_first enabled, and not shared
    if (activeCount === 0 && cfg.auto_first === '1' && !shared) {
      let devId = existing ? existing.id : ('DV-' + helpers.randHex(6));
      if (existing) {
        await db.prepare(
          "UPDATE ext_dev_trusted SET trang_thai = 'active', duyet_at = ?, duyet_boi = 'auto', nhan = ?, fp = ? WHERE id = ?"
        ).bind(now, shortUA(ua), fp, existing.id).run();
      } else {
        await db.prepare(
          "INSERT INTO ext_dev_trusted (id, ma, may, nhan, fp, trang_thai, tao_at, duyet_at, duyet_boi, last_at, ghi_chu) VALUES (?, ?, ?, ?, ?, 'active', ?, ?, 'auto', ?, ?)"
        ).bind(devId, ma, may, shortUA(ua), fp, now, now, now, ghiChu).run();
      }
      await enforceMaxTrustedDevices(db, ma, devId, cfg.max_dev);
      return json({ ok: true, status: 'active', msg: 'Đã kích hoạt thiết bị tin cậy thành công.' });
    }

    if (existing) {
      await db.prepare(
        "UPDATE ext_dev_trusted SET trang_thai = 'pending', nhan = ?, fp = ?, ghi_chu = ?, tao_at = ? WHERE id = ?"
      ).bind(shortUA(ua), fp, ghiChu, now, existing.id).run();
    } else {
      await db.prepare(
        "INSERT INTO ext_dev_trusted (id, ma, may, nhan, fp, trang_thai, tao_at, ghi_chu) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)"
      ).bind('DV-' + helpers.randHex(6), ma, may, shortUA(ua), fp, now, ghiChu).run();
    }
    await logAlert(db, {
      loai: 'req_device',
      muc_do: 'info',
      ma,
      may,
      ip,
      chi_tiet: `Gửi yêu cầu duyệt thiết bị mới (${shortUA(ua)})${ghiChu ? ': ' + ghiChu : ''}`
    }, helpers);
    return json({ ok: true, status: 'pending', msg: 'Đã gửi yêu cầu duyệt thiết bị cho quản lý.' });
  }

  // Self-service switch/trust current device via WebAuthn biometric verification
  if (p === '/api/ext/dev/trust-with-wa' && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const ma = s.nv.ma;
    const may = req.may || '';
    if (!may) return bad('Không nhận diện được mã thiết bị.');

    const cfg = await getDevCfg(db);
    const body = await req.json().catch(() => ({}));
    const fp = cleanStr(body.fp || '', 64);

    const shared = await checkSharedDevice(db, ma, may);
    if (shared && cfg.block_shared === '1') {
      return bad('Thiết bị này đã từng gắn với nhân viên ' + shared.ma + '. Không thể dùng chung thiết bị.', 403);
    }

    const pkCountRow = await db.prepare(
      "SELECT COUNT(*) AS n FROM ext_dev_passkey WHERE ma = ? AND trang_thai = 'active'"
    ).bind(ma).first();
    if (!Number(pkCountRow ? pkCountRow.n : 0)) {
      return bad('Bạn chưa đăng ký khóa sinh trắc học (FaceID / Vân tay).', 400);
    }

    const resWa = await verifyAssertion(db, ma, body.ext_wa_assertion, url, now);
    if (!resWa.ok) {
      await logAlert(db, {
        loai: 'webauthn_fail',
        muc_do: 'high',
        ma,
        may,
        ip,
        chi_tiet: 'Đổi thiết bị tin cậy thất bại: ' + resWa.err
      }, helpers);
      return bad(resWa.err, 403);
    }

    const existing = await db.prepare('SELECT * FROM ext_dev_trusted WHERE ma = ? AND may = ?').bind(ma, may).first();
    const devId = existing ? existing.id : ('DV-' + helpers.randHex(6));
    if (existing) {
      await db.prepare(
        "UPDATE ext_dev_trusted SET trang_thai = 'active', duyet_at = ?, duyet_boi = 'wa', nhan = ?, fp = COALESCE(NULLIF(?, ''), fp), last_at = ? WHERE id = ?"
      ).bind(now, shortUA(ua), fp, now, devId).run();
    } else {
      await db.prepare(
        "INSERT INTO ext_dev_trusted (id, ma, may, nhan, fp, trang_thai, tao_at, duyet_at, duyet_boi, last_at, ghi_chu) VALUES (?, ?, ?, ?, ?, 'active', ?, ?, 'wa', ?, 'Đổi qua sinh trắc học')"
      ).bind(devId, ma, may, shortUA(ua), fp, now, now, now).run();
    }

    const revokedCount = await enforceMaxTrustedDevices(db, ma, devId, cfg.max_dev);
    await logAlert(db, {
      loai: 'req_device',
      muc_do: 'info',
      ma,
      may,
      ip,
      chi_tiet: `Tự động đổi thiết bị tin cậy qua sinh trắc học (${shortUA(ua)})${revokedCount ? ' · Đã bỏ tin cậy ' + revokedCount + ' máy cũ' : ''}`
    }, helpers);

    return json({
      ok: true,
      status: 'active',
      revoked_count: revokedCount,
      msg: revokedCount
        ? `Đã cập nhật thiết bị này làm thiết bị tin cậy (đã bỏ tin cậy ${revokedCount} thiết bị cũ).`
        : 'Đã cập nhật thiết bị này làm thiết bị tin cậy.'
    });
  }

  // WebAuthn Registration Options
  if (p === '/api/ext/dev/wa/reg-options' && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const ma = s.nv.ma;
    const ch = randB64u(32);
    await db.prepare('DELETE FROM ext_dev_challenge WHERE exp < ?').bind(now).run();
    await db.prepare("INSERT INTO ext_dev_challenge (ch, ma, kind, exp) VALUES (?, ?, 'reg', ?)")
      .bind(ch, ma, now + 180e3).run();

    const existing = (await db.prepare(
      "SELECT cred_id FROM ext_dev_passkey WHERE ma = ? AND trang_thai = 'active'"
    ).bind(ma).all()).results || [];

    return json({
      ok: true,
      options: {
        challenge: ch,
        rp: { name: 'Chấm công nhân sự', id: url.hostname },
        user: {
          id: bytesToB64u(new TextEncoder().encode(ma)),
          name: ma,
          displayName: s.nv.ten || ma
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 }
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred'
        },
        timeout: 60000,
        attestation: 'none',
        excludeCredentials: existing.map(x => ({ type: 'public-key', id: x.cred_id }))
      }
    });
  }

  // WebAuthn Registration Verify
  if (p === '/api/ext/dev/wa/reg-verify' && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const ma = s.nv.ma;
    const body = await req.json().catch(() => null);
    if (!body || !body.id || !body.response) return bad('Dữ liệu đăng ký WebAuthn không hợp lệ.');

    let clientData;
    try {
      clientData = JSON.parse(new TextDecoder().decode(b64uToBytes(body.response.clientDataJSON)));
    } catch {
      return bad('clientDataJSON không hợp lệ.');
    }
    if (clientData.type !== 'webauthn.create') return bad('Loại WebAuthn không hợp lệ.');
    if (clientData.origin !== url.origin) return bad('Origin không khớp.');

    const chRow = await db.prepare(
      "DELETE FROM ext_dev_challenge WHERE ch = ? AND ma = ? AND kind = 'reg' AND exp >= ? RETURNING ch"
    ).bind(String(clientData.challenge || ''), ma, now).first();
    if (!chRow) return bad('Phiên đăng ký đã hết hạn. Vui lòng thử lại.');

    if (!body.response.attestationObject) {
      return bad('Thiếu dữ liệu attestationObject từ thiết bị.');
    }

    let alg = -7;
    let spkiBytes = null;
    try {
      const att = decodeCbor(b64uToBytes(body.response.attestationObject));
      const authData = att && att.authData;
      if (!(authData instanceof Uint8Array) || authData.length < 55) {
        return bad('Dữ liệu authData không hợp lệ.');
      }
      const expectedRpHash = await sha256Bytes(url.hostname);
      if (!eqBytes(authData.slice(0, 32), expectedRpHash)) return bad('RP ID không khớp.');
      const flags = authData[32];
      if ((flags & 0x01) === 0 || (flags & 0x04) === 0 || (flags & 0x40) === 0) {
        return bad('Thiết bị chưa xác thực sinh trắc học hợp lệ (UP/UV/AT).');
      }
      // Skip rpIdHash(32) + flags(1) + signCount(4) + aaguid(16) = 53 bytes
      const credIdLen = (authData[53] << 8) | authData[54];
      if (credIdLen <= 0 || 55 + credIdLen >= authData.length) {
        return bad('Độ dài credential ID không hợp lệ.');
      }
      const attCredId = authData.slice(55, 55 + credIdLen);
      const rawIdBytes = b64uToBytes(body.rawId || body.id);
      if (!eqBytes(attCredId, rawIdBytes)) {
        return bad('Credential ID không khớp với thiết bị.');
      }
      const coseObj = decodeCbor(authData.slice(55 + credIdLen));
      alg = Number(coseObj[3] || -7);
      if (alg === -7) spkiBytes = coseP256ToSpki(coseObj);
      else if (body.response.publicKey && alg === -257) {
        const pkBytes = b64uToBytes(body.response.publicKey);
        await importWaPublicKey(pkBytes, alg);
        spkiBytes = pkBytes;
      }
    } catch (e) {
      return bad('Không đọc được khóa sinh trắc học từ thiết bị: ' + e.message);
    }
    if (!spkiBytes) return bad('Trình duyệt không cung cấp khóa công khai hợp lệ (hỗ trợ ES256 / P-256).');

    const credId = String(body.id);
    const existingCred = await db.prepare('SELECT ma FROM ext_dev_passkey WHERE cred_id = ?').bind(credId).first();
    if (existingCred && String(existingCred.ma || '').toUpperCase() !== String(ma || '').toUpperCase()) {
      return bad('Khóa sinh trắc học này đã được đăng ký cho tài khoản khác.', 409);
    }
    const label = cleanStr(body.label || shortUA(ua), 60);
    await db.prepare(
      "INSERT INTO ext_dev_passkey (cred_id, ma, may, alg, pub_spki, sign_count, nhan, tao_at, last_at, trang_thai) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 'active') ON CONFLICT(cred_id) DO UPDATE SET may = excluded.may, alg = excluded.alg, pub_spki = excluded.pub_spki, nhan = excluded.nhan, trang_thai = 'active' WHERE ma = excluded.ma"
    ).bind(credId, ma, req.may || '', alg, bytesToB64u(spkiBytes), label, now, now).run();

    return json({ ok: true, msg: 'Đã đăng ký FaceID / Vân tay thành công.' });
  }

  // WebAuthn Auth Options (for /api/cham)
  if (p === '/api/ext/dev/wa/auth-options' && req.method === 'POST') {
    const s = await helpers.session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const ma = s.nv.ma;
    const pks = (await db.prepare(
      "SELECT cred_id FROM ext_dev_passkey WHERE ma = ? AND trang_thai = 'active'"
    ).bind(ma).all()).results || [];
    if (!pks.length) return json({ ok: true, skip: true });

    const ch = randB64u(32);
    await db.prepare('DELETE FROM ext_dev_challenge WHERE exp < ?').bind(now).run();
    await db.prepare("INSERT INTO ext_dev_challenge (ch, ma, kind, exp) VALUES (?, ?, 'auth', ?)")
      .bind(ch, ma, now + 180e3).run();

    return json({
      ok: true,
      options: {
        challenge: ch,
        rpId: url.hostname,
        timeout: 60000,
        userVerification: 'required',
        allowCredentials: pks.map(x => ({ type: 'public-key', id: x.cred_id }))
      }
    });
  }

  // ---------- Admin Endpoints (/quan-tri) ----------
  const qt = await helpers.qtUser(db, req);
  if (!qt) return bad('Cần đăng nhập trang quản trị.', 401);
  const canManage = qt.sys === 1;

  if (p === '/api/ext/dev/admin/overview' && req.method === 'GET') {
    const cfg = await getDevCfg(db);
    const devices = (await db.prepare(
      'SELECT d.*, n.ten FROM ext_dev_trusted d LEFT JOIN nv n ON n.ma = d.ma ORDER BY CASE d.trang_thai WHEN \'pending\' THEN 0 WHEN \'active\' THEN 1 ELSE 2 END, d.tao_at DESC LIMIT 300'
    ).all()).results || [];
    const passkeys = (await db.prepare(
      "SELECT p.cred_id, p.ma, p.may, p.nhan, p.tao_at, p.last_at, n.ten FROM ext_dev_passkey p LEFT JOIN nv n ON n.ma = p.ma WHERE p.trang_thai = 'active' ORDER BY p.tao_at DESC LIMIT 300"
    ).all()).results || [];
    const alerts = (await db.prepare(
      'SELECT a.*, n.ten FROM ext_dev_alert a LEFT JOIN nv n ON n.ma = a.ma ORDER BY a.xu_ly ASC, a.tao_at DESC LIMIT 150'
    ).all()).results || [];
    return json({ ok: true, cfg, devices, passkeys, alerts, can_manage: canManage });
  }

  if (!canManage) return bad('Chỉ Quản trị hệ thống mới có quyền thay đổi cấu hình bảo mật thiết bị.', 403);

  if (p === '/api/ext/dev/admin/cfg' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const patch = {};
    if (['off', 'warn', 'device', 'both'].includes(body.mode)) patch.mode = body.mode;
    if (body.wa_req === '0' || body.wa_req === '1') patch.wa_req = body.wa_req;
    if (body.auto_first === '0' || body.auto_first === '1') patch.auto_first = body.auto_first;
    if (body.block_shared === '0' || body.block_shared === '1') patch.block_shared = body.block_shared;
    if (body.max_dev !== undefined) {
      patch.max_dev = String(Math.max(1, Math.min(5, Number(body.max_dev) || 1)));
    }
    await setDevCfg(db, patch);
    await helpers.qtLog(db, qt, 'cập nhật cấu hình khóa thiết bị chấm công', 'cfg', JSON.stringify(patch));
    return json({ ok: true, cfg: await getDevCfg(db) });
  }

  if (p === '/api/ext/dev/admin/device-action' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const id = cleanStr(body.id, 60);
    const act = body.act; // 'approve' | 'revoke' | 'delete'
    const row = await db.prepare('SELECT * FROM ext_dev_trusted WHERE id = ?').bind(id).first();
    if (!row) return bad('Không tìm thấy thiết bị.', 404);

    if (act === 'approve') {
      const cfg = await getDevCfg(db);
      await db.prepare(
        "UPDATE ext_dev_trusted SET trang_thai = 'active', duyet_at = ?, duyet_boi = ? WHERE id = ?"
      ).bind(now, qt.ma || qt.ten, id).run();
      const revokedCount = await enforceMaxTrustedDevices(db, row.ma, id, cfg.max_dev);
      await helpers.qtLog(
        db,
        qt,
        'duyệt thiết bị chấm công',
        row.ma,
        `${row.may} (${row.nhan})${revokedCount ? ' · bỏ tin cậy ' + revokedCount + ' máy cũ' : ''}`
      );
    } else if (act === 'revoke') {
      await db.prepare("UPDATE ext_dev_trusted SET trang_thai = 'revoked' WHERE id = ?").bind(id).run();
      await helpers.qtLog(db, qt, 'thu hồi thiết bị chấm công', row.ma, `${row.may} (${row.nhan})`);
    } else if (act === 'delete') {
      await db.prepare('DELETE FROM ext_dev_trusted WHERE id = ?').bind(id).run();
      await helpers.qtLog(db, qt, 'xóa thiết bị chấm công', row.ma, `${row.may} (${row.nhan})`);
    } else {
      return bad('Hành động không hợp lệ.');
    }
    return json({ ok: true });
  }

  if (p === '/api/ext/dev/admin/passkey-revoke' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const credId = cleanStr(body.cred_id, 200);
    const row = await db.prepare('SELECT * FROM ext_dev_passkey WHERE cred_id = ?').bind(credId).first();
    if (!row) return bad('Không tìm thấy khóa sinh trắc học.', 404);
    await db.prepare("UPDATE ext_dev_passkey SET trang_thai = 'revoked' WHERE cred_id = ?").bind(credId).run();
    await helpers.qtLog(db, qt, 'gỡ khóa sinh trắc học', row.ma, row.nhan || credId.slice(0, 12));
    return json({ ok: true });
  }

  if (p === '/api/ext/dev/admin/alert-resolve' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    if (body.all) {
      await db.prepare('UPDATE ext_dev_alert SET xu_ly = 1, xu_ly_boi = ?, xu_ly_at = ? WHERE xu_ly = 0')
        .bind(qt.ma || qt.ten, now).run();
    } else {
      const id = cleanStr(body.id, 60);
      await db.prepare('UPDATE ext_dev_alert SET xu_ly = 1, xu_ly_boi = ?, xu_ly_at = ? WHERE id = ?')
        .bind(qt.ma || qt.ten, now, id).run();
    }
    return json({ ok: true });
  }

  return null;
}
