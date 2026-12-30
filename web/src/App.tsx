import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { authApi, type PhienNguoiDung } from './api/client';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import { batDauTheoDoiMang } from './lib/queue';
import { datNoiDungMoi, type Tuan } from './content';
import { api } from './api/client';

// Các màn hình ít dùng hoặc nặng (quản trị, làm bài, đổi mật khẩu) được tách
// thành chunk riêng để điện thoại yếu không phải tải toàn bộ JavaScript ngay.
const WeekPage = lazy(() => import('./pages/WeekPage'));
const WeekPageN = lazy(() => import('./pages/WeekPageN'));
const TienBoPage = lazy(() => import('./pages/TienBoPage'));
const ChangePasswordPage = lazy(() => import('./pages/ChangePasswordPage'));
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'));
const AdminStudents = lazy(() => import('./pages/admin/AdminStudents'));
const AdminSubmissions = lazy(() => import('./pages/admin/AdminSubmissions'));
const AdminContent = lazy(() => import('./pages/admin/AdminContent'));
const AdminTests = lazy(() => import('./pages/admin/AdminTests'));
const AdminTestResults = lazy(() => import('./pages/admin/AdminTestResults'));
const AdminResources = lazy(() => import('./pages/admin/AdminResources'));
const AdminTramTranhBien = lazy(() => import('./pages/admin/AdminTramTranhBien'));
const AdminHanhTrinh = lazy(() => import('./pages/admin/AdminHanhTrinh'));
const TestPage = lazy(() => import('./pages/TestPage'));
const HocLieuPage = lazy(() => import('./pages/HocLieuPage'));

type ManHinh =
  | { ten: 'dashboard' }
  | { ten: 'week'; tuan: number }
  | { ten: 'review' }
  | { ten: 'test' }
  | { ten: 'hoc-lieu' };

function ChoTai({ children }: { children: ReactNode }): JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center px-4" role="status" aria-live="polite">
          <p className="text-sm text-ink-muted">Đang tải giao diện…</p>
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

/**
 * Trạng thái cấp cao nhất: đang kiểm tra phiên → chưa đăng nhập → đã đăng nhập.
 *
 * Không lưu thông tin đăng nhập ở localStorage. Mỗi lần mở trang đều hỏi
 * /api/auth/me để biết phiên còn hiệu lực hay không.
 */
