/**
 * Trang "Tiến bộ của em" — Private Progress.
 *
 * Học sinh xác nhận Mã tự tạo của mình rồi xem lịch sử bài đã nộp theo tuần,
 * gồm cả nội dung/ảnh Bản 1 – Bản 2 ở tuần 4. Máy chủ đối chiếu mã nhập với mã
 * gắn tài khoản đang đăng nhập và luôn lọc dữ liệu theo phiên — không có cách
 * nào lấy dữ liệu của mã khác qua API này.
 *
 * Giao diện: console tối kiểu data workbench. Phần này chỉ thay đổi cách trình
 * bày và thao tác đọc/copy/xuất; API, dữ liệu và điều kiện truy cập giữ nguyên.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ApiError, authApi, meApi, type BaiNopChiTiet, type PhienNguoiDung, type TienBo } from '../api/client';
import { layTuan } from '../content';
import AppShell from '../components/AppShell';
import { MUC_HOC_SINH } from '../lib/menu';
import { soBaiCho, theoDoi } from '../lib/queue';
import './TienBoPage.css';

type Props = {
  phien: PhienNguoiDung;
  onNavigate: (key: string) => void;
  onLoggedOut: () => void;
};

const CAC_TUAN = [1, 2, 3, 4] as const;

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

/**
 * Cấu trúc CSV cho một bản ghi của chính học sinh.
 * 19 cột đầu giữ đúng thứ tự của endpoint xuất bài nộp hiện hành; các cột N-mode
 * được nối thêm để không làm mất phần trả lời mở rộng, không đổi schema cũ.
 */
const COT_CSV = [
  'ma',
  'truong',
  'lop',
  'tuan',
  'nhan_luc',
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
  'ngoai_kiem_soat',
  'da_che',
  'id',
  'che_do',
  'buoi',
  'bat_dau',
  'thoi_luong_giay',
  'thoi_gian_troi_giay',
  'so_lan_dan',
  'truc_muc_tieu',
  'truc_tro_ngai',
  'truc_ke_hoach',
  'doi_cach_lam',
  'doi_cach_tra_loi',
  'doi_cach_ly_do',
  'goi_y_muc',
  'nghi_vap',
  'nghi_vi_sao',
  'nghi_vi_sao_khac',
  'nghi_lan_sau',
  'cau_hoi_tu_dat',
  'noi_giong_nhau',
  'noi_nguyen_li',
  'noi_dung_khac',
  'chia_se_hoi',
  'chia_se_nhan',
  'chia_se_sua',
  'ban_1_van_ban',
  'ban_1_anh_id',
  'ban_2_van_ban',
  'ban_2_anh_id'
] as const;

type DongNhatKy = {
  key: string;
  stt: number;
  item: BaiNopChiTiet;
  tuan: number;
  tenTuan: string;
  lanNop: number;
  laN: boolean;
  doiCach: boolean;
  daChe: boolean;
  coAnh: boolean;
  thoiGian: string;
  moc: number;
};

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

function mocThoiGian(item: BaiNopChiTiet): number {
  const moc = Date.parse(String(item.nhan_luc ?? ''));
  return Number.isNaN(moc) ? 0 : moc;
}

function chuoi(item: BaiNopChiTiet, khoa: string): string {
  const v = item[khoa];
  return typeof v === 'string' ? v.trim() : '';
}

function taoNhatKy(items: BaiNopChiTiet[]): DongNhatKy[] {
  const nhom = new Map<number, BaiNopChiTiet[]>();
  items.forEach(item => {
    const tuan = Number(item.tuan);
    const danhSach = nhom.get(tuan);
    if (danhSach) danhSach.push(item);
    else nhom.set(tuan, [item]);
  });

  const ds: DongNhatKy[] = [];
  nhom.forEach((list, tuan) => {
    const xep = list
      .map((item, idx) => ({ item, idx, moc: mocThoiGian(item) }))
      .sort((a, b) => a.moc - b.moc || a.idx - b.idx);
    xep.forEach(({ item, moc }, idx) => {
      ds.push({
        key: String(item.id ?? `${tuan}-${idx}`),
        stt: 0,
        item,
        tuan,
        tenTuan: layTuan(tuan)?.title ?? '',
        lanNop: idx + 1,
        laN: item.che_do === 'N',
        doiCach: item.doi_cach_lam === true,
        daChe: item.da_che === true,
        coAnh: chuoi(item, 'ban_1_anh_id') !== '' || chuoi(item, 'ban_2_anh_id') !== '',
        thoiGian: String(item.nhan_luc ?? ''),
        moc
      });
    });
  });

  ds.sort((a, b) => b.moc - a.moc || b.tuan - a.tuan || b.lanNop - a.lanNop);
  return ds.map((dong, idx) => ({ ...dong, stt: idx }));
}

