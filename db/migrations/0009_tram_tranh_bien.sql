-- =====================================================================
-- 0009: Lưu bài gửi từ các phần tranh biện ngoài nhật ký
--   - loai = 'tram': 13 trạm tranh biện Ngữ văn (trang jouna.agility.ink)
--   - loai = 'the' : phiếu đổi/giữ ý của Agility Debate (Thẻ trạm)
-- Không lưu họ tên, IP hay tài khoản; học sinh chỉ có thể ghi mã tự đặt.
-- =====================================================================
begin;

create table if not exists tram_tranh_bien_bai (
  id          uuid primary key default gen_random_uuid(),
  loai        text not null default 'tram' check (loai in ('tram', 'the')),
  tram_so     text not null,
  tram_ten    text not null default '',
  phe_dau     text not null default '',
  ket_thuc    text not null default '',
  ma_tu_dat   text not null default '',
  tra_loi     jsonb not null default '{}'::jsonb,
  tao_luc     timestamptz not null default now()
);

create index if not exists tram_tranh_bien_bai_tao_luc_idx on tram_tranh_bien_bai (tao_luc desc);
create index if not exists tram_tranh_bien_bai_loai_idx on tram_tranh_bien_bai (loai, tram_so);

commit;
