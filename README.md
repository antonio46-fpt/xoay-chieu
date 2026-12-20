# Xoay Chiều 4.0.0

**Hệ thống tổ chức hoạt động học tập 4 tuần và thu dữ liệu nghiên cứu — cho học sinh THPT Lạng Sơn**

Xoay Chiều là ứng dụng web chạy thật: frontend React, backend Fastify, cơ sở dữ liệu PostgreSQL, xác thực bằng tài khoản và mật khẩu. Học sinh làm bốn tuần hoạt động ngắn (15 – 15 – 45 – 45 phút), hệ thống giữ bài viết, che nội dung nhạy cảm ở backend, và chuyển dữ liệu về một nơi duy nhất cho nhóm nghiên cứu phân tích.

> **Không chấm điểm, không xếp hạng, không dùng AI đánh giá bài.** Hệ thống chỉ tổ chức hoạt động và lưu lại những gì học sinh viết.

> **Phát hành 4.0.0 — 17/12/2026.** Bản này hoàn thiện giao diện dữ liệu cho **Private Progress** (`web/src/pages/TienBoPage.tsx`) và **Admin & Survey v5.1 / CSV** (`xoaychieu-web/`), thêm migration `0006_release_4_0.sql` và đồng bộ phiên bản 4.0.0. Mã nguồn phát hành nằm ở tag `v4.0.0`. Xem [CHANGELOG.md](CHANGELOG.md) và [hướng dẫn bàn giao 4.0](docs/HUONG_DAN_BAN_GIAO_4.0.md).

> **Ghi chú kiến trúc:** bản 2.8.x chạy trên Google Apps Script + Google Sheets và vẫn còn trong kho mã (`apps-script/`, `src/`) làm đường lùi. Bản 3.0.0 thay hoàn toàn phần máy chủ và cơ sở dữ liệu bằng Fastify + PostgreSQL. Bản 4.0.0 giữ kiến trúc đó, bổ sung giao diện data console và đưa website tĩnh Admin & Survey v5.1 / CSV vào `xoaychieu-web/` (website này dùng Google Form/Apps Script riêng, không phải backend của app chính). App chính **không còn đồng bộ Google Sheet/Apps Script**; dữ liệu và kết quả Bài Test nằm trong PostgreSQL.

---

## Ảnh minh chứng

![Dashboard học sinh](docs/preview/web-dashboard-sneat.png)

*Dashboard: sidebar thu gọn được, bốn thẻ KPI, danh sách bốn tuần với trạng thái thật từ máy chủ.*

![Màn hình làm bài](docs/preview/web-week.png)

*Màn hình làm bài: 9 bước của tuần 1 — lá thư, ô trả lời có đếm từ, tự lưu nháp sau 1,2 giây.*

![Trang đăng nhập](docs/preview/web-login.png)

*Đăng nhập: hai cột, chong chóng quay, nền vũ trụ.*

---

## Công nghệ sử dụng

| Lớp | Công nghệ | Ghi chú |
|---|---|---|
| Giao diện | React 18, TypeScript, Vite 6, Tailwind CSS 3 | Build ra tệp tĩnh, Nginx phục vụ |
| Font | Be Vietnam Pro (web chính), Plus Jakarta Sans (bộ tĩnh 2.x), JetBrains Mono (số liệu/nhãn dữ liệu) | Google Fonts, `display=swap` |
| Máy chủ | Node.js 22+, Fastify 5, TypeScript chạy trực tiếp | Không bước build backend |
| Cơ sở dữ liệu | PostgreSQL 16 | 24 bảng sau migration 0001–0006, có trigger và ràng buộc |
| Xác thực | Cookie `httpOnly` + Argon2id | CSDL chỉ lưu băm SHA-256 của token |
| Truy vấn | `pg` với tham số hoá | Không nối chuỗi SQL |
| Kiểm thử | `node:test`; Playwright kiểm tra giao diện thủ công | Không có bộ unit test React; xem mục Kiểm thử |
| Website tĩnh | HTML/CSS/JS thuần, không build | `xoaychieu-web/` — Admin & Survey v5.1 / CSV, service worker `xoaychieu-v4.1` |
| Công cụ | Git, GitHub, Python (build, xử lý ảnh) | |

