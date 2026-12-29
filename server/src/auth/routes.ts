/**
 * API xác thực.
 *
 * Cookie phiên là httpOnly, sameSite=lax, chỉ secure khi chạy production.
 * Không trả token trong thân phản hồi — trình duyệt không bao giờ đọc được nó
 * bằng JavaScript, nên một lỗ hổng XSS cũng không lấy được phiên.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import type { AppConfig } from '../config.ts';
import { COOKIE_NAME, hashToken, newSessionToken } from '../security/token.ts';
import { LoginSchema } from '../validation.ts';
import { dangNhap, docPhien, thuHoiPhien } from './service.ts';
import { hashPassword, passwordIssues, verifyPassword } from '../security/password.ts';
import { query, queryOne } from '../db.ts';

export type PhuThuocRoute = { db: pg.Pool; config: AppConfig };

/** Đọc phiên hiện tại từ cookie. Trả null nếu không có hoặc đã hết hạn. */
export async function phienHienTai(request: FastifyRequest, db: pg.Pool) {
  const token = request.cookies?.[COOKIE_NAME];
  if (!token) return null;
  return docPhien(db, token);
}

export async function authRoutes(app: FastifyInstance, opts: PhuThuocRoute): Promise<void> {
  const { db, config } = opts;

  app.post(
    '/login',
    { config: { rateLimit: { max: config.NODE_ENV === 'test' ? 1000 : 10, timeWindow: '1 minute' } } },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const daKiem = LoginSchema.safeParse(request.body);
      if (!daKiem.success) {
        return reply.code(400).send({
          error: 'INVALID_INPUT',
          message: 'Tên đăng nhập hoặc mật khẩu không hợp lệ.'
        });
      }

      const { username, password } = daKiem.data;
      const ketQua = await dangNhap(
        db,
        username,
        password,
        8,
        15,
        config.SESSION_HOURS,
        request.ip,
        request.headers['user-agent'] ?? null
      );

      if (!ketQua.ok) {
        if (ketQua.code === 'TAM_KHOA') {
          return reply.code(423).send({
            error: 'TAM_KHOA',
            message: 'Tài khoản tạm khoá do đăng nhập sai nhiều lần. Vui lòng thử lại sau.'
          });
        }
        if (ketQua.code === 'BI_KHOA') {
          return reply.code(403).send({
            error: 'BI_KHOA',
            message: 'Tài khoản đã bị khoá. Liên hệ giáo viên hoặc quản trị viên.'
          });
        }
        return reply.code(401).send({
          error: 'SAI_THONG_TIN',
          message: 'Tên đăng nhập hoặc mật khẩu không đúng.'
        });
      }

      reply.setCookie(COOKIE_NAME, ketQua.token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.NODE_ENV === 'production',
        path: '/',
        maxAge: config.SESSION_HOURS * 3600
      });

      const phien = await docPhien(db, ketQua.token);
      return reply.send({
        user: {
          username: ketQua.nguoiDung.username,
          role: ketQua.nguoiDung.role,
          phaiDoiMatKhau: ketQua.nguoiDung.phai_doi_mat_khau
        },
        student: phien?.student ?? null
      });
    }
  );

  /** Danh sách lớp cho ô chọn lớp ở màn hình đăng nhập bằng mã nhật kí. */
  app.get('/code-classes', async (_request: FastifyRequest, reply: FastifyReply) => {
    const rows = await query<{ id: string; ma: string; ten: string; truong: string }>(
      db,
      `select c.id, c.ma, c.ten, sc.ten as truong
         from classes c
         join schools sc on sc.id = c.school_id
        where c.dang_hoat_dong and sc.dang_hoat_dong
          and exists (select 1 from students st where st.class_id = c.id)
        order by sc.ten, c.ten`
    );
    return reply.send({ classes: rows });
  });

  /**
   * Đăng nhập bằng mã nhật kí (không cần mật khẩu) cho học sinh.
   * Mã được chuẩn hoá chữ hoa, bỏ khoảng trắng; chấp nhận cả mã phụ (alias)
   * và phân biệt mã trùng nhau giữa các lớp nhờ classId.
   */
  app.post(
    '/code-login',
    // Cả lớp cùng đăng nhập từ một mạng trường (chung IP) nên hạn mức phải đủ
    // cho ~40 học sinh và vài lần gõ nhầm; vẫn chặn dò mã tự động ở mức thô.
    { config: { rateLimit: { max: config.NODE_ENV === 'test' ? 1000 : 300, timeWindow: '1 minute' } } },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const body = request.body as { code?: unknown; classId?: unknown };
      const maNhap = typeof body?.code === 'string' ? body.code.trim().toUpperCase().replace(/\s+/g, '') : '';
      const lopId = typeof body?.classId === 'string' ? body.classId : '';
      if (maNhap.length < 3 || maNhap.length > 24 || !/^[A-Z0-9-]+$/.test(maNhap) || !lopId) {
        return reply.code(400).send({
          error: 'DU_LIEU_KHONG_HOP_LE',
          message: 'Em nhập mã nhật kí và chọn lớp của mình nhé.'
        });
      }

      const rows = await query<{
        user_id: string;
        username: string;
        role: string;
        dang_hoat_dong: boolean;
      }>(
        db,
        `select u.id as user_id, u.username, u.role, u.dang_hoat_dong
           from students st
           join classes c on c.id = st.class_id
           join schools sc on sc.id = st.school_id
           join users u on u.student_id = st.id and u.role = 'student'
          where st.class_id = $1
            and (
              upper(st.ma) = $2
              or exists (
                select 1 from student_code_aliases a
                 where a.student_id = st.id and upper(a.alias) = $2
              )
            )
          limit 1`,
        [lopId, maNhap]
      );
      const row = rows[0];
      if (!row) {
        return reply.code(401).send({
          error: 'SAI_THONG_TIN',
          message: 'Mã nhật kí hoặc lớp chưa đúng. Em kiểm tra lại mã và chọn đúng lớp của mình nhé.'
        });
      }
      if (!row.dang_hoat_dong) {
        return reply.code(403).send({
          error: 'BI_KHOA',
          message: 'Tài khoản đã bị khoá. Liên hệ giáo viên hoặc quản trị viên.'
        });
      }

      const token = newSessionToken();
      await query(
        db,
        `insert into sessions (user_id, token_hash, ip, user_agent, het_han)
         values ($1, $2, $3, $4, now() + ($5 || ' hours')::interval)`,
        [row.user_id, hashToken(token), request.ip, request.headers['user-agent'] ?? null, String(config.SESSION_HOURS)]
      );
      await query(db, `update users set dang_nhap_cuoi = now(), cap_nhat_luc = now() where id = $1`, [
        row.user_id
      ]);

      reply.setCookie(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.NODE_ENV === 'production',
        path: '/',
        maxAge: config.SESSION_HOURS * 3600
      });

      const phien = await docPhien(db, token);
      return reply.send({
        user: { username: row.username, role: row.role, phaiDoiMatKhau: false },
        student: phien?.student ?? null
      });
    }
  );

  app.post('/logout', async (request: FastifyRequest, reply: FastifyReply) => {
    const token = request.cookies?.[COOKIE_NAME];
    if (token) await thuHoiPhien(db, token);
    reply.clearCookie(COOKIE_NAME, { path: '/' });
    return reply.send({ ok: true });
  });

  app.get('/me', async (request: FastifyRequest, reply: FastifyReply) => {
    const phien = await phienHienTai(request, db);
    if (!phien) {
      return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });
    }
    return reply.send({
      user: {
        username: phien.user.username,
        role: phien.user.role,
        phaiDoiMatKhau: phien.user.phai_doi_mat_khau
      },
      student: phien.student
    });
  });

  /**
   * Đổi mật khẩu. Áp dụng cho mọi vai, kể cả học sinh bị buộc đổi lần đầu.
   *
   * Sau khi đổi: thu hồi mọi phiên khác, giữ phiên đang dùng để người học
   * không bị đá ra ngay giữa buổi.
   */
  app.post(
    '/change-password',
    // Chống dò mật khẩu hiện tại bằng cách thử liên tục.
    { config: { rateLimit: { max: config.NODE_ENV === 'test' ? 1000 : 5, timeWindow: '15 minutes' } } },
    async (request: FastifyRequest, reply: FastifyReply) => {
    const phien = await phienHienTai(request, db);
    if (!phien) {
      return reply.code(401).send({ error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });
    }

    const body = request.body as { currentPassword?: unknown; newPassword?: unknown };
    if (typeof body?.currentPassword !== 'string' || typeof body?.newPassword !== 'string') {
      return reply.code(400).send({
        error: 'DU_LIEU_KHONG_HOP_LE',
        message: 'Thiếu mật khẩu hiện tại hoặc mật khẩu mới.'
      });
    }

    const loiMatKhau = passwordIssues(body.newPassword);
    if (loiMatKhau.length > 0) {
      return reply.code(400).send({ error: 'MAT_KHAU_YEU', message: loiMatKhau.join(' ') });
    }
    if (body.currentPassword === body.newPassword) {
      return reply.code(400).send({
        error: 'MAT_KHAU_TRUNG',
        message: 'Mật khẩu mới phải khác mật khẩu hiện tại.'
      });
    }

    const nguoiDung = await queryOne<{ password_hash: string }>(
      db,
      `select password_hash from users where id = $1`,
      [phien.user.id]
    );
    if (!nguoiDung || !(await verifyPassword(nguoiDung.password_hash, body.currentPassword))) {
      return reply.code(401).send({ error: 'SAI_MAT_KHAU', message: 'Mật khẩu hiện tại không đúng.' });
    }

    const hash = await hashPassword(body.newPassword);
    await query(
      db,
      `update users set password_hash = $2, phai_doi_mat_khau = false, cap_nhat_luc = now()
        where id = $1`,
      [phien.user.id, hash]
    );

    await query(
      db,
      `update sessions set thu_hoi_luc = now()
        where user_id = $1 and id <> $2 and thu_hoi_luc is null`,
      [phien.user.id, phien.sessionId]
    );

    return reply.send({ ok: true });
  });
}
