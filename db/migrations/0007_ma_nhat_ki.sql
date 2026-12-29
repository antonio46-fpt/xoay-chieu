-- =====================================================================
-- 0007: Đăng nhập bằng mã nhật kí — bảng mã phụ (alias) cho học sinh.
-- Mã chính nằm ở students.ma; mã phụ (các cách gõ khác đã chấp nhận)
-- nằm ở bảng này và được quy về cùng hồ sơ học sinh.
-- =====================================================================
begin;

create table if not exists student_code_aliases (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  alias      text not null,
  tao_luc    timestamptz not null default now(),
  unique (student_id, alias)
);

create index if not exists student_code_aliases_alias_idx on student_code_aliases (upper(alias));

commit;
