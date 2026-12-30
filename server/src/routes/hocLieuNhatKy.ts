/**
 * API học sinh cho Học liệu Nhật ký — gắn dưới /api/me/hoc-lieu-nhat-ky.
 *
 *   GET  /   — nội dung 3 bộ phiếu + bài đã lưu của chính học sinh trong phiên
 *   POST /   — lưu nháp hoặc nộp bài một học liệu (theo từng câu hỏi)
 *
 * Danh tính lấy từ phiên đăng nhập (classId + mã học sinh như Nhật kí), không
 * nhận mã từ trình duyệt. Sau hạn 09/01/2027 (HAN_NOP_MOI) máy chủ khóa không
 * nhận lưu/nộp mới.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import type { PhuThuocRoute } from '../auth/routes.ts';
import { phienHienTai } from '../auth/routes.ts';
import { query, queryOne, transaction } from '../db.ts';
import {
  BaiHocLieuSchema,
  DU_LIEU_HOC_LIEU_NHAT_KY,
  kiemTraBaiHocLieu
} from '../hocLieuNhatKy.ts';
import { quaHanNopMoi, thongBaoHetHan } from '../hocLieuHan.ts';

type HocSinhDayDu = {
  studentId: string;
  classId: string;
  schoolId: string;
  ma: string;
  lop: string;
  truong: string;
};

async function hocSinhTrongPhien(
  request: FastifyRequest,
  reply: FastifyReply,
  db: pg.Pool
): Promise<HocSinhDayDu | null> {
  const phien = await phienHienTai(request, db);
  if (!phien) {
    reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });
    return null;
  }
  if (phien.user.role !== 'student' || !phien.student) {
    reply.code(403).send({ error: 'KHONG_DU_QUYEN', message: 'Chỉ tài khoản học sinh mới có bài học liệu.' });
    return null;
  }
  const row = await queryOne<{
    student_id: string;
    class_id: string;
    school_id: string;
    ma: string;
    lop: string;
    truong: string;
  }>(
    db,
    `select st.id as student_id, st.class_id, st.school_id, st.ma,
            c.ten as lop, sc.ten as truong
       from students st
       join classes c on c.id = st.class_id
       join schools sc on sc.id = st.school_id
      where st.id = $1`,
    [phien.student.id]
  );
  if (!row) {
    reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy hồ sơ học sinh.' });
    return null;
  }
  return {
    studentId: row.student_id,
    classId: row.class_id,
    schoolId: row.school_id,
    ma: row.ma,
    lop: row.lop,
    truong: row.truong
  };
}

type HangBaiLam = {
  id_hoc_lieu: string;
  so_cau: number;
  noi_dung_tra_loi: string;
  lua_chon: unknown;
  trang_thai: string;
  thoi_gian: Date;
  diem_muc: number | null;
  nhan_xet_gv: string | null;
};

function baiLamApi(r: HangBaiLam): Record<string, unknown> {
  return {
    idHocLieu: r.id_hoc_lieu,
    soCau: r.so_cau,
    noiDungTraLoi: r.noi_dung_tra_loi,
    luaChon: Array.isArray(r.lua_chon) ? r.lua_chon.filter((x): x is string => typeof x === 'string') : [],
    trangThai: r.trang_thai,
    thoiGian: r.thoi_gian,
    diemMuc: r.diem_muc,
    nhanXetGv: r.nhan_xet_gv
  };
}

const COT_BAI_LAM = `id_hoc_lieu, so_cau, noi_dung_tra_loi, lua_chon, trang_thai, thoi_gian, diem_muc, nhan_xet_gv`;

export async function studentHocLieuNhatKyRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db, config } = opts;

  app.get(
    '/',
    { config: { rateLimit: { max: 600, timeWindow: '1 minute' } } },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const hs = await hocSinhTrongPhien(request, reply, db);
      if (!hs) return;

      const rows = await query<HangBaiLam>(
        db,
        `select ${COT_BAI_LAM}
           from bai_lam_hoc_lieu
          where student_id = $1
          order by id_hoc_lieu asc, so_cau asc`,
        [hs.studentId]
      );
      const han = quaHanNopMoi(config);
      const D = DU_LIEU_HOC_LIEU_NHAT_KY;
      return reply.send({
        boHocLieu: D.boHocLieu,
        '32-tram': D['32-tram'],
        'doi-thoai-co-tich': D['doi-thoai-co-tich'],
        'doi-thoai-loi-mo-dau': D['doi-thoai-loi-mo-dau'],
        buoi: D.buoi,
        baiLam: rows.map(baiLamApi),
        quaHan: han,
        thongBaoHan: han ? thongBaoHetHan(config) : ''
      });
    }
  );

  app.post(
    '/',
    { config: { rateLimit: { max: 240, timeWindow: '1 minute' } } },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const hs = await hocSinhTrongPhien(request, reply, db);
      if (!hs) return;

      if (quaHanNopMoi(config)) {
        return reply.code(403).send({ error: 'DA_HET_HAN_NOP_BAI', message: thongBaoHetHan(config) });
      }

      const daKiem = BaiHocLieuSchema.safeParse(request.body);
      if (!daKiem.success) {
        return reply.code(400).send({
          error: 'DU_LIEU_KHONG_HOP_LE',
          message: 'Bài học liệu thiếu hoặc sai định dạng.',
          chiTiet: daKiem.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
        });
      }
      const v = daKiem.data;
      const kiem = kiemTraBaiHocLieu(v.idHocLieu, v.cauTraLoi);
      if (!kiem.ok) {
        return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: kiem.message });
      }

      const daLuu = await transaction(db, async client => {
        for (const c of kiem.cau) {
          if (c.noiDungTraLoi === '' && c.luaChon.length === 0) {
            await client.query(
              `delete from bai_lam_hoc_lieu
                where student_id = $1 and id_hoc_lieu = $2 and so_cau = $3`,
              [hs.studentId, v.idHocLieu, c.soCau]
            );
            continue;
          }
          await client.query(
            `insert into bai_lam_hoc_lieu
               (student_id, class_id, school_id, ma_hoc_sinh, lop, truong,
                id_hoc_lieu, so_cau, noi_dung_tra_loi, lua_chon, trang_thai, thoi_gian)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,now())
             on conflict (student_id, id_hoc_lieu, so_cau) do update set
               class_id = excluded.class_id,
               school_id = excluded.school_id,
               ma_hoc_sinh = excluded.ma_hoc_sinh,
               lop = excluded.lop,
               truong = excluded.truong,
               noi_dung_tra_loi = excluded.noi_dung_tra_loi,
               lua_chon = excluded.lua_chon,
               trang_thai = excluded.trang_thai,
               thoi_gian = now()`,
            [
              hs.studentId,
              hs.classId,
              hs.schoolId,
              hs.ma,
              hs.lop,
              hs.truong,
              v.idHocLieu,
              c.soCau,
              c.noiDungTraLoi,
              JSON.stringify(c.luaChon),
              v.trangThai
            ]
          );
        }
        // Mọi câu còn lại của cùng học liệu nhận chung trạng thái nháp/nộp.
        await client.query(
          `update bai_lam_hoc_lieu
              set trang_thai = $3, thoi_gian = now()
            where student_id = $1 and id_hoc_lieu = $2`,
          [hs.studentId, v.idHocLieu, v.trangThai]
        );
        const rows = await client.query<HangBaiLam>(
          `select ${COT_BAI_LAM}
             from bai_lam_hoc_lieu
            where student_id = $1 and id_hoc_lieu = $2
            order by so_cau asc`,
          [hs.studentId, v.idHocLieu]
        );
        return rows.rows;
      });

      return reply.code(201).send({
        ok: true,
        idHocLieu: v.idHocLieu,
        trangThai: v.trangThai,
        baiLam: daLuu.map(baiLamApi)
      });
    }
  );
}
