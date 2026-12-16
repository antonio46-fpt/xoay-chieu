# Ưu tiên 2 — “Tiến bộ của em” và tối ưu cho điện thoại yếu

Bổ sung ngày 14/12/2026, tiếp nối `docs/NANG_CAP_N.md`.

> **Cập nhật 16/12/2026:** đồng bộ Google Sheet đã bị gỡ cùng `sheet_outbox`;
> bài nộp chỉ lưu trong PostgreSQL.

## 1. Rà soát gamification

Đã rà toàn bộ `web/src` và `server/src` (không chỉ chuỗi hiển thị):
**không có** điểm thưởng, huy hiệu theo số bài, streak, bảng xếp hạng hay
leaderboard nào trong ứng dụng 3.0. Các nhãn trạng thái như “Đã nộp”, “Có ô đã
được che” là nhãn trạng thái dữ liệu, không phải phần thưởng.

Bản 2.x (Apps Script/`src/`) không còn được phục vụ; trong đó cũng chỉ có lớp
CSS `.badge` dùng làm nhãn trạng thái, không có điểm/xếp hạng. Vì vậy không có
mã gamification nào phải gỡ trong phần đang chạy.

Thẻ KPI ở trang chủ (“Tuần đã nộp”, “Hoàn thành”, “Tuần còn lại”, “Bài chờ
gửi”) được giữ lại vì là thông tin tiến độ, không phải điểm thưởng/xếp hạng.

## 2. Trang “Tiến bộ của em”

Thay trang “Bài đã nộp” cũ (`web/src/pages/TienBoPage.tsx`; đã xoá
`ReviewPage.tsx`).

- Học sinh nhập/xác nhận **Mã tự tạo** của mình (ô được điền sẵn mã của phiên
  đang đăng nhập). Không dùng họ tên ở bất kỳ đâu.
- Hiển thị toàn bộ lịch sử bài đã nộp theo từng tuần 1–4, gồm nhiều lượt nộp
  nếu có; mỗi bài hiện nội dung của cả luồng G lẫn luồng N:
  - G: Thử, Nghĩ 1/2/3, Nối, dạng sản phẩm, sản phẩm, chia sẻ, tự đánh giá,
    phe, đổi hay giữ, kiểm soát/ngoài kiểm soát.
  - N: Thẻ trục, Đổi cách làm, Thử, Nghĩ (Vấp ở đâu, Vì sao, ghi chú, Lần sau,
    câu hỏi tự đặt), Nói, Chia sẻ, mức gợi ý đã mở.
  - Tuần 4: **Bản 1** và **Bản 2** — nội dung văn bản và/hoặc ảnh (ảnh tải qua
    `/api/me/uploads/:id`, có `loading="lazy"`).
- API mới: `GET /api/me/progress?ma=<Mã tự tạo>` (`server/src/routes/student.ts`).
  - Bắt buộc đăng nhập bằng tài khoản học sinh.
  - So khớp `ma` với mã của chính phiên (không phân biệt hoa thường, bỏ khoảng
    trắng hai đầu — `server/src/maTuTao.ts`). Sai/rỗng → `403 MA_KHONG_KHOP`,
    không trả dữ liệu.
  - Danh sách bài luôn lọc `where student_id = <id lấy từ phiên>`; API không
    nhận `student_id`/username/mã để chọn chủ dữ liệu. Ảnh cũng kiểm chủ sở hữu
    ở `/api/me/uploads/:id`.

## 3. Tối ưu cho điện thoại yếu

### Giao diện

- **Bỏ hiệu ứng sao vàng rơi** (`StarFall.tsx` + CSS `xc-star-fall`, 44 phần tử
  animation/filter/`clip-path` liên tục ở `AppShell`, 20 ở trang đăng nhập).
- **Bỏ logo xoay vô hạn** ở sidebar và trang đăng nhập; bỏ hiệu ứng “logo bấm
  xoay 720°”, hiệu ứng sheen ở menu, cuộn mượt (`behavior: 'smooth'`).
- **Bỏ `backdrop-blur`** ở thẻ đăng nhập, header trang làm bài và header trang
  chủ (thay bằng nền đặc) — blur là thứ tốn GPU mạnh trên máy yếu.
- Tắt transition đổi bề rộng sidebar (tránh reflow liên tục).
- Thêm quy tắc `@media (prefers-reduced-motion: reduce)` toàn cục: tắt
  animation/transition cho máy bật chế độ giảm chuyển động.
- Chỉ dùng **một họ Google Fonts** (Be Vietnam Pro, 4 độ đậm) thay vì hai họ;
  tiêu đề dùng chung họ này (bỏ Plus Jakarta Sans).
- Xoá component không dùng: `StarFall.tsx`, `ThemeToggle.tsx` (trùng
  `lib/theme.ts`).
- Xoá 14 ảnh không dùng trong `web/public` (~10,4 MB): `nen1..3.*`,
  `nguon*`, `chong-chong*.png`. Chỉ còn:
  - `logo-chong-chong-256.webp` — 16 KB (thay `chong-chong-v3.png` 166 KB).
  - `nen-sao-720.webp` — 49 KB (thay `nen-sao.jpg` 138 KB).

### Tải mã nguồn