function oCsv(value: unknown): string {
  if (value == null) return '';
  const s = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function taiCsv(dong: DongNhatKy, hocSinh: TienBo['hocSinh']): void {
  const banGhi: Record<string, unknown> = {
    ma: hocSinh.ma,
    truong: hocSinh.truong,
    lop: hocSinh.lop,
    ...dong.item
  };
  const noiDung = [COT_CSV.join(','), COT_CSV.map(cot => oCsv(banGhi[cot])).join(',')].join('\r\n');
  const blob = new Blob(['\uFEFF' + noiDung], { type: 'text/csv;charset=utf-8' });
  const duongDan = URL.createObjectURL(blob);
  const lienKet = document.createElement('a');
  const maAnToan = hocSinh.ma.replace(/[^A-Za-z0-9._-]/g, '_');
  lienKet.href = duongDan;
  lienKet.download = `xoay-chieu-${maAnToan}-tuan-${dong.tuan}-lan-${dong.lanNop}.csv`;
  document.body.appendChild(lienKet);
  lienKet.click();
  lienKet.remove();
  window.setTimeout(() => URL.revokeObjectURL(duongDan), 0);
}

async function chepVaoBoNho(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Trình duyệt chặn clipboard → thử fallback bên dưới.
  }
  let vung: HTMLTextAreaElement | null = null;
  try {
    vung = document.createElement('textarea');
    vung.value = text;
    vung.setAttribute('readonly', '');
    vung.style.position = 'fixed';
    vung.style.opacity = '0';
    vung.style.pointerEvents = 'none';
    document.body.appendChild(vung);
    vung.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    vung?.remove();
  }
}

function IcoMat({ className = '' }: { className?: string }): JSX.Element {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

function IcoTai({ className = '' }: { className?: string }): JSX.Element {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 21h16" />
    </svg>
  );
}

function IcoChep({ className = '' }: { className?: string }): JSX.Element {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h8" />
    </svg>
  );
}

function IcoCheck({ className = '' }: { className?: string }): JSX.Element {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 4.2 4.2L19 6.5" />
    </svg>
  );
}

function AnhBan({ id, nhan }: { id: string; nhan: string }): JSX.Element {
  const duong = `/api/me/uploads/${id}`;
  return (
    <figure className="tb-detail-figure">
      <a href={duong} target="_blank" rel="noreferrer" className="tb-detail-figure-link">
        <img
          src={duong}
          alt={nhan}
          loading="lazy"
          decoding="async"
          className="tb-detail-image"
        />
      </a>
      <figcaption className="tb-detail-figcaption">{nhan} — bấm để mở ảnh gốc</figcaption>
    </figure>
  );
}

