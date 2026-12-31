/**
 * Học liệu Nhật ký — 3 bộ phiếu tĩnh (32 trạm nghị luận, Đối thoại với cổ
 * tích, phiếu học tập Buổi 5–6) và lối vào Phòng tranh 3D, nằm trong mục
 * “Học liệu mở rộng”.
 *
 * Luồng: chọn bộ → danh sách phiếu (kèm trạng thái đã lưu) → mở phiếu.
 * Mỗi phiếu hiển thị theo thứ tự: ảnh → tiêu đề → thông tin/nội dung dẫn →
 * từng câu hỏi có ô nhập → “Lưu nháp” / “Nộp bài” → “Tải phiếu PDF”.
 * Câu trả lời được máy chủ lưu theo mã học sinh (bảng bai_lam_hoc_lieu) và
 * tải lại khi học sinh mở lại phiếu.
 */
import { Fragment, useCallback, useEffect, useState } from 'react';
import {
  ApiError,
  hocLieuNhatKyApi,
  type BaiLamHocLieuNhatKy,
  type CauHoiHocLieuNhatKy,
  type CauTraLoiGui,
  type DuLieuHocLieuNhatKy,
  type LoiMoDauHocLieu,
  type NguLieuBuoi,
  type Phieu32Tram,
  type PhieuBuoi,
  type PhieuDoiThoai,
  type PhienNguoiDung
} from '../api/client';

type Props = { onLoggedOut: () => void; hocSinh: PhienNguoiDung['student'] };

type BoKey = '32-tram' | 'doi-thoai-co-tich' | 'buoi';
type Phieu = Phieu32Tram | PhieuDoiThoai | PhieuBuoi;
type TraLoi = { text: string; chon: string[] };
type BangTraLoi = Record<number, TraLoi>;

// Phiên bản tài nguyên tĩnh: đổi khi cần bỏ qua bản lưu trong bộ nhớ đệm CDN.
const GOC_TINH = '/hoc-lieu-nhat-ky/';
const PHIEN_BAN_TEP_TINH = '1';

// Phòng tranh 3D đóng gói kèm web Nhật ký (web/public/phong-tranh-3d). Trang 3D
// dùng chung localStorage xc-hs-dinh-danh với học liệu ngoài, nên khi mở từ đây
// em không phải nhập lại lớp + mã lúc gửi bài.
const DUONG_DAN_PHONG_TRANH_3D = '/phong-tranh-3d/index.html';
const KHOA_DINH_DANH_HS = 'xc-hs-dinh-danh';

const TEN_BO: Record<BoKey, { ten: string; moTa: string; icon: string }> = {
  '32-tram': {
    ten: '32 trạm nghị luận xã hội đương đại',
    moTa: '32 trạm, mỗi trạm một bức tranh gợi vấn đề và 2 câu hỏi nghị luận.',
    icon: '32'
  },
  'doi-thoai-co-tich': {
    ten: 'Đối thoại với cổ tích',
    moTa: 'Lời mở đầu và 11 phiếu đặt phim cạnh truyện cổ, mỗi phiếu 5 câu hỏi.',
    icon: '✦'
  },
  buoi: {
    ten: 'Học liệu các buổi học',
    moTa: '13 phiếu học tập: 7 phiếu Buổi 5 (Bàn tròn) và 6 phiếu Buổi 6 (Đọc sâu).',
    icon: '✎'
  }
};

const THU_TU_BO: BoKey[] = ['32-tram', 'doi-thoai-co-tich', 'buoi'];

function duongDanTinh(duong: string | undefined): string {
  if (!duong) return '';
  return GOC_TINH + duong.split('/').map(encodeURIComponent).join('/') + '?v=' + PHIEN_BAN_TEP_TINH;
}

