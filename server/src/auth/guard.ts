/**
 * Hàm kiểm tra phiên/quyền dùng chung cho các route mới (Test, Học liệu).
 */
import type { FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { can, type Quyen } from '../policy.ts';
import { phienHienTai } from './routes.ts';
import type { PhienHopLe } from './service.ts';

/** Yêu cầu đã đăng nhập (mọi vai). Trả null và đã gửi 401 nếu chưa. */
export async function yeuCauPhien(
  request: FastifyRequest,
  reply: FastifyReply,
  db: pg.Pool
): Promise<PhienHopLe | null> {
  const phien = await phienHienTai(request, db);
  if (!phien) {
    reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });
    return null;
  }
  return phien;
}

/** Yêu cầu quyền quản trị theo bảng quyền tĩnh. Học sinh luôn bị chặn. */
export async function yeuCauQuyen(
  request: FastifyRequest,
  reply: FastifyReply,
  db: pg.Pool,
  quyen: Quyen
): Promise<PhienHopLe | null> {
  const phien = await phienHienTai(request, db);
  if (!phien) {
    reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });
    return null;
  }
  if (phien.user.role === 'student' || !can(phien.user.role, quyen)) {
    reply.code(403).send({
      error: 'KHONG_DU_QUYEN',
      message: 'Tài khoản không có quyền cho thao tác này.'
    });
    return null;
  }
  return phien;
}

export async function ghiNhatKy(
  db: pg.Pool,
  actorId: string,
  hanhDong: string,
  doiTuong: string,
  doiTuongId: string | null,
  duLieu: Record<string, unknown>,
  ip: string | null
): Promise<void> {
  await db.query(
    `insert into audit_log (actor_id, hanh_dong, doi_tuong, doi_tuong_id, du_lieu, ip)
     values ($1, $2, $3, $4, $5, $6)`,
    [actorId, hanhDong, doiTuong, doiTuongId, JSON.stringify(duLieu), ip]
  );
}
