/**
 * API cho các phần tranh biện ngoài nhật ký (trang tĩnh jouna.agility.ink).
 *
 *   POST /api/hoc-lieu/tram-tranh-bien          — học sinh gửi bài (mã học sinh + lớp)
 *   GET  /api/admin/tram-tranh-bien             — quản trị/nghiên cứu xem danh sách
 *   GET  /api/admin/tram-tranh-bien/xuat.csv    — xuất CSV
 *
 * Bài gửi được lưu trong PostgreSQL của Xoay Chiều (bảng tram_tranh_bien_bai),
 * gắn với học sinh như bài Nhật kí; không lưu họ tên hay IP.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { PhuThuocRoute } from '../auth/routes.ts';
import { yeuCauQuyen } from '../auth/guard.ts';
import { query, queryOne } from '../db.ts';
import { ghiCsv } from '../lib/csv.ts';
import {
  BaiTranhBienSchema,
  COT_CSV_TRA_LOI,
  NHAN_LOAI,
  NHAN_PHE,
  baiTranhBienRong,
  chuanHoaBaiTranhBien,
  type LoaiTranhBien
} from '../tramTranhBien.ts';
import {
  nhanGoiYDaMo,
  nhanMucGoiYTram,
  quaHanNopMoi,
  thongBaoHetHan,
  timHocSinhTheoMa
} from '../hocLieuHan.ts';

type HangBai = {
  id: string;
  loai: LoaiTranhBien;
  tram_so: string;
  tram_ten: string;
  phe_dau: string;
  ket_thuc: string;
  ma_tu_dat: string;
  tra_loi: Record<string, string> | null;
  muc_goi_y: number;
  goi_y_da_mo: unknown;
  ma_hoc_sinh: string;
  lop: string;
  truong: string;
  tao_luc: Date;
};

const COT_BAI = `id, loai, tram_so, tram_ten, phe_dau, ket_thuc, ma_tu_dat, tra_loi,
  muc_goi_y, goi_y_da_mo, ma_hoc_sinh, lop, truong, tao_luc`;

function baiApi(r: HangBai): Record<string, unknown> {
  const traLoi: Record<string, string> = {};
  if (r.tra_loi && typeof r.tra_loi === 'object') {
    for (const [k, v] of Object.entries(r.tra_loi)) {
      if (typeof v === 'string') traLoi[k] = v;
    }
  }
  return {
    id: r.id,
    loai: r.loai,
    nhanLoai: NHAN_LOAI[r.loai] ?? r.loai,
    tramSo: r.tram_so,
    tramTen: r.tram_ten,
    maHocSinh: r.ma_hoc_sinh,
    lop: r.lop,
    truong: r.truong,
    pheDau: r.phe_dau,
    ketThuc: r.ket_thuc,
    maTuDat: r.ma_tu_dat,
    traLoi,
    mucGoiY: r.muc_goi_y,
    mucGoiYNhan: nhanMucGoiYTram(r.muc_goi_y),
    goiYDaMo: r.goi_y_da_mo,
    goiYDaMoNhan: nhanGoiYDaMo('tram', r.goi_y_da_mo),
    thoiGianNop: r.tao_luc
  };
}

function dinhDangNgay(ngay: Date): string {
  const d = ngay instanceof Date ? ngay : new Date(String(ngay));
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh'
  });
}

function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, '\\$&');
}

const DanhSachQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  loai: z.enum(['tram', 'the']).optional(),
  q: z.string().trim().max(100).optional()
});

// =====================================================================
//  Học sinh gửi bài — gắn dưới /api/hoc-lieu/tram-tranh-bien
// =====================================================================

export async function publicTramTranhBienRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db, config } = opts;

  app.post(
    '/',
    {
      bodyLimit: 128 * 1024,
      // Một lớp có thể cùng bấm gửi trong vài phút; nới hơn mức chung nhưng vẫn chặn spam.
      config: { rateLimit: { max: 240, timeWindow: '1 minute' } }
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      if (quaHanNopMoi(config)) {
        return reply.code(403).send({ error: 'DA_HET_HAN_NOP_BAI', message: thongBaoHetHan(config) });
      }

      const daKiem = BaiTranhBienSchema.safeParse(request.body);
      if (!daKiem.success) {
        return reply.code(400).send({
          error: 'DU_LIEU_KHONG_HOP_LE',
          message: 'Bài gửi thiếu hoặc sai định dạng.',
          chiTiet: daKiem.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
        });
      }

      // Ô bẫy: bot điền vào thì giả vờ thành công, không ghi gì.
      if (daKiem.data.botField && daKiem.data.botField.trim() !== '') {
        return reply.code(201).send({ ok: true });
      }

      const bai = chuanHoaBaiTranhBien(daKiem.data);
      if (baiTranhBienRong(bai)) {
        return reply.code(400).send({
          error: 'DU_LIEU_KHONG_HOP_LE',
          message: 'Bài gửi chưa có câu trả lời nào.'
        });
      }

      const hs = await timHocSinhTheoMa(db, bai.classId, bai.maHocSinh);
      if (!hs) {
        return reply.code(400).send({
          error: 'SAI_THONG_TIN_HOC_SINH',
          message: 'Mã học sinh hoặc lớp chưa đúng. Em chọn đúng lớp và nhập mã như khi vào Nhật kí nhé.'
        });
      }

      const row = await queryOne<{ id: string; tao_luc: Date }>(
        db,
        `insert into tram_tranh_bien_bai
           (loai, tram_so, tram_ten, phe_dau, ket_thuc, ma_tu_dat, tra_loi,
            student_id, class_id, school_id, ma_hoc_sinh, lop, truong, muc_goi_y, goi_y_da_mo)
         values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12, $13, $14, $15::jsonb)
         on conflict (student_id, loai, tram_so) where student_id is not null
         do update set
           tram_ten = excluded.tram_ten,
           phe_dau = excluded.phe_dau,
           ket_thuc = excluded.ket_thuc,
           ma_tu_dat = excluded.ma_tu_dat,
           tra_loi = excluded.tra_loi,
           school_id = excluded.school_id,
           class_id = excluded.class_id,
           ma_hoc_sinh = excluded.ma_hoc_sinh,
           lop = excluded.lop,
           truong = excluded.truong,
           muc_goi_y = excluded.muc_goi_y,
           goi_y_da_mo = excluded.goi_y_da_mo,
           tao_luc = now()
         returning id, tao_luc`,
        [
          bai.loai,
          bai.tramSo,
          bai.tramTen,
          bai.pheDau,
          bai.ketThuc,
          bai.maTuDat,
          JSON.stringify(bai.traLoi),
          hs.studentId,
          hs.classId,
          hs.schoolId,
          hs.ma,
          hs.lop,
          hs.truong,
          bai.mucGoiY,
          JSON.stringify(bai.goiYDaMo)
        ]
      );
      if (!row) throw new Error('TRAM_TRANH_BIEN_NOT_CREATED');

      return reply.code(201).send({ ok: true, id: row.id, thoiGianNop: row.tao_luc });
    }
  );
}

// =====================================================================
//  Quản trị — gắn dưới /api/admin/tram-tranh-bien
// =====================================================================

export async function adminTramTranhBienRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db } = opts;

  function dieuKienLoc(q: z.infer<typeof DanhSachQuerySchema>): { where: string; params: unknown[] } {
    const dieu: string[] = [];
    const params: unknown[] = [];
    if (q.loai) {
      params.push(q.loai);
      dieu.push(`loai = $${params.length}`);
    }
    if (q.q) {
      params.push(`%${escapeLike(q.q)}%`);
      const n = params.length;
      dieu.push(
        `(tram_so ilike $${n} escape '\\' or tram_ten ilike $${n} escape '\\' or ma_hoc_sinh ilike $${n} escape '\\' or lop ilike $${n} escape '\\' or ma_tu_dat ilike $${n} escape '\\' or tra_loi::text ilike $${n} escape '\\')`
      );
    }
    return { where: dieu.length ? `where ${dieu.join(' and ')}` : '', params };
  }

  app.get('/', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauQuyen(request, reply, db, 'submission.read'))) return;

    const daKiem = DanhSachQuerySchema.safeParse(request.query);
    if (!daKiem.success) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Tham số lọc không hợp lệ.' });
    }
    const q = daKiem.data;
    const { where, params } = dieuKienLoc(q);

    const dem = await queryOne<{ tong: number }>(db, `select count(*)::int as tong from tram_tranh_bien_bai ${where}`, params);
    const rows = await query<HangBai>(
      db,
      `select ${COT_BAI}
         from tram_tranh_bien_bai
         ${where}
        order by tao_luc desc
        limit $${params.length + 1} offset $${params.length + 2}`,
      [...params, q.pageSize, (q.page - 1) * q.pageSize]
    );

    return reply.send({
      page: q.page,
      pageSize: q.pageSize,
      total: dem?.tong ?? 0,
      items: rows.map(baiApi)
    });
  });

  app.get('/xuat.csv', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauQuyen(request, reply, db, 'submission.export'))) return;

    const daKiem = DanhSachQuerySchema.safeParse(request.query);
    if (!daKiem.success) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Tham số lọc không hợp lệ.' });
    }
    const q = daKiem.data;
    const { where, params } = dieuKienLoc(q);
    const rows = await query<HangBai>(
      db,
      `select ${COT_BAI} from tram_tranh_bien_bai ${where} order by tao_luc desc`,
      params
    );

    const tieuDe = [
      'Thời gian nộp',
      'Loại bài',
      'Mã học sinh',
      'Lớp',
      'Mã trạm',
      'Tên trạm',
      'Mã tự đặt',
      'Phe ban đầu',
      'Kết thúc trạm',
      'Mức gợi ý',
      'Gợi ý đã mở',
      ...COT_CSV_TRA_LOI.map(c => c.nhan)
    ];
    const cacDong = rows.map(r => {
      const tl = r.tra_loi && typeof r.tra_loi === 'object' ? r.tra_loi : {};
      return [
        dinhDangNgay(r.tao_luc),
        NHAN_LOAI[r.loai] ?? r.loai,
        r.ma_hoc_sinh,
        r.lop,
        r.tram_so,
        r.tram_ten,
        r.ma_tu_dat,
        NHAN_PHE[r.phe_dau] ?? r.phe_dau,
        r.ket_thuc,
        nhanMucGoiYTram(r.muc_goi_y),
        nhanGoiYDaMo('tram', r.goi_y_da_mo),
        ...COT_CSV_TRA_LOI.map(c => (typeof tl[c.khoa] === 'string' ? tl[c.khoa] : ''))
      ];
    });

    reply.header('content-type', 'text/csv; charset=utf-8');
    reply.header('content-disposition', 'attachment; filename="tram-tranh-bien.csv"');
    // Dữ liệu học sinh: cấm mọi tầng (trình duyệt/CDN) lưu đệm.
    reply.header('cache-control', 'private, no-store, max-age=0');
    reply.header('pragma', 'no-cache');
    return reply.send(ghiCsv(tieuDe, cacDong));
  });
}
