# Xoay Chiều 4.0.0 — Hướng dẫn bàn giao & nâng cấp

**Ngày cập nhật:** 17/12/2026  
**Phạm vi:** repo `antonio46-fpt/xoay-chieu`, nhánh `main`, tag `v4.0.0`  
**Đối tượng:** model/agent hoặc người tiếp nhận, không cần đọc lại toàn bộ lịch sử dự án trước khi sửa.

Đây là tài liệu bàn giao chi tiết cho phiên bản 4.0.0. Đọc [AGENTS.md](../AGENTS.md) trước nếu bạn là agent tự động; sau đó đọc tài liệu này và [README.md](../README.md). Các tài liệu Apps Script 2.8.x vẫn được giữ nhưng đã được đánh dấu là lịch sử.

---

## 0. Tóm tắt nhanh

Xoay Chiều 4.0.0 không thay đổi mô hình nghiên cứu hay backend nghiệp vụ chính. Đây là bản phát hành **giao diện dữ liệu + đóng gói repo + tài liệu**:

1. **Private Progress** của app nhật ký (`web/src/pages/TienBoPage.tsx`) được thiết kế lại theo KitPloit style: telemetry cards, live status pills, directory feed, xem chi tiết, CSV, JSON.
2. **Admin & Survey v5.1 / CSV** — website tĩnh trước đây nằm ngoài repo — được đưa vào `xoaychieu-web/`, giao diện Admin và Research được làm mới, thêm Directory Feed và toolbar.
3. Các thay đổi giao diện N-mode và bộ app tĩnh đã hoàn thiện từ trước được gom vào bản phát hành này (chúng nằm trong cùng working tree trước khi commit 4.0.0).
4. Phiên bản phần mềm đồng bộ **4.0.0** ở package, app config, payload phiên bản, migration metadata và tài liệu. **Phiếu khảo sát vẫn là Bản 5.1.**
5. Có hướng dẫn bàn giao (tệp này), [AGENTS.md](../AGENTS.md), [CHANGELOG.md](../CHANGELOG.md) và hướng dẫn riêng cho website.

> **Chưa deploy 4.0.0 lên production.** Tại 17/12/2026, `https://xoaychieu.ducdz.top` còn trả giao diện trước 4.0; GitHub chỉ nhận mã nguồn. Website tĩnh mới cũng chưa có URL public. Không đồng nhất “đã push GitHub” với “đã triển khai”.

---

## 1. Trạng thái repo và nhánh

- Remote: `https://github.com/antonio46-fpt/xoay-chieu.git` — public, mặc định `main`.
- Tags: `v4.0.0` (bản phát hành này; không dùng lại tag cũ).
- Nhánh:
  - **`main`**: nguồn sự thật hiện hành. CI chạy trên push/PR vào nhánh này.
  - `ducdz`: ảnh chụp cũ của bộ 2.2.x, không phải mã 4.0.0.
  - `gh-pages`: bản preview cũ, không phải website Admin & Survey 4.0.
- Workflow `.github/workflows/ci-cd.yml`:
  1. checks: typecheck server/web, `npm audit --omit=dev --audit-level=high`, chặn `dangerouslySetInnerHTML`/`eval` trong `web/src` + `server/src`, quét bí mật bằng `tools/scan-secrets.mjs`;
  2. test: PostgreSQL 16 service, chạy migration và test server;
  3. build: build web và upload artifact `web-dist`.
  Workflow **không deploy** production.
- Các tệp sinh bởi công cụ local đã bị ignore: `xoay-chieu-cap-nhat.bundle`, `xoay-chieu-cap-nhat.patch`, `xoay-chieu-web-dist.zip`, `web/dist`, `docs/preview/`.

---

## 2. Bản đồ mã nguồn

