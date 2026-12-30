-- =====================================================================
-- 0010: Hồ sơ hành trình học sinh (nhật ký + phòng tranh + trạm tranh biện)
--   - Gắn mỗi bài tranh biện với học sinh (mã học sinh + lớp như Nhật kí).
--   - Thêm bảng phòng tranh: cách hiểu đầu tiên, sau khi đọc tên/nghe góc
--     nhìn khác, mình đã sửa gì, vì sao; kèm mức thẻ gợi ý đã mở.
--   - Không lưu họ tên.
-- =====================================================================
begin;

alter table tram_tranh_bien_bai
  add column if not exists student_id uuid references students(id) on delete set null,
  add column if not exists class_id uuid references classes(id) on delete set null,
  add column if not exists school_id uuid references schools(id) on delete set null,
  add column if not exists ma_hoc_sinh text not null default '',
  add column if not exists lop text not null default '',
  add column if not exists truong text not null default '',
  add column if not exists muc_goi_y int not null default 0,
  add column if not exists goi_y_da_mo jsonb not null default '[]'::jsonb;

create index if not exists tram_tranh_bien_bai_student_idx on tram_tranh_bien_bai (student_id, tao_luc desc);
create index if not exists tram_tranh_bien_bai_class_idx on tram_tranh_bien_bai (class_id, tao_luc desc);
create unique index if not exists tram_tranh_bien_bai_hs_tram_uidx
  on tram_tranh_bien_bai (student_id, loai, tram_so)
  where student_id is not null;

create table if not exists phong_tranh_bai (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references students(id) on delete cascade,
  class_id       uuid not null references classes(id) on delete restrict,
  school_id      uuid not null references schools(id) on delete restrict,
  ma_hoc_sinh    text not null,
  lop            text not null,
  truong         text not null default '',
  tranh_key      text not null,
  tranh_ten      text not null default '',
  cach_hieu_dau  text not null default '',
  cach_hieu_sau  text not null default '',
  sua_gi         text not null default '',
  vi_sao         text not null default '',
  muc_goi_y      int not null default 0,
  goi_y_da_mo    jsonb not null default '[]'::jsonb,
  tao_luc        timestamptz not null default now(),
  cap_nhat_luc   timestamptz not null default now(),
  unique (student_id, tranh_key)
);

create index if not exists phong_tranh_bai_class_idx on phong_tranh_bai (class_id, cap_nhat_luc desc);
create index if not exists phong_tranh_bai_cap_nhat_idx on phong_tranh_bai (cap_nhat_luc desc);

commit;