export default function App(): JSX.Element {
  const [phien, setPhien] = useState<PhienNguoiDung | null>(null);
  const [dangKiemTra, setDangKiemTra] = useState(true);
  const [manHinh, setManHinh] = useState<ManHinh>({ ten: 'dashboard' });
  const [dangDoiMatKhau, setDangDoiMatKhau] = useState(false);

  // Nạp nội dung 4 tuần từ máy chủ để quản trị viên sửa được mà không build lại.
  // Nếu lỗi mạng, giao diện dùng bản đóng gói sẵn trong build — không chặn.
  useEffect(() => {
    if (!phien) return;
    let huy = false;
    const laQuanTri = ['admin', 'super_admin', 'research_viewer', 'teacher', 'coordinator'].includes(phien.user.role);

    const lay = laQuanTri
      ? api<{ items: { noiDung: Tuan }[] }>('/api/admin/content').then(kq => kq.items.map(i => i.noiDung))
      : api<{ weeks: Tuan[] }>('/api/me/content').then(kq => kq.weeks);

    void lay
      .then(weeks => {
        if (!huy) datNoiDungMoi(weeks);
      })
      .catch(() => {
        /* giữ bản đóng gói */
      });

    return () => {
      huy = true;
    };
  }, [phien]);

  // Gửi lại bài còn trong hàng đợi mỗi khi có mạng.
  useEffect(() => batDauTheoDoiMang(), []);

  useEffect(() => {
    let huy = false;
    authApi
      .me()
      .then(kq => {
        if (!huy) setPhien(kq);
      })
      .catch(() => {
        if (!huy) setPhien(null);
      })
      .finally(() => {
        if (!huy) setDangKiemTra(false);
      });
    return () => {
      huy = true;
    };
  }, []);

  // Điều hướng chung của 3 khu vực học sinh + các mục phụ.
  function diTheoMuc(key: string, dongDoiMatKhau = false): void {
    if (key === 'doi-mat-khau') {
      setDangDoiMatKhau(true);
      return;
    }
    if (dongDoiMatKhau) setDangDoiMatKhau(false);
    if (key === 'hanh-trinh') setManHinh({ ten: 'dashboard' });
    else if (key === 'bai-test') setManHinh({ ten: 'test' });
    else if (key === 'hoc-lieu') setManHinh({ ten: 'hoc-lieu' });
    else if (key === 'bai-da-nop') setManHinh({ ten: 'review' });
  }

  if (dangKiemTra) {
    return (
      <div className="grid min-h-screen place-items-center" role="status" aria-live="polite">
        <div className="flex items-center gap-3 text-ink-muted">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-ink/15 border-t-gold" />
          Đang kiểm tra phiên đăng nhập…
        </div>
      </div>
    );
  }

  if (!phien) return <LoginPage onSuccess={setPhien} />;

  // Vai quản trị phải được xét TRƯỚC khối chặn "khác student" bên dưới,
  // nếu không họ sẽ rơi vào màn hình tạm dù có quyền.
  const laVaiQuanTri = ['admin', 'super_admin', 'research_viewer'].includes(phien.user.role);
  if (laVaiQuanTri) {
    const duong = window.location.pathname;
    if (duong.startsWith('/admin/students')) {
      return (
        <ChoTai>
          <AdminStudents phien={phien} />
        </ChoTai>
      );
    }
    if (duong.startsWith('/admin/submissions')) {
      return (
        <ChoTai>
          <AdminSubmissions phien={phien} />
        </ChoTai>
      );
    }
    if (duong.startsWith('/admin/content')) {
      return (
        <ChoTai>
          <AdminContent phien={phien} />
        </ChoTai>
      );
    }
    if (duong.startsWith('/admin/tests')) {
      return (
        <ChoTai>
          <AdminTests phien={phien} />
        </ChoTai>
      );
    }
    if (duong.startsWith('/admin/test-results')) {
      return (
        <ChoTai>
          <AdminTestResults phien={phien} />
        </ChoTai>
      );
    }
    if (duong.startsWith('/admin/resources')) {
      return (
        <ChoTai>
          <AdminResources phien={phien} />
        </ChoTai>
      );
    }
    if (duong.startsWith('/admin/tram-tranh-bien')) {
      return (
        <ChoTai>
          <AdminTramTranhBien phien={phien} />
        </ChoTai>
      );
    }
    if (duong.startsWith('/admin/hanh-trinh')) {
      return (
        <ChoTai>
          <AdminHanhTrinh phien={phien} />
        </ChoTai>
      );
    }
    if (!duong.startsWith('/admin')) {
      window.location.assign('/admin');
    }
    return (
      <ChoTai>
        <AdminOverview phien={phien} />
      </ChoTai>
    );
  }

  if (phien.user.role !== 'student') {
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="card max-w-md text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Khu vực quản trị</p>
          <h1 className="mt-3 text-2xl font-bold">Trang quản trị đang được xây</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Tài khoản <strong>{phien.user.username}</strong> có vai <code>{phien.user.role}</code>. Giao diện
            quản trị sẽ nằm ở đường dẫn <code>/admin</code>.
          </p>
          <button
            type="button"
            className="btn-primary mt-6 w-full"
            onClick={() => {
              void authApi.logout().finally(() => setPhien(null));
            }}
          >
            Đăng xuất
          </button>
        </div>
      </div>
    );
  }

  // Bắt buộc đổi mật khẩu ở lần đăng nhập đầu: chặn mọi màn hình khác.
  if (phien.user.phaiDoiMatKhau) {
    return (
      <ChoTai>
        <ChangePasswordPage
          batBuoc
          onXong={() => {
            setPhien({ ...phien, user: { ...phien.user, phaiDoiMatKhau: false } });
          }}
        />
      </ChoTai>
    );
  }

  if (dangDoiMatKhau) {
    return (
      <ChoTai>
        <ChangePasswordPage
          batBuoc={false}
          onXong={() => setDangDoiMatKhau(false)}
          onHuy={() => setDangDoiMatKhau(false)}
          phien={phien}
          onNavigate={key => diTheoMuc(key, true)}
          onLoggedOut={() => setPhien(null)}
        />
      </ChoTai>
    );
  }

  // Khu quản trị: cùng phiên đăng nhập, phân biệt bằng vai và đường dẫn /admin
  const laAdmin = ['admin', 'super_admin', 'research_viewer'].includes(phien.user.role);
  const vaoAdmin = window.location.pathname.startsWith('/admin');

  if (vaoAdmin) {
    if (!laAdmin) {
      return (
        <div className="grid min-h-screen place-items-center bg-canvas px-4">
          <div className="card max-w-md text-center">
            <p className="text-sm text-ink">Tài khoản này không có quyền vào khu quản trị.</p>
            <button type="button" className="btn-primary mt-4 w-full" onClick={() => window.location.assign('/')}>
              Về trang học sinh
            </button>
          </div>
        </div>
      );
    }
    return (
      <ChoTai>
        <AdminOverview phien={phien} />
      </ChoTai>
    );
  }

  const maHocSinh = phien.student?.ma ?? phien.user.username;

  if (manHinh.ten === 'week') {
    // Chế độ N (Nâng cấp) do mã lớp quyết định ở máy chủ; chế độ G giữ nguyên
    // màn hình cũ. Nếu chưa rõ, mặc định G để không lộ phần nâng cấp.
    if (phien.student?.cheDo === 'N') {
      return (
        <ChoTai>
          <WeekPageN
            tuan={manHinh.tuan}
            ma={maHocSinh}
            onThoat={() => setManHinh({ ten: 'dashboard' })}
            onDaNop={() => undefined}
          />
        </ChoTai>
      );
    }
    return (
      <ChoTai>
        <WeekPage
          tuan={manHinh.tuan}
          ma={maHocSinh}
          onThoat={() => setManHinh({ ten: 'dashboard' })}
          onDaNop={() => undefined}
        />
      </ChoTai>
    );
  }

  if (manHinh.ten === 'review') {
    return (
      <ChoTai>
        <TienBoPage
          phien={phien}
          onNavigate={key => diTheoMuc(key)}
          onLoggedOut={() => setPhien(null)}
        />
      </ChoTai>
    );
  }

  if (manHinh.ten === 'test') {
    return (
      <ChoTai>
        <TestPage phien={phien} onNavigate={key => diTheoMuc(key)} onLoggedOut={() => setPhien(null)} />
      </ChoTai>
    );
  }

  if (manHinh.ten === 'hoc-lieu') {
    return (
      <ChoTai>
        <HocLieuPage phien={phien} onNavigate={key => diTheoMuc(key)} onLoggedOut={() => setPhien(null)} />
      </ChoTai>
    );
  }

  return (
    <Dashboard
      phien={phien}
      onLoggedOut={() => setPhien(null)}
      onOpenWeek={tuan => setManHinh({ ten: 'week', tuan })}
      onOpenReview={() => setManHinh({ ten: 'review' })}
      onOpenTest={() => setManHinh({ ten: 'test' })}
      onOpenHocLieu={() => setManHinh({ ten: 'hoc-lieu' })}
      onOpenChangePassword={() => setDangDoiMatKhau(true)}
    />
  );
}
