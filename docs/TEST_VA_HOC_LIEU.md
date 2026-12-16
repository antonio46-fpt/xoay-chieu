# Module Test & Kho học liệu mở rộng

Bổ sung ngày 14/12/2026, tiếp nối `docs/NANG_CAP_N.md` và `docs/UU_TIEN_2.md`.
Toàn bộ vẫn định danh bằng **Mã tự tạo + Lớp**, không có cột/họ tên.

> **Cập nhật 16/12/2026:** đã bỏ đồng bộ Google Sheet/Apps Script và thêm trang
> **Quản trị → Kết quả Bài Test** (`/admin/test-results`). Dữ liệu chỉ lưu trong
> PostgreSQL.

## 1. Điều hướng

Học sinh có 3 khu vực chính (menu bên trên máy tính, thanh dưới 3 nút lớn trên
điện thoại):

1. **Nhật ký 4 tuần** — giữ nguyên luồng làm bài cũ.
2. **Bài Test** — danh sách đề đang mở, làm bài trắc nghiệm, kết quả tức thì.
3. **Học liệu mở rộng** — 4 danh mục: Hoạt hình, Sổ tay, Truyện tranh, Game.

Mục phụ vẫn giữ: **Tiến bộ của em**, **Đổi mật khẩu**.
Quản trị có thêm **Bài kiểm tra** (`/admin/tests`), **Kết quả Bài Test**
(`/admin/test-results`) và **Kho học liệu** (`/admin/resources`) trong menu Admin.

## 2. Lược đồ dữ liệu (migration 0005)

File: `db/migrations/0005_test_va_hoc_lieu.sql`. Tự chạy khi container `api`
khởi động; local: `cd server && npm run db:migrate`.

### 2.1. `tests` — đề trắc nghiệm

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `id` | uuid PK | |
| `tieu_de`, `mo_ta` | text | tên và mô tả đề |
| `thu_tu` | int | thứ tự hiển thị |
| `dang_mo` | boolean | chỉ đề đang mở mới hiện cho học sinh |
| `thoi_gian_phut` | int null | thời gian gợi ý (không bắt buộc) |
| `cau_hoi` | jsonb | mảng câu hỏi (xem bên dưới) |
| `cap_nhat_boi`, `tao_luc`, `cap_nhat_luc` | | audit |

Một phần tử `cau_hoi`:

```json
{
  "id": "uuid (tự sinh nếu thiếu)",
  "noiDung": "Nội dung câu hỏi",
  "luaChon": [
    { "khoa": "A", "nhan": "Lựa chọn A" },
    { "khoa": "B", "nhan": "Lựa chọn B" },
    { "khoa": "C", "nhan": "Lựa chọn C" },
    { "khoa": "D", "nhan": "Lựa chọn D" }
  ],
  "dapAnDung": "B",
  "giaiThich": "Giải thích ngắn (có thể để trống)"
}
```

Quy tắc: 2–6 lựa chọn/câu, mã lựa chọn không trùng, `dapAnDung` phải thuộc
các lựa chọn. Mỗi câu đúng 1 điểm; `Điểm số` = số câu đúng / tổng số câu.
Máy chủ **không gửi** `dapAnDung` và `giaiThich` trong `GET /api/me/tests/:id`.

### 2.2. `test_attempts` — bài làm

| Cột | Ghi chú |
|---|---|
| `id` uuid PK | id bài làm |
| `test_id` uuid null | khoá ngoại `tests(id)`, `on delete set null` |
| `student_id` uuid null | khoá ngoại `students(id)` |
| `ma_hoc_sinh`, `lop` | **Mã tự tạo + Lớp** tại thời điểm nộp |
| `ten_bai_test` | snapshot tên đề (đề sửa/xoá sau vẫn đọc được) |
| `diem`, `diem_toi_da`, `so_cau_dung`, `tong_so_cau` | điểm |
| `thoi_gian_nop` | timestamptz |
| `thoi_gian_lam_giay` | int null |
| `chi_tiet` | jsonb: `[{cauHoiId, soThuTu, noiDung, daChon, dapAnDung, dung, giaiThich}]` |

### 2.3. Bảng outbox cũ (không còn dùng)

Các bảng `sheet_outbox` và `test_sheet_outbox` chỉ còn trong lịch sử migration.
Từ 16/12/2026 máy chủ không ghi vào các bảng này, không chạy worker đồng bộ và
không gửi dữ liệu sang Google Sheet/Apps Script.

