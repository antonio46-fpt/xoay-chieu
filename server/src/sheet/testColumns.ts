/**
 * Sơ đồ cột cho tab Google Sheet của Module Test (mặc định tab BaiTest).
 * Không có cột họ tên; định danh là Mã tự tạo + Lớp.
 */
import { dinhDangGioVietNam } from './columns.ts';

export type HangTestSheet = {
  id: string;
  ma_hoc_sinh: string;
  lop: string;
  ten_bai_test: string;
  diem: string | number;
  diem_toi_da: string | number;
  so_cau_dung: number;
  tong_so_cau: number;
  thoi_gian_nop: Date | string;
  thoi_gian_lam_giay: number | null;
};

export const TIEU_DE_COT_TEST_SHEET: string[] = [
  'Mã tự tạo',
  'Lớp',
  'Tên bài test',
  'Điểm số',
  'Số câu đúng',
  'Tổng số câu',
  'Thời gian nộp (giờ Việt Nam)',
  'Thời gian làm (giây)',
  'ID bài làm'
];

function so(v: string | number): string {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return String(v);
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

/** Một hàng dữ liệu đúng thứ tự TIEU_DE_COT_TEST_SHEET. */
export function taoDongTestSheet(h: HangTestSheet): string[] {
  return [
    h.ma_hoc_sinh,
    h.lop,
    h.ten_bai_test,
    `${so(h.diem)}/${so(h.diem_toi_da)}`,
    String(h.so_cau_dung),
    String(h.tong_so_cau),
    dinhDangGioVietNam(h.thoi_gian_nop),
    h.thoi_gian_lam_giay == null ? '' : String(h.thoi_gian_lam_giay),
    h.id
  ];
}
