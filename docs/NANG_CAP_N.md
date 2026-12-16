# Nâng cấp đợt thực nghiệm mới — phân luồng N/G, trường nhập liệu mới

Tài liệu kỹ thuật cho thay đổi ngày 14/12/2026. Nguyên tắc giữ nguyên: **không
thu thập họ tên**, mọi định danh dùng **Mã tự tạo** (`students.ma`), bài nộp
bất biến, chế độ G giữ nguyên giao diện cũ.

> **Cập nhật 16/12/2026:** đồng bộ Google Sheet/Apps Script đã được gỡ khỏi bản
> chạy. Dữ liệu chỉ lưu trong PostgreSQL của máy chủ; kết quả Bài Test xem tại
> **Quản trị → Kết quả Bài Test** (`/admin/test-results`). Các đoạn nói về bảng
> outbox/Sheet bên dưới chỉ còn tính lịch sử.

## 1. Phân luồng theo mã lớp

- Cột mới `classes.che_do` (`'G'` mặc định hoặc `'N'`).
- Chế độ luôn được **máy chủ** xác định từ lớp của học sinh (không tin giá trị
  trình duyệt gửi lên). Học sinh lớp N mở `web/src/pages/WeekPageN.tsx`; học
  sinh lớp G dùng `WeekPage.tsx` như cũ.
- Cấu hình: trang **Quản trị → Học sinh & tài khoản → Chế độ hoạt động theo mã
  lớp (N/G)**. API: `PATCH /api/admin/classes/:id/mode` với `{ "cheDo": "N" }`.
- `/api/auth/me`, `/api/auth/login`, `/api/me/overview` trả thêm
  `student.lopMa` và `student.cheDo`.
- Học sinh đang đăng nhập cần tải lại trang (hoặc đăng nhập lại) sau khi quản
  trị đổi chế độ lớp.

## 2. Lược đồ dữ liệu

Migration: `db/migrations/0004_nang_cap_n.sql` (tự chạy khi container `api`
khởi động; local: `cd server && npm run db:migrate`).

### Bảng mới

| Bảng | Mục đích |
|---|---|
| `uploads` | Ảnh Bản 1/Bản 2 (tuần 4, chế độ N): `id`, `student_id`, `ten_tep`, `kieu_mime`, `kich_thuoc`, `du_lieu` (bytea), `tao_luc`. Giới hạn 2 MB sau khi nén. |
| `sheet_outbox` (ngừng dùng) | Hàng đợi đồng bộ Sheet cũ. Từ 16/12/2026 không còn ghi/đọc; bảng còn giữ trong lịch sử migration. |

### Cột mới của `submissions` (chỉ ghi lúc INSERT, bài nộp vẫn bất biến)

| Nhóm | Cột |
|---|---|
| Chung | `che_do`, `buoi` |
| Thẻ trục | `truc_muc_tieu`, `truc_tro_ngai`, `truc_ke_hoach` |
| Đổi cách làm | `doi_cach_lam` (bool), `doi_cach_tra_loi`, `doi_cach_ly_do` |
| Gợi ý | `goi_y_muc` (0–3, mức cao nhất đã mở) |
| Nghĩ | `nghi_vap`, `nghi_vi_sao`, `nghi_vi_sao_khac`, `nghi_lan_sau`, `cau_hoi_tu_dat` |
| Nói | `noi_giong_nhau`, `noi_nguyen_li`, `noi_dung_khac` |
| Chia sẻ | `chia_se_hoi`, `chia_se_nhan`, `chia_se_sua` |
| Tuần 4 | `ban_1_van_ban`, `ban_1_anh_id`, `ban_2_van_ban`, `ban_2_anh_id` |

- Bài chế độ G: máy chủ luôn lưu rỗng/toàn bộ cột N (kể cả khi request cố
  gửi kèm), và ngược lại phần nâng cấp không áp dụng cho G.
- `che_do` của bài nộp là chế độ lớp **tại thời điểm nộp**.
- Nội dung tự do của cả G và N đều đi qua `cheBaiNop` (che toàn ô khi có từ
  khoá an toàn).

### Nội dung tuần (`contents.noi_dung`)

Hai trường mới, quản trị viên sửa ở **Nội dung 4 tuần**:

- `goi_y_muc`: mảng tối đa 3 chuỗi — nội dung Mức 1/2/3 cho bước Thử.
- `nguyen_li_giao_vien`: “Nguyên lí của giáo viên”. Trường này **không bao
  giờ** được trả cho học sinh trước khi nộp bài: `docChoHocSinh` loại bỏ nó,
  và tệp `web/src/content/content.json` (đóng gói vào JS) không chứa đáp án.
  Chỉ trả trong phản hồi `POST /api/me/submissions` (và `GET
  /api/me/submissions/:id` của chính học sinh, tức đã nộp).

Bản ghi `contents` cũ (chưa có hai trường) được bổ sung giá trị mặc định từ
`server/src/content/content.json` lúc đọc, không cần lưu lại thủ công.