| Đường dẫn | Vai trò | Lưu ý |
|---|---|---|
| `server/` | API Fastify + TypeScript | Xác thực, bài nộp, admin, import/export, test server |
| `web/` | React 18 + Vite 6 + Tailwind 3 | App học sinh, N-mode, Private Progress, khu vực admin |
| `db/migrations/` | SQL migration | Hiện có `0001`–`0005`; 4.0 thêm `0006_release_4_0.sql` |
| `xoaychieu-web/` | Website tĩnh Admin & Survey v5.1 / CSV | Không build, không chạy qua Fastify/PostgreSQL |
| `src/`, `apps-script/`, `dist/` | Đường lùi Apps Script/tĩnh 2.8.x | Không phải backend chính; vẫn có bản build được track |
| `tests/` | Test app tĩnh/app cũ | chạy bằng `npm test` ở root |
| `tools/` | Build, screenshot, quét bí mật, chẩn đoán triển khai | Không chứa token thật |
| `docs/` | Tài liệu, báo cáo, hướng dẫn | Tài liệu bàn giao này nằm trong đây |

### 2.1. Nguồn sự thật cho website tĩnh

Từ 4.0.0, bản chuẩn của website Admin & Survey là **`xoaychieu-web/` trong repo**. Trên máy phát hành vẫn có thể còn bản local riêng ở `E:\CODE\web tổng\xoaychieu-web`; hai bản này **không tự đồng bộ**. Nếu sửa website:

- sửa trong `xoaychieu-web/` (nguồn để commit/push);
- nếu vẫn dùng bản local ngoài repo, phải chép các thay đổi sang nhau;
- đừng tạo thêm bản thứ ba.

Survey version **Bản 5.1** nằm trong `xoaychieu-web/data/survey.js`; app version 4.0.0 nằm trong package/config/migration. Đây là hai trục phiên bản độc lập.

---

## 3. Kiến trúc hiện hành

### 3.1. App chính

```
Browser React SPA (web/)
  fetch cookie httpOnly
        │
Fastify API (server/)
  auth/ · routes/ · security/ · policy.ts
        │ pg parameterized SQL
PostgreSQL 16 (db/migrations)
```

Điểm bảo mật/nghiệp vụ không được thay đổi tùy tiện:

- Bài nộp bất biến ở tầng DB; trigger chặn UPDATE.
- Che nội dung nhạy cảm chạy ở backend.
- Giáo viên không đọc nội dung bài; chỉ thấy tiến độ theo quyền.
- Token phiên chỉ lưu dạng băm; cookie `httpOnly`.
- Không có bảng họ tên học sinh trong app; định danh bằng mã tự tạo.
- App chính **không đồng bộ Google Sheet**.

Các phần liên quan N-mode/Private Progress:

- `web/src/pages/WeekPageN.tsx` + `WeekPageN.css` — workbench N-mode, lazy CSS scoped `.xc-n`.
- `web/src/pages/TienBoPage.tsx` + `TienBoPage.css` — Private Progress, CSS scoped `.tb`.
- `web/src/content/index.ts` — thêm trường nội dung tuỳ chọn cho N-mode (ví dụ câu hỏi lớn của lá thư).
- API `/api/me/progress?ma=...` vẫn là nguồn dữ liệu duy nhất cho Private Progress; không thêm endpoint mới.

### 3.2. Website Admin & Survey v5.1 / CSV (`xoaychieu-web/`)

- Không cần Node/Python để chạy; mở `index.html` hoặc serve tĩnh.
- Dữ liệu:
  - `data/config.js` → `window.XC_CONFIG` (site, link Google Form, endpoint Apps Script dự phòng).
  - `data/content.js`, `data/challenge.js`, `data/survey.js`, `data/results.js`, `data/results-demo.js`.
  - `data/survey.js` là **Bản 5.1** (16 câu, 5 thành tố, 3 lần đo, attention check câu 9 = mức 2).
- Admin:
  - `admin.html` + `assets/js/admin.js`; dùng localStorage `xc_draft_*` cho bản nháp.
  - Tệp tải về là JS đã “nhúng” dữ liệu theo mẫu `window.XC_* = ...`; không đổi cơ chế này.
  - Toolbar: **Tải tệp cấu hình**, **Xuất CSV phiếu**, **Lưu nháp**, **Xem trước**, **Bỏ nháp**. `#admCsv` xuất các phiếu đang có trong “Kết quả nghiên cứu” theo cột admin import.
