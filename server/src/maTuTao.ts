/**
 * So khớp Mã tự tạo do học sinh nhập với mã gắn tài khoản đang đăng nhập.
 *
 * Mã được so sánh không phân biệt hoa thường và bỏ khoảng trắng hai đầu, nhưng
 * không chấp nhận rỗng. Mọi truy vấn dữ liệu vẫn lọc theo student_id lấy từ
 * phiên, nên mã chỉ là lớp xác nhận thêm — không phải nguồn chọn dữ liệu.
 */
export function maTuTaoKhop(maNhap: string, maThat: string): boolean {
  const a = maNhap.trim().toLowerCase();
  const b = maThat.trim().toLowerCase();
  return a.length > 0 && a === b;
}