## 3. Quy tắc kiểm tra theo tuần và chế độ

Kiểm tra ở cả client (`web/src/pages/WeekPageN.tsx`) và máy chủ
(`server/src/nangCao.ts`):

| Quy tắc | Tuần 1–2 | Tuần 3–4 |
|---|---|---|
| Mức gợi ý tối đa | 2 (Mức 3 khóa) | 3 |
| Ô “Em tự đặt một câu hỏi” | Không có | Bắt buộc |
| Câu mở đầu gợi ý (Nghĩ) | Hiển thị placeholder + dòng gợi ý | Không hiển thị |
| Bản 1/Bản 2 (Chia sẻ) | Không có | Chỉ tuần 4: bắt buộc mỗi bản có văn bản hoặc ảnh |

- Nút **Gợi ý** bị khóa tới khi ô “Em đã thử gì?” có ít nhất 5 từ; mỗi lần
  bấm mở đúng một mức kế tiếp; đã mở mức nào thì ghi nhận mức cao nhất vào
  `goi_y_muc`.
- Bước **Đổi cách làm**: khi bật, bắt buộc chọn “Có / Không / Chưa chắc” cho
  câu hỏi “Cách mới có giúp đạt mục tiêu không?” và nhập lý do.
- Nghĩ — “Vì sao”: chọn một trong `Chưa hiểu`, `Sai cách`, `Thiếu thời gian`,
  `Thiếu thông tin`, `Khác`; chọn `Khác` có thể nhập ghi chú.
- Ảnh: nén client (cạnh dài ≤ 1280px, JPEG ~0,8, hạ dần tới ≤ 1,5 MB — xem
  `docs/UU_TIEN_2.md`) rồi gửi `POST /api/me/uploads`. Máy chủ kiểm chữ ký
  JPEG/PNG/WebP và dung lượng tối đa 2 MB;
  ảnh gắn vào bài nộp phải thuộc chính học sinh (`ANH_KHONG_HOP_LE` nếu không).

## 4. Đồng bộ Google Sheet — đã bỏ

Từ 16/12/2026, máy chủ **không còn** gửi bài nộp hay kết quả Bài Test lên Google
Sheet/Apps Script. Các biến `SHEET_SYNC_URL`, `SHEET_SYNC_SECRET`,
`PUBLIC_APP_URL` và route `/api/tai-lieu/:id` (link ảnh công khai) đã bị gỡ.

- Dữ liệu Nhật ký 4 tuần: lưu trong `submissions`; quản trị xem tại **Theo dõi bài nộp**.
- Dữ liệu Bài Test: lưu trong `test_attempts`; quản trị xem tại **Kết quả Bài Test** (`/admin/test-results`).
- Các bảng `sheet_outbox`, `test_sheet_outbox` chỉ còn là lịch sử migration; không còn worker/ghi dữ liệu.
- Thư mục `tools/google-sheet-sync/` và script Apps Script không còn cần thiết cho bản chạy.

## 5. API mới / thay đổi

| API | Ghi chú |
|---|---|
| `POST /api/me/submissions` | Nhận thêm trường N; validate theo chế độ lớp; phản hồi N có `nguyenLiGiaoVien` (chỉ sau khi nộp) |
| `GET /api/me/submissions/:id` | Trả thêm cột N; kèm `nguyenLiGiaoVien` nếu bài là chế độ N (học sinh đã nộp) |
| `POST /api/me/uploads` | Upload ảnh base64 đã nén (JPEG/PNG/WebP ≤ 2 MB) |
| `GET /api/me/uploads/:id` | Học sinh xem ảnh của chính mình |
| `PATCH /api/admin/classes/:id/mode` | Đặt `cheDo` N/G cho lớp, ghi audit `class.mode` |
| `GET /api/admin/content` / `PUT /api/admin/content/:tuan` | Nhận/lưu thêm `goi_y_muc`, `nguyen_li_giao_vien` |
| `GET /api/admin/test-results` / `GET /api/admin/test-results/:id` | Xem kết quả từng lượt Bài Test và chi tiết (quyền `submission.read`) |

## 6. Kiểm thử nhanh

### Chuẩn bị

```powershell
# Kiểm tra tự động
cd server; node --test test/; node node_modules\typescript\bin\tsc --noEmit
cd ..\web; node node_modules\typescript\bin\tsc --noEmit; node node_modules\vite\bin\vite.js build
```

- Local: chạy migration `cd server; npm run db:migrate`, API + web dev như cũ.
- Trên Arcane: triển khai lại image mới (migration tự chạy trong lệnh CMD của
  container `api`), thêm biến môi trường Sheet nếu dùng.

### Case 1 — Chế độ G (hồi quy)

1. Vào `/admin/students` → mở **Chế độ hoạt động theo mã lớp** → chọn `G` cho
   lớp thử. Học sinh đăng nhập lại.
