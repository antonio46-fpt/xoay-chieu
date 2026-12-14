/**
 * Quy tắc của chế độ N (Nâng cấp) — dùng chung cho kiểm tra bài nộp và
 * đồng bộ Google Sheet. Không import gì từ Fastify để test được thuần.
 *
 * Quy tắc theo tuần:
 *   - Tuần 1–2: Gợi ý tối đa Mức 2; ô "Em tự đặt một câu hỏi" chưa xuất hiện.
 *   - Tuần 3–4: Gợi ý tối đa Mức 3; có ô "Em tự đặt một câu hỏi".
 *   - Tuần 4:   Chia sẻ có thêm Bản 1 và Bản 2 (văn bản hoặc ảnh).
 */
export type CheDo = 'N' | 'G';

export const VI_SAO_OPTIONS = ['Chưa hiểu', 'Sai cách', 'Thiếu thời gian', 'Thiếu thông tin', 'Khác'] as const;
export type ViSao = (typeof VI_SAO_OPTIONS)[number];

export const DOI_CACH_TRA_LOI_OPTIONS = ['Có', 'Không', 'Chưa chắc'] as const;
export type DoiCachTraLoi = (typeof DOI_CACH_TRA_LOI_OPTIONS)[number];

/** Số từ tối thiểu của ô "Em đã thử gì?" để mở khóa gợi ý và nộp bài. */
export const MIN_TU_THU_N = 5;

/** Mức gợi ý cao nhất được phép mở theo tuần. */
export function mucGoiYToiDa(tuan: number): number {
  return tuan <= 2 ? 2 : 3;
}

/** Đếm từ theo khoảng trắng, cùng quy tắc với giao diện. */
export function demTu(text: string | null | undefined): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export type BaiNangCao = {
  tuan: number;
  thu_lam?: string | null;
  goi_y_muc?: number | null;

  truc_muc_tieu?: string | null;
  truc_tro_ngai?: string | null;
  truc_ke_hoach?: string | null;
  doi_cach_lam?: boolean | null;
  doi_cach_tra_loi?: string | null;
  doi_cach_ly_do?: string | null;

  nghi_vap?: string | null;
  nghi_vi_sao?: string | null;
  nghi_vi_sao_khac?: string | null;
  nghi_lan_sau?: string | null;
  cau_hoi_tu_dat?: string | null;

  noi_giong_nhau?: string | null;
  noi_nguyen_li?: string | null;
  noi_dung_khac?: string | null;

  chia_se_hoi?: string | null;
  chia_se_nhan?: string | null;
  chia_se_sua?: string | null;

  ban_1_van_ban?: string | null;
  ban_1_anh?: string | null;
  ban_2_van_ban?: string | null;
  ban_2_anh?: string | null;
};

function trong(text: string | null | undefined): boolean {
  return typeof text === 'string' && text.trim().length > 0;
}

/**
 * Trả danh sách lỗi (rỗng = hợp lệ). Mỗi lỗi là một câu tiếng Việt hiển thị
 * được cho học sinh. Chỉ dùng cho bài nộp ở chế độ N.
 */
export function kiemTraBaiNangCao(bai: BaiNangCao): string[] {
  const loi: string[] = [];

  // --- Thẻ trục (hiển thị đầu tuần)
  if (!trong(bai.truc_muc_tieu)) loi.push('Thẻ trục: cần nhập "Mục tiêu".');
  if (!trong(bai.truc_tro_ngai)) loi.push('Thẻ trục: cần nhập "Trở ngại".');
  if (!trong(bai.truc_ke_hoach)) loi.push('Thẻ trục: cần nhập kế hoạch "Nếu... thì em sẽ...".');

  if (bai.doi_cach_lam) {
    if (!DOI_CACH_TRA_LOI_OPTIONS.includes(bai.doi_cach_tra_loi as DoiCachTraLoi)) {
      loi.push('Đổi cách làm: cần chọn câu trả lời cho "Cách mới có giúp đạt mục tiêu không?".');
    }
    if (!trong(bai.doi_cach_ly_do)) loi.push('Đổi cách làm: cần nhập lý do.');
  }

  // --- Bước 1 — Thử
  if (demTu(bai.thu_lam) < MIN_TU_THU_N) {
    loi.push(`Bước Thử: cần ít nhất ${MIN_TU_THU_N} từ ở ô "Em đã thử gì?".`);
  }

  // --- Gợi ý 3 mức
  const muc = bai.goi_y_muc ?? 0;
  const toiDa = mucGoiYToiDa(bai.tuan);
  if (!Number.isInteger(muc) || muc < 0 || muc > toiDa) {
    loi.push(`Mức gợi ý không hợp lệ cho tuần ${bai.tuan} (tối đa Mức ${toiDa}).`);
  } else if (muc > 0 && demTu(bai.thu_lam) < MIN_TU_THU_N) {
    loi.push('Chưa thể ghi nhận gợi ý đã mở khi ô "Em đã thử gì?" chưa đủ nội dung.');
  }

  // --- Bước 2 — Nghĩ
  if (!trong(bai.nghi_vap)) loi.push('Bước Nghĩ: cần nhập "Vấp ở đâu".');
  if (!VI_SAO_OPTIONS.includes(bai.nghi_vi_sao as ViSao)) {
    loi.push('Bước Nghĩ: cần chọn "Vì sao" trong danh sách.');
  }
  if (!trong(bai.nghi_lan_sau)) loi.push('Bước Nghĩ: cần nhập "Lần sau Nếu... thì em sẽ...".');
  if (bai.tuan >= 3 && !trong(bai.cau_hoi_tu_dat)) {
    loi.push('Bước Nghĩ: tuần 3–4 cần nhập "Em tự đặt một câu hỏi".');
  }

  // --- Bước 3 — Nói (Cầu nối 3 nhịp)
  if (!trong(bai.noi_giong_nhau)) loi.push('Bước Nói: cần nhập "Giống nhau ở đâu?".');
  if (!trong(bai.noi_nguyen_li)) loi.push('Bước Nói: cần nhập "Nguyên lí là gì?".');
  if (!trong(bai.noi_dung_khac)) loi.push('Bước Nói: cần nhập "Dùng được ở đâu khác?".');

  // --- Bước 4 — Chia sẻ
  if (!trong(bai.chia_se_hoi)) loi.push('Bước Chia sẻ: cần nhập "Câu em hỏi bạn".');
  if (!trong(bai.chia_se_nhan)) loi.push('Bước Chia sẻ: cần nhập "Góp ý em nhận được".');
  if (!trong(bai.chia_se_sua)) loi.push('Bước Chia sẻ: cần nhập "Em đã sửa chỗ nào".');

  // --- Tuần 4: Bản 1 và Bản 2 (văn bản hoặc ảnh)
  if (bai.tuan === 4) {
    if (!trong(bai.ban_1_van_ban) && !trong(bai.ban_1_anh)) {
      loi.push('Tuần 4: Bản 1 cần có văn bản hoặc ảnh.');
    }
    if (!trong(bai.ban_2_van_ban) && !trong(bai.ban_2_anh)) {
      loi.push('Tuần 4: Bản 2 cần có văn bản hoặc ảnh.');
    }
  }

  return loi;
}
