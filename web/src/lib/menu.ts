/**
 * Menu điều hướng học sinh.
 *
 * Ba khu vực chính (dùng cho thanh dưới trên điện thoại):
 *   Nhật ký 4 tuần · Bài Test · Học liệu mở rộng
 * Hai mục phụ vẫn nằm trong menu bên: Tiến bộ của em, Đổi mật khẩu.
 */
export type MucDieuHuong = { key: string; nhan: string; icon: string };

export const BA_KHU_VUC_CHINH: MucDieuHuong[] = [
  { key: 'hanh-trinh', nhan: 'Nhật ký', icon: '▦' },
  { key: 'bai-test', nhan: 'Bài Test', icon: '✓' },
  { key: 'hoc-lieu', nhan: 'Học liệu', icon: '▶' }
];

export const MUC_HOC_SINH: MucDieuHuong[] = [
  { key: 'hanh-trinh', nhan: 'Nhật ký 4 tuần', icon: '▦' },
  { key: 'bai-test', nhan: 'Bài Test', icon: '✓' },
  { key: 'hoc-lieu', nhan: 'Học liệu mở rộng', icon: '▶' },
  { key: 'bai-da-nop', nhan: 'Tiến bộ của em', icon: '▤' },
  { key: 'doi-mat-khau', nhan: 'Đổi mật khẩu', icon: '⚿' }
];