2. Mở một tuần: phải giống hệt giao diện cũ, **không** có Thẻ trục, không có
   Gợi ý 3 mức, không có các cột Bản 1/Bản 2.
3. Nộp bài → Sheet có dòng `Chế độ = G`; các cột Thẻ trục/Nghĩ N/Nói/Chia sẻ
   N/Bản 1,2 **trống**; cột `Thử - Em đã thử gì?` và các cột `G - ...` có dữ
   liệu; `Mức gợi ý đã mở = 0`.

### Case 2 — Chế độ N, tuần 1–2

1. Đặt lớp thử về `N`; học sinh đăng nhập lại; mở Tuần 1.
2. Thấy **Thẻ trục** ở đầu tuần; bấm **Đổi cách làm** → mở câu hỏi + ô lý do.
3. Bước Thử: nút **Gợi ý** bị khóa. Nhập dưới 5 từ → vẫn khóa. Nhập ≥ 5 từ →
   bấm mở **Mức 1**; bấm tiếp mở **Mức 2**; nút dừng, **Mức 3** hiện “khoá ở
   tuần 1–2”.
4. Bước Nghĩ: có câu mở đầu gợi ý trong ô; **không** có ô “Em tự đặt một câu
   hỏi”.
5. Bước Nói: nhập 3 ô → bấm **Nộp bài** → sau khi thành công mới thấy khối
   **Nguyên lí của giáo viên**.
6. Sheet: dòng `Chế độ = N`, `Tuần = 1`, `Mức gợi ý đã mở = 2` (hoặc số mức
   đã mở), các cột N có nội dung, các cột `G - ...` trống.

### Case 3 — Chế độ N, tuần 3–4

1. Mở Tuần 3/4: bước Nghĩ **không** còn câu mở đầu; xuất hiện ô **Em tự đặt
   một câu hỏi** và bắt buộc khi nộp.
2. Gợi ý mở được tới **Mức 3**; thử gửi API `goi_y_muc: 3` cho tuần 1 phải
   nhận `400` (“Mức gợi ý không hợp lệ cho tuần 1”).
3. Tuần 4 – Chia sẻ: mỗi bản chọn **Văn bản** hoặc **Hình ảnh**; chọn ảnh →
   tự nén rồi tải lên, hiện ảnh xem trước; bỏ trống một bản thì nút **Nộp
   bài** bị khóa.
4. Sheet dòng tuần 4: cột `Bản 1 - Nội dung` hoặc `Bản 1 - Link ảnh` có giá
   trị; bấm link ảnh mở được ảnh; hai cột còn lại tương ứng.

### Case 4 — Bảo mật “Nguyên lí của giáo viên”

1. Đăng nhập học sinh N, mở DevTools → Network → `GET /api/me/content`: phản
   hồi **không** có `nguyen_li_giao_vien`.
2. Gõ thử đáp án trong JS bundle (`web/dist/assets/*.js`): không có nội dung
   nguyên lí của giáo viên (chỉ có tên trường trong mã quản trị).
3. Trước khi nộp, bấm mở khối nguyên lí không thấy gì; sau khi nộp thành
   công, phản hồi `POST /api/me/submissions` có `nguyenLiGiaoVien` và giao
   diện hiển thị.

### Case 5 — Kết quả Bài Test

Đã bỏ kiểm thử đồng bộ Sheet. Kết quả Bài Test kiểm tra theo checklist trong
`docs/TEST_VA_HOC_LIEU.md` (mục 6): sau khi nộp, vào **Quản trị → Kết quả Bài
Test** thấy lượt làm mới và chi tiết từng câu.

### Kiểm tra CSDL nhanh (Shell container `xoay-chieu-db-1`)

```sql
select c.ma, c.che_do, count(st.id) as so_hs
  from classes c left join students st on st.class_id = c.id
 group by c.id, c.ma, c.che_do order by c.ma;

select che_do, tuan, goi_y_muc, buoi,
       left(coalesce(truc_muc_tieu,''), 40) as muc_tieu
  from submissions order by nhan_luc desc limit 10;

select count(*) as so_luot_test from test_attempts;
```

## 7. Ghi chú thiết kế

- Chế độ lấy theo **lớp đã gán cho tài khoản** (mã lớp `classes.ma`), không
  bắt học sinh nhập lại mã lớp khi đăng nhập — phù hợp với xác thực hiện có và
  tránh việc học sinh tự chọn chế độ.
- Trang chế độ N giới hạn đúng 4 bước Thử → Nghĩ → Nói → Chia sẻ theo yêu cầu;
  nội dung thư mở tuần vẫn hiển thị ở bước Thử. Chế độ G giữ nguyên toàn bộ
  9–11 bước như cũ.
- Từ 16/12/2026, bài nộp và kết quả Bài Test chỉ lưu trong PostgreSQL; không
  còn gửi dữ liệu sang Google Sheet/Apps Script.
