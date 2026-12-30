/**
 * Hồ sơ hành trình học sinh + xuất dữ liệu chấm rubric + phòng tranh.
 *
 *   POST /api/hoc-lieu/xac-minh-hoc-sinh     — kiểm tra mã + lớp (không tạo phiên)
 *   POST /api/hoc-lieu/phong-tranh           — lưu cách hiểu phòng tranh của học sinh
 *   GET  /api/admin/hanh-trinh/lop           — danh sách lớp để lọc
 *   GET  /api/admin/hanh-trinh?ma=...        — toàn bộ hành trình của một em
 *   GET  /api/admin/hanh-trinh/xuat.csv      — xuất CSV lọc theo lớp và ngày
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { PhuThuocRoute } from '../auth/routes.ts';
import { ghiNhatKy, yeuCauQuyen } from '../auth/guard.ts';
import { query, queryOne } from '../db.ts';
import { ghiCsv } from '../lib/csv.ts';
import {
  PHONG_TRANH_BAI_SCHEMA,
  XacMinhHocSinhSchema,
  nhanGoiYDaMo,
  nhanMucGoiYPhongTranh,
  nhanMucGoiYTram,
  quaHanNopMoi,
  thongBaoHetHan,
  timHocSinhTheoMa
} from '../hocLieuHan.ts';
import { NHAN_PHE } from '../tramTranhBien.ts';
import {
  dsLuaChonDaChon,
  hienThiTraLoi,
  layThongTinHocLieu,
  luaChonDoiY,
  nhanDiemMucHocLieu,
  nhanTrangThaiHocLieu,
  tenBoDayDu,
  tenDayDuHocLieu
} from '../hocLieuNhatKy.ts';

type CauHoi = { khoa: string; nhan: string; giaTri: string };

type MucHanhTrinh = {
  id: string;
  loai: 'nhat-ki' | 'phong-tranh' | 'tram-tranh-bien' | 'hoc-lieu';
  nhanLoai: string;
  thoiGian: string;
  maHocSinh: string;
  lop: string;
  truong: string;
  tieuDe: string;
  phuDe: string;
  doiY: boolean;
  mucGoiY: number;
  mucGoiYNhan: string;
  goiYDaMoNhan: string;
  cauHoiTraLoi: CauHoi[];
  /** Chỉ có với bài Học liệu Nhật ký: thông tin để giáo viên chấm mức 1–3. */
  chamHocLieu?: {
    studentId: string;
    idHocLieu: string;
    trangThai: 'nhap' | 'nop';
    soCauDaTraLoi: number;
    tongSoCau: number;
    diemMuc: number | null;
    diemMucNhan: string;
    nhanXetGv: string;
  };
  /** Dữ liệu thô để xuất CSV (mỗi khóa là một cột). */
  cot: Record<string, string | number>;
};

function ngayVi(ngay: Date | string): string {
  const d = ngay instanceof Date ? ngay : new Date(String(ngay));
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh'
  });
}

function iso(ngay: Date | string): string {
  const d = ngay instanceof Date ? ngay : new Date(String(ngay));
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function coDoiY(text: string): boolean {
  const s = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  return s.includes('doi y') || s.includes('doi quan diem') || s.includes('doi cach') || s.trim() === 'doi';
}

function ghiCoTieuDe(labels: [string, unknown][]): CauHoi[] {
  return labels
    .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '')
    .map(([nhan, v], i) => ({ khoa: String(i), nhan, giaTri: String(v).trim() }));
}

const NHAN_TUAN: Record<string, string> = {
  thu_lam: 'Thử làm',
  nghi_1: 'Nghĩ 1',
  nghi_2: 'Nghĩ 2',
  nghi_3: 'Nghĩ 3',
  noi: 'Nói',
  san_pham: 'Sản phẩm',
  chia_se: 'Chia sẻ',
  tu_danh_gia: 'Tự đánh giá',
  phe: 'Phe (tuần 3)',
  doi_hay_giu: 'Đổi hay giữ (tuần 3)',
  kiem_soat: 'Kiểm soát',
  ngoai_kiem_soat: 'Ngoài kiểm soát'
};

const NHAN_TRA_LOI_TRAM: [string, string][] = [
  ['lile', 'Lí lẽ phe mình'],
  ['doiphe', 'Lí lẽ phe kia'],
  ['dh1', 'Trả lời đọc hiểu 1'],
  ['dh2', 'Trả lời đọc hiểu 2'],
  ['vap', 'Em vấp ở đâu, vì sao, lần sau sẽ làm gì'],
  ['noi', 'Nối với cuộc sống'],
  ['hieuthem', 'Góc nhìn phe bạn giúp em hiểu thêm'],
  ['caunho', 'Một câu em muốn nhớ'],
  ['luan_diem', 'Luận điểm mạnh nhất phía bên kia'],
  ['phat_trien', 'Em phát triển luận điểm ấy thế nào'],
  ['bang_chung', 'Bằng chứng, ví dụ, liên hệ văn học'],
  ['gioi_han', 'Giới hạn của lập luận / điều chỉnh'],
  ['vi_sao', 'Vì sao giữ hoặc đổi ý'],
  ['hoc_duoc', 'Điều em học được từ phía bên kia'],
  ['lan_sau', 'Lần sau em sẽ…'],
  ['kien_nghi', 'Kiến nghị bốc được (thẻ)'],
  ['so_lan_doi_phe', 'Số lần đổi phe']
];