**Vì sao không dùng framework nặng hơn:** quy mô 226 học sinh, ba trường, máy chủ 2 CPU / 4 GB. Fastify + Postgres chạy trong khoảng 500 MB RAM, đủ thoải mái. Không có ORM để tránh lớp trừu tượng che mất câu SQL thật.

---

## Kiến trúc

```
Trình duyệt (React SPA)
      │  fetch kèm cookie phiên
      ▼
Fastify API  ────────────────────────────────
  auth/       đăng nhập, phiên, đổi mật khẩu
  routes/     student, admin, staff, import/export
  security/   argon2, token, che nội dung
  policy.ts   sáu vai, bảng quyền
      │  pg (tham số hoá)
      ▼
PostgreSQL 16 ── 24 bảng, trigger chặn sửa bài nộp
```

**Bốn quyết định bảo mật quan trọng:**

1. **Bài nộp bất biến ở tầng CSDL** — trigger chặn mọi `UPDATE` trên bảng `submissions`. Không phải quy ước, mà là ràng buộc.
2. **Che nội dung chạy ở backend** — học sinh sửa mã JavaScript cũng không bỏ qua được.
3. **Giáo viên không đọc được bài** — câu SQL tiến trình cố ý **không join** bảng bài nộp.
4. **Token chỉ lưu dạng băm** — lộ bảng `sessions` cũng không dựng lại được phiên.

---

## Cài đặt và chạy

### Yêu cầu

- Node.js ≥ 22.6
- PostgreSQL ≥ 14

### Các bước

```bash
git clone https://github.com/antonio46-fpt/xoay-chieu.git
cd xoay-chieu/server
npm install
cp .env.example .env
```

Sửa `.env`:

```env
DATABASE_URL=postgres://user:matkhau@127.0.0.1:5432/xoaychieu
COOKIE_SECRET=<chuỗi ngẫu nhiên ≥ 32 ký tự>
PORT=3000
```

Tạo bảng và chạy máy chủ:

```bash
npm run db:migrate     # áp dụng db/migrations/*.sql
npm start              # API tại http://127.0.0.1:3000
```

Chạy giao diện (cửa sổ khác):

```bash
cd ../web
npm install
npm run dev            # http://localhost:5173
```

### Tạo tài khoản quản trị đầu tiên

Không có tài khoản mặc định trong mã nguồn:

```bash
cd server
ADMIN_USERNAME=quantri ADMIN_PASSWORD='MatKhauManh123' node --env-file=.env scripts/create-admin.ts
```

### Tạo dữ liệu mẫu để xem giao diện

```bash
node --env-file=.env scripts/seed-demo.ts
# hs01 / hs02 / hs03 / hs10 — mật khẩu Demo12345
```

---

## Kiểm thử

```bash
cd server
npm run typecheck
npm test
# Khi có PostgreSQL test: TEST_DATABASE_URL=postgres://... npm test

cd ../web
npm run typecheck
npm run build
```

- **Server:** chạy test `node:test`; lần kiểm tra 17/12/2026 có 45 test pass, phần tích hợp cần CSDL được bỏ qua khi thiếu `TEST_DATABASE_URL`. CI dùng PostgreSQL 16 service để chạy đầy đủ các migration và test tích hợp.
- **Web:** kiểm tra kiểu và production build; hiện chưa có unit/UI test tự động trong repo, các luồng 4.0 được kiểm tra bằng Playwright với API mock trước khi phát hành.
- **Static legacy:** chạy `python build.py`, sau đó `$env:PYTHONUTF8='1'; npm test` trên Windows (và `python package_source.py` khi cần đóng gói).
- **Hướng dẫn kiểm tra đầy đủ cho model/người kế nhiệm:** [AGENTS.md](AGENTS.md) và [docs/HUONG_DAN_BAN_GIAO_4.0.md](docs/HUONG_DAN_BAN_GIAO_4.0.md).

