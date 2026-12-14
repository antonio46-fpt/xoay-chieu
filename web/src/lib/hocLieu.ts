/**
 * Chuẩn hoá link học liệu ở phía trình duyệt:
 *   - Google Drive (video/PDF/ảnh) → URL xem trước hoặc thumbnail phù hợp.
 *   - YouTube (watch, shorts, youtu.be) → URL embed không cookie.
 *   - File video/PDF/ảnh trực tiếp → giữ nguyên.
 * Chỉ áp dụng cho chuỗi đã được máy chủ kiểm tra là http(s) hoặc tệp nội bộ.
 */

export function idGoogleDrive(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    if (!host.includes('drive.google.com') && !host.includes('docs.google.com')) return null;
    const tuDuongDan = u.pathname.match(/\/d\/([A-Za-z0-9_-]{10,})/);
    if (tuDuongDan) return tuDuongDan[1];
    const id = u.searchParams.get('id');
    return id && /^[A-Za-z0-9_-]{10,}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function idYoutube(url: string): string | null {
  const m = url.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?[^#]*\bv=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  return m ? m[1] : null;
}

const DUOI_VIDEO = /\.(mp4|m4v|webm|ogv|mov)(\?.*)?$/i;
const DUOI_ANH = /\.(png|jpe?g|webp|gif|avif|bmp)(\?.*)?$/i;

export type KieuVideo = { loai: 'youtube' | 'drive' | 'video' | 'iframe'; src: string; goc: string };

export function chuanHoaVideo(url: string): KieuVideo {
  const goc = url.trim();
  const yt = idYoutube(goc);
  if (yt) return { loai: 'youtube', src: `https://www.youtube-nocookie.com/embed/${yt}?rel=0`, goc };
  const drive = idGoogleDrive(goc);
  if (drive) return { loai: 'drive', src: `https://drive.google.com/file/d/${drive}/preview`, goc };
  if (DUOI_VIDEO.test(goc)) return { loai: 'video', src: goc, goc };
  return { loai: 'iframe', src: goc, goc };
}

export function chuanHoaPdf(url: string): { xem: string; tai: string } {
  const goc = url.trim();
  const drive = idGoogleDrive(goc);
  if (drive) {
    return {
      xem: `https://drive.google.com/file/d/${drive}/preview`,
      tai: `https://drive.google.com/uc?export=download&id=${drive}`
    };
  }
  if (goc.startsWith('/api/hoc-lieu/tep/')) {
    const tai = goc.includes('?') ? `${goc}&tai=1` : `${goc}?tai=1`;
    return { xem: goc, tai };
  }
  return { xem: goc, tai: goc };
}

/** Link Google Drive dạng ảnh → thumbnail nhúng được; link khác giữ nguyên. */
export function chuanHoaAnh(url: string, rong = 1600): string {
  const goc = url.trim();
  const drive = idGoogleDrive(goc);
  if (drive) return `https://drive.google.com/thumbnail?id=${drive}&sz=w${rong}`;
  return goc;
}

export function laUrlAnh(url: string): boolean {
  const v = url.trim();
  return DUOI_ANH.test(v) && !v.startsWith('/api/hoc-lieu/tep/');
}

export function chuanHoaGame(url: string): string {
  return url.trim();
}

/** Thêm ?tai=1 cho tệp nội bộ để trình duyệt tải xuống thay vì mở inline. */
export function themTaiXuong(url: string): string {
  const goc = url.trim();
  if (goc.startsWith('/api/hoc-lieu/tep/')) {
    return goc.includes('?') ? `${goc}&tai=1` : `${goc}?tai=1`;
  }
  return goc;
}
