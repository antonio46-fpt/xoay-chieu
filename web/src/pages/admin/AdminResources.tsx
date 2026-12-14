/**
 * Quản trị Kho học liệu mở rộng.
 *
 * - Thêm/sửa/xoá học liệu bằng form, tải ảnh bìa/PDF/ảnh trang lên.
 * - Bật/tắt “Công khai” để mở dần lộ trình cho học sinh.
 * - Nhập hàng loạt từ JSON (dán mảng học liệu đã chuẩn bị từ Google Drive).
 */
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, type DanhMucHocLieu, type HocLieu, type PhienNguoiDung } from '../../api/client';
import AdminShell from './AdminShell';
import { toast } from '../../components/admin/toast';
import { chuanHoaAnh } from '../../lib/hocLieu';
import { taiAnhHocLieu, taiPdfHocLieu } from '../../lib/tep';

type ResourceForm = {
  id?: string;
  danhMuc: DanhMucHocLieu;
  tieuDe: string;
  moTa: string;
  anhBia: string;
  thuTu: number;
  congKhai: boolean;
  urlChinh: string;
  trangText: string;
  cheDoDoc: 'cuon' | 'lat';
};

const DANH_MUC: { key: DanhMucHocLieu; nhan: string }[] = [
  { key: 'hoat_hinh', nhan: 'Hoạt hình / Phim' },
  { key: 'so_tay', nhan: 'Sổ tay' },
  { key: 'truyen_tranh', nhan: 'Truyện tranh' },
  { key: 'game', nhan: 'Game học tập' }
];

function nhanMuc(key: string): string {
  return DANH_MUC.find(d => d.key === key)?.nhan ?? key;
}

function formMoi(): ResourceForm {
  return {
    danhMuc: 'hoat_hinh',
    tieuDe: '',
    moTa: '',
    anhBia: '',
    thuTu: 0,
    congKhai: false,
    urlChinh: '',
    trangText: '',
    cheDoDoc: 'cuon'
  };
}

function chuanHoaItemJson(x: Record<string, unknown>): Record<string, unknown> {
  const nd = (x.noiDung ?? x.noi_dung ?? {}) as Record<string, unknown>;
  const trangRaw = Array.isArray(x.trang) ? x.trang : Array.isArray(nd.trang) ? nd.trang : [];
  const rawMuc = String(x.danhMuc ?? x.danh_muc ?? x.category ?? '');
  const mapMuc: Record<string, string> = {
    hoat_hinh: 'hoat_hinh',
    so_tay: 'so_tay',
    truyen_tranh: 'truyen_tranh',
    game: 'game',
    video: 'hoat_hinh',
    'hoat-hinh': 'hoat_hinh',
    'so-tay': 'so_tay',
    'truyen-tranh': 'truyen_tranh'
  };
  const cheDo = nd.cheDoDoc ?? x.cheDoDoc;
  return {
    ...(typeof x.id === 'string' && x.id ? { id: x.id } : {}),
    danhMuc: mapMuc[rawMuc] ?? rawMuc,
    tieuDe: String(x.tieuDe ?? x.tieu_de ?? x.title ?? ''),
    moTa: String(x.moTa ?? x.mo_ta ?? x.description ?? ''),
    anhBia: String(x.anhBia ?? x.anh_bia ?? x.thumbnail ?? ''),
    thuTu: Number(x.thuTu ?? x.thu_tu ?? x.order ?? 0) || 0,
    congKhai: Boolean(x.congKhai ?? x.cong_khai ?? x.public ?? false),
    urlChinh: String(x.urlChinh ?? x.url_chinh ?? x.url ?? x.link ?? ''),
    noiDung: {
      trang: trangRaw.map(String),
      ...(cheDo ? { cheDoDoc: String(cheDo) === 'lat' ? 'lat' : 'cuon' } : {})
    }
  };
}

