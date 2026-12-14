/**
 * Kho học liệu mở rộng — API học sinh, quản trị và phục vụ tệp tải lên.
 *
 * Bốn danh mục: hoat_hinh (video), so_tay (PDF/ảnh), truyen_tranh (các trang
 * ảnh), game (iframe HTML5). Dữ liệu đọc động từ bảng `resources` để quản trị
 * bổ sung dần nội dung mà không cần sửa/ship lại mã nguồn.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PhuThuocRoute } from '../auth/routes.ts';
import { ghiNhatKy, yeuCauPhien, yeuCauQuyen } from '../auth/guard.ts';
import { transaction, query, queryOne } from '../db.ts';
import {
  kiemTraHocLieu,
  kieuTepTheoChuKy,
  type DuLieuHocLieu,
  type NoiDungHocLieu
} from '../hocLieu.ts';
import { ResourceImportSchema, ResourceSchema, ResourceUploadSchema, type ResourceInput } from '../validation.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TEP_TOI_DA_BYTE = 15 * 1024 * 1024; // khớp check trong migration 0005

type HangHocLieu = {
  id: string;
  danh_muc: string;
  tieu_de: string;
  mo_ta: string;
  anh_bia: string;
  thu_tu: number;
  cong_khai: boolean;
  url_chinh: string;
  noi_dung: unknown;
  cap_nhat_luc: Date;
};

const COT_HOC_LIEU = `id, danh_muc, tieu_de, mo_ta, anh_bia, thu_tu, cong_khai, url_chinh, noi_dung, cap_nhat_luc`;

function hocLieuApi(r: HangHocLieu): Record<string, unknown> {
  const nd = (r.noi_dung && typeof r.noi_dung === 'object' ? r.noi_dung : {}) as Record<string, unknown>;
  const trang = Array.isArray(nd.trang) ? nd.trang.filter((x): x is string => typeof x === 'string') : [];
  const cheDoDoc = nd.cheDoDoc === 'lat' || nd.cheDoDoc === 'cuon' ? nd.cheDoDoc : undefined;
  return {
    id: r.id,
    danhMuc: r.danh_muc,
    tieuDe: r.tieu_de,
    moTa: r.mo_ta,
    anhBia: r.anh_bia,
    thuTu: r.thu_tu,
    congKhai: r.cong_khai,
    urlChinh: r.url_chinh,
    noiDung: { trang, ...(cheDoDoc ? { cheDoDoc } : {}) },
    capNhatLuc: r.cap_nhat_luc
  };
}

function chuanHoaVao(v: ResourceInput): DuLieuHocLieu {
  const trang = v.noiDung.trang.map(s => s.trim()).filter(Boolean);
  const noiDung: NoiDungHocLieu = { trang };
  if (v.noiDung.cheDoDoc) noiDung.cheDoDoc = v.noiDung.cheDoDoc;
  return {
    danhMuc: v.danhMuc,
    tieuDe: v.tieuDe.trim(),
    moTa: v.moTa,
    anhBia: v.anhBia.trim(),
    urlChinh: v.urlChinh.trim(),
    thuTu: v.thuTu,
    congKhai: v.congKhai,
    noiDung
  };
}

function thamSoGhi(d: DuLieuHocLieu): unknown[] {
  return [
    d.danhMuc,
    d.tieuDe,
    d.moTa,
    d.anhBia,
    d.thuTu,
    d.congKhai,
    d.urlChinh,
    JSON.stringify(d.noiDung)
  ];
}

const DIEU_KIEN_HOC_LIEU = `danh_muc, tieu_de, mo_ta, anh_bia, thu_tu, cong_khai, url_chinh, noi_dung`;

// =====================================================================
//  Học sinh — gắn dưới /api/me/resources
// =====================================================================

export async function studentResourceRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db } = opts;

  app.get('/', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauPhien(request, reply, db))) return;

    const rows = await query<HangHocLieu>(
      db,
      `select ${COT_HOC_LIEU}
         from resources
        where cong_khai = true
        order by danh_muc asc, thu_tu asc, cap_nhat_luc desc`
    );
    return reply.send({ items: rows.map(hocLieuApi) });
  });
}

// =====================================================================
//  Quản trị — gắn dưới /api/admin/resources
// =====================================================================

export async function adminResourceRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db } = opts;

  app.get('/', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauQuyen(request, reply, db, 'content.manage'))) return;

    const rows = await query<HangHocLieu>(
      db,
      `select ${COT_HOC_LIEU}
         from resources
        order by danh_muc asc, thu_tu asc, cap_nhat_luc desc`
    );
    return reply.send({ items: rows.map(hocLieuApi) });
  });

  app.post('/', async (request: FastifyRequest, reply: FastifyReply) => {
    const phien = await yeuCauQuyen(request, reply, db, 'content.manage');
    if (!phien) return;

    const daKiem = ResourceSchema.safeParse(request.body);
    if (!daKiem.success) {
      return reply.code(400).send({
        error: 'DU_LIEU_KHONG_HOP_LE',
        message: 'Học liệu thiếu hoặc sai định dạng.',
        chiTiet: daKiem.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
      });
    }
    const vao = chuanHoaVao(daKiem.data);
    const loi = kiemTraHocLieu(vao);
    if (loi.length > 0) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Nội dung học liệu chưa hợp lệ.', chiTiet: loi });
    }

    const row = await queryOne<HangHocLieu>(
      db,
      `insert into resources (${DIEU_KIEN_HOC_LIEU}, cap_nhat_boi)
       values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
       returning ${COT_HOC_LIEU}`,
      [...thamSoGhi(vao), phien.user.id]
    );
    if (!row) throw new Error('RESOURCE_NOT_CREATED');

    await ghiNhatKy(db, phien.user.id, 'resource.create', 'resource', row.id, { danhMuc: row.danh_muc, tieuDe: row.tieu_de }, request.ip);
    return reply.code(201).send(hocLieuApi(row));
  });

  app.put('/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const phien = await yeuCauQuyen(request, reply, db, 'content.manage');
    if (!phien) return;

    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy học liệu.' });
    }

    const daKiem = ResourceSchema.safeParse(request.body);
    if (!daKiem.success) {
      return reply.code(400).send({
        error: 'DU_LIEU_KHONG_HOP_LE',
        message: 'Học liệu thiếu hoặc sai định dạng.',
        chiTiet: daKiem.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
      });
    }
    const vao = chuanHoaVao(daKiem.data);
    const loi = kiemTraHocLieu(vao);
    if (loi.length > 0) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Nội dung học liệu chưa hợp lệ.', chiTiet: loi });
    }

    const row = await queryOne<HangHocLieu>(
      db,
      `update resources
          set danh_muc = $2, tieu_de = $3, mo_ta = $4, anh_bia = $5, thu_tu = $6,
              cong_khai = $7, url_chinh = $8, noi_dung = $9::jsonb,
              cap_nhat_luc = now(), cap_nhat_boi = $10
        where id = $1
        returning ${COT_HOC_LIEU}`,
      [id, ...thamSoGhi(vao), phien.user.id]
    );
    if (!row) return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy học liệu.' });

    await ghiNhatKy(db, phien.user.id, 'resource.update', 'resource', row.id, { danhMuc: row.danh_muc, tieuDe: row.tieu_de, congKhai: row.cong_khai }, request.ip);
    return reply.send(hocLieuApi(row));
  });

  app.delete('/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const phien = await yeuCauQuyen(request, reply, db, 'content.manage');
    if (!phien) return;

    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy học liệu.' });
    }
    const row = await queryOne<{ id: string; tieu_de: string }>(
      db,
      `delete from resources where id = $1 returning id, tieu_de`,
      [id]
    );
    if (!row) return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy học liệu.' });

    await ghiNhatKy(db, phien.user.id, 'resource.delete', 'resource', row.id, { tieuDe: row.tieu_de }, request.ip);
    return reply.send({ ok: true });
  });

  // Nhập hàng loạt từ JSON (ví dụ dán mảng 50 học liệu từ Google Drive).
  app.post('/import', async (request: FastifyRequest, reply: FastifyReply) => {
    const phien = await yeuCauQuyen(request, reply, db, 'content.manage');
    if (!phien) return;

    const daKiem = ResourceImportSchema.safeParse(request.body);
    if (!daKiem.success) {
      return reply.code(400).send({
        error: 'DU_LIEU_KHONG_HOP_LE',
        message: 'Danh sách JSON không hợp lệ.',
        chiTiet: daKiem.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
      });
    }

    const daChuanHoa = daKiem.data.items.map(chuanHoaVao);
    const loiTatCa: string[] = [];
    daChuanHoa.forEach((d, i) => {
      for (const l of kiemTraHocLieu(d)) loiTatCa.push(`Phần tử ${i + 1} (${d.tieuDe || 'không tên'}): ${l}`);
    });
    if (loiTatCa.length > 0) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Một số học liệu chưa hợp lệ.', chiTiet: loiTatCa.slice(0, 60) });
    }

    let daTao = 0;
    let daCapNhat = 0;
    await transaction(db, async client => {
      for (let i = 0; i < daChuanHoa.length; i++) {
        const d = daChuanHoa[i];
        const idNhap = daKiem.data.items[i].id;
        if (idNhap && UUID_RE.test(idNhap)) {
          const capNhat = await client.query(
            `update resources
                set danh_muc = $2, tieu_de = $3, mo_ta = $4, anh_bia = $5, thu_tu = $6,
                    cong_khai = $7, url_chinh = $8, noi_dung = $9::jsonb,
                    cap_nhat_luc = now(), cap_nhat_boi = $10
              where id = $1`,
            [idNhap, ...thamSoGhi(d), phien.user.id]
          );
          if (capNhat.rowCount && capNhat.rowCount > 0) {
            daCapNhat += 1;
            continue;
          }
        }
        await client.query(
          `insert into resources (${DIEU_KIEN_HOC_LIEU}, cap_nhat_boi)
           values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)`,
          [...thamSoGhi(d), phien.user.id]
        );
        daTao += 1;
      }
    });

    await ghiNhatKy(db, phien.user.id, 'resource.import', 'resource', null, { daTao, daCapNhat }, request.ip);
    return reply.send({ ok: true, daTao, daCapNhat });
  });

  // Tải tệp lên (ảnh bìa, PDF sổ tay, ảnh trang truyện) — base64 trong JSON.
  app.post(
    '/files',
    {
      bodyLimit: 22_000_000,
      config: { rateLimit: { max: 60, timeWindow: '1 minute' } }
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const phien = await yeuCauQuyen(request, reply, db, 'content.manage');
      if (!phien) return;

      const daKiem = ResourceUploadSchema.safeParse(request.body);
      if (!daKiem.success) {
        return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Tệp gửi lên sai định dạng.' });
      }

      const base64 = daKiem.data.duLieuBase64.replace(/^data:[^;]+;base64,/, '');
      const duLieu = Buffer.from(base64, 'base64');
      if (duLieu.length === 0 || duLieu.length > TEP_TOI_DA_BYTE) {
        return reply.code(413).send({ error: 'TEP_QUA_LON', message: 'Tệp vượt quá 15 MB. Hãy nén hoặc dùng link Google Drive.' });
      }

      const kieuMime = kieuTepTheoChuKy(duLieu);
      if (!kieuMime || kieuMime !== daKiem.data.kieuMime) {
        return reply.code(400).send({ error: 'TEP_KHONG_HOP_LE', message: 'Tệp không đúng định dạng ảnh/PDF được hỗ trợ.' });
      }

      const row = await queryOne<{ id: string }>(
        db,
        `insert into resource_files (ten_tep, kieu_mime, kich_thuoc, du_lieu)
         values ($1, $2, $3, $4) returning id`,
        [daKiem.data.tenTep ?? null, kieuMime, duLieu.length, duLieu]
      );
      if (!row) throw new Error('RESOURCE_FILE_NOT_SAVED');

      await ghiNhatKy(db, phien.user.id, 'resource.file', 'resource_file', row.id, { kieuMime, kichThuoc: duLieu.length }, request.ip);
      return reply.code(201).send({ id: row.id, url: `/api/hoc-lieu/tep/${row.id}` });
    }
  );
}

// =====================================================================
//  Phục vụ tệp học liệu — gắn dưới /api/hoc-lieu
// =====================================================================

export async function resourceFileRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db } = opts;

  app.get('/tep/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauPhien(request, reply, db))) return;

    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy tệp.' });
    }
    const row = await queryOne<{ ten_tep: string | null; kieu_mime: string; du_lieu: Buffer }>(
      db,
      `select ten_tep, kieu_mime, du_lieu from resource_files where id = $1`,
      [id]
    );
    if (!row) return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy tệp.' });

    const duoi =
      row.kieu_mime === 'application/pdf'
        ? 'pdf'
        : row.kieu_mime === 'image/png'
          ? 'png'
          : row.kieu_mime === 'image/webp'
            ? 'webp'
            : row.kieu_mime === 'image/gif'
              ? 'gif'
              : 'jpg';
    const ten = (row.ten_tep?.trim() || `hoc-lieu.${duoi}`).replace(/[\r\n"\\]/g, '_').slice(0, 140);
    const ascii =
      ten
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\x20-\x7e]/g, '')
        .replace(/["\\;]/g, '_')
        .trim() || `hoc-lieu.${duoi}`;

    const tai = typeof (request.query as { tai?: unknown }).tai === 'string' &&
      ['1', 'true'].includes(String((request.query as { tai?: unknown }).tai));
    const disposition = tai ? 'attachment' : 'inline';

    return reply
      .type(row.kieu_mime)
      .header('cache-control', 'private, max-age=300')
      .header('content-disposition', `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(ten)}`)
      // Cho phép nhúng cùng origin (iframe PDF trong Sổ tay) dù API mặc định chặn.
      .header('x-frame-options', 'SAMEORIGIN')
      .header('content-security-policy', "frame-ancestors 'self'")
      .send(Buffer.from(row.du_lieu));
  });
}
