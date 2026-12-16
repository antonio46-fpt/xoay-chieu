/**
 * Quản trị — Kết quả Bài Test.
 *
 * Xem từng lượt làm bài của học sinh ngay trong web (thay cho Google Sheet):
 * Mã tự tạo, Lớp, tên bài, điểm, thời gian nộp và chi tiết câu đúng/sai.
 * Chỉ đọc; lượt làm là bất biến, muốn làm lại thì học sinh tạo lượt mới.
 */
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, type PhienNguoiDung } from '../../api/client';
import Drawer from '../../components/admin/Drawer';
import AdminShell from './AdminShell';

type LanLam = {
  id: string;
  testId: string | null;
  maHocSinh: string;
  lop: string;
  tenBaiTest: string;
  diem: number;
  diemToiDa: number;
  soCauDung: number;
  tongSoCau: number;
  thoiGianNop: string;
  thoiGianLamGiay: number | null;
};

type LuaChon = { khoa: string; nhan: string };

type ChiTietCau = {
  cauHoiId: string;
  soThuTu: number;
  noiDung: string;
  daChon: string | null;
  dapAnDung: string;
  dung: boolean;
  giaiThich: string;
  luaChon: LuaChon[];
};

type LanLamDayDu = LanLam & { chiTiet: ChiTietCau[] };

