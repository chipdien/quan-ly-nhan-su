// node build.js  →  build/index.html (bản web + bản tải offline 1 file), rồi chép sang ../app/index.html
// Nếu đổi dữ liệu mẫu trong du-lieu-mau/: chạy  node tao-du-lieu-mau.js  trước.
const fs = require('fs'), path = require('path');
const VER = '0.8.1'; // 16/11/2026 13:06 anh duyệt xuất bản 0.8.1. Trước: '0.8.1 (bản thử)'; // 13/11/2026 18:30 bắt đầu 0.8.1 – Một tài khoản, trang quản trị trên máy chủ (src/maychu.js), app nhân viên giao diện máy tính. Trước: '0.7.1'; // 13/11/2026 15:27 anh duyệt xuất bản 0.7.1. Trước đó: '0.7.1 (bản thử)'; // 13/11/2026 09:50 bắt đầu 0.7.1 – Phân quyền tài khoản (src/phanquyen.js), chưa xuất bản; trước đó: '0.6.1' // 11/11/2026 22:40 bắt đầu bản thử 0.6.1 – Module Hội nhập (src/hoinhap.js), chưa xuất bản; trước đó: '0.5.1' // 11/11/2026 18:43 anh chốt Module Tuyển dụng (src/tuyendung.js, ghép từ _nhanh-tuyen-dung) – // 09/11 14:45: bắt đầu Module Lương (B1 Thiết lập công thức lương – src/luong.js)
const rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const CT = process.argv[2] === 'chinh-thuc', VER_CT = process.argv[3] || '1.0.0'; // 16/11/2026: bản chính thức
let html = rd('src/ui.html');
const parts = {
  VER: CT ? VER_CT : VER, ED: CT ? 'chinh-thuc' : 'thu', DOM: rd('assets/dom64.txt').trim(), DOM_HERO: rd('assets/dom-hero.txt').trim(), MAU: CT ? '' : rd('assets/mau.b64').trim(),
  FFLATE: safe(rd('vendor/fflate.umd.js')), TIPTAP: safe(rd('vendor/tiptap.iife.js')), JSQR: safe(rd('vendor/jsQR.min.js')), XLSX_READER: safe(rd('src/xlsx-reader.js')), CORE: safe(rd('src/core.js')), RULES: safe(rd('src/rules.js')), XLSX_WRITER: safe(rd('src/xlsx-writer.js')),
  APP: safe(rd('src/app.js').replace('/*@@PAGES@@*/', () => rd('src/pages.js')).replace('/*@@NHANSU@@*/', () => rd('src/nhansu.js')).replace('/*@@SOAN@@*/', () => rd('src/soanmau.js')).replace('/*@@CHAMCONG@@*/', () => rd('src/chamcong.js') + '\n' + rd('src/lichca.js') + (fs.existsSync(path.join(__dirname, 'src/chinhanh.js')) ? '\n' + rd('src/chinhanh.js') : '')).replace('/*@@LUONG@@*/', () => rd('src/luong.js') + '\n' + rd('src/vanban.js') + '\n' + rd('src/thietlap.js') + '\n' + rd('src/quyche.js') + '\n' + rd('src/grid.js') + '\n' + rd('src/cocau.js') + '\n' + rd('src/bangluong.js') + '\n' + rd('src/phieuluong.js') + '\n' + rd('src/chiluong.js') + '\n' + rd('src/tuyendung.js') + '\n' + rd('src/hoinhap.js') + (fs.existsSync(path.join(__dirname, 'src/daotao.js')) ? '\n' + rd('src/daotao.js') : '') + (fs.existsSync(path.join(__dirname, 'src/bhxh.js')) ? '\n' + rd('src/bhxh.js') : '') + (fs.existsSync(path.join(__dirname, 'src/taisan.js')) ? '\n' + rd('src/taisan.js') : '') + (fs.existsSync(path.join(__dirname, 'src/thongtin.js')) ? '\n' + rd('src/thongtin.js') : '') + (fs.existsSync(path.join(__dirname, 'src/bcdk.js')) ? '\n' + rd('src/bcdk.js') : '') + (fs.existsSync(path.join(__dirname, 'src/phanquyen.js')) ? '\n' + rd('src/phanquyen.js') : '') + (fs.existsSync(path.join(__dirname, 'src/nhapdl.js')) ? '\n' + rd('src/nhapdl.js') : '') + (fs.existsSync(path.join(__dirname, 'src/phuluc.js')) ? '\n' + rd('src/phuluc.js') : '') + (fs.existsSync(path.join(__dirname, 'src/bhdc.js')) ? '\n' + rd('src/bhdc.js') : '') + (fs.existsSync(path.join(__dirname, 'src/baocao.js')) ? '\n' + rd('src/baocao.js') : '') + (fs.existsSync(path.join(__dirname, 'src/bcnn.js')) ? '\n' + rd('src/bcnn-mau.js') + '\n' + rd('src/bcnn.js') : '') + (fs.existsSync(path.join(__dirname, 'src/maychu.js')) ? '\n' + rd('src/maychu.js') : '')).replace('/*@@WFIMG@@*/null', () => (fs.existsSync(path.join(__dirname, 'assets/wf-huongdan.json')) ? fs.readFileSync(path.join(__dirname, 'assets/wf-huongdan.json'), 'utf8').trim() : 'null')))
};
{ // 27/11/2026 (issue #1): các file src được ghép chung 1 phạm vi – 2 hàm trùng tên thì hàm sau đè hàm trước (lỗi Việc định kỳ 1.0.5). Chặn ngay khi build.
  const seen = {}, dup = []; for (const m of parts.APP.matchAll(/^  (?:async )?function ([A-Za-z0-9_$]+)\s*\(/gm)) { if (seen[m[1]]) dup.push(m[1]); seen[m[1]] = 1; }
  if (dup.length) throw new Error('Trùng tên hàm trong cùng phạm vi APP (đổi tên 1 bên): ' + [...new Set(dup)].join(', '));
  // 02/12/2026: lệnh ACTS['x'] trùng tên giữa 2 module thì module ghép sau đè mất (lỗi 'Xem phiếu' lương bị phụ lục HĐ đè). np-tab, bl-full: trang cũ ở pages.js đã được trang mới thay hẳn – cố ý.
  const ok = { 'np-tab': 1, 'bl-full': 1 }, seenA = {}, dupA = []; for (const m of parts.APP.matchAll(/^  ACTS\['([^']+)'\]\s*=/gm)) { if (seenA[m[1]] && !ok[m[1]]) dupA.push(m[1]); seenA[m[1]] = 1; }
  if (dupA.length) throw new Error('Trùng tên lệnh ACTS giữa các module (đổi tên 1 bên): ' + [...new Set(dupA)].join(', '));
}
html = html.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => { if (!(k in parts)) throw new Error('Thiếu ' + k); return parts[k]; });
function ctFonts() { // 16/11/2026: bản chính thức tự mang phông Lexend + IBM Plex Mono (Fontsource, SIL OFL 1.1) – không gọi Google Fonts
  const F = path.join(__dirname, '..', '..', '..', 'site', 'public', 'assets', 'fonts'), css = fs.readFileSync(path.join(F, 'fonts.css'), 'utf8');
  const out = []; for (const b of css.match(/@font-face\s*\{[^}]*\}/g) || []) {
    const fam = (b.match(/font-family:\s*'([^']+)'/) || [])[1], w = +((b.match(/font-weight:\s*(\d+)/) || [])[1]), st = (b.match(/font-style:\s*(\w+)/) || [])[1], u = (b.match(/url\(\/assets\/fonts\/([^)]+)\)/) || [])[1];
    if (!u || st !== 'normal' || !((fam === 'Lexend' && w >= 400 && w <= 700) || (fam === 'IBM Plex Mono' && (w === 400 || w === 500)))) continue;
    out.push(b.replace(/url\(\/assets\/fonts\/[^)]+\)/, 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(F, u)).toString('base64') + ')'));
  }
  if (out.length < 10) throw new Error('Thiếu phông chữ: ' + out.length); return '<style>/* Phông Lexend, IBM Plex Mono – Fontsource, SIL OFL 1.1 */\n' + out.join('\n') + '\n</style>';
}
if (CT) { // kho trình duyệt cố định cho mọi bản chính thức 1.x (không gắn số bản) – bản thử dùng kho riêng
  for (const [a, b] of [["indexedDB.open('qtt-quan-ly-nhan-su', 1)", "indexedDB.open('qtt-nhan-su-chinh-thuc', 1)"], ["indexedDB.open('qtt-quan-ly-nhan-su-kho', 1)", "indexedDB.open('qtt-nhan-su-chinh-thuc-kho', 1)"]]) { if (html.split(a).length !== 2) throw new Error('Không thấy ' + a); html = html.replace(a, b); }
  // bỏ Google Fonts, mã đo lượt xem của quantritute.com; phông đóng kèm
  html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.(googleapis|gstatic)\.com"[^>]*>\n?/g, '').replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^"]*">\n?/, () => ctFonts() + '\n').replace('<script src="/qtt-track.js" defer></script>\n', '');
  { // 01/12/2026: dòng ủng hộ Đốm (29/11) tải phông viết tay Patrick Hand từ Google khi mở popup – bản chính thức không gọi Google Fonts, dùng phông viết tay sẵn có của máy (Segoe Print / cursive)
    const PH = "l.href = 'https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap'; (document.head || document.documentElement).appendChild(l);";
    if (html.includes(PH)) html = html.replace(PH, () => 'return; /* bản chính thức: không tải phông ngoài */');
  }
  if (/fonts\.googleapis|qtt-track/.test(html)) throw new Error('Còn Google Fonts hoặc qtt-track');
  fs.mkdirSync(path.join(__dirname, 'build'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'build', 'chinh-thuc.html'), html);
  console.log('build/chinh-thuc.html', (html.length / 1024).toFixed(0) + ' KB', 'bản chính thức', VER_CT); process.exit(0);
}
fs.mkdirSync(path.join(__dirname, 'build', '_test'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'build', '_test', 'index-108.html'), html); console.log('ok', html.length);
