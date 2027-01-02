import { EXT_REV } from './ext-common.js';

export async function meetEnsureSchema(db) {
  try {
    const vRow = await db.prepare("SELECT v FROM cfg WHERE k = 'ext_meet_schema_v'").first();
    if (vRow && vRow.v === '2') return;
  } catch { }
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS ext_meetings (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      owner_ma TEXT NOT NULL,
      owner_name TEXT DEFAULT '',
      pb TEXT DEFAULT '',
      r2_key TEXT DEFAULT '',
      r2_size INTEGER DEFAULT 0,
      mime_type TEXT DEFAULT '',
      duration_sec INTEGER DEFAULT 0,
      transcript TEXT DEFAULT '[]',
      summary TEXT DEFAULT '',
      minutes TEXT DEFAULT '',
      action_items TEXT DEFAULT '[]',
      is_locked INTEGER DEFAULT 0,
      deleted_at INTEGER DEFAULT NULL,
      deleted_by TEXT DEFAULT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS ext_meetings_owner ON ext_meetings (owner_ma, deleted_at, updated_at DESC)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS ext_meetings_del ON ext_meetings (deleted_at, updated_at DESC)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ext_meeting_shares (
      meeting_id TEXT NOT NULL,
      ma_nv TEXT NOT NULL,
      ten_nv TEXT DEFAULT '',
      role TEXT DEFAULT 'viewer',
      added_by TEXT DEFAULT '',
      at INTEGER NOT NULL,
      PRIMARY KEY (meeting_id, ma_nv)
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS ext_meeting_shares_nv ON ext_meeting_shares (ma_nv)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ext_meeting_logs (
      id TEXT PRIMARY KEY,
      meeting_id TEXT NOT NULL,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT DEFAULT '',
      at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS ext_meeting_logs_mid ON ext_meeting_logs (meeting_id, at DESC)`)
  ]);
  try {
    await db.prepare(`ALTER TABLE ext_meetings ADD COLUMN audios TEXT DEFAULT '[]'`).run();
  } catch {}
  try {
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('ext_meet_schema_v', '2') ON CONFLICT(k) DO UPDATE SET v = '2'").run();
  } catch {}
}

function uid(prefix) {
  return (prefix || 'm') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

async function addLog(db, meetingId, actor, action, detail) {
  try {
    await db.prepare(
      'INSERT INTO ext_meeting_logs (id, meeting_id, actor, action, detail, at) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(uid('mlog'), meetingId, String(actor || ''), String(action || ''), String(detail || '').slice(0, 500), Date.now()).run();
  } catch {}
}

async function getAdminActor(req, db, helpers) {
  const qu = await helpers.qtUser(db, req);
  if (!qu) return null;
  const qs = await helpers.qtScope(db, qu);
  if (qs && !qs.none && !qs.pb.length && (qs.sys || qs.can(['thongtin', 'appnv']))) {
    return { ma: String(qu.u || qu.ma || 'admin').trim().toUpperCase(), name: qu.ten || qu.u || 'Quản trị viên', isAdmin: true, qs };
  }
  return null;
}

async function loadUnitNvList(db, k, helpers) {
  if (helpers && typeof helpers.xcLoad === 'function') {
    const L0 = await helpers.xcLoad(db, k);
    if (!L0 || L0.loi || !L0.u || !L0.u.data || !Array.isArray(L0.u.data.NV)) return [];
    return L0.u.data.NV;
  }
  const parts = (await db.prepare('SELECT v FROM qt_part WHERE k = ? ORDER BY i').bind(k).all()).results || [];
  const raw = parts.map(x => x.v).join('');
  if (!raw) return [];
  const u = JSON.parse(raw);
  return (u && u.data && Array.isArray(u.data.NV)) ? u.data.NV : [];
}

async function listAllEmployees(db, helpers, unitFilterFn) {
  try {
    const rows = (await db.prepare("SELECT k FROM qt_kv WHERE k LIKE 'unit:%' ORDER BY k").all()).results || [];
    const out = [];
    const seen = new Set();
    for (const r of rows) {
      const uid = r.k.slice(5);
      if (unitFilterFn && !unitFilterFn(uid)) continue;
      const list = await loadUnitNvList(db, r.k, helpers);
      for (const x of list) {
        if (!x) continue;
        const ma = String(x['Mã NV'] || x.ma || '').trim();
        if (!ma || seen.has(ma.toUpperCase())) continue;
        seen.add(ma.toUpperCase());
        out.push({
          ma,
          ten: String(x['Họ và tên'] || x.ten || '').trim(),
          pb: String(x['Phòng ban'] || x.pb || '').trim()
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function getEmpInfo(db, ma, helpers) {
  try {
    const up = String(ma || '').trim().toUpperCase();
    if (!up) return { ma, name: ma, pb: '' };
    const emps = await listAllEmployees(db, helpers);
    const found = emps.find(x => x.ma.toUpperCase() === up);
    if (found) {
      return {
        ma: found.ma,
        name: found.ten || found.ma,
        pb: found.pb || ''
      };
    }
  } catch {}
  return { ma, name: ma, pb: '' };
}

export async function meetFetch(req, env, url, helpers) {
  const p = url.pathname;
  if (p === '/cuoc-hop' && req.method === 'GET') {
    const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cuộc họp &amp; Ghi âm</title>
<style>:root{--mbg:#F4F2EA;--mcard:#FFFFFF;--mline:#EAE6DA;--mtx:#1F2A1C;--mmut:#5F6B5A;--m:#3F6B35;--m2:#5C8A4A;--mws:#E3EFD9;--mwt:#2F6B2A;--mwarns:#FCEFD9;--mwarnt:#A35F0F;--merr:#FDE7E7;--merrt:#B42318;--moff:#F1EFE8;--r-lg:14px;--r:10px}
@media(prefers-color-scheme:dark){:root{--mbg:#121410;--mcard:#1C1F19;--mline:#2C3027;--mtx:#E8EBE2;--mmut:#A3AC9C;--m:#8BC17A;--m2:#4E7A40;--mws:#21321B;--mwt:#9BD38A;--mwarns:#3A2C1C;--mwarnt:#E8B06A;--merr:#3A1F1A;--merrt:#E58B7C;--moff:#22251F}}
body{margin:0;background:var(--mbg);color:var(--mtx);font-family:"Be Vietnam Pro","Segoe UI",system-ui,sans-serif;font-size:15px;line-height:1.45}</style>
</head><body><div id="ext-meet-page"></div><script src="/ext/app.js?v=${EXT_REV}"></script></body></html>`;
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
  }
  if (p === '/quan-ly/cuoc-hop' && req.method === 'GET') {
    const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Quản lý Cuộc họp &amp; R2</title>
<style>:root{--paper:#F1F4F2;--surface:#FFFFFF;--surface-2:#E7EDE9;--line:#D8E1DB;--line-2:#B4C3BA;--ink:#16241D;--ink-2:#2A3C33;--muted:#4A5C52;--pri:#3A6B56;--pri-soft:#DFEBE4;--pri-ink:#2B5444;--warn:#8F4F00;--warn-soft:#F8DFB5;--danger:#B3261A;--danger-soft:#F6D3CC;--r-lg:14px;--r:10px}
@media(prefers-color-scheme:dark){:root{--paper:#0C1310;--surface:#131C17;--surface-2:#18241E;--line:#23332B;--line-2:#33493E;--ink:#E4EEE8;--ink-2:#C2D2C9;--muted:#97AAA0;--pri:#7DB39A;--pri-soft:#173126;--pri-ink:#A6CDB9;--warn:#E9B160;--warn-soft:#382A14;--danger:#EE8E7F;--danger-soft:#3A1E1A}}
body{margin:0;background:var(--paper);color:var(--ink);font-family:"Lexend","Segoe UI",system-ui,sans-serif;font-size:14px;line-height:1.5}</style>
</head><body><div id="ext-meet-admin-page"></div><script src="/ext/admin.js?v=${EXT_REV}"></script></body></html>`;
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
  }
  if (!p.startsWith('/api/ext/meet')) return null;

  const db = env.DB;
  await helpers.ensureSchema(db);
  await meetEnsureSchema(db);
  const { json, bad } = helpers;
  const now = Date.now();

  const admin = await getAdminActor(req, db, helpers);
  const s = await helpers.session(db, req, 'nv');
  if (!s && !admin) return bad('Chưa đăng nhập hoặc không có quyền.', 401);

  const empMa = s ? String((s.nv && s.nv.ma) || s.ma || '').trim().toUpperCase() : '';
  const actorMa = (empMa || (admin ? admin.ma : '')).trim().toUpperCase();
  const isAdmin = !!admin;

  // 1. Danh sách nhân viên (để chia sẻ / đổi owner, giới hạn theo đơn vị)
  if (p === '/api/ext/meet/employees' && req.method === 'GET') {
    let unitFilterFn = null;
    if (isAdmin && admin.qs && !admin.qs.sys) {
      unitFilterFn = uid => admin.qs.unitOk(uid);
    } else if (!isAdmin && empMa) {
      const hs = await helpers.hoSoOf(db, empMa);
      if (hs && hs.uid) unitFilterFn = uid => uid === hs.uid;
    }
    const emps = await listAllEmployees(db, helpers, unitFilterFn);
    return json({ ok: true, employees: emps });
  }

  // 2. Danh sách cuộc họp cho Nhân viên (ẩn bản đã soft delete)
  if (p === '/api/ext/meet/list' && req.method === 'GET') {
    const rows = (await db.prepare(`
      SELECT DISTINCT m.id, m.title, m.owner_ma, m.owner_name, m.pb, m.r2_key, m.r2_size, m.duration_sec,
             m.is_locked, m.created_at, m.updated_at,
             CASE WHEN UPPER(m.owner_ma) = ? THEN 'owner' ELSE COALESCE(sh.role, 'viewer') END AS my_role
      FROM ext_meetings m
      LEFT JOIN ext_meeting_shares sh ON sh.meeting_id = m.id AND UPPER(sh.ma_nv) = ?
      WHERE m.deleted_at IS NULL AND (UPPER(m.owner_ma) = ? OR UPPER(sh.ma_nv) = ?)
      ORDER BY m.updated_at DESC
      LIMIT 200
    `).bind(actorMa, actorMa, actorMa, actorMa).all()).results;
    return json({ ok: true, meetings: rows });
  }

  // 3. Danh sách cuộc họp cho Quản trị (xem toàn bộ kể cả soft delete)
  if (p === '/api/ext/meet/admin/list' && req.method === 'GET') {
    if (!isAdmin) return bad('Chỉ quản trị viên mới có quyền.', 403);
    const unitFilterFn = admin.qs && !admin.qs.sys ? (uid => admin.qs.unitOk(uid)) : null;
    const rows = (await db.prepare(`
      SELECT id, title, owner_ma, owner_name, pb, r2_key, r2_size, duration_sec,
             is_locked, deleted_at, deleted_by, created_at, updated_at
      FROM ext_meetings
      ORDER BY updated_at DESC
      LIMIT 500
    `).all()).results;
    const emps = await listAllEmployees(db, helpers, unitFilterFn);
    const empMap = new Map();
    for (const e of emps) empMap.set(e.ma.toUpperCase(), e);
    let totalR2 = 0, lockedCount = 0, deletedCount = 0;
    for (const r of rows) {
      const emp = empMap.get(String(r.owner_ma || '').trim().toUpperCase());
      if (emp) {
        if (emp.ten) r.owner_name = emp.ten;
        if (!r.pb && emp.pb) r.pb = emp.pb;
      }
      totalR2 += Number(r.r2_size || 0);
      if (r.is_locked) lockedCount++;
      if (r.deleted_at) deletedCount++;
    }
    return json({
      ok: true,
      meetings: rows,
      stats: { total: rows.length, total_r2_bytes: totalR2, locked: lockedCount, deleted: deletedCount }
    });
  }

  // 4. Chi tiết cuộc họp
  if (p === '/api/ext/meet/detail' && req.method === 'GET') {
    const id = String(url.searchParams.get('id') || '').trim();
    if (!id) return bad('Thiếu mã cuộc họp.', 400);
    const m = await db.prepare('SELECT * FROM ext_meetings WHERE id = ?').bind(id).first();
    if (!m) return bad('Không tìm thấy cuộc họp.', 404);
    if (m.deleted_at && !isAdmin) return bad('Cuộc họp đã bị xóa.', 404);

    let myRole = isAdmin ? 'admin' : (String(m.owner_ma || '').trim().toUpperCase() === actorMa ? 'owner' : '');
    if (!myRole) {
      const sh = await db.prepare('SELECT role FROM ext_meeting_shares WHERE meeting_id = ? AND UPPER(ma_nv) = ?').bind(id, actorMa).first();
      if (!sh) return bad('Bạn không có quyền xem cuộc họp này.', 403);
      myRole = sh.role || 'viewer';
    }
    const shares = (await db.prepare('SELECT ma_nv, ten_nv, role, at FROM ext_meeting_shares WHERE meeting_id = ? ORDER BY at ASC').bind(id).all()).results;
    const logs = (await db.prepare('SELECT actor, action, detail, at FROM ext_meeting_logs WHERE meeting_id = ? ORDER BY at DESC LIMIT 30').bind(id).all()).results;
    return json({ ok: true, meeting: m, my_role: myRole, shares, logs });
  }

  // 5. Tạo cuộc họp mới
  if (p === '/api/ext/meet/create' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch {}
    const title = String(body.title || '').trim().slice(0, 160) || ('Cuộc họp ' + new Date(now).toLocaleDateString('vi-VN'));
    const info = isAdmin ? { ma: actorMa, name: admin.name, pb: 'Quản trị' } : await getEmpInfo(db, actorMa, helpers);
    const id = uid('meet');
    await db.prepare(`
      INSERT INTO ext_meetings (id, title, owner_ma, owner_name, pb, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind(id, title, info.ma, info.name, info.pb, now, now).run();
    await addLog(db, id, info.ma, 'create', title);
    return json({ ok: true, id });
  }

  // 6. Upload file ghi âm lên R2
  if (p === '/api/ext/meet/upload' && req.method === 'POST') {
    if (!env.R2) return bad('Chưa cấu hình R2 bucket.', 500);
    const id = String(url.searchParams.get('id') || '').trim();
    if (!id) return bad('Thiếu mã cuộc họp.', 400);
    const m = await db.prepare('SELECT * FROM ext_meetings WHERE id = ? AND deleted_at IS NULL').bind(id).first();
    if (!m) return bad('Không tìm thấy cuộc họp.', 404);
    if (!isAdmin && String(m.owner_ma || '').trim().toUpperCase() !== actorMa) return bad('Chỉ owner mới được upload file ghi âm.', 403);
    if (m.is_locked && !isAdmin) return bad('Cuộc họp đã bị khóa chỉnh sửa.', 403);

    const filename = String(url.searchParams.get('name') || 'audio.webm').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80);
    const mime = req.headers.get('content-type') || 'audio/webm';
    const buf = await req.arrayBuffer();
    if (!buf || buf.byteLength === 0) return bad('File âm thanh rỗng.', 400);
    if (buf.byteLength > 100 * 1024 * 1024) return bad('File vượt quá giới hạn 100MB.', 400);

    const key = `meetings/${id}/${now}-${filename}`;
    await env.R2.put(key, buf, { httpMetadata: { contentType: mime } });
    const dur = Number(url.searchParams.get('duration') || 0) || 0;
    let audios = [];
    try { audios = JSON.parse(m.audios || '[]'); } catch {}
    if (!Array.isArray(audios)) audios = [];
    if (audios.length === 0 && m.r2_key) {
      audios.push({ id: 'legacy', r2_key: m.r2_key, name: 'audio', size: Number(m.r2_size || 0), mime: m.mime_type || 'audio/webm', duration_sec: Number(m.duration_sec || 0), created_at: m.created_at });
    }
    const newAudio = { id: uid('aud'), r2_key: key, name: filename, size: buf.byteLength, mime, duration_sec: dur, created_at: now };
    audios.push(newAudio);
    const totalSize = audios.reduce((sum, a) => sum + Number(a.size || 0), 0);
    await db.prepare(
      'UPDATE ext_meetings SET r2_key = ?, r2_size = ?, mime_type = ?, duration_sec = ?, audios = ?, updated_at = ? WHERE id = ?'
    ).bind(key, totalSize, mime, dur, JSON.stringify(audios), now, id).run();
    await addLog(db, id, actorMa, 'upload_audio', `${filename} (${buf.byteLength} bytes)`);
    return json({ ok: true, audio: newAudio, audios, r2_size: totalSize });
  }

  // 6b. Xóa 1 file ghi âm trong cuộc họp
  if (p === '/api/ext/meet/audio/delete' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch {}
    const id = String(body.id || '').trim();
    const aid = String(body.aid || '').trim();
    const m = await db.prepare('SELECT * FROM ext_meetings WHERE id = ? AND deleted_at IS NULL').bind(id).first();
    if (!m) return bad('Không tìm thấy cuộc họp.', 404);
    if (m.is_locked && !isAdmin) return bad('Cuộc họp đã bị khóa chỉnh sửa.', 403);
    if (!isAdmin && String(m.owner_ma || '').trim().toUpperCase() !== actorMa) {
      const sh = await db.prepare("SELECT 1 FROM ext_meeting_shares WHERE meeting_id = ? AND UPPER(ma_nv) = ? AND role = 'editor'").bind(id, actorMa).first();
      if (!sh) return bad('Bạn không có quyền xóa file ghi âm.', 403);
    }
    let audios = [];
    try { audios = JSON.parse(m.audios || '[]'); } catch {}
    if (!Array.isArray(audios)) audios = [];
    if (audios.length === 0 && m.r2_key && aid === 'legacy') {
      if (env.R2) { try { await env.R2.delete(m.r2_key); } catch {} }
      await db.prepare("UPDATE ext_meetings SET r2_key = '', r2_size = 0, audios = '[]', updated_at = ? WHERE id = ?").bind(now, id).run();
      return json({ ok: true, audios: [] });
    }
    const target = audios.find(a => a.id === aid);
    if (!target) return bad('Không tìm thấy file ghi âm.', 404);
    if (target.r2_key && env.R2) {
      try { await env.R2.delete(target.r2_key); } catch {}
    }
    audios = audios.filter(a => a.id !== aid);
    const totalSize = audios.reduce((sum, a) => sum + Number(a.size || 0), 0);
    const lastKey = audios.length ? audios[audios.length - 1].r2_key : '';
    await db.prepare('UPDATE ext_meetings SET r2_key = ?, r2_size = ?, audios = ?, updated_at = ? WHERE id = ?')
      .bind(lastKey, totalSize, JSON.stringify(audios), now, id).run();
    await addLog(db, id, actorMa, 'delete_audio', target.name || aid);
    return json({ ok: true, audios, r2_size: totalSize });
  }

  // 7. Stream / tải audio từ R2
  if (p === '/api/ext/meet/audio' && req.method === 'GET') {
    if (!env.R2) return bad('Chưa cấu hình R2 bucket.', 500);
    const id = String(url.searchParams.get('id') || '').trim();
    const aid = String(url.searchParams.get('aid') || '').trim();
    const m = await db.prepare('SELECT owner_ma, r2_key, mime_type, audios, deleted_at FROM ext_meetings WHERE id = ?').bind(id).first();
    if (!m) return bad('Không tìm thấy cuộc họp.', 404);
    if (m.deleted_at && !isAdmin) return bad('Cuộc họp đã bị xóa.', 404);
    if (!isAdmin && String(m.owner_ma || '').trim().toUpperCase() !== actorMa) {
      const sh = await db.prepare('SELECT 1 FROM ext_meeting_shares WHERE meeting_id = ? AND UPPER(ma_nv) = ?').bind(id, actorMa).first();
      if (!sh) return bad('Không có quyền nghe file này.', 403);
    }
    let r2Key = m.r2_key;
    let mime = m.mime_type || 'audio/webm';
    if (aid) {
      try {
        const audios = JSON.parse(m.audios || '[]');
        const found = Array.isArray(audios) ? audios.find(a => a.id === aid) : null;
        if (found) { r2Key = found.r2_key; mime = found.mime || mime; }
      } catch {}
    }
    if (!r2Key) return bad('Không có file ghi âm.', 404);
    const obj = await env.R2.get(r2Key);
    if (!obj) return bad('File không tồn tại trên R2.', 404);
    const headers = new Headers();
    headers.set('Content-Type', mime);
    headers.set('Cache-Control', 'private, max-age=3600');
    return new Response(obj.body, { headers });
  }

  // 8. Cập nhật nội dung (transcript, summary, minutes, action_items, title)
  if (p === '/api/ext/meet/update' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch {}
    const id = String(body.id || '').trim();
    const m = await db.prepare('SELECT * FROM ext_meetings WHERE id = ? AND deleted_at IS NULL').bind(id).first();
    if (!m) return bad('Không tìm thấy cuộc họp.', 404);
    if (m.is_locked && !isAdmin) return bad('Cuộc họp đã bị khóa, không thể chỉnh sửa.', 403);

    let canEdit = isAdmin || String(m.owner_ma || '').trim().toUpperCase() === actorMa;
    if (!canEdit) {
      const sh = await db.prepare("SELECT role FROM ext_meeting_shares WHERE meeting_id = ? AND UPPER(ma_nv) = ? AND role = 'editor'").bind(id, actorMa).first();
      canEdit = !!sh;
    }
    if (!canEdit) return bad('Bạn không có quyền chỉnh sửa cuộc họp này.', 403);

    const title = body.title !== undefined ? String(body.title).trim().slice(0, 160) : m.title;
    const transcript = body.transcript !== undefined ? (typeof body.transcript === 'string' ? body.transcript : JSON.stringify(body.transcript)) : m.transcript;
    const summary = body.summary !== undefined ? String(body.summary) : m.summary;
    const minutes = body.minutes !== undefined ? String(body.minutes) : m.minutes;
    const actionItems = body.action_items !== undefined ? (typeof body.action_items === 'string' ? body.action_items : JSON.stringify(body.action_items)) : m.action_items;

    await db.prepare(`
      UPDATE ext_meetings
      SET title = ?, transcript = ?, summary = ?, minutes = ?, action_items = ?, updated_at = ?
      WHERE id = ?
    `).bind(title, transcript, summary, minutes, actionItems, now, id).run();
    await addLog(db, id, actorMa, 'update', 'Cập nhật nội dung');
    return json({ ok: true });
  }

  // 9. AI xử lý văn bản (tóm tắt, biên bản, action items, sửa chính tả) qua gpt-6-luna
  if (p === '/api/ext/meet/ai' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch {}
    const id = String(body.id || '').trim();
    if (!id) return bad('Thiếu mã cuộc họp.', 400);
    const m = await db.prepare('SELECT owner_ma, is_locked, deleted_at FROM ext_meetings WHERE id = ?').bind(id).first();
    if (!m || (m.deleted_at && !isAdmin)) return bad('Không tìm thấy cuộc họp.', 404);
    if (m.is_locked && !isAdmin) return bad('Cuộc họp đã bị khóa, không thể xử lý AI.', 403);
    let canUseAi = isAdmin || String(m.owner_ma || '').trim().toUpperCase() === actorMa;
    if (!canUseAi) {
      const sh = await db.prepare("SELECT 1 FROM ext_meeting_shares WHERE meeting_id = ? AND UPPER(ma_nv) = ? AND role = 'editor'").bind(id, actorMa).first();
      canUseAi = !!sh;
    }
    if (!canUseAi) return bad('Bạn không có quyền xử lý AI cho cuộc họp này.', 403);

    const apiKey = env && env.AI_API_KEY ? String(env.AI_API_KEY).trim() : '';
    if (!apiKey) return bad('Chưa cấu hình AI_API_KEY trên máy chủ.', 503);

    const task = String(body.task || 'summary'); // summary | minutes | actions | spellcheck
    const text = String(body.text || '').trim();
    if (!text) return bad('Chưa có nội dung văn bản để AI xử lý.', 400);

    const prompts = {
      summary: 'Hãy tóm tắt ngắn gọn nội dung chính của cuộc họp sau bằng tiếng Việt (3-5 gạch đầu dòng):',
      minutes: 'Hãy soạn biên bản cuộc họp chuyên nghiệp bằng tiếng Việt (gồm: Mục tiêu, Nội dung thảo luận, Kết luận) từ văn bản sau:',
      actions: 'Hãy trích xuất danh sách Action Items (công việc cần làm, người phụ trách nếu có, hạn chót nếu có) dưới dạng JSON array [{"text":"...","assignee":"...","due":"...","done":false}] từ văn bản sau:',
      spellcheck: 'Hãy sửa lỗi chính tả, dấu câu và chuẩn hóa lại đoạn văn bản tiếng Việt sau nhưng giữ nguyên ý nghĩa:'
    };

    try {
      const aiRes = await fetch('https://omni.chipdien.net/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + apiKey
        },
        body: JSON.stringify({
          model: 'gpt-6-luna',
          messages: [
            { role: 'system', content: prompts[task] || prompts.summary },
            { role: 'user', content: text.slice(0, 24000) }
          ]
        })
      });
      const data = await aiRes.json();
      if (!aiRes.ok) return bad('Lỗi AI (' + aiRes.status + '): ' + (data && data.error && data.error.message ? data.error.message : JSON.stringify(data)), 502);
      const out = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
      return json({ ok: true, result: out, ai: true });
    } catch (e) {
      return bad('Lỗi kết nối AI: ' + (e.message || e), 500);
    }
  }

  // 9b. Phục vụ & cache tinyasr.wasm + vi.tzf trên R2 của công ty
  if (p === '/api/ext/meet/tinyasr-asset' && req.method === 'GET') {
    const file = String(url.searchParams.get('file') || '').trim();
    const allow = {
      'tinyasr.wasm': 'https://dkaraush.github.io/tinyasr/web/tinyasr.wasm',
      'vi.tzf': 'https://dkaraush.github.io/tinyasr/models/vi.tzf.gz',
      'silero_vad.onnx': 'https://dkaraush.github.io/tinyasr/models/silero_vad.onnx.gz'
    };
    const remoteUrl = allow[file];
    if (!remoteUrl) return bad('File tinyasr không hợp lệ.', 400);
    const r2Key = 'tinyasr/' + file;
    if (env.R2) {
      const cached = await env.R2.get(r2Key);
      if (cached) {
        const h = new Headers();
        h.set('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream');
        h.set('Cache-Control', 'public, max-age=31536000, immutable');
        return new Response(cached.body, { headers: h });
      }
    }
    const resp = await fetch(remoteUrl);
    if (!resp.ok) return bad('Không tải được ' + file + ' (' + resp.status + ')', 502);
    let buf;
    if (remoteUrl.endsWith('.gz')) {
      const ds = new DecompressionStream('gzip');
      const decompressed = resp.body.pipeThrough(ds);
      buf = await new Response(decompressed).arrayBuffer();
    } else {
      buf = await resp.arrayBuffer();
    }
    if (env.R2) {
      try {
        await env.R2.put(r2Key, buf, {
          httpMetadata: { contentType: file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' }
        });
      } catch {}
    }
    const h = new Headers();
    h.set('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream');
    h.set('Cache-Control', 'public, max-age=31536000, immutable');
    return new Response(buf, { headers: h });
  }

  // 10. Chia sẻ / thêm người xem
  if (p === '/api/ext/meet/share' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch {}
    const id = String(body.id || '').trim();
    const targetMa = String(body.ma_nv || '').trim().toUpperCase();
    const role = body.role === 'editor' ? 'editor' : 'viewer';
    const remove = !!body.remove;
    const m = await db.prepare('SELECT owner_ma FROM ext_meetings WHERE id = ? AND deleted_at IS NULL').bind(id).first();
    if (!m) return bad('Không tìm thấy cuộc họp.', 404);
    if (!isAdmin && String(m.owner_ma || '').trim().toUpperCase() !== actorMa) return bad('Chỉ owner mới được chia sẻ.', 403);

    if (remove) {
      await db.prepare('DELETE FROM ext_meeting_shares WHERE meeting_id = ? AND UPPER(ma_nv) = ?').bind(id, targetMa).run();
      await addLog(db, id, actorMa, 'unshare', targetMa);
    } else {
      const emp = await getEmpInfo(db, targetMa, helpers);
      await db.prepare(`
        INSERT INTO ext_meeting_shares (meeting_id, ma_nv, ten_nv, role, added_by, at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(meeting_id, ma_nv) DO UPDATE SET role = excluded.role, at = excluded.at
      `).bind(id, targetMa, emp.name, role, actorMa, now).run();
      await addLog(db, id, actorMa, 'share', `${targetMa} (${role})`);
    }
    return json({ ok: true });
  }

  // 11. Khóa / Mở khóa chỉnh sửa
  if (p === '/api/ext/meet/lock' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch {}
    const id = String(body.id || '').trim();
    const lock = body.locked ? 1 : 0;
    const m = await db.prepare('SELECT owner_ma FROM ext_meetings WHERE id = ? AND deleted_at IS NULL').bind(id).first();
    if (!m) return bad('Không tìm thấy cuộc họp.', 404);
    if (!isAdmin && String(m.owner_ma || '').trim().toUpperCase() !== actorMa) return bad('Chỉ owner hoặc quản trị mới được khóa/mở khóa.', 403);

    await db.prepare('UPDATE ext_meetings SET is_locked = ?, updated_at = ? WHERE id = ?').bind(lock, now, id).run();
    await addLog(db, id, actorMa, lock ? 'lock' : 'unlock', '');
    return json({ ok: true, is_locked: lock });
  }

  // 12. Đổi Owner
  if (p === '/api/ext/meet/owner' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch {}
    const id = String(body.id || '').trim();
    const newOwner = String(body.new_owner_ma || '').trim();
    if (!newOwner) return bad('Thiếu mã nhân viên owner mới.', 400);
    const m = await db.prepare('SELECT owner_ma FROM ext_meetings WHERE id = ?').bind(id).first();
    if (!m) return bad('Không tìm thấy cuộc họp.', 404);
    if (!isAdmin && String(m.owner_ma || '').trim().toUpperCase() !== actorMa) return bad('Chỉ owner hoặc quản trị mới được đổi owner.', 403);

    const emp = await getEmpInfo(db, newOwner, helpers);
    await db.prepare('UPDATE ext_meetings SET owner_ma = ?, owner_name = ?, updated_at = ? WHERE id = ?')
      .bind(emp.ma, emp.name, now, id).run();
    await addLog(db, id, actorMa, 'change_owner', `${m.owner_ma} -> ${emp.ma}`);
    return json({ ok: true, owner_ma: emp.ma, owner_name: emp.name });
  }

  // 13. Xóa cuộc họp (Nhân viên -> Soft Delete; Admin + hard=true -> Hard Delete + xóa R2)
  if (p === '/api/ext/meet/delete' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch {}
    const id = String(body.id || '').trim();
    const hard = !!body.hard;
    const m = await db.prepare('SELECT owner_ma, r2_key, audios FROM ext_meetings WHERE id = ?').bind(id).first();
    if (!m) return bad('Không tìm thấy cuộc họp.', 404);
    if (!isAdmin && String(m.owner_ma || '').trim().toUpperCase() !== actorMa) return bad('Chỉ owner mới được xóa cuộc họp.', 403);

    if (hard && isAdmin) {
      if (env.R2) {
        const keys = new Set();
        if (m.r2_key) keys.add(m.r2_key);
        try {
          const audios = JSON.parse(m.audios || '[]');
          if (Array.isArray(audios)) {
            for (const a of audios) { if (a && a.r2_key) keys.add(a.r2_key); }
          }
        } catch {}
        if (keys.size) {
          try { await env.R2.delete([...keys]); } catch {}
        }
      }
      await db.batch([
        db.prepare('DELETE FROM ext_meeting_shares WHERE meeting_id = ?').bind(id),
        db.prepare('DELETE FROM ext_meeting_logs WHERE meeting_id = ?').bind(id),
        db.prepare('DELETE FROM ext_meetings WHERE id = ?').bind(id)
      ]);
      return json({ ok: true, hard: true });
    }

    await db.prepare('UPDATE ext_meetings SET deleted_at = ?, deleted_by = ?, updated_at = ? WHERE id = ?')
      .bind(now, actorMa, now, id).run();
    await addLog(db, id, actorMa, 'soft_delete', '');
    return json({ ok: true, soft: true });
  }

  // 14. Khôi phục cuộc họp đã soft delete (chỉ Admin)
  if (p === '/api/ext/meet/restore' && req.method === 'POST') {
    if (!isAdmin) return bad('Chỉ quản trị viên mới được khôi phục.', 403);
    let body = {};
    try { body = await req.json(); } catch {}
    const id = String(body.id || '').trim();
    await db.prepare('UPDATE ext_meetings SET deleted_at = NULL, deleted_by = NULL, updated_at = ? WHERE id = ?')
      .bind(now, id).run();
    await addLog(db, id, actorMa, 'restore', '');
    return json({ ok: true });
  }

  return bad('Không tìm thấy API cuộc họp.', 404);
}