Các test tích hợp chứng minh những điều chỉ là lời hứa ở bản cũ:

| Điều được chứng minh | Cách kiểm |
|---|---|
| Gửi lại cùng `id` không tạo bài trùng | Đếm số dòng sau hai lần gửi |
| Trigger chặn sửa bài nộp | `UPDATE` phải ném lỗi |
| Che nội dung chạy ở backend | Từ khoá bị thay trong CSDL, không chỉ ở giao diện |
| Học sinh không vào được API admin | Gọi trực tiếp phải nhận `403` |
| Giáo viên không đọc được nội dung bài | Kiểm chuỗi nội dung không xuất hiện trong phản hồi |
| Lệch `revision` thì báo xung đột | Gửi sai số phiên bản phải nhận `409` |

---

## Bảo mật

Báo cáo đầy đủ: **[docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md)** — rà soát ngày 19/11/2026 **cho bản 3.0.0**. Bản 4.0.0 chưa có báo cáo kiểm toán bảo mật độc lập mới; đây là việc còn lại trước khi tuyên bố sẵn sàng production.

**Những gì đã có trong mã nguồn**

| Kiểm soát | Cách làm |
|---|---|
| Chống SQL injection | 100% truy vấn tham số hoá `$1, $2…`; không nối chuỗi |
| Mật khẩu | Argon2id, không log, không trả về API |
| Phiên | Token 32 byte; CSDL chỉ lưu SHA-256; thu hồi khi đổi mật khẩu hoặc khoá tài khoản |
| Cookie | `httpOnly`, `sameSite=lax`, `secure` ở production, hết hạn 12 giờ |
| Phân quyền | Kiểm tra ở server trên mọi route admin; học sinh nhận `403` |
| IDOR | Học sinh lấy `student_id` từ phiên, không nhận từ body/query |
| XSS | React escape mặc định; không có `dangerouslySetInnerHTML` |
| Header | CSP `default-src 'none'`, `X-Frame-Options: DENY`, `nosniff`, HSTS khi production |
| Chống dò mật khẩu | Đăng nhập 10 lần/phút + khoá 8 lần sai/15 phút; đổi mật khẩu 5 lần/15 phút |
| Lỗi 500 | Giấu chi tiết ở production, có global error handler |
| Bí mật | `.env` không vào Git; CI quét bằng `tools/scan-secrets.mjs` (và cấu hình `.gitleaks.toml`) |

**CI/CD tự động** — `.github/workflows/ci-cd.yml`, chạy mỗi push/PR vào `main`:

1. Kiểm tra kiểu server/web, `npm audit --omit=dev --audit-level=high`, chặn mẫu `dangerouslySetInnerHTML`/`eval` trong mã hiện hành, quét bí mật bằng `tools/scan-secrets.mjs`
2. Áp dụng migration và chạy bộ test server trên PostgreSQL 16 thật
3. Build giao diện và upload artifact; workflow **không tự deploy** lên `xoaychieu.ducdz.top`

**Trước khi dùng thật:** xem mục 9 của báo cáo — đổi `NODE_ENV`, `COOKIE_SECRET`, dùng tài khoản CSDL hạn chế quyền (`db/roles.sql`), và đặt lại mật khẩu toàn bộ tài khoản demo.

---

## Cấu trúc kho mã

