/**
 * Quản trị — Bài gửi từ các phần tranh biện ngoài nhật ký.
 *
 * Hai nguồn, cùng lưu ở bảng `tram_tranh_bien_bai` trên máy chủ Xoay Chiều:
 *   - 'tram': Trạm tranh biện Ngữ văn (jouna.agility.ink/tram-tranh-bien-ngu-van.html)
 *   - 'the' : Phiếu đổi/giữ ý của Agility Debate (jouna.agility.ink/the-tram.html)
 * Không có họ tên/IP; học sinh chỉ ghi mã tự đặt nếu muốn.
 */
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, type PhienNguoiDung } from '../../api/client';
import Drawer from '../../components/admin/Drawer';
import AdminShell from './AdminShell';

type BaiTranhBien = {
  id: string;
  loai: 'tram' | 'the';
  nhanLoai: string;
  tramSo: string;
  tramTen: string;
  pheDau: string;
  ketThuc: string;
  maTuDat: string;
  traLoi: Record<string, string>;
  thoiGianNop: string;
};

type DanhSach = {
  page: number;
  pageSize: number;
  total: number;
  items: BaiTranhBien[];
};

const NHAN_TRA_LOI: Record<string, string> = {
  dh1: 'Trả lời đọc hiểu 1',
  dh2: 'Trả lời đọc hiểu 2',
  lile: 'Lí lẽ đầu tiên',
  vap: 'Em vấp ở đâu, vì sao, lần sau sẽ làm gì',
  doiphe: 'Lí lẽ khi đổi phe',
  noi: 'Nối với cuộc sống',
  hieuthem: 'Góc nhìn phe bạn giúp em hiểu thêm',
  caunho: 'Một câu trong văn bản em muốn nhớ',
  luan_diem: 'Luận điểm mạnh nhất phía bên kia',
  phat_trien: 'Em phát triển luận điểm ấy thế nào',
  bang_chung: 'Bằng chứng, ví dụ, liên hệ văn học',
  gioi_han: 'Giới hạn của lập luận / điều chỉnh',
  vi_sao: 'Vì sao giữ hoặc đổi ý',
  hoc_duoc: 'Điều em học được từ phía bên kia',
  lan_sau: 'Lần sau em sẽ…',
  kien_nghi: 'Kiến nghị bốc được (thẻ)',
  so_lan_doi_phe: 'Số lần đổi phe'
};

const THU_TU_TRAM: Record<string, string[]> = {
  tram: ['dh1', 'dh2', 'lile', 'vap', 'doiphe', 'noi', 'hieuthem', 'caunho'],
  the: ['luan_diem', 'phat_trien', 'bang_chung', 'gioi_han', 'vi_sao', 'hoc_duoc', 'lan_sau', 'kien_nghi', 'so_lan_doi_phe']
};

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

function nhanPhe(phe: string): string {
  if (phe === 'co') return 'Phe Có';
  if (phe === 'khong') return 'Phe Không';
  return phe;
}

function cacOTraLoi(b: BaiTranhBien): { khoa: string; nhan: string; giaTri: string }[] {
  const thuTu = THU_TU_TRAM[b.loai] ?? [];
  const daCo = new Set(thuTu);
  const khoa = [...thuTu.filter(k => k in b.traLoi), ...Object.keys(b.traLoi).filter(k => !daCo.has(k))];
  return khoa.map(k => ({ khoa: k, nhan: NHAN_TRA_LOI[k] ?? k, giaTri: b.traLoi[k] ?? '' }));
}

