# Nâng cấp đợt thực nghiệm mới — phân luồng N/G, trường nhập liệu mới, đồng bộ Google Sheet

Tài liệu kỹ thuật cho thay đổi ngày 14/12/2026. Nguyên tắc giữ nguyên: **không
thu thập họ tên**, mọi định danh dùng **Mã tự tạo** (`students.ma`), bài nộp
bất biến, chế độ G giữ nguyên giao diện cũ.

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
| `sheet_outbox` | Hàng đợi đồng bộ Sheet: `submission_id` (PK), `trang_thai` (`cho`/`da_gui`/`loi`), `so_lan_thu`, `loi`, `tao_luc`, `gui_luc`, `thu_sau`. Một dòng cho mỗi bài nộp. |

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

## 4. Đồng bộ Google Sheet (cả N và G)

- Mỗi bài nộp tạo một dòng `sheet_outbox` trong **cùng giao dịch** với bài nộp.
- Sau khi trả lời học sinh, worker gửi ngay; ngoài ra quét mỗi 5 giây. Lỗi
  Sheet không ảnh hưởng việc nộp bài; thử lại theo backoff, tối đa 20 lần rồi
  chuyển `loi`.
- Apps Script dùng `LockService` và kiểm cột **ID nộp** để append tuần tự,
  không ghi đè, không ghi trùng khi thử lại; ô bắt đầu bằng `= + - @` được ghi
  thành văn bản thuần để chặn chèn công thức. Xem `tools/google-sheet-sync/`.
- Biến môi trường máy chủ (đã thêm vào `compose.yaml` và `.env.example`):
  - `SHEET_SYNC_URL` — URL `/exec` của Apps Script Web App.
  - `SHEET_SYNC_SECRET` — khớp `SYNC_SECRET` trong Script Properties.
  - `PUBLIC_APP_URL` — gốc URL công khai để tạo link ảnh; nếu trống lấy
    origin đầu tiên của `CORS_ORIGIN` (trên Arcane là `APP_ORIGIN`).
- Link ảnh trong Sheet dạng
  `PUBLIC_APP_URL/api/tai-lieu/<uploadId>?k=<hmac>` (không cần đăng nhập, có
  chữ ký HMAC; không đoán được nếu thiếu chữ ký).
- API quản trị: `GET /api/admin/sheet-sync` (đếm `cho/da_gui/loi`),
  `POST /api/admin/sheet-sync/retry` (đưa các dòng `loi` về hàng đợi).

### Thứ tự cột trên mỗi dòng (cố định)

1. Mã tự tạo · 2. Lớp · 3. Chế độ · 4. Tuần · 5. Buổi · 6. Thời gian (giờ Việt Nam)
7. Thẻ trục - Mục tiêu · 8. Thẻ trục - Trở ngại · 9. Thẻ trục - Kế hoạch Nếu... thì em sẽ...
10. Đổi cách làm · 11. Đổi cách làm - Cách mới có giúp đạt mục tiêu không? · 12. Đổi cách làm - Lý do
13. Thử - Em đã thử gì? · 14. Nghĩ - Vấp ở đâu · 15. Nghĩ - Vì sao · 16. Nghĩ - Vì sao (ghi chú)
17. Nghĩ - Lần sau Nếu... thì em sẽ... · 18. Em tự đặt một câu hỏi
19. Nói - Giống nhau ở đâu? · 20. Nói - Nguyên lí là gì? · 21. Nói - Dùng được ở đâu khác?
22. Chia sẻ - Câu em hỏi bạn · 23. Chia sẻ - Góp ý em nhận được · 24. Chia sẻ - Em đã sửa chỗ nào
25. Bản 1 - Nội dung · 26. Bản 1 - Link ảnh · 27. Bản 2 - Nội dung · 28. Bản 2 - Link ảnh
29. Mức gợi ý đã mở (0–3)
30–43. Các cột luồng gốc: G - Nghi 1/2/3, G - Nối, G - Dạng sản phẩm, G - Sản phẩm, G - Chia sẻ, G - Tự đánh giá, G - Phe, G - Đổi hay giữ, G - Kiểm soát, G - Ngoài kiểm soát, G - Bắt đầu, G - Thời lượng (giây)
44. ID nộp (chống ghi trùng; không hiển thị cho học sinh)

