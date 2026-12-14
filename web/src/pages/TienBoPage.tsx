/**
 * Trang "Tiến bộ của em".
 *
 * Học sinh xác nhận Mã tự tạo của mình rồi xem lịch sử bài đã nộp theo tuần,
 * gồm cả nội dung/ảnh Bản 1 – Bản 2 ở tuần 4. Máy chủ đối chiếu mã nhập với mã
 * gắn tài khoản đang đăng nhập và luôn lọc dữ liệu theo phiên — không có cách
 * nào lấy dữ liệu của mã khác qua API này.
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, authApi, meApi, type BaiNopChiTiet, type PhienNguoiDung, type TienBo } from '../api/client';
import { layTuan } from '../content';
import AppShell from '../components/AppShell';
import { MUC_HOC_SINH } from '../lib/menu';

type Props = {
  phien: PhienNguoiDung;
  onNavigate: (key: string) => void;
  onLoggedOut: () => void;
};

const NHAN: Record<string, string> = {
  thu_lam: 'Thử — Em đã thử gì?',
  nghi_1: 'Nghĩ 1',
  nghi_2: 'Nghĩ 2',
  nghi_3: 'Nghĩ 3',
  noi: 'Nối',
  dang_san_pham: 'Dạng sản phẩm',
  san_pham: 'Sản phẩm',
  chia_se: 'Chia sẻ',
  tu_danh_gia: 'Tự đánh giá',
  phe: 'Phe',
  doi_hay_giu: 'Đổi hay giữ',
  kiem_soat: 'Phần mình kiểm soát được',
  ngoai_kiem_soat: 'Phần ngoài tầm kiểm soát',
  truc_muc_tieu: 'Thẻ trục — Mục tiêu',
  truc_tro_ngai: 'Thẻ trục — Trở ngại',
  truc_ke_hoach: 'Thẻ trục — Kế hoạch "Nếu... thì em sẽ..."',
  nghi_vap: 'Vấp ở đâu',
  nghi_vi_sao: 'Vì sao',
  nghi_vi_sao_khac: 'Vì sao (ghi chú)',
  nghi_lan_sau: 'Lần sau "Nếu... thì em sẽ..."',
  cau_hoi_tu_dat: 'Em tự đặt một câu hỏi',
  noi_giong_nhau: 'Giống nhau ở đâu?',
  noi_nguyen_li: 'Nguyên lí là gì?',
  noi_dung_khac: 'Dùng được ở đâu khác?',
  chia_se_hoi: 'Câu em hỏi bạn',
  chia_se_nhan: 'Góp ý em nhận được',
  chia_se_sua: 'Em đã sửa chỗ nào'
};

const THU_TU_G = [
  'thu_lam',
  'nghi_1',
  'nghi_2',
  'nghi_3',
  'noi',
  'dang_san_pham',
  'san_pham',
  'chia_se',
  'tu_danh_gia',
  'phe',
  'doi_hay_giu',
  'kiem_soat',
  'ngoai_kiem_soat'
] as const;

const NHOM_N: { ten: string; truong: readonly string[] }[] = [
  { ten: 'Thẻ trục', truong: ['truc_muc_tieu', 'truc_tro_ngai', 'truc_ke_hoach'] },
  { ten: 'Thử', truong: ['thu_lam'] },
  { ten: 'Nghĩ', truong: ['nghi_vap', 'nghi_vi_sao', 'nghi_vi_sao_khac', 'nghi_lan_sau', 'cau_hoi_tu_dat'] },
  { ten: 'Nói', truong: ['noi_giong_nhau', 'noi_nguyen_li', 'noi_dung_khac'] },
  { ten: 'Chia sẻ', truong: ['chia_se_hoi', 'chia_se_nhan', 'chia_se_sua'] }
];

function dinhDangNgay(iso: string): string {
  const ngay = new Date(iso);
  if (Number.isNaN(ngay.getTime())) return '';
  return ngay.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function chuoi(item: BaiNopChiTiet, khoa: string): string {
  const v = item[khoa];
  return typeof v === 'string' ? v.trim() : '';
}

function AnhBan({ id, nhan }: { id: string; nhan: string }): JSX.Element {
  const duong = `/api/me/uploads/${id}`;
  return (
    <figure className="mt-2">
      <a href={duong} target="_blank" rel="noreferrer" className="inline-block">
        <img
          src={duong}
          alt={nhan}
          loading="lazy"
          decoding="async"
          className="max-h-72 max-w-full rounded-lg border border-ink/10 object-contain"
        />
      </a>
      <figcaption className="mt-1 text-[11px] text-ink-muted">{nhan} — bấm để mở ảnh gốc</figcaption>
    </figure>
  );
}

function NoiDungN(item: BaiNopChiTiet): JSX.Element {
  const daDoiCach = item.doi_cach_lam === true;
  return (
    <>
      {NHOM_N.map(nhom => {
        const co = nhom.truong.filter(k => chuoi(item, k) !== '');
        if (co.length === 0 && !(nhom.ten === 'Thẻ trục' && daDoiCach)) return null;
        return (
          <div key={nhom.ten} className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-accent">{nhom.ten}</p>
            <dl className="mt-1 space-y-2">
              {co.map(k => (
                <div key={k}>
                  <dt className="text-[11.5px] font-semibold text-ink-muted">{NHAN[k] ?? k}</dt>
                  <dd className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-ink-strong">
                    {chuoi(item, k)}
                  </dd>
                </div>
              ))}
            </dl>
            {nhom.ten === 'Thẻ trục' && daDoiCach && (
              <div className="mt-2 rounded-lg border border-line bg-canvas/60 p-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-accent">Đổi cách làm</p>
                <p className="mt-1 text-[13.5px] text-ink">
                  Cách mới có giúp đạt mục tiêu không?{' '}
                  <strong>{chuoi(item, 'doi_cach_tra_loi') || '—'}</strong>
                </p>
                {chuoi(item, 'doi_cach_ly_do') && (
                  <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-strong">
                    {chuoi(item, 'doi_cach_ly_do')}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}

      {typeof item.goi_y_muc === 'number' && (
        <p className="mt-4 text-[12.5px] text-ink-muted">
          Mức gợi ý đã mở: <strong>{item.goi_y_muc}</strong>
        </p>
      )}

      {(['ban_1', 'ban_2'] as const).map((ban, i) => {
        const vanBan = chuoi(item, `${ban}_van_ban`);
        const anhId = chuoi(item, `${ban}_anh_id`);
        if (!vanBan && !anhId) return null;
        return (
          <div key={ban} className="mt-4 border-t border-line pt-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-accent">Bản {i + 1}</p>
            {vanBan && (
              <p className="mt-1 whitespace-pre-wrap text-[14.5px] leading-relaxed text-ink-strong">{vanBan}</p>
            )}
            {anhId && <AnhBan id={anhId} nhan={`Ảnh Bản ${i + 1}`} />}
          </div>
        );
      })}
    </>
  );
}

export default function TienBoPage({ phien, onNavigate, onLoggedOut }: Props): JSX.Element {
  const hocSinh = phien.student;
  const maCuaEm = hocSinh?.ma ?? '';
  const [maNhap, setMaNhap] = useState(maCuaEm);
  const [duLieu, setDuLieu] = useState<TienBo | null>(null);
  const [dangTai, setDangTai] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  const traCuu = useCallback(
    async (ma: string): Promise<void> => {
      setLoi(null);
      setDangTai(true);
      try {
        const kq = await meApi.progress(ma.trim());
        setDuLieu(kq);
      } catch (e) {
        setDuLieu(null);
        if (e instanceof ApiError && e.status === 401) {
          onLoggedOut();
          return;
        }
        setLoi(e instanceof ApiError ? e.message : 'Không tra cứu được tiến bộ. Kiểm tra mạng rồi thử lại.');
      } finally {
        setDangTai(false);
      }
    },
    [onLoggedOut]
  );

  useEffect(() => {
    if (maCuaEm) void traCuu(maCuaEm);
    // Chỉ tự tra cứu một lần khi mở trang bằng mã của phiên hiện tại.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function guiTraCuu(e: FormEvent): void {
    e.preventDefault();
    const ma = maNhap.trim();
    if (!ma) {
      setLoi('Nhập Mã tự tạo của em để tra cứu.');
      return;
    }
    void traCuu(ma);
  }

  return (
    <AppShell
      tieuDe="Tiến bộ của em"
      phuDe={hocSinh ? `${hocSinh.truong} · ${hocSinh.lop}` : undefined}
      ma={maCuaEm || phien.user.username}
      lop={hocSinh?.lop ?? ''}
      cacMuc={MUC_HOC_SINH}
      dangChon="bai-da-nop"
      thanhDuoi={{ dangChon: 'bai-da-nop', onChon: onNavigate }}
      onChon={onNavigate}
      onDangXuat={() => {
        void authApi.logout().finally(onLoggedOut);
      }}
    >
      <form onSubmit={guiTraCuu} className="card mb-5 space-y-3">
        <div>
          <label htmlFor="ma-tra-cuu" className="mb-1.5 block text-[13px] font-semibold text-ink-strong">
            Mã tự tạo của em
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="ma-tra-cuu"
              className="field-input font-mono"
              value={maNhap}
              onChange={e => setMaNhap(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="Ví dụ HS-10A1-01"
            />
            <button
              type="submit"
              className="btn-primary shrink-0"
              disabled={dangTai || !maNhap.trim()}
            >
              {dangTai ? 'Đang tra cứu…' : 'Xem tiến bộ'}
            </button>
          </div>
          <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">
            Hệ thống chỉ dùng Mã tự tạo, không dùng họ tên. Chỉ mã gắn với tài khoản đang đăng nhập mới xem được dữ
            liệu.
          </p>
        </div>
      </form>

      {loi && (
        <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-ink-strong">
          {loi}
        </p>
      )}

      {dangTai && !duLieu && (
        <p className="text-sm text-ink-muted" role="status">
          Đang tải tiến bộ…
        </p>
      )}

      {duLieu && (
        <>
          <div className="card mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Mã tự tạo</p>
              <p className="font-mono text-[15px] font-bold text-ink-strong">{duLieu.hocSinh.ma}</p>
            </div>
            <p className="text-[12px] text-ink-muted">
              {duLieu.hocSinh.truong} · {duLieu.hocSinh.lop}
              {duLieu.hocSinh.cheDo ? ` · Chế độ ${duLieu.hocSinh.cheDo === 'N' ? 'nâng cấp' : 'gốc'}` : ''}
            </p>
          </div>

          <div className="space-y-4">
            {[1, 2, 3, 4].map(tuan => {
              const ds = duLieu.items.filter(x => Number(x.tuan) === tuan);
              const tenTuan = layTuan(tuan)?.title;
              return (
                <section key={tuan} className="card">
                  <h2 className="font-display text-[16px] font-bold text-ink-strong">
                    Tuần {tuan}
                    {tenTuan ? <span className="font-normal text-ink-muted"> — {tenTuan}</span> : null}
                  </h2>

                  {ds.length === 0 && (
                    <p className="mt-2 text-sm text-ink-muted">Chưa có bài nộp cho tuần này.</p>
                  )}

                  <div className="mt-3 space-y-4">
                    {ds.map((item, i) => {
                      const laN = item.che_do === 'N';
                      const gKeys = laN ? [] : THU_TU_G.filter(k => chuoi(item, k) !== '');
                      return (
                        <article key={String(item.id ?? i)} className="rounded-xl border border-line p-4">
                          <div className="flex flex-wrap items-center gap-2 border-b border-line pb-2">
                            <span className="text-[13px] font-semibold text-ink-strong">
                              Lần nộp {i + 1}
                            </span>
                            <span className="text-[11.5px] text-ink-muted">
                              {dinhDangNgay(String(item.nhan_luc ?? ''))}
                            </span>
                            <span className="rounded-full bg-canvas px-2 py-0.5 text-[10.5px] font-semibold text-ink-muted">
                              {laN ? 'Chế độ N' : 'Chế độ G'}
                            </span>
                            {item.da_che === true && (
                              <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[10.5px] font-semibold text-warning">
                                Có ô đã được che
                              </span>
                            )}
                          </div>

                          {laN ? (
                            <NoiDungN item={item} />
                          ) : gKeys.length === 0 ? (
                            <p className="mt-3 text-sm text-ink-muted">Bài này không có nội dung trả lời.</p>
                          ) : (
                            <dl className="mt-3 space-y-3">
                              {gKeys.map(k => (
                                <div key={k}>
                                  <dt className="text-[11px] font-bold uppercase tracking-wide text-accent">
                                    {NHAN[k] ?? k}
                                  </dt>
                                  <dd className="mt-0.5 whitespace-pre-wrap text-[14.5px] leading-relaxed text-ink-strong">
                                    {chuoi(item, k)}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          <p className="mt-5 text-center text-[11.5px] leading-relaxed text-ink-muted">
            Bài đã nộp không sửa được. Muốn làm khác thì vào tuần đó và chọn “Làm lượt mới”.
          </p>
        </>
      )}
    </AppShell>
  );
}
