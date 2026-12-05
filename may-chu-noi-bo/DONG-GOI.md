# Đóng gói bộ cài máy chủ nội bộ (Windows)

Dựng trên Linux (máy ảo Cowork hoặc container Claude) – cần `makensis` (gói nsis) và Node 22.

1. Thư mục `goi/` gồm:
   - `node.exe` – từ gói npm `node-win-x64@22.x` (bản chính thức, có chữ ký số OpenJS Foundation; kiểm bằng `osslsigncode verify`).
   - `node_modules/` – `npm i miniflare@4 --os=win32 --cpu=x64`, rồi xóa: `sharp`, `@img`, `@emnapi`, `.bin`, `workerd/bin/workerd`, `workerd/lib/downloaded-*` (bản Linux).
   - `QuanLyNhanSu.exe` – WinSW-x64.exe v2.12.0 (github.com/winsw/winsw, MIT) đổi tên.
   - `app/src/` – chép nguyên `phan-mem-nhan-su/ban-day-du/src/` của bản cần phát hành.
   - các file trong thư mục `nguon/` này + `LICENSE` (đổi tên LICENSE.txt), `NOTICE.md`, `THIRD-PARTY-NOTICES.md` (= bản gốc + phần THIRD-PARTY-NOTICES-may-chu.md).
   - `phien-ban.json`: `{"ver":"1.0.5","ngay":"25/11/2026","loai":"may-chu-noi-bo"}`
   - (tùy chọn, từ 1.0.9) `vc_redist.x64.exe` – Microsoft Visual C++ Redistributable 2015–2022 x64, tải đúng file chính thức https://aka.ms/vc14/vc_redist.x64.exe, kiểm chữ ký `osslsigncode verify` (Microsoft Corporation). CÓ file này trong `goi/` → bộ cài đóng kèm (cài được khi máy chủ không có internet; điều kiện: người đóng gói có giấy phép Visual Studio cho phép phân phối lại – xem https://learn.microsoft.com/cpp/windows/redistributing-visual-cpp-files). KHÔNG có → bộ cài tự tải từ Microsoft lúc cài khi máy chưa có thư viện (máy chủ cần internet ở bước đó).
2. `makensis -DVER=1.0.5 cai-dat.nsi` → `../QuanLyNhanSu-MayChuNoiBo-1.0.5-Setup.exe` (~56 MB).

Cách chạy: `may-chu.mjs` dùng Miniflare (workerd) chạy đúng `worker.js` của bản đầy đủ, D1 lưu SQLite tại
`C:\ProgramData\QuanLyNhanSu\csdl`; lớp Node phía trước nghe 0.0.0.0:<cổng>, gắn IP thật vào `cf-connecting-ip`,
bỏ cờ `Secure` của cookie khi chạy http, gọi cron 15 phút/lần, sao lưu tự động (VACUUM INTO) mỗi ngày.
Không sửa gì trong worker.js / app.html – bản mới của phần mềm chỉ cần chép lại `app/src` rồi đóng gói.

Từ 1.0.9: bộ cài (1) kiểm/cài Visual C++ x64 trước mọi bước khác (khóa `HKLM\SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64` Installed=1, Minor≥30; mã thoát 0/1638/3010/1641 là đạt), (2) dừng dịch vụ và chờ dừng hẳn ≤30 giây, tắt node.exe/workerd.exe còn sót trong thư mục cài, (3) sau khi chạy dịch vụ gọi `node may-chu.mjs --kiem-tra 60`; chỉ báo "Đã cài xong" khi máy chủ trả lời. `may-chu.mjs` mở cổng kể cả khi workerd lỗi, trả trang lỗi tiếng Việt + `/__may-chu/trang-thai`, tự thử lại sau 45 giây.