type KetQuaDanhSach = {
  page: number;
  pageSize: number;
  total: number;
  tests: { id: string; tieuDe: string }[];
  items: LanLam[];
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function testIdBanDau(): string {
  const v = new URLSearchParams(window.location.search).get('testId') ?? '';
  return UUID_RE.test(v) ? v : 'all';
}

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

function dinhDangThoiGianLam(giay: number | null): string {
  if (giay == null) return '—';
  if (giay < 60) return `${giay} giây`;
  const phut = Math.floor(giay / 60);
  const conLai = giay % 60;
  return conLai > 0 ? `${phut} phút ${conLai} giây` : `${phut} phút`;
}

function nhanLuaChon(ds: LuaChon[], khoa: string | null): string {
  if (!khoa) return 'Không trả lời';
  const o = ds.find(x => x.khoa === khoa);
  return o ? `${o.khoa}. ${o.nhan}` : khoa;
}

export default function AdminTestResults({ phien }: { phien: PhienNguoiDung }): JSX.Element {
  const [duLieu, setDuLieu] = useState<KetQuaDanhSach | null>(null);
  const [dangTai, setDangTai] = useState(true);
  const [loi, setLoi] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [testId, setTestId] = useState(testIdBanDau);
  const [page, setPage] = useState(1);

  const [dangXemId, setDangXemId] = useState<string | null>(null);
  const [chiTiet, setChiTiet] = useState<LanLamDayDu | null>(null);
  const [loiChiTiet, setLoiChiTiet] = useState<string | null>(null);

  const tai = useCallback(async (): Promise<void> => {
    setDangTai(true);
    setLoi(null);
    try {
      const ts = new URLSearchParams({ page: String(page), pageSize: '25' });
      if (testId !== 'all') ts.set('testId', testId);
      if (q.trim()) ts.set('q', q.trim());
      setDuLieu(await api<KetQuaDanhSach>(`/api/admin/test-results?${ts.toString()}`));
    } catch (e) {
      setLoi(e instanceof ApiError ? e.message : 'Không tải được kết quả Bài Test.');
    } finally {
      setDangTai(false);
    }
  }, [page, testId, q]);

  useEffect(() => {
    void tai();
  }, [tai]);

  useEffect(() => {
    if (!dangXemId) {
      setChiTiet(null);
      setLoiChiTiet(null);
      return;
    }
    let huy = false;
    setChiTiet(null);
    setLoiChiTiet(null);
    api<LanLamDayDu>(`/api/admin/test-results/${dangXemId}`)
      .then(kq => {
        if (!huy) setChiTiet(kq);
      })
      .catch(e => {
        if (!huy) setLoiChiTiet(e instanceof ApiError ? e.message : 'Không tải được chi tiết bài làm.');
      });
    return () => {
      huy = true;
    };
  }, [dangXemId]);

  const tongTrang = duLieu ? Math.max(1, Math.ceil(duLieu.total / duLieu.pageSize)) : 1;
  const testDaLocKhongCoTrongDs = testId !== 'all' && duLieu !== null && !duLieu.tests.some(t => t.id === testId);

  return (
    <AdminShell
      phien={phien}
      tieuDe="Kết quả Bài Test"
      phuDe={duLieu ? `${duLieu.total} lượt làm` : 'Đang tải…'}
      dangChon="ket-qua-test"
    >
      {loi && (
        <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm">
          {loi}
        </p>
      )}

      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="q-ket-qua" className="mb-1 block text-[12px] font-semibold text-ink-strong">
            Tìm theo Mã tự tạo, lớp hoặc tên bài
          </label>
          <input
            id="q-ket-qua"
            className="field-input"
            value={q}
            placeholder="Ví dụ: HS-01, 10A1, Kiểm tra tuần 1"
            onChange={e => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div>
          <label htmlFor="de-ket-qua" className="mb-1 block text-[12px] font-semibold text-ink-strong">
            Bài test
          </label>
          <select
            id="de-ket-qua"
            className="field-input"
            value={testId}
            onChange={e => {
              setTestId(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả bài test</option>
            {testDaLocKhongCoTrongDs && <option value={testId}>Bài test đã chọn</option>}
            {duLieu?.tests.map(t => (
              <option key={t.id} value={t.id}>
                {t.tieuDe}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-[13.5px]">
            <thead className="border-b border-line bg-canvas/60 text-[10.5px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-4 py-3">Học sinh</th>
                <th className="px-4 py-3">Bài test</th>
                <th className="px-4 py-3">Điểm</th>
                <th className="px-4 py-3">Đúng</th>
                <th className="px-4 py-3">Nộp lúc</th>
                <th className="px-4 py-3">Thời gian làm</th>
                <th className="px-4 py-3 text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {dangTai &&
                [0, 1, 2, 3].map(i => (
                  <tr key={`sk-${i}`} className="border-b border-line/60">
                    {[0, 1, 2, 3, 4, 5, 6].map(c => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-full max-w-[110px] animate-pulse rounded bg-line" />
                      </td>
                    ))}
                  </tr>
                ))}

              {!dangTai &&
                duLieu?.items.map(b => (
                  <tr key={b.id} className="border-b border-line/60 last:border-0 hover:bg-canvas/50">
                    <td className="px-4 py-3">
                      <span className="block font-semibold text-ink-strong">{b.maHocSinh}</span>
                      <span className="block text-[11.5px] text-ink-muted">{b.lop}</span>
                    </td>
                    <td className="px-4 py-3 text-ink">{b.tenBaiTest}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-ink-strong">
                      {b.diem}/{b.diemToiDa}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {b.soCauDung}/{b.tongSoCau}
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{dinhDangNgay(b.thoiGianNop)}</td>
                    <td className="px-4 py-3 text-ink-muted">{dinhDangThoiGianLam(b.thoiGianLamGiay)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDangXemId(b.id)}
                        className="rounded-lg border border-line px-2.5 py-1 text-[12px] transition hover:border-accent/50 hover:text-accent"
                      >
                        Xem
                      </button>
                    </td>
                  </tr>
                ))}

              {!dangTai && (duLieu?.items.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <p className="text-[14px] font-semibold text-ink">
                      {q.trim() || testId !== 'all'
                        ? 'Không có lượt làm nào khớp bộ lọc.'
                        : 'Chưa có lượt làm Bài Test nào.'}
                    </p>
                    <p className="mt-1 text-[12.5px] text-ink-muted">
                      Kết quả xuất hiện khi học sinh bấm “Nộp bài” trong Bài Test.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-line px-4 py-3">
          <span className="text-[12px] text-ink-muted">
            Trang {duLieu?.page ?? 1}/{tongTrang} · {duLieu?.total ?? 0} lượt
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={(duLieu?.page ?? 1) <= 1 || dangTai}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="btn-ghost min-h-[32px] px-3 py-1 text-[12px]"
            >
              ← Trước
            </button>
            <button
              type="button"
              disabled={(duLieu?.page ?? 1) >= tongTrang || dangTai}
              onClick={() => setPage(p => p + 1)}
              className="btn-ghost min-h-[32px] px-3 py-1 text-[12px]"
            >
              Sau →
            </button>
          </div>
        </div>
      </div>

      <Drawer
        mo={Boolean(dangXemId)}
        onDong={() => setDangXemId(null)}
        tieuDe={chiTiet ? `${chiTiet.maHocSinh} · ${chiTiet.tenBaiTest}` : 'Kết quả bài làm'}
        phuDe={chiTiet ? `Lớp ${chiTiet.lop} · Điểm ${chiTiet.diem}/${chiTiet.diemToiDa}` : undefined}
      >
        {loiChiTiet && (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm">
            {loiChiTiet}
          </p>
        )}

        {!chiTiet && !loiChiTiet && <p className="text-sm text-ink-muted">Đang tải chi tiết bài làm…</p>}

        {chiTiet && (
          <>
            <dl className="mb-4 grid grid-cols-2 gap-3 rounded-xl bg-canvas/70 p-4 text-[12.5px]">
              <div>
                <dt className="text-ink-muted">Mã tự tạo</dt>
                <dd className="mt-0.5 font-semibold text-ink-strong">{chiTiet.maHocSinh}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Lớp</dt>
                <dd className="mt-0.5 font-semibold text-ink-strong">{chiTiet.lop}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Nộp lúc</dt>
                <dd className="mt-0.5 font-semibold text-ink-strong">{dinhDangNgay(chiTiet.thoiGianNop)}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Thời gian làm</dt>
                <dd className="mt-0.5 font-semibold text-ink-strong">{dinhDangThoiGianLam(chiTiet.thoiGianLamGiay)}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Điểm</dt>
                <dd className="mt-0.5 font-semibold text-ink-strong">
                  {chiTiet.diem}/{chiTiet.diemToiDa}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Số câu đúng</dt>
                <dd className="mt-0.5 font-semibold text-ink-strong">
                  {chiTiet.soCauDung}/{chiTiet.tongSoCau}
                </dd>
              </div>
            </dl>

            <p className="mb-2 text-[12px] font-semibold text-ink-muted">Bài test: {chiTiet.tenBaiTest}</p>

            <ol className="space-y-3">
              {chiTiet.chiTiet.map((c, i) => (
                <li key={c.cauHoiId || String(i)} className="rounded-xl border border-line p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11.5px] font-bold uppercase tracking-wide text-accent">Câu {c.soThuTu}</p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        c.dung ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
                      }`}
                    >
                      {c.dung ? 'Đúng' : 'Sai'}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-[14px] font-semibold leading-relaxed text-ink-strong">
                    {c.noiDung}
                  </p>
                  <dl className="mt-2 space-y-1.5 text-[12.5px]">
                    <div>
                      <dt className="inline font-semibold text-ink-muted">Đã chọn: </dt>
                      <dd className="inline text-ink-strong">{nhanLuaChon(c.luaChon, c.daChon)}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-ink-muted">Đáp án đúng: </dt>
                      <dd className="inline font-semibold text-success">{nhanLuaChon(c.luaChon, c.dapAnDung)}</dd>
                    </div>
                    {c.giaiThich && (
                      <div className="rounded-lg bg-canvas/70 p-2.5">
                        <dt className="font-semibold text-ink-muted">Giải thích</dt>
                        <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-ink">{c.giaiThich}</dd>
                      </div>
                    )}
                  </dl>
                </li>
              ))}
              {chiTiet.chiTiet.length === 0 && (
                <li className="rounded-xl bg-canvas px-4 py-6 text-center text-[13px] text-ink-muted">
                  Lượt làm này không có chi tiết câu hỏi.
                </li>
              )}
            </ol>

            <p className="mt-4 border-t border-line pt-3 text-[11px] leading-relaxed text-ink-muted">
              Nội dung câu hỏi, đáp án đúng và giải thích là bản lưu lúc học sinh nộp. Chữ của các lựa chọn lấy từ đề
              hiện tại nếu đề còn tồn tại; nếu đề đã bị sửa/xoá thì chỉ còn mã lựa chọn (A, B, C…).
            </p>
          </>
        )}
      </Drawer>
    </AdminShell>
  );
}
