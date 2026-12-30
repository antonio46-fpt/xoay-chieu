/**
 * Quản trị — Hành trình của từng em (nhật kí + phòng tranh + trạm tranh biện
 * + Học liệu Nhật ký) và xuất file CSV chấm rubric (lọc lớp + ngày).
 *
 * Gõ mã học sinh để xem toàn bộ bài theo thứ tự thời gian; phần đổi ý được tô màu.
 * Bài Học liệu Nhật ký (32 trạm, Đối thoại cổ tích, phiếu Buổi 5–6) có ô chấm
 * mức 1–3 và nhận xét của giáo viên.
 * Xuất CSV có BOM UTF-8 để mở thẳng bằng Excel, giữ tiếng Việt có dấu.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError, type PhienNguoiDung } from '../../api/client';
import AdminShell from './AdminShell';

type Lop = { id: string; ma: string; ten: string; truong: string; so_hs: number };
type HocSinh = { studentId: string; ma: string; lop: string; lopMa: string; truong: string; classId: string };
type CauHoi = { khoa: string; nhan: string; giaTri: string };
type ChamHocLieu = {
  studentId: string;
  idHocLieu: string;
  trangThai: 'nhap' | 'nop';
  soCauDaTraLoi: number;
  tongSoCau: number;
  diemMuc: number | null;
  diemMucNhan: string;
  nhanXetGv: string;
};
type LoaiItem = 'nhat-ki' | 'phong-tranh' | 'tram-tranh-bien' | 'hoc-lieu';
type Item = {
  id: string;
  loai: LoaiItem;
  nhanLoai: string;
  thoiGian: string;
  maHocSinh: string;
  lop: string;
  truong: string;
  tieuDe: string;
  phuDe: string;
  doiY: boolean;
  mucGoiY: number;
  mucGoiYNhan: string;
  goiYDaMoNhan: string;
  cauHoiTraLoi: CauHoi[];
  chamHocLieu?: ChamHocLieu;
};
type KetQua = { hocSinh: HocSinh[]; items: Item[] };

function dinhDangNgay(iso: string): string {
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

function mauLoai(loai: Item['loai']): string {
  if (loai === 'phong-tranh') return '#2f6db5';
  if (loai === 'tram-tranh-bien') return '#13807f';
  if (loai === 'hoc-lieu') return '#6b4fa3';
  return '#8a5a2b';
}

/** Ô chấm mức 1–3 + nhận xét cho một bài Học liệu Nhật ký. */
function ChamHocLieuBox({
  cham,
  coQuyenCham,
  onLuu
}: {
  cham: ChamHocLieu;
  coQuyenCham: boolean;
  onLuu: (diemMuc: number | null, nhanXet: string) => Promise<void>;
}): JSX.Element {
  const [diemMuc, setDiemMuc] = useState<string>(cham.diemMuc === null ? '' : String(cham.diemMuc));
  const [nhanXet, setNhanXet] = useState(cham.nhanXetGv);
  const [dangLuu, setDangLuu] = useState(false);
  const [thongBao, setThongBao] = useState<string | null>(null);
  const [loi, setLoi] = useState<string | null>(null);

  useEffect(() => {
    setDiemMuc(cham.diemMuc === null ? '' : String(cham.diemMuc));
    setNhanXet(cham.nhanXetGv);
  }, [cham.diemMuc, cham.nhanXetGv]);

  if (!coQuyenCham) {
    return (
      <div className="mt-3 rounded-xl border border-line bg-white/70 p-3 text-[12.5px] leading-relaxed text-ink">
        <span className="font-semibold text-ink-strong">Chấm của giáo viên:</span> {cham.diemMucNhan}
        {cham.nhanXetGv ? ` — ${cham.nhanXetGv}` : ''}
      </div>
    );
  }

  const gocId = `cham-${cham.studentId}-${cham.idHocLieu}`;

  async function luu(): Promise<void> {
    if (dangLuu) return;
    setDangLuu(true);
    setLoi(null);
    setThongBao(null);
    try {
      await onLuu(diemMuc === '' ? null : Number(diemMuc), nhanXet);
      setThongBao('Đã lưu chấm.');
    } catch (e) {
      setLoi(e instanceof ApiError ? e.message : 'Không lưu được điểm chấm. Thử lại nhé.');
    } finally {
      setDangLuu(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-accent/30 bg-accent-soft/60 p-3">
      <p className="text-[11.5px] font-bold uppercase tracking-wide text-accent">Giáo viên chấm bài học liệu</p>
      <div className="mt-2 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor={`${gocId}-muc`} className="mb-1 block text-[11.5px] font-semibold text-ink-strong">
            Mức
          </label>
          <select
            id={`${gocId}-muc`}
            className="field-input min-w-[190px] py-1.5 text-[13px]"
            value={diemMuc}
            onChange={e => {
              setDiemMuc(e.target.value);
              setThongBao(null);
            }}
          >
            <option value="">Chưa chấm</option>
            <option value="1">Mức 1 — cần cố gắng thêm</option>
            <option value="2">Mức 2 — đạt yêu cầu</option>
            <option value="3">Mức 3 — vượt yêu cầu</option>
          </select>
        </div>
        <div className="min-w-[240px] flex-1">
          <label htmlFor={`${gocId}-nx`} className="mb-1 block text-[11.5px] font-semibold text-ink-strong">
            Nhận xét cho học sinh
          </label>
          <textarea
            id={`${gocId}-nx`}
            className="field-input py-1.5 text-[13px]"
            rows={2}
            value={nhanXet}
            placeholder="Nhận xét ngắn, cụ thể (không bắt buộc)…"
            onChange={e => {
              setNhanXet(e.target.value);
              setThongBao(null);
            }}
          />
        </div>
        <button
          type="button"
          className="btn-primary min-h-[38px] px-4 py-1.5 text-[13px]"
          disabled={dangLuu}
          onClick={() => void luu()}
        >
          {dangLuu ? 'Đang lưu…' : 'Lưu chấm'}
        </button>
      </div>
      {thongBao && (
        <p role="status" className="mt-2 text-[12px] font-semibold text-success">
          {thongBao}
        </p>
      )}
      {loi && (
        <p role="alert" className="mt-2 text-[12px] font-semibold text-danger">
          {loi}
        </p>
      )}
    </div>
  );
}

export default function AdminHanhTrinh({ phien }: { phien: PhienNguoiDung }): JSX.Element {
  const [dsLop, setDsLop] = useState<Lop[]>([]);
  const [ma, setMa] = useState('');
  const [locLop, setLocLop] = useState('');
  const [ketQua, setKetQua] = useState<KetQua | null>(null);
  const [daTim, setDaTim] = useState(false);
  const [dangTai, setDangTai] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  const [xuatLop, setXuatLop] = useState('');
  const [xuatTu, setXuatTu] = useState('');
  const [xuatDen, setXuatDen] = useState('');
  const [xuatLoai, setXuatLoai] = useState<'all' | 'nhat-ki' | 'phong-tranh' | 'tram-tranh-bien' | 'hoc-lieu'>('all');

  const coQuyenCham = phien.user.role === 'admin' || phien.user.role === 'super_admin';

  const chamBai = useCallback(
    async (studentId: string, idHocLieu: string, diemMuc: number | null, nhanXetGv: string): Promise<void> => {
      const kq = await api<{ ok: true; diemMuc: number | null; diemMucNhan: string; nhanXetGv: string }>(
        '/api/admin/hanh-trinh/cham-hoc-lieu',
        { method: 'POST', body: { studentId, idHocLieu, diemMuc, nhanXetGv } }
      );
      setKetQua(prev =>
        prev
          ? {
              ...prev,
              items: prev.items.map(it =>
                it.chamHocLieu && it.chamHocLieu.studentId === studentId && it.chamHocLieu.idHocLieu === idHocLieu
                  ? {
                      ...it,
                      chamHocLieu: {
                        ...it.chamHocLieu,
                        diemMuc: kq.diemMuc,
                        diemMucNhan: kq.diemMucNhan,
                        nhanXetGv: kq.nhanXetGv
                      }
                    }
                  : it
              )
            }
          : prev
      );
    },
    []
  );

  useEffect(() => {
    api<{ items: Lop[] }>('/api/admin/hanh-trinh/lop')
      .then(kq => setDsLop(kq.items))
      .catch(() => setDsLop([]));
  }, []);

  const tim = useCallback(async (): Promise<void> => {
    const maTim = ma.trim();
    if (maTim.length < 2) {
      setLoi('Nhập mã học sinh (ít nhất 2 ký tự), ví dụ HS01 hoặc mã em dùng ở Nhật kí.');
      return;
    }
    setDangTai(true);
    setLoi(null);
    setDaTim(true);
    try {
      const ts = new URLSearchParams({ ma: maTim });
      if (locLop) ts.set('classId', locLop);
      setKetQua(await api<KetQua>(`/api/admin/hanh-trinh?${ts.toString()}`));
    } catch (e) {
      setKetQua(null);
      setLoi(e instanceof ApiError ? e.message : 'Không tải được hành trình học sinh.');
    } finally {
      setDangTai(false);
    }
  }, [ma, locLop]);

  const duongXuat = useMemo(() => {
    const ts = new URLSearchParams();
    if (xuatLop) ts.set('classId', xuatLop);
    if (xuatTu) ts.set('from', xuatTu);
    if (xuatDen) ts.set('to', xuatDen);
    if (xuatLoai !== 'all') ts.set('loai', xuatLoai);
    // Đổi khi đổi cột/định dạng để không dùng bản CSV cũ trong bộ nhớ đệm CDN.
    ts.set('v', '2');
    return `/api/admin/hanh-trinh/xuat.csv?${ts.toString()}`;
  }, [xuatLop, xuatTu, xuatDen, xuatLoai]);

  const cacEm = ketQua?.hocSinh ?? [];
  const items = ketQua?.items ?? [];
  const soDoiY = items.filter(it => it.doiY).length;

  return (
    <AdminShell
      phien={phien}
      tieuDe="Hành trình học sinh"
      phuDe="Nhật kí · Phòng tranh · Trạm tranh biện · Học liệu Nhật ký — gõ mã học sinh để xem toàn bộ hành trình"
      dangChon="hanh-trinh"
    >
      <section className="card mb-4">
        <h2 className="mb-1 font-display text-[15px] font-bold text-ink-strong">Tìm hành trình của một em</h2>
        <p className="mb-3 text-[12.5px] leading-relaxed text-ink-muted">
          Gõ mã học sinh (như khi vào Nhật kí). Nếu mã trùng ở nhiều lớp, chọn lớp để xem đúng em. Hệ thống không lưu họ
          tên.
        </p>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={ev => {
            ev.preventDefault();
            void tim();
          }}
        >
          <div className="min-w-[200px] flex-1">
            <label htmlFor="ma-hanh-trinh" className="mb-1 block text-[12px] font-semibold text-ink-strong">
              Mã học sinh
            </label>
            <input
              id="ma-hanh-trinh"
              className="field-input"
              value={ma}
              placeholder="Ví dụ: HS01"
              onChange={e => setMa(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="lop-hanh-trinh" className="mb-1 block text-[12px] font-semibold text-ink-strong">
              Lớp (không bắt buộc)
            </label>
            <select
              id="lop-hanh-trinh"
              className="field-input"
              value={locLop}
              onChange={e => setLocLop(e.target.value)}
            >
              <option value="">Tất cả lớp</option>
              {dsLop.map(l => (
                <option key={l.id} value={l.id}>
                  {l.truong} · {l.ten}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary min-h-[40px] px-5 py-2 text-[13px]" disabled={dangTai}>
            {dangTai ? 'Đang tìm…' : 'Xem hành trình'}
          </button>
        </form>
      </section>

      <section className="card mb-4">
        <h2 className="mb-1 font-display text-[15px] font-bold text-ink-strong">
          Xuất file chấm rubric (CSV mở bằng Excel)
        </h2>
        <p className="mb-3 text-[12.5px] leading-relaxed text-ink-muted">
          Lọc theo lớp và ngày. Mỗi dòng là một bài, mỗi thông tin là một cột, giữ tiếng Việt có dấu; có mã học sinh,
          lớp và mức thẻ gợi ý đã mở; không có họ tên.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="xuat-lop" className="mb-1 block text-[12px] font-semibold text-ink-strong">
              Lớp
            </label>
            <select id="xuat-lop" className="field-input" value={xuatLop} onChange={e => setXuatLop(e.target.value)}>
              <option value="">Tất cả lớp</option>
              {dsLop.map(l => (
                <option key={l.id} value={l.id}>
                  {l.truong} · {l.ten} ({l.so_hs} HS)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="xuat-tu" className="mb-1 block text-[12px] font-semibold text-ink-strong">
              Từ ngày
            </label>
            <input id="xuat-tu" type="date" className="field-input" value={xuatTu} onChange={e => setXuatTu(e.target.value)} />
          </div>
          <div>
            <label htmlFor="xuat-den" className="mb-1 block text-[12px] font-semibold text-ink-strong">
              Đến ngày
            </label>
            <input
              id="xuat-den"
              type="date"
              className="field-input"
              value={xuatDen}
              onChange={e => setXuatDen(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="xuat-loai" className="mb-1 block text-[12px] font-semibold text-ink-strong">
              Loại bài
            </label>
            <select
              id="xuat-loai"
              className="field-input"
              value={xuatLoai}
              onChange={e => setXuatLoai(e.target.value as typeof xuatLoai)}
            >
              <option value="all">Tất cả (nhật kí + phòng tranh + tranh biện + học liệu)</option>
              <option value="nhat-ki">Nhật kí 4 tuần</option>
              <option value="phong-tranh">Phòng tranh</option>
              <option value="tram-tranh-bien">Trạm tranh biện + phiếu Thẻ trạm</option>
              <option value="hoc-lieu">Học liệu Nhật ký (32 trạm + Đối thoại + Buổi 5–6)</option>
            </select>
          </div>
          <a href={duongXuat} className="btn-ghost min-h-[40px] px-4 py-2 text-[13px]" download>
            ⬇ Tải CSV
          </a>
        </div>
      </section>

      {loi && (
        <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm">
          {loi}
        </p>
      )}

      {dangTai && <div className="card text-center text-sm text-ink-muted">Đang tải hành trình…</div>}

      {!dangTai && daTim && ketQua && cacEm.length === 0 && (
        <div className="card text-center">
          <p className="text-[14px] font-semibold text-ink">Không tìm thấy học sinh có mã này.</p>
          <p className="mt-1 text-[12.5px] text-ink-muted">Kiểm tra lại mã hoặc chọn lớp khác.</p>
        </div>
      )}

      {!dangTai && ketQua && cacEm.length > 0 && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {cacEm.map(h => (
              <span
                key={h.studentId}
                className="rounded-full border border-line bg-surface px-3 py-1 text-[12.5px] font-semibold text-ink-strong"
              >
                {h.ma} · {h.lop}
                {h.truong ? ` · ${h.truong}` : ''}
              </span>
            ))}
            <span className="text-[12px] text-ink-muted">
              {items.length} bài · {soDoiY} phần đổi ý
            </span>
          </div>

          {cacEm.length > 1 && !locLop && (
            <p className="mb-3 rounded-lg border border-line bg-canvas/70 px-4 py-2.5 text-[12.5px] text-ink">
              Mã <strong>{ma.trim().toUpperCase()}</strong> có ở nhiều lớp. Các bài bên dưới gộp từ các em đó — chọn lớp
              ở trên rồi bấm “Xem hành trình” để lọc riêng một em.
            </p>
          )}

          {items.length === 0 ? (
            <div className="card text-center">
              <p className="text-[14px] font-semibold text-ink">Em này chưa có bài nào được lưu.</p>
            </div>
          ) : (
            <ol className="space-y-3">
              {items.map(it => (
                <li
                  key={it.id}
                  className="card"
                  style={
                    it.doiY
                      ? { borderLeft: '5px solid #ea7333', background: '#fff7e3' }
                      : { borderLeft: `5px solid ${mauLoai(it.loai)}` }
                  }
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                      style={{ background: mauLoai(it.loai) }}
                    >
                      {it.nhanLoai}
                    </span>
                    {it.doiY && (
                      <span className="rounded-full bg-[#ea7333] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        ĐỔI Ý
                      </span>
                    )}
                    {it.chamHocLieu && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          it.chamHocLieu.trangThai === 'nop'
                            ? 'bg-success-soft text-success'
                            : 'bg-warning-soft text-warning'
                        }`}
                      >
                        {it.chamHocLieu.trangThai === 'nop' ? 'ĐÃ NỘP' : 'BẢN NHÁP'}
                      </span>
                    )}
                    {it.chamHocLieu && it.chamHocLieu.diemMuc !== null && (
                      <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary">
                        {it.chamHocLieu.diemMucNhan}
                      </span>
                    )}
                    {it.mucGoiY > 0 && (
                      <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                        {it.mucGoiYNhan}
                      </span>
                    )}
                    <span className="ml-auto text-[12px] text-ink-muted">{dinhDangNgay(it.thoiGian)}</span>
                  </div>
                  <h3 className="mt-2 font-display text-[16px] font-bold text-ink-strong">{it.tieuDe}</h3>
                  <p className="text-[12px] text-ink-muted">{it.phuDe}</p>

                  {it.cauHoiTraLoi.length > 0 && (
                    <dl className="mt-3 space-y-2">
                      {it.cauHoiTraLoi.map(c => (
                        <div key={c.khoa} className="rounded-xl bg-white/70 p-3">
                          <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">{c.nhan}</dt>
                          <dd className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-strong">
                            {c.giaTri}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {it.chamHocLieu && (
                    <ChamHocLieuBox
                      cham={it.chamHocLieu}
                      coQuyenCham={coQuyenCham}
                      onLuu={(diemMuc, nhanXet) =>
                        chamBai(it.chamHocLieu!.studentId, it.chamHocLieu!.idHocLieu, diemMuc, nhanXet)
                      }
                    />
                  )}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </AdminShell>
  );
}