- Survey/dashboard:
  - `assets/js/survey.js` — form, mã học sinh, queue gửi phiếu, Google Form/Apps Script.
  - `assets/js/dashboard.js` — chấm điểm, `XC.csvToResponses`, biểu đồ, bảng, Directory Feed.
  - `assets/js/core.js` — `XC.store`, `XC.csv`, `XC.parseCSV`, tải tệp, toast.
- Giao diện 4.0:
  - `assets/css/data-console.css` chứa theme cho `.xkd-admin` và `.xk-research-page`.
  - `service worker` (`sw.js`): cache `xoaychieu-v4.1`; nhớ bump số phiên bản khi HTML/CSS/JS đổi.
  - Fonts: Plus Jakarta Sans + JetBrains Mono. Giao diện tối theo phong cách KitPloit; mọi màu nằm trong `:root` của `assets/css/style.css`.
  - Tài liệu triển khai/sử dụng: `xoaychieu-web/HUONG-DAN-TRIEN-KHAI.md`.

### 3.3. Đường lùi 2.8.x

- `src/` + `apps-script/` + `dist/` là bộ Apps Script/Sheets/tĩnh cũ.
- `python build.py` tạo lại `dist/` và `apps-script/Index.html`; root `npm test` kiểm tra bộ này.
- Trên Windows cần `$env:PYTHONUTF8='1'` khi chạy test/build; nếu không, lỗi cp1258 có thể xảy ra.
- Không dùng tài liệu `docs/HUONG_DAN_DOC_CODE_CHI_TIET.md` làm mô tả app hiện hành — đó là tài liệu lịch sử.

---

## 4. Chi tiết giao diện 4.0

### 4.1. Private Progress — `TienBoPage`

- Nguồn dữ liệu: `/api/auth/me` → mã; `/api/me/progress?ma=...` → `{hocSinh, items}`. API luôn lọc theo phiên học sinh hiện tại.
- 4 telemetry cards:
  - **Tuần hoàn thành**: số tuần khác nhau trong `items` (1–4).
  - **Lượt xoay chiều**: tổng số bản ghi `items`.
  - **Lần đổi cách**: số bản ghi có `doi_cach_lam === true` (N-mode).
  - **Trạng thái đồng bộ**: tổng hợp từ `navigator.onLine`, hàng đợi localStorage (`xoaychieu_queue_v1`) và trạng thái tải.
- Pills: `SYNCED`, `LOCAL MODE`, `ANONYMOUS LOG` (và `SYNCING`/`STANDBY` tùy trạng thái). Không ghi thêm dữ liệu chỉ để đổi trạng thái hiển thị.
- Directory feed:
  - Sắp xếp theo thời gian nộp mới nhất; lọc theo tuần.
  - Tiêu đề tuần, tags `+TUẦN`, `+N`/`+G`, `+ĐỔI CÁCH`, `+ĐÃ CHE`, `+ẢNH`.
  - Quick actions: xem chi tiết (accordion), xuất CSV một bản ghi, sao chép JSON.
  - Nội dung Bản 1/Bản 2 vẫn hiển thị trong phần chi tiết.
- CSS scoped `.tb`; thêm JetBrains Mono; không dùng chung class toàn cục dễ va chạm.
- Accessibility: button có `aria-expanded`, detail có region; label form có `aria-describedby`.

### 4.2. N-mode và bộ tĩnh di sản

- `WeekPageN.tsx` (N-mode) gồm Thẻ trục, thứ tự gợi ý, nhật ký phản tư 3 dòng, cầu nối 3 nhịp, Advisory card và Bản 1/Bản 2 tuần 4. CSS lazy scoped `.xc-n`.
- Bộ tĩnh `src/` đã được thiết kế lại dark; vẫn giữ luồng tải, draft, queue, Google Sheets của bản 2.8.x. Build lại qua `build.py`.

### 4.3. Admin & Survey

- Telemetry cards và pills được render bằng `refreshOverview()` trong `admin.js`; Directory Feed và toolbar nằm trong `dashboard.js`.
- `admin.js` đọc CSV bằng `XC.csvToResponses` (không tự viết parser mới) và xuất CSV mới bằng `XC.csv`/`XC.download`.
- `dashboard.js` vẽ biểu đồ SVG với palette tối; detail feed dùng `innerHTML` có escape dữ liệu. Khi sửa, phải escape mọi input và không đưa dữ liệu thật vào demo.
- `data-console.css` dùng selector scoped; cẩn thận với inline style trong chuỗi HTML của JS.
- Trang Research có topbar tối riêng thông qua `body:has(.xk-research-page)`; không ảnh hưởng các trang khác trừ khi route chứa phần đó.

