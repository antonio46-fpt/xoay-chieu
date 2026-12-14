/**
 * Link ảnh công khai có chữ ký, dùng cho cột "Link ảnh" trong Google Sheet.
 *
 *   GET /api/tai-lieu/:id?k=<hmac>
 *
 * Không cần đăng nhập, nhưng phải có chữ ký HMAC đúng với id. Nhờ vậy nhóm
 * nghiên cứu mở được ảnh từ Sheet, còn người ngoài không đoán được link.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { queryOne } from '../db.ts';
import type { PhuThuocRoute } from '../auth/routes.ts';
import { kiemKyTaiLieu } from '../security/media.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function mediaRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db, config } = opts;

  app.get('/tai-lieu/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const { k } = request.query as { k?: string };

    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy tài liệu.' });
    }
    if (!kiemKyTaiLieu(id, k, config.COOKIE_SECRET)) {
      return reply.code(403).send({ error: 'KHONG_DU_QUYEN', message: 'Link không hợp lệ.' });
    }

    const row = await queryOne<{ kieu_mime: string; du_lieu: Buffer }>(
      db,
      `select kieu_mime, du_lieu from uploads where id = $1`,
      [id]
    );
    if (!row) return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy tài liệu.' });

    return reply
      .type(row.kieu_mime)
      .header('cache-control', 'private, max-age=300')
      .send(Buffer.from(row.du_lieu));
  });
}
