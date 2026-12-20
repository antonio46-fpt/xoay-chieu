# Quy ước đóng góp

> **Từ phiên bản 4.0.0 (17/12/2026):** ứng dụng chính nằm ở `server/` (Fastify + PostgreSQL) và `web/` (React + Vite); website khảo sát tĩnh nằm ở `xoaychieu-web/`. `src/`, `apps-script/`, `dist/` là bộ di sản 2.8.x, chỉ sửa khi yêu cầu rõ ràng. Đọc [AGENTS.md](AGENTS.md) và [bàn giao 4.0](docs/HUONG_DAN_BAN_GIAO_4.0.md) trước khi thay đổi lớn.

## Phạm vi

FE hiện hành gồm giao diện trong `web/src`, cấu hình Vite/Tailwind và các kiểm tra trình duyệt/Playwright. `src/app.js`, `src/style.css`, `src/shell.html` là FE của bộ tĩnh 2.8.x. Thay đổi logic BE trong `server/src`, chính sách dùng chung hoặc schema phải có issue mô tả trước. `apps-script/Index.html` là HTML của bộ Apps Script di sản được build từ `src/shell.html`; cập nhật tệp này không có nghĩa đã sửa logic máy chủ.

Không trộn thay đổi FE và thay đổi migration/triển khai BE trong một commit. Các thay đổi BE đã có ở commit trước không được tự ý xóa hoặc coi là đã xác minh chỉ vì test mock đạt. Website `xoaychieu-web/` có luồng dữ liệu riêng: không thay đổi cột CSV, `XC.csv`/`XC.parseCSV`/`XC.csvToResponses`, cơ chế nhúng config hay luồng gửi phiếu Google Form/Apps Script nếu không có yêu cầu và kiểm thử tương ứng.

## Commit

Dùng Conventional Commits: `<type>(<scope>): <mô tả ngắn>`.

- Type: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`.
- Scope: `web`/`fe`, `server`/`be`, `survey`, `build`, `docs`, `release`, `repo`.
- Ví dụ: `fix(fe): distinguish pending submissions from confirmed records`.
- Body nêu lý do, hành vi thay đổi và cách kiểm tra khi cần.
- Chỉ ghi `Closes #123` khi đã có issue thật và commit giải quyết đủ tiêu chí. Trạng thái đăng issue và URL thật được ghi tại `docs/issues/README.md`; không suy ra đã đăng chỉ từ việc có tệp Markdown.

## Issue BE

Tiêu đề: `<type>(be): <kết quả cần đạt>`. Dùng mẫu Backend task, có bối cảnh, hiện trạng, phạm vi, API/payload, tiêu chí nghiệm thu và cách kiểm thử. Dùng số issue thật khi liên kết phụ thuộc. Không tự gán nhãn chưa tồn tại hoặc người phụ trách chưa được thống nhất.

Mọi kiểm thử triển khai dùng Sheet thử và dữ liệu giả. Không ghi PIN/token/Sheet ID thật vào issue, source, log hay ảnh. GVCN chỉ được xem mã + tuần của đúng lớp; nghiên cứu/GV hướng dẫn xem dữ liệu qua quyền Google do chủ dự án quản lý. Không truy cập Sheet thật sau khi chạy chính thức.

## Kiểm tra FE, website và đường lùi

- Ứng dụng chính: `cd server && npm run typecheck && npm test`; `cd web && npm run typecheck && npm run build`. Khi có PostgreSQL test, chạy thêm test tích hợp bằng `TEST_DATABASE_URL`.
- Website Admin & Survey: chạy `python -m http.server` trong `xoaychieu-web/`; kiểm tra `admin.html`, `#/ket-qua`, nhập/xuất CSV và luồng phiếu. Không có bộ test tự động cho website.
- Đường lùi tĩnh 2.8.x: chạy `python build.py`, sau đó `npm test` (trên Windows đặt `$env:PYTHONUTF8='1'`), rồi `python package_source.py` nếu cần. Tệp đầu ra trong `dist/` và `apps-script/` phải được cập nhật cùng source.
- Kiểm tra 360px ở sáng/tối, bàn phím và giảm chuyển động. Bài lưu cục bộ/chờ gửi/đã được xác nhận phải hiển thị khác nhau. Không xóa nháp hay đổi ID chỉ để làm test đạt.
- Trên Windows, nếu `git` không có trong PATH, dùng Git bundled của SSMS hoặc một bản Git for Windows; không in token ra log.

## Theo dõi issue BE

Xem [danh sách issue BE](docs/issues/README.md) để mở các issue đã đăng và nội dung tham chiếu. Chỉ đánh dấu đã đăng sau khi nhận được số và URL issue từ GitHub. Nếu API bị chặn, giữ nguyên bản nháp và báo đúng blocker.
