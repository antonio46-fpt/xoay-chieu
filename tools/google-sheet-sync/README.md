# Đồng bộ bài nộp về Google Sheet

Mỗi lần học sinh nộp bài Nhật ký 4 tuần (cả chế độ **N** lẫn **G**), máy chủ
ghi một dòng vào bảng `sheet_outbox` cùng giao dịch với bài nộp, rồi một vòng
lặp nền gửi từng dòng tới Apps Script Web App. Apps Script dùng `LockService`
và kiểm cột **ID nộp** để append an toàn, không ghi đè và không ghi trùng khi
thử lại.

Kết quả **Module Test** đi theo cơ chế riêng (`test_sheet_outbox`), gửi kèm
`tab` để ghi vào tab riêng (mặc định `BaiTest`). Không gửi `tab` (Nhật ký) thì
Apps Script giữ nguyên tab mặc định `SHEET_NAME` như trước — luồng cũ không bị
ảnh hưởng.

## 1. Tạo Google Sheet

- Tạo một Google Sheet mới. Không cần kẻ tiêu đề — lần ghi đầu tiên sẽ tự tạo
  hàng tiêu đề và đóng băng hàng 1.
- Lấy **ID** của Sheet (dãy ký tự giữa `/d/` và `/edit` trong URL).

## 2. Cài Apps Script

1. Mở <https://script.google.com> → **Dự án mới**.
2. Xoá nội dung mặc định, dán toàn bộ nội dung tệp `Code.gs` cùng thư mục.
3. **Cài đặt dự án → Thuộc tính script → Thêm thuộc tính**:
   - `SYNC_SECRET` — một chuỗi bí mật dài (ví dụ 32+ ký tự ngẫu nhiên).
   - `SHEET_ID` — ID của Google Sheet ở bước 1.
   - `SHEET_NAME` — tên tab Nhật ký 4 tuần, mặc định `BaiNop` (tuỳ chọn).
   - Không cần đặt trước tab Test: máy chủ gửi `tab` riêng (`BaiTest`), Apps Script tự tạo tab và hàng tiêu đề khi dòng đầu tiên tới.
4. **Triển khai → Triển khai mới → Loại: Ứng dụng web**:
   - Thực thi với tư cách: **Tôi**
   - Ai có quyền truy cập: **Bất kỳ ai**
5. Chép URL kết thúc bằng `/exec`.

## 3. Cấu hình máy chủ

Thêm vào `.env` (hoặc biến môi trường của Arcane / compose):

```env
PUBLIC_APP_URL=https://xoaychieu.ducdz.top
SHEET_SYNC_URL=https://script.google.com/macros/s/<...>/exec
SHEET_SYNC_SECRET=<đúng chuỗi SYNC_SECRET ở bước 2>
SHEET_TEST_TAB=BaiTest
```

- `PUBLIC_APP_URL` dùng để tạo link ảnh Bản 1/Bản 2 trong cột “Link ảnh”.
- `SHEET_TEST_TAB` là tên tab kết quả Bài Test (mặc định `BaiTest`).
- **Quan trọng:** nếu bạn đã triển khai Apps Script kiểu cũ, hãy dán lại
  `Code.gs` mới (hỗ trợ `tab` và cột “ID bài làm”) rồi tạo **Phiên bản triển
  khai mới** cho cùng Web App (hoặc triển khai lại). Code mới tương thích ngược:
  không có `tab` thì ghi vào tab `SHEET_NAME` như cũ.
- Nếu `SHEET_SYNC_URL` để trống, bài nộp/bài test vẫn được ghi vào outbox và
  không mất dữ liệu; khi cấu hình xong, worker tự gửi bù mọi dòng còn chờ.
- Sau khi đổi `.env` trên Arcane, khởi động lại service `api`.

## 4. Kiểm tra

- Nộp thử một bài trên web, rồi mở Google Sheet xem có thêm đúng một dòng.
- Trong trang quản trị có API (dùng cookie phiên quản trị):

  ```bash
  curl -s https://xoaychieu.ducdz.top/api/admin/sheet-sync
  # {"daCauHinh":true,"cho":0,"daGui":3,"loi":0,
  #  "sheetTestTab":"BaiTest","testCho":0,"testDaGui":5,"testLoi":0}
  ```

- Nộp thử một bài Test → kiểm tra tab `BaiTest` có thêm một dòng, cột
  **ID bài làm** là khoá chống trùng.

- Nếu `loi > 0`: kiểm tra `SHEET_SYNC_URL`/`SHEET_SYNC_SECRET`, quyền triển
  khai Web App (phải là “Bất kỳ ai”), rồi gọi thử:

  ```bash
  curl -s -X POST https://xoaychieu.ducdz.top/api/admin/sheet-sync/retry
  ```

## Cấu trúc cột

Thứ tự cột do `server/src/sheet/columns.ts` quyết định (hàm
`TIEU_DE_COT_SHEET`). Học sinh chỉ được định danh bằng **Mã tự tạo**
(`students.ma`), **không có cột họ tên**. Các cột chính:

| Nhóm | Cột |
|---|---|
| Chung | Mã tự tạo, Lớp, Chế độ, Tuần, Buổi, Thời gian (giờ Việt Nam) |
| Thẻ trục | Mục tiêu, Trở ngại, Kế hoạch “Nếu... thì em sẽ...” |
| Đổi cách làm | Có/Không, Cách mới có giúp đạt mục tiêu không?, Lý do |
| Thử | Em đã thử gì?, **Mức gợi ý đã mở** (0–3) |
| Nghĩ | Vấp ở đâu, Vì sao, Vì sao (ghi chú), Lần sau “Nếu... thì em sẽ...”, Em tự đặt một câu hỏi |
| Nói | Giống nhau ở đâu?, Nguyên lí là gì?, Dùng được ở đâu khác? |
| Chia sẻ | Câu em hỏi bạn, Góp ý em nhận được, Em đã sửa chỗ nào |
| Tuần 4 | Bản 1 – Nội dung, Bản 1 – Link ảnh, Bản 2 – Nội dung, Bản 2 – Link ảnh |
| Chế độ G | G – Nghi 1/2/3, Nối, Dạng sản phẩm, Sản phẩm, Chia sẻ, Tự đánh giá, Phe, Đổi hay giữ, Kiểm soát, Ngoài kiểm soát, Bắt đầu, Thời lượng |
| Chống trùng | ID nộp (cột cuối — Apps Script dùng để bỏ qua dòng đã ghi) |

Thứ tự cột cố định; nếu thay đổi mã nguồn phải tạo tab mới (Apps Script sẽ
báo lỗi khi hàng tiêu đề không khớp để tránh ghi lệch cột).

### Tab kết quả Bài Test (mặc định `BaiTest`)

Thứ tự cột do `server/src/sheet/testColumns.ts` quyết định; mỗi lần học sinh
nộp bài test là một dòng mới:

| Cột |
|---|
| Mã tự tạo |
| Lớp |
| Tên bài test |
| Điểm số (dạng đúng/tổng, ví dụ 3/4) |
| Số câu đúng |
| Tổng số câu |
| Thời gian nộp (giờ Việt Nam) |
| Thời gian làm (giây) |
| ID bài làm (khoá chống ghi trùng; cột cuối) |

Không có cột họ tên. Tab này tự được tạo cùng hàng tiêu đề ngay lần ghi đầu
tiên; đổi tên tab bằng biến môi trường `SHEET_TEST_TAB` trên máy chủ.
