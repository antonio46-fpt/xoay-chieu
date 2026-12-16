/**
 * Quản trị Module Test: tạo/sửa đề trắc nghiệm, thêm/bớt câu hỏi, bật/tắt mở
 * đề, xoá đề, và nạp nhanh một đề từ JSON.
 */
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, type PhienNguoiDung } from '../../api/client';
import AdminShell from './AdminShell';
import { toast } from '../../components/admin/toast';

type TestTrongDanhSach = {
  id: string;
  tieuDe: string;
  moTa: string;
  thuTu: number;
  dangMo: boolean;
  thoiGianPhut: number | null;
  soCau: number;
  soLanLam: number;
  diemTrungBinh: number | null;
  capNhatLuc: string;
};

type LuaChonForm = { khoa: string; nhan: string };
type CauHoiForm = { id: string; noiDung: string; luaChon: LuaChonForm[]; dapAnDung: string; giaiThich: string };
type TestForm = {
  id?: string;
  tieuDe: string;
  moTa: string;
  thuTu: number;
  dangMo: boolean;
  thoiGianPhut: string;
  cauHoi: CauHoiForm[];
};

type TestChiTiet = {
  id: string;
  tieuDe: string;
  moTa: string;
  thuTu: number;
  dangMo: boolean;
  thoiGianPhut: number | null;
  cauHoi: { id: string; noiDung: string; luaChon: LuaChonForm[]; dapAnDung: string; giaiThich: string }[];
};

const MA_LUA_CHON = ['A', 'B', 'C', 'D', 'E', 'F'];

function cauHoiMoi(): CauHoiForm {
  return {
    id: crypto.randomUUID(),
    noiDung: '',
    luaChon: ['A', 'B', 'C', 'D'].map(khoa => ({ khoa, nhan: '' })),
    dapAnDung: 'A',
    giaiThich: ''
  };
}

function formMoi(): TestForm {
  return { tieuDe: '', moTa: '', thuTu: 0, dangMo: false, thoiGianPhut: '', cauHoi: [cauHoiMoi()] };
}

