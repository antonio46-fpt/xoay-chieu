/**
 * Module Test — API học sinh và quản trị.
 *
 * Học sinh chỉ nhận nội dung câu hỏi + lựa chọn; đáp án đúng và giải thích
 * không bao giờ được gửi trước khi nộp. Máy chủ chấm điểm, lưu `test_attempts`
 * và đẩy một dòng vào `test_sheet_outbox` trong cùng giao dịch.
 */
import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { phienHienTai, type PhuThuocRoute } from '../auth/routes.ts';
import { ghiNhatKy, yeuCauQuyen } from '../auth/guard.ts';
import { query, queryOne, transaction } from '../db.ts';
import { maTuTaoKhop } from '../maTuTao.ts';
import {
  cauChuaTraLoi,
  cauHoiChoHocSinh,
  chamBaiTest,
  chuanHoaCauHoi,
  kiemTraDanhSachCauHoi,
  type CauHoiBaiTest
} from '../testLogic.ts';
import { TestInputSchema, TestSubmitSchema } from '../validation.ts';
import { kichHoatDongBoTestSheet } from '../sheet/testSync.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type HocSinh = {
  userId: string;
  studentId: string;
  ma: string;
  lop: string;
  lopMa: string;
};

async function layHocSinh(request: FastifyRequest, db: pg.Pool): Promise<HocSinh | null> {
  const phien = await phienHienTai(request, db);
  if (!phien || phien.user.role !== 'student' || !phien.student) return null;
  return {
    userId: phien.user.id,
    studentId: phien.student.id,
    ma: phien.student.ma,
    lop: phien.student.lop,
    lopMa: phien.student.lopMa
  };
}

function lopKhop(lopNhap: string, hs: Pick<HocSinh, 'lop' | 'lopMa'>): boolean {
  const nhap = lopNhap.trim().toLowerCase();
  if (!nhap) return false;
  const ma = hs.lopMa.trim().toLowerCase();
  const ten = hs.lop.trim().toLowerCase();
  return nhap === ma || nhap === ten;
}

/** Đọc câu hỏi từ JSONB (đã được lưu bởi quản trị đã kiểm tra). */
function docCauHoi(raw: unknown): CauHoiBaiTest[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, i) => {
    const q = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const luaChonTho = Array.isArray(q.luaChon) ? q.luaChon : [];
    const luaChon = luaChonTho.map(o => {
      const x = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
      return { khoa: String(x.khoa ?? ''), nhan: String(x.nhan ?? '') };
    });
    return {
      id: typeof q.id === 'string' && q.id ? q.id : `cau-${i + 1}`,
      noiDung: String(q.noiDung ?? ''),
      luaChon,
      dapAnDung: String(q.dapAnDung ?? ''),
      giaiThich: String(q.giaiThich ?? '')
    };
  });
}

type HangTest = {
  id: string;
  tieu_de: string;
  mo_ta: string;
  thu_tu: number;
  dang_mo: boolean;
  thoi_gian_phut: number | null;
  cau_hoi: unknown;
  cap_nhat_luc: Date;
};

function testAdminApi(r: HangTest): Record<string, unknown> {
  return {
    id: r.id,
    tieuDe: r.tieu_de,
    moTa: r.mo_ta,
    thuTu: r.thu_tu,
    dangMo: r.dang_mo,
    thoiGianPhut: r.thoi_gian_phut,
    capNhatLuc: r.cap_nhat_luc,
    cauHoi: docCauHoi(r.cau_hoi)
  };
}

// =====================================================================
//  Học sinh — gắn dưới /api/me/tests
// =====================================================================