### 2.4. `resources` — học liệu

| Cột | Ghi chú |
|---|---|
| `id` uuid PK | |
| `danh_muc` | `hoat_hinh` \| `so_tay` \| `truyen_tranh` \| `game` |
| `tieu_de`, `mo_ta`, `anh_bia` | thông tin hiển thị; ảnh bìa là URL hoặc `/api/hoc-lieu/tep/<id>` |
| `thu_tu` | thứ tự trong danh mục |
| `cong_khai` | false = ẩn với học sinh (mở dần) |
| `url_chinh` | link video/PDF/game (Drive, YouTube, http(s) hoặc tệp tải lên) |
| `noi_dung` jsonb | `{ "trang": ["url ảnh trang", ...], "cheDoDoc": "cuon"\|"lat" }` |
| `cap_nhat_boi`, `tao_luc`, `cap_nhat_luc` | audit |

Cách dùng theo danh mục:

| Danh mục | Dữ liệu |
|---|---|
| `hoat_hinh` | `url_chinh` = link YouTube / Google Drive / file `.mp4` |
| `so_tay` | `url_chinh` = link PDF (hoặc tệp PDF đã tải lên); **hoặc** `noi_dung.trang` = danh sách ảnh trang |
| `truyen_tranh` | `noi_dung.trang` = danh sách ảnh trang (bắt buộc ≥ 1); `noi_dung.cheDoDoc` = `cuon` (mặc định) hoặc `lat` |
| `game` | `url_chinh` = link HTML5 game/iframe |

Website tự chuyển link Google Drive/YouTube ở trình duyệt: video Drive →
`/preview`; YouTube → `youtube-nocookie.com/embed/...`; PDF Drive → trình đọc
`/preview` + link tải; ảnh Drive → `drive.google.com/thumbnail?id=...&sz=...`.
Chỉ nhận `http(s)` hoặc `/api/hoc-lieu/tep/<id>`; chặn `javascript:`, `data:`.

### 2.5. `resource_files` — tệp tải lên

`id` uuid, `ten_tep`, `kieu_mime` (JPEG/PNG/WebP/GIF/PDF), `kich_thuoc` ≤ 15 MB,
`du_lieu` bytea. Tệp được phục vụ qua `GET /api/hoc-lieu/tep/:id` (yêu cầu đăng
nhập; `?tai=1` để tải xuống). Ảnh được nén phía trình duyệt trước khi gửi.

## 3. API

### Học sinh

| API | Mô tả |
|---|---|
| `GET /api/me/tests` | Đề đang mở: tên, mô tả, số câu, thời gian gợi ý, số lần đã làm, điểm cao nhất |
| `GET /api/me/tests/:id` | Câu hỏi + lựa chọn (không có đáp án/giải thích) |
| `POST /api/me/tests/:id/submit` | `{ ma, lop, traLoi: { "<cauHoiId>": "A" }, thoiGianLamGiay? }` → chấm điểm, trả kết quả chi tiết |
| `GET /api/me/resources` | Học liệu đang `cong_khai = true` |

Khi nộp test, máy chủ kiểm tra `ma` và `lop` khớp tài khoản đang đăng nhập
(so khớp không phân biệt hoa thường; lớp nhận mã lớp hoặc tên lớp), yêu cầu trả
lời hết câu, chấm điểm và lưu `test_attempts` rồi trả:

```json
{
  "id": "...", "testId": "...", "tenBaiTest": "...",
  "diem": 3, "diemToiDa": 4, "soCauDung": 3, "tongSoCau": 4,
  "thoiGianNop": "2026-12-14T...Z",
  "chiTiet": [
    { "cauHoiId": "...", "soThuTu": 1, "noiDung": "...",
      "daChon": "B", "dapAnDung": "B", "dung": true, "giaiThich": "..." }
  ]
}
```

### Quản trị — đề test & học liệu (quyền `content.manage`)