// =====================================================================
//  API công khai cho học liệu ngoài nhật ký — /api/hoc-lieu
// =====================================================================

export async function publicHocLieuRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db, config } = opts;

  app.post(
    '/xac-minh-hoc-sinh',
    { config: { rateLimit: { max: 1000, timeWindow: '1 minute' } } },
    async (request: FastifyRequest, reply: FastifyReply) => {
    const daKiem = XacMinhHocSinhSchema.safeParse(request.body);
    if (!daKiem.success) {
      return reply.code(400).send({
        error: 'DU_LIEU_KHONG_HOP_LE',
        message: 'Em chọn lớp và nhập mã học sinh (như khi vào Nhật kí) nhé.'
      });
    }
    const hs = await timHocSinhTheoMa(db, daKiem.data.classId, daKiem.data.code);
    if (!hs) {
      return reply.code(400).send({
        error: 'SAI_THONG_TIN_HOC_SINH',
        message: 'Mã học sinh hoặc lớp chưa đúng. Em kiểm tra lại mã và chọn đúng lớp của mình nhé.'
      });
    }
    return reply.send({
      ok: true,
      classId: hs.classId,
      ma: hs.ma,
      lop: hs.lop,
      lopMa: hs.lopMa,
      truong: hs.truong,
      quaHan: quaHanNopMoi(config),
      thongBaoHan: quaHanNopMoi(config) ? thongBaoHetHan(config) : ''
    });
  });

  app.post(
    '/phong-tranh',
    { config: { rateLimit: { max: 1000, timeWindow: '1 minute' } } },
    async (request: FastifyRequest, reply: FastifyReply) => {
    if (quaHanNopMoi(config)) {
      return reply.code(403).send({ error: 'DA_HET_HAN_NOP_BAI', message: thongBaoHetHan(config) });
    }
    const daKiem = PHONG_TRANH_BAI_SCHEMA.safeParse(request.body);
    if (!daKiem.success) {
      return reply.code(400).send({
        error: 'DU_LIEU_KHONG_HOP_LE',
        message: 'Bài phòng tranh thiếu hoặc sai định dạng.',
        chiTiet: daKiem.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
      });
    }
    const v = daKiem.data;
    if (v.botField && v.botField.trim() !== '') return reply.code(201).send({ ok: true });

    const cachHieuDau = v.cachHieuDau.replace(/\r\n/g, '\n').trim();
    const cachHieuSau = v.cachHieuSau.replace(/\r\n/g, '\n').trim();
    const suaGi = v.suaGi.replace(/\r\n/g, '\n').trim();
    const viSao = v.viSao.replace(/\r\n/g, '\n').trim();
    if (!cachHieuDau && !cachHieuSau && !suaGi && !viSao) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Bài gửi chưa có câu trả lời nào.' });
    }

    const hs = await timHocSinhTheoMa(db, v.classId, v.maHocSinh);
    if (!hs) {
      return reply.code(400).send({
        error: 'SAI_THONG_TIN_HOC_SINH',
        message: 'Mã học sinh hoặc lớp chưa đúng. Em chọn đúng lớp và nhập mã như khi vào Nhật kí nhé.'
      });
    }
    const goiY = [...new Set(v.goiYDaMo.map(x => x.trim()).filter(Boolean))];

    const row = await queryOne<{ id: string; cap_nhat_luc: Date }>(
      db,
      `insert into phong_tranh_bai
         (student_id, class_id, school_id, ma_hoc_sinh, lop, truong, tranh_key, tranh_ten,
          cach_hieu_dau, cach_hieu_sau, sua_gi, vi_sao, muc_goi_y, goi_y_da_mo)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb)
       on conflict (student_id, tranh_key) do update set
         class_id = excluded.class_id,
         school_id = excluded.school_id,
         ma_hoc_sinh = excluded.ma_hoc_sinh,
         lop = excluded.lop,
         truong = excluded.truong,
         tranh_ten = excluded.tranh_ten,
         cach_hieu_dau = excluded.cach_hieu_dau,
         cach_hieu_sau = excluded.cach_hieu_sau,
         sua_gi = excluded.sua_gi,
         vi_sao = excluded.vi_sao,
         muc_goi_y = excluded.muc_goi_y,
         goi_y_da_mo = excluded.goi_y_da_mo,
         cap_nhat_luc = now()
       returning id, cap_nhat_luc`,
      [
        hs.studentId,
        hs.classId,
        hs.schoolId,
        hs.ma,
        hs.lop,
        hs.truong,
        v.tranhKey,
        v.tranhTen.trim(),
        cachHieuDau,
        cachHieuSau,
        suaGi,
        viSao,
        v.mucGoiY,
        JSON.stringify(goiY)
      ]
    );
    if (!row) throw new Error('PHONG_TRANH_NOT_SAVED');
    return reply.code(201).send({ ok: true, id: row.id, thoiGianNop: row.cap_nhat_luc });
  });
}

// =====================================================================
//  Quản trị hành trình — /api/admin/hanh-trinh
// =====================================================================

