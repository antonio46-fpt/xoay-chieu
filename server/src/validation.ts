/**
 * Kiểm tra dữ liệu đầu vào ở phía server.
 *
 * Mọi thứ đến từ trình duyệt đều không đáng tin. Các lược đồ dưới đây là
 * hàng rào thứ nhất; ràng buộc cơ sở dữ liệu là hàng rào thứ hai.
 */
import { z } from 'zod';

export const UsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9._-]{2,63}$/, 'Tên đăng nhập chỉ gồm chữ thường, số, dấu chấm, gạch dưới, gạch nối');

export const PasswordSchema = z
  .string()
  .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
  .max(128, 'Mật khẩu không được dài quá 128 ký tự');

export const LoginSchema = z.object({
  username: UsernameSchema,
  password: z.string().min(1).max(128)
});

export const MaHocSinhSchema = z
  .string()
  .trim()
  .min(3, 'Mã học sinh quá ngắn')
  .max(32, 'Mã học sinh quá dài')
  .regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/, 'Mã học sinh chỉ gồm chữ, số và gạch nối');

export const CreateStudentSchema = z.object({
  username: UsernameSchema,
  password: PasswordSchema,
  ma: MaHocSinhSchema,
  /** Không bắt buộc: máy chủ suy ra từ lớp, tránh lệch dữ liệu giữa hai trường. */
  schoolId: z.string().uuid().optional(),
  classId: z.string().uuid()
});

export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(64).optional(),
  schoolId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  status: z.enum(['all', 'active', 'locked']).default('all'),
  /** Lọc theo tiến độ 4 tuần: đủ 4, đang làm, chưa bắt đầu. */
  tienDo: z.enum(['all', 'done', 'doing', 'new']).default('all')
});

export const TuanSchema = z.coerce.number().int().min(1).max(4);

/** Nội dung bài nộp: cho phép null nhưng không cho phép chuỗi quá dài. */
const BaiText = z.string().max(20_000).nullable().optional();

export const SubmissionSchema = z.object({
  id: z.string().uuid(),
  tuan: TuanSchema,
  bat_dau: z.string().max(40).nullable().optional(),
  thu_lam: BaiText,
  nghi_1: BaiText,
  nghi_2: BaiText,
  nghi_3: BaiText,
  noi: BaiText,
  dang_san_pham: z.string().max(20_000).nullable().optional(),
  san_pham: BaiText,
  chia_se: BaiText,
  tu_danh_gia: z.string().max(64).nullable().optional(),
  thoi_luong_giay: z.number().int().min(0).max(86_400).nullable().optional(),
  thoi_gian_troi_giay: z.number().int().min(0).max(86_400).nullable().optional(),
  phe: z.string().max(64).nullable().optional(),
  doi_hay_giu: z.string().max(64).nullable().optional(),
  kiem_soat: BaiText,
  ngoai_kiem_soat: z.string().max(20_000).nullable().optional(),
  ban_goc_id: z.string().uuid().nullable().optional(),
  phien_ban_app: z.string().max(32).nullable().optional(),
  phien_ban_noi_dung: z.string().max(32).nullable().optional(),
  so_lan_dan: z.number().int().min(0).max(100_000).optional(),

  // --- Phần nâng cấp (chỉ lưu khi lớp ở chế độ N; chế độ G bị bỏ qua) ---
  buoi: z.string().max(32).nullable().optional(),
  truc_muc_tieu: BaiText,
  truc_tro_ngai: BaiText,
  truc_ke_hoach: BaiText,
  doi_cach_lam: z.boolean().optional(),
  doi_cach_tra_loi: z.string().max(32).nullable().optional(),
  doi_cach_ly_do: BaiText,
  goi_y_muc: z.coerce.number().int().min(0).max(3).optional(),
  nghi_vap: BaiText,
  nghi_vi_sao: z.string().max(32).nullable().optional(),
  nghi_vi_sao_khac: BaiText,
  nghi_lan_sau: BaiText,
  cau_hoi_tu_dat: BaiText,
  noi_giong_nhau: BaiText,
  noi_nguyen_li: BaiText,
  noi_dung_khac: BaiText,
  chia_se_hoi: BaiText,
  chia_se_nhan: BaiText,
  chia_se_sua: BaiText,
  ban_1_van_ban: BaiText,
  ban_1_anh: z.string().uuid().nullable().optional(),
  ban_2_van_ban: BaiText,
  ban_2_anh: z.string().uuid().nullable().optional()
});

/** Ảnh Bản 1/Bản 2 đã nén phía trình duyệt, gửi dạng base64 trong JSON. */
export const UploadSchema = z.object({
  tenTep: z.string().trim().max(160).optional(),
  kieuMime: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  duLieuBase64: z.string().min(16).max(3_000_000)
});

export const CheDoSchema = z.enum(['N', 'G']);

export const DraftSchema = z.object({
  tuan: TuanSchema,
  mutationId: z.string().max(64),
  expectedRevision: z.number().int().min(0),
  cac_o: z.record(z.string(), z.string().max(20_000))
});

export type LoginInput = z.infer<typeof LoginSchema>;
export type SubmissionInput = z.infer<typeof SubmissionSchema>;

