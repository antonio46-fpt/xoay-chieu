-- =====================================================================
-- 0011: Bài làm Học liệu Nhật ký (32 trạm, Đối thoại cổ tích, phiếu Buổi 5–6)
--
--   - Mỗi dòng là câu trả lời của một học sinh cho một câu hỏi của một học liệu.
--   - Gắn học sinh + lớp như Nhật kí; không lưu họ tên.
--   - trang_thai: 'nhap' (lưu nháp) | 'nop' (đã nộp).
--   - diem_muc 1–3 và nhan_xet_gv do giáo viên chấm trong trang Hành trình.
--   - Khóa cố định (student_id, id_hoc_lieu, so_cau) để lưu lại không mất bài.
-- =====================================================================
begin;

create table if not exists bai_lam_hoc_lieu (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references students(id) on delete cascade,
  class_id         uuid not null references classes(id) on delete restrict,
  school_id        uuid not null references schools(id) on delete restrict,
  ma_hoc_sinh      text not null,
  lop              text not null,
  truong           text not null default '',
  id_hoc_lieu      text not null,
  so_cau           integer not null check (so_cau between 1 and 100),
  noi_dung_tra_loi text not null default '',
  lua_chon         jsonb not null default '[]'::jsonb,
  trang_thai       text not null default 'nhap' check (trang_thai in ('nhap', 'nop')),
  thoi_gian        timestamptz not null default now(),
  diem_muc         smallint check (diem_muc between 1 and 3),
  nhan_xet_gv      text,
  unique (student_id, id_hoc_lieu, so_cau)
);

create index if not exists bai_lam_hoc_lieu_class_idx on bai_lam_hoc_lieu (class_id, thoi_gian desc);
create index if not exists bai_lam_hoc_lieu_thoi_gian_idx on bai_lam_hoc_lieu (thoi_gian desc);
create index if not exists bai_lam_hoc_lieu_hoc_lieu_idx on bai_lam_hoc_lieu (id_hoc_lieu, so_cau);

commit;