type HangNhatKi = {
  id: string;
  tuan: number;
  nhan_luc: Date;
  che_do: string | null;
  thu_lam: string | null;
  nghi_1: string | null;
  nghi_2: string | null;
  nghi_3: string | null;
  noi: string | null;
  san_pham: string | null;
  chia_se: string | null;
  tu_danh_gia: string | null;
  phe: string | null;
  doi_hay_giu: string | null;
  kiem_soat: string | null;
  ngoai_kiem_soat: string | null;
  goi_y_muc: number;
  ma: string;
  lop: string;
  truong: string;
  lop_ma: string | null;
};

type HangPhongTranh = {
  id: string;
  cap_nhat_luc: Date;
  tranh_key: string;
  tranh_ten: string;
  cach_hieu_dau: string;
  cach_hieu_sau: string;
  sua_gi: string;
  vi_sao: string;
  muc_goi_y: number;
  goi_y_da_mo: unknown;
  ma_hoc_sinh: string;
  lop: string;
  truong: string;
  ma: string | null;
  lop_hien_tai: string | null;
  truong_hien_tai: string | null;
};

type HangTram = {
  id: string;
  loai: 'tram' | 'the';
  tram_so: string;
  tram_ten: string;
  phe_dau: string;
  ket_thuc: string;
  ma_tu_dat: string;
  tra_loi: Record<string, unknown> | null;
  muc_goi_y: number;
  goi_y_da_mo: unknown;
  tao_luc: Date;
  ma_hoc_sinh: string;
  lop: string;
  truong: string;
  ma: string | null;
  lop_hien_tai: string | null;
  truong_hien_tai: string | null;
};

type HangBaiHocLieu = {
  student_id: string;
  id_hoc_lieu: string;
  so_cau: number;
  noi_dung_tra_loi: string;
  lua_chon: unknown;
  trang_thai: string;
  thoi_gian: Date;
  diem_muc: number | null;
  nhan_xet_gv: string | null;
  ma_hoc_sinh: string;
  lop: string;
  truong: string;
  ma: string | null;
  lop_hien_tai: string | null;
  truong_hien_tai: string | null;
};

/** Số cột câu trả lời dành cho Học liệu Nhật ký trong CSV (đủ cho 8 câu/phiếu). */
const SO_CAU_CSV_HOC_LIEU = 8;

function itemNhatKi(r: HangNhatKi): MucHanhTrinh {
  const co: Record<string, unknown> = {
    thu_lam: r.thu_lam,
    nghi_1: r.nghi_1,
    nghi_2: r.nghi_2,
    nghi_3: r.nghi_3,
    noi: r.noi,
    san_pham: r.san_pham,
    chia_se: r.chia_se,
    tu_danh_gia: r.tu_danh_gia,
    phe: r.phe,
    doi_hay_giu: r.doi_hay_giu,
    kiem_soat: r.kiem_soat,
    ngoai_kiem_soat: r.ngoai_kiem_soat
  };
  const cauHoiTraLoi = ghiCoTieuDe(Object.entries(NHAN_TUAN).map(([k, nhan]) => [nhan, co[k]]));
  const doiY = coDoiY(r.doi_hay_giu ?? '');
  const muc = r.goi_y_muc ?? 0;
  return {
    id: `nk-${r.id}`,
    loai: 'nhat-ki',
    nhanLoai: 'Nhật kí 4 tuần',
    thoiGian: iso(r.nhan_luc),
    maHocSinh: r.ma,
    lop: r.lop,
    truong: r.truong,
    tieuDe: `Nhật kí tuần ${r.tuan}`,
    phuDe: `Tuần ${r.tuan} · Chế độ ${r.che_do === 'N' ? 'N' : 'G'}`,
    doiY,
    mucGoiY: muc,
    mucGoiYNhan: muc > 0 ? `Mức ${muc}` : 'Chưa mở gợi ý',
    goiYDaMoNhan: '',
    cauHoiTraLoi,
    cot: {
      tuan: r.tuan,
      thuLam: r.thu_lam ?? '',
      nghi1: r.nghi_1 ?? '',
      nghi2: r.nghi_2 ?? '',
      nghi3: r.nghi_3 ?? '',
      noi: r.noi ?? '',
      sanPham: r.san_pham ?? '',
      chiaSe: r.chia_se ?? '',
      tuDanhGia: r.tu_danh_gia ?? '',
      phe: r.phe ?? '',
      doiHayGiu: r.doi_hay_giu ?? '',
      kiemSoat: r.kiem_soat ?? '',
      ngoaiKiemSoat: r.ngoai_kiem_soat ?? ''
    }
  };
}

function itemPhongTranh(r: HangPhongTranh): MucHanhTrinh {
  const muc = r.muc_goi_y ?? 0;
  const ma = r.ma_hoc_sinh || r.ma || '';
  const lop = r.lop || r.lop_hien_tai || '';
  const truong = r.truong || r.truong_hien_tai || '';
  const cauHoiTraLoi = ghiCoTieuDe([
    ['Cách hiểu đầu tiên khi mới nhìn tranh', r.cach_hieu_dau],
    ['Cách hiểu sau khi đọc tên tranh / nghe góc nhìn khác', r.cach_hieu_sau],
    ['Mình đã sửa gì', r.sua_gi],
    ['Vì sao', r.vi_sao]
  ]);
  const goiY = nhanGoiYDaMo('phong-tranh', r.goi_y_da_mo);
  return {
    id: `pt-${r.id}`,
    loai: 'phong-tranh',
    nhanLoai: 'Phòng tranh',
    thoiGian: iso(r.cap_nhat_luc),
    maHocSinh: ma,
    lop,
    truong,
    tieuDe: `Phòng tranh · ${r.tranh_ten || r.tranh_key}`,
    phuDe: `Tranh: ${r.tranh_ten || r.tranh_key}`,
    doiY: Boolean(r.sua_gi.trim() || r.cach_hieu_sau.trim()),
    mucGoiY: muc,
    mucGoiYNhan: nhanMucGoiYPhongTranh(muc),
    goiYDaMoNhan: goiY,
    cauHoiTraLoi,
    cot: {
      tranh: r.tranh_ten || r.tranh_key,
      cachHieuDau: r.cach_hieu_dau,
      cachHieuSau: r.cach_hieu_sau,
      suaGi: r.sua_gi,
      viSao: r.vi_sao
    }
  };
}