“Thời gian” định dạng `DD/MM/YYYY HH:mm:ss` giờ Việt Nam (UTC+7), sinh từ
`submissions.nhan_luc`. “Buổi” hiện bằng số tuần (client gửi `buoi`, máy chủ
mặc định `String(tuan)`). Không có cột họ tên.

## 5. API mới / thay đổi

| API | Ghi chú |
|---|---|
| `POST /api/me/submissions` | Nhận thêm trường N; validate theo chế độ lớp; phản hồi N có `nguyenLiGiaoVien` (chỉ sau khi nộp) |
| `GET /api/me/submissions/:id` | Trả thêm cột N; kèm `nguyenLiGiaoVien` nếu bài là chế độ N (học sinh đã nộp) |
| `POST /api/me/uploads` | Upload ảnh base64 đã nén (JPEG/PNG/WebP ≤ 2 MB) |
| `GET /api/me/uploads/:id` | Học sinh xem ảnh của chính mình |
| `GET /api/tai-lieu/:id?k=` | Link công khai có chữ ký (dùng trong Sheet) |
| `PATCH /api/admin/classes/:id/mode` | Đặt `cheDo` N/G cho lớp, ghi audit `class.mode` |
| `GET /api/admin/sheet-sync` | Đếm dòng chờ / đã gửi / lỗi |
| `POST /api/admin/sheet-sync/retry` | Đưa dòng lỗi về hàng đợi |
| `GET /api/admin/content` / `PUT /api/admin/content/:tuan` | Nhận/lưu thêm `goi_y_muc`, `nguyen_li_giao_vien` |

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

### Case 5 — Đồng bộ Sheet & chống trùng

1. Cấu hình `SHEET_SYNC_URL`, `SHEET_SYNC_SECRET`, `PUBLIC_APP_URL` (xem
   `tools/google-sheet-sync/README.md`), khởi động lại API.
2. Nộp một bài → Sheet xuất hiện đúng một dòng; tiêu đề tự tạo ở hàng 1.
3. Gửi lại cùng `id` bài nộp (retry mạng) → không thêm dòng mới.
4. Cho 2–3 tài khoản nộp gần như cùng lúc → mỗi bài một dòng, không ghi đè.
5. Kiểm tra hàng đợi: `GET /api/admin/sheet-sync` → `daCauHinh: true`, `cho:
   0`, `daGui` tăng; nếu `loi > 0` thì `POST /api/admin/sheet-sync/retry`.
6. Khi chưa cấu hình Sheet: bài nộp vẫn thành công, `sheet_outbox` có dòng
   `cho`; cấu hình xong worker tự gửi bù.

### Kiểm tra CSDL nhanh (Shell container `xoay-chieu-db-1`)

```sql
select c.ma, c.che_do, count(st.id) as so_hs
  from classes c left join students st on st.class_id = c.id
 group by c.id, c.ma, c.che_do order by c.ma;

select che_do, tuan, goi_y_muc, buoi,
       left(coalesce(truc_muc_tieu,''), 40) as muc_tieu
  from submissions order by nhan_luc desc limit 10;

select trang_thai, count(*) from sheet_outbox group by trang_thai;
```

## 7. Ghi chú thiết kế

- Chế độ lấy theo **lớp đã gán cho tài khoản** (mã lớp `classes.ma`), không
  bắt học sinh nhập lại mã lớp khi đăng nhập — phù hợp với xác thực hiện có và
  tránh việc học sinh tự chọn chế độ.
- Trang chế độ N giới hạn đúng 4 bước Thử → Nghĩ → Nói → Chia sẻ theo yêu cầu;
  nội dung thư mở tuần vẫn hiển thị ở bước Thử. Chế độ G giữ nguyên toàn bộ
  9–11 bước như cũ.
- Hàng đợi Sheet nằm trong CSDL nên không mất khi container khởi động lại;
  khóa chống ghi trùng là cột cuối “ID nộp”.
- Link ảnh trong Sheet dùng chữ ký HMAC nên mở được mà không cần đăng nhập;
  đổi `COOKIE_SECRET` sẽ làm các link cũ trong Sheet hết hiệu lực.