export async function studentTestRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db, config } = opts;

  app.get('/', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await layHocSinh(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const rows = await query<{
      id: string;
      tieu_de: string;
      mo_ta: string;
      thu_tu: number;
      thoi_gian_phut: number | null;
      so_cau: number;
      so_lan_lam: number;
      diem_cao_nhat: number | null;
      lan_cuoi_luc: Date | null;
    }>(
      db,
      `select t.id, t.tieu_de, t.mo_ta, t.thu_tu, t.thoi_gian_phut,
              jsonb_array_length(t.cau_hoi)::int as so_cau,
              (select count(*)::int from test_attempts a
                where a.test_id = t.id and a.student_id = $1) as so_lan_lam,
              (select max(a.diem)::float8 from test_attempts a
                where a.test_id = t.id and a.student_id = $1) as diem_cao_nhat,
              (select max(a.thoi_gian_nop) from test_attempts a
                where a.test_id = t.id and a.student_id = $1) as lan_cuoi_luc
         from tests t
        where t.dang_mo = true
        order by t.thu_tu asc, t.cap_nhat_luc desc`,
      [hs.studentId]
    );

    return reply.send({
      items: rows.map(r => ({
        id: r.id,
        tieuDe: r.tieu_de,
        moTa: r.mo_ta,
        thuTu: r.thu_tu,
        thoiGianPhut: r.thoi_gian_phut,
        soCau: r.so_cau,
        soLanLam: r.so_lan_lam,
        diemCaoNhat: r.diem_cao_nhat,
        lanCuoiLuc: r.lan_cuoi_luc
      }))
    });
  });

  app.get('/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await layHocSinh(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Bài test không tồn tại hoặc đã đóng.' });
    }

    const row = await queryOne<{
      id: string;
      tieu_de: string;
      mo_ta: string;
      thoi_gian_phut: number | null;
      cau_hoi: unknown;
    }>(
      db,
      `select id, tieu_de, mo_ta, thoi_gian_phut, cau_hoi from tests where id = $1 and dang_mo = true`,
      [id]
    );
    if (!row) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Bài test không tồn tại hoặc đã đóng.' });
    }

    // Chỉ trả nội dung câu hỏi + lựa chọn; không có đáp án đúng/giải thích.
    return reply.send({
      id: row.id,
      tieuDe: row.tieu_de,
      moTa: row.mo_ta,
      thoiGianPhut: row.thoi_gian_phut,
      cauHoi: cauHoiChoHocSinh(docCauHoi(row.cau_hoi))
    });
  });

  app.post('/:id/submit', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await layHocSinh(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Bài test không tồn tại hoặc đã đóng.' });
    }

    const daKiem = TestSubmitSchema.safeParse(request.body);
    if (!daKiem.success) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Dữ liệu nộp bài test không hợp lệ.' });
    }
    const { ma, lop, traLoi } = daKiem.data;

    // Danh tính: mã nhập phải khớp tài khoản, lớp phải khớp lớp của tài khoản.
    if (!maTuTaoKhop(ma, hs.ma)) {
      return reply.code(403).send({
        error: 'MA_KHONG_KHOP',
        message: 'Mã tự tạo không khớp với tài khoản đang đăng nhập.'
      });
    }
    if (!lopKhop(lop, hs)) {
      return reply.code(403).send({
        error: 'LOP_KHONG_KHOP',
        message: 'Lớp không khớp với lớp của tài khoản đang đăng nhập.'
      });
    }

    const row = await queryOne<{ id: string; tieu_de: string; cau_hoi: unknown }>(
      db,
      `select id, tieu_de, cau_hoi from tests where id = $1 and dang_mo = true`,
      [id]
    );
    if (!row) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Bài test không tồn tại hoặc đã đóng.' });
    }

    const cauHoi = docCauHoi(row.cau_hoi);
    if (cauHoi.length === 0) {
      return reply.code(400).send({ error: 'DE_TRONG', message: 'Bài test chưa có câu hỏi.' });
    }

    const thieu = cauChuaTraLoi(cauHoi, traLoi);
    if (thieu.length > 0) {
      return reply.code(400).send({
        error: 'CHUA_TRA_LOI_HET',
        message: `Còn ${thieu.length} câu chưa trả lời hoặc lựa chọn không hợp lệ.`,
        chiTiet: thieu.map(n => `Câu ${n}`)
      });
    }

    const kq = chamBaiTest(cauHoi, traLoi);
    const attemptId = randomUUID();
    const lopGhi = hs.lopMa || hs.lop; // luôn ghi mã lớp chuẩn nếu có

    const ketQua = await transaction(db, async client => {
      const them = await client.query<{ id: string; thoi_gian_nop: Date }>(
        `insert into test_attempts (
           id, test_id, student_id, ma_hoc_sinh, lop, ten_bai_test,
           diem, diem_toi_da, so_cau_dung, tong_so_cau, thoi_gian_lam_giay, chi_tiet
         ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb)
         returning id, thoi_gian_nop`,
        [
          attemptId,
          row.id,
          hs.studentId,
          hs.ma,
          lopGhi,
          row.tieu_de,
          kq.diem,
          kq.diemToiDa,
          kq.soCauDung,
          kq.tongSoCau,
          daKiem.data.thoiGianLamGiay ?? null,
          JSON.stringify(kq.chiTiet)
        ]
      );

      await client.query(
        `insert into test_sheet_outbox (attempt_id) values ($1)
         on conflict (attempt_id) do nothing`,
        [attemptId]
      );

      return them.rows[0];
    });

    // Đồng bộ tab test (không chờ; lỗi Sheet không làm hỏng kết quả trả về).
    kichHoatDongBoTestSheet(db, config);

    return reply.code(201).send({
      id: attemptId,
      testId: row.id,
      tenBaiTest: row.tieu_de,
      diem: kq.diem,
      diemToiDa: kq.diemToiDa,
      soCauDung: kq.soCauDung,
      tongSoCau: kq.tongSoCau,
      thoiGianNop: ketQua.thoi_gian_nop,
      chiTiet: kq.chiTiet
    });
  });
}

