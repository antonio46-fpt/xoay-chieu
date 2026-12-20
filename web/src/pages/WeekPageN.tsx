/**
 * Màn hình làm bài một tuần — CHẾ ĐỘ N (Nâng cấp).
 *
 * Luồng: Thẻ trục (đầu tuần) → Thử (Gợi ý 3 mức, mở tuần tự) → Nghĩ
 * (Nhật ký 3 dòng) → Nói (Cầu nối 3 nhịp) → Chia sẻ (Hỏi 1 – Nhận 1 – Sửa 1,
 * tuần 4 có thêm Bản 1/Bản 2 dạng văn bản hoặc ảnh).
 *
 * Chế độ G dùng WeekPage.tsx (giữ nguyên hoàn toàn). Trang này chỉ được mở
 * khi lớp của học sinh có `che_do = 'N'` theo dữ liệu máy chủ.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './WeekPageN.css';
import { ApiError, api, type KetQuaNopBai, type TongQuan } from '../api/client';
import { demTu, layTuan, PHIEN_BAN_NOI_DUNG } from '../content';
import {
  CAU_MO_DAU_NGHI,
  DOI_CACH_TRA_LOI_OPTIONS,
  MIN_TU_THU_N,
  VI_SAO_OPTIONS,
  mucGoiYToiDa
} from '../content/nangCao';
import { xepCho } from '../lib/queue';
import { duongAnh, nenVaTaiAnh } from '../lib/anh';
import { docNhapTrenMay, luuNhapTrenMay, xoaNhapTrenMay } from '../lib/nhap';

type Props = {
  tuan: number;
  /** Mã tự tạo của học sinh — dùng làm khoá bản nháp tạm trên máy. */
  ma: string;
  onThoat: () => void;
  onDaNop: () => void;
  /** Trạng thái tuần này từ tổng quan, để biết đã nộp trước đó chưa. */
  trangThai?: TongQuan['cacTuan'][number];
};

type TrangThaiLuu = 'chua-luu' | 'dang-luu' | 'da-luu' | 'loi';
type KhoaBan = 'ban_1' | 'ban_2';

const NHAN_LUU: Record<TrangThaiLuu, string> = {
  'chua-luu': 'Chưa có thay đổi',
  'dang-luu': 'Đang lưu…',
  'da-luu': 'Đã lưu',
  loi: 'Chưa lưu được – kiểm tra mạng'
};

const BUOC_N = ['Thử', 'Nghĩ', 'Nói', 'Chia sẻ'] as const;

/** Khoá bản nháp mặc định theo từng loại nội dung Bản 1/Bản 2. */
function kieuBan(giaTri: Record<string, string>, ban: KhoaBan): 'text' | 'image' {
  return giaTri[`${ban}_kieu`] === 'image' ? 'image' : 'text';
}

type PropsKhoiBan = {
  so: 1 | 2;
  giaTri: Record<string, string>;
  datGiaTri: (key: string, value: string) => void;
  dangTai: boolean;
  loi: string | null;
  onChonAnh: (ban: KhoaBan, file: File) => void;
  onXoaAnh: (ban: KhoaBan) => void;
};

type TrangThaiChep = 'idle' | 'da-chep' | 'loi';

/** Copy text với fallback cho trình duyệt/môi trường chưa có Clipboard API. */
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

function IcoKhoa({ className = '' }: { className?: string }): JSX.Element {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      <path d="M12 15v2" />
    </svg>
  );
}

function IcoChep({ className = '' }: { className?: string }): JSX.Element {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="16"
      height="16"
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
      width="16"
      height="16"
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

function IcoDoiCach({ className = '' }: { className?: string }): JSX.Element {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h9" />
      <path d="m10 4 3 3-3 3" />
      <path d="M20 17h-9" />
      <path d="m14 14-3 3 3 3" />
    </svg>
  );
}

function IcoInsight({ className = '' }: { className?: string }): JSX.Element {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" />
      <path d="M18.5 15.5l.7 1.9 1.8.6-1.8.8-.7 1.7-.7-1.7-1.8-.8 1.8-.6.7-1.9z" />
    </svg>
  );
}

function KhoiNguyenLi({ noiDung }: { noiDung: string | null }): JSX.Element {
  return (
    <aside className="xc-advisory" aria-label="Nguyên lý từ giảng viên">
      <div className="xc-advisory-head">
        <span className="xc-advisory-icon" aria-hidden="true">
          <IcoInsight />
        </span>
        <div className="min-w-0 flex-1">
          <p className="xc-mono-label">ADVISORY // INSIGHT</p>
          <h3 className="xc-advisory-title">Nguyên lý từ giảng viên</h3>
        </div>
        <span className="xc-state-chip xc-state-chip--emerald">INSIGHT</span>
      </div>
      <p className="xc-advisory-body">{noiDung || 'Giáo viên chưa nhập phần này cho tuần này.'}</p>
    </aside>
  );
}

