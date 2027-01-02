const DEFAULT_KL_TPL = {
  bb: [
    '**{{ten_cong_ty}}**',
    '',
    '^ CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
    '^ Độc lập – Tự do – Hạnh phúc',
    '---',
    '§al=right§{{dia_danh}}, {{kl_ngay_bb_chu}}',
    '',
    '# BIÊN BẢN',
    '~ Về việc vi phạm kỷ luật lao động',
    '',
    'Hôm nay, {{kl_ngay_bb_chu}}, tại {{ten_cong_ty}}, chúng tôi gồm:',
    '– Đại diện người sử dụng lao động: ………………………… Chức vụ: …………………………',
    '– Đại diện bộ phận: ………………………… Chức vụ: …………………………',
    '– Người chứng kiến (nếu có): …………………………',
    '',
    'Tiến hành lập biên bản vi phạm kỷ luật lao động đối với {{ong_ba_thuong}} **{{ho_ten}}**, mã nhân viên {{ma_nv}}, chức danh {{chuc_danh}}, bộ phận {{phong_ban}}.',
    '',
    '**1. Thời gian vi phạm:** {{kl_ngay_vp}}.',
    '**2. Hành vi vi phạm:** {{kl_hv}}.',
    '? **3. Điều khoản vi phạm:** {{kl_nq}}.',
    '**4. Ý kiến của người vi phạm:** ……………………………………………………………………………',
    '……………………………………………………………………………………………………',
    '**5. Thiệt hại (nếu có):** ……………………………………………………………………………',
    '',
    'Biên bản lập thành 02 bản, mỗi bên giữ 01 bản, đã đọc lại cho những người có mặt cùng nghe và ký tên dưới đây.',
    '',
    '§al=right§**ĐẠI DIỆN CÔNG TY**',
    '§al=right§(Ký, ghi rõ họ tên)',
    '',
    '**NGƯỜI VI PHẠM**',
    '(Ký, ghi rõ họ tên)',
    '',
    '',
    '**NGƯỜI CHỨNG KIẾN**',
    '(Ký, ghi rõ họ tên)'
  ].join('\n'),
  hop: [
    '**{{ten_cong_ty}}**',
    '',
    '^ CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
    '^ Độc lập – Tự do – Hạnh phúc',
    '---',
    '§al=right§{{dia_danh}}, ngày …… tháng …… năm ……',
    '',
    '# THÔNG BÁO',
    '~ Về việc tổ chức họp xử lý kỷ luật lao động',
    '',
    'Kính gửi: {{ong_ba}} **{{ho_ten}}** – mã nhân viên {{ma_nv}}, {{chuc_danh}}, bộ phận {{phong_ban}}.',
    '',
    '_ Căn cứ Bộ luật Lao động số 45/2019/QH14; Điều 70 Nghị định 145/2020/NĐ-CP;',
    '_ Căn cứ Nội quy lao động của {{ten_cong_ty}};',
    '_ Căn cứ biên bản vi phạm lập {{kl_ngay_bb_chu}},',
    '',
    '{{ten_cong_ty}} thông báo tổ chức họp xử lý kỷ luật lao động đối với {{ong_ba_thuong}} như sau:',
    '– Hành vi vi phạm: {{kl_hv}}.',
    '? – Điều khoản vi phạm: {{kl_nq}}.',
    '– Thời gian: {{kl_hop_gio}}, {{kl_hop_chu}}.',
    '– Địa điểm: {{kl_hop_noi}}.',
    '',
    '{{ong_ba}} có quyền tự bào chữa, nhờ luật sư, tổ chức đại diện người lao động hoặc người khác bào chữa. Trường hợp {{ong_ba_thuong}} vắng mặt mà không có lý do chính đáng sau khi đã được thông báo, công ty vẫn tiến hành họp theo quy định.',
    '',
    '**Nơi nhận:**',
    '– {{ong_ba}} {{ho_ten}};',
    '– Tổ chức đại diện người lao động (nếu có);',
    '– Lưu: hồ sơ nhân viên.',
    '',
    '§al=right§**{{kl_chuc_vu_hoa}}**',
    '§al=right§(Ký, ghi rõ họ tên và đóng dấu)',
    '',
    '',
    '',
    '§al=right§**{{nguoi_dai_dien}}**'
  ].join('\n')
};

