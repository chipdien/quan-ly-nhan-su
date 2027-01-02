# Tài liệu kỹ thuật & Quy ước phát triển Fork (`ban-day-du/src/ext`)

Thư mục này chứa toàn bộ tính năng phát triển riêng trên fork của `quantritute/quan-ly-nhan-su`, được thiết kế tách biệt để dễ cập nhật hệ thống gốc mà không xung đột.

## 1. Kiến trúc tách lớp & Đánh số phiên bản

- **Các tệp mở rộng (quản lý trong `src/ext/`):**
  - `hs-worker.js`: API `/api/ext/*`, schema & migration D1, logic phê duyệt và lưu lịch sử.
  - `hs-app.js`: Giao diện bổ sung trên app nhân viên (`/`, mục **Bạn → Hồ sơ cá nhân**).
  - `hs-admin.js`: Hộp thoại duyệt hồ sơ & hiển thị phiên bản fork trên `/quan-tri`.
- **Điểm móc tối thiểu tại `ban-day-du/src/worker.js`:** chỉ gồm `extFetch`, `extEnsureSchema`, `extInjectBodyEnd`, và `extFormatVer`.
- **Không chỉnh sửa tệp gốc:** Giữ nguyên `ban-day-du/src/app.html`, `ban-day-du/src/phan-mem.html`, `ban-day-du/package.json` và `const VER` trong `worker.js`.
- **Bộ đếm phiên bản fork:** Tăng `EXT_REV` trong `ext-common.js` (được `hs-worker.js` và `meet-worker.js` dùng chung) mỗi đợt phát triển mới của fork. Hàm `extFormatVer(VER)` tự ghép thành `<VER>.r<EXT_REV>` (ví dụ `1.0.13.r1`). Khi kéo bản gốc mới (ví dụ `1.0.14`), hệ thống tự thành `1.0.14.r1` mà không gây conflict.

## 2. Quy tắc kỹ thuật bắt buộc (tránh lỗi đã từng gặp)

1. **Giữ JS trình duyệt dạng raw string ES5 (`hs-app.js`, `hs-admin.js`):**
   - Toàn bộ mã trình duyệt phải bọc trong ``export const EXT_* = String.raw`...`;`` và viết theo cú pháp ES5 (`var`, `function`, nối chuỗi `'...'`).
   - **Tuyệt đối không dùng dấu backtick (`` ` ``) hoặc `${...}`** bên trong mã JS trình duyệt; đồng thời không export hàm JS client bình thường vì `esbuild`/`wrangler` sẽ tự chèn `__name(...)` làm lỗi hoặc lộ mã JS khi chạy trên trình duyệt.
2. **Chèn `<script>` cuối HTML bằng `extInjectBodyEnd()`:**
   - Do `app.html` và `phan-mem.html` đều có chuỗi `'</body>'` nằm trong `<script>` inline, luôn dùng `extInjectBodyEnd()` (dựa trên `lastIndexOf('</body>')`), không dùng `replace('</body>', ...)`.
3. **Chống `MutationObserver` render lặp vô hạn:**
   - Trong `hs-app.js`, observer trên `#app` phải bỏ qua các mutation phát sinh trong `#ext-hs-box`, `#ext-hs-hist-box`, `#sheet` và dùng `data-rev` để không ghi đè DOM khi dữ liệu chưa đổi (tránh mất sự kiện bấm nút).
4. **Lọc bỏ khóa nội bộ `_meta`:**
   - Trường `thay_doi` của yêu cầu `hoc_van` có khóa `_meta` (`{ loai, op, ma_dong }`). Mọi chỗ hiển thị bảng/danh sách thay đổi ở cả app nhân viên và trang quản trị đều phải lọc `k !== '_meta'`.

## 3. Cơ sở dữ liệu D1 & Cấu trúc dữ liệu Core

- **Schema & Migration tự động (`extEnsureSchema`):**
  - Bảng mở rộng: `ext_hs_yc`, `ext_hs_log`, theo dõi phiên bản bằng khóa `cfg.k = 'ext_schema_v'` (hiện tại là `18`).
  - Mọi nâng cấp bảng về sau phải tăng `ext_schema_v` và dùng câu lệnh idempotent (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ...` có bỏ qua lỗi `duplicate column`) để chạy an toàn khi deploy lên production.
- **Định dạng ghi dữ liệu nhân sự (`unit:<uid>`):**
  - Phần mềm quản trị lưu dữ liệu ghi đè trong `u.ovr.NV[ma] = { row, at }` và `u.ovr.QT[qtKey] = { row, at }` (bọc trong `{ row, at }`), đồng bộ `u.data.NV` / `u.data.QT`, ghi `u.chlog`, `qt_log` và lưu qua `qt_kv`/`qt_part`.

## 4. Quy trình Git & Môi trường Cloudflare (`ban-day-du/wrangler.jsonc`)

| Nhánh Git | Worker | D1 Database | Cron báo cáo | Mục đích |
| :--- | :--- | :--- | :--- | :--- |
| `dev` | `quan-ly-nhan-su-dev` | `vietelite-nhansu-db-dev` | `[]` (tắt) | Phát triển và test preview (`https://dev-quan-ly-nhan-su.chipdien.workers.dev`) |
| `main` | `quan-ly-nhan-su` | `vietelite-nhansu-db` | `["*/15 * * * *"]` | Production chính thức |

* Luôn làm việc trên nhánh `dev`. Chỉ merge fast-forward sang `main` sau khi đã kiểm tra ổn định trên bản preview `dev`, rồi chuyển ngay lại về `dev`.

## 5. Kiểm tra trước khi commit / push

1. Kiểm tra không có `` ` `` / `${` trong `EXT_APP_JS` và `EXT_ADMIN_JS`, kiểm tra cú pháp bằng `node:vm`, test luồng migration + `/api/ext/*` bằng `node:sqlite`.
2. Kiểm tra build Worker:
   - Nhánh `dev`: `cd ban-day-du && WRANGLER_HIDE_BANNER=true npx wrangler deploy --dry-run --env dev`
   - Trước khi đẩy `main`: `cd ban-day-du && WRANGLER_HIDE_BANNER=true npx wrangler deploy --dry-run`
3. Cập nhật đồ thị mã nguồn (nếu có cài Graphify): `graphify update .`