// =====================================================================
//  Quản trị — gắn dưới /api/admin/tests
// =====================================================================

export async function adminTestRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db } = opts;

  app.get('/', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauQuyen(request, reply, db, 'content.manage'))) return;

    const rows = await query<{
      id: string;
      tieu_de: string;
      mo_ta: string;
      thu_tu: number;
      dang_mo: boolean;
      thoi_gian_phut: number | null;
      so_cau: number;
      so_lan_lam: number;
      diem_trung_binh: number | null;
      cap_nhat_luc: Date;
    }>(
      db,
      `select t.id, t.tieu_de, t.mo_ta, t.thu_tu, t.dang_mo, t.thoi_gian_phut, t.cap_nhat_luc,
              jsonb_array_length(t.cau_hoi)::int as so_cau,
              (select count(*)::int from test_attempts a where a.test_id = t.id) as so_lan_lam,
              (select avg(a.diem)::float8 from test_attempts a where a.test_id = t.id) as diem_trung_binh
         from tests t
        order by t.thu_tu asc, t.cap_nhat_luc desc`
    );

    return reply.send({
      items: rows.map(r => ({
        id: r.id,
        tieuDe: r.tieu_de,
        moTa: r.mo_ta,
        thuTu: r.thu_tu,
        dangMo: r.dang_mo,
        thoiGianPhut: r.thoi_gian_phut,
        soCau: r.so_cau,
        soLanLam: r.so_lan_lam,
        diemTrungBinh: r.diem_trung_binh,
        capNhatLuc: r.cap_nhat_luc
      }))
    });
  });

  app.get('/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauQuyen(request, reply, db, 'content.manage'))) return;

    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy bài test.' });
    }
    const row = await queryOne<HangTest>(
      db,
      `select id, tieu_de, mo_ta, thu_tu, dang_mo, thoi_gian_phut, cau_hoi, cap_nhat_luc from tests where id = $1`,
      [id]
    );
    if (!row) return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy bài test.' });
    return reply.send(testAdminApi(row));
  });

  app.post('/', async (request: FastifyRequest, reply: FastifyReply) => {
    const phien = await yeuCauQuyen(request, reply, db, 'content.manage');
    if (!phien) return;

    const daKiem = TestInputSchema.safeParse(request.body);
    if (!daKiem.success) {
      return reply.code(400).send({
        error: 'DU_LIEU_KHONG_HOP_LE',
        message: 'Đề test thiếu hoặc sai định dạng.',
        chiTiet: daKiem.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
      });
    }
    const vao = daKiem.data;
    const loiCauHoi = kiemTraDanhSachCauHoi(vao.cauHoi);
    if (loiCauHoi.length > 0) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Câu hỏi chưa hợp lệ.', chiTiet: loiCauHoi });
    }

    const cauHoi = chuanHoaCauHoi(vao.cauHoi);
    const row = await queryOne<HangTest>(
      db,
      `insert into tests (tieu_de, mo_ta, thu_tu, dang_mo, thoi_gian_phut, cau_hoi, cap_nhat_boi)
       values ($1, $2, $3, $4, $5, $6::jsonb, $7)
       returning id, tieu_de, mo_ta, thu_tu, dang_mo, thoi_gian_phut, cau_hoi, cap_nhat_luc`,
      [vao.tieuDe, vao.moTa, vao.thuTu, vao.dangMo, vao.thoiGianPhut ?? null, JSON.stringify(cauHoi), phien.user.id]
    );
    if (!row) throw new Error('TEST_NOT_CREATED');

    await ghiNhatKy(db, phien.user.id, 'test.create', 'test', row.id, { tieuDe: row.tieu_de, soCau: cauHoi.length }, request.ip);
    return reply.code(201).send(testAdminApi(row));
  });

  app.put('/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const phien = await yeuCauQuyen(request, reply, db, 'content.manage');
    if (!phien) return;

    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy bài test.' });
    }

    const daKiem = TestInputSchema.safeParse(request.body);
    if (!daKiem.success) {
      return reply.code(400).send({
        error: 'DU_LIEU_KHONG_HOP_LE',
        message: 'Đề test thiếu hoặc sai định dạng.',
        chiTiet: daKiem.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
      });
    }
    const vao = daKiem.data;
    const loiCauHoi = kiemTraDanhSachCauHoi(vao.cauHoi);
    if (loiCauHoi.length > 0) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Câu hỏi chưa hợp lệ.', chiTiet: loiCauHoi });
    }

    const cauHoi = chuanHoaCauHoi(vao.cauHoi);
    const row = await queryOne<HangTest>(
      db,
      `update tests
          set tieu_de = $2, mo_ta = $3, thu_tu = $4, dang_mo = $5,
              thoi_gian_phut = $6, cau_hoi = $7::jsonb,
              cap_nhat_luc = now(), cap_nhat_boi = $8
        where id = $1
        returning id, tieu_de, mo_ta, thu_tu, dang_mo, thoi_gian_phut, cau_hoi, cap_nhat_luc`,
      [id, vao.tieuDe, vao.moTa, vao.thuTu, vao.dangMo, vao.thoiGianPhut ?? null, JSON.stringify(cauHoi), phien.user.id]
    );
    if (!row) return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy bài test.' });

    await ghiNhatKy(db, phien.user.id, 'test.update', 'test', row.id, { tieuDe: row.tieu_de, soCau: cauHoi.length }, request.ip);
    return reply.send(testAdminApi(row));
  });

  app.delete('/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const phien = await yeuCauQuyen(request, reply, db, 'content.manage');
    if (!phien) return;

    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy bài test.' });
    }
    const row = await queryOne<{ id: string; tieu_de: string }>(
      db,
      `delete from tests where id = $1 returning id, tieu_de`,
      [id]
    );
    if (!row) return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy bài test.' });

    await ghiNhatKy(db, phien.user.id, 'test.delete', 'test', row.id, { tieuDe: row.tieu_de }, request.ip);
    return reply.send({ ok: true });
  });
}