- Tách trang nặng/ít dùng thành chunk riêng bằng `React.lazy` + `Suspense`
  (`App.tsx`): `WeekPage`, `WeekPageN`, `TienBoPage`, `ChangePasswordPage` và
  toàn bộ trang quản trị. Học sinh chỉ tải phần cần cho màn hình đang mở.
- Kết quả build (`vite build`, trước → sau):
  - JS khởi động: **301,81 KB** (gzip 86,04 KB) → **208,13 KB** (gzip 64,72 KB).
  - CSS: 44,25 KB → 41,33 KB.
  - Trang quản trị/làm bài nằm ở các chunk 3–28 KB, chỉ tải khi mở.

### Ảnh tuần 4

- Nén client (`web/src/lib/anh.ts`) chặt hơn: cạnh dài tối đa **1280px** (trước
  1600px), JPEG ~0,8, thử hạ dần chất lượng/cạnh cho tới khi **≤ 1,5 MB** (máy
  chủ vẫn nhận tối đa 2 MB, kiểm chữ ký JPEG/PNG/WebP). Ảnh trong trang “Tiến
  bộ của em” dùng `loading="lazy" decoding="async"`.

### Bản nháp tạm `localStorage`

- Thêm `web/src/lib/nhap.ts`, khoá theo **Mã tự tạo + tuần** để máy dùng chung
  không lẫn bản nháp giữa các học sinh.
- `WeekPage` (G) và `WeekPageN` (N) ghi ngay mọi thay đổi xuống `localStorage`
  (bên cạnh việc tự lưu máy chủ sau 1,2 giây).
- Khi mở lại tuần:
  - Máy chủ trả thêm `capNhatLuc` cho bản nháp.
  - Nếu bản trên máy **mới hơn** bản máy chủ → khôi phục bản trên máy, hiện
    thông báo “Đã khôi phục bản nháp tạm lưu trên máy này.” và tự đẩy lên máy
    chủ bằng đúng `revision` hiện có.
  - Nếu máy chủ mới hơn (ví dụ sửa ở thiết bị khác) → dùng bản máy chủ và ghi
    đè bản tạm.
  - Nếu mất mạng khi tải bản nháp → vẫn dùng bản trên máy; có thể tiếp tục làm
    và nộp (hàng đợi nộp bài cũ vẫn giữ nguyên).
- Nộp thành công thì xoá bản tạm của tuần đó. Nộp thất bại do mất mạng vẫn giữ
  bản tạm, học sinh có thể tải lại trang và làm tiếp.

## 4. Kiểm thử nhanh

```powershell
cd server; node --test test/; node node_modules\typescript\bin\tsc --noEmit
cd ..\web; node node_modules\typescript\bin\tsc --noEmit; node node_modules\vite\bin\vite.js build
```

### Tiến bộ của em & quyền riêng tư

1. Đăng nhập học sinh → mở “Tiến bộ của em”: ô Mã tự tạo điền sẵn mã của em;
   danh sách 4 tuần hiện đúng lịch sử bài đã nộp.
2. Sửa mã sang mã khác rồi bấm **Xem tiến bộ** → báo “Mã tự tạo không khớp với
   tài khoản đang đăng nhập.”, không có dữ liệu nào hiện ra.
3. Gọi API trực tiếp:
   ```bash
   curl -s -b cookie.txt "https://xoaychieu.ducdz.top/api/me/progress?ma=MA-KHAC"
   # {"error":"MA_KHONG_KHOP","message":"Mã tự tạo không khớp ..."}
   ```
   và thử `GET /api/me/submissions/<id-của-học-sinh-khác>` → `404`.
4. Tuần 4 chế độ N: bài nộp có ảnh Bản 1/Bản 2 → trong “Tiến bộ của em” thấy
   văn bản và ảnh (ảnh tải khi cuộn tới, bấm mở ảnh gốc được).

### Bản nháp tạm trên máy

1. Vào một tuần, gõ vài ô (chưa chờ lưu máy chủ), bật DevTools → Network →
   chặn mạng (Offline) rồi **F5**. Nội dung vẫn còn; hiện dòng “Khôi phục bản
   nháp tạm…”. Bật mạng lại, đợi 1–2 giây → máy chủ nhận bản nháp.
2. Đăng nhập học sinh khác trên cùng trình duyệt → không thấy bản nháp của em
   kia (khoá theo Mã tự tạo).
3. Nộp bài thành công → bản tạm bị xoá; vào `localStorage` không còn khoá
   `xoaychieu_nhap_v1:<ma>:<tuan>`.

### Hiệu năng

1. Mở trang đăng nhập ở tab Network (cache tắt): chỉ tải `index-*.js` ~208 KB
   thô (~65 KB gzip); các chunk admin/tuần chỉ tải khi mở màn hình tương ứng.
2. Trang đăng nhập không còn sao rơi, logo không quay; `font` chỉ còn một họ.
3. Kiểm tra trên điện thoại yếu: cuộn trang chủ / làm bài mượt hơn, không còn
   `backdrop-filter`; ảnh nền tải 49 KB thay vì 138 KB.
4. Chọn ảnh tuần 4 lớn (3–8 MB) → ảnh sau nén trên mạng < ~1,5 MB và vẫn đọc
   rõ; bấm Xoá ảnh được.
