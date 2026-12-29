-- =====================================================================
-- 0008: Cho phép mã nhật kí trùng nhau giữa các lớp khác nhau trong cùng trường.
-- Trước đây students unique (school_id, ma). Thực tế đợt 2 có mã trùng giữa
-- 10A2 và 10A4; danh tính được phân biệt theo lớp. Đổi ràng buộc sang
-- unique (class_id, ma).
-- =====================================================================
begin;

do $$
declare
  r record;
begin
  for r in
    select conname
      from pg_constraint
     where conrelid = 'students'::regclass
       and contype = 'u'
  loop
    execute format('alter table students drop constraint %I', r.conname);
  end loop;
end $$;

create unique index if not exists students_class_ma_uidx on students (class_id, ma);

commit;
