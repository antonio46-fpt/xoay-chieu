/**
 * Kết quả Bài Test — API quản trị (chỉ đọc).
 *
 * Quản trị/giáo viên xem từng lượt làm ngay trong web, gồm Mã tự tạo + Lớp +
 * điểm + thời gian và chi tiết từng câu (đã chọn / đáp án đúng / giải thích).
 * Không bao giờ ghi đè bài làm; muốn sửa thì học sinh làm lại và tạo lượt mới.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { yeuCauQuyen } from '../auth/guard.ts';
import type { PhuThuocRoute } from '../auth/routes.ts';
import { query, queryOne } from '../db.ts';
import { TestResultQuerySchema } from '../validation.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type HangLam = {
  id: string;
  test_id: string | null;
  ma_hoc_sinh: string;
  lop: string;
  ten_bai_test: string;
  diem: number;
  diem_toi_da: number;
  so_cau_dung: number;
  tong_so_cau: number;
  thoi_gian_nop: Date;
  thoi_gian_lam_giay: number | null;
};

type HangLamChiTiet = HangLam & {
  chi_tiet: unknown;
  cau_hoi: unknown;
};

type LuaChon = { khoa: string; nhan: string };

function lamRaApi(r: HangLam): Record<string, unknown> {
  return {
    id: r.id,
    testId: r.test_id,
    maHocSinh: r.ma_hoc_sinh,
    lop: r.lop,
    tenBaiTest: r.ten_bai_test,
    diem: r.diem,
    diemToiDa: r.diem_toi_da,
    soCauDung: r.so_cau_dung,
    tongSoCau: r.tong_so_cau,
    thoiGianNop: r.thoi_gian_nop,
    thoiGianLamGiay: r.thoi_gian_lam_giay
  };
}

/** Lấy lựa chọn A/B/C… của câu hỏi hiện tại để hiển thị câu chữ trong chi tiết. */
function luaChonTheoCau(raw: unknown): Map<string, LuaChon[]> {
  const ketQua = new Map<string, LuaChon[]>();
  if (!Array.isArray(raw)) return ketQua;
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const q = item as Record<string, unknown>;
    if (typeof q.id !== 'string' || !Array.isArray(q.luaChon)) continue;
    const luaChon: LuaChon[] = [];
    for (const o of q.luaChon) {
      if (!o || typeof o !== 'object') continue;
      const x = o as Record<string, unknown>;
      const khoa = String(x.khoa ?? '');
      if (!khoa) continue;
      luaChon.push({ khoa, nhan: String(x.nhan ?? '') });
    }
    ketQua.set(q.id, luaChon);
  }
  return ketQua;
}

function chiTietRaApi(raw: unknown, cauHoiTest: unknown): Record<string, unknown>[] {
  if (!Array.isArray(raw)) return [];
  const nhan = luaChonTheoCau(cauHoiTest);
  return raw.map(item => {
    const x = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const cauHoiId = String(x.cauHoiId ?? '');
    return { ...x, luaChon: nhan.get(cauHoiId) ?? [] };
  });
}

const COT_LAM = `a.id, a.test_id, a.ma_hoc_sinh, a.lop, a.ten_bai_test,
  a.diem::float8 as diem, a.diem_toi_da::float8 as diem_toi_da,
  a.so_cau_dung, a.tong_so_cau, a.thoi_gian_nop, a.thoi_gian_lam_giay`;

export async function adminTestResultRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db } = opts;

  app.get('/', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauQuyen(request, reply, db, 'submission.read'))) return;

    const daKiem = TestResultQuerySchema.safeParse(request.query);
    if (!daKiem.success) {
      return reply.code(400).send({ error: 'INVALID_INPUT', message: 'Tham số lọc không hợp lệ.' });
    }
    const { page, pageSize, q, testId } = daKiem.data;
    const tuKhoa = q?.trim() ?? '';
    const mau = tuKhoa ? `%${tuKhoa}%` : null;
    const dieuKien = `where ($1::text is null or a.ma_hoc_sinh ilike $1 or a.lop ilike $1 or a.ten_bai_test ilike $1)
      and ($2::uuid is null or a.test_id = $2::uuid)`;

    const rows = await query<HangLam>(
      db,
      `select ${COT_LAM}
         from test_attempts a
         ${dieuKien}
        order by a.thoi_gian_nop desc, a.id desc
        limit $3 offset $4`,
      [mau, testId ?? null, pageSize, (page - 1) * pageSize]
    );

    const [tong] = await query<{ n: string }>(
      db,
      `select count(*)::text as n from test_attempts a ${dieuKien}`,
      [mau, testId ?? null]
    );

    const dsDe = await query<{ id: string; tieu_de: string }>(
      db,
      `select distinct on (test_id) test_id as id, ten_bai_test as tieu_de
         from test_attempts
        where test_id is not null
        order by test_id, thoi_gian_nop desc`
    );

    return reply.send({
      page,
      pageSize,
      total: Number(tong?.n ?? 0),
      tests: dsDe.map(d => ({ id: d.id, tieuDe: d.tieu_de })),
      items: rows.map(lamRaApi)
    });
  });

  app.get('/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauQuyen(request, reply, db, 'submission.read'))) return;

    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy lượt làm bài.' });
    }

    const row = await queryOne<HangLamChiTiet>(
      db,
      `select ${COT_LAM}, a.chi_tiet, t.cau_hoi
         from test_attempts a
         left join tests t on t.id = a.test_id
        where a.id = $1`,
      [id]
    );
    if (!row) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy lượt làm bài.' });
    }

    return reply.send({
      ...lamRaApi(row),
      chiTiet: chiTietRaApi(row.chi_tiet, row.cau_hoi)
    });
  });
}
