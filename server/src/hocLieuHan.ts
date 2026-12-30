/**
 * Dùng chung cho học liệu ngoài nhật ký (jouna.agility.ink):
 *   - Xác định học sinh bằng mã + lớp (như đăng nhập Nhật kí), không lưu họ tên.
 *   - Hạn nộp bài: sau ngày 09/01/2027 (giờ Việt Nam) không nhận bài mới.
 *   - Nhãn mức gợi ý đã mở để hiển thị/xuất CSV.
 */
import type pg from 'pg';
import { z } from 'zod';
import type { AppConfig } from './config.ts';

export type HocSinhTheoMa = {
  studentId: string;
  ma: string;
  lop: string;
  lopMa: string;
  truong: string;
  classId: string;
  schoolId: string;
};

export async function timHocSinhTheoMa(
  db: pg.Pool,
  classId: string,
  maNhap: string
): Promise<HocSinhTheoMa | null> {
  const ma = maNhap.trim().toUpperCase().replace(/\s+/g, '');
  if (!ma || ma.length < 3 || ma.length > 24) return null;
  const ketQua = await db.query<{
    student_id: string;
    ma: string;
    lop: string;
    lop_ma: string;
    truong: string;
    class_id: string;
    school_id: string;
  }>(
    `select st.id as student_id, st.ma, c.ten as lop, c.ma as lop_ma, sc.ten as truong,
            c.id as class_id, st.school_id
       from students st
       join classes c on c.id = st.class_id
       join schools sc on sc.id = st.school_id
      where st.class_id = $1
        and (
          upper(st.ma) = $2
          or exists (
            select 1 from student_code_aliases a
             where a.student_id = st.id and upper(a.alias) = $2
          )
        )
      limit 1`,
    [classId, ma]
  );
  const r = ketQua.rows[0];
  if (!r) return null;
  return {
    studentId: r.student_id,
    ma: r.ma,
    lop: r.lop,
    lopMa: r.lop_ma,
    truong: r.truong,
    classId: r.class_id,
    schoolId: r.school_id
  };
}

export const XacMinhHocSinhSchema = z.object({
  classId: z.string().uuid('Lớp không hợp lệ'),
  code: z.string().trim().min(3).max(24).regex(/^[A-Za-z0-9-]+$/, 'Mã học sinh không hợp lệ')
});

export const HAN_NOP_MOI_MAC_DINH = '2027-01-09T23:59:59+07:00';

type CauHinhHan = { HAN_NOP_MOI?: string; NODE_ENV?: string };

/** Đã quá hạn nộp bài mới chưa (mặc định: hết ngày 09/01/2027, giờ Việt Nam). */
export function quaHanNopMoi(config: CauHinhHan): boolean {
  // Bộ test tích hợp chạy sau ngày 09/01 vẫn phải nộp được bài; test hạn nộp tự truyền HAN_NOP_MOI.
  if (config.NODE_ENV === 'test' && !config.HAN_NOP_MOI) return false;
  const moc = Date.parse(config.HAN_NOP_MOI || HAN_NOP_MOI_MAC_DINH);
  if (Number.isNaN(moc)) return false;
  return Date.now() > moc;
}

export function thongBaoHetHan(config: CauHinhHan): string {
  const moc = new Date(config.HAN_NOP_MOI || HAN_NOP_MOI_MAC_DINH);
  let ngay = '09/01/2027';
  if (!Number.isNaN(moc.getTime())) {
    const f = new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Ho_Chi_Minh'
    });
    ngay = f.format(moc);
  }
  return `Đã hết hạn nộp bài (sau ngày ${ngay}). Hệ thống không nhận bài mới nữa.`;
}

export const PHONG_TRANH_BAI_SCHEMA = z.object({
  classId: z.string().uuid('Lớp không hợp lệ'),
  maHocSinh: z.string().trim().min(3).max(24),
  tranhKey: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .regex(/^[a-z0-9_-]+$/, 'Mã tranh không hợp lệ'),
  tranhTen: z.string().trim().max(200).default(''),
  cachHieuDau: z.string().max(6000).default(''),
  cachHieuSau: z.string().max(6000).default(''),
  suaGi: z.string().max(6000).default(''),
  viSao: z.string().max(6000).default(''),
  mucGoiY: z.coerce.number().int().min(0).max(5).default(0),
  goiYDaMo: z.array(z.string().trim().max(40)).max(10).default([]),
  botField: z.string().max(200).optional()
});

export type PhongTranhBaiInput = z.infer<typeof PHONG_TRANH_BAI_SCHEMA>;

/** Nhãn mức gợi ý của Phòng tranh. */
export function nhanMucGoiYPhongTranh(muc: number): string {
  if (muc >= 2) return 'Mức 2: đã nghe góc nhìn khác';
  if (muc === 1) return 'Mức 1: đã đọc tên tranh';
  return 'Chưa mở thẻ gợi ý';
}

/** Nhãn mức gợi ý của Trạm tranh biện. */
export function nhanMucGoiYTram(muc: number): string {
  if (muc >= 2) return 'Mức 2: đã xem gợi ý phe kia';
  if (muc === 1) return 'Mức 1: đã xem gợi ý hai phe';
  return 'Chưa mở thẻ gợi ý';
}

/** Đổi danh sách gợi ý đã mở thành nhãn đọc được. */
export function nhanGoiYDaMo(loai: 'phong-tranh' | 'tram', ds: unknown): string {
  const arr = Array.isArray(ds) ? ds.filter((x): x is string => typeof x === 'string') : [];
  const nhan: Record<string, string> = {
    'ten-tranh': 'Đọc tên tranh',
    'goc-nhin-khac': 'Nghe góc nhìn khác',
    'hai-phe': 'Gợi ý hai phe',
    'phe-kia': 'Gợi ý phe kia'
  };
  return arr.map(x => nhan[x] ?? x).join('; ');
}

export function mucGoiYTheoLoai(loai: 'phong-tranh' | 'tram', muc: number): string {
  return loai === 'phong-tranh' ? nhanMucGoiYPhongTranh(muc) : nhanMucGoiYTram(muc);
}
