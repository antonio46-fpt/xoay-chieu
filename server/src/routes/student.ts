/**
 * API dành cho học sinh.
 *
 * Nguyên tắc: học sinh chỉ chạm được dữ liệu của chính mình. Không endpoint
 * nào nhận mã học sinh hay lớp từ trình duyệt — danh tính lấy từ phiên đăng
 * nhập, nên sửa request cũng không đổi được người.
 *
 * Chế độ (N/G) luôn lấy từ lớp trong cơ sở dữ liệu, không tin trình duyệt gửi
 * lên. Bài nộp ở chế độ G không lưu bất kỳ trường nâng cấp nào.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import { query, queryOne, transaction } from '../db.ts';
import { phienHienTai, type PhuThuocRoute } from '../auth/routes.ts';
import { cheBaiNop } from '../security/redact.ts';
import { DraftSchema, SubmissionSchema, UploadSchema } from '../validation.ts';
import { docChoHocSinh, docMotTuan } from '../content/store.ts';
import { kiemTraBaiNangCao } from '../nangCao.ts';
import { kichHoatDongBoSheet } from '../sheet/sync.ts';
import { maTuTaoKhop } from '../maTuTao.ts';

type PhienHocSinh = {
  userId: string;
  studentId: string;
  ma: string;
  truong: string;
  lop: string;
  lopMa: string;
  cheDo: 'N' | 'G';
};

async function hocSinhCuaPhien(request: FastifyRequest, db: pg.Pool): Promise<PhienHocSinh | null> {
  const phien = await phienHienTai(request, db);
  if (!phien || phien.user.role !== 'student' || !phien.student) return null;
  return {
    userId: phien.user.id,
    studentId: phien.student.id,
    ma: phien.student.ma,
    truong: phien.student.truong,
    lop: phien.student.lop,
    lopMa: phien.student.lopMa,
    cheDo: phien.student.cheDo
  };
}

const TU_KHOA_MAC_DINH = [
  'tự tử',
  'tu tu',
  'tự sát',
  'tự hại',
  'cắt tay',
  'muốn chết',
  'bạo lực',
  'đánh nhau',
  'xâm hại',
  'bắt nạt'
];

async function docTuKhoa(db: pg.Pool): Promise<string[]> {
  const row = await queryOne<{ gia_tri: unknown }>(
    db,
    `select gia_tri from settings where khoa = 'tu_khoa_an_toan'`
  );
  const giaTri = row?.gia_tri;
  if (Array.isArray(giaTri) && giaTri.every(x => typeof x === 'string') && giaTri.length > 0) {
    return giaTri as string[];
  }
  return TU_KHOA_MAC_DINH;
}

/** Dung lượng tối đa của một ảnh sau khi nén ở trình duyệt (2 MB). */
const ANH_TOI_DA_BYTE = 2_097_152;

