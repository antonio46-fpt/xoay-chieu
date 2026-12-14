/**
 * Bản nháp tạm lưu trên máy (localStorage).
 *
 * Mục đích: nếu mất mạng giữa chừng hoặc trình duyệt trên máy yếu tự tải lại,
 * học sinh không mất nội dung vừa nhập. Dữ liệu vẫn tự lưu lên máy chủ như cũ;
 * đây chỉ là lớp dự phòng theo từng Mã tự tạo + tuần, để nhiều học sinh dùng
 * chung một máy không đọc nhầm bản nháp của nhau.
 */
const TIEN_TO = 'xoaychieu_nhap_v1';

export type NhapTrenMay = {
  giaTri: Record<string, string>;
  capNhatLuc: number;
};

function khoa(ma: string, tuan: number): string {
  return `${TIEN_TO}:${encodeURIComponent(ma.trim().toLowerCase())}:${tuan}`;
}

function laBangChuoi(v: unknown): v is Record<string, string> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  return Object.values(v as Record<string, unknown>).every(x => typeof x === 'string');
}

export function docNhapTrenMay(ma: string, tuan: number): NhapTrenMay | null {
  if (!ma.trim()) return null;
  try {
    const raw = localStorage.getItem(khoa(ma, tuan));
    if (!raw) return null;
    const duLieu = JSON.parse(raw) as { giaTri?: unknown; capNhatLuc?: unknown };
    if (!laBangChuoi(duLieu.giaTri) || typeof duLieu.capNhatLuc !== 'number') return null;
    return { giaTri: duLieu.giaTri, capNhatLuc: duLieu.capNhatLuc };
  } catch {
    return null;
  }
}

export function luuNhapTrenMay(
  ma: string,
  tuan: number,
  giaTri: Record<string, string>,
  capNhatLuc: number = Date.now()
): void {
  if (!ma.trim()) return;
  try {
    localStorage.setItem(khoa(ma, tuan), JSON.stringify({ giaTri, capNhatLuc }));
  } catch {
    // Bộ nhớ trình duyệt đầy hoặc bị chặn: luồng lưu máy chủ vẫn tiếp tục.
  }
}

export function xoaNhapTrenMay(ma: string, tuan: number): void {
  if (!ma.trim()) return;
  try {
    localStorage.removeItem(khoa(ma, tuan));
  } catch {
    // Bỏ qua.
  }
}