| API | Mô tả |
|---|---|
| `GET /api/admin/tests` | Danh sách đề + số câu, số lượt làm, điểm trung bình |
| `GET /api/admin/tests/:id` | Toàn bộ đề (kể cả đáp án) để sửa |
| `POST /api/admin/tests` / `PUT /api/admin/tests/:id` / `DELETE /api/admin/tests/:id` | Tạo/sửa/xoá đề |
| `GET /api/admin/resources` | Toàn bộ học liệu (kể cả đang ẩn) |
| `POST /api/admin/resources` / `PUT /api/admin/resources/:id` / `DELETE /api/admin/resources/:id` | Tạo/sửa/xoá học liệu |
| `POST /api/admin/resources/import` | Nhập hàng loạt `{ "items": [...] }`; có `id` thì cập nhật, không có thì thêm mới |
| `POST /api/admin/resources/files` | Tải tệp lên dạng base64 JSON (`tenTep`, `kieuMime`, `duLieuBase64`) |

### Quản trị — kết quả Bài Test (quyền `submission.read`)

| API | Mô tả |
|---|---|
| `GET /api/admin/test-results?testId=&q=&page=&pageSize=` | Danh sách lượt làm (mới nhất trước), kèm `tests` để lọc theo đề |
| `GET /api/admin/test-results/:id` | Chi tiết một lượt: câu hỏi, đã chọn, đáp án đúng, đúng/sai, giải thích |

Quyền `submission.read` có ở `admin`, `super_admin`, `research_viewer`. Lượt
làm là bất biến; trang quản trị `/admin/test-results` hiển thị bảng và mở Drawer
chi tiết. Có thể vào nhanh từ nút **Kết quả** ở `/admin/tests`.

## 4. Nhập nhanh bộ học liệu đầu tiên từ Google Drive (dành cho Admin)

1. **Trên Google Drive**: tạo thư mục học liệu; với từng tệp cần nhúng, chuột
   phải → **Chia sẻ** → **Bất kỳ ai có đường liên kết** → sao chép link
   (`https://drive.google.com/file/d/<ID>/view`). Nếu Drive chặn nhúng, tải tệp
   trực tiếp lên web ở bước 3.
2. **Vào web** → menu quản trị **Kho học liệu** (`/admin/resources`).
3. **Nhập từng mục** (nhanh cho vài mục): bấm **+ Thêm học liệu**, chọn danh
   mục, nhập tiêu đề/mô tả/thứ tự, dán link vào ô tương ứng:
   - Hoạt hình: dán link video (YouTube/Drive/.mp4).
   - Sổ tay: dán link PDF **hoặc** tải PDF lên (≤ 15 MB) **hoặc** dán/tải danh
     sách ảnh trang (mỗi dòng một link; có thể chọn nhiều ảnh để tải lên).
   - Truyện tranh: dán mỗi dòng một link ảnh trang, hoặc bấm **Tải ảnh các
     trang lên** chọn nhiều ảnh (nên đặt tên 01.jpg, 02.jpg… cho đúng thứ tự).
   - Game: dán link game HTML5/iframe.
   - Ảnh bìa: dán link hoặc bấm **Tải ảnh bìa**.
   - Chỉ tích **Công khai** cho mục muốn học sinh thấy ngay → **Thêm học liệu**.
4. **Nhập hàng loạt** (nhanh cho 20–200 mục): bấm **Nhập JSON hàng loạt**, dán
   một mảng JSON. Mẫu có sẵn ở `tools/mau-hoc-lieu.json` — thay các chuỗi
   `THAY_BANG_ID_...` bằng ID Drive thật. Hệ thống nhận cả camelCase
   (`danhMuc`, `tieuDe`, `urlChinh`, `anhBia`, `congKhai`, `thuTu`, `noiDung.trang`)
   và snake_case (`danh_muc`, `tieu_de`, …). Mỗi mục mới mặc định **Ẩn** nếu
   bạn để `congKhai: false`, sau đó bật dần bằng nút **Công khai**.
   Ví dụ một mục:

   ```json
   {
     "danhMuc": "truyen_tranh",
     "tieuDe": "Truyện số 1",
     "moTa": "Mô tả ngắn",
     "anhBia": "https://drive.google.com/file/d/ID_BIA/view",
     "thuTu": 1,
     "congKhai": false,
     "urlChinh": "",
     "noiDung": {
       "trang": [
         "https://drive.google.com/file/d/ID_TRANG_1/view",
         "https://drive.google.com/file/d/ID_TRANG_2/view"
       ],
       "cheDoDoc": "cuon"
     }
   }
   ```

   Có thể nhập qua API: `POST /api/admin/resources/import` với `{ "items": [...] }`
   (cần cookie phiên quản trị).