function itemTram(r: HangTram): MucHanhTrinh {
  const tl = (r.tra_loi && typeof r.tra_loi === 'object' ? r.tra_loi : {}) as Record<string, unknown>;
  const gt = (k: string): string => (typeof tl[k] === 'string' ? tl[k] : '');
  const muc = r.muc_goi_y ?? 0;
  const ma = r.ma_hoc_sinh || r.ma || '';
  const lop = r.lop || r.lop_hien_tai || '';
  const truong = r.truong || r.truong_hien_tai || '';
  const laTram = r.loai === 'tram';
  const doiY = coDoiY(r.ket_thuc);
  const cauHoiTraLoi = ghiCoTieuDe([
    ['Phe ban đầu', NHAN_PHE[r.phe_dau] ?? r.phe_dau],
    ...NHAN_TRA_LOI_TRAM.map(([k, nhan]): [string, unknown] => [nhan, gt(k)]),
    [laTram ? 'Kết thúc trạm' : 'Quyết định sau tranh biện', r.ket_thuc],
    ['Mã tự đặt', r.ma_tu_dat]
  ]);
  const goiY = nhanGoiYDaMo('tram', r.goi_y_da_mo);
  return {
    id: `tb-${r.id}`,
    loai: 'tram-tranh-bien',
    nhanLoai: laTram ? 'Trạm tranh biện' : 'Phiếu đổi/giữ ý (Thẻ trạm)',
    thoiGian: iso(r.tao_luc),
    maHocSinh: ma,
    lop,
    truong,
    tieuDe: laTram ? `Trạm ${r.tram_so}: ${r.tram_ten}` : r.tram_ten || 'Phiếu đổi/giữ ý',
    phuDe: `Trạm ${r.tram_so} · ${laTram ? 'Trạm tranh biện Ngữ văn' : 'Phiếu đổi/giữ ý'}`,
    doiY,
    mucGoiY: muc,
    mucGoiYNhan: nhanMucGoiYTram(muc),
    goiYDaMoNhan: goiY,
    cauHoiTraLoi,
    cot: {
      tram: laTram ? `Trạm ${r.tram_so}: ${r.tram_ten}` : r.tram_ten || 'Phiếu đổi/giữ ý',
      pheDau: NHAN_PHE[r.phe_dau] ?? r.phe_dau,
      liLePheMinh: gt('lile'),
      liLePheKia: gt('doiphe'),
      giuHayDoi: r.ket_thuc,
      doiY: doiY ? 'Có' : 'Không',
      traLoiDocHieu1: gt('dh1'),
      traLoiDocHieu2: gt('dh2'),
      vap: gt('vap'),
      noi: gt('noi'),
      hieuThem: gt('hieuthem'),
      cauMuonNho: gt('caunho'),
      maTuDat: r.ma_tu_dat
    }
  };
}

async function layNhatKi(db: PhuThuocRoute['db'], ids: string[], classId?: string, tu?: string, den?: string): Promise<HangNhatKi[]> {
  const dk: string[] = [];
  const ts: unknown[] = [];
  if (ids.length) {
    ts.push(ids);
    dk.push(`s.student_id = any($${ts.length}::uuid[])`);
  }
  if (classId) {
    ts.push(classId);
    dk.push(`s.class_id = $${ts.length}`);
  }
  if (tu) {
    ts.push(tu);
    dk.push(`s.nhan_luc >= $${ts.length}::timestamptz`);
  }
  if (den) {
    ts.push(den);
    dk.push(`s.nhan_luc <= $${ts.length}::timestamptz`);
  }
  const where = dk.length ? `where ${dk.join(' and ')}` : '';
  return query<HangNhatKi>(
    db,
    `select s.id, s.tuan, s.nhan_luc, s.che_do, s.thu_lam, s.nghi_1, s.nghi_2, s.nghi_3, s.noi,
            s.san_pham, s.chia_se, s.tu_danh_gia, s.phe, s.doi_hay_giu, s.kiem_soat,
            s.ngoai_kiem_soat, s.goi_y_muc, st.ma, c.ten as lop, c.ma as lop_ma, sc.ten as truong
       from submissions s
       join students st on st.id = s.student_id
       join classes c on c.id = s.class_id
       join schools sc on sc.id = s.school_id
       ${where}`,
    ts
  );
}