export default function AdminResources({ phien }: { phien: PhienNguoiDung }): JSX.Element {
  const [danhSach, setDanhSach] = useState<HocLieu[] | null>(null);
  const [locMuc, setLocMuc] = useState<string>('all');
  const [loi, setLoi] = useState<string | null>(null);
  const [form, setForm] = useState<ResourceForm | null>(null);
  const [dangLuu, setDangLuu] = useState(false);
  const [dangTaiTep, setDangTaiTep] = useState(false);
  const [nhapJson, setNhapJson] = useState(false);
  const [jsonNhap, setJsonNhap] = useState('');

  const taiDanhSach = useCallback(async (): Promise<void> => {
    try {
      const kq = await api<{ items: HocLieu[] }>('/api/admin/resources');
      setDanhSach(kq.items);
    } catch (e) {
      setLoi(e instanceof ApiError ? e.message : 'Không tải được danh sách học liệu.');
    }
  }, []);

  useEffect(() => {
    void taiDanhSach();
  }, [taiDanhSach]);

  function moSua(item: HocLieu): void {
    setForm({
      id: item.id,
      danhMuc: item.danhMuc,
      tieuDe: item.tieuDe,
      moTa: item.moTa,
      anhBia: item.anhBia,
      thuTu: item.thuTu,
      congKhai: item.congKhai,
      urlChinh: item.urlChinh,
      trangText: item.noiDung.trang.join('\n'),
      cheDoDoc: item.noiDung.cheDoDoc === 'lat' ? 'lat' : 'cuon'
    });
    setLoi(null);
    window.scrollTo(0, 0);
  }

  function thanGui(f: ResourceForm): Record<string, unknown> {
    const trang = f.trangText
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean);
    return {
      danhMuc: f.danhMuc,
      tieuDe: f.tieuDe.trim(),
      moTa: f.moTa,
      anhBia: f.anhBia.trim(),
      thuTu: f.thuTu,
      congKhai: f.congKhai,
      urlChinh: f.urlChinh.trim(),
      noiDung: {
        trang,
        ...(f.danhMuc === 'truyen_tranh' ? { cheDoDoc: f.cheDoDoc } : {})
      }
    };
  }

  async function luu(): Promise<void> {
    if (!form || dangLuu) return;
    setDangLuu(true);
    setLoi(null);
    try {
      const than = thanGui(form);
      if (form.id) await api(`/api/admin/resources/${form.id}`, { method: 'PUT', body: than });
      else await api('/api/admin/resources', { method: 'POST', body: than });
      toast(form.id ? 'Đã lưu học liệu.' : 'Đã thêm học liệu mới.');
      setForm(null);
      await taiDanhSach();
    } catch (e) {
      if (e instanceof ApiError) setLoi([e.message, ...e.chiTiet].join(' '));
      else setLoi('Không lưu được học liệu.');
      window.scrollTo(0, 0);
    } finally {
      setDangLuu(false);
    }
  }

  async function doiCongKhai(item: HocLieu): Promise<void> {
    try {
      await api(`/api/admin/resources/${item.id}`, {
        method: 'PUT',
        body: {
          danhMuc: item.danhMuc,
          tieuDe: item.tieuDe,
          moTa: item.moTa,
          anhBia: item.anhBia,
          thuTu: item.thuTu,
          congKhai: !item.congKhai,
          urlChinh: item.urlChinh,
          noiDung: item.noiDung
        }
      });
      toast(item.congKhai ? `Đã ẩn "${item.tieuDe}".` : `Đã công khai "${item.tieuDe}".`);
      await taiDanhSach();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Không đổi được trạng thái.', 'loi');
    }
  }

  async function xoa(item: HocLieu): Promise<void> {
    if (!window.confirm(`Xoá học liệu "${item.tieuDe}"?`)) return;
    try {
      await api(`/api/admin/resources/${item.id}`, { method: 'DELETE' });
      toast('Đã xoá học liệu.');
      await taiDanhSach();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Không xoá được học liệu.', 'loi');
    }
  }

  async function taiAnhBia(file: File): Promise<void> {
    if (!form) return;
    setDangTaiTep(true);
    setLoi(null);
    try {
      const url = await taiAnhHocLieu(file);
      setForm(cur => (cur ? { ...cur, anhBia: url } : cur));
      toast('Đã tải ảnh bìa lên.');
    } catch (e) {
      setLoi(e instanceof ApiError ? e.message : 'Không tải được ảnh bìa.');
    } finally {
      setDangTaiTep(false);
    }
  }

  async function taiPdf(file: File): Promise<void> {
    if (!form) return;
    setDangTaiTep(true);
    setLoi(null);
    try {
      const url = await taiPdfHocLieu(file);
      setForm(cur => (cur ? { ...cur, urlChinh: url } : cur));
      toast('Đã tải PDF lên.');
    } catch (e) {
      setLoi(e instanceof ApiError ? e.message : 'Không tải được PDF.');
    } finally {
      setDangTaiTep(false);
    }
  }

  async function taiTrangAnh(ds: FileList | null): Promise<void> {
    if (!form || !ds || ds.length === 0) return;
    setDangTaiTep(true);
    setLoi(null);
    const urls: string[] = [];
    try {
      for (const file of Array.from(ds)) {
        if (!file.type.startsWith('image/')) continue;
        urls.push(await taiAnhHocLieu(file));
      }
      if (urls.length > 0) {
        setForm(cur => {
          if (!cur) return cur;
          const moi = [cur.trangText.trim(), ...urls].filter(Boolean).join('\n');
          return { ...cur, trangText: moi };
        });
        toast(`Đã tải ${urls.length} ảnh trang.`);
      }
    } catch (e) {
      setLoi(e instanceof ApiError ? e.message : 'Không tải được ảnh trang.');
    } finally {
      setDangTaiTep(false);
    }
  }

  async function nhapHangLoat(): Promise<void> {
    let duLieu: unknown;
    try {
      duLieu = JSON.parse(jsonNhap);
    } catch {
      setLoi('JSON không hợp lệ. Hãy kiểm tra dấu ngoặc và dấu phẩy.');
      return;
    }
    const arr = Array.isArray(duLieu) ? duLieu : Array.isArray((duLieu as { items?: unknown })?.items) ? (duLieu as { items: unknown[] }).items : null;
    if (!arr || !Array.isArray(arr) || arr.length === 0) {
      setLoi('Cần một mảng JSON học liệu (hoặc đối tượng { "items": [...] }).');
      return;
    }
    const items = (arr as unknown[]).map(x => chuanHoaItemJson((x && typeof x === 'object' ? x : {}) as Record<string, unknown>));
    setDangLuu(true);
    setLoi(null);
    try {
      const kq = await api<{ ok: boolean; daTao: number; daCapNhat: number }>('/api/admin/resources/import', {
        method: 'POST',
        body: { items }
      });
      toast(`Đã nhập: ${kq.daTao} mới, ${kq.daCapNhat} cập nhật.`);
      setJsonNhap('');
      setNhapJson(false);
      await taiDanhSach();
    } catch (e) {
      if (e instanceof ApiError) setLoi([e.message, ...e.chiTiet].slice(0, 12).join(' '));
      else setLoi('Không nhập được danh sách học liệu.');
    } finally {
      setDangLuu(false);
    }
  }

  const dsHienThi = (danhSach ?? []).filter(x => locMuc === 'all' || x.danhMuc === locMuc);

  return (
    <AdminShell
      phien={phien}
      tieuDe="Kho học liệu"
      phuDe={
        danhSach
          ? `${danhSach.length} học liệu · ${danhSach.filter(x => x.congKhai).length} đang công khai`
          : 'Đang tải…'
      }
      dangChon="hoc-lieu"
    >
      {loi && (
        <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm">
          {loi}
        </p>
      )}

      {!form && (
        <>
          <div className="card mb-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[13px] leading-relaxed text-ink-muted">
                Dán link Google Drive / YouTube / website hoặc tải tệp lên. Học liệu “Công khai” mới hiện cho học sinh.
              </p>
              <div className="ml-auto flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-ghost min-h-[38px] px-3.5 py-1.5 text-[13px]"
                  onClick={() => setNhapJson(v => !v)}
                >
                  {nhapJson ? 'Ẩn nhập JSON' : 'Nhập JSON hàng loạt'}
                </button>
                <button
                  type="button"
                  className="btn-primary min-h-[38px] px-4 py-1.5 text-[13px]"
                  onClick={() => {
                    setForm(formMoi());
                    setLoi(null);
                    window.scrollTo(0, 0);
                  }}
                >
                  + Thêm học liệu
                </button>
              </div>
            </div>

            {nhapJson && (
              <div className="space-y-2 border-t border-line pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="json-hoc-lieu" className="block text-[13px] font-semibold text-ink-strong">
                    Dán mảng JSON học liệu (mẫu: tools/mau-hoc-lieu.json)
                  </label>
                  <label className="btn-ghost min-h-[32px] cursor-pointer px-2.5 py-1 text-[12px]">
                    Chọn tệp .json
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={async e => {
                        const f = e.currentTarget.files?.[0];
                        e.currentTarget.value = '';
                        if (!f) return;
                        try {
                          setJsonNhap(await f.text());
                        } catch {
                          setLoi('Không đọc được tệp JSON.');
                        }
                      }}
                    />
                  </label>
                </div>
                <textarea
                  id="json-hoc-lieu"
                  className="field-input min-h-[150px] font-mono text-[12px]"
                  value={jsonNhap}
                  onChange={e => setJsonNhap(e.target.value)}
                  placeholder='[{"danhMuc":"hoat_hinh","tieuDe":"...","moTa":"...","anhBia":"https://...","thuTu":1,"congKhai":false,"urlChinh":"https://drive.google.com/file/d/ID/view"}]'
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="btn-primary min-h-[36px] px-3.5 py-1.5 text-[13px]"
                    disabled={dangLuu || !jsonNhap.trim()}
                    onClick={() => void nhapHangLoat()}
                  >
                    {dangLuu ? 'Đang nhập…' : 'Nhập danh sách'}
                  </button>
                  <span className="text-[11.5px] text-ink-muted">
                    Có id thì cập nhật mục cũ; không id thì thêm mới. Hỗ trợ tên trường snake_case/camelCase.
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="card mb-4 flex flex-wrap items-center gap-2">
            <label htmlFor="loc-hoc-lieu" className="text-[12px] font-semibold text-ink-strong">
              Lọc theo danh mục
            </label>
            <select
              id="loc-hoc-lieu"
              className="field-input max-w-[220px] py-1.5 text-[13px]"
              value={locMuc}
              onChange={e => setLocMuc(e.target.value)}
            >
              <option value="all">Tất cả</option>
              {DANH_MUC.map(d => (
                <option key={d.key} value={d.key}>
                  {d.nhan}
                </option>
              ))}
            </select>
            <span className="ml-auto text-[12px] text-ink-muted">
              Hiển thị {dsHienThi.length} mục
            </span>
          </div>

          {danhSach === null && <p className="text-sm text-ink-muted">Đang tải danh sách học liệu…</p>}
          {danhSach !== null && dsHienThi.length === 0 && (
            <div className="card text-center text-sm text-ink-muted">
              Chưa có học liệu trong mục này. Bấm “+ Thêm học liệu” hoặc “Nhập JSON hàng loạt”.
            </div>
          )}

          {dsHienThi.length > 0 && (
            <div className="card overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-[13px]">
                  <thead className="border-b border-line bg-canvas/60 text-[11px] uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th className="px-4 py-3">Học liệu</th>
                      <th className="px-4 py-3">Danh mục</th>
                      <th className="px-4 py-3">Thứ tự</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dsHienThi.map(item => (
                      <tr key={item.id} className="border-b border-line/60 last:border-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {item.anhBia ? (
                              <img
                                src={chuanHoaAnh(item.anhBia, 200)}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="h-12 w-16 shrink-0 rounded-lg bg-canvas object-cover"
                              />
                            ) : (
                              <span className="grid h-12 w-16 shrink-0 place-items-center rounded-lg bg-canvas text-[11px] text-ink-muted">
                                —
                              </span>
                            )}
                            <span className="min-w-0">
                              <span className="block font-semibold text-ink-strong">{item.tieuDe}</span>
                              {item.moTa && (
                                <span className="line-clamp-1 block max-w-[360px] text-[11.5px] text-ink-muted">{item.moTa}</span>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">{nhanMuc(item.danhMuc)}</td>
                        <td className="px-4 py-3 tabular-nums">{item.thuTu}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              item.congKhai ? 'bg-success-soft text-success' : 'bg-canvas text-ink-muted'
                            }`}
                          >
                            {item.congKhai ? 'Công khai' : 'Ẩn'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              className="btn-ghost min-h-[32px] px-2.5 py-1 text-[12px]"
                              onClick={() => void doiCongKhai(item)}
                            >
                              {item.congKhai ? 'Ẩn' : 'Công khai'}
                            </button>
                            <button
                              type="button"
                              className="btn-ghost min-h-[32px] px-2.5 py-1 text-[12px]"
                              onClick={() => moSua(item)}
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              className="btn-ghost min-h-[32px] px-2.5 py-1 text-[12px] text-danger"
                              onClick={() => void xoa(item)}
                            >
                              Xoá
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="card mt-4 text-[12.5px] leading-relaxed text-ink-muted">
            <p className="font-semibold text-ink-strong">Mẹo nhập nhanh từ Google Drive</p>
            <p className="mt-1">
              Trên Drive, chuột phải tệp → Chia sẻ → “Bất kỳ ai có đường liên kết”. Sao chép link rồi dán vào ô
              tương ứng. Web tự chuyển: video Drive/YouTube thành khung phát; PDF Drive thành trình đọc; ảnh Drive
              thành thumbnail; với truyện tranh, mỗi dòng là một trang ảnh. Tệp tải trực tiếp lên web được ưu tiên khi
              Drive chặn nhúng.
            </p>
          </div>
        </>
      )}

      {form && (
        <>
          <div className="card mb-4 space-y-3">
            <h2 className="font-display text-[16px] font-bold text-ink-strong">
              {form.id ? 'Sửa học liệu' : 'Thêm học liệu'}
            </h2>

            <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
              <div>
                <label htmlFor="hl-danh-muc" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                  Danh mục
                </label>
                <select
                  id="hl-danh-muc"
                  className="field-input"
                  value={form.danhMuc}
                  onChange={e => setForm({ ...form, danhMuc: e.target.value as DanhMucHocLieu })}
                >
                  {DANH_MUC.map(d => (
                    <option key={d.key} value={d.key}>
                      {d.nhan}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hl-thu-tu" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                  Thứ tự hiển thị
                </label>
                <input
                  id="hl-thu-tu"
                  type="number"
                  min={0}
                  className="field-input"
                  value={form.thuTu}
                  onChange={e => setForm({ ...form, thuTu: Number(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div>
              <label htmlFor="hl-tieu-de" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                Tiêu đề
              </label>
              <input
                id="hl-tieu-de"
                className="field-input"
                value={form.tieuDe}
                onChange={e => setForm({ ...form, tieuDe: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="hl-mo-ta" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                Mô tả ngắn
              </label>
              <textarea
                id="hl-mo-ta"
                className="field-input min-h-[60px]"
                value={form.moTa}
                onChange={e => setForm({ ...form, moTa: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="hl-anh-bia" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                Ảnh bìa (link hoặc tải lên)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="hl-anh-bia"
                  className="field-input"
                  value={form.anhBia}
                  onChange={e => setForm({ ...form, anhBia: e.target.value })}
                  placeholder="https://... hoặc /api/hoc-lieu/tep/..."
                />
                <label className="btn-ghost min-h-[40px] shrink-0 cursor-pointer justify-center px-3.5 py-1.5 text-[13px]">
                  {dangTaiTep ? 'Đang tải…' : 'Tải ảnh bìa'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={dangTaiTep}
                    onChange={e => {
                      const f = e.currentTarget.files?.[0];
                      e.currentTarget.value = '';
                      if (f) void taiAnhBia(f);
                    }}
                  />
                </label>
              </div>
              {form.anhBia && (
                <img
                  src={chuanHoaAnh(form.anhBia, 400)}
                  alt="Ảnh bìa xem trước"
                  loading="lazy"
                  className="mt-2 h-28 rounded-lg border border-line object-cover"
                />
              )}
            </div>

            {(form.danhMuc === 'hoat_hinh' || form.danhMuc === 'so_tay' || form.danhMuc === 'game') && (
              <div>
                <label htmlFor="hl-url" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                  {form.danhMuc === 'hoat_hinh'
                    ? 'Link video (YouTube, Google Drive hoặc file .mp4)'
                    : form.danhMuc === 'so_tay'
                      ? 'Link PDF (Google Drive hoặc URL PDF)'
                      : 'Link game (URL HTML5/iframe)'}
                </label>
                <input
                  id="hl-url"
                  className="field-input"
                  value={form.urlChinh}
                  onChange={e => setForm({ ...form, urlChinh: e.target.value })}
                  placeholder="https://..."
                />
                {form.danhMuc === 'so_tay' && (
                  <label className="btn-ghost mt-2 min-h-[36px] cursor-pointer px-3 py-1 text-[12.5px]">
                    {dangTaiTep ? 'Đang tải…' : 'Hoặc tải PDF lên (≤ 15 MB)'}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      disabled={dangTaiTep}
                      onChange={e => {
                        const f = e.currentTarget.files?.[0];
                        e.currentTarget.value = '';
                        if (f) void taiPdf(f);
                      }}
                    />
                  </label>
                )}
              </div>
            )}

            {(form.danhMuc === 'truyen_tranh' || form.danhMuc === 'so_tay') && (
              <div>
                <label htmlFor="hl-trang" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                  {form.danhMuc === 'truyen_tranh'
                    ? 'Danh sách ảnh trang — mỗi dòng một link (theo đúng thứ tự đọc)'
                    : 'Hoặc danh sách ảnh trang sổ tay — mỗi dòng một link'}
                </label>
                <textarea
                  id="hl-trang"
                  className="field-input min-h-[110px] font-mono text-[12px]"
                  value={form.trangText}
                  onChange={e => setForm({ ...form, trangText: e.target.value })}
                  placeholder={'https://drive.google.com/file/d/ID1/view\nhttps://drive.google.com/file/d/ID2/view'}
                />
                <label className="btn-ghost mt-2 min-h-[36px] cursor-pointer px-3 py-1 text-[12.5px]">
                  {dangTaiTep ? 'Đang tải…' : 'Tải ảnh các trang lên (chọn nhiều tệp)'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    disabled={dangTaiTep}
                    onChange={e => {
                      const files = e.currentTarget.files;
                      e.currentTarget.value = '';
                      void taiTrangAnh(files);
                    }}
                  />
                </label>
                <p className="mt-1 text-[11.5px] text-ink-muted">
                  Ảnh tải lên được nén tự động trước khi gửi để trang nhẹ trên điện thoại.
                </p>
              </div>
            )}

            {form.danhMuc === 'truyen_tranh' && (
              <div>
                <label htmlFor="hl-che-do" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                  Cách đọc mặc định
                </label>
                <select
                  id="hl-che-do"
                  className="field-input max-w-[260px]"
                  value={form.cheDoDoc}
                  onChange={e => setForm({ ...form, cheDoDoc: e.target.value === 'lat' ? 'lat' : 'cuon' })}
                >
                  <option value="cuon">Cuộn dọc (webtoon)</option>
                  <option value="lat">Lật trang (Trước/Sau)</option>
                </select>
              </div>
            )}

            <label className="flex items-center gap-2.5 text-[13px] font-semibold text-ink-strong">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#0D9488]"
                checked={form.congKhai}
                onChange={e => setForm({ ...form, congKhai: e.target.checked })}
              />
              Công khai cho học sinh (bỏ chọn để ẩn, mở dần sau)
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className="btn-ghost min-h-[38px] px-3.5 py-1.5 text-[13px]"
              onClick={() => {
                setForm(null);
                setLoi(null);
              }}
              disabled={dangLuu}
            >
              Huỷ
            </button>
            <button
              type="button"
              className="btn-primary min-h-[38px] px-4 py-1.5 text-[13px]"
              disabled={dangLuu || dangTaiTep}
              onClick={() => void luu()}
            >
              {dangLuu ? 'Đang lưu…' : form.id ? 'Lưu thay đổi' : 'Thêm học liệu'}
            </button>
          </div>
        </>
      )}
    </AdminShell>
  );
}
