/**
 * Logic thuần cho Kho học liệu mở rộng: danh mục, kiểm tra đường dẫn an toàn,
 * nhận diện tệp tải lên bằng chữ ký nhị phân.
 */

export const DANH_MUC_HOC_LIEU = ['hoat_hinh', 'so_tay', 'truyen_tranh', 'game'] as const;
export type DanhMucHocLieu = (typeof DANH_MUC_HOC_LIEU)[number];

export const NHAN_DANH_MUC: Record<DanhMucHocLieu, string> = {
  hoat_hinh: 'Hoạt hình / Phim',
  so_tay: 'Sổ tay',
  truyen_tranh: 'Truyện tranh',
  game: 'Game học tập'
};

export type NoiDungHocLieu = {
  trang?: string[];
  cheDoDoc?: 'cuon' | 'lat';
};

export type DuLieuHocLieu = {
  danhMuc: DanhMucHocLieu;
  tieuDe: string;
  moTa: string;
  anhBia: string;
  thuTu: number;
  congKhai: boolean;
  urlChinh: string;
  noiDung: NoiDungHocLieu;
};

/**
 * Chỉ chấp nhận http(s) tuyệt đối hoặc tệp nội bộ đã tải lên
 * (`/api/hoc-lieu/tep/<uuid>`). Chặn `javascript:`, `data:`, đường dẫn lạ…
 */
export function duongDanAnToan(url: string): boolean {
  const v = url.trim();
  if (!v) return true;
  if (v.startsWith('/api/hoc-lieu/tep/')) return true;
  if (v.startsWith('/')) return false;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Trả danh sách lỗi nội dung học liệu (rỗng = hợp lệ). */
export function kiemTraHocLieu(d: DuLieuHocLieu): string[] {
  const loi: string[] = [];
  if (!duongDanAnToan(d.anhBia)) loi.push('Ảnh bìa phải là đường dẫn http(s) hoặc tệp đã tải lên.');
  if (!duongDanAnToan(d.urlChinh)) loi.push('Link chính phải là đường dẫn http(s) hoặc tệp đã tải lên.');

  const trang = d.noiDung.trang ?? [];
  trang.forEach((t, i) => {
    if (!duongDanAnToan(t)) loi.push(`Trang ${i + 1}: đường dẫn không hợp lệ.`);
  });

  if (d.danhMuc === 'truyen_tranh' && trang.length === 0) {
    loi.push('Truyện tranh cần ít nhất một ảnh trang (mỗi dòng một link hoặc tải ảnh lên).');
  }
  if (d.danhMuc === 'hoat_hinh' && !d.urlChinh.trim()) {
    loi.push('Hoạt hình cần link video (YouTube, Google Drive hoặc file video).');
  }
  if (d.danhMuc === 'game' && !d.urlChinh.trim()) {
    loi.push('Game cần link trò chơi (URL HTML5).');
  }
  if (d.danhMuc === 'so_tay' && !d.urlChinh.trim() && trang.length === 0) {
    loi.push('Sổ tay cần link PDF hoặc ít nhất một ảnh trang.');
  }
  return loi;
}

export type KieuTepHocLieu = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'application/pdf';

/** Nhận diện tệp bằng chữ ký nhị phân, không tin Content-Type của trình duyệt. */
export function kieuTepTheoChuKy(buf: Buffer): KieuTepHocLieu | null {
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
  if (buf.length >= 6) {
    const dau = buf.subarray(0, 6).toString('ascii');
    if (dau === 'GIF87a' || dau === 'GIF89a') return 'image/gif';
  }
  if (buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-') return 'application/pdf';
  return null;
}
