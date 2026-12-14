/**
 * Nén ảnh phía trình duyệt trước khi tải lên.
 *
 * Ảnh chụp từ điện thoại thường 3–8 MB; nén về cạnh dài tối đa 1600px, JPEG
 * chất lượng ~0,82 rồi hạ dần nếu vẫn quá 2 MB. Máy chủ còn kiểm lại chữ ký
 * tệp và dung lượng, nên bước này chỉ để tiết kiệm dữ liệu và thời gian.
 */
import { ApiError, api } from '../api/client';

// Điện thoại yếu: cạnh dài 1280px là đủ nét cho màn hình điện thoại/máy tính
// bảng; mục tiêu dưới ~1,5 MB để gửi nhanh trên 3G/4G và tiết kiệm bộ nhớ máy.
const CANH_TOI_DA = 1280;
const DUNG_LUONG_TOI_DA = 1_500_000;

function docAnh(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const anh = new Image();
    anh.onload = () => {
      URL.revokeObjectURL(url);
      resolve(anh);
    };
    anh.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ApiError('ANH_KHONG_HOP_LE', 'Không đọc được ảnh này. Hãy chọn ảnh khác.', 0));
    };
    anh.src = url;
  });
}

async function nenMotLan(anh: HTMLImageElement, canhMax: number, chatLuong: number): Promise<Blob> {
  const nhat = Math.max(anh.naturalWidth, anh.naturalHeight);
  if (nhat === 0) throw new ApiError('ANH_KHONG_HOP_LE', 'Ảnh không có kích thước hợp lệ.', 0);
  const tiLe = Math.min(1, canhMax / nhat);
  const rong = Math.max(1, Math.round(anh.naturalWidth * tiLe));
  const cao = Math.max(1, Math.round(anh.naturalHeight * tiLe));

  const canvas = document.createElement('canvas');
  canvas.width = rong;
  canvas.height = cao;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ApiError('ANH_KHONG_HOP_LE', 'Trình duyệt không hỗ trợ xử lý ảnh.', 0);

  // Nền trắng để ảnh PNG trong suốt không bị hoá đen khi đổi sang JPEG.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, rong, cao);
  ctx.drawImage(anh, 0, 0, rong, cao);

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', chatLuong));
  if (!blob) throw new ApiError('ANH_KHONG_HOP_LE', 'Không nén được ảnh này.', 0);
  return blob;
}

/** Trả về ảnh JPEG đã nén, luôn nhỏ hơn hoặc bằng 2 MB nếu có thể. */
export async function nenAnh(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new ApiError('ANH_KHONG_HOP_LE', 'Chỉ nhận tệp hình ảnh (JPEG, PNG, WebP…).', 0);
  }
  const anh = await docAnh(file);

  for (const chatLuong of [0.8, 0.7, 0.6, 0.5]) {
    for (const canh of [CANH_TOI_DA, 1024, 800]) {
      const blob = await nenMotLan(anh, canh, chatLuong);
      if (blob.size <= DUNG_LUONG_TOI_DA) return blob;
    }
  }
  throw new ApiError('ANH_QUA_LON', 'Ảnh quá lớn kể cả sau khi nén. Hãy chọn ảnh khác.', 0);
}

export function blobSangBase64(blob: Blob): Promise<string> {
  return blob.arrayBuffer().then(buf => {
    const bytes = new Uint8Array(buf);
    let binary = '';
    const buoc = 0x8000;
    for (let i = 0; i < bytes.length; i += buoc) {
      binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + buoc, bytes.length)));
    }
    return btoa(binary);
  });
}

export type AnhDaTai = { id: string; url: string; blob: Blob };

/** Nén rồi tải ảnh lên máy chủ; trả id để lưu vào bản nháp / bài nộp. */
export async function nenVaTaiAnh(file: File): Promise<AnhDaTai> {
  const blob = await nenAnh(file);
  const duLieuBase64 = await blobSangBase64(blob);
  const tenGoc = file.name.replace(/\.[^.]+$/, '').slice(0, 100) || 'anh';
  const kq = await api<{ id: string; url: string }>('/api/me/uploads', {
    method: 'POST',
    body: { tenTep: `${tenGoc}.jpg`, kieuMime: 'image/jpeg', duLieuBase64 }
  });
  return { ...kq, blob };
}

/** Đường dẫn xem lại ảnh đã tải (cần phiên đăng nhập của chính học sinh). */
export function duongAnh(id: string): string {
  return `/api/me/uploads/${id}`;
}