/** Nhận diện ảnh bằng chữ ký tệp thay vì tin Content-Type của trình duyệt. */
function kieuAnhTheoChuKy(buf: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function studentRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db, config } = opts;

  // ------------------------------------------------- nội dung bốn tuần
  app.get('/content', async (request: FastifyRequest, reply: FastifyReply) => {
    const phien = await phienHienTai(request, db);
    if (!phien) {
      return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });
    }

    // docChoHocSinh đã bỏ trường nguyen_li_giao_vien khỏi nội dung trả về.
    const weeks = await docChoHocSinh(db);
    return reply.send({ weeks });
  });

  // ------------------------------------------------------- tổng quan
  app.get('/overview', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await hocSinhCuaPhien(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const tienDo = await query<{ tuan: number; luc: Date; submission_id: string }>(
      db,
      `select tuan, luc, submission_id from progress where student_id = $1 order by tuan`,
      [hs.studentId]
    );
    const nhap = await query<{ tuan: number; cap_nhat_luc: Date }>(
      db,
      `select tuan, cap_nhat_luc from drafts where student_id = $1 order by tuan`,
      [hs.studentId]
    );

    const daNop = new Map(tienDo.map(row => [row.tuan, row.luc]));
    const banNhap = new Map(nhap.map(row => [row.tuan, row.cap_nhat_luc]));

    return reply.send({
      hocSinh: {
        ma: hs.ma,
        truong: hs.truong,
        lop: hs.lop,
        lopMa: hs.lopMa,
        cheDo: hs.cheDo
      },
      soTuanDaNop: tienDo.length,
      cacTuan: [1, 2, 3, 4].map(tuan => ({
        tuan,
        daNop: daNop.has(tuan),
        nopLuc: daNop.get(tuan) ?? null,
        coBanNhap: banNhap.has(tuan),
        capNhatNhapLuc: banNhap.get(tuan) ?? null
      }))
    });
  });

  // ------------------------------------------- Tiến bộ của em (theo Mã tự tạo)
  // Học sinh xác nhận Mã tự tạo của mình; máy chủ đối chiếu với mã của phiên.
  // Dữ liệu luôn lọc theo student_id trong phiên, không nhận mã để chọn người.
  app.get('/progress', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await hocSinhCuaPhien(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const { ma } = request.query as { ma?: unknown };
    if (typeof ma !== 'string' || !maTuTaoKhop(ma, hs.ma)) {
      return reply.code(403).send({
        error: 'MA_KHONG_KHOP',
        message: 'Mã tự tạo không khớp với tài khoản đang đăng nhập.'
      });
    }

    const rows = await query<Record<string, unknown>>(
      db,
      `select id, tuan, che_do, buoi, nhan_luc, da_che, bat_dau,
              thu_lam, nghi_1, nghi_2, nghi_3, noi, dang_san_pham, san_pham,
              chia_se, tu_danh_gia, thoi_luong_giay, thoi_gian_troi_giay,
              phe, doi_hay_giu, kiem_soat, ngoai_kiem_soat, so_lan_dan,
              truc_muc_tieu, truc_tro_ngai, truc_ke_hoach, doi_cach_lam,
              doi_cach_tra_loi, doi_cach_ly_do, goi_y_muc,
              nghi_vap, nghi_vi_sao, nghi_vi_sao_khac, nghi_lan_sau, cau_hoi_tu_dat,
              noi_giong_nhau, noi_nguyen_li, noi_dung_khac,
              chia_se_hoi, chia_se_nhan, chia_se_sua,
              ban_1_van_ban, ban_1_anh_id, ban_2_van_ban, ban_2_anh_id
         from submissions
        where student_id = $1
        order by tuan asc, nhan_luc asc`,
      [hs.studentId]
    );

    return reply.send({
      hocSinh: { ma: hs.ma, lop: hs.lop, truong: hs.truong, lopMa: hs.lopMa, cheDo: hs.cheDo },
      items: rows
    });
  });

  // --------------------------------------------------- danh sách bài
  app.get('/submissions', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await hocSinhCuaPhien(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const rows = await query<{ id: string; tuan: number; nhan_luc: Date; da_che: boolean }>(
      db,
      `select id, tuan, nhan_luc, da_che from submissions
        where student_id = $1 order by tuan, nhan_luc`,
      [hs.studentId]
    );
    return reply.send({
      items: rows.map(row => ({
        id: row.id,
        tuan: row.tuan,
        nhanLuc: row.nhan_luc,
        daChe: row.da_che
      }))
    });
  });

  // ------------------------------------------------------ nộp bài
  app.post('/submissions', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await hocSinhCuaPhien(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const daKiem = SubmissionSchema.safeParse(request.body);
    if (!daKiem.success) {
      return reply.code(400).send({
        error: 'DU_LIEU_KHONG_HOP_LE',
        message: 'Bài nộp thiếu hoặc sai định dạng.',
        chiTiet: daKiem.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`)
      });
    }
    const bai = daKiem.data;
    const laN = hs.cheDo === 'N';

    /** "Nguyên lí của giáo viên" chỉ được trả sau khi bài nộp đã tồn tại. */
    async function nguyenLiCuaTuan(tuan: number): Promise<string | undefined> {
      if (!laN) return undefined;
      const ban = await docMotTuan(db, tuan);
      return ban?.noiDung.nguyen_li_giao_vien ?? '';
    }

    // Đã có bài cùng id: gửi lại thì xác nhận, không tạo dòng mới.
    const daCo = await queryOne<{ id: string; tuan: number; student_id: string }>(
      db,
      `select id, tuan, student_id from submissions where id = $1`,
      [bai.id]
    );
    if (daCo) {
      if (daCo.student_id === hs.studentId && daCo.tuan === bai.tuan) {
        const nguyenLi = await nguyenLiCuaTuan(bai.tuan);
        return reply.code(200).send({
          ok: true,
          id: bai.id,
          daNhanTruocDo: true,
          ...(laN ? { nguyenLiGiaoVien: nguyenLi } : {})
        });
      }
      return reply.code(409).send({
        error: 'XUNG_DOT_ID',
        message: 'Mã bài này đã được dùng cho bài khác.'
      });
    }

    // ---- Kiểm tra riêng của chế độ N (G bỏ qua hoàn toàn phần nâng cấp).
    if (laN) {
      const loiNangCao = kiemTraBaiNangCao(bai);
      if (loiNangCao.length > 0) {
        return reply.code(400).send({
          error: 'DU_LIEU_KHONG_HOP_LE',
          message: 'Bài nộp chưa đủ yêu cầu của chế độ nâng cấp.',
          chiTiet: loiNangCao
        });
      }

      // Ảnh Bản 1/Bản 2 phải thuộc chính học sinh này.
      const anhCanKiem = [bai.ban_1_anh, bai.ban_2_anh].filter((x): x is string => Boolean(x));
      if (anhCanKiem.length > 0) {
        const soAnh = await query<{ id: string }>(
          db,
          `select id from uploads where student_id = $1 and id = any($2::uuid[])`,
          [hs.studentId, anhCanKiem]
        );
        if (soAnh.length !== new Set(anhCanKiem).size) {
          return reply.code(400).send({
            error: 'ANH_KHONG_HOP_LE',
            message: 'Ảnh không tồn tại hoặc không thuộc tài khoản của bạn.'
          });
        }
      }
    }

    const tuKhoa = await docTuKhoa(db);
    const { bai: baiSach, daChe } = cheBaiNop(bai, tuKhoa);
    const nguon = baiSach as typeof bai;
    const laTuan4 = bai.tuan === 4;
    const buoi = (bai.buoi && bai.buoi.trim()) || String(bai.tuan);

    // Chuẩn hoá phần nâng cấp: chế độ G luôn lưu rỗng.
    const nangCao = laN
      ? {
          truc_muc_tieu: nguon.truc_muc_tieu ?? null,
          truc_tro_ngai: nguon.truc_tro_ngai ?? null,
          truc_ke_hoach: nguon.truc_ke_hoach ?? null,
          doi_cach_lam: Boolean(bai.doi_cach_lam),
          doi_cach_tra_loi: bai.doi_cach_lam ? (bai.doi_cach_tra_loi ?? null) : null,
          doi_cach_ly_do: bai.doi_cach_lam ? (nguon.doi_cach_ly_do ?? null) : null,
          goi_y_muc: bai.goi_y_muc ?? 0,
          nghi_vap: nguon.nghi_vap ?? null,
          nghi_vi_sao: bai.nghi_vi_sao ?? null,
          nghi_vi_sao_khac: bai.nghi_vi_sao === 'Khác' ? (nguon.nghi_vi_sao_khac ?? null) : null,
          nghi_lan_sau: nguon.nghi_lan_sau ?? null,
          cau_hoi_tu_dat: bai.tuan >= 3 ? (nguon.cau_hoi_tu_dat ?? null) : null,
          noi_giong_nhau: nguon.noi_giong_nhau ?? null,
          noi_nguyen_li: nguon.noi_nguyen_li ?? null,
          noi_dung_khac: nguon.noi_dung_khac ?? null,
          chia_se_hoi: nguon.chia_se_hoi ?? null,
          chia_se_nhan: nguon.chia_se_nhan ?? null,
          chia_se_sua: nguon.chia_se_sua ?? null,
          ban_1_van_ban: laTuan4 ? (nguon.ban_1_van_ban ?? null) : null,
          ban_1_anh_id: laTuan4 ? (bai.ban_1_anh ?? null) : null,
          ban_2_van_ban: laTuan4 ? (nguon.ban_2_van_ban ?? null) : null,
          ban_2_anh_id: laTuan4 ? (bai.ban_2_anh ?? null) : null
        }
      : {
          truc_muc_tieu: null,
          truc_tro_ngai: null,
          truc_ke_hoach: null,
          doi_cach_lam: false,
          doi_cach_tra_loi: null,
          doi_cach_ly_do: null,
          goi_y_muc: 0,
          nghi_vap: null,
          nghi_vi_sao: null,
          nghi_vi_sao_khac: null,
          nghi_lan_sau: null,
          cau_hoi_tu_dat: null,
          noi_giong_nhau: null,
          noi_nguyen_li: null,
          noi_dung_khac: null,
          chia_se_hoi: null,
          chia_se_nhan: null,
          chia_se_sua: null,
          ban_1_van_ban: null,
          ban_1_anh_id: null,
          ban_2_van_ban: null,
          ban_2_anh_id: null
        };

    const ketQua = await transaction(db, async client => {
      const sv = await client.query<{ school_id: string; class_id: string }>(
        `select school_id, class_id from students where id = $1`,
        [hs.studentId]
      );
      if (sv.rows.length === 0) throw new Error('STUDENT_NOT_FOUND');
      const { school_id, class_id } = sv.rows[0];

      await client.query(
        `insert into submissions (
           id, student_id, school_id, class_id, tuan, che_do, buoi, bat_dau,
           thu_lam, nghi_1, nghi_2, nghi_3, noi, dang_san_pham, san_pham, chia_se,
           tu_danh_gia, thoi_luong_giay, thoi_gian_troi_giay, phe, doi_hay_giu,
           kiem_soat, ngoai_kiem_soat, ban_goc_id, phien_ban_app, phien_ban_noi_dung,
           so_lan_dan, da_che, truc_muc_tieu, truc_tro_ngai, truc_ke_hoach,
           doi_cach_lam, doi_cach_tra_loi, doi_cach_ly_do, goi_y_muc, nghi_vap,
           nghi_vi_sao, nghi_vi_sao_khac, nghi_lan_sau, cau_hoi_tu_dat, noi_giong_nhau,
           noi_nguyen_li, noi_dung_khac, chia_se_hoi, chia_se_nhan, chia_se_sua,
           ban_1_van_ban, ban_1_anh_id, ban_2_van_ban, ban_2_anh_id
         ) values (
           $1,$2,$3,$4,$5,$6,$7,$8,
           $9,$10,$11,$12,$13,$14,$15,$16,
           $17,$18,$19,$20,$21,
           $22,$23,$24,$25,$26,$27,
           $28,$29,$30,$31,$32,
           $33,$34,$35,$36,$37,
           $38,$39,$40,$41,$42,
           $43,$44,$45,$46,$47,
           $48,$49,$50
         )`,
        [
          bai.id,
          hs.studentId,
          school_id,
          class_id,
          bai.tuan,
          laN ? 'N' : 'G',
          buoi,
          bai.bat_dau ?? null,
          baiSach.thu_lam ?? null,
          baiSach.nghi_1 ?? null,
          baiSach.nghi_2 ?? null,
          baiSach.nghi_3 ?? null,
          baiSach.noi ?? null,
          bai.dang_san_pham ?? null,
          baiSach.san_pham ?? null,
          baiSach.chia_se ?? null,
          bai.tu_danh_gia ?? null,
          bai.thoi_luong_giay ?? null,
          bai.thoi_gian_troi_giay ?? null,
          bai.phe ?? null,
          bai.doi_hay_giu ?? null,
          baiSach.kiem_soat ?? null,
          bai.ngoai_kiem_soat ?? null,
          bai.ban_goc_id ?? null,
          bai.phien_ban_app ?? null,
          bai.phien_ban_noi_dung ?? null,
          bai.so_lan_dan ?? 0,
          daChe,
          nangCao.truc_muc_tieu,
          nangCao.truc_tro_ngai,
          nangCao.truc_ke_hoach,
          nangCao.doi_cach_lam,
          nangCao.doi_cach_tra_loi,
          nangCao.doi_cach_ly_do,
          nangCao.goi_y_muc,
          nangCao.nghi_vap,
          nangCao.nghi_vi_sao,
          nangCao.nghi_vi_sao_khac,
          nangCao.nghi_lan_sau,
          nangCao.cau_hoi_tu_dat,
          nangCao.noi_giong_nhau,
          nangCao.noi_nguyen_li,
          nangCao.noi_dung_khac,
          nangCao.chia_se_hoi,
          nangCao.chia_se_nhan,
          nangCao.chia_se_sua,
          nangCao.ban_1_van_ban,
          nangCao.ban_1_anh_id,
          nangCao.ban_2_van_ban,
          nangCao.ban_2_anh_id
        ]
      );

      await client.query(
        `insert into progress (student_id, tuan, submission_id)
         values ($1, $2, $3)
         on conflict (student_id, tuan) do update
           set submission_id = excluded.submission_id, luc = now()`,
        [hs.studentId, bai.tuan, bai.id]
      );

      // Đưa dòng vào hàng đợi Google Sheet trong cùng giao dịch.
      await client.query(
        `insert into sheet_outbox (submission_id) values ($1)
         on conflict (submission_id) do nothing`,
        [bai.id]
      );

      return { id: bai.id };
    });

    // Gửi Sheet ngay (không chờ) — lỗi Sheet không làm hỏng việc nộp bài.
    kichHoatDongBoSheet(db, config);

    const nguyenLi = await nguyenLiCuaTuan(bai.tuan);
    return reply.code(201).send({
      ok: true,
      id: ketQua.id,
      daChe,
      ...(laN ? { nguyenLiGiaoVien: nguyenLi } : {})
    });
  });

  // ------------------------------------------- chi tiết một bài đã nộp
  // Chỉ chủ nhân đọc được. Điều kiện student_id nằm trong câu SQL, nên đoán
  // id của người khác cũng không lấy được gì.
  app.get('/submissions/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await hocSinhCuaPhien(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const { id } = request.params as { id: string };
    const row = await queryOne<Record<string, unknown>>(
      db,
      `select id, tuan, che_do, nhan_luc, da_che, bat_dau,
              thu_lam, nghi_1, nghi_2, nghi_3, noi, dang_san_pham, san_pham,
              chia_se, tu_danh_gia, phe, doi_hay_giu, kiem_soat, ngoai_kiem_soat,
              thoi_luong_giay, thoi_gian_troi_giay, ban_goc_id, so_lan_dan,
              truc_muc_tieu, truc_tro_ngai, truc_ke_hoach, doi_cach_lam, doi_cach_tra_loi,
              doi_cach_ly_do, goi_y_muc, nghi_vap, nghi_vi_sao, nghi_vi_sao_khac,
              nghi_lan_sau, cau_hoi_tu_dat, noi_giong_nhau, noi_nguyen_li, noi_dung_khac,
              chia_se_hoi, chia_se_nhan, chia_se_sua,
              ban_1_van_ban, ban_1_anh_id, ban_2_van_ban, ban_2_anh_id
         from submissions where id = $1 and student_id = $2`,
      [id, hs.studentId]
    );

    if (!row) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy bài nộp của bạn.' });
    }

    // Đã nộp rồi thì được xem "Nguyên lí của giáo viên" (chỉ chế độ N).
    let nguyenLiGiaoVien: string | undefined;
    if (row.che_do === 'N') {
      const ban = await docMotTuan(db, Number(row.tuan));
      nguyenLiGiaoVien = ban?.noiDung.nguyen_li_giao_vien ?? '';
    }

    return reply.send({
      baiNop: row,
      ...(nguyenLiGiaoVien !== undefined ? { nguyenLiGiaoVien } : {})
    });
  });

  // -------------------------------------------------------- bản nháp
  app.get('/drafts/:tuan', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await hocSinhCuaPhien(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const tuan = Number((request.params as { tuan: string }).tuan);
    if (!Number.isInteger(tuan) || tuan < 1 || tuan > 4) {
      return reply.code(400).send({ error: 'TUAN_KHONG_HOP_LE', message: 'Tuần phải từ 1 đến 4.' });
    }

    const row = await queryOne<{
      revision: number;
      du_lieu: Record<string, string>;
      mutation_id: string;
      cap_nhat_luc: Date;
    }>(
      db,
      `select revision, du_lieu, mutation_id, cap_nhat_luc from drafts where student_id = $1 and tuan = $2`,
      [hs.studentId, tuan]
    );

    return reply.send({
      tuan,
      revision: row?.revision ?? 0,
      cacO: row?.du_lieu ?? {},
      mutationId: row?.mutation_id ?? null,
      // Mốc cập nhật để giao diện so với bản nháp tạm trong localStorage.
      capNhatLuc: row?.cap_nhat_luc ?? null
    });
  });

  app.put('/drafts/:tuan', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await hocSinhCuaPhien(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const daKiem = DraftSchema.safeParse(request.body);
    if (!daKiem.success) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Bản nháp sai định dạng.' });
    }
    const { tuan, mutationId, expectedRevision, cac_o } = daKiem.data;

    // Chỉ nhận các ô có tên hợp lệ, tránh ghi rác vào JSON.
    const oHopLe = Object.entries(cac_o).filter(([ten]) => /^[a-z0-9_]{1,32}$/.test(ten));
    const duLieu = Object.fromEntries(oHopLe);

    const hienTai = await queryOne<{ revision: number; mutation_id: string | null }>(
      db,
      `select revision, mutation_id from drafts where student_id = $1 and tuan = $2`,
      [hs.studentId, tuan]
    );
    const revisionNow = hienTai?.revision ?? 0;

    // Gửi lặp cùng mutationId: trả lại kết quả cũ, không tăng revision.
    if (hienTai && hienTai.mutation_id === mutationId) {
      return reply.send({ ok: true, revision: hienTai.revision, lapLai: true });
    }

    if (revisionNow !== expectedRevision) {
      return reply.code(409).send({
        error: 'XUNG_DOT_PHIEN_BAN',
        message: 'Bản nháp đã đổi ở thiết bị khác.',
        revision: revisionNow
      });
    }

    await query(
      db,
      `insert into drafts (student_id, tuan, revision, mutation_id, du_lieu, cap_nhat_luc)
       values ($1, $2, 1, $3, $4, now())
       on conflict (student_id, tuan) do update
         set revision = drafts.revision + 1,
             mutation_id = excluded.mutation_id,
             du_lieu = excluded.du_lieu,
             cap_nhat_luc = now()`,
      [hs.studentId, tuan, mutationId, JSON.stringify(duLieu)]
    );

    return reply.send({ ok: true, revision: revisionNow + 1 });
  });

  // ------------------------------------------- ảnh cho Bản 1/Bản 2 (tuần 4)
  app.post(
    '/uploads',
    {
      bodyLimit: 3_000_000,
      config: { rateLimit: { max: 40, timeWindow: '1 minute' } }
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const hs = await hocSinhCuaPhien(request, db);
      if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

      const daKiem = UploadSchema.safeParse(request.body);
      if (!daKiem.success) {
        return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Ảnh gửi lên sai định dạng.' });
      }

      const base64 = daKiem.data.duLieuBase64.replace(/^data:[^;]+;base64,/, '');
      const duLieu = Buffer.from(base64, 'base64');
      if (duLieu.length === 0 || duLieu.length > ANH_TOI_DA_BYTE) {
        return reply.code(413).send({
          error: 'ANH_QUA_LON',
          message: 'Ảnh sau khi nén vượt quá 2 MB. Hãy chọn ảnh khác.'
        });
      }

      const kieuMime = kieuAnhTheoChuKy(duLieu);
      if (!kieuMime || kieuMime !== daKiem.data.kieuMime) {
        return reply.code(400).send({
          error: 'ANH_KHONG_HOP_LE',
          message: 'Tệp không phải ảnh JPEG/PNG/WebP hợp lệ.'
        });
      }

      const row = await queryOne<{ id: string }>(
        db,
        `insert into uploads (student_id, ten_tep, kieu_mime, kich_thuoc, du_lieu)
         values ($1, $2, $3, $4, $5) returning id`,
        [hs.studentId, daKiem.data.tenTep ?? null, kieuMime, duLieu.length, duLieu]
      );
      if (!row) throw new Error('UPLOAD_NOT_SAVED');

      return reply.code(201).send({ id: row.id, url: `/api/me/uploads/${row.id}` });
    }
  );

  app.get('/uploads/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const hs = await hocSinhCuaPhien(request, db);
    if (!hs) return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });

    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy ảnh.' });
    }

    const row = await queryOne<{ kieu_mime: string; du_lieu: Buffer }>(
      db,
      `select kieu_mime, du_lieu from uploads where id = $1 and student_id = $2`,
      [id, hs.studentId]
    );
    if (!row) return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Không tìm thấy ảnh.' });

    return reply
      .type(row.kieu_mime)
      .header('cache-control', 'private, max-age=300')
      .send(Buffer.from(row.du_lieu));
  });
}
