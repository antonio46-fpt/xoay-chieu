/**
 * Cấu hình đọc từ biến môi trường. Không có giá trị mặc định cho bí mật.
 * Thiếu biến bắt buộc thì tiến trình dừng ngay, không chạy với cấu hình sai.
 */
import { z } from 'zod';

/** Biến môi trường tuỳ chọn: chuỗi rỗng coi như chưa đặt. */
const TuyChon = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(v => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema);

const Schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().min(1, 'Thiếu DATABASE_URL'),
  COOKIE_SECRET: z.string().min(32, 'COOKIE_SECRET phải dài ít nhất 32 ký tự'),
  SESSION_HOURS: z.coerce.number().int().min(1).max(72).default(12),
  TRUST_PROXY: z.coerce.boolean().default(false),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  /** Địa chỉ công khai của giao diện, dùng để tạo link ảnh trong Google Sheet. */
  PUBLIC_APP_URL: TuyChon(z.string().url().optional()),
  /** Google Apps Script Web App nhận từng dòng dữ liệu (append an toàn). */
  SHEET_SYNC_URL: TuyChon(z.string().url().optional()),
  /** Mật khẩu chia sẻ giữa máy chủ và Apps Script (Script Property SYNC_SECRET). */
  SHEET_SYNC_SECRET: TuyChon(z.string().min(1).optional()),
  /** Tên tab Google Sheet nhận kết quả test (mặc định BaiTest). */
  SHEET_TEST_TAB: TuyChon(z.string().min(1).max(60).optional())
});

export type AppConfig = z.infer<typeof Schema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const ketQua = Schema.safeParse(env);
  if (!ketQua.success) {
    const chiTiet = ketQua.error.issues
      .map(issue => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error('Cấu hình không hợp lệ:\n' + chiTiet);
  }
  return ketQua.data;
}