function NoiDungN({ item }: { item: BaiNopChiTiet }): JSX.Element {
  const daDoiCach = item.doi_cach_lam === true;
  return (
    <div className="tb-detail-stack">
      {NHOM_N.map(nhom => {
        const co = nhom.truong.filter(k => chuoi(item, k) !== '');
        if (co.length === 0 && !(nhom.ten === 'Thẻ trục' && daDoiCach)) return null;
        return (
          <section key={nhom.ten} className="tb-detail-section">
            <h3 className="tb-detail-group">{nhom.ten}</h3>
            <dl className="tb-detail-dl">
              {co.map(k => (
                <div key={k}>
                  <dt className="tb-detail-label">{NHAN[k] ?? k}</dt>
                  <dd className="tb-detail-value">{chuoi(item, k)}</dd>
                </div>
              ))}
            </dl>
            {nhom.ten === 'Thẻ trục' && daDoiCach && (
              <div className="tb-detail-shift">
                <p className="tb-detail-shift-title">Đổi cách tiếp cận</p>
                <p className="tb-detail-shift-line">
                  Cách mới có giúp đạt mục tiêu không?{' '}
                  <strong>{chuoi(item, 'doi_cach_tra_loi') || '—'}</strong>
                </p>
                {chuoi(item, 'doi_cach_ly_do') && (
                  <p className="tb-detail-value">{chuoi(item, 'doi_cach_ly_do')}</p>
                )}
              </div>
            )}
          </section>
        );
      })}

      {typeof item.goi_y_muc === 'number' && (
        <p className="tb-detail-meta">
          Mức gợi ý đã mở: <strong>{item.goi_y_muc}</strong>
        </p>
      )}

      {(['ban_1', 'ban_2'] as const).map((ban, i) => {
        const vanBan = chuoi(item, `${ban}_van_ban`);
        const anhId = chuoi(item, `${ban}_anh_id`);
        if (!vanBan && !anhId) return null;
        return (
          <section key={ban} className="tb-detail-section tb-detail-bank">
            <h3 className="tb-detail-group">Bản {i + 1}</h3>
            {vanBan && <p className="tb-detail-value tb-detail-prose">{vanBan}</p>}
            {anhId && <AnhBan id={anhId} nhan={`Ảnh Bản ${i + 1}`} />}
          </section>
        );
      })}
    </div>
  );
}

function NoiDungG({ item }: { item: BaiNopChiTiet }): JSX.Element {
  const khoa = THU_TU_G.filter(k => chuoi(item, k) !== '');
  if (khoa.length === 0) {
    return <p className="tb-detail-empty">Bài này không có nội dung trả lời.</p>;
  }
  return (
    <dl className="tb-detail-dl">
      {khoa.map(k => (
        <div key={k}>
          <dt className="tb-detail-label">{NHAN[k] ?? k}</dt>
          <dd className="tb-detail-value">{chuoi(item, k)}</dd>
        </div>
      ))}
    </dl>
  );
}

function ChiTietBai({ item }: { item: BaiNopChiTiet }): JSX.Element {
  return item.che_do === 'N' ? <NoiDungN item={item} /> : <NoiDungG item={item} />;
}