async function layPhongTranh(db: PhuThuocRoute['db'], ids: string[], classId?: string, tu?: string, den?: string): Promise<HangPhongTranh[]> {
  const dk: string[] = [];
  const ts: unknown[] = [];
  if (ids.length) {
    ts.push(ids);
    dk.push(`g.student_id = any($${ts.length}::uuid[])`);
  }
  if (classId) {
    ts.push(classId);
    dk.push(`g.class_id = $${ts.length}`);
  }
  if (tu) {
    ts.push(tu);
    dk.push(`g.cap_nhat_luc >= $${ts.length}::timestamptz`);
  }
  if (den) {
    ts.push(den);
    dk.push(`g.cap_nhat_luc <= $${ts.length}::timestamptz`);
  }
  const where = dk.length ? `where ${dk.join(' and ')}` : '';
  return query<HangPhongTranh>(
    db,
    `select g.id, g.cap_nhat_luc, g.tranh_key, g.tranh_ten, g.cach_hieu_dau, g.cach_hieu_sau,
            g.sua_gi, g.vi_sao, g.muc_goi_y, g.goi_y_da_mo, g.ma_hoc_sinh, g.lop, g.truong,
            st.ma, c.ten as lop_hien_tai, sc.ten as truong_hien_tai
       from phong_tranh_bai g
       left join students st on st.id = g.student_id
       left join classes c on c.id = g.class_id
       left join schools sc on sc.id = g.school_id
       ${where}`,
    ts
  );
}

async function layTram(db: PhuThuocRoute['db'], ids: string[], classId?: string, tu?: string, den?: string): Promise<HangTram[]> {
  const dk: string[] = [];
  const ts: unknown[] = [];
  if (ids.length) {
    ts.push(ids);
    dk.push(`t.student_id = any($${ts.length}::uuid[])`);
  } else if (!classId) {
    // Xuất toàn bộ: bỏ qua dòng cũ chưa gắn học sinh (bài test trước đây).
    dk.push(`t.student_id is not null`);
  }
  if (classId) {
    ts.push(classId);
    dk.push(`t.class_id = $${ts.length}`);
  }
  if (tu) {
    ts.push(tu);
    dk.push(`t.tao_luc >= $${ts.length}::timestamptz`);
  }
  if (den) {
    ts.push(den);
    dk.push(`t.tao_luc <= $${ts.length}::timestamptz`);
  }
  const where = dk.length ? `where ${dk.join(' and ')}` : '';
  return query<HangTram>(
    db,
    `select t.id, t.loai, t.tram_so, t.tram_ten, t.phe_dau, t.ket_thuc, t.ma_tu_dat, t.tra_loi,
            t.muc_goi_y, t.goi_y_da_mo, t.tao_luc, t.ma_hoc_sinh, t.lop, t.truong,
            st.ma, c.ten as lop_hien_tai, sc.ten as truong_hien_tai
       from tram_tranh_bien_bai t
       left join students st on st.id = t.student_id
       left join classes c on c.id = t.class_id
       left join schools sc on sc.id = t.school_id
       ${where}`,
    ts
  );
}

/**
 * Gộp các câu trả lời của cùng một học sinh cho cùng một học liệu thành một
 * "bài" để hiện trong hành trình và xuất một dòng CSV.
 */
function nhomHocLieu(rows: HangBaiHocLieu[]): MucHanhTrinh[] {
  const nhom = new Map<string, HangBaiHocLieu[]>();
  for (const r of rows) {
    const khoa = `${r.student_id}\u0000${r.id_hoc_lieu}`;
    const ds = nhom.get(khoa);
    if (ds) ds.push(r);
    else nhom.set(khoa, [r]);
  }

  const items: MucHanhTrinh[] = [];
  for (const ds of nhom.values()) {
    ds.sort((a, b) => a.so_cau - b.so_cau);
    const dau = ds[0];
    if (!dau) continue;
    const tt = layThongTinHocLieu(dau.id_hoc_lieu);
    const ma = dau.ma_hoc_sinh || dau.ma || '';
    const lop = dau.lop || dau.lop_hien_tai || '';
    const truong = dau.truong || dau.truong_hien_tai || '';
    const thoiGian = ds.reduce((max, r) => (r.thoi_gian > max ? r.thoi_gian : max), dau.thoi_gian);
    const daNop = ds.some(r => r.trang_thai === 'nop');
    const diemMuc = ds.reduce<number | null>((m, r) => (r.diem_muc !== null ? r.diem_muc : m), null);
    const nhanXetGv = ds.map(r => r.nhan_xet_gv ?? '').find(s => s.trim() !== '') ?? '';
    const doiY = ds.some(r => luaChonDoiY(r.lua_chon));
    const ten = tt ? tenDayDuHocLieu(tt) : dau.id_hoc_lieu;
    const bo = tt ? tenBoDayDu(tt) : 'Học liệu Nhật ký';
    const cauHoiTraLoi = ds
      .map(r => {
        const q = tt?.cauHoiTheoSo.get(r.so_cau);
        return {
          khoa: String(r.so_cau),
          nhan: q ? `Câu ${r.so_cau}: ${q.noiDung}` : `Câu ${r.so_cau}`,
          giaTri: hienThiTraLoi(r.noi_dung_tra_loi, r.lua_chon)
        };
      })
      .filter(c => c.giaTri.trim() !== '');

    const cot: Record<string, string | number> = {
      hocLieu: ten,
      boHocLieu: bo,
      trangThaiHocLieu: nhanTrangThaiHocLieu(daNop ? 'nop' : 'nhap'),
      diemMucHocLieu: diemMuc ?? '',
      nhanXetGvHocLieu: nhanXetGv
    };
    for (let i = 1; i <= SO_CAU_CSV_HOC_LIEU; i++) cot[`hocLieuCau${i}`] = '';
    for (const r of ds) {
      if (r.so_cau >= 1 && r.so_cau <= SO_CAU_CSV_HOC_LIEU) {
        cot[`hocLieuCau${r.so_cau}`] = hienThiTraLoi(r.noi_dung_tra_loi, r.lua_chon);
      }
    }

    items.push({
      id: `hl-${dau.student_id}-${dau.id_hoc_lieu}`,
      loai: 'hoc-lieu',
      nhanLoai: 'Học liệu Nhật ký',
      thoiGian: iso(thoiGian),
      maHocSinh: ma,
      lop,
      truong,
      tieuDe: ten,
      phuDe: `${bo} · ${nhanTrangThaiHocLieu(daNop ? 'nop' : 'nhap')} · ${cauHoiTraLoi.length}/${tt?.cauHoi.length ?? cauHoiTraLoi.length} câu`,
      doiY,
      mucGoiY: 0,
      mucGoiYNhan: '',
      goiYDaMoNhan: '',
      cauHoiTraLoi,
      chamHocLieu: {
        studentId: dau.student_id,
        idHocLieu: dau.id_hoc_lieu,
        trangThai: daNop ? 'nop' : 'nhap',
        soCauDaTraLoi: cauHoiTraLoi.length,
        tongSoCau: tt?.cauHoi.length ?? cauHoiTraLoi.length,
        diemMuc,
        diemMucNhan: nhanDiemMucHocLieu(diemMuc),
        nhanXetGv
      },
      cot
    });
  }
  return items;
}

