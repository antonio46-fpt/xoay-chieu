/**
 * Hằng số của chế độ N dùng ở giao diện. Đối chiếu với server/src/nangCao.ts:
 * hai nơi phải giữ cùng danh sách lựa chọn và cùng giới hạn theo tuần.
 */
export const VI_SAO_OPTIONS = ['Chưa hiểu', 'Sai cách', 'Thiếu thời gian', 'Thiếu thông tin', 'Khác'] as const;

export const DOI_CACH_TRA_LOI_OPTIONS = ['Có', 'Không', 'Chưa chắc'] as const;

export const MIN_TU_THU_N = 5;

export function mucGoiYToiDa(tuan: number): number {
  return tuan <= 2 ? 2 : 3;
}

/**
 * Câu mở đầu gợi ý (sentence starters) cho bước Nghĩ ở tuần 1–2.
 * Tuần 3–4 không hiển thị phần này.
 */
export const CAU_MO_DAU_NGHI: Record<number, { vap: string; lanSau: string }> = {
  1: {
    vap: 'Em vấp ở chỗ…',
    lanSau: 'Nếu lần sau gặp lại, thì em sẽ…'
  },
  2: {
    vap: 'Chỗ em thấy khó nhất khi thử cách mới là…',
    lanSau: 'Nếu thử thêm một cách khác, thì em sẽ…'
  }
};
