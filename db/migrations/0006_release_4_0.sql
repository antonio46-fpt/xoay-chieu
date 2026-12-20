-- =====================================================================
--  0006 — Xoay Chiều 4.0.0: phiên bản ứng dụng trong settings
--
--  Bản 4.0.0 là bản phát hành giao diện dữ liệu (Private Progress,
--  Admin & Survey v5.1 / CSV). Không thay đổi lược đồ nghiệp vụ; chỉ
--  đồng bộ metadata phiên bản cho cả cài đặt mới và cài đặt đang chạy.
-- =====================================================================

begin;

insert into settings (khoa, gia_tri)
values ('phien_ban_app', '"4.0.0"'::jsonb)
on conflict (khoa) do update
  set gia_tri = excluded.gia_tri,
      cap_nhat_luc = now();

commit;
