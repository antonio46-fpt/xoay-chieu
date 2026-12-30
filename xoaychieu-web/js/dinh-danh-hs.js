/*
 * Xác định học sinh cho học liệu ngoài nhật ký (jouna.agility.ink).
 *
 * Học sinh chọn lớp + nhập mã giống khi vào Nhật kí. Mã được máy chủ Xoay Chiều
 * kiểm tra với danh sách học sinh; chỉ lưu lớp + mã trong localStorage của máy
 * này (không lưu họ tên, không tạo phiên đăng nhập).
 *
 *   window.XCDinhDanh.lay()      -> { classId, ma, lop, lopMa, truong } | null
 *   window.XCDinhDanh.xacNhan()  -> Promise<identity | null> (mở hộp chọn lớp + mã)
 *   window.XCDinhDanh.xoa()      -> xoá thông tin đã lưu
 */
(function () {
  var API_BASE = (window.XC_API_BASE || 'https://xoaychieu.agility.ink') + '/api';
  var KEY = 'xc-hs-dinh-danh';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function lay() {
    try {
      var o = JSON.parse(window.localStorage.getItem(KEY) || 'null');
      if (o && typeof o === 'object' && o.classId && o.ma) return o;
    } catch (e) {}
    return null;
  }

  function luu(o) {
    try { window.localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }

  function xoa() {
    try { window.localStorage.removeItem(KEY); } catch (e) {}
  }

  function themGiaoDien() {
    if (document.getElementById('xc-dd-style')) return;
    var st = document.createElement('style');
    st.id = 'xc-dd-style';
    st.textContent =
      '.xc-dd-overlay{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:"Be Vietnam Pro",system-ui,sans-serif}' +
      '.xc-dd-hop{background:#fffdf8;color:#1e2b45;border-radius:18px;max-width:430px;width:100%;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.35);border:1px solid #eadfca}' +
      '.xc-dd-hop h3{margin:0 0 6px;font-size:1.08rem;line-height:1.35}' +
      '.xc-dd-hop p{margin:0 0 12px;font-size:.9rem;line-height:1.5;color:#51607a}' +
      '.xc-dd-hop label{display:block;font-size:.85rem;font-weight:700;margin:10px 0 5px}' +
      '.xc-dd-hop select,.xc-dd-hop input{width:100%;box-sizing:border-box;padding:11px 12px;border:1.5px solid #d8cfbf;border-radius:10px;font-size:1rem;background:#fff;color:#1e2b45}' +
      '.xc-dd-nut{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}' +
      '.xc-dd-nut button{cursor:pointer;border:0;border-radius:10px;padding:11px 16px;font-weight:700;font-size:.95rem}' +
      '.xc-dd-nut .xc-dd-luu{background:#13807f;color:#fff}.xc-dd-nut .xc-dd-huy{background:#eef1f6;color:#1e2b45}' +
      '.xc-dd-nut button[disabled]{opacity:.55;cursor:wait}' +
      '.xc-dd-loi{margin:10px 0 0;color:#b42318;font-size:.88rem;font-weight:600;min-height:1.2em}';
    document.head.appendChild(st);
  }

  function moHop() {
    themGiaoDien();
    return new Promise(function (resolve) {
      var cu = lay();
      var wrap = document.createElement('div');
      wrap.className = 'xc-dd-overlay';
      wrap.setAttribute('role', 'dialog');
      wrap.setAttribute('aria-modal', 'true');
      wrap.setAttribute('aria-label', 'Mã học sinh và lớp');
      wrap.innerHTML =
        '<div class="xc-dd-hop">' +
        '<h3>Nhập mã học sinh và lớp</h3>' +
        '<p>Dùng đúng mã và lớp như khi vào Nhật kí. Hệ thống chỉ lưu mã học sinh + lớp, không lưu họ tên.</p>' +
        '<label for="xc-dd-lop">Lớp</label><select id="xc-dd-lop"><option value="">Đang tải danh sách lớp…</option></select>' +
        '<label for="xc-dd-ma">Mã học sinh</label><input id="xc-dd-ma" maxlength="24" autocomplete="off" placeholder="Ví dụ: HS01 hoặc mã em dùng ở Nhật kí" value="' + esc(cu ? cu.ma : '') + '">' +
        '<p class="xc-dd-loi" id="xc-dd-loi" aria-live="polite"></p>' +
        '<div class="xc-dd-nut"><button type="button" class="xc-dd-luu" id="xc-dd-ok">Xác nhận</button><button type="button" class="xc-dd-huy" id="xc-dd-cancel">Huỷ</button></div>' +
        '</div>';
      document.body.appendChild(wrap);
      var sel = document.getElementById('xc-dd-lop');
      var inp = document.getElementById('xc-dd-ma');
      var loi = document.getElementById('xc-dd-loi');
      var nutOk = document.getElementById('xc-dd-ok');
      var dam = false;

      function dong(kq) {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        resolve(kq || null);
      }
      document.getElementById('xc-dd-cancel').onclick = function () { dong(null); };
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') nutOk.click(); });

      fetch(API_BASE + '/auth/code-classes')
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) {
          var ds = (j && j.classes) || [];
          if (!ds.length) { sel.innerHTML = '<option value="">Chưa có lớp</option>'; return; }
          sel.innerHTML = '<option value="">— Chọn lớp —</option>' + ds.map(function (c) {
            var nhan = (c.truong ? c.truong + ' · ' : '') + c.ten;
            var chon = cu && cu.classId === c.id ? ' selected' : '';
            return '<option value="' + esc(c.id) + '"' + chon + '>' + esc(nhan) + '</option>';
          }).join('');
        })
        .catch(function () {
          sel.innerHTML = '<option value="">Không tải được lớp — thử lại sau</option>';
        });

      nutOk.onclick = function () {
        if (dam) return;
        var classId = sel.value;
        var code = inp.value.trim();
        if (!classId) { loi.textContent = 'Em chọn lớp của mình trước nhé.'; return; }
        if (code.length < 3) { loi.textContent = 'Em nhập mã học sinh (ít nhất 3 ký tự) nhé.'; return; }
        dam = true; nutOk.disabled = true; loi.textContent = 'Đang kiểm tra mã…';
        fetch(API_BASE + '/hoc-lieu/xac-minh-hoc-sinh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ classId: classId, code: code })
        })
          .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
          .then(function (kq) {
            if (!kq.ok) {
              loi.textContent = (kq.j && kq.j.message) || 'Mã học sinh hoặc lớp chưa đúng.';
              return;
            }
            var j = kq.j;
            var o = { classId: j.classId, ma: j.ma, lop: j.lop, lopMa: j.lopMa || '', truong: j.truong || '' };
            if (j.quaHan) {
              loi.textContent = (j.thongBaoHan || 'Đã hết hạn nộp bài.') + ' Em vẫn xem được bài nhưng không gửi bài mới được nữa.';
              luu(o);
              dong(o);
              return;
            }
            luu(o);
            dong(o);
          })
          .catch(function () {
            loi.textContent = 'Không kết nối được máy chủ. Em kiểm tra mạng rồi thử lại nhé.';
          })
          .then(function () { dam = false; nutOk.disabled = false; });
      };
    });
  }

  function xacNhan() {
    var cu = lay();
    if (cu) return Promise.resolve(cu);
    return moHop();
  }

  window.XCDinhDanh = { lay: lay, xacNhan: xacNhan, moHop: moHop, xoa: xoa, API_BASE: API_BASE };
})();
