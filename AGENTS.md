# AGENTS.md — Xoay Chiều 4.0.0

Cập nhật: 17/12/2026. File này dành cho agent/model/người kế nhiệm. Đọc file này trước, sau đó đọc [README.md](README.md) và [docs/HUONG_DAN_BAN_GIAO_4.0.md](docs/HUONG_DAN_BAN_GIAO_4.0.md).

## 1. Bạn đang ở đâu

- Remote GitHub: `https://github.com/antonio46-fpt/xoay-chieu.git` (public).
- Nhánh làm việc và nguồn sự thật: **`main`**. Tag phát hành: **`v4.0.0`**.
- Ba nhánh dễ nhầm:
  - `gh-pages`: bản preview cũ vài tệp, không phải website Admin & Survey 4.0.
  - `ducdz`: bản mã nguồn cũ (2.2.x) dùng cho đường triển khai cũ.
  - `main`: mã hiện hành 4.0.0, gồm cả website `xoaychieu-web/`.
- Không tự merge/ghi đè `gh-pages` hay `ducdz` nếu chưa hiểu quy trình deploy của chúng.

## 2. Bản đồ nhanh

| Thành phần | Vị trí | Stack |
|---|---|---|
| App chính — API | `server/` | Node 22+, Fastify 5, PostgreSQL 16 |
| App chính — giao diện | `web/` | React 18, TypeScript, Vite 6, Tailwind 3 |
| Database migrations | `db/migrations/` | SQL tuần tự, migration mới nhất `0006` |
| Website Admin & Survey v5.1 / CSV | `xoaychieu-web/` | HTML/CSS/JS thuần, không build |
| Đường lùi 2.8.x | `src/`, `apps-script/`, `dist/` | HTML/CSS/JS thuần + Google Apps Script/Sheets |
| Bộ test app tĩnh/app cũ | `tests/`, `tools/` | Node + jsdom, Python build |
| Tài liệu bàn giao | `docs/HUONG_DAN_BAN_GIAO_4.0.md` | — |

- App chính **không còn đồng bộ Google Sheets**. Dữ liệu học sinh, bài Test, tiến độ nằm ở PostgreSQL.
- Website `xoaychieu-web/` là hệ thống tĩnh riêng, dùng `data/config.js`, Google Form/Apps Script. Không trộn nó vào backend chính.
- **4.0.0** là phiên bản phần mềm. **Bản 5.1** là phiên bản phiếu khảo sát trong `xoaychieu-web/data/survey.js`. Không đổi Bản 5.1 khi chỉ nâng UI.

## 3. Quy tắc bất biến

1. **Không đưa họ tên, mật khẩu, PIN, token hoặc Sheet/DB thật vào repo, log hay tài liệu.** Học sinh chỉ được định danh bằng mã tự tạo. `.env` và `docs/hvt.docx` bị ignore.
2. **Bài nộp là bất biến.** Trigger DB chặn UPDATE; redaction nội dung nhạy cảm chạy ở backend. Không đưa `dangerouslySetInnerHTML`, `eval`, `new Function` vào `web/src`/`server/src` (CI sẽ chặn).
3. **Không đổi CSV columns hiện có.** Trước khi sửa các tệp CSV, đọc mục 5 trong [bàn giao 4.0](docs/HUONG_DAN_BAN_GIAO_4.0.md). Không sửa `XC.csv`, `XC.parseCSV`, `XC.csvToResponses`, `fileText()`/nhúng config hoặc luồng Google Form/Apps Script của website nếu chưa có kiểm thử và yêu cầu rõ ràng.
4. **Không tạo số liệu nghiên cứu giả.** Dữ liệu demo phải ở `data/results-demo.js`/test và được dán nhãn demo. Không đưa dữ liệu demo vào production/research.
5. **Không giả định push = deploy.** CI chỉ kiểm tra và build artifact; production hiện vẫn là bản trước 4.0. Xem mục 6.
6. **Giữ tương thích đường lùi.** Không xóa `src/`, `apps-script/`, `dist/` khi chưa có quyết định phát hành rõ ràng; chúng vẫn được build/test.

## 4. Chạy và kiểm tra tối thiểu

