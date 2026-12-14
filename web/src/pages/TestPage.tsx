/**
 * Module Test — học sinh làm bài trắc nghiệm và thấy kết quả ngay sau khi nộp.
 *
 * Đáp án đúng/giải thích không có trong dữ liệu tải về trước khi nộp; máy chủ
 * chấm điểm và trả chi tiết trong phản hồi nộp bài. Học sinh xác nhận Mã tự
 * tạo + Lớp trước khi bắt đầu (máy chủ kiểm tra lại khi nộp).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ApiError,
  authApi,
  baiTestApi,
  type BaiTest,
  type BaiTestTomTat,
  type KetQuaBaiTest,
  type PhienNguoiDung
} from '../api/client';
import { MUC_HOC_SINH } from '../lib/menu';
import AppShell from '../components/AppShell';

type Props = {
  phien: PhienNguoiDung;
  onNavigate: (key: string) => void;
  onLoggedOut: () => void;
};

type Buoc = 'danh-sach' | 'xac-nhan' | 'lam-bai' | 'ket-qua';

function dinhDangNgay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function TestPage({ phien, onNavigate, onLoggedOut }: Props): JSX.Element {
  const hocSinh = phien.student;
  const [danhSach, setDanhSach] = useState<BaiTestTomTat[] | null>(null);
  const [dangTai, setDangTai] = useState(true);
  const [loi, setLoi] = useState<string | null>(null);

  const [daChon, setDaChon] = useState<string | null>(null);
  const [baiDangLam, setBaiDangLam] = useState<BaiTest | null>(null);
  const [buoc, setBuoc] = useState<Buoc>('danh-sach');

  const [maNhap, setMaNhap] = useState(hocSinh?.ma ?? '');
  const [lopNhap, setLopNhap] = useState(hocSinh?.lopMa || hocSinh?.lop || '');
  const [loiNhap, setLoiNhap] = useState<string | null>(null);

  const [traLoi, setTraLoi] = useState<Record<string, string>>({});
  const [ketQua, setKetQua] = useState<KetQuaBaiTest | null>(null);
  const [dangNop, setDangNop] = useState(false);
  const [loiNop, setLoiNop] = useState<string | null>(null);
  const batDauLuc = useRef<number | null>(null);

  const xuLyLoi = useCallback(
    (e: unknown, macDinh: string): string => {
      if (e instanceof ApiError && e.status === 401) {
        onLoggedOut();
        return '';
      }
      return e instanceof ApiError ? e.message : macDinh;
    },
    [onLoggedOut]
  );

  const taiDanhSach = useCallback(async (): Promise<void> => {
    setDangTai(true);
    try {
      const kq = await baiTestApi.list();
      setDanhSach(kq.items);
    } catch (e) {
      const thongBao = xuLyLoi(e, 'Không tải được danh sách bài test.');
      if (thongBao) setLoi(thongBao);
    } finally {
      setDangTai(false);
    }
  }, [xuLyLoi]);

  useEffect(() => {
    void taiDanhSach();
  }, [taiDanhSach]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [buoc]);

  async function moBai(id: string): Promise<void> {
    setLoi(null);
    setDaChon(id);
    try {
      const bai = await baiTestApi.lay(id);
      setBaiDangLam(bai);
      setTraLoi({});
      setKetQua(null);
      setLoiNop(null);
      setLoiNhap(null);
      setMaNhap(hocSinh?.ma ?? '');
      setLopNhap(hocSinh?.lopMa || hocSinh?.lop || '');
      setBuoc('xac-nhan');
    } catch (e) {
      const thongBao = xuLyLoi(e, 'Không mở được bài test.');
      if (thongBao) setLoi(thongBao);
      void taiDanhSach();
    } finally {
      setDaChon(null);
    }
  }

  function batDauLam(): void {
    const maDung = (hocSinh?.ma ?? '').trim().toLowerCase();
    const lopMa = (hocSinh?.lopMa ?? '').trim().toLowerCase();
    const lopTen = (hocSinh?.lop ?? '').trim().toLowerCase();
    const ma = maNhap.trim().toLowerCase();
    const lop = lopNhap.trim().toLowerCase();

    if (!hocSinh) {
      setLoiNhap('Không xác định được tài khoản học sinh.');
      return;
    }
    if (!ma || ma !== maDung) {
      setLoiNhap('Mã tự tạo không khớp với tài khoản đang đăng nhập.');
      return;
    }
    if (!lop || (lop !== lopMa && lop !== lopTen)) {
      setLoiNhap('Lớp không khớp với lớp của tài khoản đang đăng nhập.');
      return;
    }

    setLoiNhap(null);
    setTraLoi({});
    setKetQua(null);
    setLoiNop(null);
    batDauLuc.current = Date.now();
    setBuoc('lam-bai');
  }

  const cauHoi = baiDangLam?.cauHoi ?? [];
  const soDaTraLoi = cauHoi.filter(q => Boolean(traLoi[q.id])).length;
  const conThieu = cauHoi.length - soDaTraLoi;

  const banDoCauHoi = useMemo(() => new Map(cauHoi.map(q => [q.id, q])), [cauHoi]);

  async function nopBai(): Promise<void> {
    if (!baiDangLam || dangNop) return;
    if (conThieu > 0) {
      setLoiNop(`Còn ${conThieu} câu chưa trả lời.`);
      return;
    }
    setLoiNop(null);
    setDangNop(true);
    try {
      const giay = batDauLuc.current ? Math.max(0, Math.round((Date.now() - batDauLuc.current) / 1000)) : undefined;
      const kq = await baiTestApi.nop(baiDangLam.id, {
        ma: maNhap.trim(),
        lop: lopNhap.trim(),
        traLoi,
        thoiGianLamGiay: giay
      });
      setKetQua(kq);
      setBuoc('ket-qua');
    } catch (e) {
      const thongBao = xuLyLoi(e, 'Chưa nộp được bài. Vui lòng thử lại.');
      if (thongBao) {
        const chiTiet = e instanceof ApiError && e.chiTiet.length > 0 ? ` (${e.chiTiet.join(', ')})` : '';
        setLoiNop(`${thongBao}${chiTiet}`);
      }
    } finally {
      setDangNop(false);
    }
  }

  function veDanhSach(): void {
    setBuoc('danh-sach');
    setBaiDangLam(null);
    setKetQua(null);
    setTraLoi({});
    setLoiNop(null);
    setLoiNhap(null);
    void taiDanhSach();
  }

  function lamLai(): void {
    setTraLoi({});
    setKetQua(null);
    setLoiNop(null);
    batDauLuc.current = null;
    setMaNhap(hocSinh?.ma ?? '');
    setLopNhap(hocSinh?.lopMa || hocSinh?.lop || '');
    setBuoc('xac-nhan');
  }

  return (
    <AppShell
      tieuDe="Bài Test"
      phuDe={hocSinh ? `${hocSinh.truong} · ${hocSinh.lop}` : undefined}
      ma={hocSinh?.ma ?? phien.user.username}
      lop={hocSinh?.lop ?? ''}
      cacMuc={MUC_HOC_SINH}
      dangChon="bai-test"
      thanhDuoi={{ dangChon: 'bai-test', onChon: onNavigate }}
      onChon={onNavigate}
      onDangXuat={() => {
        void authApi.logout().finally(onLoggedOut);
      }}
    >
      {loi && (
        <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-ink-strong">
          {loi}
        </p>
      )}

      {/* ---------------------------------------------------- Danh sách */}
      {buoc === 'danh-sach' && (
        <>
          <p className="mb-5 text-[13px] font-medium leading-relaxed text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
            Làm bài trắc nghiệm để tự kiểm tra điều em đã hiểu. Kết quả hiện ngay sau khi nộp; hệ thống chỉ ghi Mã tự
            tạo và Lớp, không ghi họ tên.
          </p>

          {dangTai && danhSach === null && (
            <p className="text-sm font-medium text-white/85" role="status">
              Đang tải danh sách bài test…
            </p>
          )}

          {!dangTai && danhSach !== null && danhSach.length === 0 && (
            <div className="card text-center text-sm text-ink-muted">Hiện chưa có bài test nào được mở.</div>
          )}

          {danhSach !== null && danhSach.length > 0 && (
            <ul className="space-y-3">
              {danhSach.map(bai => (
                <li key={bai.id} className="card">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-[16px] font-bold text-ink-strong">{bai.tieuDe}</h2>
                      {bai.moTa && <p className="mt-1 text-[13px] leading-relaxed text-ink">{bai.moTa}</p>}
                      <p className="mt-2 text-[12px] text-ink-muted">
                        {bai.soCau} câu
                        {bai.thoiGianPhut ? ` · gợi ý ${bai.thoiGianPhut} phút` : ''}
                        {bai.soLanLam > 0
                          ? ` · đã làm ${bai.soLanLam} lần, cao nhất ${bai.diemCaoNhat ?? '—'}/${bai.soCau}`
                          : ' · chưa làm lần nào'}
                        {bai.lanCuoiLuc ? ` · lần cuối ${dinhDangNgay(bai.lanCuoiLuc)}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-primary min-h-[40px] shrink-0 px-4 py-1.5 text-[13px]"
                      disabled={daChon === bai.id}
                      onClick={() => void moBai(bai.id)}
                    >
                      {daChon === bai.id ? 'Đang mở…' : bai.soLanLam > 0 ? 'Làm lại' : 'Bắt đầu làm bài'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {/* ------------------------------------------ Xác nhận mã và lớp */}
      {buoc === 'xac-nhan' && baiDangLam && (
        <div className="card max-w-xl space-y-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">Trước khi bắt đầu</p>
            <h2 className="mt-1 font-display text-[19px] font-bold text-ink-strong">{baiDangLam.tieuDe}</h2>
            {baiDangLam.moTa && <p className="mt-1 text-[13px] leading-relaxed text-ink">{baiDangLam.moTa}</p>}
            <p className="mt-2 text-[12.5px] text-ink-muted">
              {baiDangLam.cauHoi.length} câu trắc nghiệm
              {baiDangLam.thoiGianPhut ? ` · thời gian gợi ý ${baiDangLam.thoiGianPhut} phút` : ''}.
            </p>
          </div>

          <div>
            <label htmlFor="test-ma" className="mb-1.5 block text-[13px] font-semibold text-ink-strong">
              Mã tự tạo
            </label>
            <input
              id="test-ma"
              className="field-input font-mono"
              value={maNhap}
              onChange={e => setMaNhap(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </div>

          <div>
            <label htmlFor="test-lop" className="mb-1.5 block text-[13px] font-semibold text-ink-strong">
              Lớp
            </label>
            <input
              id="test-lop"
              className="field-input"
              value={lopNhap}
              onChange={e => setLopNhap(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              placeholder="Mã lớp, ví dụ 10A1"
            />
          </div>

          <p className="text-[12px] leading-relaxed text-ink-muted">
            Mã tự tạo và Lớp phải khớp với tài khoản đang đăng nhập; máy chủ kiểm tra lại khi em nộp bài.
          </p>

          {loiNhap && (
            <p role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-ink-strong">
              {loiNhap}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={batDauLam}>
              Bắt đầu làm bài
            </button>
            <button type="button" className="btn-ghost" onClick={veDanhSach}>
              ← Danh sách bài test
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------ Làm bài */}
      {buoc === 'lam-bai' && baiDangLam && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[18px] font-bold text-ink-strong">{baiDangLam.tieuDe}</h2>
              <p className="mt-0.5 text-[12.5px] text-ink-muted">
                Đã trả lời {soDaTraLoi}/{cauHoi.length} câu
                {baiDangLam.thoiGianPhut ? ` · thời gian gợi ý ${baiDangLam.thoiGianPhut} phút` : ''}
              </p>
            </div>
            <button type="button" className="btn-ghost min-h-[36px] px-3 py-1.5 text-[12.5px]" onClick={veDanhSach}>
              Thoát bài
            </button>
          </div>

          <ol className="space-y-4">
            {cauHoi.map((q, i) => (
              <li key={q.id} className="card">
                <p className="text-[12px] font-bold uppercase tracking-wide text-accent">Câu {i + 1}</p>
                <p className="mt-1 whitespace-pre-wrap text-[15px] font-semibold leading-relaxed text-ink-strong">
                  {q.noiDung}
                </p>
                <div className="mt-3 space-y-2" role="radiogroup" aria-label={`Câu ${i + 1}`}>
                  {q.luaChon.map(o => {
                    const chon = traLoi[q.id] === o.khoa;
                    return (
                      <label
                        key={o.khoa}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 text-[14px] leading-relaxed transition ${
                          chon
                            ? 'border-accent bg-accent-soft text-ink-strong'
                            : 'border-line bg-surface text-ink hover:border-accent/40'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`cau-${q.id}`}
                          value={o.khoa}
                          checked={chon}
                          onChange={() => setTraLoi(truoc => ({ ...truoc, [q.id]: o.khoa }))}
                          className="mt-1 h-4 w-4 shrink-0 accent-[#0D9488]"
                        />
                        <span>
                          <strong className="mr-1">{o.khoa}.</strong>
                          {o.nhan}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </li>
            ))}
          </ol>

          {loiNop && (
            <p role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-ink-strong">
              {loiNop}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12.5px] text-ink-muted">
              {conThieu > 0 ? `Còn ${conThieu} câu chưa trả lời.` : 'Em đã trả lời hết các câu.'}
            </p>
            <button
              type="button"
              className="btn-primary"
              disabled={dangNop || conThieu > 0}
              onClick={() => {
                void nopBai();
              }}
            >
              {dangNop ? 'Đang nộp…' : 'Nộp bài'}
            </button>
          </div>
        </>
      )}

      {/* ----------------------------------------------- Kết quả */}
      {buoc === 'ket-qua' && ketQua && (
        <>
          <section className="card mb-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">Kết quả bài làm</p>
            <h2 className="mt-1 font-display text-[20px] font-bold text-ink-strong">{ketQua.tenBaiTest}</h2>
            <p className="mt-2 text-[32px] font-bold leading-none text-accent">
              {ketQua.soCauDung}/{ketQua.tongSoCau}
            </p>
            <p className="mt-1 text-[13px] text-ink">
              Số câu đúng: <strong>{ketQua.soCauDung}</strong> / {ketQua.tongSoCau} câu · Điểm:{' '}
              <strong>
                {ketQua.diem}/{ketQua.diemToiDa}
              </strong>
            </p>
            <p className="mt-1 text-[12px] text-ink-muted">
              Nộp lúc {dinhDangNgay(ketQua.thoiGianNop)} · Mã {hocSinh?.ma ?? maNhap} · Lớp {hocSinh?.lopMa || lopNhap}
            </p>
          </section>

          <ol className="space-y-4">
            {ketQua.chiTiet.map(c => {
              const q = banDoCauHoi.get(c.cauHoiId);
              const nhan = (khoa: string | null): string => {
                if (!khoa) return 'Chưa trả lời';
                const o = q?.luaChon.find(x => x.khoa === khoa);
                return o ? `${o.khoa}. ${o.nhan}` : khoa;
              };
              return (
                <li key={c.cauHoiId} className="card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12px] font-bold uppercase tracking-wide text-accent">Câu {c.soThuTu}</p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        c.dung ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
                      }`}
                    >
                      {c.dung ? 'Đúng' : 'Sai'}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-[15px] font-semibold leading-relaxed text-ink-strong">
                    {c.noiDung}
                  </p>
                  <dl className="mt-3 space-y-1.5 text-[13.5px]">
                    <div>
                      <dt className="inline font-semibold text-ink-muted">Em đã chọn: </dt>
                      <dd className="inline text-ink-strong">{nhan(c.daChon)}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-ink-muted">Đáp án đúng: </dt>
                      <dd className="inline font-semibold text-success">{nhan(c.dapAnDung)}</dd>
                    </div>
                    {c.giaiThich && (
                      <div className="rounded-lg bg-canvas/70 p-3">
                        <dt className="font-semibold text-ink-muted">Giải thích</dt>
                        <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-ink">{c.giaiThich}</dd>
                      </div>
                    )}
                  </dl>
                </li>
              );
            })}
          </ol>

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={lamLai}>
              Làm lại bài này
            </button>
            <button type="button" className="btn-ghost" onClick={veDanhSach}>
              Về danh sách bài test
            </button>
          </div>
        </>
      )}
    </AppShell>
  );
}