---

## 5. Hợp đồng dữ liệu và các luồng không được đổi

### 5.1. Các bộ CSV đang tồn tại

Giữ nguyên thứ tự cột và ý nghĩa; nếu cần mở rộng, hãy thêm bộ xuất mới thay vì sửa bộ cũ.

| Vị trí | Cột |
|---|---|
| Server `/api/admin/export/submissions` | `ma, truong, lop, tuan, nhan_luc, thu_lam, nghi_1, nghi_2, nghi_3, noi, dang_san_pham, san_pham, chia_se, tu_danh_gia, phe, doi_hay_giu, kiem_soat, ngoai_kiem_soat, da_che` |
| Website Admin — nhập/xuất “Các phiếu” | `code, round, group, cls, q1…q16` |
| Website Research — CSV chi tiết (`#ex-raw`) | `code, round, group, cls, valid, reason, q1…q16, <dim>_<tên thành tố>…` |
| Website Research — CSV tổng hợp (`#ex-sum`) | `thanh_to, lan_do, nhom, n, trung_binh, do_lech_chuan` |
| Website khảo sát — teacher export | `ts, code, round, group, cls, mode, q1…q16` |
| Private Progress — CSV một bản ghi | 19 cột đầu giống server export bài nộp; nối thêm `id, che_do, buoi, bat_dau, thoi_luong_giay, thoi_gian_troi_giay, so_lan_dan, truc_muc_tieu, truc_tro_ngai, truc_ke_hoach, doi_cach_lam, doi_cach_tra_loi, doi_cach_ly_do, goi_y_muc, nghi_vap, nghi_vi_sao, nghi_vi_sao_khac, nghi_lan_sau, cau_hoi_tu_dat, noi_giong_nhau, noi_nguyen_li, noi_dung_khac, chia_se_hoi, chia_se_nhan, chia_se_sua, ban_1_van_ban, ban_1_anh_id, ban_2_van_ban, ban_2_anh_id` |

- `XC.csv` hiện thêm một chuỗi BOM mojibake đầu tệp; các bộ xuất dùng nó và `XC.download`. Không thay bằng cách thủ công nếu chưa kiểm tra Excel/Google Sheets.
- `XC.parseCSV` nhận BOM, dấu phẩy/chấm phẩy, ngoặc kép; `XC.csvToResponses` trả object `{code, round, group, cls, a}` (có thể có trường khác). Không sửa các hàm này khi chỉ làm giao diện.
- Không đổi cột để “cho đẹp” hoặc thêm cột vào giữa bảng. Nếu cần schema mới, tạo bộ xuất riêng và ghi rõ trong tài liệu.

### 5.2. Google Sheets / Apps Script

- **App chính không còn ghi Google Sheet.** Chỉ còn hướng dẫn/tệp di sản 2.8.x.
- Website khảo sát có hai đường:
  - `XC_CONFIG.surveyFormUrl` → Google Form (đang dùng cho học sinh);
  - `XC_CONFIG.surveyEndpoint` → Apps Script receiver riêng nếu không dùng Form.
- Hàng đợi local key `survey_queue`; `XC.surveySend`, `XC.flushQueue` và form submit trong `survey.js` phải giữ nguyên khi làm giao diện.
- `apps-script/Code.gs` của website tạo/sheet “Phieu” và ghi theo header `ts_server, ts_client, code, round, group, cls, mode, q1…q16`; không có khóa bí mật trong frontend. Ai cũng chỉ gửi phiếu, không đọc được dữ liệu qua web app.
- Không tạo số liệu thật bằng tay; dữ liệu minh họa nằm trong `data/results-demo.js` và phải được gắn nhãn demo.

### 5.3. Nhúng config

