/**
 * Chữ ký cho link ảnh dùng trong Google Sheet.
 *
 * Ảnh của học sinh nằm sau đăng nhập (`/api/me/uploads/:id`). Để giáo viên /
 * nhóm nghiên cứu mở được link ghi trong Sheet mà không cần đăng nhập, link
 * công khai dùng một chữ ký HMAC sinh từ COOKIE_SECRET. Không đoán được id,
 * không đoán được chữ ký.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

export function kyTaiLieu(id: string, biMat: string): string {
  return createHmac('sha256', biMat).update('tai-lieu:' + id).digest('hex').slice(0, 32);
}

export function kiemKyTaiLieu(id: string, ky: string | undefined, biMat: string): boolean {
  if (!ky) return false;
  const dung = kyTaiLieu(id, biMat);
  const a = Buffer.from(dung, 'utf8');
  const b = Buffer.from(ky, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