```
server/            API Fastify (đang dùng)
  src/routes/      student, admin, staff, importExport
  src/auth/        đăng nhập, phiên
  src/security/    argon2, token, che nội dung
  scripts/         migrate, create-admin, seed-demo
  test/            test server; phần tích hợp cần PostgreSQL
web/               React + Vite + Tailwind (đang dùng)
  src/components/  AppShell, UserMenu
  src/pages/       Login, Dashboard, Week, WeekPageN, TienBo (Tiến bộ của em), ChangePassword
  src/content/     nội dung 4 tuần (chép nguyên từ bản 2.x)
  src/pages/TienBoPage.css, WeekPageN.css  theme lazy của giao diện dữ liệu
xoaychieu-web/     Website tĩnh Admin & Survey v5.1 / CSV (đưa vào repo từ 4.0.0)
  admin.html       Quản trị & Cấu hình
  index.html       Website công khai; dashboard #/ket-qua
  assets/css/data-console.css  giao diện data console dùng chung
  apps-script/     receiver Google Sheet riêng cho phiếu khảo sát
db/migrations/     migration SQL; 0006_release_4_0.sql cập nhật metadata phiên bản
supabase/          lược đồ tham chiếu (chưa dùng)
src/, apps-script/ bộ di sản 2.8.x — đường lùi, không còn là backend chính
dist/              build của app tĩnh di sản (được commit cùng source)
tests/             bộ kiểm thử của bản 2.x / app tĩnh
docs/              tài liệu, ảnh minh chứng; đọc bàn giao 4.0 trước khi sửa lớn
```

---

## Website Admin & Survey v5.1 / CSV

Website tĩnh đi kèm được lưu tại [xoaychieu-web/](xoaychieu-web/README.md) từ bản 4.0.0. Đây là project riêng của Xoay Chiều, không chạy qua Fastify/PostgreSQL:

- `admin.html`: Quản trị & Cấu hình (cấu hình website, Survey Bản 5.1, kết quả nghiên cứu, xuất CSV, nhúng cấu hình JS).
- `index.html#/ket-qua`: dashboard Survey v5.1 / CSV với telemetry cards và Directory Feed.
- Không cần build; chạy local bằng `python -m http.server 8765 --bind 127.0.0.1` trong thư mục `xoaychieu-web/`.
- Thông số cần giữ nguyên: cột CSV hiện có, `XC.csv`/`XC.parseCSV`/`XC.csvToResponses`, cơ chế nhúng config và luồng gửi phiếu Google Form/Apps Script. Xem chi tiết trong [hướng dẫn triển khai](xoaychieu-web/HUONG-DAN-TRIEN-KHAI.md) và [bàn giao 4.0](docs/HUONG_DAN_BAN_GIAO_4.0.md).
- **Bản 5.1** là phiên bản phiếu khảo sát, khác với phiên bản phần mềm **4.0.0**. Không trộn hai số phiên bản này.

---

## Các bảng dữ liệu

| Bảng | Nội dung |
|---|---|
| `students` | Hồ sơ học sinh: mã, trường, lớp — **không có họ tên** |
| `users` | Tài khoản, mật khẩu băm, vai, liên kết hồ sơ |
| `sessions` | Phiên đăng nhập, chỉ lưu băm token |
| `submissions` | Bài nộp 4 tuần, bất biến sau khi ghi |
| `drafts` | Bản nháp đồng bộ, có `revision` chống ghi đè |
| `progress` | Tuần đã nộp, chỉ sinh từ dữ liệu backend xác nhận |
| `schools`, `classes` | Trường và lớp |
| `staff_assignments` | Giáo viên / điều phối viên phụ trách lớp nào |
| `phieu_buoi`, `doi_y` | Phiếu ghi buổi học và phiếu đổi ý |
| `audit_log` | Nhật ký thao tác quản trị |
| `roles`, `permissions`, `role_permissions` | Phân quyền |
| `settings` | Cấu hình hệ thống |

---

## API chính

**Xác thực**

```
POST /api/auth/login              đăng nhập
POST /api/auth/logout             đăng xuất, thu hồi phiên
GET  /api/auth/me                 phiên hiện tại
POST /api/auth/change-password    đổi mật khẩu
GET  /api/me/progress?ma=...      Tiến bộ của em (chỉ dữ liệu của phiên)
```

**Bài Test & Học liệu mở rộng**

```
GET  /api/me/tests                danh sách đề đang mở
GET  /api/me/tests/:id            câu hỏi (không kèm đáp án)
POST /api/me/tests/:id/submit     chấm điểm, trả kết quả chi tiết
GET  /api/me/resources            học liệu đang công khai (4 danh mục)
GET  /api/admin/tests             quản trị đề (CRUD)
GET  /api/admin/resources         quản trị học liệu (CRUD + /import + /files)
GET  /api/hoc-lieu/tep/:id        tệp học liệu tải lên (yêu cầu đăng nhập)
```

