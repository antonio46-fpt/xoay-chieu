# Xoay Chiều 4.0.0 — Admin &amp; Survey v5.1 / CSV

Website tĩnh đi kèm **Xoay Chiều – Agility Lab**: giới thiệu 9 không gian khám phá, cho học sinh làm khảo sát và cho nhóm nghiên cứu xem dữ liệu, quản trị nội dung. Không cần Node/Python để chạy; chỉ cần một web server tĩnh.

> **Hai số phiên bản khác nhau:** `4.0.0` là phiên bản phần mềm Xoay Chiều; **Bản 5.1** là phiên bản phiếu khảo sát (16 câu, 5 thành tố, 3 lần đo, câu kiểm tra chú ý số 9 = mức 2). Không đổi Bản 5.1 khi nâng cấp giao diện.

## Mở nhanh

- Trang công khai: `index.html`
- Quản trị & cấu hình: `admin.html`
- Dashboard Survey v5.1 / CSV: `index.html#/ket-qua`
- Khảo sát: `index.html#/khao-sat`

Chạy local:

```powershell
python -m http.server 8765 --bind 127.0.0.1
# http://127.0.0.1:8765/index.html
# http://127.0.0.1:8765/admin.html
```

Có thể mở trực tiếp `index.html` bằng trình duyệt; nên dùng server tĩnh khi kiểm tra service worker/GitHub Pages.

## Dữ liệu và các phần cần giữ nguyên

- `data/config.js` — `XC_CONFIG` (site, liên kết Google Form, endpoint Apps Script dự phòng).
- `data/content.js`, `data/challenge.js`, `data/survey.js` — nội dung và **Survey Bản 5.1**.
- `data/results.js` — số liệu thật (không chứa họ tên); `data/results-demo.js` — dữ liệu minh họa.
- `assets/js/core.js` — `XC.csv`, `XC.parseCSV`, lưu trữ cục bộ; `assets/js/dashboard.js` — chấm điểm, `XC.csvToResponses`, biểu đồ, directory feed.
- `assets/js/admin.js` — trình sửa cấu hình, nhúng cấu hình thành tệp JS, CSV import/export.
- `assets/js/survey.js` — phiếu, hàng đợi gửi, luồng Google Form/Apps Script.
- Cột CSV của các bộ xuất/import hiện có **không được đổi** (xem chi tiết trong [HƯỚNG DẪN BÀN GIAO](../docs/HUONG_DAN_BAN_GIAO_4.0.md)).
- Không đưa họ tên, mật khẩu, token hoặc Sheet thật vào repository.

## Giao diện 4.0.0

- Admin (`admin.html`) và Research (`#/ket-qua`) dùng KitPloit-style data console: telemetry cards, trạng thái nguồn, directory feed và toolbar CSV.
- CSS mới: `assets/css/data-console.css`; font số liệu: JetBrains Mono.
- Service worker dùng cache `xoaychieu-v4.1`; nhớ tăng số phiên bản khi phát hành tiếp theo.
- Tài liệu triển khai đầy đủ: [HUONG-DAN-TRIEN-KHAI.md](HUONG-DAN-TRIEN-KHAI.md).
- Lịch sử phát hành toàn hệ thống: [CHANGELOG.md](../CHANGELOG.md).
- Bàn giao kỹ thuật cho người/mô hình kế nhiệm: [docs/HUONG_DAN_BAN_GIAO_4.0.md](../docs/HUONG_DAN_BAN_GIAO_4.0.md).

## Triển khai

Website là thư mục tĩnh. Có thể kéo cả thư mục này lên Netlify Drop, GitHub Pages hoặc một web server tĩnh bất kỳ. Không cần build. Nếu triển khai cùng website công khai, giữ nguyên cấu trúc đường dẫn tương đối để service worker và các liên kết trong `data/` tiếp tục hoạt động.