const CFG_KEYS = {
  bb: 'ext_kl_tpl_bb',
  hop: 'ext_kl_tpl_hop'
};

function canEditKlTpl(U, QS) {
  if (!U || !QS || QS.none) return false;
  return !!(QS.sys || (typeof QS.can === 'function' && QS.can('kyluat')));
}

function fmtDateChu(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return 'ngày …… tháng …… năm ……';
  return 'ngày ' + m[3] + ' tháng ' + m[2] + ' năm ' + m[1];
}

function fmtDateVn(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
}

async function loadSavedTemplates(db) {
  const rows = (await db.prepare("SELECT k, v FROM cfg WHERE k IN ('ext_kl_tpl_bb', 'ext_kl_tpl_hop')").all()).results || [];
  const out = { bb: null, hop: null };
  for (const r of rows) {
    if (r.k === CFG_KEYS.bb && r.v) out.bb = r.v;
    if (r.k === CFG_KEYS.hop && r.v) out.hop = r.v;
  }
  return out;
}

export async function klTplFetch(req, env, url, helpers) {
  const p = url.pathname;
  if (p !== '/api/ext/kl-tpl' && p !== '/api/ext/kl-tpl/vars') return null;

  const db = env.DB;
  await helpers.ensureSchema(db);
  const U = await helpers.qtUser(db, req);
  if (!U) return helpers.bad('Phiên đăng nhập quản trị đã hết.', 401);
  const QS = await helpers.qtScope(db, U);
  if (!canEditKlTpl(U, QS)) return helpers.bad('Không có quyền thao tác mẫu kỷ luật lao động.', 403);

  if (p === '/api/ext/kl-tpl' && req.method === 'GET') {
    const saved = await loadSavedTemplates(db);
    return helpers.json({ ok: true, templates: saved, defaults: DEFAULT_KL_TPL });
  }

  if (p === '/api/ext/kl-tpl' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch { body = {}; }
    const k = body.k === 'hop' ? 'hop' : body.k === 'bb' ? 'bb' : '';
    if (!k) return helpers.bad('Loại mẫu không hợp lệ.', 400);

    const cfgKey = CFG_KEYS[k];
    if (body.reset) {
      await db.prepare('DELETE FROM cfg WHERE k = ?').bind(cfgKey).run();
      await helpers.qtLog(db, U, 'khôi phục mẫu kỷ luật', k, 'mặc định');
      const saved = await loadSavedTemplates(db);
      return helpers.json({ ok: true, templates: saved, defaults: DEFAULT_KL_TPL });
    }

    const content = String(body.content == null ? '' : body.content).replace(/\r/g, '');
    if (!content.trim()) return helpers.bad('Nội dung mẫu không được để trống.', 400);
    if (content.length > 40000) return helpers.bad('Nội dung mẫu quá dài (tối đa 40.000 ký tự).', 400);

    await db.prepare(
      'INSERT INTO cfg (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v'
    ).bind(cfgKey, content).run();
    await helpers.qtLog(db, U, 'cập nhật mẫu kỷ luật', k, `${content.length} ký tự`);
    const saved = await loadSavedTemplates(db);
    return helpers.json({ ok: true, templates: saved, defaults: DEFAULT_KL_TPL });
  }

  if (p === '/api/ext/kl-tpl/vars' && req.method === 'GET') {
    const ma = String(url.searchParams.get('ma') || '').trim().toUpperCase();
    const ngayVn = String(url.searchParams.get('ngay') || '').trim();
    const cfgRows = (await db.prepare("SELECT k, v FROM cfg WHERE k IN ('ten_cty', 'br_ten')").all()).results || [];
    const cfgMap = {};
    for (const r of cfgRows) cfgMap[r.k] = r.v || '';

    let emp = {};
    let unitInfo = {};
    let klCase = null;

    if (ma) {
      const hs = await db.prepare('SELECT du_lieu FROM ho_so WHERE ma = ?').bind(ma).first();
      if (hs && hs.du_lieu) {
        try { emp = JSON.parse(hs.du_lieu) || {}; } catch { emp = {}; }
      }
      if (emp.uid && !QS.unitOk(emp.uid)) {
        return helpers.bad('Không có quyền xem thông tin nhân viên của công ty này.', 403);
      }
      if (!emp.ten) {
        const nv = await db.prepare('SELECT ten FROM nv WHERE ma = ?').bind(ma).first();
        if (nv && nv.ten) emp.ten = nv.ten;
      }
    }

    try {
      let units = [];
      if (emp.uid) {
        const L0 = await helpers.xcLoad(db, 'unit:' + emp.uid);
        if (L0 && !L0.loi && L0.u) units = [{ id: emp.uid, info: L0.u.info, hc: L0.u.hc }];
      } else {
        const xc = await helpers.xcLoad(db);
        units = ((xc && Array.isArray(xc.units)) ? xc.units : []).filter(u => u && QS.unitOk(u.id));
      }
      for (const u of units) {
        if (emp.uid && u.id === emp.uid && u.info) unitInfo = u.info;
        const ds = u && u.hc && u.hc.kl && Array.isArray(u.hc.kl.ds) ? u.hc.kl.ds : [];
        for (const item of ds) {
          if (item && String(item.ma || '').toUpperCase() === ma) {
            if (!ngayVn || fmtDateVn(item.ngay) === ngayVn) {
              klCase = item;
              if (!unitInfo.ten && u.info) unitInfo = u.info;
              break;
            }
          }
        }
        if (klCase) break;
      }
      if (!unitInfo.ten && units[0] && units[0].info) unitInfo = units[0].info;
    } catch { }

    const tenCty = unitInfo.ten || cfgMap.ten_cty || cfgMap.br_ten || 'Công ty';
    const dcParts = String(unitInfo.dc || '').split(',').map(s => s.trim()).filter(Boolean);
    const diaDanh = (dcParts.length ? dcParts[dcParts.length - 1] : '……').replace(/^(TP\.?|Thành phố|Tỉnh)\s*/i, '') || '……';
    const gioiTinh = String(emp.gt || '').trim().toLowerCase();
    const isNu = gioiTinh === 'nữ' || gioiTinh === 'nu' || gioiTinh === 'f';

    const vars = {
      ten_cong_ty: tenCty,
      dia_danh: diaDanh,
      nguoi_dai_dien: unitInfo.dd || '……',
      kl_chuc_vu_hoa: String(unitInfo.cv || 'Giám đốc').toLocaleUpperCase('vi'),
      ho_ten: emp.ten || ma,
      ma_nv: ma,
      chuc_danh: emp.cd || emp.cv || '',
      phong_ban: emp.pb || '',
      ong_ba: isNu ? 'Bà' : 'Ông',
      ong_ba_thuong: isNu ? 'bà' : 'ông',
      kl_ngay_bb_chu: klCase ? fmtDateChu(klCase.bb || klCase.ngay) : 'ngày …… tháng …… năm ……',
      kl_ngay_vp: klCase ? fmtDateVn(klCase.ngay) : ngayVn,
      kl_hv: klCase ? (klCase.hv || '') : '',
      kl_nq: klCase ? (klCase.nq || '') : '',
      kl_hop_chu: klCase && klCase.hop ? fmtDateChu(klCase.hop.ngay) : 'ngày …… tháng …… năm ……',
      kl_hop_gio: (klCase && klCase.hop && klCase.hop.gio) ? klCase.hop.gio : '…… giờ',
      kl_hop_noi: (klCase && klCase.hop && klCase.hop.noi) ? klCase.hop.noi : '……'
    };

    return helpers.json({ ok: true, vars });
  }

  return helpers.bad('Phương thức không hợp lệ.', 405);
}
