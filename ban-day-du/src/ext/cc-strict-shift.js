// Extension: Quy định chỉ tính giờ làm khi có đủ chấm công và phân ca,
// và chỉ tính phần giao trong khung giờ ca được phân (kể cả Bán thời gian / CTV).
// Patch áp dụng lên HRM_HTML lúc serve trong extInjectBodyEnd() để không sửa trực tiếp file core phan-mem.html.

const REPLACEMENTS = [
  {
    name: 'ccNum4 helper',
    target: "function ccNum(v) { return String(Math.round(v * 100) / 100).replace('.', ','); }",
    replacement:
      "function ccNum(v) { return String(Math.round(v * 100) / 100).replace('.', ','); }\n" +
      "  function ccNum4(v) { return String(Math.round(v * 10000) / 10000).replace('.', ','); }"
  },
  {
    name: 'ccHoursCap helpers',
    target: 'function ccHours(sh, tin, tout, R) { var m = ccHoursRaw(sh, tin, tout); if (m == null) return null; return Math.round(ccRoundMin(m, R) / 60 * 100) / 100; }',
    replacement:
      'function ccHours(sh, tin, tout, R) { var m = ccHoursRaw(sh, tin, tout); if (m == null) return null; return Math.round(ccRoundMin(m, R) / 60 * 100) / 100; }\n' +
      '  function ccHoursCapRaw(sh, tin, tout, half) {\n' +
      '    var ti = ccMin(tin), to = ccMin(tout); if (ti === null || to === null) return null;\n' +
      '    var i = sh ? shiftInfo(sh) : null; if (!i) return ccHoursRaw(sh, tin, tout);\n' +
      '    var a = i.a, b = half && i.ba !== null ? i.ba : i.b;\n' +
      '    if (i.night) { if (ti < a - 360) ti += 1440; if (to <= ti) to += 1440; } else if (to < ti) to += 1440;\n' +
      '    var s1 = Math.max(ti, a), e1 = Math.min(to, b); if (e1 <= s1) return 0;\n' +
      '    var wk = e1 - s1;\n' +
      '    if (i.gaps) wk -= ccGapOv(s1, e1, i); else if (i.ba !== null && !(half && i.ba !== null)) wk -= Math.max(0, Math.min(e1, i.bb) - Math.max(s1, i.ba));\n' +
      '    return Math.max(0, wk);\n' +
      '  }\n' +
      '  function ccHoursCap(sh, tin, tout, R, half) { var m = ccHoursCapRaw(sh, tin, tout, half); if (m == null) return null; return Math.round(ccRoundMin(m, R) / 60 * 100) / 100; }'
  },
  {
    name: 'tlccHrCard strictShift checkbox',
    target: "Số giờ làm vẫn theo giờ chấm thực tế.' + (sx ? ' <span class=\"faint\">Người tính lương theo giờ trong ca luôn được tính đi muộn, không phụ thuộc ô này.</span>' : '') + '</span></label>' +",
    replacement:
      "Số giờ làm vẫn theo giờ chấm thực tế.' + (sx ? ' <span class=\"faint\">Người tính lương theo giờ trong ca luôn được tính đi muộn, không phụ thuộc ô này.</span>' : '') + '</span></label>' +\n" +
      "        '<label class=\"tl-ro\" style=\"margin-top:8px\"><input type=\"checkbox\" data-qc=\"strictShift\"' + (R.strictShift ? ' checked' : '') + '><span><b>Chỉ tính giờ làm khi có đủ chấm công và phân ca</b> – giờ làm chỉ tính phần nằm trong khung giờ của ca được phân (không tính giờ đến sớm trước ca, về muộn sau ca; ngày chưa xếp ca hoặc ngày nghỉ theo lịch không tính giờ).</span></label>' +"
  },
  {
    name: 'tlccTry parttime strictShift preview',
    target: "var code = s.codes.filter(function (x) { return x.k === r.code; })[0], hh = ex.hrf ? Math.round(ccRoundMin(Math.round(r.worked * 60), R) / 60 * 100) / 100 : null;\n    box.innerHTML = '<div class=\"tl-res-k\"><div><span>Ký hiệu</span><b><span class=\"code ' + (code ? CC_TYPE_CLS[code.type] : '') + '\">' + esc(r.code || '–') + '</span></b></div><div><span>' + (ex.hrf ? 'Giờ tính lương' : 'Ngày công') + '</span><b>' + (ex.hrf ? ccNum(hh) + ' giờ' : ccNum(r.cong)) + '</b></div>",
    replacement:
      "var code = s.codes.filter(function (x) { return x.k === r.code; })[0], isPt = ex.hr && !ex.hw, ptH = isPt ? (R.strictShift ? (dk === 'rest' ? 0 : ccHoursCap(sh, $('#tIn').value, $('#tOut').value, R, dk === 'half')) : ccHours(sh, $('#tIn').value, $('#tOut').value, R)) : null, hh = ex.hrf ? Math.round(ccRoundMin(Math.round(r.worked * 60), R) / 60 * 100) / 100 : isPt ? ptH : null;\n" +
      "    box.innerHTML = '<div class=\"tl-res-k\"><div><span>Ký hiệu</span><b><span class=\"code ' + (code ? CC_TYPE_CLS[code.type] : '') + '\">' + esc(r.code || '–') + '</span></b></div><div><span>' + (ex.hrf || isPt ? 'Giờ tính lương' : 'Ngày công') + '</span><b>' + (ex.hrf || isPt ? ccNum(hh || 0) + ' giờ' : ccNum4(r.cong)) + '</b></div>"
  },
  {
    name: 'ccCalcDay exact cong by worked hours',
    target: "else if (R.halfBy === 'hours') { var fh = dayK === 'h' ? +R.fullH / 2 : +R.fullH, hh = dayK === 'h' ? +R.halfH / 2 : +R.halfH; o.cong = o.worked >= fh ? full : o.worked >= hh ? half : 0; }",
    replacement:
      "else if (R.halfBy === 'exact') { var stdDayH = dayK === 'h' ? i.half : i.full; o.cong = stdDayH > 0 ? Math.min(full, Math.round((o.worked / stdDayH) * full * 10000) / 10000) : 0; o.exactCong = 1; o.note.push('Quy đổi công theo giờ làm thực tế trong ca: ' + ccNum(Math.round(o.worked * 100) / 100) + ' / ' + ccNum(stdDayH) + ' giờ = ' + ccNum4(o.cong) + ' công'); }\n" +
      "    else if (R.halfBy === 'hours') { var fh = dayK === 'h' ? +R.fullH / 2 : +R.fullH, hh = dayK === 'h' ? +R.halfH / 2 : +R.halfH; o.cong = o.worked >= fh ? full : o.worked >= hh ? half : 0; }"
  },
  {
    name: 'bcMonth propagate exactCong flag',
    target: "else { c.k = workDay ? (fk && def && def.type === 'work' && def.r !== 'X' && def.r !== 'X/2' ? fk : r.code) : 'X'; c.cong = workDay ? r.cong : 0; }",
    replacement:
      "else { c.k = workDay ? (fk && def && def.type === 'work' && def.r !== 'X' && def.r !== 'X/2' ? fk : r.code) : 'X'; c.cong = workDay ? r.cong : 0; if (r.exactCong) c.exactCong = 1; }"
  },
  {
    name: 'tlccRule exact halfBy radio option',
    target: "'<div class=\"tl-rad\">' + rad('halfBy', 'hours', '<b>Theo số giờ làm thực tế</b>') + '</div><div class=\"tl-qs\">' + n('fullH', 'Đủ 1 công khi làm từ', 'giờ', '', 0.5) + n('halfH', 'Nửa công khi làm từ', 'giờ', 'Dưới mức này: không tính công', 0.5) + '</div></div>' +",
    replacement:
      "'<div class=\"tl-rad\">' + rad('halfBy', 'hours', '<b>Theo số giờ làm thực tế</b>') + '</div><div class=\"tl-qs\">' + n('fullH', 'Đủ 1 công khi làm từ', 'giờ', '', 0.5) + n('halfH', 'Nửa công khi làm từ', 'giờ', 'Dưới mức này: không tính công', 0.5) + '</div>' +\n" +
      "      '<div class=\"tl-rad\">' + rad('halfBy', 'exact', '<b>Quy đổi theo giờ làm thực tế trong ca (làm tròn 4 chữ số thập phân)</b>') + '</div><small class=\"faint\" style=\"display:block;margin:-2px 0 4px 24px\">Ví dụ: ca 8 giờ (08:00–17:30, nghỉ 12:00–13:30), chấm 10:00–17:40 → 6 / 8 = <b>0,75 công</b>.</small></div>' +"
  },
  {
    name: 'bcCellTxt show X for 1 and 2-decimal number for != 1',
    target: "function bcCellTxt(c) { return c.src === 'out' ? '' : c.hours != null ? (c.cv === 'c' && c.cq != null ? ccNum(c.cq) + 'c' : ccNum(c.hours) + 'h') : (bcK(c) || (c.inShift ? '…' : '')); }",
    replacement:
      "function bcCellTxt(c) { return c.src === 'out' ? '' : c.hours != null ? (c.cv === 'c' && c.cq != null ? ccNum(c.cq) + 'c' : ccNum(c.hours) + 'h') : (c.type === 'work' && c.cong != null && c.cong > 0 && !c.k2 && (c.exactCong || (c.cong !== 1 && c.cong !== 0.5)) ? (c.cong === 1 ? 'X' : ccNum(c.cong)) : (bcK(c) || (c.inShift ? '…' : ''))); }"
  },
  {
    name: 'bcGrid tooltip show 4-decimal cong',
    target: "var tip = HR.vnDate(c.iso) + ' · ' + BC_DAYK[c.kind]",
    replacement:
      "var tip = HR.vnDate(c.iso) + ' · ' + BC_DAYK[c.kind] + (c.hours == null && c.type === 'work' && c.cong != null && c.cong > 0 && c.cong !== 1 ? ' · ' + ccNum4(c.cong) + ' công' : '')"
  },
  {
    name: 'wfCongOf send 2-decimal cell label and 4-decimal detail for app',
    target: "function wfCongOf(p, tam, u, ym) { var S0 = p.sum, ng = {}, ct = {}; Object.keys(p.days).forEach(function (dd) { var c = p.days[dd]; if (c.src !== 'out' && c.k) ng[dd] = bcK(c); if (c.src !== 'out' && (c.tin || c.tout)) ct[dd] = [c.tin || '', c.tout || '', c.late || 0, c.early || 0, c.hours != null ? c.hours : null, c.otRaw || c.ot || 0]; });",
    replacement:
      "function wfCongOf(p, tam, u, ym) { var S0 = p.sum, ng = {}, ct = {}; Object.keys(p.days).forEach(function (dd) { var c = p.days[dd]; if (c.src !== 'out' && (c.k || (c.type === 'work' && c.cong != null && c.cong > 0))) ng[dd] = (c.type === 'work' && c.cong != null && c.cong > 0 && !c.k2 && (c.exactCong || (c.cong !== 1 && c.cong !== 0.5))) ? (c.cong === 1 ? 'X' : ccNum(c.cong)) : bcK(c); if (c.src !== 'out' && (c.tin || c.tout || (c.hours == null && c.type === 'work' && c.cong != null && c.cong !== 1))) ct[dd] = [c.tin || '', c.tout || '', c.late || 0, c.early || 0, c.hours != null ? c.hours : null, c.otRaw || c.ot || 0, (c.hours == null && c.type === 'work' && c.cong != null && c.cong !== 1) ? c.cong : null]; });"
  },
  {
    name: 'bcMonth round S0.work and S0.salary to 4 decimals',
    target: "S0.salary = S0.work + S0.paid + S0.hol;",
    replacement:
      "S0.work = Math.round(S0.work * 10000) / 10000;\n" +
      "      S0.salary = Math.round((S0.work + S0.paid + S0.hol) * 10000) / 10000;"
  },
  {
    name: 'bcGrid display S0.work up to 4 decimals',
    target: "<td class=\"bc-t\"><b>' + ccNum(Math.round(S0.work * 100) / 100) + '</b><small>/' + ccNum(S0.std) + '</small></td>",
    replacement:
      "<td class=\"bc-t\"><b>' + ccNum4(Math.round(S0.work * 10000) / 10000) + '</b><small>/' + ccNum(S0.std) + '</small></td>"
  },
  {
    name: 'bcMonth block ccShiftNear when strictShift',
    target: "if ((unsch || (p.exc.sch && lv === 'N' && c.kind === 'rest')) && fr && ccMin(fr['Giờ vào'] || '') !== null) { if (!unsch) c.note.push('Đi làm vào ngày nghỉ theo lịch – khối sản xuất tính vào tổng giờ tháng'); var gs = ccShiftNear(s, fr['Giờ vào']); if (gs) { dsh = c.sh = ccShiftOn(gs, iso); c.kind = 'work'; c.guess = true; c.note.push('Ngày ' + (unsch ? 'chưa xếp ca' : 'nghỉ theo lịch') + ' nhưng có đi làm – phần mềm tự nhận ca ' + gs.id + ' theo giờ vào'); } }",
    replacement:
      "if (!R.strictShift && (unsch || (p.exc.sch && lv === 'N' && c.kind === 'rest')) && fr && ccMin(fr['Giờ vào'] || '') !== null) { if (!unsch) c.note.push('Đi làm vào ngày nghỉ theo lịch – khối sản xuất tính vào tổng giờ tháng'); var gs = ccShiftNear(s, fr['Giờ vào']); if (gs) { dsh = c.sh = ccShiftOn(gs, iso); c.kind = 'work'; c.guess = true; c.note.push('Ngày ' + (unsch ? 'chưa xếp ca' : 'nghỉ theo lịch') + ' nhưng có đi làm – phần mềm tự nhận ca ' + gs.id + ' theo giờ vào'); } }"
  },
  {
    name: 'bcMonth parttime strictShift calculation',
    target: "if (ccMin(hti) !== null && ccMin(hto) !== null) { c.hours = ccHours(p.sh, hti, hto, R); c.hRaw = ccHoursRaw(p.sh, hti, hto); c.k = 'X'; c.cong = 0; c.note.push('Tính theo giờ (' + (p.exc.ctv ? 'cộng tác viên' : 'bán thời gian') + '): thực tế ' + Math.floor(c.hRaw / 60) + ' giờ ' + (c.hRaw % 60) + ' phút → ghi ' + ccNum(c.hours) + ' giờ (' + ccRoundTxt(R) + ')' + (p.sh && shiftInfo(p.sh) && shiftInfo(p.sh).ba !== null ? ', đã trừ giờ nghỉ giữa ca nếu trùng' : '')); }",
    replacement:
      "if (ccMin(hti) !== null && ccMin(hto) !== null) {\n" +
      "              if (R.strictShift) {\n" +
      "                var hasSh = (c.kind === 'work' || c.kind === 'half') && !unsch && lv !== 'N' && dsh && shiftInfo(dsh);\n" +
      "                if (!hasSh) { c.hours = null; c.cong = 0; c.k = lv === 'N' ? 'N' : ''; c.note.push('Không có phân ca làm việc ngày này – không tính giờ làm (chỉ tính khi có đủ chấm công và phân ca)'); }\n" +
      "                else {\n" +
      "                  c.hRaw = ccHoursCapRaw(dsh, hti, hto, c.kind === 'half');\n" +
      "                  var capH = c.hRaw > 0 ? Math.round(ccRoundMin(c.hRaw, R) / 60 * 100) / 100 : 0;\n" +
      "                  if (capH > 0) { c.hours = capH; c.k = 'X'; c.cong = 0; c.note.push('Tính theo giờ (' + (p.exc.ctv ? 'cộng tác viên' : 'bán thời gian') + ' · trong khung ca ' + dsh.id + ' ' + dsh.inT + '–' + dsh.outT + '): ' + Math.floor(c.hRaw / 60) + ' giờ ' + (c.hRaw % 60) + ' phút → ghi ' + ccNum(c.hours) + ' giờ (' + ccRoundTxt(R) + ')'); }\n" +
      "                  else { c.hours = null; c.cong = 0; c.k = ''; c.note.push('Giờ chấm nằm ngoài khung ca ' + dsh.id + ' (' + dsh.inT + '–' + dsh.outT + ') → 0 giờ'); }\n" +
      "                }\n" +
      "              } else {\n" +
      "                c.hours = ccHours(p.sh, hti, hto, R); c.hRaw = ccHoursRaw(p.sh, hti, hto); c.k = 'X'; c.cong = 0; c.note.push('Tính theo giờ (' + (p.exc.ctv ? 'cộng tác viên' : 'bán thời gian') + '): thực tế ' + Math.floor(c.hRaw / 60) + ' giờ ' + (c.hRaw % 60) + ' phút → ghi ' + ccNum(c.hours) + ' giờ (' + ccRoundTxt(R) + ')' + (p.sh && shiftInfo(p.sh) && shiftInfo(p.sh).ba !== null ? ', đã trừ giờ nghỉ giữa ca nếu trùng' : ''));\n" +
      "              }\n" +
      "            }"
  },
  {
    name: 'bcMonth hw no-shift guard when strictShift',
    target: "else if (fr) {\n          var fk = c.file.k, def = bcCode(s, fk), hasT = ccMin(c.file.tin) !== null || ccMin(c.file.tout) !== null;",
    replacement:
      "else if (R.strictShift && (unsch || (p.exc.sch && lv === 'N' && c.kind === 'rest')) && fr && (ccMin(fr['Giờ vào'] || '') !== null || ccMin(fr['Giờ ra'] || '') !== null)) {\n" +
      "          c.tin = fr['Giờ vào'] || ''; c.tout = fr['Giờ ra'] || ''; c.src = 'calc'; c.k = lv === 'N' ? 'N' : ''; c.cong = 0; c.hours = null;\n" +
      "          c.note.push('Không có phân ca (' + (lv === 'N' ? 'lịch nghỉ' : 'chưa xếp ca') + ') – chỉ tính giờ khi có đủ chấm công và phân ca');\n" +
      "        } else if (fr) {\n" +
      "          var fk = c.file.k, def = bcCode(s, fk), hasT = ccMin(c.file.tin) !== null || ccMin(c.file.tout) !== null;"
  },
  {
    name: 'bcMonth manual edit strictShift cap',
    target: "if (p.exc.hr && !p.exc.hw && mm) { c.hours = c.tin && c.tout ? ccHours(dsh, c.tin, c.tout, R) : null; if (c.hours != null) c.cong = 0; }",
    replacement:
      "if (p.exc.hr && !p.exc.hw && mm) { c.hours = c.tin && c.tout ? (R.strictShift ? ((c.kind === 'work' || c.kind === 'half') && !unsch && lv !== 'N' ? ccHoursCap(dsh, c.tin, c.tout, R, c.kind === 'half') : null) : ccHours(dsh, c.tin, c.tout, R)) : null; if (c.hours != null) c.cong = 0; }"
  }
];

