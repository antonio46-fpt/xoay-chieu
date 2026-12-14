/**
 * Tải tệp học liệu lên từ trang quản trị (ảnh bìa, PDF sổ tay, ảnh trang
 * truyện). Ảnh được nén phía trình duyệt bằng cùng bộ nén của phần làm bài
 * để tiết kiệm băng thông và bộ nhớ điện thoại.
 */
import { ApiError, api } from '../api/client';
import { blobSangBase64, nenAnh } from './anh';

const PDF_TOI_DA = 15 * 1024 * 1024;

async function guiTep(tenTep: string, kieuMime: string, blob: Blob): Promise<string> {
  const duLieuBase64 = await blobSangBase64(blob);
  const kq = await api<{ id: string; url: string }>('/api/admin/resources/files', {
    method: 'POST',
    body: { tenTep, kieuMime, duLieuBase64 }
  });
  return kq.url;
}

export async function taiAnhHocLieu(file: File): Promise<string> {
  const blob = await nenAnh(file);
  const ten = `${file.name.replace(/\.[^.]+$/, '').slice(0, 100) || 'anh'}.jpg`;
  return guiTep(ten, 'image/jpeg', blob);
}

export async function taiPdfHocLieu(file: File): Promise<string> {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new ApiError('TEP_KHONG_HOP_LE', 'Chỉ nhận tệp PDF.', 0);
  }
  if (file.size > PDF_TOI_DA) {
    throw new ApiError('TEP_QUA_LON', 'PDF vượt quá 15 MB. Hãy dùng link Google Drive thay vì tải lên.', 0);
  }
  return guiTep(file.name.slice(0, 140), 'application/pdf', file);
}
