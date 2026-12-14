-- =====================================================================
--  0005 — Module Test (trắc nghiệm, chấm tự động) và Kho học liệu mở rộng
--         (Hoạt hình / Sổ tay / Truyện tranh / Game).
--
--  Nguyên tắc: không có cột họ tên. Bài test định danh bằng Mã tự tạo + Lớp.
--  Kết quả test lưu DB và có hàng đợi đồng bộ tab Google Sheet riêng.
-- =====================================================================

begin;

-- ------------------------------------------------------------- Bài test
-- Câu hỏi lưu dạng JSONB (mảng) để quản trị thêm/sửa cả đề trong một lần:
--   [{ "id": "<uuid>", "noiDung": "...",
--      "luaChon": [{"khoa":"A","nhan":"..."}, ...],
--      "dapAnDung": "A", "giaiThich": "..." }]
create table if not exists tests (
  id             uuid primary key default gen_random_uuid(),
  tieu_de        text not null,
  mo_ta          text not null default '',
  thu_tu         int not null default 0,
  dang_mo        boolean not null default false,
  thoi_gian_phut int check (thoi_gian_phut is null or thoi_gian_phut between 1 and 600),
  cau_hoi        jsonb not null default '[]'::jsonb check (jsonb_typeof(cau_hoi) = 'array'),
  tao_luc        timestamptz not null default now(),
  cap_nhat_luc   timestamptz not null default now(),
  cap_nhat_boi   uuid references users(id) on delete set null
);

create index if not exists tests_thu_tu_idx on tests (thu_tu, cap_nhat_luc desc);

-- Mỗi lần nộp là một dòng; giữ snapshot tên bài và chi tiết để thống kê.
-- test_id có thể null nếu quản trị xoá đề, bài làm vẫn còn.
create table if not exists test_attempts (
  id                 uuid primary key,
  test_id            uuid references tests(id) on delete set null,
  student_id         uuid references students(id) on delete set null,
  ma_hoc_sinh        text not null,
  lop                text not null,
  ten_bai_test       text not null,
  diem               numeric(8,2) not null default 0,
  diem_toi_da        numeric(8,2) not null default 0,
  so_cau_dung        int not null default 0,
  tong_so_cau        int not null default 0,
  thoi_gian_lam_giay int check (thoi_gian_lam_giay is null or thoi_gian_lam_giay between 0 and 86400),
  thoi_gian_nop      timestamptz not null default now(),
  chi_tiet           jsonb not null default '[]'::jsonb
);

create index if not exists test_attempts_test_idx on test_attempts (test_id, thoi_gian_nop desc);
create index if not exists test_attempts_student_idx on test_attempts (student_id, thoi_gian_nop desc);
create index if not exists test_attempts_lop_idx on test_attempts (lop, thoi_gian_nop desc);

-- Hàng đợi đồng bộ kết quả test sang tab Google Sheet riêng (mặc định BaiTest).
create table if not exists test_sheet_outbox (
  attempt_id uuid primary key references test_attempts(id) on delete cascade,
  trang_thai text not null default 'cho' check (trang_thai in ('cho', 'da_gui', 'loi')),
  so_lan_thu int not null default 0 check (so_lan_thu >= 0),
  loi        text,
  tao_luc    timestamptz not null default now(),
  gui_luc    timestamptz,
  thu_sau    timestamptz not null default now()
);

create index if not exists test_sheet_outbox_cho_idx on test_sheet_outbox (trang_thai, thu_sau);

-- --------------------------------------------------- Kho học liệu mở rộng
-- danh_muc: hoat_hinh | so_tay | truyen_tranh | game
-- url_chinh: link video / PDF / game (Google Drive, YouTube, URL tĩnh hoặc
--            /api/hoc-lieu/tep/<id> sau khi tải tệp lên).
-- noi_dung:  JSONB { "trang": ["url ảnh trang", ...], "cheDoDoc": "cuon"|"lat" }
create table if not exists resources (
  id           uuid primary key default gen_random_uuid(),
  danh_muc     text not null check (danh_muc in ('hoat_hinh', 'so_tay', 'truyen_tranh', 'game')),
  tieu_de      text not null,
  mo_ta        text not null default '',
  anh_bia      text not null default '',
  thu_tu       int not null default 0,
  cong_khai    boolean not null default false,
  url_chinh    text not null default '',
  noi_dung     jsonb not null default '{}'::jsonb,
  tao_luc      timestamptz not null default now(),
  cap_nhat_luc timestamptz not null default now(),
  cap_nhat_boi uuid references users(id) on delete set null
);

create index if not exists resources_danh_muc_idx on resources (danh_muc, cong_khai, thu_tu);

-- Tệp tải lên của quản trị (ảnh bìa, PDF sổ tay, ảnh trang truyện).
-- Giới hạn 15 MB; ảnh bìa/ảnh trang được nén phía trình duyệt trước khi gửi.
create table if not exists resource_files (
  id         uuid primary key default gen_random_uuid(),
  ten_tep    text,
  kieu_mime  text not null check (kieu_mime in ('image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf')),
  kich_thuoc int not null check (kich_thuoc > 0 and kich_thuoc <= 15728640),
  du_lieu    bytea not null,
  tao_luc    timestamptz not null default now()
);

commit;
