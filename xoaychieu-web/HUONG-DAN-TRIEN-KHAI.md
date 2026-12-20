# HƯỚNG DẪN TRIỂN KHAI XOAY CHIỀU 4.0 – AGILITY LAB
*(Dành cho giáo viên – không cần biết lập trình)*

> **Bản phát hành Xoay Chiều 4.0.0 (17/12/2026).** Website này là **Admin & Survey v5.1 / CSV** — một project tĩnh riêng trong monorepo, nằm ở thư mục `xoaychieu-web/`. Phiên bản phần mềm là 4.0.0; phiếu khảo sát vẫn là **Bản 5.1** và không thay đổi câu hỏi/cấu trúc tính điểm. Giao diện Admin, Research và Directory Feed đã được thiết kế lại; các cột CSV, cơ chế nhúng cấu hình và luồng gửi phiếu Google Form/Apps Script được giữ nguyên.

## Cấu trúc Agility Lab: 9 không gian khám phá

| Phân hệ | Tên tiếng Việt | Địa chỉ | Địa chỉ ngắn |
|---|---|---|---|
| Agility Test | Khảo sát & khám phá năng lực | `#/khao-sat` | `#/test` |
| Agility Journal | Nhật ký phản tư & hành trình 4 tuần | `#/nhat-ky` | `#/journal` |
| Agility Challenge | Thử thách tình huống | `#/challenge` | – |
| Agility Comics | Truyện tranh Lật đổ ông vua Lối Mòn | `#/truyen` | `#/comics` |
| Agility Cinema | Rạp phim hoạt hình | `#/phim` | `#/cinema` |
| Agility Debate | Thẻ trạm & tranh biện đổi phe | `#/the-tram` | `#/debate` |
| Agility Everyday | Lịch, vở & ấn phẩm hằng ngày | `#/an-pham` | `#/everyday` |
| Agility Research | Nghiên cứu & minh chứng khoa học | `#/ket-qua` | `#/research` |
| Agility Teacher | Không gian giáo viên | `#/giao-vien` | `#/teacher` |

- **Chương trình can thiệp 4 tuần** chỉ nằm trong **Agility Journal** (mục *Hành trình 4 tuần*). Địa chỉ cũ `#/hanh-trinh` tự chuyển vào đó.
- Các phân hệ khác mở tự do, không theo tuần, không khóa học liệu.
- **Agility Research** chia 2 phần tách biệt: **(A)** nghiên cứu can thiệp 4 tuần; **(B)** chỉ số hệ sinh thái Agility Lab (nhập ở *Quản trị → Kết quả nghiên cứu → Hệ sinh thái*).
- Nút **“▶ Trải nghiệm ngay”** ở trang chủ mở lộ trình 10 điểm dừng cho khách tham quan và Ban giám khảo. Sửa lời hướng dẫn ở *Quản trị → Nội dung website → Lộ trình Trải nghiệm ngay*.
- Tên, mô tả, màu, biểu tượng của 9 phân hệ sửa ở *Quản trị → Nội dung website → 9 phân hệ* (không đổi ô “Địa chỉ trang”).
- Sau khi cập nhật lớn, trình duyệt có thể còn giữ bản cũ: tải lại trang 1–2 lần (phiên bản bộ nhớ đệm đã nâng lên `xoaychieu-v4.1`).

---

## 0. Website gồm những gì?