async function layBaiHocLieu(
  db: PhuThuocRoute['db'],
  ids: string[],
  classId?: string,
  tu?: string,
  den?: string
): Promise<HangBaiHocLieu[]> {
  const dk: string[] = [];
  const ts: unknown[] = [];
  if (ids.length) {
    ts.push(ids);
    dk.push(`b.student_id = any($${ts.length}::uuid[])`);
  }
  if (classId) {
    ts.push(classId);
    dk.push(`b.class_id = $${ts.length}`);
  }
  if (tu) {
    ts.push(tu);
    dk.push(`b.thoi_gian >= $${ts.length}::timestamptz`);
  }
  if (den) {
    ts.push(den);
    dk.push(`b.thoi_gian <= $${ts.length}::timestamptz`);
  }
  const where = dk.length ? `where ${dk.join(' and ')}` : '';
  return query<HangBaiHocLieu>(
    db,
    `select b.student_id, b.id_hoc_lieu, b.so_cau, b.noi_dung_tra_loi, b.lua_chon,
            b.trang_thai, b.thoi_gian, b.diem_muc, b.nhan_xet_gv,
            b.ma_hoc_sinh, b.lop, b.truong,
            st.ma, c.ten as lop_hien_tai, sc.ten as truong_hien_tai
       from bai_lam_hoc_lieu b
       left join students st on st.id = b.student_id
       left join classes c on c.id = b.class_id
       left join schools sc on sc.id = b.school_id
       ${where}`,
    ts
  );
}

const COT_XUAT: { key: string; nhan: string }[] = [
  { key: 'loai', nhan: 'Loại bài' },
  { key: 'thoiGian', nhan: 'Thời gian' },
  { key: 'maHocSinh', nhan: 'Mã học sinh' },
  { key: 'lop', nhan: 'Lớp' },
  { key: 'truong', nhan: 'Trường' },
  { key: 'tuan', nhan: 'Tuần' },
  { key: 'thuLam', nhan: 'Thử làm' },
  { key: 'nghi1', nhan: 'Nghĩ 1' },
  { key: 'nghi2', nhan: 'Nghĩ 2' },
  { key: 'nghi3', nhan: 'Nghĩ 3' },
  { key: 'noi', nhan: 'Nói' },
  { key: 'sanPham', nhan: 'Sản phẩm' },
  { key: 'chiaSe', nhan: 'Chia sẻ' },
  { key: 'tuDanhGia', nhan: 'Tự đánh giá' },
  { key: 'phe', nhan: 'Phe (nhật kí tuần 3)' },
  { key: 'doiHayGiu', nhan: 'Đổi hay giữ (nhật kí tuần 3)' },
  { key: 'kiemSoat', nhan: 'Kiểm soát' },
  { key: 'ngoaiKiemSoat', nhan: 'Ngoài kiểm soát' },
  { key: 'tranh', nhan: 'Tranh' },
  { key: 'cachHieuDau', nhan: 'Cách hiểu đầu tiên khi mới nhìn tranh' },
  { key: 'cachHieuSau', nhan: 'Cách hiểu sau khi đọc tên tranh / nghe góc nhìn khác' },
  { key: 'suaGi', nhan: 'Mình đã sửa gì' },
  { key: 'viSao', nhan: 'Vì sao' },
  { key: 'tram', nhan: 'Trạm / phiếu' },
  { key: 'pheDau', nhan: 'Phe ban đầu' },
  { key: 'liLePheMinh', nhan: 'Lí lẽ phe mình' },
  { key: 'liLePheKia', nhan: 'Lí lẽ phe kia' },
  { key: 'giuHayDoi', nhan: 'Giữ hay đổi ý' },
  { key: 'doiY', nhan: 'Có đổi ý' },
  { key: 'traLoiDocHieu1', nhan: 'Trả lời đọc hiểu 1' },
  { key: 'traLoiDocHieu2', nhan: 'Trả lời đọc hiểu 2' },
  { key: 'vap', nhan: 'Em vấp ở đâu, vì sao, lần sau sẽ làm gì' },
  { key: 'hieuThem', nhan: 'Góc nhìn phe bạn giúp em hiểu thêm' },
  { key: 'cauMuonNho', nhan: 'Một câu em muốn nhớ' },
  { key: 'maTuDat', nhan: 'Mã tự đặt' },
  { key: 'mucGoiY', nhan: 'Mức gợi ý đã mở (số)' },
  { key: 'mucGoiYNhan', nhan: 'Mức gợi ý đã mở' },
  { key: 'goiYDaMo', nhan: 'Thẻ gợi ý đã mở' },
  { key: 'hocLieu', nhan: 'Học liệu' },
  { key: 'boHocLieu', nhan: 'Bộ học liệu' },
  { key: 'trangThaiHocLieu', nhan: 'Trạng thái bài học liệu' },
  ...Array.from({ length: SO_CAU_CSV_HOC_LIEU }, (_, i) => ({
    key: `hocLieuCau${i + 1}`,
    nhan: `Học liệu — Câu ${i + 1}`
  })),
  { key: 'diemMucHocLieu', nhan: 'Điểm mức học liệu (1–3)' },
  { key: 'nhanXetGvHocLieu', nhan: 'Nhận xét của giáo viên (học liệu)' }
];

