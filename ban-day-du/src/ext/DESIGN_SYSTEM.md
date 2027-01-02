# Design System – Hệ thống Quản lý Nhân sự (`ban-day-du`)

Tài liệu này đúc rút quy chuẩn giao diện từ hai tệp gốc (`ban-day-du/src/phan-mem.html`, `ban-day-du/src/app.html`) và các module mở rộng trong `ban-day-du/src/ext/*`. Mọi chức năng phát triển thêm phải tuân thủ bộ quy chuẩn này để đồng bộ phong cách, hỗ trợ đa bảng màu (`data-color`), nền tối (`data-theme="dark"` / `prefers-color-scheme: dark`) và không xung đột khi cập nhật upstream.

---

## 1. Hai ngữ cảnh giao diện

| Ngữ cảnh | Tệp gốc | Đối tượng & Đặc trưng |
| :--- | :--- | :--- |
| **Quản trị (`/quan-tri`)** | `phan-mem.html` | Desktop-first, mật độ thông tin cao, bố cục 3 cột (`rail` + `panel` + `main`), hỗ trợ đổi bảng màu `data-color` và chế độ tối. |
| **App nhân viên (`/`)** | `app.html` (scope `.nvx`) | Mobile-first (hiển thị trong khung điện thoại `392px` trên màn hình lớn hoặc chế độ `.nvx-wrap.dk`), card bo tròn lớn (`20px`), vùng chạm tối thiểu `44px`. |

---

## 2. Design Tokens (Biến CSS chuẩn)

**Nguyên tắc bắt buộc:** Trong `src/ext/*`, luôn dùng biến CSS của hệ thống kèm giá trị fallback; không hardcode màu nền/chữ để tự động tương thích Dark Mode và mọi theme màu.

### 2.1. Trang Quản trị (`phan-mem.html` — `:root`)

| Nhóm | Token | Mặc định (Sáng) | Nền tối (`dark`) | Mục đích |
| :--- | :--- | :--- | :--- | :--- |
| **Nền & Bề mặt** | `--paper` | `#F1F4F2` | `#0C1310` / `#0F1216` | Nền trang tổng thể |
| | `--surface` | `#FFFFFF` | `#131C17` / `#161A20` | Nền card, bảng, modal |
| | `--surface-2` | `#E7EDE9` | `#18241E` / `#1B2028` | Nền phụ, hover bảng, segmented |
| | `--surface-3` | `#D7E1DB` | `#203029` / `#242A33` | Thanh tiến trình, vùng nhấn nhẹ |
| **Đường viền** | `--line` | `#D8E1DB` | `#23332B` / `#262C35` | Viền card, đường kẻ bảng |
| | `--line-2` | `#B4C3BA` | `#33493E` / `#36404B` | Viền input, nút bấm |
| **Chữ** | `--ink` | `#16241D` | `#E4EEE8` / `#E6EAEE` | Chữ chính, tiêu đề |
| | `--ink-2` | `#2A3C33` | `#C2D2C9` / `#C4CBD2` | Chữ nội dung phụ |
| | `--muted` | `#4A5C52` | `#97AAA0` / `#96A0AA` | Nhãn form, mô tả, header bảng |
| | `--faint` | `#6F8077` | `#6D8177` / `#6C7680` | Placeholder, metadata mờ |
| **Thương hiệu** | `--pri` / `--pri-2` | `#3A6B56` / `#467C64` | `#7DB39A` / `#4CCFC3` | Nút chính, focus ring, link active |
| | `--pri-ink` | `#2B5444` | `#A6CDB9` / `#8AE2DA` | Chữ trên nền `--pri-soft` |
| | `--pri-soft` | `#DFEBE4` | `#173126` / `#12302E` | Nền badge OK, mục đang chọn |
| **Điểm nhấn** | `--dom` / `--dom-soft` | `#F2A93B` / `#FBE7C2` | `#F6B955` / `#3A2C14` | Chỉ báo vị trí đứng, cảnh báo nổi bật |
| **Trạng thái** | `--info` / `--info-soft` | `#1D4C83` / `#D6E3F4` | `#8DB7E6` / `#1A2838` | Thông tin |
| | `--warn` / `--warn-soft` | `#8F4F00` / `#F8DFB5` | `#E9B160` / `#382A14` | Cảnh báo / Chờ duyệt |
| | `--danger` / `--danger-soft` | `#B3261A` / `#F6D3CC` | `#EE8E7F` / `#3A1E1A` | Lỗi / Từ chối / Xóa |
| **Bo góc & Bóng** | `--r-lg` / `--r` / `--r-sm` | `14px` / `10px` / `7px` | giữ nguyên | Card (`14px`), Input/Btn (`10px`), Tag (`7px`) |
| | `--shadow-pop` | `0 1px 2px rgba(22,33,43,.06), 0 18px 48px -18px rgba(22,33,43,.32)` | đậm hơn | Modal, popover, toast |

