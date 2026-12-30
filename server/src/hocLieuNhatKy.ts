/**
 * Học liệu Nhật ký — ba bộ phiếu tĩnh nằm trong `web/public/hoc-lieu-nhat-ky/`:
 *   - 32-tram: 32 trạm nghị luận xã hội đương đại (mỗi trạm 2 câu).
 *   - doi-thoai-co-tich: Lời mở đầu + 11 phiếu đối thoại với cổ tích (mỗi phiếu 5 câu).
 *   - buoi: 13 phiếu học tập Buổi 5 (Bàn tròn) và Buổi 6 (Đọc sâu).
 *
 * Dữ liệu gốc là `server/src/content/hoc-lieu-nhat-ky.json` (bản đầy đủ của gói
 * `hoc-lieu-nhat-ky` + `hoc-lieu-nhat-ky-buoi-5-6`, gộp sẵn mảng `buoi`).
 * Mọi câu trả lời của học sinh lưu ở bảng `bai_lam_hoc_lieu` theo mã học sinh.
 *
 * Không lưu họ tên; id học liệu và số câu lấy nguyên từ JSON để giữ liên kết
 * với bài học sinh đã lưu khi cập nhật nội dung.
 */
import { readFileSync } from 'node:fs';
import { z } from 'zod';

export type CauHoiHocLieuNhatKy = {
  so: number;
  noiDung: string;
  soDongGoiY?: number;
  nhanGoc?: string;
  luaChon?: string[];
  chonNhieu?: boolean;
  chiChon?: boolean;
  loai?: string;
  tieuDe?: string;
  dongNgay?: string;
  lop?: string;
  huongDanMa?: string;
  huongDanViet?: string;
  loiKet?: string;
  maNhatKyChung?: string | null;
  soDongTrenGiay?: number;
};

export type Phieu32Tram = {
  id: string;
  so: number;
  tieuDe: string;
  chuDe?: string;
  anh?: string;
  pdf?: string;
  cauHoi: CauHoiHocLieuNhatKy[];
};

export type PhieuDoiThoai = {
  id: string;
  so: number;
  tieuDe: string;
  phim?: { tieuDe?: string; daoDien?: string; hang?: string; nam?: number; dongHienThi?: string };
  truyenGoc?: { tieuDe?: string; tacGia?: string; dongHienThi?: string };
  anh?: string;
  pdf?: string;
  truyenGocKe?: string;
  phimDaDoi?: string;
  cauHoi: CauHoiHocLieuNhatKy[];
};

export type LoiMoDauHocLieu = {
  id: string;
  tieuDe: string;
  pdf?: string;
  noiDung?: string[];
  cachDung?: { tieuDe?: string; noiDung?: string[] };
  cauHoiDinhHuong?: { tieuDe?: string; cauHoi?: { so: number; noiDung: string }[] };
  loiKet?: string;
};

export type NguLieuBuoi = { tieuDe?: string; ghiChu?: string; noiDung?: string };

export type PhieuBuoi = {
  id: string;
  so: number;
  buoi: number;
  tieuDe: string;
  nhanPhieu?: string;
  chuDe?: string;
  ngay?: string;
  ngayISO?: string;
  lop?: string;
  anh?: string;
  anhCacTrang?: string[];
  pdf?: string;
  deBai?: string;
  nguLieu?: NguLieuBuoi;
  hienNguLieuSauCau?: number;
  cauHoi: CauHoiHocLieuNhatKy[];
  loiKet?: string;
};

export type DuLieuHocLieuNhatKy = {
  boHocLieu: Record<string, { ten?: string; soLuong?: number; pdfToanBo?: string }>;
  '32-tram': Phieu32Tram[];
  'doi-thoai-co-tich': PhieuDoiThoai[];
  'doi-thoai-loi-mo-dau': LoiMoDauHocLieu;
  buoi: PhieuBuoi[];
};

const DUONG_DAN_JSON = new URL('./content/hoc-lieu-nhat-ky.json', import.meta.url);

/** Bản gốc đọc một lần lúc khởi động (≈176 KB). */
export const DU_LIEU_HOC_LIEU_NHAT_KY: DuLieuHocLieuNhatKy = JSON.parse(
  readFileSync(DUONG_DAN_JSON, 'utf8')
) as DuLieuHocLieuNhatKy;