export function extPatchHrmHtml(html) {
  if (!html || typeof html !== 'string') return html;
  let out = html;
  for (const r of REPLACEMENTS) {
    const idx = out.indexOf(r.target);
    if (idx < 0) continue;
    out = out.slice(0, idx) + r.replacement + out.slice(idx + r.target.length);
  }
  return out;
}

const APP_REPLACEMENTS = [
  {
    name: 'app kType recognize numeric cong as work',
    target: "return /^[A-ZĐ](\\+[A-ZĐ])*$/.test(c) ? 'work' : 'other';",
    replacement: "return /^\\d+(?:[.,]\\d+)?$/.test(c) || /^[A-ZĐ](\\+[A-ZĐ])*$/.test(c) ? 'work' : 'other';"
  },
  {
    name: 'app legendOf collapse numeric cong into X',
    target: "Object.keys(ng).forEach(function (dd) { String(ng[dd] || '').split('·').forEach(function (k) { if (k && k !== '–') ks.push(k); }); });",
    replacement: "Object.keys(ng).forEach(function (dd) { String(ng[dd] || '').split('·').forEach(function (k) { if (k && k !== '–') ks.push(/^\\d+(?:[.,]\\d+)?$/.test(k) ? 'X' : k); }); });"
  },
  {
    name: 'app day detail show exact 4-decimal cong for numeric code',
    target: "t === 'work' ? 'Làm theo lịch ca ' + k : KT_TXT[t] || ''",
    replacement: "/^\\d+(?:[.,]\\d+)?$/.test(k) ? 'Công quy đổi theo giờ: ' + (ct && ct[6] != null ? num(ct[6], 4) : k) + ' công' : t === 'work' ? 'Làm theo lịch ca ' + k : KT_TXT[t] || ''"
  }
];

export function extPatchAppHtml(html) {
  if (!html || typeof html !== 'string') return html;
  let out = html;
  for (const r of APP_REPLACEMENTS) {
    const idx = out.indexOf(r.target);
    if (idx < 0) continue;
    out = out.slice(0, idx) + r.replacement + out.slice(idx + r.target.length);
  }
  return out;
}