```
xoaychieu-web/
├── index.html               ← Trang web chính (không cần sửa)
├── admin.html               ← Trang quản trị: sửa nội dung bằng biểu mẫu
├── data/                    ← ★ NỘI DUNG – chỉ cần sửa trong thư mục này
│   ├── config.js            ← Đường dẫn Nhật ký, Fanpage, địa chỉ nhận phiếu khảo sát
│   ├── content.js           ← Truyện, phim, thẻ trạm, hành trình, ấn phẩm, tài liệu GV, lan tỏa
│   ├── challenge.js         ← Các tình huống trò chơi
│   ├── survey.js            ← Phiếu khảo sát (CHỜ NHÓM DÁN NGUYÊN VĂN)
│   ├── results.js           ← Số liệu nghiên cứu THẬT (đang để trống)
│   └── results-demo.js      ← Dữ liệu MINH HỌA (không phải kết quả, chỉ để trình diễn)
├── media/                   ← ★ Chép ảnh, PDF, video thật vào đây
│   ├── truyen/  phim/  an-pham/  tai-lieu/  hoat-dong/
├── apps-script/Code.gs      ← Máy nhận phiếu khảo sát (dùng ở Bước 6, không bắt buộc)
├── assets/                  ← Giao diện và mã nguồn (không cần sửa)
└── sw.js, manifest…         ← Chạy ngoại tuyến, cài lên điện thoại như ứng dụng
```

**Nguyên tắc vàng:** chỉ sửa trong `data/` và `media/`. Không cần mở thư mục `assets/`.

---

## 1. Xem thử website ngay trên máy tính (không cần Internet)

1. Giải nén tệp `xoaychieu-web.zip`.
2. Mở thư mục `xoaychieu-web`, nhấp đúp vào **`index.html`**.
3. Website mở bằng Chrome/Edge. Tất cả phân hệ hoạt động, trừ những thứ cần Internet: Nhật ký (Google), video YouTube, Fanpage.

> Đây cũng là **phương án trình diễn khi mạng yếu**: chép thư mục vào USB, đến nơi thi mở `index.html`.

---

## 2. Đưa website lên Internet MIỄN PHÍ bằng Netlify (khuyên dùng – khoảng 10 phút)

1. Vào **https://app.netlify.com/signup** → đăng ký bằng email hoặc tài khoản Google (miễn phí).
2. Sau khi đăng nhập, vào **https://app.netlify.com/drop**.
3. **Kéo cả thư mục `xoaychieu-web`** (thư mục đã giải nén, không phải tệp zip) thả vào ô có chữ *“Drag and drop your project folder here”*.
4. Chờ 10–30 giây → Netlify cấp một địa chỉ dạng `https://ten-ngau-nhien.netlify.app`. Website đã lên mạng!
5. Đổi tên cho dễ nhớ: **Site configuration → Change site name** → gõ ví dụ `xoaychieu-langson` → địa chỉ thành `https://xoaychieu-langson.netlify.app`.

### Cập nhật website về sau
- Sửa tệp trong `data/` hoặc thêm ảnh vào `media/` trên máy tính.
- Vào trang quản lý site trên Netlify → tab **Deploys** → kéo thả lại **cả thư mục** vào ô *“Need to update your site? Drag and drop your site output folder here”*.
- Địa chỉ website giữ nguyên.

> **Phân quyền thực tế:** chỉ người đăng nhập tài khoản Netlify (quản trị viên) mới thay đổi được website. Học sinh và khách chỉ xem.

### Phương án dự phòng: GitHub Pages (cũng miễn phí)
Tạo tài khoản github.com → *New repository* (Public) → *uploading an existing file* → kéo toàn bộ nội dung thư mục vào → *Commit* → **Settings → Pages → Branch: main → Save**. Sau 1–2 phút có địa chỉ `https://tên-tài-khoản.github.io/tên-kho/`.

---

## 3. Sửa nội dung bằng trang quản trị (không cần mở mã)

1. Mở `admin.html` (trên máy, hoặc `https://địa-chỉ-web/admin.html`).
2. Chọn mục bên trái (ví dụ *Nội dung website → Các tập truyện*).
3. Sửa trong ô; dùng **+ Thêm mục**, **⧉** (nhân bản), **✕** (xóa), **↑ ↓** (sắp xếp).
4. Bấm **💾 Lưu nháp** → **👁 Xem trước** để kiểm tra (chỉ máy của thầy/cô thấy, có dải vàng “Đang xem bản nháp”).
5. Hài lòng thì bấm **⬇ Tải tệp cấu hình** → được tệp (ví dụ `content.js`) → **chép đè** vào thư mục `data/` → đăng lại lên Netlify (Bước 2).

