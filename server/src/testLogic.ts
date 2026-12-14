/**
 * Logic thuần của Module Test: kiểm tra câu hỏi, chuẩn hoá, chấm điểm.
 * Không import Fastify/DB để unit test được và tái dùng ở cả API lẫn test.
 */
import { randomUUID } from 'node:crypto';

export type LuaChonCauHoi = { khoa: string; nhan: string };

export type CauHoiBaiTest = {
  id: string;
  noiDung: string;
  luaChon: LuaChonCauHoi[];
  dapAnDung: string;
  giaiThich: string;
};

export type CauHoiTho = {
  id?: string;
  noiDung: string;
  luaChon: LuaChonCauHoi[];
  dapAnDung: string;
  giaiThich?: string;
};

/** Trả danh sách lỗi (rỗng = hợp lệ) cho mảng câu hỏi đã qua Zod. */
export function kiemTraDanhSachCauHoi(
  cauHoi: { noiDung: string; luaChon: LuaChonCauHoi[]; dapAnDung: string }[]
): string[] {
  const loi: string[] = [];
  if (cauHoi.length === 0) loi.push('Đề test cần ít nhất một câu hỏi.');

  cauHoi.forEach((q, i) => {
    const so = i + 1;
    if (q.luaChon.length < 2) loi.push(`Câu ${so}: cần ít nhất 2 lựa chọn.`);
    const daGap = new Set<string>();
    const hopLe = new Set<string>();
    q.luaChon.forEach((o, j) => {
      const khoa = o.khoa.trim().toUpperCase();
      if (!khoa) loi.push(`Câu ${so}: lựa chọn ${j + 1} thiếu mã (A, B, C...).`);
      if (khoa && daGap.has(khoa)) loi.push(`Câu ${so}: mã lựa chọn "${khoa}" bị trùng.`);
      if (khoa) daGap.add(khoa);
      if (!o.nhan.trim()) loi.push(`Câu ${so}: lựa chọn ${khoa || j + 1} chưa có nội dung.`);
      if (khoa) hopLe.add(khoa);
    });
    if (!hopLe.has(q.dapAnDung.trim().toUpperCase())) {
      loi.push(`Câu ${so}: đáp án đúng không nằm trong các lựa chọn.`);
    }
  });

  return loi;
}

/** Chuẩn hoá câu hỏi: sinh id nếu thiếu, viết hoa mã lựa chọn/đáp án, trim chữ. */
export function chuanHoaCauHoi(cauHoi: CauHoiTho[]): CauHoiBaiTest[] {
  return cauHoi.map(q => ({
    id: q.id ?? randomUUID(),
    noiDung: q.noiDung.trim(),
    luaChon: q.luaChon.map(o => ({ khoa: o.khoa.trim().toUpperCase(), nhan: o.nhan.trim() })),
    dapAnDung: q.dapAnDung.trim().toUpperCase(),
    giaiThich: (q.giaiThich ?? '').trim()
  }));
}

/** Các số thứ tự câu (bắt đầu từ 1) chưa có lựa chọn hợp lệ. */
export function cauChuaTraLoi(cauHoi: CauHoiBaiTest[], traLoi: Record<string, string>): number[] {
  const thieu: number[] = [];
  cauHoi.forEach((q, i) => {
    const chon = (traLoi[q.id] ?? '').trim().toUpperCase();
    if (!q.luaChon.some(o => o.khoa === chon)) thieu.push(i + 1);
  });
  return thieu;
}

export type ChiTietKetQuaTest = {
  cauHoiId: string;
  soThuTu: number;
  noiDung: string;
  daChon: string | null;
  dapAnDung: string;
  dung: boolean;
  giaiThich: string;
};

export type KetQuaChamTest = {
  /** Mỗi câu đúng 1 điểm. */
  diem: number;
  diemToiDa: number;
  soCauDung: number;
  tongSoCau: number;
  chiTiet: ChiTietKetQuaTest[];
};

/** Chấm bài trắc nghiệm: câu đúng 1 điểm; đáp án không hợp lệ coi như sai. */
export function chamBaiTest(cauHoi: CauHoiBaiTest[], traLoi: Record<string, string>): KetQuaChamTest {
  const chiTiet: ChiTietKetQuaTest[] = cauHoi.map((q, i) => {
    const chon = (traLoi[q.id] ?? '').trim().toUpperCase();
    const hopLe = q.luaChon.some(o => o.khoa === chon);
    const daChon = hopLe ? chon : null;
    const dung = daChon !== null && daChon === q.dapAnDung;
    return {
      cauHoiId: q.id,
      soThuTu: i + 1,
      noiDung: q.noiDung,
      daChon,
      dapAnDung: q.dapAnDung,
      dung,
      giaiThich: q.giaiThich
    };
  });
  const soCauDung = chiTiet.filter(c => c.dung).length;
  return {
    diem: soCauDung,
    diemToiDa: cauHoi.length,
    soCauDung,
    tongSoCau: cauHoi.length,
    chiTiet
  };
}

/** Danh sách câu hỏi cho học sinh: KHÔNG có đáp án đúng, giải thích, điểm. */
export function cauHoiChoHocSinh(cauHoi: CauHoiBaiTest[]): {
  id: string;
  soThuTu: number;
  noiDung: string;
  luaChon: { khoa: string; nhan: string }[];
}[] {
  return cauHoi.map((q, i) => ({
    id: q.id,
    soThuTu: i + 1,
    noiDung: q.noiDung,
    luaChon: q.luaChon.map(o => ({ khoa: o.khoa, nhan: o.nhan }))
  }));
}