function KhoiBan({ so, giaTri, datGiaTri, dangTai, loi, onChonAnh, onXoaAnh }: PropsKhoiBan): JSX.Element {
  const ban: KhoaBan = so === 1 ? 'ban_1' : 'ban_2';
  const kieu = kieuBan(giaTri, ban);
  const anhId = giaTri[`${ban}_anh`] ?? '';
  const inputId = `n-${ban}_file`;
  const textId = `n-${ban}_van_ban`;
  const vanBan = giaTri[`${ban}_van_ban`] ?? '';
  const coNoiDung = kieu === 'text' ? vanBan.trim().length > 0 : Boolean(anhId);
  const urlAnh = anhId ? duongAnh(anhId) : '';

  const [trangThaiChep, setTrangThaiChep] = useState<TrangThaiChep>('idle');
  const henGioChep = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (henGioChep.current !== null) window.clearTimeout(henGioChep.current);
    };
  }, []);

  function doiKieu(moi: 'text' | 'image'): void {
    if (henGioChep.current !== null) {
      window.clearTimeout(henGioChep.current);
      henGioChep.current = null;
    }
    setTrangThaiChep('idle');
    datGiaTri(`${ban}_kieu`, moi);
  }

  async function saoChep(): Promise<void> {
    const duLieu =
      kieu === 'image' ? (anhId ? new URL(duongAnh(anhId), window.location.origin).href : '') : vanBan;
    if (!duLieu.trim()) return;
    const thanhCong = await chepVaoBoNho(duLieu);
    setTrangThaiChep(thanhCong ? 'da-chep' : 'loi');
    if (henGioChep.current !== null) window.clearTimeout(henGioChep.current);
    henGioChep.current = window.setTimeout(() => setTrangThaiChep('idle'), 1800);
  }

  return (
    <section className="xc-draft-card">
      <div className="xc-draft-head">
        <div>
          <p className="xc-mono-label">DRAFT // BẢN 0{so}</p>
          <h3 className="xc-draft-title">Bản {so}</h3>
        </div>
        <div
          role="group"
          aria-label={`Kiểu nội dung Bản ${so}`}
          className="xc-segmented"
        >
          <button
            type="button"
            aria-pressed={kieu === 'text'}
            onClick={() => doiKieu('text')}
            className={`xc-segmented-btn ${kieu === 'text' ? 'is-active' : ''}`}
          >
            Văn bản
          </button>
          <button
            type="button"
            aria-pressed={kieu === 'image'}
            onClick={() => doiKieu('image')}
            className={`xc-segmented-btn ${kieu === 'image' ? 'is-active' : ''}`}
          >
            Hình ảnh
          </button>
        </div>
      </div>

      {kieu === 'text' ? (
        <div className="xc-draft-editor">
          <label htmlFor={textId} className="xc-label">
            Nội dung Bản {so}
          </label>
          <textarea
            id={textId}
            className="field-input xc-draft-textarea"
            maxLength={6000}
            placeholder={`Viết nội dung Bản ${so} của em…`}
            value={vanBan}
            onChange={e => datGiaTri(`${ban}_van_ban`, e.target.value)}
          />
          <div className="xc-counter">{vanBan.length}/6000</div>
        </div>
      ) : (
        <div className="xc-draft-editor">
          <label htmlFor={inputId} className="xc-label">
            Ảnh Bản {so}
          </label>
          <input
            id={inputId}
            type="file"
            accept="image/*"
            disabled={dangTai}
            className="xc-file"
            onChange={e => {
              const tep = e.currentTarget.files?.[0];
              e.currentTarget.value = '';
              if (tep) onChonAnh(ban, tep);
            }}
          />
          <p className="xc-draft-help">
            Ảnh được nén ngay trên máy (cạnh dài tối đa 1280px, thường dưới 1,5 MB) trước khi tải lên để tiết kiệm
            dữ liệu di động.
          </p>
          {dangTai && (
            <p className="xc-draft-loading" role="status">
              Đang nén và tải ảnh…
            </p>
          )}
          {loi && (
            <p role="alert" className="xc-draft-error">
              {loi}
            </p>
          )}
        </div>
      )}

      <div className="xc-draft-preview">
        <div className="xc-preview-head">
          <p className="xc-mono-label">PREVIEW // {kieu === 'text' ? 'TEXT' : 'IMAGE'}</p>
          <div className="xc-preview-actions">
            {kieu === 'image' && anhId && (
              <button
                type="button"
                className="xc-text-btn"
                onClick={() => {
                  setTrangThaiChep('idle');
                  onXoaAnh(ban);
                }}
                disabled={dangTai}
              >
                Xoá ảnh
              </button>
            )}
            <button
              type="button"
              className="xc-copy-btn"
              disabled={!coNoiDung}
              data-state={trangThaiChep}
              onClick={() => void saoChep()}
              aria-label={`Sao chép ${kieu === 'text' ? 'nội dung văn bản' : 'liên kết ảnh'} Bản ${so}`}
            >
              {trangThaiChep === 'da-chep' ? (
                <IcoCheck className="xc-copy-icon" />
              ) : (
                <IcoChep className="xc-copy-icon" />
              )}
              <span className="xc-copy-state" aria-live="polite">
                {trangThaiChep === 'da-chep'
                  ? 'COPIED ✓'
                  : trangThaiChep === 'loi'
                    ? 'COPY FAILED'
                    : kieu === 'image'
                      ? 'COPY LINK'
                      : 'COPY'}
              </span>
            </button>
          </div>
        </div>
        {kieu === 'text' ? (
          <div className={`xc-preview-canvas xc-preview-canvas--text ${coNoiDung ? '' : 'is-empty'}`}>
            {coNoiDung ? <p>{vanBan}</p> : <p>Bản xem trước sẽ xuất hiện khi em viết…</p>}
          </div>
        ) : (
          <div className={`xc-preview-canvas xc-preview-canvas--image ${anhId ? '' : 'is-empty'}`}>
            {anhId ? (
              <img src={urlAnh} alt={`Ảnh Bản ${so}`} loading="lazy" decoding="async" />
            ) : (
              <p>Ảnh xem trước sẽ xuất hiện sau khi em tải ảnh lên.</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}


export default function WeekPageN({ tuan, ma, onThoat, onDaNop, trangThai }: Props): JSX.Element {
  const duLieuTuan = useMemo(() => layTuan(tuan), [tuan]);

  const [giaTri, setGiaTri] = useState<Record<string, string>>({});
  const [chiSoBuoc, setChiSoBuoc] = useState(0);
  const [revision, setRevision] = useState(0);
  const [trangThaiLuu, setTrangThaiLuu] = useState<TrangThaiLuu>('chua-luu');
  const [dangTai, setDangTai] = useState(true);
  const [loiXungDot, setLoiXungDot] = useState<string | null>(null);
  const [dangNop, setDangNop] = useState(false);
  const [loiNop, setLoiNop] = useState<string | null>(null);
  const [daNopXong, setDaNopXong] = useState(false);
  const [nguyenLi, setNguyenLi] = useState<string | null>(null);
  const [soLanDan, setSoLanDan] = useState(0);
  const [khoiPhucMay, setKhoiPhucMay] = useState(false);
  const [anhDangTai, setAnhDangTai] = useState<Record<string, boolean>>({});
  const [loiAnh, setLoiAnh] = useState<Record<string, string | null>>({});

  const mutationId = useRef<string>(crypto.randomUUID());
  const submissionId = useRef<string>(crypto.randomUUID());
  const henGioLuu = useRef<number | null>(null);
  const giaTriMoiNhat = useRef<Record<string, string>>({});

  // ------------------------------------------------------- tải bản nháp
  // Bản lưu tạm trên máy được khôi phục nếu mới hơn bản máy chủ (mất mạng /
  // trình duyệt yếu tự tải lại giữa chừng).
  useEffect(() => {
    let huy = false;
    setDangTai(true);
    const nhapMay = docNhapTrenMay(ma, tuan);
    if (nhapMay) {
      setGiaTri(nhapMay.giaTri);
      giaTriMoiNhat.current = nhapMay.giaTri;
    }

    api<{ revision: number; cacO: Record<string, string>; capNhatLuc?: string | null }>(`/api/me/drafts/${tuan}`)
      .then(kq => {
        if (huy) return;
        // Đọc lại bản tạm mới nhất: học sinh có thể vừa gõ trong lúc chờ máy chủ.
        const banMayMoiNhat = docNhapTrenMay(ma, tuan) ?? nhapMay;
        const lucMayChu = kq.capNhatLuc ? Date.parse(kq.capNhatLuc) : 0;
        const mayMoiHon = Boolean(banMayMoiNhat && banMayMoiNhat.capNhatLuc > lucMayChu);
        const giaTriDung = mayMoiHon && banMayMoiNhat ? banMayMoiNhat.giaTri : (kq.cacO ?? {});
        setRevision(kq.revision);
        setGiaTri(giaTriDung);
        giaTriMoiNhat.current = giaTriDung;

        if (mayMoiHon && banMayMoiNhat) {
          setKhoiPhucMay(true);
          setTrangThaiLuu('chua-luu');
          void api<{ revision: number }>(`/api/me/drafts/${tuan}`, {
            method: 'PUT',
            body: {
              tuan,
              mutationId: mutationId.current,
              expectedRevision: kq.revision,
              cac_o: banMayMoiNhat.giaTri
            }
          })
            .then(kqLuu => {
              if (huy) return;
              setRevision(kqLuu.revision);
              setTrangThaiLuu('da-luu');
            })
            .catch((e: unknown) => {
              if (!huy && e instanceof ApiError && e.code === 'XUNG_DOT_PHIEN_BAN') {
                setLoiXungDot(
                  'Bản nháp đã đổi ở thiết bị khác. Bản trên máy chủ đang mới hơn — hãy tải lại để tránh ghi đè.'
                );
              }
              if (!huy) setTrangThaiLuu('loi');
            });
        } else {
          setTrangThaiLuu(kq.revision > 0 ? 'da-luu' : 'chua-luu');
          if (banMayMoiNhat) {
            luuNhapTrenMay(ma, tuan, giaTriDung, lucMayChu || Date.now());
          }
        }
      })
      .catch(() => {
        if (huy) return;
        const banMay = docNhapTrenMay(ma, tuan) ?? nhapMay;
        if (banMay) {
          setGiaTri(banMay.giaTri);
          giaTriMoiNhat.current = banMay.giaTri;
          setKhoiPhucMay(true);
          setTrangThaiLuu('loi');
        }
        setLoiXungDot(
          banMay
            ? 'Không tải được bản nháp trên máy chủ. Đã khôi phục bản lưu tạm trên máy này — bạn vẫn có thể làm bài và nộp.'
            : 'Không tải được bản nháp. Bạn vẫn có thể làm bài và nộp.'
        );
      })
      .finally(() => {
        if (!huy) setDangTai(false);
      });
    return () => {
      huy = true;
    };
  }, [ma, tuan]);

  // ---------------------------------------------------------- lưu nháp
  const luuNhap = useCallback(async (): Promise<void> => {
    setTrangThaiLuu('dang-luu');
    try {
      const kq = await api<{ revision: number }>(`/api/me/drafts/${tuan}`, {
        method: 'PUT',
        body: {
          tuan,
          mutationId: mutationId.current,
          expectedRevision: revision,
          cac_o: giaTriMoiNhat.current
        }
      });
      setRevision(kq.revision);
      setTrangThaiLuu('da-luu');
      setLoiXungDot(null);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'XUNG_DOT_PHIEN_BAN') {
        setLoiXungDot(
          'Bản nháp của bạn đã được sửa ở một thiết bị khác. Bản trên máy chủ đang mới hơn — hãy tải lại để tránh ghi đè.'
        );
        setTrangThaiLuu('loi');
        return;
      }
      setTrangThaiLuu('loi');
    }
  }, [revision, tuan]);

  function datGiaTri(key: string, value: string): void {
    const moi = { ...giaTriMoiNhat.current, [key]: value };
    giaTriMoiNhat.current = moi;
    setGiaTri(moi);
    // Ghi ngay xuống máy để không mất chữ nếu trình duyệt tải lại đột ngột.
    luuNhapTrenMay(ma, tuan, moi);
    if (henGioLuu.current !== null) window.clearTimeout(henGioLuu.current);
    henGioLuu.current = window.setTimeout(() => {
      void luuNhap();
    }, 1200);
  }

  useEffect(() => {
    return () => {
      if (henGioLuu.current !== null) window.clearTimeout(henGioLuu.current);
    };
  }, []);

  // Đếm số lần dán: dữ liệu cho nhóm nghiên cứu, không phải hình phạt.
  useEffect(() => {
    function khiDan(): void {
      setSoLanDan(n => n + 1);
    }
    document.addEventListener('paste', khiDan);
    return () => document.removeEventListener('paste', khiDan);
  }, []);

  const emChonDoiCach = giaTri.doi_cach_lam === '1';
  // Khung góc nhìn mới giữ thêm 200ms khi đóng để chuyển động mượt; dữ liệu vẫn do doi_cach_lam quyết định.
  const [panelDoiCach, setPanelDoiCach] = useState<'an' | 'hien' | 'dong'>(emChonDoiCach ? 'hien' : 'an');
  useEffect(() => {
    if (emChonDoiCach) setPanelDoiCach('hien');
    else setPanelDoiCach(trang => (trang === 'hien' ? 'dong' : trang));
  }, [emChonDoiCach]);
  useEffect(() => {
    if (panelDoiCach !== 'dong') return;
    const giamChuyenDong = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const hen = window.setTimeout(() => setPanelDoiCach('an'), giamChuyenDong ? 0 : 200);
    return () => window.clearTimeout(hen);
  }, [panelDoiCach]);

  if (!duLieuTuan) {
    return (
      <div className="xc-n grid min-h-screen place-items-center px-4">
        <p className="card">Không tìm thấy nội dung tuần {tuan}.</p>
      </div>
    );
  }

  // ------------------------------------------------------- dữ liệu dẫn xuất
  const goiYDay = duLieuTuan.goi_y_muc ?? [];
  const mucToiDa = mucGoiYToiDa(tuan);
  const maxMo = Math.min(mucToiDa, goiYDay.length);
  const mucDaMo = Math.max(0, Math.min(maxMo, Number.parseInt(giaTri.goi_y_muc ?? '0', 10) || 0));
  const thuHopLe = demTu(giaTri.thu_lam ?? '') >= MIN_TU_THU_N;
  const nghiViSao = giaTri.nghi_vi_sao ?? '';
  const cauMoDau = tuan <= 2 ? CAU_MO_DAU_NGHI[tuan] : undefined;
  const daNopTruocDo = trangThai?.daNop ?? false;
  const buocThu = duLieuTuan.steps.find(s => s.stage === 'Thử');
  const nhipMot = (giaTri.noi_giong_nhau ?? '').trim().length > 0;
  const nhipHai = (giaTri.noi_nguyen_li ?? '').trim().length > 0;
  const nhipBa = (giaTri.noi_dung_khac ?? '').trim().length > 0;
  const soNhipDaXong = [nhipMot, nhipHai, nhipBa].filter(Boolean).length;

  function moGoiY(): void {
    if (!thuHopLe || mucDaMo >= maxMo) return;
    datGiaTri('goi_y_muc', String(mucDaMo + 1));
  }

  async function chonAnh(ban: KhoaBan, file: File): Promise<void> {
    setAnhDangTai(truoc => ({ ...truoc, [ban]: true }));
    setLoiAnh(truoc => ({ ...truoc, [ban]: null }));
    try {
      const kq = await nenVaTaiAnh(file);
      datGiaTri(`${ban}_anh`, kq.id);
      datGiaTri(`${ban}_kieu`, 'image');
    } catch (e) {
      setLoiAnh(truoc => ({
        ...truoc,
        [ban]: e instanceof ApiError ? e.message : 'Không tải được ảnh. Kiểm tra mạng rồi thử lại.'
      }));
    } finally {
      setAnhDangTai(truoc => ({ ...truoc, [ban]: false }));
    }
  }

  function xoaAnh(ban: KhoaBan): void {
    datGiaTri(`${ban}_anh`, '');
  }

  // -------------------------------------------------------------- kiểm tra
  const banHopLe = (ban: KhoaBan): boolean => {
    if (kieuBan(giaTri, ban) === 'image') return Boolean(giaTri[`${ban}_anh`]);
    return Boolean((giaTri[`${ban}_van_ban`] ?? '').trim());
  };

  const thieu: string[] = [];
  if (!(giaTri.truc_muc_tieu ?? '').trim()) thieu.push('Thẻ trục — Mục tiêu');
  if (!(giaTri.truc_tro_ngai ?? '').trim()) thieu.push('Thẻ trục — Trở ngại');
  if (!(giaTri.truc_ke_hoach ?? '').trim()) thieu.push('Thẻ trục — Kế hoạch');
  if (emChonDoiCach) {
    if (!(DOI_CACH_TRA_LOI_OPTIONS as readonly string[]).includes(giaTri.doi_cach_tra_loi ?? '')) {
      thieu.push('Đổi cách tiếp cận — Cách mới có giúp đạt mục tiêu không?');
    }
    if (!(giaTri.doi_cach_ly_do ?? '').trim()) thieu.push('Đổi cách tiếp cận — Lý do');
  }
  if (!thuHopLe) thieu.push(`Thử — Em đã thử gì? (ít nhất ${MIN_TU_THU_N} từ)`);
  if (!(giaTri.nghi_vap ?? '').trim()) thieu.push('Nghĩ — Vấp ở đâu');
  if (!(VI_SAO_OPTIONS as readonly string[]).includes(nghiViSao)) thieu.push('Nghĩ — Vì sao');
  if (!(giaTri.nghi_lan_sau ?? '').trim()) thieu.push('Nghĩ — Lần sau "Nếu... thì em sẽ..."');
  if (tuan >= 3 && !(giaTri.cau_hoi_tu_dat ?? '').trim()) thieu.push('Nghĩ — Em tự đặt một câu hỏi');
  if (!(giaTri.noi_giong_nhau ?? '').trim()) thieu.push('Nói — Giống nhau ở đâu?');
  if (!(giaTri.noi_nguyen_li ?? '').trim()) thieu.push('Nói — Nguyên lí là gì?');
  if (!(giaTri.noi_dung_khac ?? '').trim()) thieu.push('Nói — Dùng được ở đâu khác?');
  if (!(giaTri.chia_se_hoi ?? '').trim()) thieu.push('Chia sẻ — Câu em hỏi bạn');
  if (!(giaTri.chia_se_nhan ?? '').trim()) thieu.push('Chia sẻ — Góp ý em nhận được');
  if (!(giaTri.chia_se_sua ?? '').trim()) thieu.push('Chia sẻ — Em đã sửa chỗ nào');
  if (tuan === 4) {
    if (!banHopLe('ban_1')) thieu.push('Tuần 4 — Bản 1 (văn bản hoặc ảnh)');
    if (!banHopLe('ban_2')) thieu.push('Tuần 4 — Bản 2 (văn bản hoặc ảnh)');
  }

  // --------------------------------------------------------------- dữ liệu gửi
  function duLieuNop(): Record<string, unknown> {
    const laTuan4 = tuan === 4;
    const banTheoKieu = (ban: KhoaBan): Record<string, string | null> => {
      if (!laTuan4) return { [`${ban}_van_ban`]: null, [`${ban}_anh`]: null };
      if (kieuBan(giaTri, ban) === 'image') {
        return { [`${ban}_van_ban`]: null, [`${ban}_anh`]: giaTri[`${ban}_anh`] || null };
      }
      return {
        [`${ban}_van_ban`]: (giaTri[`${ban}_van_ban`] ?? '').trim() || null,
        [`${ban}_anh`]: null
      };
    };

    return {
      tuan,
      buoi: String(tuan),
      truc_muc_tieu: (giaTri.truc_muc_tieu ?? '').trim(),
      truc_tro_ngai: (giaTri.truc_tro_ngai ?? '').trim(),
      truc_ke_hoach: (giaTri.truc_ke_hoach ?? '').trim(),
      doi_cach_lam: emChonDoiCach,
      doi_cach_tra_loi: emChonDoiCach ? (giaTri.doi_cach_tra_loi ?? '') : null,
      doi_cach_ly_do: emChonDoiCach ? (giaTri.doi_cach_ly_do ?? '').trim() : null,
      goi_y_muc: mucDaMo,
      thu_lam: (giaTri.thu_lam ?? '').trim(),
      nghi_vap: (giaTri.nghi_vap ?? '').trim(),
      nghi_vi_sao: nghiViSao,
      nghi_vi_sao_khac: nghiViSao === 'Khác' ? (giaTri.nghi_vi_sao_khac ?? '').trim() : null,
      nghi_lan_sau: (giaTri.nghi_lan_sau ?? '').trim(),
      cau_hoi_tu_dat: tuan >= 3 ? (giaTri.cau_hoi_tu_dat ?? '').trim() : null,
      noi_giong_nhau: (giaTri.noi_giong_nhau ?? '').trim(),
      noi_nguyen_li: (giaTri.noi_nguyen_li ?? '').trim(),
      noi_dung_khac: (giaTri.noi_dung_khac ?? '').trim(),
      chia_se_hoi: (giaTri.chia_se_hoi ?? '').trim(),
      chia_se_nhan: (giaTri.chia_se_nhan ?? '').trim(),
      chia_se_sua: (giaTri.chia_se_sua ?? '').trim(),
      ...banTheoKieu('ban_1'),
      ...banTheoKieu('ban_2'),
      thoi_luong_giay: (duLieuTuan?.duration ?? 0) * 60,
      phien_ban_app: '4.0.0',
      phien_ban_noi_dung: PHIEN_BAN_NOI_DUNG,
      so_lan_dan: soLanDan
    };
  }

  async function nopBai(): Promise<void> {
    if (dangNop) return;
    setLoiNop(null);
    setDangNop(true);
    const duLieuGui = duLieuNop();

    try {
      const kq = await api<KetQuaNopBai>('/api/me/submissions', {
        method: 'POST',
        body: { id: submissionId.current, ...duLieuGui }
      });
      xoaNhapTrenMay(ma, tuan);
      setDaNopXong(true);
      if (typeof kq.nguyenLiGiaoVien === 'string') setNguyenLi(kq.nguyenLiGiaoVien);
      onDaNop();
    } catch (e) {
      if (e instanceof ApiError && (e.status === 0 || e.status >= 500)) {
        xepCho(submissionId.current, tuan, duLieuGui);
        setLoiNop(
          'Chưa gửi được vì mất kết nối. Bài đã được giữ trên máy này và sẽ tự gửi lại khi có mạng — bạn có thể đóng trang.'
        );
      } else if (e instanceof ApiError) {
        setLoiNop([e.message, ...e.chiTiet].join(' '));
      } else {
        setLoiNop('Chưa nộp được. Vui lòng thử lại.');
      }
    } finally {
      setDangNop(false);
    }
  }

  const laBuocCuoi = chiSoBuoc === BUOC_N.length - 1;
  const sttGiaTri = (key: string): string => giaTri[key] ?? '';

  return (
    <div className="xc-n relative min-h-screen">
      <header className="xc-n-topbar">
        <div className="xc-n-topbar-inner">
          <button type="button" onClick={onThoat} className="xc-n-back">
            ← Về trang chính
          </button>
          <span className="xc-n-save" data-state={trangThaiLuu} aria-live="polite">
            {NHAN_LUU[trangThaiLuu]}
          </span>
        </div>
      </header>

      <main className="xc-n-main">
        <div className="xc-n-pagehead">
          <p className="xc-n-eyebrow">Tuần {tuan} · {duLieuTuan.title}</p>
          <h1 className="xc-n-title">
            Bước {chiSoBuoc + 1}/4 · {BUOC_N[chiSoBuoc]}
          </h1>
        </div>

        {/* Thẻ trục tuần — Featured Asset Card */}
        <section
          className="card xc-axis-card mt-4"
          aria-labelledby="the-truc-title"
          data-view={emChonDoiCach ? 'alt' : 'base'}
        >
          <div className="xc-axis-top">
            <div className="xc-axis-meta">
              <span className="xc-axis-code">AXIS // W0{tuan}</span>
              <span className="xc-state-chip xc-state-chip--cyan">
                {emChonDoiCach ? 'GÓC NHÌN MỚI' : 'ACTIVE'}
              </span>
            </div>
            <button
              type="button"
              aria-expanded={emChonDoiCach}
              aria-controls={emChonDoiCach ? 'xc-axis-alternate' : undefined}
              onClick={() => datGiaTri('doi_cach_lam', emChonDoiCach ? '' : '1')}
              className={`xc-tactical-btn ${emChonDoiCach ? 'is-active' : ''}`}
            >
              <span className="xc-tactical-icon" aria-hidden="true">
                <IcoDoiCach />
              </span>
              <span className="xc-tactical-copy">
                <span className="xc-tactical-label">Đổi cách tiếp cận</span>
                <span className="xc-tactical-sub">
                  {emChonDoiCach ? 'ĐANG MỞ GÓC NHÌN MỚI' : 'MỞ GÓC NHÌN THỨ HAI'}
                </span>
              </span>
            </button>
          </div>

          <div className="xc-axis-title-block">
            <p className="xc-mono-label">FEATURED AXIS</p>
            <h2 id="the-truc-title" className="xc-axis-title">
              Thẻ trục tuần
            </h2>
            <p className="xc-axis-subtitle">{duLieuTuan.title}</p>
          </div>

          <div className="xc-axis-situation">
            <div className="xc-axis-situation-head">
              <span className="xc-mono-label">TÌNH HUỐNG // W0{tuan}</span>
              <span className="xc-tag xc-tag--cyan">{duLieuTuan.focus}</span>
            </div>
            {duLieuTuan.letter?.cau_hoi_lon && (
              <p className="xc-axis-question">“{duLieuTuan.letter.cau_hoi_lon}”</p>
            )}
            <p className="xc-axis-note">
              Ghi ngắn gọn: em muốn đạt gì trong tuần này, điều gì có thể cản em, và kế hoạch "Nếu... thì em sẽ...".
            </p>
          </div>

          <div className="xc-axis-fields">
            <div className="xc-axis-field">
              <label htmlFor="n-truc_muc_tieu" className="xc-field-label">
                <span className="xc-field-no">01</span>
                <span>Mục tiêu</span>
              </label>
              <textarea
                id="n-truc_muc_tieu"
                className="field-input xc-axis-textarea"
                maxLength={6000}
                placeholder="Tuần này em muốn đạt được điều gì?"
                value={sttGiaTri('truc_muc_tieu')}
                onChange={e => datGiaTri('truc_muc_tieu', e.target.value)}
              />
            </div>

            <div className="xc-axis-field">
              <label htmlFor="n-truc_tro_ngai" className="xc-field-label">
                <span className="xc-field-no">02</span>
                <span>Trở ngại</span>
              </label>
              <textarea
                id="n-truc_tro_ngai"
                className="field-input xc-axis-textarea"
                maxLength={6000}
                placeholder="Điều gì có thể làm em chậm lại hoặc bỏ dở?"
                value={sttGiaTri('truc_tro_ngai')}
                onChange={e => datGiaTri('truc_tro_ngai', e.target.value)}
              />
            </div>

            <div className="xc-axis-field">
              <label htmlFor="n-truc_ke_hoach" className="xc-field-label">
                <span className="xc-field-no">03</span>
                <span>Kế hoạch "Nếu... thì em sẽ..."</span>
              </label>
              <textarea
                id="n-truc_ke_hoach"
                className="field-input xc-axis-textarea"
                maxLength={6000}
                placeholder='Ví dụ: "Nếu em bí quá 5 phút, thì em sẽ thử kể lại cho bạn nghe."'
                value={sttGiaTri('truc_ke_hoach')}
                onChange={e => datGiaTri('truc_ke_hoach', e.target.value)}
              />
            </div>
          </div>

          {panelDoiCach !== 'an' && (
            <div
              id="xc-axis-alternate"
              className={`xc-axis-alternate ${panelDoiCach === 'dong' ? 'is-closing' : ''}`}
              role="group"
              aria-label="Góc nhìn mới"
            >
              <div className="xc-axis-alternate-head">
                <div>
                  <p className="xc-mono-label">GÓC NHÌN MỚI // SECOND APPROACH</p>
                  <h3 className="xc-axis-alt-title">Kiểm tra lại cách tiếp cận</h3>
                </div>
                <span className="xc-state-chip xc-state-chip--violet">IS-ACTIVE</span>
              </div>
              <div className="xc-axis-fields">
                <div className="xc-axis-field">
                  <label htmlFor="n-doi_cach_tra_loi" className="xc-field-label">
                    <span className="xc-field-no">A</span>
                    <span>Cách mới có giúp đạt mục tiêu không?</span>
                  </label>
                  <select
                    id="n-doi_cach_tra_loi"
                    className="field-input"
                    value={sttGiaTri('doi_cach_tra_loi')}
                    onChange={e => datGiaTri('doi_cach_tra_loi', e.target.value)}
                  >
                    <option value="">— Chọn —</option>
                    {DOI_CACH_TRA_LOI_OPTIONS.map(o => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="xc-axis-field">
                  <label htmlFor="n-doi_cach_ly_do" className="xc-field-label">
                    <span className="xc-field-no">B</span>
                    <span>Lý do</span>
                  </label>
                  <textarea
                    id="n-doi_cach_ly_do"
                    className="field-input xc-axis-textarea"
                    maxLength={6000}
                    placeholder="Vì sao em nghĩ vậy?"
                    value={sttGiaTri('doi_cach_ly_do')}
                    onChange={e => datGiaTri('doi_cach_ly_do', e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Điều hướng bước */}
        <nav className="xc-n-stepnav" aria-label="Các bước làm bài">
          {BUOC_N.map((ten, i) => (
            <button
              key={ten}
              type="button"
              onClick={() => setChiSoBuoc(i)}
              aria-current={i === chiSoBuoc ? 'step' : undefined}
              className={`xc-n-step ${i === chiSoBuoc ? 'is-current' : ''}`}
            >
              <span className="xc-n-step-num">{String(i + 1).padStart(2, '0')}</span>
              <span>{ten}</span>
            </button>
          ))}
          <span className="xc-n-stepcount" aria-hidden="true">
            {chiSoBuoc + 1}/{BUOC_N.length}
          </span>
        </nav>

        {loiXungDot && (
          <div role="alert" className="xc-alert xc-alert--warn">
            {loiXungDot}
          </div>
        )}

        {khoiPhucMay && (
          <p role="status" className="xc-alert xc-alert--info">
            Đã khôi phục bản nháp tạm lưu trên máy này.
          </p>
        )}

        <section className="card xc-n-card mt-4 space-y-5">
          {chiSoBuoc === 0 && duLieuTuan.letter?.doan && (
            <article className="xc-letter space-y-3 border-b border-ink/10 pb-5">
              <p className="xc-letter-kicker">{duLieuTuan.letter.triet_gia}</p>
              <h2 className="xc-letter-title">{duLieuTuan.letter.tieu_de}</h2>
              {duLieuTuan.letter.doan.map((doan, i) => (
                <p key={i} className="xc-letter-body">
                  {doan}
                </p>
              ))}
            </article>
          )}

          {/* ---------------------------------------------- Bước 1 — Thử */}
          {chiSoBuoc === 0 && (
            <>
              {buocThu?.title && <p className="text-base font-bold">{buocThu.title}</p>}
              {buocThu?.body && <p className="text-[15px] leading-[1.75] text-ink">{buocThu.body}</p>}

              <div>
                <label htmlFor="n-thu_lam" className="mb-1.5 block text-[13px] font-semibold">
                  Em đã thử gì?
                  <span className="ml-1 font-normal text-ink-muted">(ít nhất {MIN_TU_THU_N} từ)</span>
                </label>
                <textarea
                  id="n-thu_lam"
                  className="field-input min-h-[120px] resize-y leading-relaxed"
                  maxLength={6000}
                  placeholder="Kể lại cách em đã thử, làm gì trước, làm gì sau…"
                  value={sttGiaTri('thu_lam')}
                  onChange={e => datGiaTri('thu_lam', e.target.value)}
                />
                <div className="mt-1 flex justify-between text-[11px] text-ink-muted">
                  <span>{thuHopLe ? ' ' : `Cần ít nhất ${MIN_TU_THU_N} từ để mở gợi ý và nộp bài.`}</span>
                  <span className="tabular-nums">{sttGiaTri('thu_lam').length}/6000</span>
                </div>
              </div>

              <section className="xc-hints" aria-labelledby="xc-hints-title">
                <div className="xc-hints-head">
                  <div>
                    <p className="xc-mono-label">HINTS // SEQUENTIAL</p>
                    <h3 id="xc-hints-title" className="xc-hints-title">Hệ thống gợi ý</h3>
                  </div>
                  <span className="xc-hints-count">Đã mở {mucDaMo}/{mucToiDa} mức</span>
                </div>

                <p className="sr-only" role="status" aria-live="polite">
                  {mucDaMo > 0 ? `Đã mở gợi ý Mức ${mucDaMo}.` : ''}
                </p>

                <div className="xc-hint-stack">
                  {[0, 1, 2].map(i => {
                    const biKhoaTheoTuan = i >= mucToiDa;
                    const daMo = i < mucDaMo;
                    const coNoiDung = i < maxMo;
                    const dieuKien = biKhoaTheoTuan
                      ? 'LOCKED // Mở từ Tuần 3'
                      : !coNoiDung
                        ? 'LOCKED // Chưa có gợi ý'
                        : i === mucDaMo
                          ? thuHopLe
                            ? 'LOCKED // Bấm "Gợi ý" để mở'
                            : 'LOCKED // Nhập thử cách giải để mở'
                          : `LOCKED // Mở HINT_0${i} trước`;
                    return (
                      <div
                        key={i}
                        className={`xc-hint-bar ${daMo ? 'is-unlocked' : 'is-locked'} ${
                          biKhoaTheoTuan ? 'is-week-locked' : ''
                        }`}
                      >
                        <div className="xc-hint-bar-head">
                          <span className="xc-hint-code">HINT_0{i + 1}</span>
                          <span className="xc-hint-level">Mức {i + 1}</span>
                          <span className={`xc-hint-state ${daMo ? 'is-open' : 'is-locked'}`}>
                            {daMo ? 'UNLOCKED' : 'LOCKED'}
                          </span>
                        </div>
                        {daMo ? (
                          <p className="xc-hint-text">{goiYDay[i] ?? ''}</p>
                        ) : (
                          <>
                            <div className="xc-hint-ghost" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                            </div>
                            <div className="xc-hint-condition">
                              <IcoKhoa className="xc-hint-lock" />
                              <span>{dieuKien}</span>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="xc-hints-foot">
                  <button
                    type="button"
                    className="btn-primary xc-hints-action"
                    disabled={!thuHopLe || mucDaMo >= maxMo}
                    onClick={moGoiY}
                  >
                    Gợi ý
                  </button>
                  <p className="xc-hints-help">
                    {maxMo === 0
                      ? 'Giáo viên chưa nhập gợi ý cho tuần này.'
                      : !thuHopLe
                        ? 'Nhập nội dung hợp lệ vào ô "Em đã thử gì?" để mở khóa gợi ý.'
                        : mucDaMo >= maxMo
                          ? `Đã mở hết ${maxMo} mức gợi ý${tuan <= 2 ? ' (tối đa Mức 2 ở tuần 1–2)' : ''}.`
                          : 'Mỗi lần bấm mở một mức, theo thứ tự Mức 1 → Mức 2 → Mức 3.'}
                  </p>
                </div>
              </section>
            </>
          )}

          {/* --------------------------------------------- Bước 2 — Nghĩ */}
          {chiSoBuoc === 1 && (
            <>
              <div className="xc-module-head">
                <div>
                  <p className="xc-mono-label">REFLECTION // 3 DÒNG</p>
                  <h2 className="xc-module-title">Nhật ký phản tư</h2>
                </div>
                <span className={`xc-tag ${tuan <= 2 ? 'xc-tag--cyan' : 'xc-tag--violet'}`}>
                  {tuan <= 2 ? 'GỢI MỞ // TUẦN 1–2' : 'TỰ ĐẶT CÂU HỎI // TUẦN 3–4'}
                </span>
              </div>

              <div className="xc-journal">
                <div className="xc-journal-row">
                  <label htmlFor="n-nghi_vap" className="xc-field-label">
                    <span className="xc-field-no">01</span>
                    <span>Vấp ở đâu</span>
                  </label>
                  <textarea
                    id="n-nghi_vap"
                    className="field-input min-h-[90px] resize-y leading-relaxed"
                    maxLength={6000}
                    placeholder={cauMoDau?.vap ?? 'Viết câu trả lời của em…'}
                    value={sttGiaTri('nghi_vap')}
                    onChange={e => datGiaTri('nghi_vap', e.target.value)}
                  />
                  {cauMoDau?.vap && (
                    <p className="xc-prompt-line">
                      <span className="xc-tag xc-tag--cyan">GỢI MỞ</span>
                      <span>“{cauMoDau.vap}”</span>
                    </p>
                  )}
                </div>

                <div className="xc-journal-row">
                  <label htmlFor="n-nghi_vi_sao" className="xc-field-label">
                    <span className="xc-field-no">02</span>
                    <span>
                      Vì sao
                      <span className="xc-label-note"> (chọn một)</span>
                    </span>
                  </label>
                  <select
                    id="n-nghi_vi_sao"
                    className="field-input"
                    value={nghiViSao}
                    onChange={e => {
                      datGiaTri('nghi_vi_sao', e.target.value);
                      if (e.target.value !== 'Khác') datGiaTri('nghi_vi_sao_khac', '');
                    }}
                  >
                    <option value="">— Chọn —</option>
                    {VI_SAO_OPTIONS.map(o => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                  {nghiViSao === 'Khác' && (
                    <input
                      id="n-nghi_vi_sao_khac"
                      className="field-input mt-2"
                      maxLength={300}
                      placeholder="Ghi chú ngắn (tuỳ chọn)"
                      aria-label="Ghi chú cho lựa chọn Khác"
                      value={sttGiaTri('nghi_vi_sao_khac')}
                      onChange={e => datGiaTri('nghi_vi_sao_khac', e.target.value)}
                    />
                  )}
                </div>

                <div className="xc-journal-row">
                  <label htmlFor="n-nghi_lan_sau" className="xc-field-label">
                    <span className="xc-field-no">03</span>
                    <span>Lần sau "Nếu... thì em sẽ..."</span>
                  </label>
                  <textarea
                    id="n-nghi_lan_sau"
                    className="field-input min-h-[90px] resize-y leading-relaxed"
                    maxLength={6000}
                    placeholder={cauMoDau?.lanSau ?? 'Viết câu trả lời của em…'}
                    value={sttGiaTri('nghi_lan_sau')}
                    onChange={e => datGiaTri('nghi_lan_sau', e.target.value)}
                  />
                  {cauMoDau?.lanSau && (
                    <p className="xc-prompt-line">
                      <span className="xc-tag xc-tag--cyan">GỢI MỞ</span>
                      <span>“{cauMoDau.lanSau}”</span>
                    </p>
                  )}
                </div>
              </div>

              {tuan >= 3 && (
                <div className="xc-self-question">
                  <label htmlFor="n-cau_hoi_tu_dat" className="xc-field-label">
                    <span className="xc-field-no">+</span>
                    <span>Em tự đặt một câu hỏi</span>
                    <span className="xc-tag xc-tag--violet">TỰ ĐẶT // TUẦN 3–4</span>
                  </label>
                  <textarea
                    id="n-cau_hoi_tu_dat"
                    className="field-input min-h-[80px] resize-y leading-relaxed"
                    maxLength={6000}
                    placeholder="Câu hỏi em muốn đặt cho thầy cô hoặc cho chính mình…"
                    value={sttGiaTri('cau_hoi_tu_dat')}
                    onChange={e => datGiaTri('cau_hoi_tu_dat', e.target.value)}
                  />
                </div>
              )}
            </>
          )}

          {/* ---------------------------------------------- Bước 3 — Nói */}
          {chiSoBuoc === 2 && (
            <>
              <div className="xc-module-head">
                <div>
                  <p className="xc-mono-label">CONNECT // 3 NHỊP</p>
                  <h2 className="xc-module-title">Kết nối 3 nhịp</h2>
                </div>
                <span className={`xc-tag ${soNhipDaXong === 3 ? 'xc-tag--emerald' : 'xc-tag--cyan'}`}>
                  {soNhipDaXong}/3 nhịp
                </span>
              </div>

              <ol className="xc-beats" aria-label="Tiến trình kết nối 3 nhịp">
                <li className={`xc-beat ${nhipMot ? 'is-done' : ''}`}>
                  <span className="xc-beat-node">01</span>
                  <span className="xc-beat-label">Giống nhau</span>
                </li>
                <li aria-hidden="true" className={`xc-beat-link ${nhipMot && nhipHai ? 'is-lit' : ''}`} />
                <li className={`xc-beat ${nhipHai ? 'is-done' : ''}`}>
                  <span className="xc-beat-node">02</span>
                  <span className="xc-beat-label">Nguyên lí</span>
                </li>
                <li aria-hidden="true" className={`xc-beat-link ${nhipHai && nhipBa ? 'is-lit' : ''}`} />
                <li className={`xc-beat ${nhipBa ? 'is-done' : ''}`}>
                  <span className="xc-beat-node">03</span>
                  <span className="xc-beat-label">Nơi khác</span>
                </li>
              </ol>

              <div className="xc-connect-fields">
                <div>
                  <label htmlFor="n-noi_giong_nhau" className="xc-field-label">
                    <span className="xc-field-no">01</span>
                    <span>Giống nhau ở đâu?</span>
                  </label>
                  <textarea
                    id="n-noi_giong_nhau"
                    className="field-input min-h-[90px] resize-y leading-relaxed"
                    maxLength={6000}
                    placeholder="Điều này giống điều em đã biết ở chỗ nào?"
                    value={sttGiaTri('noi_giong_nhau')}
                    onChange={e => datGiaTri('noi_giong_nhau', e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="n-noi_nguyen_li" className="xc-field-label">
                    <span className="xc-field-no">02</span>
                    <span>Nguyên lí là gì?</span>
                  </label>
                  <textarea
                    id="n-noi_nguyen_li"
                    className="field-input min-h-[90px] resize-y leading-relaxed"
                    maxLength={6000}
                    placeholder="Em rút ra nguyên lí chung nào?"
                    value={sttGiaTri('noi_nguyen_li')}
                    onChange={e => datGiaTri('noi_nguyen_li', e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="n-noi_dung_khac" className="xc-field-label">
                    <span className="xc-field-no">03</span>
                    <span>Dùng được ở đâu khác?</span>
                  </label>
                  <textarea
                    id="n-noi_dung_khac"
                    className="field-input min-h-[90px] resize-y leading-relaxed"
                    maxLength={6000}
                    placeholder="Nguyên lí này còn dùng được ở đâu nữa?"
                    value={sttGiaTri('noi_dung_khac')}
                    onChange={e => datGiaTri('noi_dung_khac', e.target.value)}
                  />
                </div>
              </div>

              {nguyenLi !== null && <KhoiNguyenLi noiDung={nguyenLi} />}
            </>
          )}

          {/* -------------------------------------------- Bước 4 — Chia sẻ */}
          {chiSoBuoc === 3 && (
            <>
              <div className="xc-module-head">
                <div>
                  <p className="xc-mono-label">SHARE // HỎI – NHẬN – SỬA</p>
                  <h2 className="xc-module-title">Chia sẻ</h2>
                </div>
                <span className="xc-tag xc-tag--violet">HỎI 1 · NHẬN 1 · SỬA 1</span>
              </div>

              <div className="xc-share-fields">
                <div>
                  <label htmlFor="n-chia_se_hoi" className="xc-field-label">
                    <span className="xc-field-no">01</span>
                    <span>Câu em hỏi bạn</span>
                  </label>
                  <textarea
                    id="n-chia_se_hoi"
                    className="field-input min-h-[80px] resize-y leading-relaxed"
                    maxLength={6000}
                    placeholder="Em đã hỏi bạn điều gì?"
                    value={sttGiaTri('chia_se_hoi')}
                    onChange={e => datGiaTri('chia_se_hoi', e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="n-chia_se_nhan" className="xc-field-label">
                    <span className="xc-field-no">02</span>
                    <span>Góp ý em nhận được</span>
                  </label>
                  <textarea
                    id="n-chia_se_nhan"
                    className="field-input min-h-[80px] resize-y leading-relaxed"
                    maxLength={6000}
                    placeholder="Bạn đã góp ý cho em điều gì?"
                    value={sttGiaTri('chia_se_nhan')}
                    onChange={e => datGiaTri('chia_se_nhan', e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="n-chia_se_sua" className="xc-field-label">
                    <span className="xc-field-no">03</span>
                    <span>Em đã sửa chỗ nào</span>
                  </label>
                  <textarea
                    id="n-chia_se_sua"
                    className="field-input min-h-[80px] resize-y leading-relaxed"
                    maxLength={6000}
                    placeholder="Sau khi nghe góp ý, em đã sửa điều gì?"
                    value={sttGiaTri('chia_se_sua')}
                    onChange={e => datGiaTri('chia_se_sua', e.target.value)}
                  />
                </div>
              </div>

              {tuan === 4 && (
                <div className="xc-drafts">
                  <div className="xc-drafts-head">
                    <p className="xc-mono-label">DRAFT PREVIEW // TUẦN 4</p>
                    <p className="xc-drafts-title">Bản 1 và Bản 2</p>
                    <p className="xc-drafts-hint">
                      Mỗi bản chọn Văn bản hoặc Hình ảnh. Thẻ bên dưới là bản xem trước kèm nút sao chép nhanh.
                    </p>
                  </div>
                  <KhoiBan
                    so={1}
                    giaTri={giaTri}
                    datGiaTri={datGiaTri}
                    dangTai={Boolean(anhDangTai.ban_1)}
                    loi={loiAnh.ban_1 ?? null}
                    onChonAnh={(ban, file) => void chonAnh(ban, file)}
                    onXoaAnh={xoaAnh}
                  />
                  <KhoiBan
                    so={2}
                    giaTri={giaTri}
                    datGiaTri={datGiaTri}
                    dangTai={Boolean(anhDangTai.ban_2)}
                    loi={loiAnh.ban_2 ?? null}
                    onChonAnh={(ban, file) => void chonAnh(ban, file)}
                    onXoaAnh={xoaAnh}
                  />
                </div>
              )}
            </>
          )}
        </section>

        {daNopXong && (
          <div className="mt-4 space-y-3">
            <p className="xc-alert xc-alert--success">
              Đã nộp tuần {tuan}. Bạn có thể quay lại xem hoặc làm lượt mới bất cứ lúc nào.
            </p>
            {nguyenLi !== null && <KhoiNguyenLi noiDung={nguyenLi} />}
          </div>
        )}

        {loiNop && (
          <p role="alert" className="xc-alert xc-alert--danger">
            {loiNop}
          </p>
        )}

        <div className="xc-actionbar">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setChiSoBuoc(i => Math.max(0, i - 1))}
            disabled={chiSoBuoc === 0}
          >
            ← Quay lại
          </button>

          {laBuocCuoi ? (
            <button
              type="button"
              className="btn-primary"
              disabled={dangNop || thieu.length > 0}
              onClick={() => {
                void nopBai();
              }}
            >
              {dangNop ? 'Đang nộp…' : 'Nộp bài'}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setChiSoBuoc(i => Math.min(BUOC_N.length - 1, i + 1))}
            >
              Tiếp tục →
            </button>
          )}

          <button
            type="button"
            className="btn-ghost"
            disabled={trangThaiLuu === 'dang-luu'}
            onClick={() => {
              void luuNhap().then(() => onThoat());
            }}
          >
            {trangThaiLuu === 'dang-luu' ? 'Đang lưu…' : 'Lưu nháp & về trang chủ'}
          </button>
        </div>

        {laBuocCuoi && thieu.length > 0 && (
          <div className="xc-alert xc-alert--warn xc-alert--missing">
            <p className="font-semibold">Còn {thieu.length} phần cần điền trước khi nộp:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {thieu.slice(0, 8).map(t => (
                <li key={t}>{t}</li>
              ))}
              {thieu.length > 8 && <li>… và {thieu.length - 8} phần khác</li>}
            </ul>
            {daNopTruocDo && <p className="mt-2">Tuần này bạn đã nộp trước đó; nộp lại sẽ tạo lượt mới.</p>}
          </div>
        )}

        <p className="xc-footer-note">
          Nội dung chỉ nằm trên thiết bị này cho tới khi bạn bấm nộp. Không ghi họ tên bạn bè, số điện thoại hay địa chỉ.
        </p>

        {dangTai && <p className="xc-loading-note">Đang tải bản nháp…</p>}
      </main>
    </div>
  );
}