> Thanh công cụ đầu trang quản trị gom nhóm **Xuất bản / dữ liệu** (Tải tệp cấu hình, Xuất CSV phiếu) và **Làm việc** (Lưu nháp, Xem trước, Bỏ nháp). Nút **Xuất CSV phiếu** tải các phiếu đang có trong *Kết quả nghiên cứu* theo đúng cột `code, round, group, cls, q1…q16`; muốn CSV chi tiết kèm điểm thành tố hoặc CSV tổng hợp, mở dashboard Survey v5.1 từ nút **Mở Survey dashboard**.

> Mỗi mục có nhãn **“Là nội dung mẫu”**: khi đã thay bằng sản phẩm thật, bỏ dấu chọn để nhãn “Bản mẫu” biến mất.

---

## 4. Bổ sung sản phẩm thật

| Sản phẩm | Chép tệp vào | Khai báo trong trang quản trị |
|---|---|---|
| **Truyện tranh (ảnh từng trang)** | `media/truyen/tap1-trang-01.jpg, tap1-trang-02.jpg…` | Các tập truyện → *Ảnh từng trang* (bấm “📁 Chọn nhiều tệp”), *Ảnh bìa* |
| **Truyện tranh (PDF)** | `media/truyen/tap1.pdf` | *Tệp PDF* (để trống ô ảnh từng trang → web hiển thị PDF) |
| **Phim MP4** | `media/phim/tap-1.mp4` (nên nén < 50 MB) | Rạp phim → *Video* |
| **Phim YouTube** | – | Rạp phim → *Video*: dán `https://youtu.be/...` |
| **Lịch, vở, móc khóa…** | `media/an-pham/lich-2027.pdf`, ảnh xem trước | Ấn phẩm → *Tệp PDF*, *Ảnh xem trước*. Mã QR **tự tạo** khi có PDF và web đã lên mạng |
| **Tài liệu giáo viên** | `media/tai-lieu/ke-hoach-4-tuan.pdf` (hoặc .docx) | Tài liệu giáo viên → *Tệp tải về* |
| **Ảnh hoạt động** | `media/hoat-dong/ra-mat.jpg` | Lan tỏa → Hoạt động → *Ảnh* |
| **Thẻ trạm chính thức** | – | Thẻ trạm → sửa/thêm thẻ; bỏ chọn *Nhãn bộ thẻ mẫu* |
| **Fanpage** | – | Cấu hình chung → *Đường dẫn Fanpage Facebook* |

