/**
 * Đồng bộ kết quả Module Test về tab Google Sheet riêng (mặc định BaiTest).
 * Cùng cơ chế với Nhật ký 4 tuần: outbox trong DB + worker + Apps Script
 * LockService; chỉ khác tên tab và bộ cột.
 */
import type pg from 'pg';
import type { AppConfig } from '../config.ts';
import { query } from '../db.ts';
import { guiDongLenSheet, type CauHinhDongBo } from './sync.ts';
import { TIEU_DE_COT_TEST_SHEET, taoDongTestSheet, type HangTestSheet } from './testColumns.ts';

type CauHinhDongBoTest = CauHinhDongBo & Pick<AppConfig, 'SHEET_TEST_TAB'>;
type HangCho = HangTestSheet & { so_lan_thu: number };

const MOI_LUOT = 20;
const THU_TOI_DA = 20;
const CHU_KY_QUET_MS = 5_000;

export type KetQuaDongBoTest = { daGui: number; loi: number; boQua: boolean };

export async function dongBoTestMotLuot(db: pg.Pool, config: CauHinhDongBoTest): Promise<KetQuaDongBoTest> {
  if (!config.SHEET_SYNC_URL) return { daGui: 0, loi: 0, boQua: true };

  const rows = await query<HangCho>(
    db,
    `select o.so_lan_thu, a.id, a.ma_hoc_sinh, a.lop, a.ten_bai_test, a.diem, a.diem_toi_da,
            a.so_cau_dung, a.tong_so_cau, a.thoi_gian_lam_giay, a.thoi_gian_nop
       from test_sheet_outbox o
       join test_attempts a on a.id = o.attempt_id
      where o.trang_thai = 'cho' and o.thu_sau <= now()
      order by o.tao_luc asc
      limit $1`,
    [MOI_LUOT]
  );

  let daGui = 0;
  let loi = 0;
  const tab = config.SHEET_TEST_TAB?.trim() || 'BaiTest';

  for (const hang of rows) {
    const dong = taoDongTestSheet(hang);
    const ket = await guiDongLenSheet(config, {
      tab,
      id: hang.id,
      tieuDe: TIEU_DE_COT_TEST_SHEET,
      dong
    });

    if (ket.ok) {
      await query(
        db,
        `update test_sheet_outbox
            set trang_thai = 'da_gui', gui_luc = now(),
                so_lan_thu = so_lan_thu + 1, loi = null
          where attempt_id = $1`,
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
      `update test_sheet_outbox
          set so_lan_thu = $2, loi = $3, trang_thai = $4,
              thu_sau = now() + ($5 || ' seconds')::interval
        where attempt_id = $1`,
      [hang.id, lanThu, ket.loi.slice(0, 500), trangThai, String(choGiay)]
    );
    loi += 1;
  }

  return { daGui, loi, boQua: false };
}

let dangChay: Promise<void> | null = null;

/** Gửi ngay một lượt (không chờ). Gọi sau mỗi lần học sinh nộp bài test. */
export function kichHoatDongBoTestSheet(db: pg.Pool, config: CauHinhDongBoTest): void {
  if (!config.SHEET_SYNC_URL || dangChay) return;
  dangChay = dongBoTestMotLuot(db, config)
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      dangChay = null;
    });
}

/** Vòng lặp nền 5 giây. Trả về hàm dừng. */
export function batDauDongBoTestSheet(db: pg.Pool, config: CauHinhDongBoTest): () => void {
  if (!config.SHEET_SYNC_URL) return () => undefined;
  kichHoatDongBoTestSheet(db, config);
  const hen = setInterval(() => kichHoatDongBoTestSheet(db, config), CHU_KY_QUET_MS);
  hen.unref?.();
  return () => clearInterval(hen);
}
