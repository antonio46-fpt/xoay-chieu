/**
 * Bài gửi từ các phần tranh biện ngoài nhật ký (jouna.agility.ink).
 *
 * Dùng chung một bảng `tram_tranh_bien_bai` cho hai loại:
 *   - 'tram': 13 trạm tranh biện Ngữ văn.
 *   - 'the' : phiếu đổi/giữ ý của Agility Debate (Thẻ trạm nghị luận).
 * Câu trả lời tự do nằm trong cột JSONB `tra_loi`; không lưu họ tên/IP.
 */
import { z } from 'zod';

export const LOAI_TRANH_BIEN = ['tram', 'the'] as const;
export type LoaiTranhBien = (typeof LOAI_TRANH_BIEN)[number];

/** Tối đa 40 ô trả lời, mỗi ô 6.000 ký tự — đủ cho mọi trạm hiện có. */
const TraLoiSchema = z
  .record(z.string().trim().min(1).max(40), z.string().max(6000))
  .refine(v => Object.keys(v).length <= 40, 'Quá nhiều ô trả lời');

export const BaiTranhBienSchema = z.object({
  loai: z.enum(LOAI_TRANH_BIEN).default('tram'),
  /** Học sinh chọn lớp + nhập mã như khi đăng nhập Nhật kí. */
  classId: z.string().uuid('Lớp không hợp lệ'),
  maHocSinh: z.string().trim().min(3).max(24),
  tramSo: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z0-9_-]+$/, 'Mã trạm không hợp lệ'),
  tramTen: z.string().trim().max(200).default(''),
  pheDau: z.string().trim().max(40).default(''),
  ketThuc: z.string().trim().max(120).default(''),
  maTuDat: z.string().trim().max(30).default(''),
  traLoi: TraLoiSchema.default({}),
  /** Mức thẻ gợi ý đã mở: 0 chưa mở, 1 gợi ý hai phe, 2 gợi ý phe kia. */
  mucGoiY: z.coerce.number().int().min(0).max(5).default(0),
  goiYDaMo: z.array(z.string().trim().max(40)).max(10).default([]),
  /** Ô bẫy chống bot: người thật để trống. */
  botField: z.string().max(200).optional()
});

export type BaiTranhBienInput = z.infer<typeof BaiTranhBienSchema>;

export type BaiTranhBienDaChuanHoa = {
  loai: LoaiTranhBien;
  classId: string;
  maHocSinh: string;
  tramSo: string;
  tramTen: string;
  pheDau: string;
  ketThuc: string;
  maTuDat: string;
  traLoi: Record<string, string>;
  mucGoiY: number;
  goiYDaMo: string[];
};

export function chuanHoaBaiTranhBien(v: BaiTranhBienInput): BaiTranhBienDaChuanHoa {
  const traLoi: Record<string, string> = {};
  for (const [k, gt] of Object.entries(v.traLoi)) {
    const sach = gt.replace(/\r\n/g, '\n').trim();
    if (sach) traLoi[k] = sach;
  }
  return {
    loai: v.loai,
    classId: v.classId,
    maHocSinh: v.maHocSinh.trim().toUpperCase(),
    tramSo: v.tramSo,
    tramTen: v.tramTen.trim(),
    pheDau: v.pheDau.trim(),
    ketThuc: v.ketThuc.trim(),
    maTuDat: v.maTuDat.trim(),
    traLoi,
    mucGoiY: v.mucGoiY,
    goiYDaMo: [...new Set(v.goiYDaMo.map(x => x.trim()).filter(Boolean))]
  };
}

/** Bài phải có ít nhất một câu trả lời hoặc một lựa chọn (phe / kết thúc). */
export function baiTranhBienRong(b: BaiTranhBienDaChuanHoa): boolean {
  const coTraLoi = Object.keys(b.traLoi).length > 0;
  return !coTraLoi && !b.pheDau && !b.ketThuc;
}

// =====================================================================
//  Nhãn tiếng Việt để hiển thị ở trang quản trị và xuất CSV
// =====================================================================

export const NHAN_LOAI: Record<LoaiTranhBien, string> = {
  tram: 'Trạm tranh biện Ngữ văn',
  the: 'Phiếu đổi/giữ ý (Thẻ trạm)'
};

export const NHAN_PHE: Record<string, string> = {
  co: 'Phe Có',
  khong: 'Phe Không'
};

/** Thứ tự cột câu trả lời cho từng loại bài. */
export const COT_TRA_LOI: Record<LoaiTranhBien, { khoa: string; nhan: string }[]> = {
  tram: [
    { khoa: 'dh1', nhan: 'Trả lời đọc hiểu 1' },
    { khoa: 'dh2', nhan: 'Trả lời đọc hiểu 2' },
    { khoa: 'lile', nhan: 'Lí lẽ đầu tiên' },
    { khoa: 'vap', nhan: 'Em vấp ở đâu, vì sao, lần sau sẽ làm gì' },
    { khoa: 'doiphe', nhan: 'Lí lẽ khi đổi phe' },
    { khoa: 'noi', nhan: 'Nối với cuộc sống' },
    { khoa: 'hieuthem', nhan: 'Góc nhìn phe bạn giúp em hiểu thêm' },
    { khoa: 'caunho', nhan: 'Một câu trong văn bản em muốn nhớ' }
  ],
  the: [
    { khoa: 'luan_diem', nhan: 'Luận điểm mạnh nhất phía bên kia' },
    { khoa: 'phat_trien', nhan: 'Em phát triển luận điểm ấy thế nào' },
    { khoa: 'bang_chung', nhan: 'Bằng chứng, ví dụ, liên hệ văn học' },
    { khoa: 'gioi_han', nhan: 'Giới hạn của lập luận / điều chỉnh' },
    { khoa: 'vi_sao', nhan: 'Vì sao giữ hoặc đổi ý' },
    { khoa: 'hoc_duoc', nhan: 'Điều em học được từ phía bên kia' },
    { khoa: 'lan_sau', nhan: 'Lần sau em sẽ…' },
    { khoa: 'kien_nghi', nhan: 'Kiến nghị bốc được (thẻ)' },
    { khoa: 'so_lan_doi_phe', nhan: 'Số lần đổi phe' }
  ]
};

/** Thứ tự cột cố định cho file CSV trộn cả hai loại. */
export const COT_CSV_TRA_LOI: { khoa: string; nhan: string }[] = [
  ...COT_TRA_LOI.tram,
  ...COT_TRA_LOI.the.filter(c => !COT_TRA_LOI.tram.some(t => t.khoa === c.khoa))
];