**Lời khuyên:** tên tệp viết **không dấu, không khoảng trắng** (ví dụ `tap-1-trang-01.jpg`). Ảnh nên nén < 500 KB/ảnh (dùng https://squoosh.app) để web tải nhanh.

---

## 5. Nhật ký phản tư (ứng dụng đã có)

- Website **chỉ liên kết** tới ứng dụng hiện có – không sao chép, không thay đổi dữ liệu, đăng nhập hay quyền truy cập.
- Nút **“Mở ứng dụng Nhật ký”** mở ở thẻ mới: cách ổn định nhất, nên dùng khi trình diễn.
- Nút **“Mở ngay trong trang”** là chế độ nhúng thử nghiệm. Trong quá trình xây dựng, máy chủ kiểm thử **không truy cập được** Google Apps Script nên chưa xác nhận được việc nhúng. Hãy bấm thử sau khi đăng web:
  - Nếu hiện bình thường → giữ nguyên.
  - Nếu khung trắng/báo lỗi (Google chặn nhúng, thường gặp khi có đăng nhập) → vào `data/config.js` đổi `allowEmbed: true` thành `allowEmbed: false` để ẩn nút. **Không cần sửa ứng dụng Nhật ký.**

---

## 6. Khảo sát năng lực linh hoạt (Agility Test) – ĐÃ TÍCH HỢP BẢN 5.1

### 6.1. Website đã có gì
- `data/survey.js` đã chứa **nguyên văn 16 câu Phần II “Cách bạn học hỏi”** của *Phiếu khảo sát dành cho học sinh – Bản 5.1*, lời dẫn, 5 nhãn Likert, câu 9 kiểm tra chú ý (đáp án: mức 2 “Hiếm khi”). Đã đối chiếu tự động 16/16 câu khớp với tệp Word.
- **Dữ liệu nghiên cứu vẫn đi qua Google Form của nhóm** (không tách dữ liệu sang nơi khác). Trang Agility Test có nút **📝 Mở phiếu khảo sát** dẫn tới link làm phiếu, và ô **tạo mã học sinh** (tính ngay trên máy, không lưu, không gửi đi).
- Phần **Tự khám phá 16 câu** trên web chỉ để học sinh tự soi mình: kết quả lưu trên máy đang dùng, **không gửi về nhóm, không dùng trong nghiên cứu**.

### 6.2. Đổi link Google Form
Trang quản trị → **Cấu hình chung → Link Google Form khảo sát** → dán **link gửi học sinh** (dạng `.../forms/d/e/.../viewform`).
⚠ **Không bao giờ** dán link chỉnh sửa Form (`.../forms/d/.../edit`), link Google Sheet, hay link chỉnh sửa Apps Script lên website.

### 6.3. Mã học sinh
Quy tắc trên web: 2 chữ cái đầu tên mẹ (không dấu) + ngày sinh 2 chữ số + “-” + chữ cái đầu tên đệm (không có thì ghi X). Ví dụ: mẹ tên *Đào*, sinh ngày 7, tên đệm *Thị* → `DA07-T`. **Nhóm kiểm tra lại cho đúng hướng dẫn trên phiếu**; nếu khác, báo để sửa.

### 6.4. Đưa số liệu vào dashboard
1. Mở Google Sheet câu trả lời → *Tệp → Tải xuống → .csv*.
2. **Thêm cột `Nhóm`** (ghi `TN` hoặc `ĐC` cho từng dòng) – Form hiện **chưa có câu hỏi nhóm**, thiếu cột này dashboard không tách được thực nghiệm/đối chứng.
3. Trang **Agility Research → 📂 Nhập tệp CSV** (xem riêng trên máy) hoặc trang quản trị → Kết quả nghiên cứu → Nhập CSV (để công bố).

Website tự nhận cột theo tiêu đề của Google Form: *Mã của bạn*, *Lần khảo sát*, *Lớp*, *Nhóm* và 16 câu (nhận theo nội dung câu). Phiếu sai câu 9 **hoặc** sai câu kiểm tra chú ý thứ hai của Form (“hãy chọn mức 4”) đều bị loại khỏi thống kê.

### 6.5. Phương án dự phòng (khi không dùng Google Form)
Để trống *Link Google Form* → trang Agility Test chuyển về phiếu làm ngay trên web; nơi nhận phiếu là Apps Script riêng (`apps-script/Code.gs`, trường *Địa chỉ nhận phiếu khảo sát*) hoặc lưu trên máy rồi xuất CSV.

---

## 7. Kết quả nghiên cứu (dashboard)

- Hiện tại dashboard hiển thị **DỮ LIỆU MINH HỌA** có dải cảnh báo sọc cam. **Không trích dẫn số liệu này.**
- Dashboard Survey v5.1 dùng giao diện data console: thẻ chỉ số tổng quan, hàng trạng thái nguồn, **Directory Feed** (Xem chi tiết / Xuất CSV từng phiếu / Sao chép JSON) và toolbar CSV. Các tệp CSV chi tiết, CSV tổng hợp vẫn giữ nguyên cấu trúc cột.
- **Xem nhanh số liệu thật (chỉ trên máy mình):** tải Sheet về dạng CSV (*Tệp → Tải xuống → .csv*) → trang Kết quả → **📂 Nhập tệp CSV**.
- **Công bố số liệu thật lên web:** trang quản trị → **Kết quả nghiên cứu** → *📂 Nhập CSV vào “Các phiếu”* → điền *Nguồn*, *Tỷ lệ hoàn thành nhiệm vụ*, *Minh chứng định tính* (đã ẩn danh) → tải `results.js` → chép vào `data/` → đăng lại.
- CSV có thể là tệp tải từ Google Sheet của Form (mục 6.4) hoặc dạng cột `code, round, group, cls, q1 … q16`.
- Dashboard chỉ tính **thống kê mô tả** (n, trung bình, độ lệch chuẩn), tự loại phiếu thiếu câu hoặc sai câu kiểm tra chú ý, ghép mã học sinh qua 3 lần đo, xuất CSV. **Không tính giá trị p** – kiểm định thống kê nhóm làm bằng SPSS/JASP/R.
- Điểm trò chơi Challenge **không** được đưa vào dashboard.

---

## 8. Chuẩn bị trình diễn khi Internet không ổn định

1. **Mở trước khi đi thi:** mở website có mạng một lần, bấm qua tất cả các mục → trình duyệt tự lưu bản ngoại tuyến. Khi mất mạng, website vẫn mở được (góc trên hiện chữ “Ngoại tuyến”).
2. **Cài như ứng dụng:** trên điện thoại Chrome → ⋮ → *Thêm vào màn hình chính*.
3. **USB dự phòng:** chép thư mục `xoaychieu-web` (kèm `media/`) vào USB → mở `index.html`.
4. **Video:** với phim quan trọng, dùng tệp MP4 trong `media/phim/` thay vì YouTube để chiếu được khi mất mạng (chạy từ USB).
5. Chụp sẵn ảnh màn hình ứng dụng Nhật ký phòng khi không có mạng.

Khi cập nhật nội dung lớn, mở `sw.js`, tăng số phiên bản (ví dụ `xoaychieu-v4` thành `xoaychieu-v5`) để máy người xem nhận bản mới ngay.

---

## 9. Bảo vệ thông tin học sinh – danh sách kiểm tra

- [ ] Không đăng họ tên + lớp + ảnh học sinh khi chưa có đồng ý của học sinh và phụ huynh.
- [ ] Minh chứng định tính chỉ ghi mã (VD: `HS-07`), đã lược bỏ chi tiết nhận dạng.
- [ ] Không đưa tệp CSV khảo sát thô (có mã học sinh) vào thư mục `media/`.
- [ ] Nhật ký phản tư vẫn nằm trong ứng dụng riêng có đăng nhập.
- [ ] Trước khi trình diễn trên máy dùng chung: trang Khảo sát → *Dành cho giáo viên* → xuất CSV rồi **Xóa dữ liệu trên máy**.

---

## 10. Những gì còn chờ nhóm cung cấp

| Hạng mục | Trạng thái hiện tại |
|---|---|
| Nguồn trích dẫn đầy đủ của thang đo (tên tác giả, tạp chí) | Đang ghi theo yêu cầu ban đầu – chưa xác minh |
| Câu hỏi nhóm TN/ĐC trên Form (hoặc cột Nhóm trong Sheet) | Chưa có |
| Số liệu khảo sát thật, tỷ lệ hoàn thành, minh chứng | Dùng dữ liệu minh họa có nhãn cảnh báo |
| Ảnh/PDF 4 tập truyện | Trang minh họa tạm có nhãn |
| Video phim hoạt hình | Màn hình “Phim đang được hoàn thiện” |
| Bộ thẻ trạm chính thức | Bộ 12 thẻ mẫu |
| PDF lịch, vở, sổ tay GV, tài liệu, rubric chính thức | Lịch 2027 tự vẽ; các mục khác “Sắp có” |
| Đường dẫn Fanpage, ảnh hoạt động | Chưa có |
| Tóm tắt truyện/phim, tình huống Challenge | Nội dung mẫu do website soạn – nhóm rà soát, sửa |
