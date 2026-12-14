-- =====================================================================
--  0004 — Đợt thực nghiệm mới: phân luồng theo mã lớp (N/G), Thẻ trục,
--  Gợi ý 3 mức, Nhật ký 3 dòng, Cầu nối 3 nhịp, Hỏi 1 – Nhận 1 – Sửa 1,
--  ảnh Bản 1/Bản 2 tuần 4, và hàng đợi đồng bộ Google Sheet.
--
--  Nguyên tắc: KHÔNG có cột họ tên. Mọi định danh dùng mã tự tạo (students.ma).
--  Bài nộp vẫn bất biến; các cột mới chỉ được ghi lúc INSERT.
-- =====================================================================

begin;

-- ------------------------------------------------ chế độ theo mã lớp
-- Mỗi lớp thuộc đúng một chế độ:
--   G = Gốc      — giao diện và luồng cũ, không có phần nâng cấp.
--   N = Nâng cấp — bật Thẻ trục, Gợi ý 3 mức, Nhật ký 3 dòng, ...
alter table classes
  add column if not exists che_do text not null default 'G'
  check (che_do in ('N', 'G'));

comment on column classes.che_do is 'Chế độ hoạt động của lớp: G (gốc) hoặc N (nâng cấp)';

-- --------------------------------------------------- ảnh học sinh tải lên
-- Chỉ dùng cho Bản 1 / Bản 2 tuần 4 ở chế độ N. Ảnh đã được nén phía
-- trình duyệt trước khi gửi lên; máy chủ kiểm lại dung lượng và chữ ký tệp.
create table if not exists uploads (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references students(id) on delete cascade,
  ten_tep      text,
  kieu_mime    text not null check (kieu_mime in ('image/jpeg', 'image/png', 'image/webp')),
  kich_thuoc   int not null check (kich_thuoc > 0 and kich_thuoc <= 2097152),
  du_lieu      bytea not null,
  tao_luc      timestamptz not null default now()
);

create index if not exists uploads_student_idx on uploads (student_id, tao_luc desc);

comment on table uploads is 'Ảnh học sinh gửi kèm Bản 1/Bản 2 (tuần 4, chế độ N)';

-- --------------------------------------------------- cột mới cho bài nộp
-- Thông tin chung
alter table submissions
  add column if not exists che_do text not null default 'G'
  check (che_do in ('N', 'G'));
alter table submissions add column if not exists buoi text;

-- Thẻ trục + Đổi cách làm
alter table submissions add column if not exists truc_muc_tieu text;
alter table submissions add column if not exists truc_tro_ngai text;
alter table submissions add column if not exists truc_ke_hoach text;
alter table submissions add column if not exists doi_cach_lam boolean not null default false;
alter table submissions add column if not exists doi_cach_tra_loi text;
alter table submissions add column if not exists doi_cach_ly_do text;

-- Gợi ý 3 mức ở bước Thử: mức cao nhất đã mở (0–3)
alter table submissions add column if not exists goi_y_muc int not null default 0
  check (goi_y_muc between 0 and 3);

-- Nghĩ: Nhật ký 3 dòng + câu hỏi tự đặt (tuần 3–4)
alter table submissions add column if not exists nghi_vap text;
alter table submissions add column if not exists nghi_vi_sao text;
alter table submissions add column if not exists nghi_vi_sao_khac text;
alter table submissions add column if not exists nghi_lan_sau text;
alter table submissions add column if not exists cau_hoi_tu_dat text;

-- Nói: Cầu nối 3 nhịp
alter table submissions add column if not exists noi_giong_nhau text;
alter table submissions add column if not exists noi_nguyen_li text;
alter table submissions add column if not exists noi_dung_khac text;

-- Chia sẻ: Hỏi 1 – Nhận 1 – Sửa 1
alter table submissions add column if not exists chia_se_hoi text;
alter table submissions add column if not exists chia_se_nhan text;
alter table submissions add column if not exists chia_se_sua text;

-- Chia sẻ tuần 4: Bản 1 và Bản 2 (mỗi bản là văn bản hoặc ảnh)
alter table submissions add column if not exists ban_1_van_ban text;
alter table submissions add column if not exists ban_1_anh_id uuid references uploads(id);
alter table submissions add column if not exists ban_2_van_ban text;
alter table submissions add column if not exists ban_2_anh_id uuid references uploads(id);

comment on column submissions.che_do is 'Chế độ của lớp tại thời điểm nộp: G hoặc N';
comment on column submissions.goi_y_muc is 'Mức gợi ý cao nhất học sinh đã mở ở bước Thử: 0, 1, 2 hoặc 3';

-- ------------------------------------------------ hàng đợi Google Sheet
-- Mỗi bài nộp sinh đúng một dòng chờ. Worker gửi lần lượt, thử lại khi lỗi;
-- Google Apps Script dùng LockService và cột ID nộp để chống ghi trùng.
create table if not exists sheet_outbox (
  submission_id uuid primary key references submissions(id) on delete cascade,
  trang_thai    text not null default 'cho' check (trang_thai in ('cho', 'da_gui', 'loi')),
  so_lan_thu    int not null default 0 check (so_lan_thu >= 0),
  loi           text,
  tao_luc       timestamptz not null default now(),
  gui_luc       timestamptz,
  thu_sau       timestamptz not null default now()
);

create index if not exists sheet_outbox_cho_idx on sheet_outbox (trang_thai, thu_sau);

commit;
