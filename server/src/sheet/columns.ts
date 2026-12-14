/**
 * Sơ đồ cột Google Sheet cho mỗi dòng bài nộp.
 *
 * Nguyên tắc:
 *   - KHÔNG có cột họ tên. Danh tính là "Mã tự tạo" (students.ma).
 *   - Mỗi ô nhập liệu là một cột riêng, tên cột nói rõ thuộc bước nào.
 *   - Cột của chế độ N để trống với bài chế độ G và ngược lại (riêng Thử
 *     dùng chung ô thu_lam).
 *   - Cột cuối "ID nộp" dùng để Apps Script chống ghi trùng khi thử lại.
 */
import { kyTaiLieu } from '../security/media.ts';

type GiaTri = string | number | boolean | Date | null | undefined;

export type HangNopSheet = {
  id: string;
  che_do: string | null;
  tuan: number;
  buoi: string | null;
  nhan_luc: Date | string;
  ma_hoc_sinh: string;
  ma_lop: string;

  thu_lam: string | null;
  goi_y_muc: number | null;

  truc_muc_tieu: string | null;
  truc_tro_ngai: string | null;
  truc_ke_hoach: string | null;
  doi_cach_lam: boolean | null;
  doi_cach_tra_loi: string | null;
  doi_cach_ly_do: string | null;

  nghi_vap: string | null;
  nghi_vi_sao: string | null;
  nghi_vi_sao_khac: string | null;
  nghi_lan_sau: string | null;
  cau_hoi_tu_dat: string | null;

  noi_giong_nhau: string | null;
  noi_nguyen_li: string | null;
  noi_dung_khac: string | null;

  chia_se_hoi: string | null;
  chia_se_nhan: string | null;
  chia_se_sua: string | null;

  ban_1_van_ban: string | null;
  ban_1_anh_id: string | null;
  ban_2_van_ban: string | null;
  ban_2_anh_id: string | null;

  // Các ô của luồng gốc (chế độ G) — để trống với bài chế độ N.
  nghi_1: string | null;
  nghi_2: string | null;
  nghi_3: string | null;
  noi: string | null;
  dang_san_pham: string | null;
  san_pham: string | null;
  chia_se: string | null;
  tu_danh_gia: string | null;
  phe: string | null;
  doi_hay_giu: string | null;
  kiem_soat: string | null;
  ngoai_kiem_soat: string | null;
  bat_dau: string | null;
  thoi_luong_giay: number | null;
};

type Cot = { tieuDe: string; lay: (h: HangNopSheet, ctx: BoiCanhDong) => string };

type BoiCanhDong = { gocUrl: string; biMat: string };

function chuoi(v: GiaTri): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  if (v instanceof Date) return dinhDangGioVietNam(v);
  return String(v);
}

function linkAnh(id: string | null, ctx: BoiCanhDong): string {
  if (!id) return '';
  const goc = ctx.gocUrl.replace(/\/+$/, '');
  return `${goc}/api/tai-lieu/${id}?k=${kyTaiLieu(id, ctx.biMat)}`;
}

/**
 * Định dạng thời gian theo giờ Việt Nam (UTC+7, không có giờ mùa hè):
 * DD/MM/YYYY HH:mm:ss.
 */
export function dinhDangGioVietNam(v: Date | string): string {
  const d = typeof v === 'string' ? new Date(v) : v;
  if (Number.isNaN(d.getTime())) return '';
  const vn = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const hai = (n: number) => String(n).padStart(2, '0');
  return (
    `${hai(vn.getUTCDate())}/${hai(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()} ` +
    `${hai(vn.getUTCHours())}:${hai(vn.getUTCMinutes())}:${hai(vn.getUTCSeconds())}`
  );
}

const oN = (tieuDe: string, khoa: keyof HangNopSheet): Cot => ({
  tieuDe,
  lay: h => chuoi(h[khoa] as GiaTri)
});

/**
 * Thứ tự cột: thông tin chung → nội dung từng ô → mức gợi ý → các ô gốc
 * → ID nộp. Tên cột viết không dấu để Apps Script / bộ lọc dễ dùng.
 */