5. **Kiểm tra phía học sinh**: vào **Học liệu mở rộng** → chọn danh mục → mở
   thử; ảnh/video/PDF/game chỉ tải khi bấm mở để trang nhẹ trên điện thoại.

### Nhập đề Test nhanh

1. **Quản trị → Bài kiểm tra** → **+ Tạo đề test** (hoặc **Nhập JSON** rồi bấm
   **Nạp JSON vào form**): dán JSON theo mẫu `tools/mau-test.json`.
2. Sửa tiêu đề, câu hỏi, 4 lựa chọn, chọn **Đáp án đúng**, nhập **Giải thích**
   (tuỳ chọn), thêm/bớt câu bằng nút.
3. Tích **Mở đề cho học sinh làm** → **Tạo đề test** (hoặc **Lưu thay đổi**).
4. Học sinh vào **Bài Test** → chọn đề → xác nhận Mã tự tạo + Lớp → làm bài →
   **Nộp bài** → thấy ngay số câu đúng/tổng, điểm, từng câu đã chọn/đáp án
   đúng/giải thích.
5. Kết quả lưu ở bảng `test_attempts`. Xem trong **Quản trị → Kết quả Bài Test**
   (`/admin/test-results`): lọc theo đề, tìm theo Mã tự tạo/lớp/tên bài, bấm
   **Xem** để xem từng câu đúng/sai. Không còn đồng bộ Google Sheet/Apps Script.

## 5. Ghi chú kỹ thuật & hiệu năng

- Đáp án đúng/giải thích không có trong phản hồi trước khi nộp; chấm điểm hoàn
  toàn ở máy chủ.
- `resources` đọc động từ CSDL — thêm/sửa/ẩn học liệu không cần build lại web.
- Lazy-load: danh sách học liệu chỉ tải ảnh bìa (`loading="lazy"`); video/PDF/game
  chỉ dựng iframe sau khi học sinh bấm mở; truyện tranh dùng `loading="lazy"`
  từng trang, chế độ lật trang chỉ giữ ảnh trang hiện tại.
- Tệp học liệu tải lên nằm trong PostgreSQL (`resource_files`), không phụ thuộc
  ổ đĩa container; ảnh được nén client (≤1280px, ~1,5 MB) trước khi gửi.
- Kết quả từng lượt nằm trong `test_attempts`, xem tại `/admin/test-results`;
  không gửi dữ liệu sang dịch vụ ngoài.
- Không có thêm thư viện frontend; iframe dùng thuộc tính `loading="lazy"`.

## 6. Kiểm thử nhanh

```powershell
cd server; node --test test/; node node_modules\typescript\bin\tsc --noEmit
cd ..\web; node node_modules\typescript\bin\tsc --noEmit; node node_modules\vite\bin\vite.js build
```

Checklist thủ công:

1. Admin tạo 1 đề, thêm 2 câu, bật Mở đề → học sinh thấy trong **Bài Test**.
2. Học sinh sửa Mã tự tạo sang mã khác → không bắt đầu được (và gọi API trực
   tiếp nhận `403 MA_KHONG_KHOP`); sửa Lớp sai → `403 LOP_KHONG_KHOP`.
3. Nộp thiếu câu → nút Nộp bị khoá; gọi API thiếu câu → `400 CHUA_TRA_LOI_HET`.
4. Nộp đủ → màn hình kết quả hiện điểm, số câu đúng/tổng, từng câu đã chọn,
   đáp án đúng, giải thích; dữ liệu vào `test_attempts`. Vào
   **Quản trị → Kết quả Bài Test** thấy lượt làm mới; bấm **Xem** thấy chi tiết.
5. Admin thêm học liệu 1 mục mỗi danh mục, bật Công khai → học sinh thấy; tắt
   Công khai → biến mất.
6. Truyện tranh: chuyển giữa **Cuộn dọc** và **Lật trang**, nút Trước/Sau hoạt
   động; ảnh chỉ tải khi cuộn tới trang (quan sát Network).
7. Video/PDF/Game: iframe/video không xuất hiện cho tới khi bấm mở.
8. Phân quyền kết quả: học sinh gọi `/api/admin/test-results` nhận 401/403; quản
   trị có quyền `submission.read` xem được; bộ lọc theo đề và ô tìm kiếm hoạt động.