> **Lưu ý cho `ext/*-admin.js`:** Nên dùng `var(--surface, var(--card, #fff))` cho nền card/input và `var(--paper, #f8fafc)` cho nền hộp phụ để ăn khớp hoàn toàn với các bảng màu `data-color` (`reu`, `duong`, `vang`, `kem`, `hongdam`, `hongnhat`, `chamtim`).

### 2.2. App Nhân viên (`app.html` — scope `.nvx`)

| Nhóm | Token `.nvx` | Sáng | Tối (`dark`) | Mục đích |
| :--- | :--- | :--- | :--- | :--- |
| **Nền & Thẻ** | `--mbg` | `#F4F2EA` | `#121410` | Nền màn hình app |
| | `--mcard` | `#FFFFFF` | `#1C1F19` | Nền `.nvx-card`, `.nvx-task`, `.nvx-sheet` |
| | `--mline` | `#EAE6DA` | `#2C3027` | Đường chia danh sách, viền input |
| **Chữ** | `--mtx` | `#1F2A1C` | `#E8EBE2` | Chữ chính |
| | `--mmut` | `#5F6B5A` | `#A3AC9C` | Nhãn phụ, mô tả nhỏ |
| **Thương hiệu** | `--m` / `--m2` | `#3F6B35` / `#5C8A4A` | `#8BC17A` / `#4E7A40` | Màu chủ đạo nút, link, active |
| **Trạng thái** | `--mws` / `--mwt` | `#E3EFD9` / `#2F6B2A` | `#21321B` / `#9BD38A` | Thành công / Đã duyệt |
| | `--mwarns` / `--mwarnt` | `#FCEFD9` / `#A35F0F` | `#3A2C1C` / `#E8B06A` | Cảnh báo / Chờ duyệt |
| | `--minf` / `--minft` | `#E1ECF6` / `#235E91` | `#1A2532` / `#8DB6E0` | Thông tin |
| | `--merr` / `--merrt` | `#FDE7E7` / `#B42318` | `#3A1F1A` / `#E58B7C` | Lỗi / Từ chối |
| | `--moff` | `#F1EFE8` | `#22251F` | Nền trạng thái trung tính / readonly |

---

## 3. Typography & Số liệu

- **Admin (`phan-mem.html`):**
  - Font chính: `"Lexend", "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif` (`14px`, `line-height: 1.5`).
  - Font đơn cách: `"IBM Plex Mono", ui-monospace, Consolas, monospace` (class `.mono`).
  - Tiêu đề trang (`.page-head h1`): `27px`, `font-weight: 600`, `letter-spacing: -.02em`.
  - Tiêu đề card (`.card-head h3`): `15px`, `font-weight: 600`.
- **App nhân viên (`app.html`):**
  - Font chính: `"Be Vietnam Pro", "Segoe UI", system-ui, ...` (`15px`, `line-height: 1.45`).
  - Tiêu đề trang (`.nvx-hd h1`): `19px–22px`, `font-weight: 700`.
  - Nhãn phân nhóm (`.nvx-sec`, `.nvx-lbl`): `12px`, `font-weight: 600`, `text-transform: uppercase`, `letter-spacing: .04em`, màu `--mmut`.
- **Số liệu:** Mọi con số, tiền tệ, giờ chấm công, cột số trong bảng phải gắn `.num` / `.r` (`font-variant-numeric: tabular-nums`) để thẳng hàng.

---

## 4. Layout & Breakpoints

- **Admin (`phan-mem.html`):**
  - `.shell`: `grid-template-columns: 72px 236px minmax(0, 1fr)` (`rail` + `panel` + `main`).
  - `.container`: `max-width: 1440px`, `padding: 18px 32px 110px`.
  - Breakpoints:
    - `<= 1180px`: `.kpis` chuyển 2 cột; `.row2`, `.set-grid` chuyển 1 cột.
    - `<= 980px`: `.panel` thu thành drawer trượt ngang, hiện `.menu-btn`.
    - `<= 760px`: ẩn `.rail`, hiện thanh đáy `.mbar` (6 cột), padding ngang giảm còn `16px`.
- **App nhân viên (`app.html`):**
  - `.nvx-main`: `max-width: 520px`, `padding: 0 16px 16px`, `display: flex; flex-direction: column; gap: 14px`.
  - `>= 700px`: tự bọc trong khung điện thoại `392px` (`border-radius: 48px`), trừ khi ở chế độ `.nvx-wrap.dk` (thanh `.nvx-nav` chuyển thành sidebar trái).

---

## 5. Thư viện Component chuẩn (Ưu tiên tái sử dụng)