**Học sinh**

```
GET  /api/me/overview             tiến độ bốn tuần
POST /api/me/submissions          nộp bài (chống trùng theo id)
GET  /api/me/submissions          bài của chính mình
GET  /api/me/submissions/:id      chi tiết một bài
GET  /api/me/drafts/:tuan         đọc bản nháp
PUT  /api/me/drafts/:tuan         lưu bản nháp (CAS theo revision)
```

**Giáo viên và điều phối**

```
GET  /api/staff/classes                      lớp được phân công
GET  /api/staff/classes/:id/progress         mã + tuần đã nộp (KHÔNG có nội dung)
POST /api/staff/session-notes                phiếu buổi học
POST /api/staff/decisions                    phiếu đổi ý
```

**Quản trị**

```
GET  /api/admin/overview                     thống kê tổng quan
GET  /api/admin/students                     danh sách, lọc, phân trang
POST /api/admin/students                     tạo tài khoản
POST /api/admin/students/:id/reset-password  đặt lại mật khẩu
POST /api/admin/students/:id/status          khoá / mở khoá
POST /api/admin/import/preview               xem trước CSV, báo lỗi từng dòng
POST /api/admin/import/commit                ghi danh sách, trả mật khẩu một lần
GET  /api/admin/export/students              xuất CSV (có BOM cho Excel)
GET  /api/admin/export/submissions           xuất bài nộp theo tuần / lớp
GET  /api/admin/assignments                  phân công nhân sự
```

---

## Triển khai

```bash
# Build giao diện
cd web && npm run build          # ra web/dist

# Chạy API nền
cd ../server
pm2 start npm --name xoaychieu-api -- start
```

Nginx làm reverse proxy: phục vụ `web/dist` ở `/`, chuyển `/api` sang cổng 3000. HTTPS bằng Let's Encrypt. Trong môi trường hiện tại có thêm `compose.yaml` (Arcane / Docker Compose) và các script trong `deploy/`; đọc ghi chú đầu `compose.yaml` và [hướng dẫn bàn giao 4.0](docs/HUONG_DAN_BAN_GIAO_4.0.md) trước khi triển khai.

Sao lưu hằng ngày:

```bash
pg_dump "$DATABASE_URL" | gzip > /backup/xoaychieu-$(date +%F).sql.gz
```

> **Trạng thái tại thời điểm phát hành 4.0.0 (17/12/2026):** `https://xoaychieu.ducdz.top/api/health` trả `200`, nhưng giao diện công khai vẫn là bản trước 4.0. Push lên GitHub/CI **không tự deploy** production. Cần build `web/dist`, chạy `db:migrate` (gồm `0006_release_4_0.sql`), cập nhật server và triển khai lại theo quy trình vận hành.
>
> `docs/DEPLOYMENT_CHECKLIST.md` là checklist Apps Script 2.x lịch sử, không dùng cho backend Fastify hiện tại.

---

## Trạng thái dự án

| Hạng mục | Trạng thái |
|---|---|
| Backend: đăng nhập, nộp bài, nháp, CSV, giáo viên, điều phối, đổi mật khẩu | ✅ bộ test server đạt; tích hợp cần PostgreSQL |
| Giao diện học sinh: đăng nhập, dashboard, làm bài, xem lại, đổi mật khẩu | ✅ chạy được |
| Giao diện N-mode và Private Progress 4.0: Thẻ trục, gợi ý tuần tự, nhật ký 3 dòng, 3 nhịp, Advisory, Bản 1–Bản 2; data console Tiến bộ | ✅ chạy được, đã kiểm tra bằng Playwright mock |
| Chế độ tối/tối ưu giao diện dữ liệu | ✅ |
| Trang admin: tổng quan KPI, tiến độ 4 tuần, quản lý học sinh, cấp lại mật khẩu, nhập/xuất CSV, xem chi tiết bài làm, **sửa nội dung 4 tuần**, quản lý đề/học liệu | ✅ chạy được |
| Website Admin & Survey v5.1 / CSV | ✅ đã ở trong repo `xoaychieu-web/`; ✅ dashboard/feed 4.0; ⬜ chưa deploy URL public |
| Production `xoaychieu.ducdz.top` | ⬜ đang chạy bản trước 4.0; cần deploy lại từ tag `v4.0.0` |
| Trang giáo viên | ⬜ API xong, chưa có giao diện |
| Kiểm toán bảo mật riêng cho 4.0.0 | ⬜ chưa |
| Chuyển dữ liệu từ Google Sheets (app chính) | ⬜ chưa; website khảo sát vẫn dùng Google Form/Apps Script |

