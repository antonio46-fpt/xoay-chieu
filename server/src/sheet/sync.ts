/**
 * Đồng bộ bài nộp về Google Sheet qua Apps Script Web App.
 *
 * Cách làm:
 *   1. Trong cùng giao dịch với INSERT bài nộp, ghi một dòng vào
 *      `sheet_outbox` (khoá chính = submission_id).
 *   2. Sau khi trả lời học sinh, kích hoạt gửi ngay; ngoài ra một vòng lặp
 *      5 giây quét các dòng đến hạn.
 *   3. Apps Script giữ khoá (LockService), kiểm cột "ID nộp" để không ghi
 *      trùng, rồi append một hàng mới. Máy chủ chỉ đánh dấu "da_gui" khi
 *      Apps Script trả { ok: true }.
 *
 * Chế độ G và N đều đi cùng luồng này. Không có cột họ tên.
 */
import type pg from 'pg';
import type { AppConfig } from '../config.ts';
import { query } from '../db.ts';
import { TIEU_DE_COT_SHEET, taoDongSheet, type HangNopSheet } from './columns.ts';

export type CauHinhDongBo = Pick<
  AppConfig,
  'SHEET_SYNC_URL' | 'SHEET_SYNC_SECRET' | 'PUBLIC_APP_URL' | 'COOKIE_SECRET' | 'CORS_ORIGIN'
>;

/** Địa chỉ công khai để tạo link ảnh: PUBLIC_APP_URL, nếu trống thì lấy origin đầu của CORS_ORIGIN. */
export function gocCongKhai(config: Pick<AppConfig, 'PUBLIC_APP_URL' | 'CORS_ORIGIN'>): string {
  const rieng = config.PUBLIC_APP_URL?.trim();
  if (rieng) return rieng.replace(/\/+$/, '');
  return (config.CORS_ORIGIN.split(',')[0] ?? '').trim().replace(/\/+$/, '');
}

type HangCho = HangNopSheet & { so_lan_thu: number };

const MOI_LUOT = 20;
const THU_TOI_DA = 20;
const CHU_KY_QUET_MS = 5_000;

export type KetQuaDongBo = { daGui: number; loi: number; boQua: boolean };

export type NoiDungGuiSheet = {
  /** Tab đích; bỏ trống để Apps Script dùng tab mặc định (BaiNop). */
  tab?: string;
  id: string;
  tieuDe: string[];
  dong: string[];
};

/**
 * Gửi một dòng tới Apps Script Web App. Dùng chung cho Nhật ký 4 tuần
 * (không truyền `tab` — giữ nguyên hành vi cũ) và kết quả Bài Test (`tab` riêng).
 */
export async function guiDongLenSheet(
  config: Pick<AppConfig, 'SHEET_SYNC_URL' | 'SHEET_SYNC_SECRET'>,
  goi: NoiDungGuiSheet
): Promise<{ ok: boolean; loi: string }> {
  if (!config.SHEET_SYNC_URL) return { ok: false, loi: 'Chưa cấu hình SHEET_SYNC_URL' };
  try {
    const res = await fetch(config.SHEET_SYNC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        secret: config.SHEET_SYNC_SECRET ?? '',
        ...(goi.tab ? { tab: goi.tab } : {}),
        id: goi.id,
        tieuDe: goi.tieuDe,
        dong: goi.dong
      }),
      signal: AbortSignal.timeout(10_000)
    });
    const text = await res.text();
    if (!res.ok) return { ok: false, loi: `HTTP ${res.status}: ${text.slice(0, 200)}` };
    try {
      const json = JSON.parse(text) as { ok?: boolean; loi?: string };
      return json.ok === false ? { ok: false, loi: json.loi ?? text.slice(0, 200) } : { ok: true, loi: '' };
    } catch {
      return { ok: true, loi: '' };
    }
  } catch (e) {
    return { ok: false, loi: e instanceof Error ? e.message : String(e) };
  }
}

/** Gửi tối đa MOI_LUOT dòng đang chờ. An toàn khi gọi lặp lại. */
export async function dongBoMotLuot(db: pg.Pool, config: CauHinhDongBo): Promise<KetQuaDongBo> {
  if (!config.SHEET_SYNC_URL) return { daGui: 0, loi: 0, boQua: true };

  const rows = await query<HangCho>(
    db,
    `select o.so_lan_thu, s.*, st.ma as ma_hoc_sinh, c.ma as ma_lop
       from sheet_outbox o
       join submissions s on s.id = o.submission_id
       join students st on st.id = s.student_id
       join classes c on c.id = s.class_id
      where o.trang_thai = 'cho' and o.thu_sau <= now()
      order by o.tao_luc asc
      limit $1`,
    [MOI_LUOT]
  );

  let daGui = 0;
  let loi = 0;

  const gocUrl = gocCongKhai(config);
  for (const hang of rows) {
    const dong = taoDongSheet(hang, gocUrl, config.COOKIE_SECRET);
    // Không truyền `tab`: giữ nguyên tab mặc định của Apps Script (BaiNop).
    const ket = await guiDongLenSheet(config, { id: hang.id, tieuDe: TIEU_DE_COT_SHEET, dong });
    const thanhCong = ket.ok;
    const thongBaoLoi = ket.loi;

    if (thanhCong) {
      await query(
        db,
        `update sheet_outbox
            set trang_thai = 'da_gui', gui_luc = now(),
                so_lan_thu = so_lan_thu + 1, loi = null
          where submission_id = $1`,
        [hang.id]
      );
      daGui += 1;
      continue;
    }

    const lanThu = (hang.so_lan_thu ?? 0) + 1;
    const choGiay = Math.min(300, 5 * 2 ** Math.min(lanThu, 6));
    const trangThai = lanThu >= THU_TOI_DA ? 'loi' : 'cho';
    await query(
      db,
      `update sheet_outbox
          set so_lan_thu = $2, loi = $3, trang_thai = $4,
              thu_sau = now() + ($5 || ' seconds')::interval
        where submission_id = $1`,
      [hang.id, lanThu, thongBaoLoi.slice(0, 500), trangThai, String(choGiay)]
    );
    loi += 1;
  }

  return { daGui, loi, boQua: false };
}

let dangChay: Promise<void> | null = null;

/**
 * Kích hoạt một lượt gửi ngay (không chờ). Gọi sau mỗi lần học sinh nộp bài.
 * Bỏ qua nếu một lượt khác đang chạy hoặc chưa cấu hình Google Sheet.
 */
export function kichHoatDongBoSheet(db: pg.Pool, config: CauHinhDongBo): void {
  if (!config.SHEET_SYNC_URL || dangChay) return;
  dangChay = dongBoMotLuot(db, config)
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      dangChay = null;
    });
}

/**
 * Vòng lặp nền: quét các dòng đến hạn mỗi 5 giây. Trả về hàm dừng.
 * Nếu chưa cấu hình SHEET_SYNC_URL thì không làm gì (bài nộp vẫn được
 * ghi vào sheet_outbox để gửi bù khi cấu hình xong).
 */
export function batDauDongBoSheet(db: pg.Pool, config: CauHinhDongBo): () => void {
  if (!config.SHEET_SYNC_URL) return () => undefined;
  kichHoatDongBoSheet(db, config);
  const hen = setInterval(() => kichHoatDongBoSheet(db, config), CHU_KY_QUET_MS);
  hen.unref?.();
  return () => clearInterval(hen);
}
