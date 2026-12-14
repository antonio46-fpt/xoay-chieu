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

function KhoiBan({ so, giaTri, datGiaTri, dangTai, loi, onChonAnh, onXoaAnh }: PropsKhoiBan): JSX.Element {
  const ban: KhoaBan = so === 1 ? 'ban_1' : 'ban_2';
  const kieu = kieuBan(giaTri, ban);
  const anhId = giaTri[`${ban}_anh`] ?? '';
  const inputId = `n-${ban}_file`;
  const textId = `n-${ban}_van_ban`;

  return (
    <section className="space-y-3 rounded-xl border border-ink/10 bg-white/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold">Bản {so}</h3>
        <div
          role="group"
          aria-label={`Kiểu nội dung Bản ${so}`}
          className="flex overflow-hidden rounded-lg border border-ink/15 text-xs font-semibold"
        >
          <button
            type="button"
            aria-pressed={kieu === 'text'}
            onClick={() => datGiaTri(`${ban}_kieu`, 'text')}
            className={`px-3 py-1.5 transition ${kieu === 'text' ? 'bg-gold/20 text-ink' : 'text-ink-muted hover:bg-ink/5'}`}
          >
            Văn bản
          </button>
          <button
            type="button"
            aria-pressed={kieu === 'image'}
            onClick={() => datGiaTri(`${ban}_kieu`, 'image')}
            className={`px-3 py-1.5 transition ${kieu === 'image' ? 'bg-gold/20 text-ink' : 'text-ink-muted hover:bg-ink/5'}`}
          >
            Hình ảnh
          </button>
        </div>
      </div>

      {kieu === 'text' ? (
        <div>
          <label htmlFor={textId} className="mb-1.5 block text-[13px] font-semibold">
            Nội dung Bản {so}
          </label>
          <textarea
            id={textId}
            className="field-input min-h-[110px] resize-y leading-relaxed"
            maxLength={6000}
            placeholder={`Viết nội dung Bản ${so} của em…`}
            value={giaTri[`${ban}_van_ban`] ?? ''}
            onChange={e => datGiaTri(`${ban}_van_ban`, e.target.value)}
          />
          <div className="mt-1 text-right text-[11px] text-ink-muted tabular-nums">
            {(giaTri[`${ban}_van_ban`] ?? '').length}/6000
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <label htmlFor={inputId} className="mb-1.5 block text-[13px] font-semibold">
            Ảnh Bản {so}
          </label>
          <input
            id={inputId}
            type="file"
            accept="image/*"
            disabled={dangTai}
            className="block w-full text-sm text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-gold/20 file:px-3 file:py-1.5 file:text-[13px] file:font-semibold file:text-ink disabled:opacity-60"
            onChange={e => {
              const tep = e.currentTarget.files?.[0];
              e.currentTarget.value = '';
              if (tep) onChonAnh(ban, tep);
            }}
          />
          <p className="text-[11px] leading-relaxed text-ink-muted">
            Ảnh được nén ngay trên máy (cạnh dài tối đa 1280px, thường dưới 1,5 MB) trước khi tải lên để tiết kiệm
            dữ liệu di động.
          </p>
          {dangTai && <p className="text-[12px] text-ink-muted">Đang nén và tải ảnh…</p>}
          {loi && (
            <p role="alert" className="text-[12px] text-red-700">
              {loi}
            </p>
          )}
          {anhId && (
            <div className="space-y-2">
              <img
                src={duongAnh(anhId)}
                alt={`Ảnh Bản ${so}`}
                className="max-h-56 rounded-lg border border-ink/10 object-contain"
              />
              <button
                type="button"
                className="btn-ghost min-h-[34px] px-3 py-1 text-[12px]"
                onClick={() => onXoaAnh(ban)}
                disabled={dangTai}
              >
                Xoá ảnh
              </button>
            </div>
          )}
        </div>
      )}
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

  if (!duLieuTuan) {
    return (
      <div className="grid min-h-screen place-items-center px-4">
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
  const emChonDoiCach = giaTri.doi_cach_lam === '1';
  const nghiViSao = giaTri.nghi_vi_sao ?? '';
  const cauMoDau = tuan <= 2 ? CAU_MO_DAU_NGHI[tuan] : undefined;
  const daNopTruocDo = trangThai?.daNop ?? false;
  const buocThu = duLieuTuan.steps.find(s => s.stage === 'Thử');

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
      thieu.push('Đổi cách làm — Cách mới có giúp đạt mục tiêu không?');
    }
    if (!(giaTri.doi_cach_ly_do ?? '').trim()) thieu.push('Đổi cách làm — Lý do');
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
      phien_ban_app: '3.0.0',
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
    <div className="relative min-h-screen">
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-repeat"
        aria-hidden
        style={{ backgroundImage: 'url(/nen-sao-720.webp)', backgroundSize: 'min(100%, 900px) auto' }}
      />
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden style={{ background: 'rgba(4,14,26,0.35)' }} />

      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={onThoat}
            className="rounded-lg px-2 py-1.5 text-sm font-semibold text-ink-muted transition hover:bg-ink/5 hover:text-ink"
          >
            ← Về trang chính
          </button>
          <span className="text-xs font-semibold text-ink-muted" aria-live="polite">
            {NHAN_LUU[trangThaiLuu]}
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl px-4 py-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5eead4]">
          Tuần {tuan} · {duLieuTuan.title}
        </p>
        <h1 className="mt-2 text-[26px] font-bold leading-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)]">
          Bước {chiSoBuoc + 1}/4 · {BUOC_N[chiSoBuoc]}
        </h1>

        {/* Thẻ trục — hiển thị ở đầu mỗi tuần */}
        <section className="card mt-4 space-y-3" aria-labelledby="the-truc-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="the-truc-title" className="text-lg font-bold">
              Thẻ trục
            </h2>
            <button
              type="button"
              aria-expanded={emChonDoiCach}
              onClick={() => datGiaTri('doi_cach_lam', emChonDoiCach ? '' : '1')}
              className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
                emChonDoiCach
                  ? 'border-gold bg-gold/15 text-ink'
                  : 'border-ink/15 text-ink hover:border-gold/60'
              }`}
            >
              Đổi cách làm
            </button>
          </div>
          <p className="text-[13px] leading-relaxed text-ink-muted">
            Ghi ngắn gọn: em muốn đạt gì trong tuần này, điều gì có thể cản em, và kế hoạch "Nếu... thì em sẽ...".
          </p>

          <div>
            <label htmlFor="n-truc_muc_tieu" className="mb-1.5 block text-[13px] font-semibold">
              Mục tiêu
            </label>
            <textarea
              id="n-truc_muc_tieu"
              className="field-input min-h-[64px] resize-y leading-relaxed"
              maxLength={6000}
              placeholder="Tuần này em muốn đạt được điều gì?"
              value={sttGiaTri('truc_muc_tieu')}
              onChange={e => datGiaTri('truc_muc_tieu', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="n-truc_tro_ngai" className="mb-1.5 block text-[13px] font-semibold">
              Trở ngại
            </label>
            <textarea
              id="n-truc_tro_ngai"
              className="field-input min-h-[64px] resize-y leading-relaxed"
              maxLength={6000}
              placeholder="Điều gì có thể làm em chậm lại hoặc bỏ dở?"
              value={sttGiaTri('truc_tro_ngai')}
              onChange={e => datGiaTri('truc_tro_ngai', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="n-truc_ke_hoach" className="mb-1.5 block text-[13px] font-semibold">
              Kế hoạch "Nếu... thì em sẽ..."
            </label>
            <textarea
              id="n-truc_ke_hoach"
              className="field-input min-h-[64px] resize-y leading-relaxed"
              maxLength={6000}
              placeholder='Ví dụ: "Nếu em bí quá 5 phút, thì em sẽ thử kể lại cho bạn nghe."'
              value={sttGiaTri('truc_ke_hoach')}
              onChange={e => datGiaTri('truc_ke_hoach', e.target.value)}
            />
          </div>

          {emChonDoiCach && (
            <div className="space-y-3 rounded-xl border border-gold/50 bg-gold/5 p-4">
              <div>
                <label htmlFor="n-doi_cach_tra_loi" className="mb-1.5 block text-[13px] font-semibold">
                  Cách mới có giúp đạt mục tiêu không?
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
              <div>
                <label htmlFor="n-doi_cach_ly_do" className="mb-1.5 block text-[13px] font-semibold">
                  Lý do
                </label>
                <textarea
                  id="n-doi_cach_ly_do"
                  className="field-input min-h-[70px] resize-y leading-relaxed"
                  maxLength={6000}
                  placeholder="Vì sao em nghĩ vậy?"
                  value={sttGiaTri('doi_cach_ly_do')}
                  onChange={e => datGiaTri('doi_cach_ly_do', e.target.value)}
                />
              </div>
            </div>
          )}
        </section>

        {/* Điều hướng bước */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {BUOC_N.map((ten, i) => (
            <button
              key={ten}
              type="button"
              onClick={() => setChiSoBuoc(i)}
              aria-current={i === chiSoBuoc ? 'step' : undefined}
              className={`h-8 rounded-lg border px-2.5 text-xs font-bold transition ${
                i === chiSoBuoc
                  ? 'border-[#5eead4] bg-[#5eead4]/25 text-white'
                  : 'border-white/20 bg-white/10 text-white/75 hover:border-[#5eead4]/60 hover:text-white'
              }`}
            >
              {i + 1}. {ten}
            </button>
          ))}
          <span className="ml-1 text-xs text-white/70">
            {chiSoBuoc + 1}/{BUOC_N.length}
          </span>
        </div>

        {loiXungDot && (
          <div role="alert" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {loiXungDot}
          </div>
        )}

        {khoiPhucMay && (
          <p role="status" className="mt-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
            Đã khôi phục bản nháp tạm lưu trên máy này.
          </p>
        )}

        <section className="card mt-4 space-y-5">
          {chiSoBuoc === 0 && duLieuTuan.letter?.doan && (
            <article className="space-y-3 border-b border-ink/10 pb-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">
                {duLieuTuan.letter.triet_gia}
              </p>
              <h2 className="text-xl font-bold">{duLieuTuan.letter.tieu_de}</h2>
              {duLieuTuan.letter.doan.map((doan, i) => (
                <p key={i} className="text-[15px] leading-[1.75] text-ink">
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

              <div className="space-y-3 rounded-xl border border-ink/10 bg-white/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">Gợi ý</h3>
                  <span className="text-[11px] text-ink-muted">
                    Đã mở {mucDaMo}/{mucToiDa} mức
                  </span>
                </div>

                <div className="grid gap-2">
                  {[0, 1, 2].map(i => {
                    const biKhoaTheoTuan = i >= mucToiDa;
                    const daMo = i < mucDaMo;
                    return (
                      <div
                        key={i}
                        className={`rounded-lg border p-3 text-[13px] ${
                          daMo ? 'border-gold/50 bg-gold/5' : 'border-ink/10 bg-paper'
                        }`}
                      >
                        <p className="mb-1 text-xs font-bold text-ink-muted">
                          Mức {i + 1}
                          {biKhoaTheoTuan ? ' · khoá ở tuần 1–2' : ''}
                        </p>
                        {daMo ? (
                          <p className="whitespace-pre-wrap leading-relaxed text-ink">{goiYDay[i] ?? ''}</p>
                        ) : (
                          <p className="text-ink-muted">
                            {biKhoaTheoTuan
                              ? 'Mức 3 chỉ mở từ Tuần 3.'
                              : i === mucDaMo
                                ? 'Chưa mở — bấm "Gợi ý" để mở theo thứ tự.'
                                : 'Mở các mức trước để đến mức này.'}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className="btn-primary min-h-[38px] px-4 py-1.5 text-[13px]"
                    disabled={!thuHopLe || mucDaMo >= maxMo}
                    onClick={moGoiY}
                  >
                    Gợi ý
                  </button>
                  <p className="text-[12px] text-ink-muted">
                    {maxMo === 0
                      ? 'Giáo viên chưa nhập gợi ý cho tuần này.'
                      : !thuHopLe
                        ? 'Nhập nội dung hợp lệ vào ô "Em đã thử gì?" để mở khóa gợi ý.'
                        : mucDaMo >= maxMo
                          ? `Đã mở hết ${maxMo} mức gợi ý${tuan <= 2 ? ' (tối đa Mức 2 ở tuần 1–2)' : ''}.`
                          : 'Mỗi lần bấm mở một mức, theo thứ tự Mức 1 → Mức 2 → Mức 3.'}
                  </p>
                </div>
              </div>
            </>
          )}

          {/* --------------------------------------------- Bước 2 — Nghĩ */}
          {chiSoBuoc === 1 && (
            <>
              <div>
                <label htmlFor="n-nghi_vap" className="mb-1.5 block text-[13px] font-semibold">
                  Vấp ở đâu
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
                  <p className="mt-1 text-[11px] text-ink-muted">Câu mở đầu gợi ý: “{cauMoDau.vap}”</p>
                )}
              </div>

              <div>
                <label htmlFor="n-nghi_vi_sao" className="mb-1.5 block text-[13px] font-semibold">
                  Vì sao
                  <span className="ml-1 font-normal text-ink-muted">(chọn một)</span>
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

              <div>
                <label htmlFor="n-nghi_lan_sau" className="mb-1.5 block text-[13px] font-semibold">
                  Lần sau "Nếu... thì em sẽ..."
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
                  <p className="mt-1 text-[11px] text-ink-muted">Câu mở đầu gợi ý: “{cauMoDau.lanSau}”</p>
                )}
              </div>

              {tuan >= 3 && (
                <div>
                  <label htmlFor="n-cau_hoi_tu_dat" className="mb-1.5 block text-[13px] font-semibold">
                    Em tự đặt một câu hỏi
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
              <div>
                <label htmlFor="n-noi_giong_nhau" className="mb-1.5 block text-[13px] font-semibold">
                  Giống nhau ở đâu?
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
                <label htmlFor="n-noi_nguyen_li" className="mb-1.5 block text-[13px] font-semibold">
                  Nguyên lí là gì?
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
                <label htmlFor="n-noi_dung_khac" className="mb-1.5 block text-[13px] font-semibold">
                  Dùng được ở đâu khác?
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

              {nguyenLi !== null && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  <p className="font-semibold">Nguyên lí của giáo viên</p>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                    {nguyenLi || 'Giáo viên chưa nhập phần này cho tuần này.'}
                  </p>
                </div>
              )}
            </>
          )}

          {/* -------------------------------------------- Bước 4 — Chia sẻ */}
          {chiSoBuoc === 3 && (
            <>
              <div>
                <label htmlFor="n-chia_se_hoi" className="mb-1.5 block text-[13px] font-semibold">
                  Câu em hỏi bạn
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
                <label htmlFor="n-chia_se_nhan" className="mb-1.5 block text-[13px] font-semibold">
                  Góp ý em nhận được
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
                <label htmlFor="n-chia_se_sua" className="mb-1.5 block text-[13px] font-semibold">
                  Em đã sửa chỗ nào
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

              {tuan === 4 && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold">Bản 1 và Bản 2 (mỗi bản chọn Văn bản hoặc Hình ảnh)</p>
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
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              Đã nộp tuần {tuan}. Bạn có thể quay lại xem hoặc làm lượt mới bất cứ lúc nào.
            </p>
            {nguyenLi !== null && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <p className="font-semibold">Nguyên lí của giáo viên</p>
                <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                  {nguyenLi || 'Giáo viên chưa nhập phần này cho tuần này.'}
                </p>
              </div>
            )}
          </div>
        )}

        {loiNop && (
          <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {loiNop}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="rounded-xl border border-ink/10 px-4 py-2.5 text-sm font-semibold text-ink-muted transition hover:bg-ink/5 disabled:opacity-40"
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
          <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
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

        <p className="mt-8 text-center text-[11px] font-medium leading-relaxed text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
          Nội dung chỉ nằm trên thiết bị này cho tới khi bạn bấm nộp. Không ghi họ tên bạn bè, số điện thoại hay địa chỉ.
        </p>

        {dangTai && <p className="mt-2 text-center text-xs text-ink-muted">Đang tải bản nháp…</p>}
      </main>
    </div>
  );
}
