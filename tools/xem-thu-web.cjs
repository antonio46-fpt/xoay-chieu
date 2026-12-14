#!/usr/bin/env node
/**
 * Server XEM THỬ giao diện web trên máy (không dùng cho production).
 *
 * - Phục vụ bản build thật trong `web/dist`.
 * - Giả lập API trong bộ nhớ với dữ liệu mẫu để xem được toàn bộ giao diện
 *   mới (Bài Test, Học liệu, Nhật ký N, Tiến bộ, quản trị Test/Học liệu) khi
 *   máy chưa có PostgreSQL.
 *
 * Chạy:  node tools/xem-thu-web.cjs
 * Mở:    http://127.0.0.1:8090
 * Đăng nhập học sinh: tên bất kỳ (ví dụ hs01), mật khẩu bất kỳ.
 * Đăng nhập quản trị: tên bắt đầu bằng "quantri" hoặc "admin".
 * Hoặc vào thẳng: /__demo/vao-hoc-sinh  hoặc  /__demo/vao-admin
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'web', 'dist');
const PORT = Number(process.env.PREVIEW_PORT || 8090);
const HOST = '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon'
};

function json(res, status, data, headers = {}) {
  const than = JSON.stringify(data);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...headers
  });
  res.end(than);
}

function docBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 25 * 1024 * 1024) {
        reject(new Error('Body quá lớn'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON không hợp lệ'));
      }
    });
    req.on('error', reject);
  });
}

function docCookie(req) {
  const raw = req.headers.cookie || '';
  const map = {};
  for (const phan of raw.split(';')) {
    const i = phan.indexOf('=');
    if (i > 0) map[phan.slice(0, i).trim()] = decodeURIComponent(phan.slice(i + 1).trim());
  }
  return map;
}

const HOC_SINH = {
  id: '00000000-0000-4000-8000-000000000001',
  ma: 'HS-DEMO-01',
  truong: 'THPT Mẫu (bản xem thử)',
  lop: '10A1',
  lopMa: '10A1',
  cheDo: 'N'
};

function phienHocSinh(username = 'hs01') {
  return {
    user: { username, role: 'student', phaiDoiMatKhau: false },
    student: { ...HOC_SINH }
  };
}

function phienQuanTri() {
  return { user: { username: 'quantri', role: 'admin', phaiDoiMatKhau: false }, student: null };
}

function vaiNguoiDung(req) {
  const cookie = docCookie(req);
  return cookie.xc_demo_role === 'admin' || cookie.xc_demo_role === 'student' ? cookie.xc_demo_role : null;
}

// ------------------------------------------------------------ dữ liệu mẫu
const NOI_DUNG = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'src', 'content', 'content.json'), 'utf8'));
const WEEKS_HOC_SINH = NOI_DUNG.weeks.map(w => {
  const { nguyen_li_giao_vien: _an, ...conLai } = w;
  return conLai;
});
function tuanNoiDung(tuan) {
  return NOI_DUNG.weeks.find(w => w.tuan === tuan);
}

function chuanDe(file, id) {
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', file), 'utf8'));
  return {
    ...d,
    id,
    dangMo: true,
    thoiGianPhut: d.thoiGianPhut ?? null,
    cauHoi: d.cauHoi.map((q, i) => ({
      id: `${id.slice(0, 24)}${String(i + 1).padStart(12, '0')}`,
      noiDung: q.noiDung,
      luaChon: q.luaChon.map(o => ({ khoa: o.khoa, nhan: o.nhan })),
      dapAnDung: q.dapAnDung,
      giaiThich: q.giaiThich || ''
    }))
  };
}

const tests = [
  chuanDe('mau-test.json', '11111111-1111-4111-8111-111111111111'),
  {
    id: '22222222-2222-4222-8222-222222222222',
    tieuDe: 'Kiểm tra nhanh: 4 bước học tập',
    moTa: 'Đề ngắn 1 câu để xem kết quả tức thì.',
    thuTu: 2,
    dangMo: true,
    thoiGianPhut: 5,
    cauHoi: [
      {
        id: 'b0000001-0000-4000-8000-000000000001',
        noiDung: 'Bốn bước trong hành trình Xoay Chiều là gì?',
        luaChon: [
          { khoa: 'A', nhan: 'Thử – Nghĩ – Nói – Chia sẻ' },
          { khoa: 'B', nhan: 'Đọc – Chép – Học thuộc – Thi' },
          { khoa: 'C', nhan: 'Nghe – Ghi – Nhớ – Quên' }
        ],
        dapAnDung: 'A',
        giaiThich: 'Đó là bốn bước: Thử, Nghĩ, Nói (Nối) và Chia sẻ.'
      }
    ]
  }
];

const resources = [
  {
    id: 'a0000001-0000-4000-8000-000000000001',
    danhMuc: 'hoat_hinh',
    tieuDe: 'Video mẫu: Thử một cách mới',
    moTa: 'Bấm “Xem video” để thấy iframe/video chỉ được tải khi cần.',
    anhBia: '/__demo/cover-video.svg',
    thuTu: 1,
    congKhai: true,
    urlChinh: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    noiDung: { trang: [] }
  },
  {
    id: 'a0000001-0000-4000-8000-000000000002',
    danhMuc: 'so_tay',
    tieuDe: 'Sổ tay mẫu (PDF)',
    moTa: 'PDF 2 trang, có nút Mở tài liệu và Tải về.',
    anhBia: '/__demo/cover-pdf.svg',
    thuTu: 1,
    congKhai: true,
    urlChinh: '/__demo/so-tay.pdf',
    noiDung: { trang: [] }
  },
  {
    id: 'a0000001-0000-4000-8000-000000000003',
    danhMuc: 'so_tay',
    tieuDe: 'Sổ tay mẫu (ảnh từng trang)',
    moTa: 'Ảnh trang tải lazy, có nút tải từng trang.',
    anhBia: '/__demo/cover-so-tay-anh.svg',
    thuTu: 2,
    congKhai: true,
    urlChinh: '',
    noiDung: { trang: ['/__demo/sotay-1.svg', '/__demo/sotay-2.svg'] }
  },
  {
    id: 'a0000001-0000-4000-8000-000000000004',
    danhMuc: 'truyen_tranh',
    tieuDe: 'Truyện mẫu: 5 trang',
    moTa: 'Chuyển giữa Cuộn dọc và Lật trang; ảnh chỉ tải khi cuộn tới.',
    anhBia: '/__demo/cover-truyen.svg',
    thuTu: 1,
    congKhai: true,
    urlChinh: '',
    noiDung: {
      trang: ['/__demo/truyen-1.svg', '/__demo/truyen-2.svg', '/__demo/truyen-3.svg', '/__demo/truyen-4.svg', '/__demo/truyen-5.svg'],
      cheDoDoc: 'cuon'
    }
  },
  {
    id: 'a0000001-0000-4000-8000-000000000005',
    danhMuc: 'game',
    tieuDe: 'Game mẫu: Bắt sao',
    moTa: 'Game HTML5 nhỏ chạy trong iframe responsive.',
    anhBia: '/__demo/cover-game.svg',
    thuTu: 1,
    congKhai: true,
    urlChinh: '/__demo/game.html',
    noiDung: { trang: [] }
  },
  {
    id: 'a0000001-0000-4000-8000-000000000006',
    danhMuc: 'hoat_hinh',
    tieuDe: 'Mục đang ẩn (ví dụ lộ trình mở dần)',
    moTa: 'Mục congKhai = false sẽ không hiện với học sinh nhưng vẫn thấy ở quản trị.',
    anhBia: '/__demo/cover-video.svg',
    thuTu: 2,
    congKhai: false,
    urlChinh: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    noiDung: { trang: [] }
  }
];

const attempts = [];
const submissions = [];
const drafts = new Map();
const uploads = new Map();
const resourceFiles = new Map();
const progress = new Map();

function hocLieuRaApi(r) {
  const nd = r.noiDung && typeof r.noiDung === 'object' ? r.noiDung : {};
  const trang = Array.isArray(nd.trang) ? nd.trang : [];
  return {
    id: r.id,
    danhMuc: r.danhMuc,
    tieuDe: r.tieuDe,
    moTa: r.moTa || '',
    anhBia: r.anhBia || '',
    thuTu: Number(r.thuTu) || 0,
    congKhai: Boolean(r.congKhai),
    urlChinh: r.urlChinh || '',
    noiDung: { trang: [...trang], ...(nd.cheDoDoc ? { cheDoDoc: nd.cheDoDoc } : {}) },
    capNhatLuc: new Date().toISOString()
  };
}

function deRaApi(t) {
  return {
    id: t.id,
    tieuDe: t.tieuDe,
    moTa: t.moTa || '',
    thuTu: Number(t.thuTu) || 0,
    dangMo: Boolean(t.dangMo),
    thoiGianPhut: t.thoiGianPhut ?? null,
    capNhatLuc: new Date().toISOString(),
    cauHoi: t.cauHoi.map(q => ({
      id: q.id,
      noiDung: q.noiDung,
      luaChon: q.luaChon.map(o => ({ khoa: o.khoa, nhan: o.nhan })),
      dapAnDung: q.dapAnDung,
      giaiThich: q.giaiThich || ''
    }))
  };
}

function chamBai(test, traLoi) {
  const chiTiet = test.cauHoi.map((q, i) => {
    const daChonRaw = typeof traLoi[q.id] === 'string' ? traLoi[q.id].trim().toUpperCase() : '';
    const hopLe = q.luaChon.some(o => o.khoa === daChonRaw);
    const daChon = hopLe ? daChonRaw : null;
    return {
      cauHoiId: q.id,
      soThuTu: i + 1,
      noiDung: q.noiDung,
      daChon,
      dapAnDung: q.dapAnDung,
      dung: daChon !== null && daChon === q.dapAnDung,
      giaiThich: q.giaiThich || ''
    };
  });
  const soCauDung = chiTiet.filter(c => c.dung).length;
  return {
    diem: soCauDung,
    diemToiDa: test.cauHoi.length,
    soCauDung,
    tongSoCau: test.cauHoi.length,
    chiTiet
  };
}

function thongKeDe(test) {
  const ds = attempts.filter(a => a.testId === test.id);
  return {
    soLanLam: ds.length,
    diemCaoNhat: ds.length ? Math.max(...ds.map(a => a.diem)) : null,
    lanCuoiLuc: ds.length ? ds[ds.length - 1].thoiGianNop : null
  };
}

// --------------------------------------------------------- tài nguyên demo
function svgCard({ w, h, bg1, bg2, nhan, tieuDe, phu, soTrang }) {
  const coTrang = Boolean(soTrang);
  const coTieuDe = Math.round(coTrang ? h * 0.085 : Math.min(h * 0.16, w * 0.12));
  const coPhu = Math.round(h * (coTrang ? 0.04 : 0.055));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  <circle cx="${w * 0.85}" cy="${h * 0.18}" r="${h * 0.16}" fill="rgba(255,255,255,0.10)"/>
  <circle cx="${w * 0.12}" cy="${h * 0.82}" r="${h * 0.22}" fill="rgba(255,255,255,0.08)"/>
  <text x="${w / 2}" y="${h * 0.38}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${coTieuDe}" font-weight="bold" fill="#ffffff">${tieuDe}</text>
  <text x="${w / 2}" y="${h * 0.52}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${coPhu}" fill="rgba(255,255,255,0.85)">${phu}</text>
  <text x="${w / 2}" y="${h * 0.94}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${Math.round(h * 0.028)}" fill="rgba(255,255,255,0.65)">${nhan}</text>
  ${soTrang ? `<text x="${w / 2}" y="${h * 0.72}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${Math.round(h * 0.12)}" font-weight="bold" fill="rgba(255,255,255,0.9)">Trang ${soTrang}</text>` : ''}
</svg>`;
}

function pageComic(n) {
  const bg = ['#0f4c5c', '#0d9488', '#23305f', '#0b3a46', '#1d4ed8'][(n - 1) % 5];
  return svgCard({
    w: 800,
    h: 1200,
    bg1: bg,
    bg2: '#04141f',
    nhan: 'Truyện mẫu (bản xem thử)',
    tieuDe: 'Xoay Chiều',
    phu: 'Trang minh hoạ',
    soTrang: n
  });
}

function taoPdfMau() {
  const content1 =
    'BT /F1 26 Tf 72 760 Td (Xoay Chieu - So tay mau) Tj ET\n' +
    'BT /F1 13 Tf 72 710 Td (Day la tep PDF mau de xem trinh doc tren web.) Tj ET\n' +
    'BT /F1 13 Tf 72 686 Td (Ban xem thu: nut Tai ve se tai dung tep nay.) Tj ET';
  const content2 = 'BT /F1 20 Tf 72 760 Td (Trang 2 - Noi dung mau) Tj ET\nBT /F1 13 Tf 72 720 Td (Thay PDF nay bang tai lieu that cua ban trong Quan tri > Kho hoc lieu.) Tj ET';
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [4 0 R 6 0 R] /Count 2 >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents 5 0 R >>',
    `<< /Length ${Buffer.byteLength(content1)} >>\nstream\n${content1}\nendstream`,
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents 7 0 R >>',
    `<< /Length ${Buffer.byteLength(content2)} >>\nstream\n${content2}\nendstream`
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'utf8');
}

const GAME_HTML = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Game mẫu</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;background:#071e26;color:#e6f4f5;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:16px}
.khung{width:100%;max-width:520px;text-align:center;background:#0c2b34;border:1px solid #17414c;border-radius:18px;padding:22px}
h1{margin:0 0 6px;font-size:24px}p{margin:6px 0;color:#a9cfd8}
.san{position:relative;height:260px;margin:14px 0;border-radius:14px;background:#04141f;overflow:hidden}
button.sao{position:absolute;left:45%;top:42%;font-size:40px;line-height:1;background:none;border:0;cursor:pointer;transition:transform .1s}
button.sao:active{transform:scale(.9)}
#diem{color:#5eead4;font-size:28px}
.nut{background:#0d9488;color:#fff;border:0;border-radius:10px;padding:10px 18px;font-size:15px;font-weight:700;cursor:pointer}
</style></head><body><div class="khung">
<h1>⭐ Bắt sao</h1><p>Bấm vào ngôi sao di chuyển để ghi điểm.</p>
<div class="san"><button class="sao" id="sao" aria-label="Ngôi sao">⭐</button></div>
<p>Điểm: <b id="diem">0</b></p>
<button class="nut" id="lai">Chơi lại</button>
</div>
<script>
var diem=0;var sao=document.getElementById('sao');var oDiem=document.getElementById('diem');
sao.addEventListener('click',function(){diem++;oDiem.textContent=String(diem);sao.style.left=(5+Math.random()*78)+'%';sao.style.top=(5+Math.random()*72)+'%';});
document.getElementById('lai').addEventListener('click',function(){diem=0;oDiem.textContent='0';sao.style.left='45%';sao.style.top='42%';});
</script></body></html>`;

function traDemoAsset(res, duong) {
  const svg = (nhan) => {
    res.writeHead(200, { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'no-store' });
    res.end(nhan);
  };
  if (duong === '/__demo/so-tay.pdf') {
    res.writeHead(200, { 'content-type': 'application/pdf', 'cache-control': 'no-store' });
    return res.end(taoPdfMau());
  }
  if (duong === '/__demo/game.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(GAME_HTML);
  }
  const cover = {
    '/__demo/cover-video.svg': ['#0b3a46', '#0d9488', 'Hoạt hình', 'Video mẫu'],
    '/__demo/cover-pdf.svg': ['#23305f', '#0f4c5c', 'Sổ tay', 'PDF mẫu'],
    '/__demo/cover-so-tay-anh.svg': ['#14384f', '#0f766e', 'Sổ tay', 'Ảnh mẫu'],
    '/__demo/cover-truyen.svg': ['#4c1d95', '#0f172a', 'Truyện tranh', 'Truyện mẫu'],
    '/__demo/cover-game.svg': ['#7c2d12', '#0f172a', 'Game', 'Bắt sao']
  };
  if (cover[duong]) {
    const [bg1, bg2, n1, n2] = cover[duong];
    return svg(svgCard({ w: 800, h: 450, bg1, bg2, nhan: 'Xoay Chiều · bản xem thử', tieuDe: n1, phu: n2 }));
  }
  let m = duong.match(/^\/__demo\/truyen-(\d+)\.svg$/);
  if (m) return svg(pageComic(Number(m[1])));
  m = duong.match(/^\/__demo\/sotay-(\d+)\.svg$/);
  if (m) {
    return svg(
      svgCard({
        w: 800,
        h: 1100,
        bg1: '#0f4c5c',
        bg2: '#04141f',
        nhan: 'Sổ tay mẫu (bản xem thử)',
        tieuDe: 'Sổ tay',
        phu: 'Ảnh trang minh hoạ',
        soTrang: Number(m[1])
      })
    );
  }
  return false;
}

function mimeTheoDuoi(duong) {
  return MIME[path.extname(duong.split('?')[0]).toLowerCase()] || 'application/octet-stream';
}

// --------------------------------------------------------------- xử lý API
async function xuLyApi(req, res, duong) {
  const role = vaiNguoiDung(req);
  const method = req.method || 'GET';

  if (method === 'GET' && duong === '/api/health') return json(res, 200, { ok: true, database: 'demo' });

  // ---- Xác thực
  if (method === 'POST' && duong === '/api/auth/login') {
    const body = await docBody(req);
    const username = String(body.username || '').trim() || 'hs01';
    const laAdmin = /^(quantri|admin)/i.test(username);
    return json(res, 200, laAdmin ? phienQuanTri() : phienHocSinh(username.toLowerCase()), {
      'set-cookie': `xc_demo_role=${laAdmin ? 'admin' : 'student'}; Path=/; HttpOnly; SameSite=Lax`
    });
  }
  if (method === 'POST' && duong === '/api/auth/logout') {
    return json(res, 200, { ok: true }, { 'set-cookie': 'xc_demo_role=; Path=/; Max-Age=0' });
  }
  if (method === 'POST' && duong === '/api/auth/change-password') return json(res, 200, { ok: true });
  if (method === 'GET' && duong === '/api/auth/me') {
    if (!role) return json(res, 401, { error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập.' });
    return json(res, 200, role === 'admin' ? phienQuanTri() : phienHocSinh());
  }
  if (!role) return json(res, 401, { error: 'CHUA_DANG_NHAP', message: 'Chưa đăng nhập (bản xem thử).' });

  // ---- Nội dung
  if (method === 'GET' && duong === '/api/me/content') return json(res, 200, { weeks: WEEKS_HOC_SINH });
  if (method === 'GET' && duong === '/api/admin/content') {
    return json(res, 200, {
      items: NOI_DUNG.weeks.map(w => ({ tuan: w.tuan, tieuDe: w.title, noiDung: w, capNhatLuc: null, capNhatBoi: null }))
    });
  }
  if (method === 'GET' && duong === '/api/admin/overview') {
    return json(res, 200, {
      tongQuan: {
        soTruong: 1,
        soLop: 1,
        soHocSinh: 1,
        soDangHoatDong: 1,
        soBiKhoa: 0,
        soBaiNop: submissions.length,
        soHoanThanh4Tuan: progress.size >= 4 ? 1 : 0,
        chuaBatDau: progress.size === 0 ? 1 : 0,
        baiNopHomNay: submissions.length,
        baiNop7Ngay: submissions.length,
        tyLeHoanThanh: Math.round((progress.size / 4) * 100)
      },
      theoTuan: [1, 2, 3, 4].map(t => ({ tuan: t, soBai: submissions.filter(s => s.tuan === t).length, soHocSinh: progress.has(t) ? 1 : 0 })),
      theoLop: [{ lop: HOC_SINH.lop, truong: HOC_SINH.truong, soBai: submissions.length }]
    });
  }

  // ---- Tổng quan học sinh
  if (method === 'GET' && duong === '/api/me/overview') {
    return json(res, 200, {
      hocSinh: { ma: HOC_SINH.ma, truong: HOC_SINH.truong, lop: HOC_SINH.lop, lopMa: HOC_SINH.lopMa, cheDo: HOC_SINH.cheDo },
      soTuanDaNop: progress.size,
      cacTuan: [1, 2, 3, 4].map(t => ({
        tuan: t,
        daNop: progress.has(t),
        nopLuc: progress.get(t) || null,
        coBanNhap: drafts.has(t),
        capNhatNhapLuc: drafts.has(t) ? drafts.get(t).luc : null
      }))
    });
  }

  // ---- Bản nháp
  let m = duong.match(/^\/api\/me\/drafts\/(\d+)$/);
  if (m) {
    const tuan = Number(m[1]);
    if (method === 'GET') {
      const d = drafts.get(tuan);
      return json(res, 200, { tuan, revision: d ? d.revision : 0, cacO: d ? d.duLieu : {}, mutationId: null, capNhatLuc: d ? d.luc : null });
    }
    if (method === 'PUT') {
      const body = await docBody(req);
      const cu = drafts.get(tuan);
      const moi = { revision: (cu ? cu.revision : 0) + 1, duLieu: body.cac_o || {}, luc: new Date().toISOString() };
      drafts.set(tuan, moi);
      return json(res, 200, { ok: true, revision: moi.revision });
    }
  }

  // ---- Nộp bài Nhật ký
  if (method === 'POST' && duong === '/api/me/submissions') {
    const body = await docBody(req);
    const tuan = Number(body.tuan);
    const nguyenLi = tuanNoiDung(tuan)?.nguyen_li_giao_vien || '';
    const daCo = submissions.find(s => s.id === body.id);
    if (daCo) return json(res, 200, { ok: true, id: body.id, daNhanTruocDo: true, nguyenLiGiaoVien: nguyenLi });
    const item = {
      ...body,
      id: body.id || crypto.randomUUID(),
      tuan,
      che_do: HOC_SINH.cheDo,
      buoi: String(tuan),
      nhan_luc: new Date().toISOString(),
      da_che: false,
      ban_1_anh_id: body.ban_1_anh || null,
      ban_2_anh_id: body.ban_2_anh || null
    };
    submissions.push(item);
    progress.set(tuan, item.nhan_luc);
    drafts.delete(tuan);
    return json(res, 201, { ok: true, id: item.id, daChe: false, nguyenLiGiaoVien: nguyenLi });
  }
  if (method === 'GET' && duong.startsWith('/api/me/progress')) {
    const u = new URL(req.url, 'http://127.0.0.1');
    const ma = String(u.searchParams.get('ma') || '').trim().toLowerCase();
    if (!ma || ma !== HOC_SINH.ma.toLowerCase()) {
      return json(res, 403, { error: 'MA_KHONG_KHOP', message: 'Mã tự tạo không khớp với tài khoản đang đăng nhập.' });
    }
    return json(res, 200, { hocSinh: { ma: HOC_SINH.ma, lop: HOC_SINH.lop, truong: HOC_SINH.truong, lopMa: HOC_SINH.lopMa, cheDo: HOC_SINH.cheDo }, items: submissions });
  }
  if (method === 'GET' && duong === '/api/me/submissions') {
    return json(res, 200, { items: submissions.map(s => ({ id: s.id, tuan: s.tuan, nhanLuc: s.nhan_luc, daChe: false })) });
  }

  // ---- Ảnh học sinh tải lên (tuần 4 chế độ N)
  if (method === 'POST' && duong === '/api/me/uploads') {
    const body = await docBody(req);
    const id = crypto.randomUUID();
    const buf = Buffer.from(String(body.duLieuBase64 || '').replace(/^data:[^;]+;base64,/, ''), 'base64');
    uploads.set(id, { mime: body.kieuMime || 'image/jpeg', buf });
    return json(res, 201, { id, url: `/api/me/uploads/${id}` });
  }
  m = duong.match(/^\/api\/me\/uploads\/([0-9a-f-]+)$/i);
  if (method === 'GET' && m) {
    const f = uploads.get(m[1]);
    if (!f) return json(res, 404, { error: 'KHONG_TIM_THAY', message: 'Không tìm thấy ảnh.' });
    res.writeHead(200, { 'content-type': f.mime, 'cache-control': 'private, max-age=300' });
    return res.end(f.buf);
  }

  // ---- Module Test (học sinh)
  if (method === 'GET' && duong === '/api/me/tests') {
    return json(res, 200, {
      items: tests
        .filter(t => t.dangMo)
        .sort((a, b) => (a.thuTu || 0) - (b.thuTu || 0))
        .map(t => ({
          id: t.id,
          tieuDe: t.tieuDe,
          moTa: t.moTa || '',
          thuTu: t.thuTu || 0,
          thoiGianPhut: t.thoiGianPhut ?? null,
          soCau: t.cauHoi.length,
          ...thongKeDe(t)
        }))
    });
  }
  m = duong.match(/^\/api\/me\/tests\/([0-9a-f-]+)$/i);
  if (method === 'GET' && m) {
    const t = tests.find(x => x.id === m[1] && x.dangMo);
    if (!t) return json(res, 404, { error: 'KHONG_TIM_THAY', message: 'Bài test không tồn tại hoặc đã đóng.' });
    return json(res, 200, {
      id: t.id,
      tieuDe: t.tieuDe,
      moTa: t.moTa || '',
      thoiGianPhut: t.thoiGianPhut ?? null,
      cauHoi: t.cauHoi.map((q, i) => ({ id: q.id, soThuTu: i + 1, noiDung: q.noiDung, luaChon: q.luaChon.map(o => ({ khoa: o.khoa, nhan: o.nhan })) }))
    });
  }
  m = duong.match(/^\/api\/me\/tests\/([0-9a-f-]+)\/submit$/i);
  if (method === 'POST' && m) {
    const t = tests.find(x => x.id === m[1] && x.dangMo);
    if (!t) return json(res, 404, { error: 'KHONG_TIM_THAY', message: 'Bài test không tồn tại hoặc đã đóng.' });
    const body = await docBody(req);
    if (String(body.ma || '').trim().toLowerCase() !== HOC_SINH.ma.toLowerCase()) {
      return json(res, 403, { error: 'MA_KHONG_KHOP', message: 'Mã tự tạo không khớp với tài khoản đang đăng nhập.' });
    }
    const lop = String(body.lop || '').trim().toLowerCase();
    if (lop !== HOC_SINH.lopMa.toLowerCase() && lop !== HOC_SINH.lop.toLowerCase()) {
      return json(res, 403, { error: 'LOP_KHONG_KHOP', message: 'Lớp không khớp với lớp của tài khoản đang đăng nhập.' });
    }
    const traLoi = body.traLoi && typeof body.traLoi === 'object' ? body.traLoi : {};
    const thieu = t.cauHoi.filter(q => {
      const chon = String(traLoi[q.id] || '').trim().toUpperCase();
      return !q.luaChon.some(o => o.khoa === chon);
    });
    if (thieu.length > 0) {
      return json(res, 400, { error: 'CHUA_TRA_LOI_HET', message: `Còn ${thieu.length} câu chưa trả lời hoặc lựa chọn không hợp lệ.`, chiTiet: thieu.map((_, i) => `Câu ${i + 1}`) });
    }
    const kq = chamBai(t, traLoi);
    const attempt = {
      id: crypto.randomUUID(),
      testId: t.id,
      tenBaiTest: t.tieuDe,
      ma: HOC_SINH.ma,
      lop: HOC_SINH.lopMa,
      thoiGianNop: new Date().toISOString(),
      thoiGianLamGiay: body.thoiGianLamGiay ?? null,
      ...kq
    };
    attempts.push(attempt);
    return json(res, 201, {
      id: attempt.id,
      testId: t.id,
      tenBaiTest: t.tieuDe,
      diem: kq.diem,
      diemToiDa: kq.diemToiDa,
      soCauDung: kq.soCauDung,
      tongSoCau: kq.tongSoCau,
      thoiGianNop: attempt.thoiGianNop,
      chiTiet: kq.chiTiet
    });
  }

  // ---- Học liệu (học sinh)
  if (method === 'GET' && duong === '/api/me/resources') {
    return json(res, 200, { items: resources.filter(r => r.congKhai).map(hocLieuRaApi) });
  }
  m = duong.match(/^\/api\/hoc-lieu\/tep\/([0-9a-f-]+)$/i);
  if (method === 'GET' && m) {
    const f = resourceFiles.get(m[1]);
    if (!f) return json(res, 404, { error: 'KHONG_TIM_THAY', message: 'Không tìm thấy tệp.' });
    res.writeHead(200, { 'content-type': f.mime, 'cache-control': 'private, max-age=300' });
    return res.end(f.buf);
  }

  // ---- Quản trị (Test + Học liệu)
  if (duong.startsWith('/api/admin/') && role !== 'admin') {
    return json(res, 403, { error: 'KHONG_DU_QUYEN', message: 'Tài khoản không có quyền cho thao tác này.' });
  }
  if (method === 'GET' && duong === '/api/admin/tests') {
    return json(res, 200, {
      items: tests.map(t => ({
        id: t.id,
        tieuDe: t.tieuDe,
        moTa: t.moTa || '',
        thuTu: t.thuTu || 0,
        dangMo: Boolean(t.dangMo),
        thoiGianPhut: t.thoiGianPhut ?? null,
        soCau: t.cauHoi.length,
        soLanLam: thongKeDe(t).soLanLam,
        diemTrungBinh: attempts.filter(a => a.testId === t.id).length
          ? attempts.filter(a => a.testId === t.id).reduce((s, a) => s + a.diem, 0) / attempts.filter(a => a.testId === t.id).length
          : null,
        capNhatLuc: new Date().toISOString()
      }))
    });
  }
  if (method === 'POST' && duong === '/api/admin/tests') {
    const body = await docBody(req);
    const t = {
      id: crypto.randomUUID(),
      tieuDe: body.tieuDe || 'Đề mới',
      moTa: body.moTa || '',
      thuTu: Number(body.thuTu) || 0,
      dangMo: Boolean(body.dangMo),
      thoiGianPhut: body.thoiGianPhut ?? null,
      cauHoi: (body.cauHoi || []).map(q => ({
        id: q.id || crypto.randomUUID(),
        noiDung: q.noiDung,
        luaChon: q.luaChon || [],
        dapAnDung: q.dapAnDung,
        giaiThich: q.giaiThich || ''
      }))
    };
    tests.push(t);
    return json(res, 201, deRaApi(t));
  }
  m = duong.match(/^\/api\/admin\/tests\/([0-9a-f-]+)$/i);
  if (m) {
    const idx = tests.findIndex(t => t.id === m[1]);
    const t = idx >= 0 ? tests[idx] : null;
    if (!t) return json(res, 404, { error: 'KHONG_TIM_THAY', message: 'Không tìm thấy bài test.' });
    if (method === 'GET') return json(res, 200, deRaApi(t));
    if (method === 'PUT') {
      const body = await docBody(req);
      Object.assign(t, {
        tieuDe: body.tieuDe ?? t.tieuDe,
        moTa: body.moTa ?? t.moTa,
        thuTu: body.thuTu ?? t.thuTu,
        dangMo: body.dangMo ?? t.dangMo,
        thoiGianPhut: body.thoiGianPhut ?? null,
        cauHoi: (body.cauHoi || t.cauHoi).map(q => ({
          id: q.id || crypto.randomUUID(),
          noiDung: q.noiDung,
          luaChon: q.luaChon || [],
          dapAnDung: q.dapAnDung,
          giaiThich: q.giaiThich || ''
        }))
      });
      return json(res, 200, deRaApi(t));
    }
    if (method === 'DELETE') {
      tests.splice(idx, 1);
      return json(res, 200, { ok: true });
    }
  }

  if (method === 'GET' && duong === '/api/admin/resources') return json(res, 200, { items: resources.map(hocLieuRaApi) });
  if (method === 'POST' && duong === '/api/admin/resources') {
    const body = await docBody(req);
    const r = { id: crypto.randomUUID(), ...body, noiDung: body.noiDung || { trang: [] } };
    resources.push(r);
    return json(res, 201, hocLieuRaApi(r));
  }
  if (method === 'POST' && duong === '/api/admin/resources/import') {
    const body = await docBody(req);
    let daTao = 0;
    let daCapNhat = 0;
    for (const item of body.items || []) {
      const cu = item.id ? resources.find(r => r.id === item.id) : null;
      if (cu) { Object.assign(cu, item); daCapNhat++; }
      else {
        resources.push({ id: item.id || crypto.randomUUID(), ...item, noiDung: item.noiDung || { trang: [] } });
        daTao++;
      }
    }
    return json(res, 200, { ok: true, daTao, daCapNhat });
  }
  if (method === 'POST' && duong === '/api/admin/resources/files') {
    const body = await docBody(req);
    const id = crypto.randomUUID();
    const buf = Buffer.from(String(body.duLieuBase64 || '').replace(/^data:[^;]+;base64,/, ''), 'base64');
    resourceFiles.set(id, { mime: body.kieuMime || 'application/octet-stream', buf });
    return json(res, 201, { id, url: `/api/hoc-lieu/tep/${id}` });
  }
  m = duong.match(/^\/api\/admin\/resources\/([0-9a-f-]+)$/i);
  if (m) {
    const idx = resources.findIndex(r => r.id === m[1]);
    const r = idx >= 0 ? resources[idx] : null;
    if (!r) return json(res, 404, { error: 'KHONG_TIM_THAY', message: 'Không tìm thấy học liệu.' });
    if (method === 'PUT') {
      const body = await docBody(req);
      Object.assign(r, { ...body, id: r.id, noiDung: body.noiDung || { trang: [] } });
      return json(res, 200, hocLieuRaApi(r));
    }
    if (method === 'DELETE') {
      resources.splice(idx, 1);
      return json(res, 200, { ok: true });
    }
  }

  return json(res, 404, { error: 'KHONG_TIM_THAY', message: 'Đường dẫn xem thử không tồn tại.' });
}

// ------------------------------------------------------------ server chính
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${HOST}:${PORT}`);
    const duong = decodeURIComponent(url.pathname);

    if (duong === '/__demo/vao-hoc-sinh' || duong === '/__demo/vao-admin') {
      const laAdmin = duong === '/__demo/vao-admin';
      res.writeHead(302, {
        location: laAdmin ? '/admin/tests' : '/',
        'set-cookie': `xc_demo_role=${laAdmin ? 'admin' : 'student'}; Path=/; HttpOnly; SameSite=Lax`
      });
      return res.end();
    }

    if (duong.startsWith('/__demo/')) {
      if (traDemoAsset(res, duong) === false) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('Không có tài nguyên demo');
      }
      return;
    }

    if (duong.startsWith('/api')) {
      await xuLyApi(req, res, duong);
      return;
    }

    // Tệp tĩnh trong web/dist, fallback về index.html cho SPA.
    const tuongDoi = duong === '/' ? 'index.html' : duong.replace(/^\/+/, '');
    let file = path.join(DIST, tuongDoi);
    if (!file.startsWith(DIST)) {
      res.writeHead(403);
      return res.end('forbidden');
    }
    fs.readFile(file, (loi, buf) => {
      if (loi) {
        fs.readFile(path.join(DIST, 'index.html'), (loi2, buf2) => {
          if (loi2) {
            res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
            return res.end('Chưa build web: thiếu web/dist/index.html');
          }
          res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store' });
          res.end(buf2);
        });
        return;
      }
      res.writeHead(200, { 'content-type': mimeTheoDuoi(file), 'cache-control': 'no-store' });
      res.end(buf);
    });
  } catch (e) {
    json(res, 500, { error: 'LOI_MAY_CHU', message: String(e && e.message ? e.message : e) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Xem thử web tại http://${HOST}:${PORT}`);
  console.log('  Học sinh : đăng nhập tên bất kỳ (vd hs01) / mật khẩu bất kỳ');
  console.log('  Quản trị : tên bắt đầu bằng quantri hoặc admin');
  console.log('  Vào nhanh : /__demo/vao-hoc-sinh  |  /__demo/vao-admin');
  console.log('  Dữ liệu là mẫu trong bộ nhớ, không ghi vào cơ sở dữ liệu thật.');
});