---

## Tài liệu

| Tệp | Nội dung |
|---|---|
| [AGENTS.md](AGENTS.md) | Quy tắc ngắn bắt buộc đọc trước khi model/agent khác sửa repo |
| [CHANGELOG.md](CHANGELOG.md) | Lịch sử phát hành; mục đầu là Xoay Chiều 4.0.0 |
| [docs/HUONG_DAN_BAN_GIAO_4.0.md](docs/HUONG_DAN_BAN_GIAO_4.0.md) | Bàn giao kỹ thuật chi tiết 4.0: kiến trúc, giao diện, CSV, cấu hình, release, việc còn lại |
| [xoaychieu-web/README.md](xoaychieu-web/README.md) | Website Admin & Survey v5.1 / CSV và các hợp đồng dữ liệu cần giữ |
| [xoaychieu-web/HUONG-DAN-TRIEN-KHAI.md](xoaychieu-web/HUONG-DAN-TRIEN-KHAI.md) | Hướng dẫn triển khai website cho giáo viên |
| [SCOPE.md](SCOPE.md) | Phạm vi, quyền dữ liệu, điểm chờ chốt |
| [docs/NANG_CAP_N.md](docs/NANG_CAP_N.md) | N-mode: phân luồng N/G, Thẻ trục, gợi ý, nhật ký, 3 nhịp, Bản 1–Bản 2 |
| [docs/UU_TIEN_2.md](docs/UU_TIEN_2.md) | Trang “Tiến bộ của em”, quyền riêng tư, hiệu năng điện thoại và nháp tạm |
| [docs/TEST_VA_HOC_LIEU.md](docs/TEST_VA_HOC_LIEU.md) | Module Test và Kho học liệu mở rộng |
| [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) | Kiểm toán bảo mật 3.0.0 (chưa có bản 4.0.0) |
| [docs/HUONG_DAN_DOC_CODE_CHI_TIET.md](docs/HUONG_DAN_DOC_CODE_CHI_TIET.md) | Hướng dẫn đọc mã bộ Apps Script/static 2.x — tài liệu lịch sử, không phải kiến trúc 4.0 |
| [docs/HUONG_DAN_DOC_CODE.md](docs/HUONG_DAN_DOC_CODE.md) | Hướng dẫn nhập môn cho bộ 2.x — lịch sử |
| [docs/Xoay_Chieu_Cong_nghe_Chi_tiet.docx](docs/Xoay_Chieu_Cong_nghe_Chi_tiet.docx) | Tài liệu công nghệ cho hội đồng |
| [docs/Lo_trinh_day_doc_code_3_tuan.docx](docs/Lo_trinh_day_doc_code_3_tuan.docx) | Giáo án 15 buổi dạy người mới |
| [docs/DEPLOYMENT_CHECKLIST.md](docs/DEPLOYMENT_CHECKLIST.md) | Checklist Apps Script 2.x lịch sử |
| [docs/GOP_Y_31-10.md](docs/GOP_Y_31-10.md) | Đối chiếu 19 góp ý của nhóm |

---

## Giấy phép và dữ liệu

Mã nguồn công khai để nhóm nghiên cứu và đơn vị tiếp nhận tham chiếu. **Dữ liệu học sinh không nằm trong kho mã** — bảng đối chiếu mã với họ tên do nhóm giữ riêng, ngoài hệ thống.
