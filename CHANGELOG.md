# Changelog

Các thay đổi đáng kể của hệ thống Xoay Chiều. Định dạng theo [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/), phiên bản theo SemVer.

## [4.0.0] — 2026-12-17

Bản phát hành phần mềm, **không phải phiên bản phiếu khảo sát**. Phiếu khảo sát vẫn là **Bản 5.1** (16 câu, 5 thành tố, 3 lần đo, câu kiểm tra chú ý số 9 = mức 2). Bản công khai `https://xoaychieu.ducdz.top` vẫn là giao diện trước 4.0 tại thời điểm phát hành; cần deploy lại từ tag `v4.0.0`.

### Thêm mới

- **Private Progress 4.0** (`web/src/pages/TienBoPage.tsx`, `TienBoPage.css`): lưới 4 telemetry cards (tuần hoàn thành, lượt xoay chiều, lần đổi cách, trạng thái đồng bộ), status pill SYNCED/LOCAL MODE/ANONYMOUS LOG, directory feed nhật ký theo tuần, xem chi tiết, xuất CSV từng bản ghi, sao chép JSON, lọc theo tuần.
- **Giao diện N-mode** hoàn thiện từ các đợt trước (Thẻ trục, gợi ý tuần tự, nhật ký phản tư 3 dòng, cầu nối 3 nhịp, Advisory card, nháp tuần 4) được đưa vào bản phát hành này.
- **Giao diện tối mới cho app tĩnh di sản** (`src/style.css`, `src/app.js`, `src/shell.html`, build lại `dist/` và `apps-script/Index.html`).
- **Website Admin & Survey v5.1 / CSV** được đưa vào monorepo tại `xoaychieu-web/`:
  - Admin & Cấu hình (`admin.html`, `admin.js`) có telemetry cards, status pills và toolbar nhóm **Xuất bản / Dữ liệu** + **Làm việc**.
  - Dashboard Survey v5.1 tại `#/ket-qua` có telemetry cards, nguồn dữ liệu, Directory Feed và dark data console.
  - Nút **Xuất CSV phiếu** trong Admin dùng đúng cột import `code, round, group, cls, q1…q16`.
- **Migration mới** `db/migrations/0006_release_4_0.sql` đồng bộ `settings.phien_ban_app = "4.0.0"`.
- Tài liệu bàn giao 4.0: [docs/HUONG_DAN_BAN_GIAO_4.0.md](docs/HUONG_DAN_BAN_GIAO_4.0.md), [AGENTS.md](AGENTS.md), [CHANGELOG.md](CHANGELOG.md).
- Website có tài liệu riêng: [xoaychieu-web/README.md](xoaychieu-web/README.md) và [HUONG-DAN-TRIEN-KHAI.md](xoaychieu-web/HUONG-DAN-TRIEN-KHAI.md).

### Thay đổi

- Đồng bộ phiên bản phần mềm lên **4.0.0** cho root/server/web packages, `src/config.js`, `apps-script/Code.gs`, payload `phien_ban_app` của hai trang làm bài, build tĩnh, tài liệu và release.
- Font bổ sung **JetBrains Mono** cho số liệu/nhãn dữ liệu trong app web, website Admin & Survey và bộ tĩnh.
- Website tĩnh dùng `data-console.css`; service worker nâng cache lên `xoaychieu-v4` và thêm CSS mới vào `CORE`.
- `results-demo.js` bổ sung timestamp tổng hợp để minh họa Directory Feed (chỉ dữ liệu demo, không phải số liệu nghiên cứu).
- README, CONTRIBUTING, các tài liệu di sản 2.x được ghi rõ vai trò lịch sử; tài liệu mới chỉ đúng luồng hiện hành.
- README được sửa cho khớp CI thực tế: CI dùng `tools/scan-secrets.mjs`, kiểm tra kiểu, test PostgreSQL và build web; không tự deploy production.

### Giữ nguyên (hợp đồng bắt buộc)

- Không đổi API/luồng nghiệp vụ của backend chính; không đổi schema ngoài migration metadata 0006.
- Không đổi cột các bộ CSV hiện có:
  - server `/api/admin/export/submissions` (19 cột),
  - Research raw/summary (`code, round, group, cls, valid, reason, q1…q16, …` và `thanh_to, lan_do, nhom, n, trung_binh, do_lech_chuan`),
  - survey receiver/teacher export (`ts, code, round, group, cls, mode, q1…q16`),
  - Admin CSV import/export (`code, round, group, cls, q1…q16`).
- Không đổi `XC.csv`, `XC.parseCSV`, `XC.csvToResponses`, cơ chế `fileText()`/nhúng cấu hình và luồng gửi phiếu Google Form / Apps Script của website.
- Không đổi Survey Bản 5.1 hoặc văn bản 16 câu.

### Kiểm tra đã thực hiện

- `web`: `npm run typecheck`, `npm run build` — đạt; kiểm tra production preview bằng Playwright — đạt.
- `server`: `npm test` — 45 test pass trong lần chạy local không có DB test; CI dùng PostgreSQL 16 service.
- Gốc repo: `npm test` (bộ app tĩnh) — đạt khi đặt `$env:PYTHONUTF8='1'` trên Windows.
- Website: kiểm tra Playwright các luồng CSV import/export, header hiện có, nhúng cấu hình, sao chép JSON, LOCAL MODE và service worker `xoaychieu-v4` — đạt.

### Chưa làm / cần làm tiếp

- Deploy bản 4.0.0 lên production `xoaychieu.ducdz.top` và kiểm tra thực tế.
- Deploy website tĩnh Admin & Survey v5.1 / CSV lên URL public.
- Kiểm toán bảo mật độc lập cho 4.0.0, đặc biệt với website dùng `innerHTML` và Apps Script.
- Bổ sung test tự động cho giao diện React và website; hiện chủ yếu kiểm tra bằng Playwright thủ công.
- Đồng bộ/ dọn các nhánh triển khai cũ (`gh-pages`, `ducdz`) nếu cần; không ghi đè khi chưa xác nhận quy trình deploy.