function dinhDangLuc(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function laDoiThoai(p: Phieu): p is PhieuDoiThoai {
  return 'truyenGocKe' in p;
}

function laBuoi(p: Phieu): p is PhieuBuoi {
  return 'buoi' in p;
}

function nhanNho(p: Phieu, bo: BoKey): string {
  if (laBuoi(p)) return `Buổi ${p.buoi} · Phiếu ${p.so}`;
  if (bo === '32-tram') return `Trạm ${p.so}/32`;
  return `Đối thoại ${p.so}/11`;
}

function nhanDiemMuc(diem: number | null): string {
  if (diem === 3) return 'Mức 3 — vượt yêu cầu';
  if (diem === 2) return 'Mức 2 — đạt yêu cầu';
  if (diem === 1) return 'Mức 1 — cần cố gắng thêm';
  return 'Chưa chấm';
}

function dsPhieuCuaBo(duLieu: DuLieuHocLieuNhatKy, bo: BoKey): Phieu[] {
  if (bo === '32-tram') return duLieu['32-tram'];
  if (bo === 'doi-thoai-co-tich') return duLieu['doi-thoai-co-tich'];
  return duLieu.buoi;
}

function layPhieu(duLieu: DuLieuHocLieuNhatKy, bo: BoKey, id: string): Phieu | null {
  return dsPhieuCuaBo(duLieu, bo).find(p => p.id === id) ?? null;
}

function anhDaiDien(p: Phieu): string | undefined {
  if (laBuoi(p)) return p.anhCacTrang?.[0] ?? p.anh;
  return p.anh;
}

function thongKeBo(duLieu: DuLieuHocLieuNhatKy, bo: BoKey): { tong: number; daLam: number; daNop: number } {
  const ids = dsPhieuCuaBo(duLieu, bo).map(p => p.id);
  const coBai = new Set(duLieu.baiLam.map(r => r.idHocLieu));
  const daNopSet = new Set(duLieu.baiLam.filter(r => r.trangThai === 'nop').map(r => r.idHocLieu));
  return {
    tong: ids.length,
    daLam: ids.filter(id => coBai.has(id)).length,
    daNop: ids.filter(id => daNopSet.has(id)).length
  };
}

type TomTat = { trangThai: 'nhap' | 'nop' | null; soCau: number; diemMuc: number | null };

function tomTatPhieu(duLieu: DuLieuHocLieuNhatKy, idHocLieu: string): TomTat {
  const rows = duLieu.baiLam.filter(r => r.idHocLieu === idHocLieu);
  if (rows.length === 0) return { trangThai: null, soCau: 0, diemMuc: null };
  const diemMuc = rows.reduce<number | null>((m, r) => (r.diemMuc !== null ? r.diemMuc : m), null);
  return {
    trangThai: rows.some(r => r.trangThai === 'nop') ? 'nop' : 'nhap',
    soCau: rows.length,
    diemMuc
  };
}

function taoBangTraLoi(phieu: Phieu, baiLam: BaiLamHocLieuNhatKy[]): BangTraLoi {
  const bang: BangTraLoi = {};
  for (const q of phieu.cauHoi) bang[q.so] = { text: '', chon: [] };
  for (const r of baiLam) {
    bang[r.soCau] = { text: r.noiDungTraLoi ?? '', chon: Array.isArray(r.luaChon) ? [...r.luaChon] : [] };
  }
  return bang;
}

function soDongNhap(q: CauHoiHocLieuNhatKy): number {
  if (q.loai === 'nhat-ky') return 8;
  const g = q.soDongGoiY ?? 3;
  return Math.max(2, Math.min(7, g + 1));
}

// ---------------------------------------------------------------------
//  Khối ngữ liệu của phiếu buổi (hiện sau câu được đánh dấu)
// ---------------------------------------------------------------------

function KhoiNguLieu({ nguLieu }: { nguLieu: NguLieuBuoi }): JSX.Element {
  const cacDoan = nguLieu.cacDoan ?? [];
  const nguonChu = typeof nguLieu.nguon === 'string' ? nguLieu.nguon : '';
  const doanVan = (nguLieu.noiDung ?? '')
    .split(/\n{2,}/)
    .map(s => s.trim())
    .filter(Boolean);

  return (
    <section className="card space-y-3 border-primary/30 bg-primary-soft" aria-label="Ngữ liệu">
      {nguLieu.tieuDe && <h2 className="font-display text-[16px] font-bold text-ink-strong">{nguLieu.tieuDe}</h2>}
      {nguLieu.ghiChu && <p className="text-[12px] italic leading-relaxed text-ink-muted">{nguLieu.ghiChu}</p>}
      {cacDoan.length > 0 ? (
        <div className="space-y-3">
          {cacDoan.map((d, i) => (
            <div key={i} className="rounded-xl border border-line bg-surface p-4 text-[13.5px] leading-relaxed text-ink">
              {d.trichDan ? (
                <>
                  <p className="font-medium text-ink-strong">
                    {d.trichDan}
                    {d.nguon ? <span className="font-normal text-ink-muted"> {d.nguon}</span> : null}
                  </p>
                  {d.yChinh && <p className="mt-2">{d.yChinh}</p>}
                </>
              ) : (
                <p className="whitespace-pre-line">{d.noiDung}</p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-line bg-surface p-4 text-[14px] leading-relaxed text-ink">
          {doanVan.map((doan, i) => (
            <p key={i} className="whitespace-pre-line">
              {doan}
            </p>
          ))}
        </div>
      )}
      {nguonChu && <p className="text-right text-[12px] italic text-ink-muted">Nguồn: {nguonChu}</p>}
    </section>
  );
}

// ---------------------------------------------------------------------
//  Chi tiết một phiếu (32 trạm / đối thoại / buổi)
// ---------------------------------------------------------------------

type PhieuProps = {
  phieu: Phieu;
  bo: BoKey;
  baiLam: BaiLamHocLieuNhatKy[];
  quaHan: boolean;
  thongBaoHan: string;
  onDaLuu: (idHocLieu: string, baiLam: BaiLamHocLieuNhatKy[]) => void;
  onQuayLai: () => void;
};

function PhieuChiTiet({ phieu, bo, baiLam, quaHan, thongBaoHan, onDaLuu, onQuayLai }: PhieuProps): JSX.Element {
  const doiThoai = laDoiThoai(phieu);
  const buoi = laBuoi(phieu);
  const [bang, setBang] = useState<BangTraLoi>(() => taoBangTraLoi(phieu, baiLam));
  const [trangThaiLuu, setTrangThaiLuu] = useState<'nhap' | 'nop' | null>(() => {
    if (baiLam.length === 0) return null;
    return baiLam.some(r => r.trangThai === 'nop') ? 'nop' : 'nhap';
  });
  const [luuLuc, setLuuLuc] = useState<string | null>(() => {
    const moiNhat = baiLam.reduce<string | null>((m, r) => (!m || r.thoiGian > m ? r.thoiGian : m), null);
    return moiNhat;
  });
  const [daSua, setDaSua] = useState(false);
  const [dangGui, setDangGui] = useState<'nhap' | 'nop' | null>(null);
  const [thongBao, setThongBao] = useState<{ thanhCong: boolean; noiDung: string } | null>(null);

  const diemMuc = baiLam.reduce<number | null>((m, r) => (r.diemMuc !== null ? r.diemMuc : m), null);
  const nhanXetGv = baiLam.map(r => r.nhanXetGv ?? '').find(s => s.trim() !== '') ?? '';

  function datText(so: number, text: string): void {
    setBang(prev => ({ ...prev, [so]: { text, chon: prev[so]?.chon ?? [] } }));
    setDaSua(true);
    setThongBao(null);
  }

  function datChon(so: number, luaChon: string, chonNhieu: boolean): void {
    setBang(prev => {
      const cu = prev[so] ?? { text: '', chon: [] };
      const chon = chonNhieu
        ? cu.chon.includes(luaChon)
          ? cu.chon.filter(x => x !== luaChon)
          : [...cu.chon, luaChon]
        : cu.chon.includes(luaChon)
          ? []
          : [luaChon];
      return { ...prev, [so]: { ...cu, chon } };
    });
    setDaSua(true);
    setThongBao(null);
  }

  async function luu(trangThai: 'nhap' | 'nop'): Promise<void> {
    if (dangGui || quaHan) return;
    const cauTraLoi: CauTraLoiGui[] = phieu.cauHoi.map(q => {
      const tl = bang[q.so] ?? { text: '', chon: [] };
      return { soCau: q.so, noiDungTraLoi: tl.text, luaChon: tl.chon };
    });
    const coNoiDung = cauTraLoi.some(c => c.noiDungTraLoi.trim() !== '' || c.luaChon.length > 0);
    if (!coNoiDung) {
      setThongBao({
        thanhCong: false,
        noiDung: 'Em hãy viết hoặc chọn ít nhất một câu trả lời trước khi lưu nhé.'
      });
      return;
    }
    setDangGui(trangThai);
    setThongBao(null);
    try {
      const kq = await hocLieuNhatKyApi.luu(phieu.id, trangThai, cauTraLoi);
      onDaLuu(phieu.id, kq.baiLam);
      setTrangThaiLuu(kq.trangThai === 'nop' ? 'nop' : 'nhap');
      const moiNhat = kq.baiLam.reduce<string | null>((m, r) => (!m || r.thoiGian > m ? r.thoiGian : m), null);
      setLuuLuc(moiNhat);
      setDaSua(false);
      setThongBao({
        thanhCong: true,
        noiDung:
          trangThai === 'nop'
            ? 'Đã nộp bài. Trước hạn, em vẫn có thể sửa và nộp lại.'
            : 'Đã lưu bản nháp. Lần sau mở lại, bài của em sẽ hiện sẵn.'
      });
    } catch (e) {
      setThongBao({
        thanhCong: false,
        noiDung: e instanceof ApiError ? e.message : 'Không lưu được bài. Em kiểm tra mạng rồi thử lại nhé.'
      });
    } finally {
      setDangGui(null);
    }
  }

  const dsAnh = buoi ? (phieu.anhCacTrang?.length ? phieu.anhCacTrang : phieu.anh ? [phieu.anh] : []) : phieu.anh ? [phieu.anh] : [];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <button type="button" className="btn-ghost min-h-[38px] px-3 py-1.5 text-[13px]" onClick={onQuayLai}>
          ← {TEN_BO[bo].ten}
        </button>
        <span className="rounded-full bg-surface/90 px-3 py-1 text-[11.5px] font-semibold text-ink-muted">
          {nhanNho(phieu, bo)}
        </span>
      </div>

      <article className="space-y-4">
        {/* 1. Ảnh */}
        {dsAnh.length > 0 && (
          <div className={dsAnh.length > 1 ? 'grid gap-3 sm:grid-cols-2' : ''}>
            {dsAnh.map((duong, i) => (
              <figure
                key={`${duong}-${i}`}
                className="overflow-hidden rounded-card border border-line bg-surface shadow-card"
              >
                <img
                  src={duongDanTinh(duong)}
                  alt={dsAnh.length > 1 ? `${phieu.tieuDe} — trang ${i + 1}` : phieu.tieuDe}
                  loading="lazy"
                  decoding="async"
                  className="mx-auto block h-auto w-full object-contain"
                />
              </figure>
            ))}
          </div>
        )}

        {/* 2-3. Tiêu đề + thông tin / nội dung dẫn */}
        <header className="card space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-accent">
              {nhanNho(phieu, bo)}
            </span>
            {buoi && phieu.ngay && (
              <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">{phieu.ngay}</span>
            )}
            {trangThaiLuu && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  trangThaiLuu === 'nop' ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning'
                }`}
              >
                {trangThaiLuu === 'nop' ? 'Đã nộp' : 'Bản nháp'}
              </span>
            )}
            <span className="ml-auto text-[12px] text-ink-muted">{phieu.cauHoi.length} câu hỏi</span>
          </div>

          <h1 className="font-display text-[24px] font-bold leading-tight text-ink-strong">{phieu.tieuDe}</h1>

          {buoi ? (
            <>
              {phieu.nhanPhieu && (
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-accent">{phieu.nhanPhieu}</p>
              )}
              {phieu.chuDe && <p className="text-[13.5px] font-medium leading-relaxed text-ink">{phieu.chuDe}</p>}
              {phieu.deBai && (
                <div className="rounded-xl border-l-4 border-primary bg-primary-soft px-4 py-3 text-[13.5px] leading-relaxed text-ink-strong">
                  <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-primary">Đề bài</p>
                  <p className="whitespace-pre-line">{phieu.deBai}</p>
                </div>
              )}
            </>
          ) : doiThoai ? (
            <>
              {phieu.phim?.dongHienThi && (
                <p className="text-[13.5px] leading-relaxed text-ink">
                  <span className="font-semibold text-ink-strong">Phim:</span> {phieu.phim.dongHienThi}
                </p>
              )}
              {phieu.truyenGoc?.dongHienThi && (
                <p className="text-[13.5px] leading-relaxed text-ink">{phieu.truyenGoc.dongHienThi}</p>
              )}
              <div className="grid gap-3 md:grid-cols-2">
                <section className="rounded-xl border border-line bg-canvas/70 p-4">
                  <h2 className="font-display text-[14.5px] font-bold text-ink-strong">Truyện gốc kể…</h2>
                  <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-ink">{phieu.truyenGocKe}</p>
                </section>
                <section className="rounded-xl border border-line bg-canvas/70 p-4">
                  <h2 className="font-display text-[14.5px] font-bold text-ink-strong">Phim đã đổi…</h2>
                  <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-ink">{phieu.phimDaDoi}</p>
                </section>
              </div>
            </>
          ) : (
            phieu.chuDe && (
              <p className="text-[13.5px] font-medium leading-relaxed text-ink">
                <span className="font-semibold text-ink-strong">Chủ đề:</span> {phieu.chuDe}
              </p>
            )
          )}

          {(diemMuc !== null || nhanXetGv !== '') && (
            <div className="rounded-xl border border-success/30 bg-success-soft px-4 py-3 text-[13px] leading-relaxed text-ink-strong">
              <p className="font-semibold">Giáo viên đã chấm: {nhanDiemMuc(diemMuc)}</p>
              {nhanXetGv && <p className="mt-1 whitespace-pre-line">Nhận xét: {nhanXetGv}</p>}
            </div>
          )}
        </header>

        {quaHan && (
          <p
            role="status"
            className="rounded-xl border border-warning/40 bg-warning-soft px-4 py-3 text-[13px] font-medium text-ink-strong"
          >
            {thongBaoHan || 'Đã hết hạn nộp bài. Hệ thống không nhận lưu hay nộp bài mới nữa.'}
          </p>
        )}

        {/* 4. Từng câu hỏi */}
        {phieu.cauHoi.map(q => {
          const laNhatKy = q.loai === 'nhat-ky';
          const tl = bang[q.so] ?? { text: '', chon: [] };
          const coLuaChon = Array.isArray(q.luaChon) && q.luaChon.length > 0;
          const hienNguLieu = buoi && phieu.nguLieu && phieu.hienNguLieuSauCau === q.so;
          return (
            <Fragment key={q.so}>
              <section
                className={`card space-y-2.5 ${laNhatKy ? 'border-warning/40 bg-[#fffdf7]' : ''}`}
                aria-label={`Câu ${q.so}`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 shrink-0 rounded-lg bg-primary px-2 py-0.5 text-[11.5px] font-bold text-white">
                    Câu {q.so}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    {laNhatKy && (
                      <div className="rounded-xl border border-warning/40 bg-warning-soft/70 px-4 py-3">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-warning">
                          {q.tieuDe || 'Nhật kí phản tư'}
                        </p>
                        {q.dongNgay && <p className="mt-0.5 text-[12px] font-semibold text-ink-muted">{q.dongNgay}</p>}
                        {q.huongDanMa && (
                          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-strong">
                            <span className="font-semibold">Mã của em:</span> {q.huongDanMa}
                          </p>
                        )}
                        {q.huongDanViet && (
                          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-strong">{q.huongDanViet}</p>
                        )}
                      </div>
                    )}
                    <p className="whitespace-pre-line text-[14.5px] font-medium leading-relaxed text-ink-strong">
                      {q.noiDung}
                    </p>
                  </div>
                </div>

                {coLuaChon && (
                  <div className="flex flex-col gap-2 sm:pl-[3.6rem]" role="group" aria-label={`Lựa chọn cho câu ${q.so}`}>
                    {(q.luaChon ?? []).map(lc => {
                      const daChon = tl.chon.includes(lc);
                      return (
                        <label
                          key={lc}
                          className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-[13.5px] leading-relaxed transition ${
                            daChon
                              ? 'border-accent bg-accent-soft text-ink-strong'
                              : 'border-line bg-surface text-ink hover:border-accent/50'
                          } ${quaHan ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                        >
                          <input
                            type={q.chonNhieu ? 'checkbox' : 'radio'}
                            name={`tra-loi-${phieu.id}-cau-${q.so}`}
                            className="mt-0.5 h-4 w-4 shrink-0 accent-[#0f766e]"
                            checked={daChon}
                            disabled={quaHan}
                            onChange={() => datChon(q.so, lc, Boolean(q.chonNhieu))}
                          />
                          <span>{lc}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {!q.chiChon && (
                  <div className="space-y-1.5 sm:pl-[3.6rem]">
                    <textarea
                      className="field-input"
                      rows={soDongNhap(q)}
                      value={tl.text}
                      disabled={quaHan}
                      onChange={e => datText(q.so, e.target.value)}
                      placeholder={laNhatKy ? 'Viết nhật kí phản tư của em…' : 'Viết câu trả lời của em…'}
                      aria-label={`Trả lời câu ${q.so}`}
                    />
                    {laNhatKy && q.loiKet && <p className="text-[12px] italic leading-relaxed text-ink-muted">{q.loiKet}</p>}
                  </div>
                )}
              </section>
              {hienNguLieu && phieu.nguLieu && <KhoiNguLieu nguLieu={phieu.nguLieu} />}
            </Fragment>
          );
        })}

        {buoi && phieu.loiKet && (
          <p className="rounded-xl border-l-4 border-accent bg-surface/95 px-4 py-3 text-[13.5px] font-medium italic leading-relaxed text-ink-strong shadow-card">
            {phieu.loiKet}
          </p>
        )}

        {/* 4-5. Lưu nháp / Nộp bài / Tải phiếu PDF */}
        <footer className="card space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px]">
            <span className="font-semibold text-ink-strong">
              {trangThaiLuu === 'nop'
                ? `Bài đã nộp${luuLuc ? ` lúc ${dinhDangLuc(luuLuc)}` : ''}`
                : trangThaiLuu === 'nhap'
                  ? `Bản nháp đã lưu${luuLuc ? ` lúc ${dinhDangLuc(luuLuc)}` : ''}`
                  : 'Em chưa lưu bài này lần nào'}
            </span>
            {daSua && !quaHan && <span className="font-semibold text-warning">Có thay đổi chưa lưu</span>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-ghost min-h-[42px] px-4 py-2 text-[13.5px]"
              disabled={Boolean(dangGui) || quaHan}
              onClick={() => void luu('nhap')}
            >
              {dangGui === 'nhap' ? 'Đang lưu…' : 'Lưu nháp'}
            </button>
            <button
              type="button"
              className="btn-primary min-h-[42px] px-5 py-2 text-[13.5px]"
              disabled={Boolean(dangGui) || quaHan}
              onClick={() => void luu('nop')}
            >
              {dangGui === 'nop' ? 'Đang nộp…' : 'Nộp bài'}
            </button>
            {phieu.pdf && (
              <a
                href={duongDanTinh(phieu.pdf)}
                download
                target="_blank"
                rel="noreferrer"
                className="btn-ghost min-h-[42px] px-4 py-2 text-[13.5px] sm:ml-auto"
              >
                ⬇ Tải phiếu PDF
              </a>
            )}
          </div>
          {thongBao && (
            <p
              role={thongBao.thanhCong ? 'status' : 'alert'}
              className={`rounded-lg px-3.5 py-2.5 text-[13px] font-medium ${
                thongBao.thanhCong
                  ? 'border border-success/30 bg-success-soft text-ink-strong'
                  : 'border border-danger/30 bg-danger-soft text-ink-strong'
              }`}
            >
              {thongBao.noiDung}
            </p>
          )}
          <p className="text-[12px] leading-relaxed text-ink-muted">
            “Lưu nháp” để cất bài đang viết dở; “Nộp bài” để báo giáo viên em đã làm xong. Bài được lưu theo mã học sinh
            của em, không lưu họ tên. Hạn nộp bài mới: hết ngày 09/01/2027.
          </p>
        </footer>
      </article>
    </>
  );
}

// ---------------------------------------------------------------------
//  Lời mở đầu bộ Đối thoại với cổ tích (chỉ đọc, không có ô nộp bài)
// ---------------------------------------------------------------------

function LoiMoDauChiTiet({ loiMoDau, onQuayLai }: { loiMoDau: LoiMoDauHocLieu; onQuayLai: () => void }): JSX.Element {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <button type="button" className="btn-ghost min-h-[38px] px-3 py-1.5 text-[13px]" onClick={onQuayLai}>
          ← Đối thoại với cổ tích
        </button>
        <span className="rounded-full bg-surface/90 px-3 py-1 text-[11.5px] font-semibold text-ink-muted">Lời mở đầu</span>
      </div>

      <article className="card space-y-4">
        <h1 className="font-display text-[24px] font-bold leading-tight text-ink-strong">{loiMoDau.tieuDe}</h1>

        <div className="space-y-3 text-[14.5px] leading-relaxed text-ink">
          {(loiMoDau.noiDung ?? []).map((doan, i) => (
            <p key={i} className="whitespace-pre-line">
              {doan}
            </p>
          ))}
        </div>

        {loiMoDau.cachDung && (
          <section className="rounded-xl border border-line bg-canvas/70 p-4">
            {loiMoDau.cachDung.tieuDe && (
              <h2 className="font-display text-[15.5px] font-bold text-ink-strong">{loiMoDau.cachDung.tieuDe}</h2>
            )}
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13.5px] leading-relaxed text-ink">
              {(loiMoDau.cachDung.noiDung ?? []).map((muc, i) => (
                <li key={i}>{muc}</li>
              ))}
            </ol>
          </section>
        )}

        {loiMoDau.cauHoiDinhHuong && (
          <section className="rounded-xl border border-accent/30 bg-accent-soft p-4">
            {loiMoDau.cauHoiDinhHuong.tieuDe && (
              <h2 className="font-display text-[15.5px] font-bold text-ink-strong">{loiMoDau.cauHoiDinhHuong.tieuDe}</h2>
            )}
            <p className="mt-1 text-[12px] font-medium text-ink-muted">
              Bốn câu hỏi này chỉ để em đọc và tự hỏi mình — không cần viết vào ô nộp bài.
            </p>
            <ol className="mt-3 space-y-2.5">
              {(loiMoDau.cauHoiDinhHuong.cauHoi ?? []).map(c => (
                <li key={c.so} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-ink-strong">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-[12px] font-bold text-accent">
                    {c.so}
                  </span>
                  <span>{c.noiDung}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {loiMoDau.loiKet && (
          <p className="rounded-xl border-l-4 border-accent bg-accent-soft/60 px-4 py-3 text-[13.5px] font-medium italic leading-relaxed text-ink-strong">
            {loiMoDau.loiKet}
          </p>
        )}

        {loiMoDau.pdf && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <a
              href={duongDanTinh(loiMoDau.pdf)}
              download
              target="_blank"
              rel="noreferrer"
              className="btn-ghost min-h-[42px] px-4 py-2 text-[13.5px]"
            >
              ⬇ Tải phiếu PDF
            </a>
          </div>
        )}
      </article>
    </>
  );
}

// ---------------------------------------------------------------------
//  Khung chính: tổng quan 3 bộ → danh sách → phiếu
// ---------------------------------------------------------------------

function luuDinhDanhPhongTranh(hocSinh: PhienNguoiDung['student']): void {
  if (!hocSinh?.classId) return;
  try {
    window.localStorage.setItem(
      KHOA_DINH_DANH_HS,
      JSON.stringify({
        classId: hocSinh.classId,
        ma: hocSinh.ma,
        lop: hocSinh.lop,
        lopMa: hocSinh.lopMa ?? '',
        truong: hocSinh.truong ?? ''
      })
    );
  } catch {
    // Trình duyệt chặn localStorage: trang 3D sẽ tự hỏi lớp + mã khi gửi bài.
  }
}

function ThePhongTranh3D({ hocSinh }: { hocSinh: PhienNguoiDung['student'] }): JSX.Element {
  return (
    <section className="card mb-4 border-accent/40" aria-labelledby="phong-tranh-3d-tieu-de">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex shrink-0 -space-x-3 self-start sm:self-center" aria-hidden="true">
          {['monalisa', 'kiss', 'starry'].map((key, i) => (
            <img
              key={key}
              src={`/phong-tranh-3d/assets/img/${key}-thumb.webp`}
              alt=""
              loading="lazy"
              decoding="async"
              className={`h-16 w-16 rounded-xl border-2 border-surface object-cover shadow-pop sm:h-[72px] sm:w-[72px] ${
                i === 1 ? 'translate-y-1.5' : ''
              }`}
            />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wide text-accent">Phòng tranh 3D · 18 kiệt tác hội hoạ</p>
          <h2
            id="phong-tranh-3d-tieu-de"
            className="mt-0.5 font-display text-[17px] font-bold leading-snug text-ink-strong"
          >
            Em nghĩ gì về tranh danh hoạ?
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-ink">
            Tham quan phòng tranh 3D: đi lại trong phòng, mở từng tranh và viết cảm nhận. Bài được lưu theo mã học sinh.
            Hạn nộp bài mới: hết ngày 09/01/2027.
          </p>
        </div>
        <a
          href={DUONG_DAN_PHONG_TRANH_3D}
          target="_blank"
          rel="noopener"
          onClick={() => luuDinhDanhPhongTranh(hocSinh)}
          className="btn-primary min-h-[42px] shrink-0 self-start px-4 py-2 text-[13.5px] sm:self-center"
        >
          Vào phòng tranh 3D ↗
        </a>
      </div>
    </section>
  );
}

export default function HocLieuNhatKy({ onLoggedOut, hocSinh }: Props): JSX.Element {
  const [duLieu, setDuLieu] = useState<DuLieuHocLieuNhatKy | null>(null);
  const [dangTai, setDangTai] = useState(true);
  const [loi, setLoi] = useState<string | null>(null);
  const [boDangMo, setBoDangMo] = useState<BoKey | null>(null);
  const [phieuId, setPhieuId] = useState<string | null>(null);
  const [moLoiMoDau, setMoLoiMoDau] = useState(false);

  const tai = useCallback(async (): Promise<void> => {
    setDangTai(true);
    setLoi(null);
    try {
      const kq = await hocLieuNhatKyApi.get();
      setDuLieu(kq);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        onLoggedOut();
        return;
      }
      setLoi(e instanceof ApiError ? e.message : 'Không tải được Học liệu Nhật ký. Em kiểm tra mạng rồi thử lại nhé.');
    } finally {
      setDangTai(false);
    }
  }, [onLoggedOut]);

  useEffect(() => {
    void tai();
  }, [tai]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [boDangMo, phieuId, moLoiMoDau]);

  const capNhatBaiLam = useCallback((idHocLieu: string, baiLamMoi: BaiLamHocLieuNhatKy[]): void => {
    setDuLieu(prev =>
      prev ? { ...prev, baiLam: [...prev.baiLam.filter(r => r.idHocLieu !== idHocLieu), ...baiLamMoi] } : prev
    );
  }, []);

  if (dangTai && !duLieu) {
    return (
      <p className="text-sm font-medium text-white/85" role="status">
        Đang tải Học liệu Nhật ký…
      </p>
    );
  }

  if (!duLieu) {
    return (
      <div className="card space-y-3 text-center">
        <p role="alert" className="text-sm text-ink-strong">
          {loi ?? 'Không tải được Học liệu Nhật ký.'}
        </p>
        <button type="button" className="btn-primary min-h-[40px] px-4 py-2 text-[13px]" onClick={() => void tai()}>
          Thử lại
        </button>
      </div>
    );
  }

  // --- Chi tiết phiếu ---
  if (boDangMo && phieuId) {
    const phieu = layPhieu(duLieu, boDangMo, phieuId);
    if (phieu) {
      return (
        <PhieuChiTiet
          key={phieu.id}
          phieu={phieu}
          bo={boDangMo}
          baiLam={duLieu.baiLam.filter(r => r.idHocLieu === phieu.id)}
          quaHan={duLieu.quaHan}
          thongBaoHan={duLieu.thongBaoHan}
          onDaLuu={capNhatBaiLam}
          onQuayLai={() => setPhieuId(null)}
        />
      );
    }
  }

  // --- Lời mở đầu ---
  if (boDangMo === 'doi-thoai-co-tich' && moLoiMoDau) {
    return <LoiMoDauChiTiet loiMoDau={duLieu['doi-thoai-loi-mo-dau']} onQuayLai={() => setMoLoiMoDau(false)} />;
  }

  // --- Danh sách phiếu của một bộ ---
  if (boDangMo) {
    const ds = dsPhieuCuaBo(duLieu, boDangMo);
    const info = TEN_BO[boDangMo];
    const tk = thongKeBo(duLieu, boDangMo);

    const thePhieu = (p: Phieu): JSX.Element => {
      const tt = tomTatPhieu(duLieu, p.id);
      const anh = anhDaiDien(p);
      return (
        <li key={p.id} className="card flex flex-col p-0">
          <button type="button" className="text-left" onClick={() => setPhieuId(p.id)} aria-label={`Mở ${p.tieuDe}`}>
            {anh ? (
              <img
                src={duongDanTinh(anh)}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-40 w-full rounded-t-card bg-canvas object-cover object-top"
              />
            ) : (
              <div className="grid h-40 w-full place-items-center rounded-t-card bg-primary-soft text-3xl text-primary">
                {info.icon}
              </div>
            )}
            <div className="space-y-1 px-4 pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-accent">{nhanNho(p, boDangMo)}</p>
              <h3 className="font-display text-[15px] font-bold leading-snug text-ink-strong">{p.tieuDe}</h3>
              {'chuDe' in p && p.chuDe && (
                <p className="text-[12.5px] leading-relaxed text-ink-muted">
                  {boDangMo === '32-tram' ? `Chủ đề: ${p.chuDe}` : p.chuDe}
                </p>
              )}
              {(tt.trangThai || tt.diemMuc !== null) && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {tt.trangThai === 'nop' && (
                    <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-bold text-success">Đã nộp</span>
                  )}
                  {tt.trangThai === 'nhap' && (
                    <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-bold text-warning">Bản nháp</span>
                  )}
                  <span className="text-[11.5px] text-ink-muted">{tt.soCau} câu đã làm</span>
                  {tt.diemMuc !== null && (
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary">
                      GV chấm mức {tt.diemMuc}
                    </span>
                  )}
                </div>
              )}
            </div>
          </button>
          <div className="mt-auto p-4 pt-3">
            <button
              type="button"
              className="btn-primary min-h-[38px] w-full px-3 py-1.5 text-[13px]"
              onClick={() => setPhieuId(p.id)}
            >
              {tt.trangThai === 'nop' ? 'Xem lại bài đã nộp' : tt.trangThai === 'nhap' ? 'Làm tiếp bản nháp' : 'Làm phiếu'}
            </button>
          </div>
        </li>
      );
    };

    return (
      <>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="btn-ghost min-h-[38px] px-3 py-1.5 text-[13px]"
            onClick={() => {
              setBoDangMo(null);
              setPhieuId(null);
              setMoLoiMoDau(false);
            }}
          >
            ← Học liệu nhật ký
          </button>
          <span className="text-[12px] font-medium text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
            Đã làm {tk.daLam}/{tk.tong} phiếu · Đã nộp {tk.daNop}
          </span>
        </div>

        <h2 className="font-display text-[20px] font-bold leading-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
          {info.ten}
        </h2>
        <p className="mb-4 mt-1 text-[13px] font-medium leading-relaxed text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
          {info.moTa}
        </p>

        {duLieu.quaHan && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-warning/40 bg-warning-soft px-4 py-3 text-[13px] font-medium text-ink-strong"
          >
            {duLieu.thongBaoHan || 'Đã hết hạn nộp bài. Em vẫn xem lại được bài đã lưu nhưng không lưu hay nộp mới được nữa.'}
          </p>
        )}

        {boDangMo === 'doi-thoai-co-tich' && duLieu['doi-thoai-loi-mo-dau'] && (
          <button
            type="button"
            className="card mb-4 flex w-full items-start gap-4 text-left"
            onClick={() => setMoLoiMoDau(true)}
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent-soft text-2xl text-accent" aria-hidden>
              ✦
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-accent">Đọc trước · Lời mở đầu</span>
              <span className="mt-0.5 block font-display text-[16px] font-bold text-ink-strong">
                {duLieu['doi-thoai-loi-mo-dau'].tieuDe}
              </span>
              <span className="mt-1 block text-[13px] leading-relaxed text-ink-muted">
                Vì sao mỗi thế hệ lại kể lại cổ tích · Cách dùng phiếu · Bốn câu hỏi định hướng (chỉ để đọc, không cần nộp).
              </span>
            </span>
            <span className="hidden shrink-0 self-center rounded-lg bg-primary px-3 py-1.5 text-[12.5px] font-semibold text-white sm:inline">
              Đọc lời mở đầu →
            </span>
          </button>
        )}

        {boDangMo === 'buoi' ? (
          [5, 6].map(khoi => {
            const dsKhoi = (ds as PhieuBuoi[]).filter(b => b.buoi === khoi);
            return (
              <section key={khoi} className="mb-6">
                <h3 className="mb-2.5 font-display text-[15.5px] font-bold text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.85)]">
                  Buổi {khoi} · {khoi === 5 ? 'Bàn tròn' : 'Đọc sâu'}{' '}
                  <span className="text-[12px] font-medium text-white/75">({dsKhoi.length} phiếu)</span>
                </h3>
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{dsKhoi.map(thePhieu)}</ul>
              </section>
            );
          })
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{ds.map(thePhieu)}</ul>
        )}
      </>
    );
  }

  // --- Tổng quan 3 bộ ---
  const tongSoPhieu = duLieu['32-tram'].length + duLieu['doi-thoai-co-tich'].length + duLieu.buoi.length;
  const tongDaLam = THU_TU_BO.reduce((s, bo) => s + thongKeBo(duLieu, bo).daLam, 0);

  return (
    <>
      {duLieu.quaHan && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-warning/40 bg-warning-soft px-4 py-3 text-[13px] font-medium text-ink-strong"
        >
          {duLieu.thongBaoHan || 'Đã hết hạn nộp bài. Hệ thống không nhận lưu hay nộp bài mới nữa.'}
        </p>
      )}

      <p className="mb-4 text-[13px] font-medium leading-relaxed text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
        Học liệu Nhật ký gồm 3 bộ: 32 trạm nghị luận xã hội, Đối thoại với cổ tích và 13 phiếu học tập Buổi 5–6. Em viết
        câu trả lời vào từng ô rồi bấm “Lưu nháp” hoặc “Nộp bài”; lần sau mở lại, bài đã lưu sẽ hiện sẵn. Bài được lưu
        theo mã học sinh của em, không lưu họ tên.
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2 text-[12px] font-medium text-white/85">
        <span className="rounded-full bg-surface/90 px-3 py-1 font-semibold text-ink-strong">
          Đã làm {tongDaLam}/{tongSoPhieu} phiếu
        </span>
        <span className="rounded-full bg-surface/90 px-3 py-1 text-ink-muted">Hạn nộp bài mới: hết ngày 09/01/2027</span>
      </div>

      <ThePhongTranh3D hocSinh={hocSinh} />

      <div className="grid gap-4 md:grid-cols-3">
        {THU_TU_BO.map(bo => {
          const info = TEN_BO[bo];
          const tk = thongKeBo(duLieu, bo);
          const phanTram = tk.tong > 0 ? Math.round((tk.daLam / tk.tong) * 100) : 0;
          return (
            <section key={bo} className="card flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary text-[15px] font-bold text-white"
                  aria-hidden
                >
                  {info.icon}
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-[16px] font-bold leading-snug text-ink-strong">{info.ten}</h2>
                  {bo === 'doi-thoai-co-tich' && (
                    <p className="mt-0.5 text-[12px] font-semibold text-accent">Kèm Lời mở đầu + 4 câu hỏi định hướng</p>
                  )}
                </div>
              </div>
              <p className="text-[13px] leading-relaxed text-ink">{info.moTa}</p>
              <div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-canvas" aria-hidden>
                  <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${phanTram}%` }} />
                </div>
                <p className="mt-1.5 text-[12px] text-ink-muted">
                  Đã làm <strong className="text-ink-strong">{tk.daLam}</strong>/{tk.tong} phiếu · Đã nộp{' '}
                  <strong className="text-ink-strong">{tk.daNop}</strong>
                </p>
              </div>
              <button
                type="button"
                className="btn-primary mt-auto min-h-[40px] w-full px-4 py-2 text-[13.5px]"
                onClick={() => {
                  setBoDangMo(bo);
                  setPhieuId(null);
                  setMoLoiMoDau(false);
                }}
              >
                Mở bộ · {tk.tong} phiếu →
              </button>
            </section>
          );
        })}
      </div>
    </>
  );
}
