/**
 * Kho học liệu mở rộng — Học liệu nhật ký (32 trạm, Đối thoại với cổ tích,
 * phiếu Buổi 5–6) + 4 danh mục: Hoạt hình / Sổ tay / Truyện tranh / Game.
 *
 * Tối ưu cho điện thoại yếu:
 *   - Danh sách chỉ tải ảnh bìa (lazy) và không nhúng iframe.
 *   - Video/PDF/Game chỉ dựng iframe/video khi học sinh bấm mở.
 *   - Truyện tranh: ảnh từng trang dùng loading="lazy"; chế độ lật trang chỉ
 *     dựng đúng ảnh trang hiện tại.
 *   - Học liệu nhật ký chỉ tải JSON + bài đã lưu khi học sinh mở tab này.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  authApi,
  hocLieuApi,
  type DanhMucHocLieu,
  type HocLieu,
  type PhienNguoiDung
} from '../api/client';
import { MUC_HOC_SINH } from '../lib/menu';
import AppShell from '../components/AppShell';
import HocLieuNhatKy from './HocLieuNhatKy';
import {
  chuanHoaAnh,
  chuanHoaGame,
  chuanHoaPdf,
  chuanHoaVideo,
  laUrlAnh,
  themTaiXuong
} from '../lib/hocLieu';

type Props = {
  phien: PhienNguoiDung;
  onNavigate: (key: string) => void;
  onLoggedOut: () => void;
};

type TabHocLieu = DanhMucHocLieu | 'nhat_ky';

const DANH_MUC: { key: DanhMucHocLieu; nhan: string; icon: string }[] = [
  { key: 'hoat_hinh', nhan: 'Hoạt hình', icon: '▶' },
  { key: 'so_tay', nhan: 'Sổ tay', icon: '▤' },
  { key: 'truyen_tranh', nhan: 'Truyện tranh', icon: '❏' },
  { key: 'game', nhan: 'Game', icon: '✦' }
];

const CAC_TAB: { key: TabHocLieu; nhan: string; icon: string }[] = [
  { key: 'nhat_ky', nhan: 'Học liệu nhật ký', icon: '✎' },
  ...DANH_MUC
];

function nhanDanhMuc(key: DanhMucHocLieu): string {
  return DANH_MUC.find(d => d.key === key)?.nhan ?? key;
}

function XemVideo({ item }: { item: HocLieu }): JSX.Element {
  const [daMo, setDaMo] = useState(false);
  const video = chuanHoaVideo(item.urlChinh);

  return (
    <section className="card space-y-3">
      {!daMo ? (
        <div className="grid aspect-video w-full place-items-center rounded-xl bg-[#04141f]">
          <button
            type="button"
            className="btn-primary min-h-[44px] px-5"
            onClick={() => setDaMo(true)}
          >
            ▶ Xem video
          </button>
        </div>
      ) : video.loai === 'video' ? (
        <video
          className="aspect-video w-full rounded-xl bg-black"
          src={video.src}
          controls
          playsInline
          preload="metadata"
        >
          Trình duyệt không phát được video này.
        </video>
      ) : (
        <iframe
          className="aspect-video w-full rounded-xl border border-line bg-black"
          src={video.src}
          title={item.tieuDe}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] leading-relaxed text-ink-muted">
          Video chỉ được tải khi em bấm “Xem video” để tiết kiệm dữ liệu.
        </p>
        <a href={video.goc} target="_blank" rel="noreferrer" className="text-[12.5px] font-semibold text-accent hover:underline">
          Mở trong tab mới ↗
        </a>
      </div>
    </section>
  );
}

function XemSoTay({ item }: { item: HocLieu }): JSX.Element {
  const [daMo, setDaMo] = useState(false);
  const trang = item.noiDung.trang.map(u => chuanHoaAnh(u));
  const pdf = chuanHoaPdf(item.urlChinh);

  if (trang.length > 0) {
    return (
      <section className="space-y-3">
        {trang.map((url, i) => (
          <figure key={`${url}-${i}`} className="overflow-hidden rounded-xl border border-line bg-surface">
            <img
              src={url}
              alt={`${item.tieuDe} — trang ${i + 1}`}
              loading="lazy"
              decoding="async"
              className="mx-auto block w-full"
            />
            <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-[12px] text-ink-muted">
              <span>
                Trang {i + 1}/{trang.length}
              </span>
              <a href={themTaiXuong(url)} target="_blank" rel="noreferrer" className="font-semibold text-accent hover:underline">
                Tải trang này
              </a>
            </figcaption>
          </figure>
        ))}
      </section>
    );
  }

  if (!item.urlChinh.trim()) {
    return <p className="card text-sm text-ink-muted">Tài liệu này chưa có nội dung.</p>;
  }

  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-primary min-h-[40px] px-4 py-1.5 text-[13px]"
          onClick={() => setDaMo(true)}
          disabled={daMo}
        >
          {daMo ? 'Đang mở tài liệu…' : 'Mở tài liệu'}
        </button>
        <a href={pdf.tai} target="_blank" rel="noreferrer" className="btn-ghost min-h-[40px] px-4 py-1.5 text-[13px]">
          Tải về
        </a>
      </div>
      {daMo &&
        (laUrlAnh(item.urlChinh) ? (
          <img
            src={chuanHoaAnh(item.urlChinh, 1600)}
            alt={item.tieuDe}
            loading="lazy"
            decoding="async"
            className="mx-auto block w-full rounded-xl border border-line"
          />
        ) : (
          <iframe
            src={pdf.xem}
            title={item.tieuDe}
            loading="lazy"
            className="h-[75vh] min-h-[420px] w-full rounded-xl border border-line bg-surface"
          />
        ))}
      {!daMo && (
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          Bấm “Mở tài liệu” để xem ngay trên web; nút “Tải về” lưu bản gốc về máy.
        </p>
      )}
    </section>
  );
}

function XemTruyen({ item }: { item: HocLieu }): JSX.Element {
  const trang = item.noiDung.trang.map(u => chuanHoaAnh(u));
  const [cheDo, setCheDo] = useState<'cuon' | 'lat'>(item.noiDung.cheDoDoc === 'lat' ? 'lat' : 'cuon');
  const [trangHienTai, setTrangHienTai] = useState(0);
  const dauDoc = useRef<HTMLDivElement | null>(null);

  if (trang.length === 0) {
    return <p className="card text-sm text-ink-muted">Truyện này chưa có trang nào.</p>;
  }

  function chuyenTrang(moi: number): void {
    const i = Math.max(0, Math.min(trang.length - 1, moi));
    setTrangHienTai(i);
    dauDoc.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <section className="space-y-3">
      <div ref={dauDoc} className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-medium text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">Cách đọc:</span>
          <button
            type="button"
            aria-pressed={cheDo === 'cuon'}
            onClick={() => setCheDo('cuon')}
            className={`rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold ${
              cheDo === 'cuon' ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-ink'
            }`}
          >
            Cuộn dọc
          </button>
          <button
            type="button"
            aria-pressed={cheDo === 'lat'}
            onClick={() => setCheDo('lat')}
            className={`rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold ${
              cheDo === 'lat' ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-ink'
            }`}
          >
            Lật trang
          </button>
        </div>
        <span className="text-[12px] font-medium text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
          {trang.length} trang
        </span>
      </div>

      {cheDo === 'cuon' ? (
        <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-line bg-black">
          {trang.map((url, i) => (
            <img
              key={`${url}-${i}`}
              src={url}
              alt={`${item.tieuDe} — trang ${i + 1}`}
              loading="lazy"
              decoding="async"
              className="block w-full"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border border-line bg-black">
            <img
              key={trang[trangHienTai]}
              src={trang[trangHienTai]}
              alt={`${item.tieuDe} — trang ${trangHienTai + 1}`}
              loading="lazy"
              decoding="async"
              className="mx-auto block max-h-[78vh] w-full object-contain"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              className="btn-ghost min-h-[42px] px-3 py-1.5 text-[13px]"
              disabled={trangHienTai === 0}
              onClick={() => chuyenTrang(trangHienTai - 1)}
            >
              ← Trang trước
            </button>
            <span className="text-[12.5px] font-semibold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
              {trangHienTai + 1}/{trang.length}
            </span>
            <button
              type="button"
              className="btn-ghost min-h-[42px] px-3 py-1.5 text-[13px]"
              disabled={trangHienTai === trang.length - 1}
              onClick={() => chuyenTrang(trangHienTai + 1)}
            >
              Trang sau →
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function XemGame({ item }: { item: HocLieu }): JSX.Element {
  const [daMo, setDaMo] = useState(false);
  const url = chuanHoaGame(item.urlChinh);

  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-primary min-h-[40px] px-4 py-1.5 text-[13px]"
          onClick={() => setDaMo(true)}
          disabled={daMo}
        >
          {daMo ? 'Game đang chạy…' : '▶ Bắt đầu chơi'}
        </button>
        <a href={url} target="_blank" rel="noreferrer" className="btn-ghost min-h-[40px] px-4 py-1.5 text-[13px]">
          Mở tab mới ↗
        </a>
      </div>
      {daMo ? (
        <div
          className="relative w-full overflow-hidden rounded-xl border border-line bg-black"
          style={{ height: 'min(78vh, 720px)', minHeight: 360 }}
        >
          <iframe
            src={url}
            title={item.tieuDe}
            className="absolute inset-0 h-full w-full"
            loading="lazy"
            allowFullScreen
            allow="fullscreen; autoplay; gamepad"
          />
        </div>
      ) : (
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          Game chỉ được tải khi em bấm “Bắt đầu chơi” để không làm nặng trang trên điện thoại.
        </p>
      )}
    </section>
  );
}

function ChiTietHocLieu({ item }: { item: HocLieu }): JSX.Element {
  if (item.danhMuc === 'hoat_hinh') return <XemVideo item={item} />;
  if (item.danhMuc === 'so_tay') return <XemSoTay item={item} />;
  if (item.danhMuc === 'truyen_tranh') return <XemTruyen item={item} />;
  return <XemGame item={item} />;
}

export default function HocLieuPage({ phien, onNavigate, onLoggedOut }: Props): JSX.Element {
  const hocSinh = phien.student;
  const [danhSach, setDanhSach] = useState<HocLieu[] | null>(null);
  const [dangTai, setDangTai] = useState(true);
  const [loi, setLoi] = useState<string | null>(null);
  const [danhMuc, setDanhMuc] = useState<TabHocLieu>('nhat_ky');
  const [dangXem, setDangXem] = useState<HocLieu | null>(null);

  const taiDanhSach = useCallback(async (): Promise<void> => {
    setDangTai(true);
    setLoi(null);
    try {
      const kq = await hocLieuApi.list();
      setDanhSach(kq.items);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        onLoggedOut();
        return;
      }
      setLoi(e instanceof ApiError ? e.message : 'Không tải được học liệu. Kiểm tra mạng rồi thử lại.');
    } finally {
      setDangTai(false);
    }
  }, [onLoggedOut]);

  useEffect(() => {
    void taiDanhSach();
  }, [taiDanhSach]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [dangXem, danhMuc]);

  const dsTheoMuc = danhMuc === 'nhat_ky' ? [] : (danhSach ?? []).filter(x => x.danhMuc === danhMuc);
  const demTheoMuc = (muc: DanhMucHocLieu): number => (danhSach ?? []).filter(x => x.danhMuc === muc).length;

  return (
    <AppShell
      tieuDe="Học liệu mở rộng"
      phuDe={hocSinh ? `${hocSinh.truong} · ${hocSinh.lop}` : undefined}
      ma={hocSinh?.ma ?? phien.user.username}
      lop={hocSinh?.lop ?? ''}
      cacMuc={MUC_HOC_SINH}
      dangChon="hoc-lieu"
      thanhDuoi={{ dangChon: 'hoc-lieu', onChon: onNavigate }}
      onChon={onNavigate}
      onDangXuat={() => {
        void authApi.logout().finally(onLoggedOut);
      }}
    >
      {dangXem ? (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              className="btn-ghost min-h-[38px] px-3 py-1.5 text-[13px]"
              onClick={() => setDangXem(null)}
            >
              ← Học liệu
            </button>
            <span className="rounded-full bg-canvas px-3 py-1 text-[11.5px] font-semibold text-ink-muted">
              {nhanDanhMuc(dangXem.danhMuc)}
            </span>
          </div>
          <h1 className="font-display text-[22px] font-bold leading-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
            {dangXem.tieuDe}
          </h1>
          {dangXem.moTa && (
            <p className="mt-2 mb-4 text-[14px] font-medium leading-relaxed text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
              {dangXem.moTa}
            </p>
          )}
          <div className="mt-4">
            <ChiTietHocLieu key={dangXem.id} item={dangXem} />
          </div>
        </>
      ) : (
        <>
          <p className="mb-4 text-[13px] font-medium leading-relaxed text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
            Học liệu mở rộng để học thêm theo nhịp của em: Học liệu nhật ký (32 trạm nghị luận, Đối thoại với cổ tích,
            phiếu Buổi 5–6 và Phòng tranh 3D), xem hoạt hình, đọc sổ tay, xem truyện tranh và chơi game học tập. Nội
            dung mới sẽ được giáo viên bổ sung dần.
          </p>

          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {CAC_TAB.map(muc => {
              const chon = muc.key === danhMuc;
              const phu = muc.key === 'nhat_ky' ? '56 phiếu · 3 bộ' : `${demTheoMuc(muc.key)} mục`;
              return (
                <button
                  key={muc.key}
                  type="button"
                  aria-pressed={chon}
                  onClick={() => {
                    setDanhMuc(muc.key);
                    setDangXem(null);
                  }}
                  className={`flex min-h-[64px] flex-col items-start justify-center gap-0.5 rounded-xl border px-3 py-2 text-left text-[13px] font-semibold transition ${
                    chon
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line bg-surface text-ink hover:border-accent/40'
                  }`}
                >
                  <span className="text-[16px] leading-none" aria-hidden>
                    {muc.icon}
                  </span>
                  <span>{muc.nhan}</span>
                  <span className="text-[11px] font-normal text-ink-muted">{phu}</span>
                </button>
              );
            })}
          </div>

          {danhMuc === 'nhat_ky' && <HocLieuNhatKy hocSinh={phien.student} onLoggedOut={onLoggedOut} />}

          {danhMuc !== 'nhat_ky' && loi && (
            <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-ink-strong">
              {loi}
            </p>
          )}

          {danhMuc !== 'nhat_ky' && dangTai && danhSach === null && (
            <p className="text-sm font-medium text-white/85" role="status">
              Đang tải học liệu…
            </p>
          )}

          {danhMuc !== 'nhat_ky' && !dangTai && danhSach !== null && dsTheoMuc.length === 0 && (
            <div className="card text-center text-sm text-ink-muted">
              Mục “{nhanDanhMuc(danhMuc)}” chưa có nội dung. Giáo viên sẽ bổ sung dần.
            </div>
          )}

          {danhMuc !== 'nhat_ky' && dsTheoMuc.length > 0 && (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {dsTheoMuc.map(item => (
                <li key={item.id} className="card flex flex-col p-0">
                  <button
                    type="button"
                    className="text-left"
                    onClick={() => setDangXem(item)}
                    aria-label={`Mở ${item.tieuDe}`}
                  >
                    {item.anhBia ? (
                      <img
                        src={chuanHoaAnh(item.anhBia, 800)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-36 w-full rounded-t-card bg-canvas object-cover"
                      />
                    ) : (
                      <div className="grid h-36 w-full place-items-center rounded-t-card bg-[#0b2f3a] text-3xl text-[#7fd6e6]">
                        {DANH_MUC.find(d => d.key === item.danhMuc)?.icon ?? '▶'}
                      </div>
                    )}
                    <div className="px-4 pt-3">
                      <h2 className="font-display text-[15px] font-bold text-ink-strong">{item.tieuDe}</h2>
                      {item.moTa && (
                        <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted line-clamp-3">{item.moTa}</p>
                      )}
                    </div>
                  </button>
                  <div className="mt-auto p-4 pt-3">
                    <button
                      type="button"
                      className="btn-primary min-h-[38px] w-full px-3 py-1.5 text-[13px]"
                      onClick={() => setDangXem(item)}
                    >
                      {item.danhMuc === 'game' ? 'Chơi ngay' : item.danhMuc === 'truyen_tranh' ? 'Đọc truyện' : 'Xem ngay'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </AppShell>
  );
}
