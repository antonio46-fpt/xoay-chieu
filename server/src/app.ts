/**
 * Lắp ráp ứng dụng Fastify.
 *
 * Tách khỏi server.ts để test có thể dựng app mà không cần mở cổng.
 */
import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { AppConfig } from './config.ts';
import { closePool, getPool } from './db.ts';
import { authRoutes } from './auth/routes.ts';
import { studentRoutes } from './routes/student.ts';
import { adminRoutes } from './routes/admin.ts';
import { importRoutes } from './routes/importExport.ts';
import { staffRoutes } from './routes/staff.ts';
import { adminTestRoutes, studentTestRoutes } from './routes/tests.ts';
import { adminTestResultRoutes } from './routes/testResults.ts';
import { adminResourceRoutes, resourceFileRoutes, studentResourceRoutes } from './routes/resources.ts';
import { studentHocLieuNhatKyRoutes } from './routes/hocLieuNhatKy.ts';
import { adminTramTranhBienRoutes, publicTramTranhBienRoutes } from './routes/tramTranhBien.ts';
import { adminHanhTrinhRoutes, publicHocLieuRoutes } from './routes/hanhTrinh.ts';

export async function buildApp(config: AppConfig): Promise<FastifyInstance> {
  const app = Fastify({
    trustProxy: config.TRUST_PROXY,
    logger: {
      level: config.NODE_ENV === 'test' ? 'silent' : 'info',
      // Không bao giờ ghi cookie hay mật khẩu vào log.
      redact: ['req.headers.cookie', 'req.headers.authorization', 'body.password']
    }
  });

  const db = getPool(config.DATABASE_URL);

  await app.register(helmet, {
    // API chỉ trả JSON, không nhúng tài nguyên nào: CSP chặt nhất có thể.
    // Giao diện React là tệp tĩnh do Nginx phục vụ, đặt CSP riêng ở đó.
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"]
      }
    },
    // Chống clickjacking ở tầng header (helmet mặc định SAMEORIGIN).
    frameguard: { action: 'deny' },
    // HSTS chỉ có ý nghĩa khi chạy HTTPS thật.
    hsts: config.NODE_ENV === 'production' ? { maxAge: 31_536_000, includeSubDomains: true } : false,
    referrerPolicy: { policy: 'no-referrer' },
    crossOriginResourcePolicy: { policy: 'same-site' }
  });

  await app.register(cookie, { secret: config.COOKIE_SECRET });

  // Frontend chạy khác cổng khi phát triển, nên cần CORS kèm credentials.
  // Portal tĩnh (jouna.agility.ink) gửi bài tranh biện về API này nên luôn nằm trong danh sách cho phép.
  const corsOrigin = new Set(
    config.CORS_ORIGIN.split(',')
      .map(item => item.trim())
      .filter(Boolean)
  );
  for (const origin of ['https://jouna.agility.ink', 'http://localhost:8765', 'http://127.0.0.1:8765']) {
    corsOrigin.add(origin);
  }
  await app.register(cors, {
    origin: [...corsOrigin],
    credentials: true
  });

  await app.register(rateLimit, {
    // Bộ kiểm thử đăng nhập nhiều lần liên tiếp nên dùng hạn mức rộng hơn.
    max: config.NODE_ENV === 'test' ? 10000 : 120,
    timeWindow: '1 minute',
    errorResponseBuilder: () => ({
      error: 'QUA_NHIEU_YEU_CAU',
      message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.'
    })
  });

  app.get('/api/health', async () => {
    const batDau = Date.now();
    let dbOk = false;
    try {
      await db.query('select 1');
      dbOk = true;
    } catch {
      dbOk = false;
    }
    return {
      ok: dbOk,
      database: dbOk ? 'ok' : 'unreachable',
      uptimeGiay: Math.round(process.uptime()),
      doTreMs: Date.now() - batDau
    };
  });

  await app.register(authRoutes, { prefix: '/api/auth', db, config });
  await app.register(studentRoutes, { prefix: '/api/me', db, config });
  await app.register(adminRoutes, { prefix: '/api/admin', db, config });
  await app.register(importRoutes, { prefix: '/api/admin', db, config });
  await app.register(staffRoutes, { prefix: '/api/staff', db, config });

  // Module Test + Kết quả Bài Test + Kho học liệu mở rộng.
  await app.register(studentTestRoutes, { prefix: '/api/me/tests', db, config });
  await app.register(adminTestRoutes, { prefix: '/api/admin/tests', db, config });
  await app.register(adminTestResultRoutes, { prefix: '/api/admin/test-results', db, config });
  await app.register(studentResourceRoutes, { prefix: '/api/me/resources', db, config });
  await app.register(adminResourceRoutes, { prefix: '/api/admin/resources', db, config });
  await app.register(resourceFileRoutes, { prefix: '/api/hoc-lieu', db, config });
  await app.register(studentHocLieuNhatKyRoutes, { prefix: '/api/me/hoc-lieu-nhat-ky', db, config });

  // Bài gửi từ các phần tranh biện ngoài nhật ký (portal tĩnh jouna.agility.ink).
  await app.register(publicTramTranhBienRoutes, { prefix: '/api/hoc-lieu/tram-tranh-bien', db, config });
  await app.register(adminTramTranhBienRoutes, { prefix: '/api/admin/tram-tranh-bien', db, config });

  // Hồ sơ hành trình học sinh (nhật kí + phòng tranh + trạm tranh biện) và xuất rubric.
  await app.register(publicHocLieuRoutes, { prefix: '/api/hoc-lieu', db, config });
  await app.register(adminHanhTrinhRoutes, { prefix: '/api/admin/hanh-trinh', db, config });

  // Phản hồi lỗi thống nhất. Không lộ stack trace ra ngoài khi production.
  app.setErrorHandler((loi: Error & { statusCode?: number }, request, reply) => {
    request.log.error({ err: loi }, 'Lỗi xử lý yêu cầu');
    const ma = loi.statusCode ?? 500;
    return reply.code(ma).send({
      error: ma === 500 ? 'LOI_MAY_CHU' : 'LOI_YEU_CAU',
      message:
        ma === 500 && config.NODE_ENV === 'production'
          ? 'Máy chủ gặp lỗi. Vui lòng thử lại.'
          : loi.message
    });
  });

  app.setNotFoundHandler((_request, reply) =>
    reply.code(404).send({ error: 'KHONG_TIM_THAY', message: 'Đường dẫn không tồn tại.' })
  );

  app.addHook('onClose', async () => {
    await closePool();
  });

  return app;
}
