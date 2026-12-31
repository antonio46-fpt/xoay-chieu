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

- Trang chủ `index.html` có mục **“Học liệu mở”** (10 thẻ học liệu tương tác). Menu “Phân hệ” và chân trang của các trang dùng `js/common.js` cũng có nhóm “Học liệu mở”; danh sách khai báo một lần trong `HOC_LIEU` ở `js/common.js` (bản tiếng Anh ở `js/ngon-ngu.js`).
- `phong-tranh-3d/` — phòng tranh 3D tương tác “Em nghĩ gì về tranh danh hoạ?” (three.js đóng gói sẵn, 18 kiệt tác hội hoạ, đi lại bằng WASD/mũi tên hoặc cần gạt trên điện thoại, tham quan tự động, danh sách tranh 2D dự phòng khi không có WebGL, ô viết lưu trên máy). Mở trực tiếp từ trang chủ, Agility Debate, Agility Teacher và nút “Phòng tranh 3D” trong gói phiếu tranh. Phòng tranh cũng được đóng gói trong ứng dụng Nhật ký tại `web/public/phong-tranh-3d/` (kèm `web/public/js/dinh-danh-hs.js` và `web/public/assets/img/favicon.png`) để mở từ tab “Học liệu nhật ký”; khi sửa phòng tranh cần cập nhật cả hai bản.
- `hoc-lieu-viet-thu-upu/` — học liệu tương tác “Viết thư, xoay chiều” theo 41 chủ đề viết thư quốc tế UPU: trang mở đầu, danh mục có lọc/tìm, 41 trang chủ đề (viết bản 1, gợi ý, đọc và góp ý thư đoạt giải cùng năm, nhiệm vụ xoay chiều, bản 2), gợi ý chung về viết thư, gợi ý cho giáo viên (`#/giao-vien`) và mục “Đọc và góp ý thư đoạt giải” (`#/thu-giai`, lọc quốc tế / quốc gia). Chạy độc lập, lưu bài trong localStorage khóa `xc_viet_thu_upu_v1`, không cần mạng.
- Song ngữ Việt / Anh cho **phần khung giao diện và trang chủ**: `js/ngon-ngu.js` (nạp sau `data/noi-dung.js`, trước `js/common.js`; các trang dùng `js/common.js` đều đã gắn). Nút **🌐 English / 🌐 Tiếng Việt** nằm trên header (màn hình nhỏ: ở đầu menu ☰); lựa chọn lưu trong localStorage khóa `xc-ngon-ngu`. Các trang học liệu tĩnh (Tia Sáng, Góc nhìn, Trạm tranh biện, Đọc đề Cao khảo, Đối thoại với nhà tư tưởng, Đối thoại với tác phẩm kinh điển, Xưởng chuyển thể văn học, Tranh danh hoạ) vẫn là tiếng Việt.
- `hoc-lieu-cao-khao.html` — học liệu tương tác “Đọc đề Cao khảo”: sáu phần tự học về đề Ngữ văn Cao khảo Trung Quốc, kho 44 đề Viết 2000–2026 (lọc theo nhóm chủ đề, tìm kiếm) và tám đề thử sức lập dàn ý. Trước 21/01/2027 trang chỉ mở đầy đủ bằng đường dẫn `?lop=tn` (lớp thực nghiệm 10A4); giữ nguyên `MO_TU_NGAY` trong tệp khi chưa hết đợt đo. Bài viết và tiến độ lưu trên trình duyệt (localStorage), không gửi đi đâu; không cần Netlify.
- `tranh-danh-hoa-tuong-tac/` — phiếu tương tác “Em nghĩ gì về tranh danh hoạ?” (18 kiệt tác hội hoạ, ô viết lưu trên máy, phóng to tranh, tải bài `.txt`, in). Mở từ nút “Mở phiếu tương tác” ở thẻ `tranh-danh-hoa` trong Agility Everyday (`data/noi-dung.js`, `js/an-pham.js`) và từ liên kết ở Agility Teacher. Gói chạy độc lập, không cần mạng.
- `truyen-tranh-tuong-tac/` — gói truyện tranh tương tác 4 bộ (đọc rẽ nhánh tại các Điểm Xoay Chiều, theo dõi tiến độ đèn lồng cục bộ). Trang `truyen-tranh.html` đọc danh mục từ `truyen-tranh-tuong-tac/data/catalog.js`; khi thêm bộ mới chỉ cần cập nhật catalog và các tệp trong thư mục này.
- `doi-thoai-triet-gia.html` — học liệu tương tác “Đối thoại với nhà tư tưởng”: bảy bàn tròn, mỗi bàn một câu hỏi lấy từ đề Viết Cao khảo với ba nhà tư tưởng phương Đông – phương Tây – Việt Nam; có phần “Trích cho đúng” và “Tự lập bàn tròn”. Trước 21/01/2027 trang chỉ mở đầy đủ bằng `?lop=tn`; liên kết qua lại với Trạm tranh biện giữ nguyên `?lop=tn`. Bài viết và tiến độ lưu trên trình duyệt (localStorage), không gửi đi đâu.
- `doi-thoai-tac-pham-kinh-dien.html` — học liệu tương tác “Đối thoại với tác phẩm kinh điển”: 15 phòng (10 phim, 5 văn học), lọc theo Văn học / Phim, ba nhân vật mỗi phòng, phần “Trích cho đúng” và liên kết “ghé bàn tròn” sang `doi-thoai-triet-gia.html#ban-N`. Trước 21/01/2027 mở đầy đủ bằng `?lop=tn`; giữ nguyên `QLOP` khi bấm sang trang Đối thoại với nhà tư tưởng / Đọc đề Cao khảo. Bài viết lưu trên máy (localStorage).
- `xuong-chuyen-the-van-hoc.html` — “Xưởng chuyển thể văn học”: trang tự chứa với giao diện riêng, 10 thẻ nhiệm vụ (5 chuyển thể, 5 kết thúc mới), mật lệnh mở sau khi viết bản 1 và phần Nghĩ, gợi ý ba mức, sao chép / tải nhật ký `.txt`; không có khoá theo ngày. Bài làm lưu trên máy.
- `tram-tranh-bien-ngu-van.html` — 13 trạm tranh biện Ngữ văn tương tác, vào từ Agility Debate › Trạm tranh. Trước 14/01/2027 trang mở bằng `?lop=tn` (đường dẫn cũ `?lop=b` vẫn mở được); từ mỗi trạm có liên kết “ghé bàn tròn” sang `doi-thoai-triet-gia.html#ban-N`, giữ nguyên `?lop=tn`. Bài nháp tự lưu trong localStorage (`xc-tb-<số trạm>-<trường>`); khi học sinh bấm “Gửi bài cho cô”, trang POST JSON về API của hệ thống Xoay Chiều `https://xoaychieu.agility.ink/api/hoc-lieu/tram-tranh-bien` (`CACH_GUI = "may-chu"`). Bài được lưu trong bảng `tram_tranh_bien_bai` (PostgreSQL) và giáo viên xem/xuất CSV ở `https://xoaychieu.agility.ink/admin/tram-tranh-bien`. Không dùng Netlify/Google Form. Phiếu đổi/giữ ý ở `the-tram.html` gửi về cùng API qua `js/gui-the-tram.js` (loại `the`). Các ô phản tư “Trạm tranh” và học liệu tương tác khác vẫn chỉ lưu trên máy.
- `phieu-15-cau.html` — phiếu khảo sát 15 câu cho hai lần đo trước/sau. Kết quả hiện ngay sau khi hoàn thành và lưu trên trình duyệt của máy (khóa `xc-phieu15-kq`), không gửi đi đâu; trang Agility Test đọc lại dữ liệu này để hiện bảng kết quả và xuất CSV. `ghep-phieu-truoc-sau.html` là công cụ ghép CSV dành cho giáo viên.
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