function hangXuat(it: MucHanhTrinh): Record<string, string | number> {
  return {
    ...it.cot,
    loai: it.nhanLoai,
    thoiGian: ngayVi(it.thoiGian),
    maHocSinh: it.maHocSinh,
    lop: it.lop,
    truong: it.truong,
    mucGoiY: it.mucGoiY,
    mucGoiYNhan: it.mucGoiYNhan,
    goiYDaMo: it.goiYDaMoNhan
  };
}

function docNgay(v: string | undefined, cuoiNgay: boolean): string | undefined {
  if (!v) return undefined;
  const s = v.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined;
  const d = new Date(`${s}T${cuoiNgay ? '23:59:59.999' : '00:00:00'}+07:00`);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

const LocXuatSchema = z.object({
  classId: z.string().uuid().optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  loai: z.enum(['all', 'nhat-ki', 'phong-tranh', 'tram-tranh-bien', 'hoc-lieu']).default('all')
});

const ChamHocLieuSchema = z.object({
  studentId: z.string().uuid('Học sinh không hợp lệ'),
  idHocLieu: z.string().trim().min(1).max(80),
  diemMuc: z.union([z.literal(1), z.literal(2), z.literal(3), z.null()]),
  nhanXetGv: z.string().max(4000).default('')
});

const TimKiemSchema = z.object({
  ma: z.string().trim().min(2, 'Nhập mã học sinh (ít nhất 2 ký tự)').max(30),
  classId: z.string().uuid().optional()
});

export async function adminHanhTrinhRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db } = opts;

  app.get('/lop', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauQuyen(request, reply, db, 'submission.read'))) return;
    const rows = await query<{ id: string; ma: string; ten: string; truong: string; so_hs: number }>(
      db,
      `select c.id, c.ma, c.ten, sc.ten as truong,
              (select count(*)::int from students st where st.class_id = c.id) as so_hs
         from classes c
         join schools sc on sc.id = c.school_id
        where c.dang_hoat_dong and sc.dang_hoat_dong
          and exists (select 1 from students st where st.class_id = c.id)
        order by sc.ten, c.ten`
    );
    return reply.send({ items: rows });
  });

  app.get('/', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauQuyen(request, reply, db, 'submission.read'))) return;

    const daKiem = TimKiemSchema.safeParse(request.query);
    if (!daKiem.success) {
      return reply.code(400).send({
        error: 'DU_LIEU_KHONG_HOP_LE',
        message: daKiem.error.issues[0]?.message ?? 'Nhập mã học sinh cần tìm.'
      });
    }
    const { ma, classId } = daKiem.data;
    const maChuan = ma.toUpperCase().replace(/\s+/g, '');
    const thamSo: unknown[] = [maChuan];
    let locLop = '';
    if (classId) {
      thamSo.push(classId);
      locLop = ` and st.class_id = $${thamSo.length}`;
    }
    const hocSinh = await query<{
      student_id: string;
      ma: string;
      lop: string;
      lop_ma: string;
      truong: string;
      class_id: string;
    }>(
      db,
      `select distinct st.id as student_id, st.ma, c.ten as lop, c.ma as lop_ma, sc.ten as truong, c.id as class_id
         from students st
         join classes c on c.id = st.class_id
         join schools sc on sc.id = st.school_id
        where (
          upper(st.ma) = $1
          or exists (select 1 from student_code_aliases a where a.student_id = st.id and upper(a.alias) = $1)
        )${locLop}
        order by sc.ten, c.ten, st.ma`,
      thamSo
    );
    if (hocSinh.length === 0) return reply.send({ hocSinh: [], items: [] });

    const ids = hocSinh.map(h => h.student_id);
    const [nk, pt, tb, hl] = await Promise.all([
      layNhatKi(db, ids),
      layPhongTranh(db, ids),
      layTram(db, ids),
      layBaiHocLieu(db, ids)
    ]);
    const items = [
      ...nk.map(itemNhatKi),
      ...pt.map(itemPhongTranh),
      ...tb.map(itemTram),
      ...nhomHocLieu(hl)
    ].sort((a, b) => a.thoiGian.localeCompare(b.thoiGian));
    return reply.send({
      hocSinh: hocSinh.map(h => ({
        studentId: h.student_id,
        ma: h.ma,
        lop: h.lop,
        lopMa: h.lop_ma,
        truong: h.truong,
        classId: h.class_id
      })),
      items
    });
  });

  app.get('/xuat.csv', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!(await yeuCauQuyen(request, reply, db, 'submission.export'))) return;

    const daKiem = LocXuatSchema.safeParse(request.query);
    if (!daKiem.success) {
      return reply.code(400).send({ error: 'DU_LIEU_KHONG_HOP_LE', message: 'Bộ lọc lớp/ngày không hợp lệ.' });
    }
    const { classId, loai } = daKiem.data;
    const tu = docNgay(daKiem.data.from, false);
    const den = docNgay(daKiem.data.to, true);

    const items: MucHanhTrinh[] = [];
    if (loai === 'all' || loai === 'nhat-ki') {
      const nk = await layNhatKi(db, [], classId, tu, den);
      items.push(...nk.map(itemNhatKi));
    }
    if (loai === 'all' || loai === 'phong-tranh') {
      const pt = await layPhongTranh(db, [], classId, tu, den);
      items.push(...pt.map(itemPhongTranh));
    }
    if (loai === 'all' || loai === 'tram-tranh-bien') {
      const tb = await layTram(db, [], classId, tu, den);
      items.push(...tb.map(itemTram));
    }
    if (loai === 'all' || loai === 'hoc-lieu') {
      const hl = await layBaiHocLieu(db, [], classId, tu, den);
      items.push(...nhomHocLieu(hl));
    }

    items.sort((a, b) => {
      const x = `${a.lop}\u0000${a.maHocSinh}\u0000${a.thoiGian}`;
      const y = `${b.lop}\u0000${b.maHocSinh}\u0000${b.thoiGian}`;
      return x.localeCompare(y, 'vi');
    });

    const csv = ghiCsv(
      COT_XUAT.map(c => c.nhan),
      items.map(it => {
        const r = hangXuat(it);
        return COT_XUAT.map(c => r[c.key] ?? '');
      })
    );
    const ten = `rubric-${loai === 'all' ? 'tat-ca' : loai}${daKiem.data.from ? `-tu-${daKiem.data.from}` : ''}${daKiem.data.to ? `-den-${daKiem.data.to}` : ''}.csv`;
    reply.header('content-type', 'text/csv; charset=utf-8');
    reply.header('content-disposition', `attachment; filename="${ten}"`);
    // Dữ liệu học sinh: cấm mọi tầng (trình duyệt/CDN) lưu đệm.
    reply.header('cache-control', 'private, no-store, max-age=0');
    reply.header('pragma', 'no-cache');
    return reply.send(csv);
  });

  /**
   * Giáo viên chấm mức 1–3 và ghi nhận xét cho một bài Học liệu Nhật ký của
   * một học sinh. Cập nhật mọi dòng câu trả lời của bài đó.
   */
  app.post(
    '/cham-hoc-lieu',
    { config: { rateLimit: { max: 600, timeWindow: '1 minute' } } },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const phien = await yeuCauQuyen(request, reply, db, 'content.manage');
      if (!phien) return;

      const daKiem = ChamHocLieuSchema.safeParse(request.body);
      if (!daKiem.success) {
        return reply.code(400).send({
          error: 'DU_LIEU_KHONG_HOP_LE',
          message: daKiem.error.issues[0]?.message ?? 'Dữ liệu chấm không hợp lệ.'
        });
      }
      const { studentId, idHocLieu, diemMuc } = daKiem.data;
      const nhanXetGv = daKiem.data.nhanXetGv.replace(/\r\n/g, '\n').trim();
      if (!layThongTinHocLieu(idHocLieu)) {
        return reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Học liệu không tồn tại trong bộ Học liệu Nhật ký.' });
      }
      const daCapNhat = await query<{ diem_muc: number | null; nhan_xet_gv: string | null }>(
        db,
        `update bai_lam_hoc_lieu
            set diem_muc = $3,
                nhan_xet_gv = nullif($4::text, '')
          where student_id = $1 and id_hoc_lieu = $2
          returning diem_muc, nhan_xet_gv`,
        [studentId, idHocLieu, diemMuc, nhanXetGv]
      );
      if (daCapNhat.length === 0) {
        return reply.code(404).send({
          error: 'KHONG_TIM_THAY',
          message: 'Học sinh này chưa có bài làm cho học liệu đã chọn.'
        });
      }
      await ghiNhatKy(
        db,
        phien.user.id,
        'hoclieu.cham',
        'bai_lam_hoc_lieu',
        null,
        { studentId, idHocLieu, diemMuc },
        request.ip
      );
      return reply.send({
        ok: true,
        studentId,
        idHocLieu,
        diemMuc,
        diemMucNhan: nhanDiemMucHocLieu(diemMuc),
        nhanXetGv
      });
    }
  );
}