- Admin lưu bản nháp với key localStorage `xc_draft_<set>`; `fileText(k)` tạo nội dung JS `window.XC_* = ...`.
- Tên tệp và cách nhúng giữ nguyên (`config.js`, `content.js`, `challenge.js`, `survey.js`, `results.js`).
- Preview dùng localStorage `xc_preview` / `preview`; không thay đổi luồng cảnh báo.

---

## 6. Phiên bản và quy trình nâng cấp

### 6.1. Vị trí version hiện tại

| File | Giá trị 4.0.0 |
|---|---|
| `package.json`, `package-lock.json` | version 4.0.0 |
| `server/package.json`, lock | 4.0.0 |
| `web/package.json`, lock | 4.0.0 |
| `src/config.js` | `APP_CONFIG.version` |
| `apps-script/Code.gs` | `SERVER_VERSION` |
| `web/src/pages/WeekPage.tsx`, `WeekPageN.tsx` | `phien_ban_app` |
| `db/migrations/0006_release_4_0.sql` | cập nhật `settings.phien_ban_app` |
| `web/index.html`, `src/shell.html` | title 4.0 |
| `xoaychieu-web` titles/labels | Xoay Chiều 4.0 + Survey v5.1 |
| README/CHANGELOG/handoff | 4.0.0 |

Không thay đổi:

- `data/survey.js` version (Bản 5.1) và 16 câu hỏi;
- `web/src/content/content.json` / `src/content.json` `phien_ban` (2.2.3 — version **nội dung**, không phải version app);
- version của các dependency trong lockfile (chỉ đổi version gói gốc).

### 6.2. Checklist nâng lên bản kế tiếp (ví dụ 4.1.0)

1. Xác định phạm vi, cập nhật SemVer cho root/server/web package; sửa *chỉ* version packages/lock.
2. Cập nhật `APP_CONFIG.version`, `SERVER_VERSION`, `phien_ban_app` trong hai WeekPage; title/UI nếu cần hiển thị.
3. Thêm migration mới cho metadata; không sửa migration đã áp dụng.
4. Chạy:
   - `web`: typecheck + build;
   - `server`: typecheck + test; test tích hợp nếu có DB;
   - root: build static + test + package (nếu đóng gói);
   - website: kiểm tra thủ công/Playwright các luồng.
5. Cập nhật README, CHANGELOG, doc bàn giao, docs liên quan; nếu đổi cache website, bump `sw.js`.
6. Stage, review, `node tools/scan-secrets.mjs` (thêm Git vào PATH), commit Conventional Commits, tag `vX.Y.Z`.
7. Push main + tag; tạo GitHub Release; theo dõi Actions.
8. Triển khai production là bước riêng, cần migration trước khi khởi động API mới và kiểm tra `/api/health` + giao diện.

---

## 7. Chạy local & kiểm thử

### 7.1. App chính

```powershell
cd server
npm install
npm run typecheck
npm test
# npm run db:migrate nếu có DATABASE_URL và muốn áp dụng migration (gồm 0006)
npm start        # API :3000

cd ..\web
npm install
npm run typecheck
npm run build
npm run dev      # :5173, cần API :3000
```

Kết quả tham chiếu ngày 17/12/2026: server `npm test` có 45 test pass (bộ tích hợp cần DB bị bỏ qua khi không có DB test); `web` typecheck + production build pass; Playwright mock cho Private Progress và production preview pass.

### 7.2. Website tĩnh

```powershell
cd xoaychieu-web
python -m http.server 8765 --bind 127.0.0.1
# http://127.0.0.1:8765/index.html
# http://127.0.0.1:8765/admin.html
# http://127.0.0.1:8765/index.html#/ket-qua
```

Không cần build. Service worker `xoaychieu-v4.1`; muốn kiểm tra offline, mở bằng server local hoặc HTTPS rồi tải lại 1–2 lần.

### 7.3. Bộ tĩnh/Apps Script di sản

```powershell
$env:PYTHONUTF8='1'
python build.py
npm test
python package_source.py   # chỉ khi cần đóng gói
```

### 7.4. CI và kiểm tra bí mật

- CI chạy tự động khi push/PR main; không chạy `gh-pages`/`ducdz`.
- `tools/scan-secrets.mjs` đọc `git ls-files`; cần Git trong PATH. Trên máy này dùng Git trong bản SSMS; không in token.
- Không thêm bí mật vào file, log, ảnh hay commit message.