export default function TienBoPage({ phien, onNavigate, onLoggedOut }: Props): JSX.Element {
  const hocSinh = phien.student;
  const maCuaEm = hocSinh?.ma ?? '';
  const [maNhap, setMaNhap] = useState(maCuaEm);
  const [duLieu, setDuLieu] = useState<TienBo | null>(null);
  const [dangTai, setDangTai] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  const [boLoc, setBoLoc] = useState<number | 'all'>('all');
  const [moChiTiet, setMoChiTiet] = useState<Record<string, boolean>>({});
  const [trangThaiChep, setTrangThaiChep] = useState<{ key: string; ok: boolean } | null>(null);
  const henChep = useRef<number | null>(null);
  const [trucTuyen, setTrucTuyen] = useState(() => navigator.onLine);
  const [soCho, setSoCho] = useState(() => soBaiCho());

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

  useEffect(() => theoDoi(so => setSoCho(so)), []);

  useEffect(() => {
    const capNhat = (): void => setTrucTuyen(navigator.onLine);
    window.addEventListener('online', capNhat);
    window.addEventListener('offline', capNhat);
    return () => {
      window.removeEventListener('online', capNhat);
      window.removeEventListener('offline', capNhat);
    };
  }, []);

  useEffect(() => {
    setBoLoc('all');
    setMoChiTiet({});
    setTrangThaiChep(null);
  }, [duLieu]);

  useEffect(() => {
    return () => {
      if (henChep.current !== null) window.clearTimeout(henChep.current);
    };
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

  function toggleChiTiet(key: string): void {
    setMoChiTiet(truoc => ({ ...truoc, [key]: !truoc[key] }));
  }

  function xuatCsv(dong: DongNhatKy): void {
    if (!duLieu) return;
    taiCsv(dong, duLieu.hocSinh);
  }

  async function chepJson(dong: DongNhatKy): Promise<void> {
    const thanhCong = await chepVaoBoNho(JSON.stringify(dong.item, null, 2));
    setTrangThaiChep({ key: dong.key, ok: thanhCong });
    if (henChep.current !== null) window.clearTimeout(henChep.current);
    henChep.current = window.setTimeout(() => setTrangThaiChep(null), 1800);
  }

  const nhatKy = useMemo(() => taoNhatKy(duLieu?.items ?? []), [duLieu]);
  const soTuan = new Set(nhatKy.map(d => d.tuan).filter(t => t >= 1 && t <= 4)).size;
  const tongLuot = nhatKy.length;
  const soLanDoiCach = nhatKy.filter(d => d.doiCach).length;
  const dsHienThi = useMemo(
    () => (boLoc === 'all' ? nhatKy : nhatKy.filter(d => d.tuan === boLoc)),
    [boLoc, nhatKy]
  );

  const dongBo =
    !trucTuyen || soCho > 0 ? 'LOCAL MODE' : dangTai ? 'SYNCING' : duLieu ? 'SYNCED' : 'STANDBY';
  const dongBoTone =
    dongBo === 'SYNCED'
      ? 'emerald'
      : dongBo === 'LOCAL MODE'
        ? 'violet'
        : dongBo === 'SYNCING'
          ? 'cyan'
          : 'muted';
  const dongBoNote = !trucTuyen
    ? 'Thiết bị đang ngoại tuyến'
    : soCho > 0
      ? `${soCho} bản ghi chờ gửi`
      : dangTai
        ? 'Đang đọc dữ liệu máy chủ…'
        : duLieu
          ? 'Không có bản ghi chờ gửi'
          : 'Chưa có dữ liệu máy chủ';

  const maHienThi = duLieu?.hocSinh.ma || maNhap.trim() || '—';
  const metaHienThi = duLieu
    ? `${duLieu.hocSinh.truong} · ${duLieu.hocSinh.lop}${
        duLieu.hocSinh.cheDo
          ? ` · Chế độ ${duLieu.hocSinh.cheDo === 'N' ? 'N (nâng cấp)' : 'G (gốc)'}`
          : ''
      }`
    : 'Nhập Mã tự tạo để tra cứu lịch sử của em.';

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
      <div className="tb">
        <header className="tb-hero">
          <div className="tb-hero-main">
            <p className="tb-kicker">PRIVATE PROGRESS // AGILITY LAB</p>
            <div className="tb-code-line">
              <span className="tb-code">{maHienThi}</span>
              {duLieu?.hocSinh.cheDo && (
                <span className="tb-mode-tag">+{duLieu.hocSinh.cheDo === 'N' ? 'N-MODE' : 'G-MODE'}</span>
              )}
            </div>
            <p className="tb-meta">{metaHienThi}</p>
          </div>
          <div className="tb-status-row" aria-label="Trạng thái phiên">
            <span
              className={`tb-pill tb-pill--${dongBoTone}`}
              aria-live="polite"
              title={dongBoNote}
            >
              {dongBo}
            </span>
            <span className="tb-pill tb-pill--violet" title="Chỉ dùng Mã tự tạo, không lưu họ tên.">
              ANONYMOUS LOG
            </span>
          </div>
        </header>

        {duLieu && (
          <section className="tb-telemetry" aria-label="Chỉ số tổng quan">
            <article className="tb-stat tb-stat--cyan">
              <div className="tb-stat-head">
                <span className="tb-stat-code">01</span>
                <span className="tb-stat-label">TUẦN HOÀN THÀNH</span>
              </div>
              <p className="tb-stat-value">
                {soTuan}
                <span className="tb-stat-unit">/4</span>
              </p>
              <p className="tb-stat-note">
                {soTuan === 4 ? 'Đã nộp đủ bốn tuần' : `Còn ${4 - soTuan} tuần để hoàn thành`}
              </p>
              <div className="tb-meter" aria-hidden="true">
                <i style={{ width: `${Math.min(100, (soTuan / 4) * 100)}%` }} />
              </div>
            </article>

            <article className="tb-stat tb-stat--emerald">
              <div className="tb-stat-head">
                <span className="tb-stat-code">02</span>
                <span className="tb-stat-label">LƯỢT XOAY CHIỀU</span>
              </div>
              <p className="tb-stat-value">{tongLuot}</p>
              <p className="tb-stat-note">Tổng lượt nộp trên bốn tuần</p>
            </article>

            <article className="tb-stat tb-stat--violet">
              <div className="tb-stat-head">
                <span className="tb-stat-code">03</span>
                <span className="tb-stat-label">LẦN ĐỔI CÁCH</span>
              </div>
              <p className="tb-stat-value">{soLanDoiCach}</p>
              <p className="tb-stat-note">{nhatKy.some(d => d.laN) ? 'Chọn góc nhìn mới ở N-mode' : 'Chỉ áp dụng ở N-mode'}</p>
            </article>

            <article className="tb-stat tb-stat--sync">
              <div className="tb-stat-head">
                <span className="tb-stat-code">04</span>
                <span className="tb-stat-label">TRẠNG THÁI ĐỒNG BỘ</span>
              </div>
              <p className="tb-stat-value tb-stat-value--status">
                <span className={`tb-pill tb-pill--${dongBoTone}`}>{dongBo}</span>
              </p>
              <p className="tb-stat-note">{dongBoNote}</p>
            </article>
          </section>
        )}

        {!duLieu && dangTai && (
          <>
            <div className="tb-telemetry" aria-hidden="true">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="tb-stat tb-stat--skeleton">
                  <span className="tb-skeleton-line tb-skeleton-line--short" />
                  <span className="tb-skeleton-line tb-skeleton-line--value" />
                  <span className="tb-skeleton-line" />
                </div>
              ))}
            </div>
            <span className="sr-only" role="status">
              Đang tải tiến bộ…
            </span>
          </>
        )}

        <form onSubmit={guiTraCuu} className="tb-query" aria-label="Tra cứu tiến bộ">
          <label htmlFor="ma-tra-cuu" className="tb-query-label">
            Mã tự tạo của em
          </label>
          <div className="tb-query-row">
            <input
              id="ma-tra-cuu"
              className="tb-input"
              value={maNhap}
              onChange={e => setMaNhap(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="Ví dụ HS-10A1-01"
              aria-describedby="tb-query-help"
            />
            <button
              type="submit"
              className="tb-button tb-button--primary"
              disabled={dangTai || !maNhap.trim()}
            >
              {dangTai ? 'Đang tra cứu…' : 'Xem tiến bộ'}
            </button>
          </div>
          <p id="tb-query-help" className="tb-query-help">
            Hệ thống chỉ dùng Mã tự tạo, không dùng họ tên. Chỉ mã gắn với tài khoản đang đăng nhập mới xem
            được dữ liệu.
          </p>
        </form>

        {loi && (
          <p role="alert" className="tb-alert">
            {loi}
          </p>
        )}

        {duLieu && (
          <>
            <section className="tb-feed" aria-labelledby="tb-feed-title">
              <div className="tb-feed-head">
                <div>
                  <p className="tb-kicker">DIRECTORY FEED // LATEST UPDATES</p>
                  <h2 id="tb-feed-title" className="tb-feed-title">
                    Nhật ký đã nộp
                  </h2>
                </div>
                <span className="tb-feed-count">{nhatKy.length} bản ghi</span>
              </div>

              <div className="tb-filters" role="group" aria-label="Lọc nhật ký theo tuần">
                <button
                  type="button"
                  className={`tb-filter ${boLoc === 'all' ? 'is-active' : ''}`}
                  aria-pressed={boLoc === 'all'}
                  onClick={() => setBoLoc('all')}
                >
                  Tất cả
                  <b>{nhatKy.length}</b>
                </button>
                {CAC_TUAN.map(tuan => (
                  <button
                    key={tuan}
                    type="button"
                    className={`tb-filter ${boLoc === tuan ? 'is-active' : ''}`}
                    aria-pressed={boLoc === tuan}
                    onClick={() => setBoLoc(tuan)}
                  >
                    Tuần {tuan}
                    <b>{nhatKy.filter(d => d.tuan === tuan).length}</b>
                  </button>
                ))}
              </div>

              {nhatKy.length === 0 ? (
                <div className="tb-empty">
                  <span className="tb-empty-code">LOG // EMPTY</span>
                  <p>Chưa có nhật ký nào.</p>
                  <span>Hoàn thành một tuần để lưu trải nghiệm của em ở đây.</span>
                </div>
              ) : dsHienThi.length === 0 ? (
                <div className="tb-empty">
                  <span className="tb-empty-code">LOG // WEEK EMPTY</span>
                  <p>Tuần này chưa có bài nộp.</p>
                  <span>Chọn “Tất cả” để xem các tuần khác.</span>
                </div>
              ) : (
                <ul className="tb-list">
                  {dsHienThi.map(dong => {
                    const mo = Boolean(moChiTiet[dong.key]);
                    const daChep = trangThaiChep?.key === dong.key;
                    const chepOk = daChep && trangThaiChep?.ok === true;
                    const thoiGian = dinhDangNgay(dong.thoiGian);
                    const tieuDe = `Tuần ${dong.tuan}${dong.tenTuan ? ` · ${dong.tenTuan}` : ''}`;
                    const chiTietId = `tb-detail-${dong.stt}`;
                    return (
                      <li key={dong.key} className="tb-row">
                        <div className="tb-row-head">
                          <span className="tb-row-week">W{dong.tuan < 10 ? `0${dong.tuan}` : dong.tuan}</span>
                          <div className="tb-row-main">
                            <p className="tb-row-title">{tieuDe}</p>
                            <p className="tb-row-sub">Lần nộp {dong.lanNop}</p>
                            <div className="tb-row-tags" aria-label="Nhãn phân loại">
                              <span className="tb-tag tb-tag--cyan">+TUẦN {dong.tuan}</span>
                              <span className={`tb-tag ${dong.laN ? 'tb-tag--violet' : 'tb-tag--slate'}`}>
                                +{dong.laN ? 'N' : 'G'}
                              </span>
                              {dong.doiCach && <span className="tb-tag tb-tag--emerald">+ĐỔI CÁCH</span>}
                              {dong.daChe && <span className="tb-tag tb-tag--amber">+ĐÃ CHE</span>}
                              {dong.coAnh && <span className="tb-tag tb-tag--violet">+ẢNH</span>}
                            </div>
                          </div>
                          <div className="tb-row-side">
                            <time className="tb-row-time" dateTime={dong.thoiGian || undefined}>
                              {thoiGian || 'Không rõ thời gian'}
                            </time>
                            <div className="tb-row-actions">
                              <button
                                type="button"
                                className="tb-action"
                                aria-expanded={mo}
                                aria-controls={mo ? chiTietId : undefined}
                                onClick={() => toggleChiTiet(dong.key)}
                              >
                                <IcoMat className="tb-action-icon" />
                                {mo ? 'Thu gọn' : 'Xem chi tiết'}
                              </button>
                              <button
                                type="button"
                                className="tb-action tb-action--emerald"
                                onClick={() => xuatCsv(dong)}
                                title="Tải bản ghi này dưới dạng CSV"
                              >
                                <IcoTai className="tb-action-icon" />
                                Xuất CSV
                              </button>
                              <button
                                type="button"
                                className={`tb-action ${daChep && chepOk ? 'is-done' : ''}`}
                                onClick={() => void chepJson(dong)}
                                title="Sao chép toàn bộ bản ghi dưới dạng JSON"
                              >
                                {chepOk ? (
                                  <IcoCheck className="tb-action-icon" />
                                ) : (
                                  <IcoChep className="tb-action-icon" />
                                )}
                                <span aria-live="polite">
                                  {daChep ? (chepOk ? 'Đã chép ✓' : 'Lỗi chép') : 'Sao chép JSON'}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {mo && (
                          <div
                            id={chiTietId}
                            className="tb-row-detail"
                            role="region"
                            aria-label={`Chi tiết ${tieuDe}, lần nộp ${dong.lanNop}`}
                          >
                            <ChiTietBai item={dong.item} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <p className="tb-foot">
              Bài đã nộp không sửa được. Muốn làm khác thì vào tuần đó và chọn “Làm lượt mới”.
            </p>
          </>
        )}
      </div>
    </AppShell>
  );
}