/**
 * Nội dung một tuần do quản trị viên sửa.
 *
 * Chỉ cho sửa phần chữ nghĩa hiển thị (tiêu đề, mô tả, thân bước, gợi ý).
 * Cấu trúc ô trả lời (`fields`) được giữ nguyên để không làm lệch dữ liệu đã
 * nộp: học sinh đã trả lời theo khoá `key`, đổi khoá là mất liên kết.
 */
const BuocNoiDungSchema = z.object({
  title: z.string().trim().min(1, 'Tiêu đề bước không được để trống').max(200),
  stage: z.string().trim().max(80).default(''),
  minutes: z.coerce.number().int().min(0).max(600).default(0),
  body: z.string().max(20_000).default(''),
  fields: z.array(z.record(z.string(), z.unknown())).max(40).default([]),
  hints: z.array(z.string().max(2_000)).max(20).default([])
});

export const ContentSchema = z.object({
  tuan: TuanSchema,
  title: z.string().trim().min(1, 'Tiêu đề tuần không được để trống').max(200),
  focus: z.string().trim().max(500).default(''),
  duration: z.coerce.number().int().min(0).max(600).default(0),
  quy_trinh: z.string().max(80).optional(),
  letter: z.record(z.string(), z.unknown()).default({}),
  steps: z.array(BuocNoiDungSchema).min(1, 'Mỗi tuần phải có ít nhất một bước').max(40),

  /**
   * Ba mức gợi ý cho bước Thử ở chế độ N. Tuần 1–2 chỉ dùng Mức 1–2;
   * tuần 3–4 dùng được cả ba. Giáo viên nhập trong trang quản trị.
   */
  goi_y_muc: z.array(z.string().max(3_000)).max(3).default([]),
  /**
   * "Nguyên lí của giáo viên" — TUYỆT ĐỐI không gửi xuống học sinh trước khi
   * học sinh nộp bài. `docChoHocSinh` loại bỏ trường này.
   */
  nguyen_li_giao_vien: z.string().max(20_000).default('')
});

export type ContentInput = z.infer<typeof ContentSchema>;

// =====================================================================
//  Module Test + Kho học liệu mở rộng
// =====================================================================

const CauHoiTestSchema = z.object({
  id: z.string().uuid().optional(),
  noiDung: z.string().trim().min(1, 'Câu hỏi không được để trống').max(5000),
  luaChon: z
    .array(
      z.object({
        khoa: z.string().trim().min(1).max(4),
        nhan: z.string().trim().max(2000)
      })
    )
    .min(2, 'Mỗi câu cần ít nhất 2 lựa chọn')
    .max(6, 'Mỗi câu tối đa 6 lựa chọn'),
  dapAnDung: z.string().trim().min(1).max(4),
  giaiThich: z.string().max(5000).default('')
});

export const TestInputSchema = z.object({
  tieuDe: z.string().trim().min(1, 'Tiêu đề bài test không được để trống').max(200),
  moTa: z.string().max(5000).default(''),
  thuTu: z.coerce.number().int().min(0).max(100_000).default(0),
  dangMo: z.boolean().default(false),
  thoiGianPhut: z.preprocess(
    v => (v === '' || v === null || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(600).optional()
  ),
  cauHoi: z.array(CauHoiTestSchema).min(1, 'Đề test cần ít nhất một câu hỏi').max(200)
});

export const TestSubmitSchema = z.object({
  ma: z.string().trim().min(1).max(64),
  lop: z.string().trim().min(1).max(64),
  traLoi: z.record(z.string(), z.string().max(8)),
  thoiGianLamGiay: z.coerce.number().int().min(0).max(86_400).optional()
});

/** Bộ lọc danh sách kết quả Bài Test trong khu quản trị. */
export const TestResultQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(100).optional(),
  testId: z.string().uuid().optional()
});

export const ResourceSchema = z.object({
  id: z.string().uuid().optional(),
  danhMuc: z.enum(['hoat_hinh', 'so_tay', 'truyen_tranh', 'game']),
  tieuDe: z.string().trim().min(1, 'Tiêu đề học liệu không được để trống').max(200),
  moTa: z.string().max(5000).default(''),
  anhBia: z.string().trim().max(2000).default(''),
  thuTu: z.coerce.number().int().min(0).max(100_000).default(0),
  congKhai: z.boolean().default(false),
  urlChinh: z.string().trim().max(2000).default(''),
  noiDung: z
    .object({
      trang: z.array(z.string().trim().max(2000)).max(300).default([]),
      cheDoDoc: z.enum(['cuon', 'lat']).optional()
    })
    .default({ trang: [] })
});

export const ResourceImportSchema = z.object({
  items: z.array(ResourceSchema).min(1).max(300)
});

export const ResourceUploadSchema = z.object({
  tenTep: z.string().trim().max(160).optional(),
  kieuMime: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']),
  duLieuBase64: z.string().min(16).max(22_000_000)
});

export type CauHoiTestInput = z.infer<typeof CauHoiTestSchema>;
export type TestInput = z.infer<typeof TestInputSchema>;
export type ResourceInput = z.infer<typeof ResourceSchema>;
