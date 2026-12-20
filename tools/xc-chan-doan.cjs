/**
 * Chẩn đoán nhanh bản triển khai Xoay Chiều qua Arcane API.
 *
 * Trả lời ba câu:
 *   1. Service nào đang chạy, service nào tắt (api / web / db).
 *   2. Container api có log lỗi gì khi khởi động (migration, DATABASE_URL...).
 *   3. Địa chỉ công khai có trả lời được /api/health không.
 *
 * Không sửa gì trên máy chủ: chỉ đọc.
 *
 *   ARC_USER=... ARC_PASS=... node tools/xc-chan-doan.cjs
 *   ARC_BASE=https://arcane.ducdz.top   (mặc định)
 *   APP_URL=https://xoaychieu.ducdz.top (mặc định)
 */
const ARC_BASE = process.env.ARC_BASE || 'https://arcane.ducdz.top';
const APP_URL = process.env.APP_URL || 'https://xoaychieu.ducdz.top';

let token = '';
let envId = '';

async function goi(duong, opts = {}) {
  const res = await fetch(ARC_BASE + duong, {
    ...opts,
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + token,
      ...(opts.headers || {})
    }
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* không phải JSON */
  }
  return { ok: res.ok, status: res.status, json, text };
}

function ngan(giaTri, so = 300) {
  const s = typeof giaTri === 'string' ? giaTri : JSON.stringify(giaTri);
  return (s || '').replace(/\s+/g, ' ').slice(0, so);
}

(async () => {
  if (!process.env.ARC_USER || !process.env.ARC_PASS) {
    console.error('Thiếu ARC_USER / ARC_PASS (tài khoản Arcane).');
    process.exit(1);
  }

  // 0. Bản công khai trước, để biết triệu chứng ngay cả khi Arcane lỗi.
  console.log('=== 0. BẢN CÔNG KHAI ===');
  for (const duong of ['/api/health', '/api/auth/me', '/']) {
    try {
      const r = await fetch(APP_URL + duong, { redirect: 'manual' });
      const than = await r.text();
      console.log(`  ${duong} -> ${r.status} ${r.headers.get('content-type') || ''} | ${ngan(than, 120)}`);
    } catch (e) {
      console.log(`  ${duong} -> LỖI KẾT NỐI: ${e.message}`);
    }
  }

  // 1. Đăng nhập Arcane.
  console.log('\n=== 1. ARCANE ===');
  const login = await fetch(ARC_BASE + '/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: process.env.ARC_USER, password: process.env.ARC_PASS })
  });
  const lj = await login.json().catch(() => null);
  token = lj?.data?.token;
  envId = Object.keys(lj?.data?.user?.permissionsByEnv || {})[0];
  if (!token || !envId) {
    console.log('  đăng nhập thất bại:', ngan(lj));
    process.exit(1);
  }
  console.log(`  đăng nhập ok | người dùng: ${lj.data.user.displayName || lj.data.user.username} | env: ${envId}`);

  // 2. Project và trạng thái tổng.
  console.log('\n=== 2. PROJECT ===');
  const dsProject = await goi(`/api/agents/${envId}/projects`);
  const projects = dsProject.json?.data || dsProject.json || [];
  for (const p of Array.isArray(projects) ? projects : []) {
    console.log(`  ${p.name || p.id} | trạng thái: ${p.status || p.state || '?'} | cập nhật: ${p.updatedAt || '?'}`);
  }

  // 3. Container: trạng thái, sức khoẻ, số lần khởi động lại.
  console.log('\n=== 3. CONTAINER ===');
  const dsContainer = await goi(`/api/agents/${envId}/containers`);
  const danhSach = dsContainer.json?.data || dsContainer.json?.containers || dsContainer.json || [];
  const ds = Array.isArray(danhSach) ? danhSach : [];
  if (ds.length === 0) console.log('  (không đọc được danh sách container)', ngan(dsContainer.text));
  const coLienQuan = [];
  for (const c of ds) {
    const ten = String(c.name || c.names || '');
    const anh = String(c.image || '');
    const laCuaXc = /xoay|xoaychieu|xc-/i.test(ten) || /\/(api|web):/i.test(anh);
    if (!laCuaXc && !/postgres|nginx/i.test(anh)) continue;
    coLienQuan.push(c);
    const s = c.state || {};
    console.log(
      `  ${ten || c.id} | ${anh} | status=${s.status || c.status || '?'} health=${s.health?.status || s.health || '-'} exit=${s.exitCode ?? '-'} | ${s.startedAt || ''}`
    );
  }

  // 4. Log container api.
  console.log('\n=== 4. LOG API ===');
  const apiC = coLienQuan.find(c => /\/api:|-api-|xc-api/i.test(String(c.image || '') + ' ' + String(c.name || '')));
  if (!apiC) {
    console.log('  không thấy container api trong danh sách đọc được');
  } else {
    const id = apiC.id || apiC.Id;
    for (const duong of [`/api/agents/${envId}/containers/${id}/logs?tail=80`, `/api/agents/${envId}/containers/${id}/logs/download`]) {
      const logs = await goi(duong);
      if (logs.ok) {
        console.log(`  (${duong})`);
        console.log(String(logs.json ? JSON.stringify(logs.json) : logs.text).slice(0, 4000));
        break;
      }
      console.log(`  ${duong} -> ${logs.status}`);
    }
  }

  // 5. Kết luận máy đọc được.
  console.log('\n=== 5. GỢI Ý ===');
  console.log('  Bản công khai trả 502 ở /api nghĩa là máy chủ API không nhận được kết nối.');
  console.log('  Nếu container api đã thoát: xem log ở mục 4 (thường là DATABASE_URL sai hoặc migration lỗi).');
  console.log('  Nếu container api vẫn "running" nhưng /api 502: kiểm tra định tuyến tên miền trong Cloudflare Tunnel.');
})().catch(e => {
  console.error('LỖI:', e.message);
  process.exitCode = 1;
});