---

## 8. Git, GitHub và triển khai — ghi chú môi trường

Tại thời điểm 17/12/2026 trên máy phát hành:

- `git` không có trong PATH. Bản dùng được:
  `C:\Program Files\Microsoft SQL Server Management Studio 21\Release\Common7\IDE\CommonExtensions\Microsoft\TeamFoundation\Team Explorer\Git\cmd\git.exe`.
- `gh.exe` có ở `C:\Program Files\GitHub CLI\gh.exe` nhưng chưa đăng nhập. Windows Credential Manager có credential `git:https://github.com`; Git dùng được để push. **Không in/ghi token**; nếu gọi API, lấy credential trong biến cục bộ, không echo.
- Remote push có quyền admin/push (xác nhận ngày 17/12/2026).
- Production chính: `https://xoaychieu.ducdz.top` (health 200 ngày 17/12/2026), nhưng giao diện vẫn là bản trước 4.0. Có `compose.yaml` cho Arcane/Docker và `deploy/*.sh` cho đường VPS; kiểm tra quy trình thực tế trước khi chạy.
- Website Admin & Survey chưa có URL public; `gh-pages` không chứa website này.
- Các artifact cũ không commit: patch/bundle/zip cập nhật; `web/dist` được ignore; `dist/` của bộ tĩnh di sản được track.
- Tài liệu lịch sử: `HUONG_DAN_TRIEN_KHAI.md` (root), `MA_NGUON_CHI_TIET.md`, `docs/HUONG_DAN_DOC_CODE*.md`, `docs/DEPLOYMENT_CHECKLIST.md` — dùng cho 2.8.x, không dùng làm mô tả 4.0.

---

## 9. Việc còn lại và rủi ro đã biết

1. **Deploy production 4.0.0**: chưa thực hiện; cần build web, chạy migration 0006, cập nhật server và kiểm tra thực tế.
2. **Deploy website tĩnh**: chưa có URL public; nên chọn Netlify/GitHub Pages/khác và ghi lại URL. Không tự dùng nhánh `gh-pages` hiện có.
3. **Kiểm toán bảo mật 4.0**: báo cáo hiện có là 3.0.0; website dùng nhiều `innerHTML` và external config cần rà soát bổ sung.
4. **Test tự động**: web chưa có unit/UI test; website chưa có test; cần bổ sung nếu tiếp tục nâng cấp lớn.
5. **Dữ liệu production**: chưa chạy test tích hợp với DB thật; trước khi deploy phải kiểm tra migration và các API.
6. **Tài liệu Word/PDF cũ**: không tự đồng bộ; tài liệu Markdown mới là nguồn cập nhật. 
7. **Bản local ngoài repo** của website có thể bị lệch; luôn xác định bản chuẩn trước khi sửa.
8. **Survey Bản 5.1** phải được giữ nguyên nếu chỉ nâng giao diện; thay đổi câu hỏi/thang đo cần quy trình nghiên cứu riêng.

---

## 10. Checklist cho model kế nhiệm

- [ ] Đọc `AGENTS.md`, `README.md`, tài liệu này, `CHANGELOG.md`.
- [ ] Kiểm tra `git status`, nhánh hiện tại, remote; không làm mất thay đổi chưa commit.
- [ ] Xác định mình đang sửa app chính, website tĩnh, hay đường lùi Apps Script.
- [ ] Nếu sửa UI: giữ nguyên API/CSV/Sheets/embed; kiểm tra desktop/mobile, light/dark, reduced-motion.
- [ ] Nếu sửa dữ liệu: thêm migration mới, không sửa migration cũ; cập nhật test và tài liệu.
- [ ] Nếu sửa website: giữ Survey Bản 5.1, CSV headers, `XC.*`, `fileText`, luồng gửi phiếu; bump cache service worker.
- [ ] Chạy các lệnh kiểm tra phù hợp; stage; chạy `scan-secrets`; review diff.
- [ ] Commit theo Conventional Commits; cập nhật version/changelog; tag và push nếu được phép.
- [ ] Deploy/kiểm tra production là bước riêng — không ngầm hiểu rằng push GitHub đã deploy.