function dinhDangNgay(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function laUuid(v: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}

export default function AdminTests({ phien }: { phien: PhienNguoiDung }): JSX.Element {
  const [danhSach, setDanhSach] = useState<TestTrongDanhSach[] | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [form, setForm] = useState<TestForm | null>(null);
  const [dangLuu, setDangLuu] = useState(false);
  const [jsonNhap, setJsonNhap] = useState('');
  const [nhapJson, setNhapJson] = useState(false);

  const taiDanhSach = useCallback(async (): Promise<void> => {
    try {
      const kq = await api<{ items: TestTrongDanhSach[] }>('/api/admin/tests');
      setDanhSach(kq.items);
    } catch (e) {
      setLoi(e instanceof ApiError ? e.message : 'Không tải được danh sách bài test.');
    }
  }, []);

  useEffect(() => {
    void taiDanhSach();
  }, [taiDanhSach]);

  async function moSua(id: string): Promise<void> {
    setLoi(null);
    try {
      const t = await api<TestChiTiet>(`/api/admin/tests/${id}`);
      setForm({
        id: t.id,
        tieuDe: t.tieuDe,
        moTa: t.moTa,
        thuTu: t.thuTu,
        dangMo: t.dangMo,
        thoiGianPhut: t.thoiGianPhut ? String(t.thoiGianPhut) : '',
        cauHoi: t.cauHoi.map(q => ({
          id: q.id,
          noiDung: q.noiDung,
          luaChon: q.luaChon.map(o => ({ khoa: o.khoa, nhan: o.nhan })),
          dapAnDung: q.dapAnDung,
          giaiThich: q.giaiThich
        }))
      });
      setLoi(null);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Không mở được đề.', 'loi');
    }
  }

  function suaCauHoi(index: number, sua: Partial<CauHoiForm>): void {
    setForm(cur => {
      if (!cur) return cur;
      return { ...cur, cauHoi: cur.cauHoi.map((q, i) => (i === index ? { ...q, ...sua } : q)) };
    });
  }

  function suaLuaChon(ci: number, oi: number, nhan: string): void {
    setForm(cur => {
      if (!cur) return cur;
      return {
        ...cur,
        cauHoi: cur.cauHoi.map((q, i) =>
          i === ci ? { ...q, luaChon: q.luaChon.map((o, j) => (j === oi ? { ...o, nhan } : o)) } : q
        )
      };
    });
  }

  function themLuaChon(ci: number): void {
    setForm(cur => {
      if (!cur) return cur;
      return {
        ...cur,
        cauHoi: cur.cauHoi.map((q, i) => {
          if (i !== ci || q.luaChon.length >= MA_LUA_CHON.length) return q;
          const daCo = new Set(q.luaChon.map(o => o.khoa));
          const khoa = MA_LUA_CHON.find(k => !daCo.has(k));
          if (!khoa) return q;
          return { ...q, luaChon: [...q.luaChon, { khoa, nhan: '' }] };
        })
      };
    });
  }

  function xoaLuaChon(ci: number, oi: number): void {
    setForm(cur => {
      if (!cur) return cur;
      return {
        ...cur,
        cauHoi: cur.cauHoi.map((q, i) => {
          if (i !== ci || q.luaChon.length <= 2) return q;
          const bo = q.luaChon[oi];
          const luaChon = q.luaChon.filter((_, j) => j !== oi);
          return {
            ...q,
            luaChon,
            dapAnDung: bo && q.dapAnDung === bo.khoa ? luaChon[0].khoa : q.dapAnDung
          };
        })
      };
    });
  }

  function themCauHoi(): void {
    setForm(cur => (cur ? { ...cur, cauHoi: [...cur.cauHoi, cauHoiMoi()] } : cur));
  }

  function xoaCauHoi(ci: number): void {
    setForm(cur => {
      if (!cur || cur.cauHoi.length <= 1) return cur;
      return { ...cur, cauHoi: cur.cauHoi.filter((_, i) => i !== ci) };
    });
  }

  function thanDeGui(f: TestForm): Record<string, unknown> {
    const cauHoi = f.cauHoi.map(q => ({
      ...(q.id && laUuid(q.id) ? { id: q.id } : {}),
      noiDung: q.noiDung.trim(),
      luaChon: q.luaChon.filter(o => o.nhan.trim() !== '').map(o => ({ khoa: o.khoa, nhan: o.nhan.trim() })),
      dapAnDung: q.dapAnDung,
      giaiThich: q.giaiThich
    }));
    return {
      tieuDe: f.tieuDe.trim(),
      moTa: f.moTa,
      thuTu: f.thuTu,
      dangMo: f.dangMo,
      thoiGianPhut: f.thoiGianPhut.trim() === '' ? null : Number(f.thoiGianPhut),
      cauHoi
    };
  }

  async function luu(): Promise<void> {
    if (!form || dangLuu) return;
    setDangLuu(true);
    setLoi(null);
    try {
      const than = thanDeGui(form);
      if (form.id) await api(`/api/admin/tests/${form.id}`, { method: 'PUT', body: than });
      else await api('/api/admin/tests', { method: 'POST', body: than });
      toast(form.id ? 'Đã lưu thay đổi đề test.' : 'Đã tạo đề test mới.');
      setForm(null);
      await taiDanhSach();
    } catch (e) {
      if (e instanceof ApiError) setLoi([e.message, ...e.chiTiet].join(' '));
      else setLoi('Không lưu được đề test.');
    } finally {
      setDangLuu(false);
    }
  }

  async function doiTrangThai(test: TestTrongDanhSach): Promise<void> {
    try {
      const t = await api<TestChiTiet>(`/api/admin/tests/${test.id}`);
      const than = {
        tieuDe: t.tieuDe,
        moTa: t.moTa,
        thuTu: t.thuTu,
        dangMo: !t.dangMo,
        thoiGianPhut: t.thoiGianPhut,
        cauHoi: t.cauHoi.map(q => ({ id: q.id, noiDung: q.noiDung, luaChon: q.luaChon, dapAnDung: q.dapAnDung, giaiThich: q.giaiThich }))
      };
      await api(`/api/admin/tests/${test.id}`, { method: 'PUT', body: than });
      toast(t.dangMo ? `Đã đóng đề "${t.tieuDe}".` : `Đã mở đề "${t.tieuDe}".`);
      await taiDanhSach();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Không đổi được trạng thái đề.', 'loi');
    }
  }

  async function xoa(test: TestTrongDanhSach): Promise<void> {
    if (!window.confirm(`Xoá đề "${test.tieuDe}"? Kết quả bài làm cũ vẫn được giữ trong CSDL.`)) return;
    try {
      await api(`/api/admin/tests/${test.id}`, { method: 'DELETE' });
      toast('Đã xoá đề test.');
      await taiDanhSach();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Không xoá được đề.', 'loi');
    }
  }

  function napJson(): void {
    try {
      const duLieu = JSON.parse(jsonNhap) as unknown;
      const goc = Array.isArray(duLieu) ? duLieu[0] : duLieu;
      if (!goc || typeof goc !== 'object') throw new Error('JSON phải là một đối tượng đề test.');
      const o = goc as Record<string, unknown>;
      const cauHoiTho = (Array.isArray(o.cauHoi) ? o.cauHoi : Array.isArray(o.cau_hoi) ? o.cau_hoi : []) as Record<string, unknown>[];
      if (cauHoiTho.length === 0) throw new Error('Thiếu mảng "cauHoi".');
      const cauHoi: CauHoiForm[] = cauHoiTho.map(q => {
        const lcTho = (Array.isArray(q.luaChon) ? q.luaChon : Array.isArray(q.lua_chon) ? q.lua_chon : []) as unknown[];
        const luaChon: LuaChonForm[] = lcTho.map((x, i) => {
          if (typeof x === 'string') return { khoa: MA_LUA_CHON[i] ?? String(i + 1), nhan: x };
          const y = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
          return {
            khoa: String(y.khoa ?? y.key ?? MA_LUA_CHON[i] ?? i + 1).toUpperCase(),
            nhan: String(y.nhan ?? y.text ?? y.label ?? '')
          };
        });
        return {
          id: crypto.randomUUID(),
          noiDung: String(q.noiDung ?? q.cau_hoi ?? q.question ?? ''),
          luaChon: luaChon.length > 0 ? luaChon : [{ khoa: 'A', nhan: '' }, { khoa: 'B', nhan: '' }],
          dapAnDung: String(q.dapAnDung ?? q.dap_an_dung ?? 'A').toUpperCase(),
          giaiThich: String(q.giaiThich ?? q.giai_thich ?? '')
        };
      });
      const thoiGian = o.thoiGianPhut ?? o.thoi_gian_phut;
      setForm({
        tieuDe: String(o.tieuDe ?? o.tieu_de ?? o.title ?? ''),
        moTa: String(o.moTa ?? o.mo_ta ?? o.description ?? ''),
        thuTu: Number(o.thuTu ?? o.thu_tu ?? 0) || 0,
        dangMo: Boolean(o.dangMo ?? o.dang_mo ?? false),
        thoiGianPhut: thoiGian === undefined || thoiGian === null || thoiGian === '' ? '' : String(thoiGian),
        cauHoi
      });
      setLoi(null);
      setJsonNhap('');
      setNhapJson(false);
      toast(`Đã nạp ${cauHoi.length} câu hỏi vào form. Kiểm tra rồi bấm Lưu.`);
    } catch (e) {
      setLoi(`JSON không hợp lệ: ${e instanceof Error ? e.message : 'không đọc được'}`);
    }
  }

  return (
    <AdminShell
      phien={phien}
      tieuDe="Bài kiểm tra"
      phuDe={danhSach ? `${danhSach.length} đề · ${danhSach.filter(t => t.dangMo).length} đang mở` : 'Đang tải…'}
      dangChon="de-test"
    >
      {loi && (
        <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm">
          {loi}
        </p>
      )}

      {!form && (
        <>
          <div className="card mb-4 flex flex-wrap items-center gap-2">
            <p className="text-[13px] text-ink-muted">
              Đề đang mở sẽ hiện trong mục “Bài Test” của học sinh. Đáp án chỉ được trả sau khi học sinh nộp.
            </p>
            <div className="ml-auto flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-ghost min-h-[38px] px-3.5 py-1.5 text-[13px]"
                onClick={() => setNhapJson(v => !v)}
              >
                {nhapJson ? 'Ẩn JSON' : 'Nhập JSON'}
              </button>
              <button
                type="button"
                className="btn-primary min-h-[38px] px-4 py-1.5 text-[13px]"
                onClick={() => {
                  setForm(formMoi());
                  setLoi(null);
                }}
              >
                + Tạo đề test
              </button>
            </div>
          </div>

          {nhapJson && (
            <div className="card mb-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="json-de" className="text-[13px] font-semibold text-ink-strong">
                  Dán JSON đề test (định dạng xem trong docs/TEST_VA_HOC_LIEU.md)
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
                id="json-de"
                className="field-input min-h-[160px] font-mono text-[12px]"
                value={jsonNhap}
                onChange={e => setJsonNhap(e.target.value)}
                placeholder='{"tieuDe":"...","moTa":"...","dangMo":false,"cauHoi":[{"noiDung":"...","luaChon":[{"khoa":"A","nhan":"..."},...],"dapAnDung":"A","giaiThich":"..."}]}'
              />
              <button type="button" className="btn-primary min-h-[36px] px-3.5 py-1.5 text-[13px]" onClick={napJson}>
                Nạp JSON vào form
              </button>
            </div>
          )}

          {danhSach === null && <p className="text-sm text-ink-muted">Đang tải danh sách đề…</p>}
          {danhSach !== null && danhSach.length === 0 && (
            <div className="card text-center text-sm text-ink-muted">Chưa có đề test nào. Bấm “+ Tạo đề test” để bắt đầu.</div>
          )}

          {danhSach !== null && danhSach.length > 0 && (
            <div className="card overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-[13px]">
                  <thead className="border-b border-line bg-canvas/60 text-[11px] uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th className="px-4 py-3">Đề test</th>
                      <th className="px-4 py-3">Câu hỏi</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3">Lượt làm</th>
                      <th className="px-4 py-3">Điểm TB</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {danhSach.map(t => (
                      <tr key={t.id} className="border-b border-line/60 last:border-0">
                        <td className="px-4 py-3">
                          <span className="block font-semibold text-ink-strong">{t.tieuDe}</span>
                          <span className="block text-[11.5px] text-ink-muted">
                            Thứ tự {t.thuTu}
                            {t.thoiGianPhut ? ` · ${t.thoiGianPhut} phút` : ''}
                            {t.capNhatLuc ? ` · ${dinhDangNgay(t.capNhatLuc)}` : ''}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums">{t.soCau}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              t.dangMo ? 'bg-success-soft text-success' : 'bg-canvas text-ink-muted'
                            }`}
                          >
                            {t.dangMo ? 'Đang mở' : 'Đang đóng'}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums">{t.soLanLam}</td>
                        <td className="px-4 py-3 tabular-nums">{t.diemTrungBinh == null ? '—' : t.diemTrungBinh.toFixed(2)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <a
                              href={`/admin/test-results?testId=${encodeURIComponent(t.id)}`}
                              className="btn-ghost min-h-[32px] px-2.5 py-1 text-[12px]"
                            >
                              Kết quả
                            </a>
                            <button
                              type="button"
                              className="btn-ghost min-h-[32px] px-2.5 py-1 text-[12px]"
                              onClick={() => void doiTrangThai(t)}
                            >
                              {t.dangMo ? 'Đóng' : 'Mở'}
                            </button>
                            <button
                              type="button"
                              className="btn-ghost min-h-[32px] px-2.5 py-1 text-[12px]"
                              onClick={() => void moSua(t.id)}
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              className="btn-ghost min-h-[32px] px-2.5 py-1 text-[12px] text-danger"
                              onClick={() => void xoa(t)}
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
        </>
      )}

      {form && (
        <>
          <div className="card mb-4 space-y-3">
            <h2 className="font-display text-[16px] font-bold text-ink-strong">
              {form.id ? 'Sửa đề test' : 'Tạo đề test mới'}
            </h2>
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
              <div>
                <label htmlFor="ten-de" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                  Tên bài test
                </label>
                <input
                  id="ten-de"
                  className="field-input"
                  value={form.tieuDe}
                  onChange={e => setForm({ ...form, tieuDe: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="thu-tu-de" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                  Thứ tự hiển thị
                </label>
                <input
                  id="thu-tu-de"
                  type="number"
                  min={0}
                  className="field-input"
                  value={form.thuTu}
                  onChange={e => setForm({ ...form, thuTu: Number(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div>
              <label htmlFor="mo-ta-de" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                Mô tả ngắn
              </label>
              <textarea
                id="mo-ta-de"
                className="field-input min-h-[60px]"
                value={form.moTa}
                onChange={e => setForm({ ...form, moTa: e.target.value })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
              <div>
                <label htmlFor="thoi-gian-de" className="mb-1 block text-[12px] font-semibold text-ink-strong">
                  Thời gian gợi ý (phút)
                </label>
                <input
                  id="thoi-gian-de"
                  type="number"
                  min={1}
                  max={600}
                  className="field-input"
                  placeholder="Không giới hạn"
                  value={form.thoiGianPhut}
                  onChange={e => setForm({ ...form, thoiGianPhut: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2.5 text-[13px] font-semibold text-ink-strong sm:mt-6">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#0D9488]"
                  checked={form.dangMo}
                  onChange={e => setForm({ ...form, dangMo: e.target.checked })}
                />
                Mở đề cho học sinh làm
              </label>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[16px] font-bold text-ink-strong">Câu hỏi ({form.cauHoi.length})</h2>
            <div className="ml-auto flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-ghost min-h-[36px] px-3 py-1.5 text-[12.5px]"
                onClick={() => setNhapJson(v => !v)}
              >
                {nhapJson ? 'Ẩn JSON' : 'Nạp JSON'}
              </button>
              <button
                type="button"
                className="btn-ghost min-h-[36px] px-3 py-1.5 text-[12.5px]"
                onClick={themCauHoi}
              >
                + Thêm câu
              </button>
            </div>
          </div>

          {nhapJson && (
            <div className="card mb-4 space-y-2">
              <label htmlFor="json-de-2" className="text-[13px] font-semibold text-ink-strong">
                Dán JSON đề test — sẽ thay nội dung form hiện tại
              </label>
              <textarea
                id="json-de-2"
                className="field-input min-h-[140px] font-mono text-[12px]"
                value={jsonNhap}
                onChange={e => setJsonNhap(e.target.value)}
              />
              <button type="button" className="btn-primary min-h-[36px] px-3.5 py-1.5 text-[13px]" onClick={napJson}>
                Nạp JSON vào form
              </button>
            </div>
          )}

          <div className="space-y-4">
            {form.cauHoi.map((q, ci) => (
              <section key={q.id} className="card space-y-3">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-canvas text-[12px] font-bold text-ink">
                    {ci + 1}
                  </span>
                  <span className="text-[12px] font-semibold text-ink-muted">Câu hỏi trắc nghiệm</span>
                  <button
                    type="button"
                    className="ml-auto btn-ghost min-h-[32px] px-2.5 py-1 text-[12px] text-danger disabled:opacity-40"
                    disabled={form.cauHoi.length <= 1}
                    onClick={() => xoaCauHoi(ci)}
                  >
                    Xoá câu
                  </button>
                </div>

                <div>
                  <label htmlFor={`cau-hoi-${ci}`} className="mb-1 block text-[12px] font-semibold text-ink-strong">
                    Nội dung câu hỏi
                  </label>
                  <textarea
                    id={`cau-hoi-${ci}`}
                    className="field-input min-h-[60px]"
                    value={q.noiDung}
                    onChange={e => suaCauHoi(ci, { noiDung: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  {q.luaChon.map((o, oi) => (
                    <div key={o.khoa} className="flex items-center gap-2">
                      <span className="w-6 shrink-0 text-center text-[13px] font-bold text-ink-muted">{o.khoa}.</span>
                      <input
                        aria-label={`Lựa chọn ${o.khoa} của câu ${ci + 1}`}
                        className="field-input"
                        value={o.nhan}
                        onChange={e => suaLuaChon(ci, oi, e.target.value)}
                        placeholder={`Nội dung lựa chọn ${o.khoa}`}
                      />
                      <button
                        type="button"
                        aria-label={`Xoá lựa chọn ${o.khoa}`}
                        className="btn-ghost min-h-[34px] shrink-0 px-2 py-1 text-[13px] text-danger disabled:opacity-40"
                        disabled={q.luaChon.length <= 2}
                        onClick={() => xoaLuaChon(ci, oi)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {q.luaChon.length < MA_LUA_CHON.length && (
                    <button
                      type="button"
                      className="btn-ghost min-h-[32px] px-2.5 py-1 text-[12px]"
                      onClick={() => themLuaChon(ci)}
                    >
                      + Thêm lựa chọn
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                  <div>
                    <label htmlFor={`dap-an-${ci}`} className="mb-1 block text-[12px] font-semibold text-ink-strong">
                      Đáp án đúng
                    </label>
                    <select
                      id={`dap-an-${ci}`}
                      className="field-input"
                      value={q.dapAnDung}
                      onChange={e => suaCauHoi(ci, { dapAnDung: e.target.value })}
                    >
                      {q.luaChon.map(o => (
                        <option key={o.khoa} value={o.khoa}>
                          {o.khoa}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`giai-thich-${ci}`} className="mb-1 block text-[12px] font-semibold text-ink-strong">
                      Giải thích (hiện sau khi nộp)
                    </label>
                    <textarea
                      id={`giai-thich-${ci}`}
                      className="field-input min-h-[60px]"
                      value={q.giaiThich}
                      onChange={e => suaCauHoi(ci, { giaiThich: e.target.value })}
                    />
                  </div>
                </div>
              </section>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-2">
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
              disabled={dangLuu}
              onClick={() => void luu()}
            >
              {dangLuu ? 'Đang lưu…' : form.id ? 'Lưu thay đổi' : 'Tạo đề test'}
            </button>
          </div>
        </>
      )}
    </AdminShell>
  );
}