```powershell
# App chính — API
cd server
npm install
npm run typecheck
npm test
# Test tích hợp: đặt TEST_DATABASE_URL trỏ tới PostgreSQL test rồi chạy lại npm test
npm run db:migrate   # cần DATABASE_URL; áp dụng cả 0006

# App chính — web
cd ../web
npm install
npm run typecheck
npm run build

# App tĩnh di sản
cd ..
$env:PYTHONUTF8='1'
python build.py
npm test

# Website tĩnh (không cần build)
cd xoaychieu-web
python -m http.server 8765 --bind 127.0.0.1
# http://127.0.0.1:8765/admin.html
# http://127.0.0.1:8765/index.html#/ket-qua
```

- CI: `.github/workflows/ci-cd.yml` chạy `npm ci`, typecheck server/web, `npm audit`, grep mẫu nguy hiểm, quét bí mật, migration + test server với PostgreSQL 16, build web. CI **không deploy**.
- Web hiện chưa có unit test React; với thay đổi UI phải kiểm tra thủ công/Playwright (mock API) cả desktop, mobile, sáng/tối, bàn phím và reduced-motion.
- Chạy `node tools/scan-secrets.mjs` sau khi stage file (cần `git` trong PATH), nhất là khi thêm app mới vào repo.

## 5. Khi nâng cấp phiên bản

Làm theo checklist đầy đủ trong [bàn giao 4.0, mục 6](docs/HUONG_DAN_BAN_GIAO_4.0.md). Tóm tắt:

1. Cập nhật version ở root/server/web `package.json` và các `package-lock.json` (chỉ trường version của chính package, không đổi version dependency).
2. Cập nhật `src/config.js` (`APP_CONFIG.version`), `apps-script/Code.gs` (`SERVER_VERSION`) và các payload `phien_ban_app` trong `web/src/pages/WeekPage*.tsx`.
3. Nếu đổi version metadata DB: thêm migration mới (không sửa migration cũ đã chạy) và cập nhật `settings`.
4. Chạy `python build.py`; commit cả `dist/`, `apps-script/Index.html`, `dist/XoayChieu_Source.zip` vì app tĩnh legacy được track.
5. Cập nhật `README.md`, `CHANGELOG.md`, tài liệu bàn giao, title/version hiển thị trong website nếu cần.
6. Với website: sửa trong `xoaychieu-web/`; tăng cache `sw.js` nếu HTML/CSS/JS đổi; giữ Bản 5.1. Không sửa bản local gốc nếu bản repo là nguồn chuẩn.
7. Commit, tag SemVer, push `main` + tag, tạo GitHub Release. Không tự deploy production nếu chưa được phép.

## 6. Git/GitHub và triển khai

- Trên máy Windows hiện tại, `git` **không nằm trong PATH**. Một bản Git dùng được là:
  `C:\Program Files\Microsoft SQL Server Management Studio 21\Release\Common7\IDE\CommonExtensions\Microsoft\TeamFoundation\Team Explorer\Git\cmd\git.exe`.
- `gh` có ở `C:\Program Files\GitHub CLI\gh.exe` nhưng chưa đăng nhập. Credential `git:https://github.com` trong Windows Credential Manager dùng được cho Git; **không in token**, không lưu token vào file. Nếu cần API, lấy credential bằng `git credential fill` trong biến cục bộ và không echo.
- Production `https://xoaychieu.ducdz.top` (health `200` ngày 17/12/2026) vẫn là giao diện trước 4.0. Có `compose.yaml` cho Arcane/Docker và `deploy/` cho đường VPS; xem ghi chú trước khi triển khai.
- Website `xoaychieu-web/` chưa có URL public được cấu hình trong repo; không có workflow deploy tự động. `gh-pages` hiện là bản preview cũ, không phải nguồn website 4.0.
- Các artifact `xoay-chieu-cap-nhat.bundle`, `xoay-chieu-cap-nhat.patch`, `xoay-chieu-web-dist.zip` là gói cũ; đã ignore, không đưa lên Git.

## 7. Việc còn lại

- Deploy và xác minh bản 4.0 trên production; chạy migration 0006 trước khi khởi động API mới.
- Deploy website Admin & Survey v5.1 / CSV lên URL public nếu được duyệt.
- Kiểm toán bảo mật 4.0 (đặc biệt DOM XSS/innerHTML của website tĩnh, Google Form/Apps Script, CSP).
- Bổ sung test tự động cho UI React và website; chạy lại Playwright với backend thật hoặc staging.
- Đồng bộ các nhánh triển khai cũ nếu có quy trình rõ ràng.