export type BoHocLieuKey = '32-tram' | 'doi-thoai-co-tich' | 'buoi';

export const TEN_BO_HOC_LIEU: Record<BoHocLieuKey, string> = {
  '32-tram': '32 trạm nghị luận xã hội đương đại',
  'doi-thoai-co-tich': 'Đối thoại với cổ tích',
  buoi: 'Học liệu các buổi học'
};

export type ThongTinHocLieu = {
  id: string;
  bo: BoHocLieuKey;
  tenBo: string;
  /** Số thứ tự trong bộ (trạm/phiếu). */
  so: number;
  /** Với bộ `buoi`: buổi 5 hoặc 6. */
  buoi?: number;
  tieuDe: string;
  nhanPhieu?: string;
  chuDe?: string;
  anh?: string;
  pdf?: string;
  cauHoi: CauHoiHocLieuNhatKy[];
  cauHoiTheoSo: Map<number, CauHoiHocLieuNhatKy>;
};

function taoThongTin(
  bo: BoHocLieuKey,
  item: {
    id: string;
    so: number;
    tieuDe: string;
    nhanPhieu?: string;
    chuDe?: string;
    anh?: string;
    pdf?: string;
    cauHoi: CauHoiHocLieuNhatKy[];
  },
  buoi?: number
): ThongTinHocLieu {
  const cauHoi = item.cauHoi ?? [];
  return {
    id: item.id,
    bo,
    tenBo: DU_LIEU_HOC_LIEU_NHAT_KY.boHocLieu?.[bo]?.ten || TEN_BO_HOC_LIEU[bo],
    so: item.so,
    ...(buoi ? { buoi } : {}),
    tieuDe: item.tieuDe,
    nhanPhieu: item.nhanPhieu,
    chuDe: item.chuDe,
    anh: item.anh,
    pdf: item.pdf,
    cauHoi,
    cauHoiTheoSo: new Map(cauHoi.map(q => [q.so, q]))
  };
}

const BAN_DO_HOC_LIEU = new Map<string, ThongTinHocLieu>();
for (const it of DU_LIEU_HOC_LIEU_NHAT_KY['32-tram'] ?? []) {
  BAN_DO_HOC_LIEU.set(it.id, taoThongTin('32-tram', it));
}
for (const it of DU_LIEU_HOC_LIEU_NHAT_KY['doi-thoai-co-tich'] ?? []) {
  BAN_DO_HOC_LIEU.set(it.id, taoThongTin('doi-thoai-co-tich', it));
}
for (const it of DU_LIEU_HOC_LIEU_NHAT_KY.buoi ?? []) {
  BAN_DO_HOC_LIEU.set(it.id, taoThongTin('buoi', it, it.buoi));
}

export function layThongTinHocLieu(id: string): ThongTinHocLieu | null {
  return BAN_DO_HOC_LIEU.get(id) ?? null;
}

/** Tên đầy đủ để hiện trong hành trình / CSV. */
export function tenDayDuHocLieu(tt: ThongTinHocLieu): string {
  if (tt.bo === 'buoi') return `${tt.nhanPhieu ? `${tt.nhanPhieu} — ` : ''}${tt.tieuDe}`;
  if (tt.bo === '32-tram') return `Trạm ${tt.so}: ${tt.tieuDe}`;
  return `Đối thoại ${tt.so}: ${tt.tieuDe}`;
}

export function tenBoDayDu(tt: ThongTinHocLieu): string {
  return tt.bo === 'buoi' && tt.buoi ? `${tt.tenBo} · Buổi ${tt.buoi}` : tt.tenBo;
}

// ---------------------------------------------------------------------
//  Bài làm của học sinh
// ---------------------------------------------------------------------

export const CauTraLoiHocLieuSchema = z.object({
  soCau: z.number().int().min(1).max(100),
  noiDungTraLoi: z.string().max(30000).default(''),
  luaChon: z.array(z.string().max(500)).max(20).default([])
});

export const BaiHocLieuSchema = z.object({
  idHocLieu: z.string().trim().min(1).max(80),
  trangThai: z.enum(['nhap', 'nop']),
  cauTraLoi: z.array(CauTraLoiHocLieuSchema).min(1).max(30)
});