### 5.1. Trang Quản trị (`phan-mem.html`)
- **Nút bấm:** `.btn` (`height: 38px`, `border-radius: 10px`, `padding: 0 14px`, `font-size: 13.5px`, `font-weight: 600`). Biến thể: `.btn-primary`, `.btn-danger`, `.btn-sm` (`height: 32px`, `border-radius: 8px`).
- **Thẻ (Card):** `<div class="card card-pad">` (`border-radius: 14px`, `padding: 20px 22px`), gồm `.card-head` (`h3` + `p` mô tả + cụm nút phải).
- **Form & Input:** `.field` (`flex-direction: column; gap: 5px`) + `label` (`12px`, `font-weight: 600`, `--muted`) + `.input` (`height: 38px`, `border-radius: 9px`, `13.5px`). Trạng thái lỗi: `.input.bad`.
- **Badge / Tag:** `.tag` (`11.5px`, `padding: 2px 8px`, `border-radius: 6px`, `font-weight: 600`) kèm `.tag-ok`, `.tag-warn`, `.tag-bad`, `.tag-info`, `.tag-mute`, `.tag-dom`.
- **Bảng dữ liệu:** `.tbl-wrap` (`overflow: auto; max-height: 64vh; border-radius: 10px`) bọc `table.tbl` (`13px`, `th` sticky `12px`, cột số dùng `class="r"`).
- **Modal & Drawer:**
  - `.modal-bg` (`z-index: 100`, `backdrop-filter: blur(2px)`) → `.modal` (`width: min(1040px, 100%)`, `.modal.sm` `520px`, `border-radius: 16px`) gồm `.modal-head` + `.modal-body`.
  - `.drawer-bg` (`z-index: 90`) → `.drawer` (`width: min(980px, 100%)`) gồm `.dr-head`, `.dr-tabs`, `.dr-body`.
- **Thông báo & Trạng thái:** `.notice` / `.notice.warn`, `.toast-wrap` (`z-index: 200`), `.busy` (`z-index: 150`).

### 5.2. App Nhân viên (`app.html`)
- **Card & List:** `.nvx-card` (`border-radius: 20px`, `padding: 16px`, `box-shadow: var(--shadow)`, không viền), `.nvx-list` chứa các `.it` (`min-height: 58px`, icon `.ic` `40×40px` bo `12px`).
- **Task Row:** `.nvx-task` (`border-radius: 18px`, `min-height: 62px`, `padding: 12px 14px`) cho các mục menu/tác vụ.
- **Nút & Input cảm ứng:** `.btn` (`min-height: 42px`), `.btn.pri`, `.nvx-big` (`min-height: 54px`, `border-radius: 15px`); `input / select / textarea` có `min-height: 44px` và `font-size: 15px–16px` (tránh auto-zoom trên iOS).
- **Pill trạng thái:** `.pill` (`border-radius: 999px`, `12px–13px`, `font-weight: 600`) kèm `.ok`, `.no`, `.err`, `.inf`.
- **Bottom Sheet:** `#sheet` / `.nvx-sheet` (`z-index: 90`, bo góc trên `22px`; trên `.nvx-wrap.dk` tự chuyển thành dialog giữa màn hình `min(600px, ...)`).

---

## 6. Quy tắc triển khai cho module mở rộng (`ban-day-du/src/ext/*`)

1. **Không sửa tệp gốc** `app.html` và `phan-mem.html` — toàn bộ UI mở rộng đặt trong `ban-day-du/src/ext/*-app.js` và `*-admin.js`.
2. **ES5 Raw String:** Bọc trong `export const EXT_* = String.raw\`...\`;`, chỉ dùng `var`, `function`, nối chuỗi `'...'` (tuyệt đối không dùng backtick `` ` `` hay `${...}`).
3. **Namespace CSS:** Inject `<style>` qua `document.createElement('style')` với tiền tố riêng theo module (`.ext-hs-*`, `.ext-kpi-*`, `.ext-tb-*`, `.ext-dev-*`, ...), đồng thời ưu tiên tái sử dụng class gốc (`.card`, `.btn`, `.tbl`, `.nvx-card`, `.nvx-task`, `.pill`).
4. **Chống `MutationObserver` render lặp:** Khi mount vào `#app` hoặc `#main`, bỏ qua mutation phát sinh bên trong `#ext-*` của module và `#sheet`, kết hợp `data-rev` để tránh ghi đè DOM làm mất sự kiện click.
5. **Trang công khai độc lập** (như `kpi-form-worker.js`): Dùng palette nhẹ đồng bộ (`--pri: #2F7D4F`, `--bg: #f4f6f4`, `--card: #fff`, `--line: #dce3dd`, `--tx: #1b241d`, `--mut: #5f6b61`) và `border-radius: 12px–14px`.