export default function AdminTramTranhBien({ phien }: { phien: PhienNguoiDung }): JSX.Element {
  const [duLieu, setDuLieu] = useState<DanhSach | null>(null);
  const [dangTai, setDangTai] = useState(true);
  const [loi, setLoi] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [loai, setLoai] = useState<'all' | 'tram' | 'the'>('all');
  const [page, setPage] = useState(1);
  const [dangXem, setDangXem] = useState<BaiTranhBien | null>(null);

  const tai = useCallback(async (): Promise<void> => {
    setDangTai(true);
    setLoi(null);
    try {
      const ts = new URLSearchParams({ page: String(page), pageSize: '25' });
      if (loai !== 'all') ts.set('loai', loai);
      if (q.trim()) ts.set('q', q.trim());
      setDuLieu(await api<DanhSach>(`/api/admin/tram-tranh-bien?${ts.toString()}`));
    } catch (e) {
      setLoi(e instanceof ApiError ? e.message : 'Không tải được bài gửi tranh biện.');
    } finally {
      setDangTai(false);
    }
  }, [page, loai, q]);

  useEffect(() => {
    void tai();
  }, [tai]);

  const tongTrang = duLieu ? Math.max(1, Math.ceil(duLieu.total / duLieu.pageSize)) : 1;
  const tsXuat = new URLSearchParams();
  if (loai !== 'all') tsXuat.set('loai', loai);
  if (q.trim()) tsXuat.set('q', q.trim());
  // Đổi khi đổi cột/định dạng để không dùng bản CSV cũ trong bộ nhớ đệm CDN.
  tsXuat.set('v', '2');
  const duongXuat = `/api/admin/tram-tranh-bien/xuat.csv?${tsXuat.toString()}`;
  const cacO = dangXem ? cacOTraLoi(dangXem) : [];

  return (
    <AdminShell
      phien={phien}
      tieuDe="Bài gửi tranh biện"
      phuDe={duLieu ? `${duLieu.total} bài gửi từ các trang tranh biện (ngoài nhật ký)` : 'Đang tải…'}
      dangChon="tram-tranh-bien"
    >
      {loi && (
        <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm">
          {loi}
        </p>
      )}

      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="q-tranh-bien" className="mb-1 block text-[12px] font-semibold text-ink-strong">
            Tìm theo mã tự đặt, tên trạm hoặc nội dung câu trả lời
          </label>
          <input
            id="q-tranh-bien"
            className="field-input"
            value={q}
            placeholder="Ví dụ: hoa-sen-12, Trạm 3, đổi phe"
            onChange={e => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div>
          <label htmlFor="loai-tranh-bien" className="mb-1 block text-[12px] font-semibold text-ink-strong">
            Loại bài
          </label>
          <select
            id="loai-tranh-bien"
            className="field-input"
            value={loai}
            onChange={e => {
              setLoai(e.target.value as 'all' | 'tram' | 'the');
              setPage(1);
            }}
          >
            <option value="all">Tất cả</option>
            <option value="tram">Trạm tranh biện Ngữ văn</option>
            <option value="the">Phiếu đổi/giữ ý (Thẻ trạm)</option>
          </select>
        </div>
        <a href={duongXuat} className="btn-ghost min-h-[40px] px-4 py-2 text-[13px]">
          ⬇ Xuất CSV
        </a>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-[13.5px]">
            <thead className="border-b border-line bg-canvas/60 text-[10.5px] uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-4 py-3">Thời gian nộp</th>
                <th className="px-4 py-3">Loại</th>
                <th className="px-4 py-3">Trạm / phiếu</th>
                <th className="px-4 py-3">Mã tự đặt</th>
                <th className="px-4 py-3">Phe / kết thúc</th>
                <th className="px-4 py-3 text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {dangTai &&
                [0, 1, 2, 3].map(i => (
                  <tr key={`sk-${i}`} className="border-b border-line/60">
                    {[0, 1, 2, 3, 4, 5].map(c => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-full max-w-[110px] animate-pulse rounded bg-line" />
                      </td>
                    ))}
                  </tr>
                ))}

              {!dangTai &&
                duLieu?.items.map(b => (
                  <tr key={b.id} className="border-b border-line/60 last:border-0 hover:bg-canvas/50">
                    <td className="px-4 py-3 text-ink-muted">{dinhDangNgay(b.thoiGianNop)}</td>
                    <td className="px-4 py-3 text-ink">{b.nhanLoai}</td>
                    <td className="px-4 py-3">
                      <span className="block font-semibold text-ink-strong">
                        {b.loai === 'tram' ? `Trạm ${b.tramSo}` : b.tramTen || 'Phiếu đổi/giữ ý'}
                      </span>
                      {b.loai === 'tram' && b.tramTen && <span className="block text-[11.5px] text-ink-muted">{b.tramTen}</span>}
                    </td>
                    <td className="px-4 py-3 text-ink">{b.maTuDat || '—'}</td>
                    <td className="px-4 py-3 text-ink">
                      {[nhanPhe(b.pheDau), b.ketThuc].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDangXem(b)}
                        className="rounded-lg border border-line px-2.5 py-1 text-[12px] transition hover:border-accent/50 hover:text-accent"
                      >
                        Xem
                      </button>
                    </td>
                  </tr>
                ))}

              {!dangTai && (duLieu?.items.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <p className="text-[14px] font-semibold text-ink">
                      {q.trim() || loai !== 'all' ? 'Không có bài gửi nào khớp bộ lọc.' : 'Chưa có bài gửi tranh biện nào.'}
                    </p>
                    <p className="mt-1 text-[12.5px] text-ink-muted">
                      Bài gửi xuất hiện khi học sinh bấm “Gửi bài cho cô” ở trang Trạm tranh biện hoặc phiếu Thẻ trạm.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-line px-4 py-3">
          <span className="text-[12px] text-ink-muted">
            Trang {duLieu?.page ?? 1}/{tongTrang} · {duLieu?.total ?? 0} bài
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={(duLieu?.page ?? 1) <= 1 || dangTai}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="rounded-lg border border-line px-3 py-1.5 text-[12.5px] font-semibold text-ink transition enabled:hover:border-accent/50 enabled:hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              ‹ Trước
            </button>
            <button
              type="button"
              disabled={(duLieu?.page ?? 1) >= tongTrang || dangTai}
              onClick={() => setPage(p => p + 1)}
              className="rounded-lg border border-line px-3 py-1.5 text-[12.5px] font-semibold text-ink transition enabled:hover:border-accent/50 enabled:hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sau ›
            </button>
          </div>
        </div>
      </div>

      <Drawer
        mo={dangXem !== null}
        onDong={() => setDangXem(null)}
        tieuDe={dangXem ? (dangXem.loai === 'tram' ? `Trạm ${dangXem.tramSo}: ${dangXem.tramTen}` : dangXem.tramTen || 'Phiếu đổi/giữ ý') : ''}
        phuDe={dangXem ? `${dangXem.nhanLoai} · ${dinhDangNgay(dangXem.thoiGianNop)}` : undefined}
      >
        {dangXem && (
          <>
            <dl className="mb-4 grid grid-cols-2 gap-3 rounded-xl bg-canvas/70 p-3 text-[12.5px]">
              <div>
                <dt className="text-ink-muted">Mã tự đặt</dt>
                <dd className="mt-0.5 font-semibold text-ink-strong">{dangXem.maTuDat || '(không ghi)'}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Phe ban đầu</dt>
                <dd className="mt-0.5 font-semibold text-ink-strong">{nhanPhe(dangXem.pheDau) || '—'}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-ink-muted">{dangXem.loai === 'tram' ? 'Kết thúc trạm' : 'Quyết định sau tranh biện'}</dt>
                <dd className="mt-0.5 font-semibold text-ink-strong">{dangXem.ketThuc || '—'}</dd>
              </div>
            </dl>

            <ol className="space-y-3">
              {cacO.map(o => (
                <li key={o.khoa} className="rounded-xl border border-line p-3">
                  <p className="text-[11.5px] font-bold uppercase tracking-wide text-accent">{o.nhan}</p>
                  <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-strong">{o.giaTri}</p>
                </li>
              ))}
              {cacO.length === 0 && (
                <li className="rounded-xl bg-canvas px-4 py-6 text-center text-[13px] text-ink-muted">
                  Bài gửi này không có câu trả lời bằng chữ.
                </li>
              )}
            </ol>
          </>
        )}
      </Drawer>
    </AdminShell>
  );
}