export type BaiHocLieuInput = z.infer<typeof BaiHocLieuSchema>;

export type CauTraLoiDaChuanHoa = {
  soCau: number;
  noiDungTraLoi: string;
  luaChon: string[];
};

/**
 * Kiểm tra bài gửi lên có khớp học liệu và câu hỏi trong JSON hay không.
 * Trả về danh sách câu đã chuẩn hoá hoặc thông báo lỗi tiếng Việt.
 */
export function kiemTraBaiHocLieu(
  idHocLieu: string,
  cauTraLoi: BaiHocLieuInput['cauTraLoi']
): { ok: true; cau: CauTraLoiDaChuanHoa[] } | { ok: false; message: string } {
  const tt = layThongTinHocLieu(idHocLieu);
  if (!tt) return { ok: false, message: 'Học liệu không tồn tại trong bộ Học liệu Nhật ký.' };

  const daGap = new Set<number>();
  const cau: CauTraLoiDaChuanHoa[] = [];

  for (const item of cauTraLoi) {
    if (daGap.has(item.soCau)) {
      return { ok: false, message: `Câu ${item.soCau} bị gửi trùng trong cùng một lần lưu.` };
    }
    daGap.add(item.soCau);

    const cauHoi = tt.cauHoiTheoSo.get(item.soCau);
    if (!cauHoi) {
      return { ok: false, message: `Học liệu ${idHocLieu} không có câu ${item.soCau}.` };
    }

    const choPhep = Array.isArray(cauHoi.luaChon) ? cauHoi.luaChon : [];
    const luaChon = [...new Set(item.luaChon.map(x => x.trim()).filter(Boolean))];
    for (const chon of luaChon) {
      if (!choPhep.includes(chon)) {
        return { ok: false, message: `Lựa chọn ở câu ${item.soCau} không hợp lệ.` };
      }
    }
    if (luaChon.length > 1 && !cauHoi.chonNhieu) {
      return { ok: false, message: `Câu ${item.soCau} chỉ được chọn một ý.` };
    }

    cau.push({
      soCau: item.soCau,
      noiDungTraLoi: item.noiDungTraLoi.replace(/\r\n/g, '\n').trim(),
      luaChon
    });
  }

  const coBai = cau.some(c => c.noiDungTraLoi !== '' || c.luaChon.length > 0);
  if (!coBai) return { ok: false, message: 'Bài gửi chưa có câu trả lời nào.' };

  return { ok: true, cau };
}

// ---------------------------------------------------------------------
//  Hiển thị / chấm
// ---------------------------------------------------------------------

export function dsLuaChonDaChon(luaChon: unknown): string[] {
  if (!Array.isArray(luaChon)) return [];
  return luaChon.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map(x => x.trim());
}

/** Gộp lựa chọn + đoạn viết thành một chuỗi dễ đọc cho giáo viên. */
export function hienThiTraLoi(noiDungTraLoi: string | null | undefined, luaChon: unknown): string {
  const chon = dsLuaChonDaChon(luaChon);
  const text = (noiDungTraLoi ?? '').trim();
  if (chon.length > 0 && text) return `Đã chọn: ${chon.join('; ')}\n${text}`;
  if (chon.length > 0) return `Đã chọn: ${chon.join('; ')}`;
  return text;
}

function boDau(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}

/**
 * Câu "Giữ trục" chọn "đổi một phần" / "đổi hẳn" → tính là đổi ý để tô màu
 * trong hành trình (giống phần đổi ý của Nhật kí / Trạm tranh biện).
 */
export function luaChonDoiY(luaChon: unknown): boolean {
  return dsLuaChonDaChon(luaChon).some(x => /\bdoi\b/.test(boDau(x)));
}

/** Nhãn trạng thái bài học liệu. */
export function nhanTrangThaiHocLieu(trangThai: string): string {
  return trangThai === 'nop' ? 'Đã nộp' : 'Bản nháp';
}

/** Nhãn mức chấm của giáo viên (1–3). */
export function nhanDiemMucHocLieu(diem: number | null | undefined): string {
  if (diem === 3) return 'Mức 3: vượt yêu cầu';
  if (diem === 2) return 'Mức 2: đạt yêu cầu';
  if (diem === 1) return 'Mức 1: cần cố gắng thêm';
  return 'Chưa chấm';
}