export const COT_SHEET: Cot[] = [
  { tieuDe: 'Mã tự tạo', lay: h => chuoi(h.ma_hoc_sinh) },
  { tieuDe: 'Lớp', lay: h => chuoi(h.ma_lop) },
  { tieuDe: 'Chế độ', lay: h => chuoi(h.che_do) },
  oN('Tuần', 'tuan'),
  { tieuDe: 'Buổi', lay: h => chuoi(h.buoi) },
  { tieuDe: 'Thời gian (giờ Việt Nam)', lay: h => chuoi(h.nhan_luc) },

  // Thẻ trục
  oN('Thẻ trục - Mục tiêu', 'truc_muc_tieu'),
  oN('Thẻ trục - Trở ngại', 'truc_tro_ngai'),
  oN('Thẻ trục - Kế hoạch Nếu... thì em sẽ...', 'truc_ke_hoach'),
  // Đổi cách làm (chỉ chế độ N; bài G để trống)
  { tieuDe: 'Đổi cách làm', lay: h => (h.che_do === 'N' ? (h.doi_cach_lam ? 'Có' : 'Không') : '') },
  oN('Đổi cách làm - Cách mới có giúp đạt mục tiêu không?', 'doi_cach_tra_loi'),
  oN('Đổi cách làm - Lý do', 'doi_cach_ly_do'),
  // Thử (dùng chung cho hai chế độ)
  oN('Thử - Em đã thử gì?', 'thu_lam'),
  // Nghĩ
  oN('Nghĩ - Vấp ở đâu', 'nghi_vap'),
  oN('Nghĩ - Vì sao', 'nghi_vi_sao'),
  oN('Nghĩ - Vì sao (ghi chú)', 'nghi_vi_sao_khac'),
  oN('Nghĩ - Lần sau Nếu... thì em sẽ...', 'nghi_lan_sau'),
  oN('Em tự đặt một câu hỏi', 'cau_hoi_tu_dat'),
  // Nói
  oN('Nói - Giống nhau ở đâu?', 'noi_giong_nhau'),
  oN('Nói - Nguyên lí là gì?', 'noi_nguyen_li'),
  oN('Nói - Dùng được ở đâu khác?', 'noi_dung_khac'),
  // Chia sẻ
  oN('Chia sẻ - Câu em hỏi bạn', 'chia_se_hoi'),
  oN('Chia sẻ - Góp ý em nhận được', 'chia_se_nhan'),
  oN('Chia sẻ - Em đã sửa chỗ nào', 'chia_se_sua'),
  // Tuần 4: Bản 1 và Bản 2
  oN('Bản 1 - Nội dung', 'ban_1_van_ban'),
  { tieuDe: 'Bản 1 - Link ảnh', lay: (h, ctx) => linkAnh(h.ban_1_anh_id, ctx) },
  oN('Bản 2 - Nội dung', 'ban_2_van_ban'),
  { tieuDe: 'Bản 2 - Link ảnh', lay: (h, ctx) => linkAnh(h.ban_2_anh_id, ctx) },
  // Mức gợi ý
  { tieuDe: 'Mức gợi ý đã mở', lay: h => chuoi(h.goi_y_muc ?? 0) },

  // Các ô của luồng gốc (chế độ G)
  oN('G - Nghi 1', 'nghi_1'),
  oN('G - Nghi 2', 'nghi_2'),
  oN('G - Nghi 3', 'nghi_3'),
  oN('G - Nối', 'noi'),
  oN('G - Dạng sản phẩm', 'dang_san_pham'),
  oN('G - Sản phẩm', 'san_pham'),
  oN('G - Chia sẻ', 'chia_se'),
  oN('G - Tự đánh giá', 'tu_danh_gia'),
  oN('G - Phe', 'phe'),
  oN('G - Đổi hay giữ', 'doi_hay_giu'),
  oN('G - Kiểm soát', 'kiem_soat'),
  oN('G - Ngoài kiểm soát', 'ngoai_kiem_soat'),
  oN('G - Bắt đầu', 'bat_dau'),
  oN('G - Thời lượng (giây)', 'thoi_luong_giay'),

  // Chống ghi trùng
  oN('ID nộp', 'id')
];

export const TIEU_DE_COT_SHEET: string[] = COT_SHEET.map(c => c.tieuDe);

/** Một hàng dữ liệu đúng thứ tự TIEU_DE_COT_SHEET. */
export function taoDongSheet(hang: HangNopSheet, gocUrl: string, biMat: string): string[] {
  const ctx: BoiCanhDong = { gocUrl, biMat };
  return COT_SHEET.map(c => c.lay(hang, ctx));
}
