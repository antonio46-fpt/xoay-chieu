(function () {
  'use strict';

  var D = window.TDH_DATA;
  var P = D.paintings;
  var IMG = window.PT3D_IMG || {};
  var KEY = 'xc_phong_tranh_3d_v1';
  var API_PHONG_TRANH = 'https://xoaychieu.agility.ink/api/hoc-lieu/phong-tranh';
  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ================= lưu trữ ================= */
  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var st = raw ? JSON.parse(raw) : {};
      if (!st || typeof st !== 'object') st = {};
      st.profile = st.profile || {};
      st.p = st.p || {};
      return st;
    } catch (e) { return { profile: {}, p: {} }; }
  }
  var state = load();
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var ok = true;
      try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { ok = false; }
      document.querySelectorAll('.save-note').forEach(function (n) {
        n.textContent = ok ? 'Đã lưu trên máy này' : 'Trình duyệt này không cho lưu bài, bạn nhớ tải bài về trước khi đóng nhé';
      });
      updateProgress();
    }, 200);
  }
  function getP(key) { state.p[key] = state.p[key] || {}; return state.p[key]; }
  function val(o, k) { return String((o && o[k]) || '').trim(); }
  function countWritten(p) {
    var st = state.p[p.key] || {}, n = 0;
    Object.keys(st).forEach(function (k) { if (String(st[k] || '').trim()) n++; });
    return n;
  }
  function updateProgress() {
    var n = P.filter(function (p) { return countWritten(p) > 0; }).length;
    $('hud-progress').textContent = 'Đã viết ' + n + '/18 tranh';
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ================= nội dung một bức tranh ================= */
  function ta(key, name, v, rows, ph) {
    return '<textarea class="ans" rows="' + (rows || 3) + '" data-key="' + key + '" data-name="' + name + '" placeholder="' + esc(ph || 'Viết suy nghĩ của bạn ở đây...') + '">' + esc(v || '') + '</textarea>';
  }
  function inp(key, name, v, ph) {
    return '<input class="ans" type="text" data-key="' + key + '" data-name="' + name + '" value="' + esc(v || '') + '" placeholder="' + esc(ph || '') + '">';
  }
  function wbox(title, hint, inner) {
    return '<div class="wbox">' + (title ? '<h4>' + esc(title) + '</h4>' : '') + (hint ? '<p class="hint">' + esc(hint) + '</p>' : '') + inner + '</div>';
  }
  function afterFields(p, st) {
    var w = p.write;
    if (!w.after) return '';
    return w.after.map(function (a) {
      return '<p class="q"><b>' + esc(a[1]) + '</b></p>' + ta(p.key, a[0], st[a[0]], 3);
    }).join('');
  }
  function dialogue(p, st, v) {
    var s = '';
    for (var i = 0; i < p.write.lines; i++) {
      var a = 'd' + v + '_' + i + 'a', b = 'd' + v + '_' + i + 'b';
      s += '<div class="dlg-line">' + inp(p.key, a, st[a], 'Nhân vật') + inp(p.key, b, st[b], 'Lời nói') + '</div>';
    }
    return s;
  }
  function renderWrite(p, st) {
    var w = p.write, s = '', k = p.key;
    if (w.kind === 'cols' || w.kind === 'poem') {
      s += '<div class="wcols n' + w.cols.length + '">';
      w.cols.forEach(function (c, i) { s += wbox(c[0], c[1], ta(k, 'w' + i, st['w' + i], w.kind === 'poem' && i === 0 ? 7 : 6)); });
      s += '</div>' + afterFields(p, st);
    } else if (w.kind === 'three') {
      s += '<div class="wcols n3">';
      w.cols.forEach(function (c, i) {
        s += wbox('', '', '<div class="char-name"><span>' + esc(c[0]) + ':</span>' + inp(k, 'c' + i, st['c' + i], 'Tên nhân vật') + '</div><p class="hint">' + esc(c[1]) + '</p>' + ta(k, 'w' + i, st['w' + i], 5));
      });
      s += '</div>' + afterFields(p, st);
    } else if (w.kind === 'diary') {
      s += '<div class="diary"><div class="dhead"><b>' + esc(w.head) + '</b><label>Ngày: ' + inp(k, 'date', st.date) + '</label></div>' + ta(k, 'w0', st.w0, 10) + '</div>';
    } else if (w.kind === 'letter') {
      s += '<div class="letter"><div class="lhead"><b>' + esc(w.head) + '</b></div><div class="lrow"><label>Gửi:</label>' + inp(k, 'to', st.to) + '</div>' + ta(k, 'w0', st.w0, 10) +
        '<div class="sign"><div class="lrow"><label>Ký tên:</label>' + inp(k, 'sign', st.sign) + '</div></div></div>';
    } else if (w.kind === 'single') {
      s += wbox('', w.cols[0][1], ta(k, 'w0', st.w0, 10));
    } else if (w.kind === 'mosaic') {
      s += '<div class="mosaic"><div class="chars">';
      w.chars.forEach(function (c, i) { s += '<label><span>' + esc(c[0]) + '</span>' + inp(k, 'c' + i, st['c' + i], 'Tên nhân vật') + '</label>'; });
      s += '</div>' + wbox('', w.cols[0][1], ta(k, 'w0', st.w0, 9)) + '</div>';
    } else if (w.kind === 'dialogue2') {
      s += '<div class="wcols n2">';
      w.cols.forEach(function (c, i) { s += wbox(c[0], c[1], dialogue(p, st, i)); });
      s += '</div>' + afterFields(p, st);
    } else if (w.kind === 'dialogue1') {
      s += wbox('', 'Hai chiếc ghế lần lượt lên tiếng.', dialogue(p, st, 0));
    }
    return s;
  }
  function infoRows(p) {
    var rows = [['Tên tranh', p.vn], ['Tên gốc', p.orig], ['Hoạ sĩ', p.painter], ['Năm', p.year], ['Chất liệu', p.medium], ['Nơi lưu giữ', p.museum]];
    var s = '<dl>';
    rows.forEach(function (r) { if (r[1]) s += '<div class="row"><dt>' + r[0] + ':</dt> <dd>' + esc(r[1]) + '</dd></div>'; });
    if (p.note) s += '<div class="note">' + esc(p.note) + '</div>';
    return s + '</dl>';
  }
  function phongTranhBlock(p, st) {
    var muc = parseInt(st.muc_goi_y || '0', 10) || 0;
    var h = '<div class="sheet" id="pt-cach-hieu"><div class="sec-head"><span class="pill" style="background:#5E8199">PHÒNG TRANH · GHI CÁCH HIỂU</span></div>';
    h += '<p class="q"><b>Cách hiểu đầu tiên của em khi mới nhìn tranh</b></p>' + ta(p.key, 'cach_hieu_dau', st.cach_hieu_dau, 3);
    h += '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0">';
    h += '<button type="button" class="btn" data-mo-goi-y="1">Mở thẻ gợi ý 1 · Đọc tên tranh</button>';
    h += '<button type="button" class="btn" data-mo-goi-y="2">Mở thẻ gợi ý 2 · Nghe góc nhìn khác</button></div>';
    h += '<div data-hien-goi-y="1"' + (muc >= 1 ? '' : ' hidden') + '><p class="hint"><b>Thẻ gợi ý 1 — Tên tranh:</b> ' + esc(p.vn) + ' — ' + esc(p.painter) + ' (' + esc(p.year) + '). Sau khi biết tên tranh, em nhìn lại bức tranh thế nào?</p></div>';
    h += '<div data-hien-goi-y="2"' + (muc >= 2 ? '' : ' hidden') + '><p class="hint"><b>Thẻ gợi ý 2 — Góc nhìn khác:</b> ' + esc(p.obs2 || 'Hãy nghe một bạn khác nói về bức tranh, rồi tự ghi cách hiểu của em.') + '</p></div>';
    h += '<p class="q"><b>Cách hiểu của em sau khi đọc tên tranh hoặc nghe góc nhìn khác</b></p>' + ta(p.key, 'cach_hieu_sau', st.cach_hieu_sau, 3);
    h += '<p class="q"><b>Mình đã sửa gì?</b></p>' + ta(p.key, 'sua_gi', st.sua_gi, 2);
    h += '<p class="q"><b>Vì sao?</b></p>' + ta(p.key, 'vi_sao', st.vi_sao, 2);
    h += '<div style="margin-top:10px"><button type="button" class="btn btn-main" data-gui-tranh="' + esc(p.key) + '">Gửi bài phòng tranh</button></div>';
    h += '<p class="hint" data-bao-tranh aria-live="polite">Bài được gửi kèm mã học sinh + lớp (như Nhật kí); không lưu họ tên. Bài mới nhận đến hết ngày 09/01/2027.</p>';
    h += '</div>';
    return h;
  }

  var dangGuiTranh = false;
  function guiTranh(btn) {
    if (dangGuiTranh) return;
    var p = P[curIdx];
    if (!p) return;
    var st = getP(p.key);
    var sheet = btn.closest('.sheet');
    var bao = sheet ? sheet.querySelector('[data-bao-tranh]') : null;
    function datBao(loi, text) {
      if (!bao) return;
      bao.textContent = text;
      bao.style.color = loi ? '#b42318' : '#13807f';
    }
    if (!val(st, 'cach_hieu_dau') && !val(st, 'cach_hieu_sau') && !val(st, 'sua_gi') && !val(st, 'vi_sao')) {
      datBao(true, 'Em viết ít nhất một câu trả lời rồi hãy gửi nhé.');
      return;
    }
    if (!window.XCDinhDanh) {
      datBao(true, 'Chưa tải được phần nhập mã học sinh. Em thử tải lại trang nhé.');
      return;
    }
    window.XCDinhDanh.xacNhan().then(function (hs) {
      if (!hs) return;
      dangGuiTranh = true;
      btn.disabled = true;
      datBao(false, 'Đang gửi…');
      var goiY = (st.goi_y_mo || '').split(',').filter(Boolean);
      var du = {
        classId: hs.classId,
        maHocSinh: hs.ma,
        tranhKey: p.key,
        tranhTen: p.vn,
        cachHieuDau: val(st, 'cach_hieu_dau'),
        cachHieuSau: val(st, 'cach_hieu_sau'),
        suaGi: val(st, 'sua_gi'),
        viSao: val(st, 'vi_sao'),
        mucGoiY: parseInt(st.muc_goi_y || '0', 10) || 0,
        goiYDaMo: goiY
      };
      var thongBaoLoi = '';
      fetch(API_PHONG_TRANH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(du)
      })
        .then(function (r) {
          return r.json().catch(function () { return null; }).then(function (j) {
            if (!r.ok) {
              thongBaoLoi = (j && j.message) || '';
              if (j && j.error === 'SAI_THONG_TIN_HOC_SINH' && window.XCDinhDanh) window.XCDinhDanh.xoa();
              throw new Error('HTTP ' + r.status);
            }
          });
        })
        .then(function () {
          datBao(false, 'Đã gửi bài phòng tranh lên máy chủ Xoay Chiều. Cảm ơn em!');
        })
        .catch(function () {
          datBao(true, thongBaoLoi || 'Chưa gửi được, có thể do mạng chập chờn. Bài vẫn còn trên máy, em thử lại sau ít phút nhé.');
        })
        .then(function () {
          dangGuiTranh = false;
          btn.disabled = false;
        });
    });
  }

  function paintingHTML(p) {
    var st = getP(p.key);
    var stepName = p.step === 'Bước 2' ? 'Tạo nhiều phiên bản' : 'Đổi góc nhìn';
    var h = '<div class="save-note"></div>';
    h += '<div class="phead"><span class="num">' + p.num + '</span><div><h1 id="ov-title">' + esc(p.vn) + '</h1><div class="painter">' + esc(p.painter) + ' · ' + esc(p.year) + '</div></div></div>';
    h += phongTranhBlock(p, st);
    h += '<div class="info"><h2>GIỚI THIỆU TÁC PHẨM</h2>' + infoRows(p) + '</div>';
    if (p.batu) {
      h += '<div class="sheet"><div class="batu"><div class="lbl"><b>Ba từ em chọn để tả bức tranh:</b></div><div class="batu-row">';
      for (var b = 1; b <= 3; b++) h += inp(p.key, 'batu' + b, st['batu' + b]);
      h += '</div></div></div>';
    }
    h += '<div class="sheet"><div class="sec-head"><span class="pill" style="background:#B9573B">QUAN SÁT ĐA GÓC</span><span class="tag">Bước 1</span></div>';
    h += '<p class="q"><b>Lần đầu nhìn.</b> ' + esc(p.obs1) + '</p>' + ta(p.key, 'obs1', st.obs1, 3);
    h += '<p class="q"><b>Nhìn kỹ hơn.</b> ' + esc(p.obs2) + '</p>' + ta(p.key, 'obs2', st.obs2, 3) + '</div>';

    h += '<div class="sheet"><div class="sec-head"><span class="pill" style="background:#C8912E">EM CẢM THẤY, EM NGHĨ</span><span class="tag">Bày tỏ suy nghĩ</span></div>';
    h += '<p class="q"><b>Cảm xúc đầu tiên.</b> ' + esc(p.feel1) + '</p>' + ta(p.key, 'feel1', st.feel1, 3);
    h += '<p class="q"><b>Điều em thích, điều em băn khoăn.</b> ' + esc(p.feel2) + '</p>' + ta(p.key, 'feel2', st.feel2, 3);
    h += '<p class="q"><b>Câu hỏi gửi hoạ sĩ.</b> ' + esc(p.feel3) + '</p>' + ta(p.key, 'feel3', st.feel3, 2) + '</div>';

    h += '<div class="sheet task"><div class="sec-head"><span class="pill" style="background:#B9573B">VIẾT SÁNG TẠO · ' + esc(p.task_type.toUpperCase()) + '</span><span class="tag">Luyện ' + esc(p.step) + ': ' + stepName + '</span></div>';
    h += '<p>' + esc(p.task) + '</p>';
    h += '<div class="title-row"><label>Tên bài viết của em:</label>' + inp(p.key, 'title', st.title) + '</div>';
    h += renderWrite(p, st) + '</div>';

    h += '<div class="sheet"><div class="sec-head"><span class="pill" style="background:#6F8A68">CHUYỂN GIAO · Bước 4</span></div><p class="q" style="margin-top:0">' + esc(p.transfer) + '</p>' + ta(p.key, 'transfer', st.transfer, 3) + '</div>';
    h += '<div class="sheet"><div class="sec-head"><span class="pill" style="background:#5E8199">PHẢN HỒI LINH HOẠT · Bước 5</span></div><p class="q" style="margin-top:0">' + esc(p.feedback) + '</p>';
    h += '<div class="fb-row"><label>Bạn góp ý:</label>' + ta(p.key, 'fb', st.fb, 2) + '</div>';
    h += '<div class="fb-row"><label>Em sẽ chỉnh sửa:</label>' + ta(p.key, 'fix', st.fix, 2) + '</div></div>';
    h += '<div class="ov-foot"><button type="button" class="btn" data-go="-1">‹ Tranh trước</button><button type="button" class="btn btn-main" data-go="0">Quay lại phòng tranh</button><button type="button" class="btn" data-go="1">Tranh sau ›</button></div>';
    return h;
  }

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    var k = el.getAttribute('data-key');
    if (k) { getP(k)[el.getAttribute('data-name')] = el.value; save(); }
  });

  /* ================= xuất bài ================= */
  function line(label, v) { return label + ' ' + (v || '(chưa viết)') + '\n'; }
  function writeText(p, st) {
    var w = p.write, out = [];
    function dlg(v) {
      for (var i = 0; i < w.lines; i++) {
        var a = val(st, 'd' + v + '_' + i + 'a'), b = val(st, 'd' + v + '_' + i + 'b');
        if (a || b) out.push('- ' + (a || '...') + ': ' + b);
      }
    }
    if (w.kind === 'cols' || w.kind === 'poem') {
      w.cols.forEach(function (c, i) { out.push(c[0] + ' (' + c[1] + ')'); out.push(val(st, 'w' + i) || '(chưa viết)'); });
    } else if (w.kind === 'three') {
      w.cols.forEach(function (c, i) { out.push(c[0] + ': ' + (val(st, 'c' + i) || '...')); out.push(val(st, 'w' + i) || '(chưa viết)'); });
    } else if (w.kind === 'diary') {
      out.push(line('Ngày:', val(st, 'date'))); out.push(val(st, 'w0') || '(chưa viết)');
    } else if (w.kind === 'letter') {
      out.push(line('Gửi:', val(st, 'to'))); out.push(val(st, 'w0') || '(chưa viết)'); out.push(line('Ký tên:', val(st, 'sign')));
    } else if (w.kind === 'single') {
      out.push(w.cols[0][1]); out.push(val(st, 'w0') || '(chưa viết)');
    } else if (w.kind === 'mosaic') {
      w.chars.forEach(function (c, i) { out.push(line(c[0] + ':', val(st, 'c' + i))); });
      out.push(w.cols[0][1]); out.push(val(st, 'w0') || '(chưa viết)');
    } else if (w.kind === 'dialogue2') {
      w.cols.forEach(function (c, i) { out.push(c[0] + ' (' + c[1] + ')'); dlg(i); });
    } else if (w.kind === 'dialogue1') {
      dlg(0);
    }
    if (w.after) w.after.forEach(function (a) { out.push(line(a[1], val(st, a[0]))); });
    return out;
  }
  function buildText() {
    var out = [];
    out.push('PHÒNG TRANH 3D · EM NGHĨ GÌ VỀ TRANH DANH HOẠ?');
    out.push('');
    out.push(line('Mã học sinh:', val(state.profile, 'name')));
    out.push(line('Lớp:', val(state.profile, 'klass')));
    var any = false;
    P.forEach(function (p) {
      if (!countWritten(p)) return;
      any = true;
      var st = state.p[p.key] || {};
      out.push('', '==================================================');
      out.push('Tranh ' + p.num + ' · ' + p.vn + ' · ' + p.painter);
      out.push('==================================================');
      if (p.batu) out.push(line('Ba từ em chọn để tả bức tranh:', [val(st, 'batu1'), val(st, 'batu2'), val(st, 'batu3')].filter(Boolean).join(', ')));
      out.push('', 'QUAN SÁT ĐA GÓC · Bước 1');
      out.push(line('Lần đầu nhìn.', val(st, 'obs1')));
      out.push(line('Nhìn kỹ hơn.', val(st, 'obs2')));
      out.push('', 'EM CẢM THẤY, EM NGHĨ');
      out.push(line('Cảm xúc đầu tiên.', val(st, 'feel1')));
      out.push(line('Điều em thích, điều em băn khoăn.', val(st, 'feel2')));
      out.push(line('Câu hỏi gửi hoạ sĩ.', val(st, 'feel3')));
      out.push('', 'VIẾT SÁNG TẠO · ' + p.task_type.toUpperCase());
      out.push(line('Tên bài viết của em:', val(st, 'title')));
      out = out.concat(writeText(p, st));
      out.push('', 'CHUYỂN GIAO · Bước 4');
      out.push(val(st, 'transfer') || '(chưa viết)');
      out.push('', 'PHẢN HỒI LINH HOẠT · Bước 5');
      out.push(line('Bạn góp ý:', val(st, 'fb')));
      out.push(line('Em sẽ chỉnh sửa:', val(st, 'fix')));
    });
    if (!any) out.push('', '(Chưa có bài viết nào.)');
    return out.join('\n') + '\n';
  }
  function buildPrintHTML() {
    var h = '<h1>Phòng tranh 3D · Em nghĩ gì về tranh danh hoạ?</h1>';
    h += '<p>Mã học sinh: ' + esc(val(state.profile, 'name') || '........................') + ' &nbsp;&nbsp; Lớp: ' + esc(val(state.profile, 'klass') || '..........') + '</p>';
    var any = false;
    P.forEach(function (p) {
      if (!countWritten(p)) return;
      any = true;
      var st = state.p[p.key];
      var txt = [];
      if (p.batu) txt.push(['Ba từ em chọn để tả bức tranh:', [val(st, 'batu1'), val(st, 'batu2'), val(st, 'batu3')].filter(Boolean).join(', ')]);
      txt.push([p.obs1, val(st, 'obs1')]);
      txt.push([p.obs2, val(st, 'obs2')]);
      txt.push([p.feel1, val(st, 'feel1')]);
      txt.push([p.feel2, val(st, 'feel2')]);
      txt.push([p.feel3, val(st, 'feel3')]);
      h += '<h2>Tranh ' + p.num + ' · ' + esc(p.vn) + ' · ' + esc(p.painter) + '</h2>';
      txt.forEach(function (r) { h += '<div class="qa"><b>' + esc(r[0]) + '</b><p>' + esc(r[1] || '(chưa viết)') + '</p></div>'; });
      h += '<div class="qa"><b>Viết sáng tạo · ' + esc(p.task_type) + '</b><p>' + esc(p.task) + '</p>';
      h += '<p>' + esc(line('Tên bài viết của em:', val(st, 'title'))) + '</p><p>' + esc(writeText(p, st).join('\n')) + '</p></div>';
      h += '<div class="qa"><b>Chuyển giao: ' + esc(p.transfer) + '</b><p>' + esc(val(st, 'transfer') || '(chưa viết)') + '</p></div>';
      h += '<div class="qa"><b>Phản hồi linh hoạt: ' + esc(p.feedback) + '</b><p>Bạn góp ý: ' + esc(val(st, 'fb') || '(chưa viết)') + '\nEm sẽ chỉnh sửa: ' + esc(val(st, 'fix') || '(chưa viết)') + '</p></div>';
    });
    if (!any) h += '<p>(Chưa có bài viết nào.)</p>';
    return h;
  }
  function download() {
    var blob = new Blob(['\ufeff' + buildText()], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'phong-tranh-3d-bai-da-viet.txt';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function printAll() {
    $('print-area').innerHTML = buildPrintHTML();
    window.print();
  }

  /* ================= phóng to tranh ================= */
  function Zoomer(stage, img, levelEl) {
    var z = { scale: 1, fit: 1, x: 0, y: 0 };
    var ptrs = {}, lastDist = 0, moved = false;
    function apply() {
      img.style.transform = 'translate(' + z.x + 'px,' + z.y + 'px) scale(' + z.scale + ')';
      if (levelEl) levelEl.textContent = Math.round(z.scale / z.fit * 100) + '%';
    }
    function clamp() {
      var sw = stage.clientWidth, sh = stage.clientHeight;
      var iw = img.naturalWidth * z.scale, ih = img.naturalHeight * z.scale;
      if (iw <= sw) z.x = (sw - iw) / 2; else z.x = Math.min(0, Math.max(sw - iw, z.x));
      if (ih <= sh) z.y = (sh - ih) / 2; else z.y = Math.min(0, Math.max(sh - ih, z.y));
    }
    function reset() {
      var sw = stage.clientWidth, sh = stage.clientHeight;
      if (!img.naturalWidth || !sw) return;
      z.fit = Math.min(sw / img.naturalWidth, sh / img.naturalHeight);
      z.scale = z.fit; clamp(); apply();
    }
    function zoomAt(factor, cx, cy) {
      var ns = Math.max(z.fit * 0.5, Math.min(z.fit * 8, z.scale * factor));
      var r = ns / z.scale;
      z.x = cx - (cx - z.x) * r; z.y = cy - (cy - z.y) * r;
      z.scale = ns; clamp(); apply();
    }
    function zoomCenter(f) { zoomAt(f, stage.clientWidth / 2, stage.clientHeight / 2); }
    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rc = stage.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - rc.left, e.clientY - rc.top);
    }, { passive: false });
    stage.addEventListener('dblclick', function (e) {
      var rc = stage.getBoundingClientRect();
      if (z.scale > z.fit * 1.05) reset(); else zoomAt(2.5, e.clientX - rc.left, e.clientY - rc.top);
    });
    stage.addEventListener('pointerdown', function (e) {
      stage.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      stage.classList.add('drag');
      var ids = Object.keys(ptrs);
      if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; lastDist = Math.hypot(a.x - b.x, a.y - b.y); }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId]) return;
      var prev = ptrs[e.pointerId];
      var ids = Object.keys(ptrs);
      if (ids.length === 1) {
        z.x += e.clientX - prev.x; z.y += e.clientY - prev.y; clamp(); apply();
      }
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (lastDist > 0) {
          var rc = stage.getBoundingClientRect();
          zoomAt(d / lastDist, (a.x + b.x) / 2 - rc.left, (a.y + b.y) / 2 - rc.top);
        }
        lastDist = d;
      }
    });
    function up(e) { delete ptrs[e.pointerId]; if (!Object.keys(ptrs).length) stage.classList.remove('drag'); lastDist = 0; }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    img.addEventListener('load', reset);
    return { reset: reset, zoomCenter: zoomCenter, refresh: function () { clamp(); apply(); } };
  }

  /* ================= lớp phủ tranh ================= */
  var curIdx = -1;
  var overlayOpen = false;
  var zoom = Zoomer($('zoom'), $('zoom-img'), $('z-level'));
  var fzoom = Zoomer($('fzoom'), $('fzoom-img'), $('fv-level'));

  function openPainting(idx) {
    if (idx < 0) idx = P.length - 1;
    if (idx >= P.length) idx = 0;
    curIdx = idx;
    var p = P[idx];
    overlayOpen = true;
    $('overlay').hidden = false;
    $('ov-num').textContent = 'Tranh ' + p.num + '/' + P.length + ' ·';
    $('ov-bar-name').textContent = p.vn;
    var img = $('zoom-img');
    img.alt = p.vn + ', ' + p.painter;
    img.src = 'assets/img/' + p.key + '.webp';
    if (img.complete) zoom.reset();
    $('ov-text').innerHTML = paintingHTML(p);
    $('ov-text').scrollTop = 0;
    $('ov-body').scrollTop = 0;
    clearKeys();
    releaseJoy();
  }
  function closeOverlay() {
    overlayOpen = false;
    $('overlay').hidden = true;
    $('viewer').hidden = true;
    if (!$('list-panel').hidden) renderGrid();
    if (!$('answers-panel').hidden) renderAnswers();
    updateProgress();
  }
  $('ov-close').addEventListener('click', closeOverlay);
  $('ov-prev').addEventListener('click', function () { openPainting(curIdx - 1); });
  $('ov-next').addEventListener('click', function () { openPainting(curIdx + 1); });
  $('ov-text').addEventListener('click', function (e) {
    var gy = e.target.closest('[data-mo-goi-y]');
    if (gy) {
      var p = P[curIdx];
      if (!p) return;
      var st = getP(p.key);
      var lv = +gy.getAttribute('data-mo-goi-y');
      var cur = parseInt(st.muc_goi_y || '0', 10) || 0;
      if (lv > cur) st.muc_goi_y = String(lv);
      var ds = (st.goi_y_mo || '').split(',').filter(Boolean);
      var tag = lv === 1 ? 'ten-tranh' : 'goc-nhin-khac';
      if (ds.indexOf(tag) < 0) ds.push(tag);
      st.goi_y_mo = ds.join(',');
      save();
      for (var i = 1; i <= lv; i++) {
        var box = $('ov-text').querySelector('[data-hien-goi-y="' + i + '"]');
        if (box) box.hidden = false;
      }
      return;
    }
    var guiBtn = e.target.closest('[data-gui-tranh]');
    if (guiBtn) { guiTranh(guiBtn); return; }
    var b = e.target.closest('[data-go]');
    if (!b) return;
    var g = +b.getAttribute('data-go');
    if (g === 0) closeOverlay(); else openPainting(curIdx + g);
  });
  $('z-in').addEventListener('click', function () { zoom.zoomCenter(1.3); });
  $('z-out').addEventListener('click', function () { zoom.zoomCenter(1 / 1.3); });
  $('z-reset').addEventListener('click', function () { zoom.reset(); });
  $('z-full').addEventListener('click', function () {
    var p = P[curIdx];
    $('viewer').hidden = false;
    $('viewer-title').textContent = p.vn + ' · ' + p.painter;
    var im = $('fzoom-img');
    im.alt = p.vn;
    if (im.getAttribute('src') !== 'assets/img/' + p.key + '.webp') im.src = 'assets/img/' + p.key + '.webp';
    setTimeout(function () { fzoom.reset(); }, 30);
  });
  $('fv-in').addEventListener('click', function () { fzoom.zoomCenter(1.3); });
  $('fv-out').addEventListener('click', function () { fzoom.zoomCenter(1 / 1.3); });
  $('fv-reset').addEventListener('click', function () { fzoom.reset(); });
  $('fv-close').addEventListener('click', function () { $('viewer').hidden = true; });

  /* ================= danh sách 2D ================= */
  var webglOK = false;
  function renderGrid() {
    var h = '';
    P.forEach(function (p, i) {
      var n = countWritten(p);
      h += '<button type="button" class="tile" data-idx="' + i + '"><div class="ph"><img loading="lazy" src="assets/img/' + p.key + '-thumb.webp" alt="' + esc(p.vn) + '"></div>' +
        '<div class="cap"><b>' + p.num + '. ' + esc(p.vn) + '</b><span>' + esc(p.painter) + ' · ' + esc(p.year) + '</span>' + (n ? '<span class="done">Đã viết</span>' : '') + '</div></button>';
    });
    $('grid').innerHTML = h;
  }
  function openList() {
    renderGrid();
    $('list-panel').hidden = false;
    clearKeys(); releaseJoy();
  }
  $('grid').addEventListener('click', function (e) {
    var t = e.target.closest('.tile');
    if (t) openPainting(+t.getAttribute('data-idx'));
  });
  $('list-close').addEventListener('click', function () {
    $('list-panel').hidden = true;
    if (!started && webglOK) $('start').hidden = false;
    if (!webglOK && !started) { started = true; }
  });

  function renderAnswers() {
    var n = P.filter(function (p) { return countWritten(p) > 0; }).length;
    $('answers-sub').textContent = n ? 'Bạn đã viết ở ' + n + '/18 tranh. Bài được lưu trên máy đang mở.' : 'Bạn chưa viết gì. Mở một bức tranh rồi viết vào các ô câu hỏi nhé.';
    var tmp = document.createElement('div');
    tmp.innerHTML = buildPrintHTML();
    $('answers-body').innerHTML = '<div class="sheet" style="max-width:860px;margin:0 auto">' + tmp.innerHTML + '</div>';
  }
  function openAnswers() { renderAnswers(); $('answers-panel').hidden = false; clearKeys(); releaseJoy(); }
  $('answers-close').addEventListener('click', function () { $('answers-panel').hidden = true; if (!started) $('start').hidden = false; });
  $('btn-download').addEventListener('click', download);
  $('btn-print').addEventListener('click', printAll);

  /* ================= phòng 3D ================= */
  var canvas = $('scene');
  var renderer = null, scene, camera;
  var hung = []; // {p, idx, group, mesh, pos, normal, view}
  var colliders = [];
  var keys = {};
  var yaw = 0, pitch = 0;
  var started = false;
  var isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  var EYE = 1.62;

  // Phòng: tường ngoài và một bức tường ngăn ở giữa có hai lối đi
  var ROOM = { x0: -13, x1: 13, z0: -9, z1: 9, h: 4.6 };
  var DIV = { x0: -0.25, x1: 0.25, gap: 2.6 }; // tường ngăn dọc theo z, chừa lối đi ở hai đầu

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }

  function canvasTexture(w, h, draw, rx, ry) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rx) t.repeat.set(rx, ry || rx);
    t.anisotropy = renderer ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : 1;
    return t;
  }
  function floorTexture() {
    return canvasTexture(512, 512, function (g, w, h) {
      g.fillStyle = '#C89A68'; g.fillRect(0, 0, w, h);
      var rows = 8, rh = h / rows;
      for (var r = 0; r < rows; r++) {
        var off = (r % 2) * 64;
        for (var x = -128; x < w; x += 128) {
          var shade = 0.9 + Math.random() * 0.18;
          g.fillStyle = 'rgb(' + Math.round(196 * shade) + ',' + Math.round(148 * shade) + ',' + Math.round(98 * shade) + ')';
          g.fillRect(x + off + 1, r * rh + 1, 126, rh - 2);
          g.strokeStyle = 'rgba(120,80,40,.13)';
          for (var k = 0; k < 4; k++) {
            g.beginPath();
            var yy = r * rh + 4 + Math.random() * (rh - 8);
            g.moveTo(x + off, yy); g.bezierCurveTo(x + off + 40, yy + 3, x + off + 80, yy - 3, x + off + 128, yy + 1);
            g.stroke();
          }
        }
      }
    }, 7, 5);
  }
  function wallTexture() {
    return canvasTexture(256, 256, function (g, w, h) {
      g.fillStyle = '#F4E8D4'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 1400; i++) {
        g.fillStyle = 'rgba(160,120,80,' + (Math.random() * 0.05) + ')';
        g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    }, 4, 1);
  }

  function box(w, h, d, mat, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }

  function buildRoom() {
    var R = ROOM;
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(R.x1 - R.x0, R.z1 - R.z0), new THREE.MeshLambertMaterial({ map: floorTexture() }));
    floor.rotation.x = -Math.PI / 2; floor.name = 'floor';
    scene.add(floor);
    var ceil = new THREE.Mesh(new THREE.PlaneGeometry(R.x1 - R.x0, R.z1 - R.z0), new THREE.MeshLambertMaterial({ color: 0xFBF5EA }));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = R.h;
    scene.add(ceil);

    var wallMat = new THREE.MeshLambertMaterial({ map: wallTexture() });
    var t = 0.3;
    var W = R.x1 - R.x0, L = R.z1 - R.z0;
    box(W + 2 * t, R.h, t, wallMat, 0, R.h / 2, R.z0 - t / 2); // bắc
    box(W + 2 * t, R.h, t, wallMat, 0, R.h / 2, R.z1 + t / 2); // nam
    box(t, R.h, L, wallMat, R.x0 - t / 2, R.h / 2, 0); // tây
    box(t, R.h, L, wallMat, R.x1 + t / 2, R.h / 2, 0); // đông

    // tường ngăn: hai đoạn, chừa lối đi rộng ở hai đầu
    var segLen = (L - 2 * DIV.gap) / 2;
    var zc = segLen / 2 + 0; // mỗi đoạn từ |z| = gap đến giữa? tính lại bên dưới
    var a0 = R.z0 + DIV.gap, a1 = -0.0; // đoạn bắc: z từ a0 đến 0? Không, chừa giữa
    // Bố trí: lối đi ở hai đầu (gần tường bắc và nam), tường ngăn gồm hai đoạn cách nhau một lối đi ở giữa.
    var midGap = 3.0;
    var s0 = R.z0 + DIV.gap, s1 = -midGap / 2, s2 = midGap / 2, s3 = R.z1 - DIV.gap;
    box(DIV.x1 - DIV.x0, R.h, s1 - s0, wallMat, 0, R.h / 2, (s0 + s1) / 2);
    box(DIV.x1 - DIV.x0, R.h, s3 - s2, wallMat, 0, R.h / 2, (s2 + s3) / 2);
    colliders.push({ x0: DIV.x0, x1: DIV.x1, z0: s0, z1: s1 });
    colliders.push({ x0: DIV.x0, x1: DIV.x0 + 0, z0: 0, z1: 0 });
    colliders.pop();
    colliders.push({ x0: DIV.x0, x1: DIV.x1, z0: s2, z1: s3 });

    // len chân tường
    var baseMat = new THREE.MeshLambertMaterial({ color: 0x8A5A36 });
    var bh = 0.22, bd = 0.06;
    box(W, bh, bd, baseMat, 0, bh / 2, R.z0 + bd / 2);
    box(W, bh, bd, baseMat, 0, bh / 2, R.z1 - bd / 2);
    box(bd, bh, L, baseMat, R.x0 + bd / 2, bh / 2, 0);
    box(bd, bh, L, baseMat, R.x1 - bd / 2, bh / 2, 0);
    [[s0, s1], [s2, s3]].forEach(function (s) {
      box(DIV.x1 - DIV.x0 + 2 * bd, bh, s[1] - s[0], baseMat, 0, bh / 2, (s[0] + s[1]) / 2);
    });
    // phào chỉ trên
    var crownMat = new THREE.MeshLambertMaterial({ color: 0xE9D8BE });
    box(W, 0.16, 0.08, crownMat, 0, R.h - 0.08, R.z0 + 0.04);
    box(W, 0.16, 0.08, crownMat, 0, R.h - 0.08, R.z1 - 0.04);
    box(0.08, 0.16, L, crownMat, R.x0 + 0.04, R.h - 0.08, 0);
    box(0.08, 0.16, L, crownMat, R.x1 - 0.04, R.h - 0.08, 0);

    // đèn trần: các ô sáng
    var lampMat = new THREE.MeshBasicMaterial({ color: 0xFFF6DF });
    var lampFrame = new THREE.MeshLambertMaterial({ color: 0xD8C3A4 });
    [-6.5, 6.5].forEach(function (x) {
      [-4.5, 0, 4.5].forEach(function (z) {
        box(2.4, 0.06, 1.2, lampFrame, x, R.h - 0.03, z);
        box(2.2, 0.02, 1.0, lampMat, x, R.h - 0.07, z);
      });
    });

    scene.add(new THREE.HemisphereLight(0xFFF8EC, 0xB08A62, 1.25));
    var dl = new THREE.DirectionalLight(0xFFF1DC, 0.55);
    dl.position.set(3, 8, 5);
    scene.add(dl);
    scene.add(new THREE.AmbientLight(0xFFFFFF, 0.35));
  }

  /* ---------- nhãn tranh ---------- */
  var FONT = '"Be Vietnam Pro", "Noto Sans", Arial, sans-serif';
  function wrapText(g, text, maxW) {
    var words = text.split(' '), lines = [], cur = '';
    words.forEach(function (w) {
      var test = cur ? cur + ' ' + w : w;
      if (g.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
    });
    if (cur) lines.push(cur);
    return lines;
  }
  function labelTexture(p) {
    var c = document.createElement('canvas');
    c.width = 640; c.height = 290;
    var g = c.getContext('2d');
    g.fillStyle = '#FFFDF8'; g.fillRect(0, 0, 640, 290);
    g.strokeStyle = '#C9A46A'; g.lineWidth = 7; g.strokeRect(6, 6, 628, 278);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    var size = 56;
    var title = p.num + '. ' + p.vn;
    var lines;
    do {
      g.font = '700 ' + size + 'px ' + FONT;
      lines = wrapText(g, title, 590);
      size -= 2;
    } while (lines.length > 1 && size > 40);
    size += 2;
    while (lines.length > 2 && size > 24) {
      size -= 2;
      g.font = '700 ' + size + 'px ' + FONT;
      lines = wrapText(g, title, 590);
    }
    g.fillStyle = '#3A2E28';
    if (lines.length > 1) {
      g.fillText(lines[0], 320, 52);
      g.fillText(lines[1], 320, 52 + size + 8);
    } else {
      g.fillText(lines[0], 320, 74);
    }
    g.fillStyle = '#B9573B';
    g.font = '600 38px ' + FONT;
    var artist = p.painter;
    while (g.measureText(artist).width > 590 && parseInt(g.font.match(/\d+/)[0], 10) > 20) {
      g.font = '600 ' + (parseInt(g.font.match(/\d+/)[0], 10) - 2) + 'px ' + FONT;
    }
    g.fillText(artist, 320, 166);
    g.fillStyle = '#6F6258';
    var ys = 34;
    var yl;
    do {
      g.font = '400 ' + ys + 'px ' + FONT;
      yl = wrapText(g, p.year, 580);
      ys -= 2;
    } while (yl.length > 2 && ys > 18);
    ys += 2;
    if (yl.length > 1) {
      g.fillText(yl[0], 320, 206);
      g.fillText(yl[1], 320, 206 + ys + 6);
    } else {
      g.fillText(p.year, 320, 222);
    }
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : 1;
    return t;
  }

  /* ---------- treo tranh ---------- */
  // Mỗi vị trí: điểm trên mặt tường (x,z), hướng pháp tuyến chỉ vào phòng (nx, nz)
  function slots() {
    var R = ROOM, s = [];
    function row(n, from, to) { var a = []; for (var i = 0; i < n; i++) a.push(from + (to - from) * (n === 1 ? 0.5 : i / (n - 1))); return a; }
    // Phòng trái (x < 0): tường tây 3, tường bắc 2, tường nam 2, mặt tây tường ngăn 2 = 9
    row(3, -5.6, 5.6).forEach(function (z) { s.push({ x: R.x0, z: z, nx: 1, nz: 0 }); });
    row(2, -10.2, -3.2).forEach(function (x) { s.push({ x: x, z: R.z0, nx: 0, nz: 1 }); });
    row(2, -10.2, -3.2).forEach(function (x) { s.push({ x: x, z: R.z1, nx: 0, nz: -1 }); });
    row(2, -3.0, 3.0).forEach(function (z) { s.push({ x: DIV.x0, z: z, nx: -1, nz: 0 }); });
    // Phòng phải
    row(3, -5.6, 5.6).forEach(function (z) { s.push({ x: R.x1, z: z, nx: -1, nz: 0 }); });
    row(2, 3.2, 10.2).forEach(function (x) { s.push({ x: x, z: R.z0, nx: 0, nz: 1 }); });
    row(2, 3.2, 10.2).forEach(function (x) { s.push({ x: x, z: R.z1, nx: 0, nz: -1 }); });
    row(2, -3.0, 3.0).forEach(function (z) { s.push({ x: DIV.x1, z: z, nx: 1, nz: 0 }); });
    return s;
  }

  var frameMat = new THREE.MeshLambertMaterial({ color: 0x6B4423 });
  var frameEdgeMat = new THREE.MeshLambertMaterial({ color: 0xC9A24E });
  var matMat = new THREE.MeshLambertMaterial({ color: 0xFBF7EE });
  var labelFrameMat = new THREE.MeshLambertMaterial({ color: 0x8A6A3E });

  function hangPaintings(done) {
    var S = slots();
    var pending = P.length;
    P.forEach(function (p, i) {
      var sl = S[i];
      var img = new Image();
      img.onload = function () {
        place(p, i, sl, img);
        if (--pending === 0) done();
      };
      img.onerror = function () { if (--pending === 0) done(); };
      img.src = IMG[p.key] || ('assets/img/' + p.key + '.webp');
    });
  }

  function place(p, i, sl, img) {
    var aspect = img.naturalWidth / img.naturalHeight;
    var maxW = 2.5, maxH = 1.75;
    var w = maxW, h = w / aspect;
    if (h > maxH) { h = maxH; w = h * aspect; }
    if (aspect < 0.8 && h < maxH) { h = Math.min(maxH, h * 1.08); w = h * aspect; }

    var tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;

    var g = new THREE.Group();
    var cy = 2.2;
    var fw = 0.09, mw = 0.07;
    var outerW = w + 2 * (fw + mw), outerH = h + 2 * (fw + mw);
    var depth = 0.07;
    // khung
    var frame = new THREE.Mesh(new THREE.BoxGeometry(outerW, outerH, depth), frameMat);
    frame.position.z = depth / 2;
    g.add(frame);
    var edge = new THREE.Mesh(new THREE.BoxGeometry(outerW + 0.025, outerH + 0.025, depth * 0.6), frameEdgeMat);
    edge.position.z = depth * 0.3;
    g.add(edge);
    var mat = new THREE.Mesh(new THREE.PlaneGeometry(w + 2 * mw, h + 2 * mw), matMat);
    mat.position.z = depth + 0.002;
    g.add(mat);
    var pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
    pic.position.z = depth + 0.004;
    pic.userData.idx = i;
    g.add(pic);

    // đèn rọi nhỏ phía trên
    var lamp = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.7, w * 0.5), 0.05, 0.05), new THREE.MeshLambertMaterial({ color: 0x8C6A3A }));
    lamp.position.set(0, outerH / 2 + 0.42, 0.2);
    g.add(lamp);
    var arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.22), new THREE.MeshLambertMaterial({ color: 0x8C6A3A }));
    arm.position.set(0, outerH / 2 + 0.42, 0.1);
    g.add(arm);

    // nhãn
    var lw = 1.5, lh = lw * 290 / 640;
    var lf = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.03, lh + 0.03, 0.02), labelFrameMat);
    var ly = -outerH / 2 - 0.12 - lh / 2;
    lf.position.set(0, ly, 0.01);
    g.add(lf);
    var lab = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), new THREE.MeshBasicMaterial({ map: labelTexture(p) }));
    lab.position.set(0, ly, 0.022);
    lab.userData.idx = i;
    g.add(lab);

    g.position.set(sl.x + sl.nx * 0.005, cy, sl.z + sl.nz * 0.005);
    g.rotation.y = Math.atan2(sl.nx, sl.nz);
    scene.add(g);
    hung.push({ p: p, idx: i, group: g, pic: pic, lab: lab, x: sl.x, z: sl.z, nx: sl.nx, nz: sl.nz });
  }

  /* ---------- va chạm ---------- */
  var RAD = 0.38;
  function blocked(x, z) {
    var R = ROOM;
    if (x < R.x0 + RAD || x > R.x1 - RAD || z < R.z0 + RAD || z > R.z1 - RAD) return true;
    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i];
      if (x > c.x0 - RAD && x < c.x1 + RAD && z > c.z0 - RAD && z < c.z1 + RAD) return true;
    }
    return false;
  }
  function moveBy(dx, dz) {
    var px = camera.position.x, pz = camera.position.z;
    if (!blocked(px + dx, pz)) px += dx;
    if (!blocked(px, pz + dz)) pz += dz;
    camera.position.x = px; camera.position.z = pz;
  }

  /* ---------- điều khiển ---------- */
  function clearKeys() { keys = {}; }
  window.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'TEXTAREA' || tag === 'INPUT') return;
    if (e.key === 'Escape') {
      if (!$('viewer').hidden) { $('viewer').hidden = true; return; }
      if (overlayOpen) { closeOverlay(); return; }
      if (!$('list-panel').hidden) { $('list-close').click(); return; }
      if (!$('answers-panel').hidden) { $('answers-panel').hidden = true; return; }
    }
    if (!started || overlayOpen || uiOpen()) return;
    var k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].indexOf(k) >= 0) {
      keys[k] = true; e.preventDefault();
      if (tour.active) stopTour(true);
      walkTarget = null;
    }
    if (k === 'e' || k === 'enter') {
      if (nearIdx >= 0) openPainting(nearIdx);
      else if (tour.active && tour.idx >= 0) openPainting(hung[tour.idx].idx);
    }
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', clearKeys);

  function uiOpen() {
    return !$('list-panel').hidden || !$('answers-panel').hidden || !$('start').hidden;
  }

  // chuột / cảm ứng trên canvas: kéo để nhìn, chạm để chọn tranh hoặc đi tới
  var raycaster = new THREE.Raycaster();
  var pointers = {};
  var drag = null;
  canvas.addEventListener('pointerdown', function (e) {
    if (!started || overlayOpen || uiOpen()) return;
    pointers[e.pointerId] = true;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, type: e.pointerType, t: performance.now() };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved > 7) {
      if (tour.active) stopTour(true);
      var sens = drag.type === 'touch' ? 0.0042 : 0.0034;
      yaw -= dx * sens;
      pitch -= dy * sens;
      pitch = Math.max(-1.15, Math.min(1.15, pitch));
    }
  });
  function pointerEnd(e) {
    delete pointers[e.pointerId];
    if (!drag || drag.id !== e.pointerId) return;
    var d = drag; drag = null;
    if (e.type === 'pointercancel') return;
    if (d.moved <= 7 && performance.now() - d.t < 600) handleTap(e.clientX, e.clientY, d.type);
  }
  canvas.addEventListener('pointerup', pointerEnd);
  canvas.addEventListener('pointercancel', pointerEnd);

  function ndc(cx, cy) {
    var rc = canvas.getBoundingClientRect();
    return new THREE.Vector2(((cx - rc.left) / rc.width) * 2 - 1, -((cy - rc.top) / rc.height) * 2 + 1);
  }
  var walkTarget = null;
  function handleTap(cx, cy, type) {
    raycaster.setFromCamera(ndc(cx, cy), camera);
    var objs = [];
    hung.forEach(function (h) { objs.push(h.pic, h.lab); });
    var hits = raycaster.intersectObjects(objs, false);
    if (hits.length) {
      var idx = hits[0].object.userData.idx;
      if (tour.active) stopTour(false);
      openPainting(idx);
      return;
    }
    if (type === 'touch' || type === 'pen') {
      var floor = scene.getObjectByName('floor');
      var fh = floor ? raycaster.intersectObject(floor, false) : [];
      if (fh.length) {
        if (tour.active) stopTour(true);
        walkTarget = { x: fh[0].point.x, z: fh[0].point.z };
      }
    }
  }

  // cần gạt cảm ứng
  var joy = { active: false, id: null, x: 0, y: 0 };
  var joyEl = $('joy'), knob = $('joy-knob');
  function joyMove(e) {
    var rc = joyEl.getBoundingClientRect();
    var cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
    var dx = e.clientX - cx, dy = e.clientY - cy;
    var max = rc.width / 2 - 10;
    var len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    joy.x = dx / max; joy.y = dy / max;
  }
  function releaseJoy() {
    joy.active = false; joy.id = null; joy.x = 0; joy.y = 0;
    knob.style.transform = '';
  }
  joyEl.addEventListener('pointerdown', function (e) {
    joy.active = true; joy.id = e.pointerId;
    try { joyEl.setPointerCapture(e.pointerId); } catch (err) {}
    joyMove(e); walkTarget = null;
    if (tour.active) stopTour(true);
    e.preventDefault();
  });
  joyEl.addEventListener('pointermove', function (e) { if (joy.active && e.pointerId === joy.id) joyMove(e); });
  joyEl.addEventListener('pointerup', function (e) { if (e.pointerId === joy.id) releaseJoy(); });
  joyEl.addEventListener('pointercancel', function (e) { if (e.pointerId === joy.id) releaseJoy(); });

  /* ---------- tranh gần nhất ---------- */
  var nearIdx = -1;
  function updateNear() {
    var best = -1, bd = 4.2;
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    hung.forEach(function (h) {
      var dx = h.x - camera.position.x, dz = h.z - camera.position.z;
      var dist = Math.hypot(dx, dz);
      if (dist > bd || dist < 0.01) return;
      var facing = (dx * fx + dz * fz) / dist;
      var front = -(dx * h.nx + dz * h.nz) / dist; // người xem đứng phía trước tranh
      if (facing > 0.55 && front > 0.35) { best = h.idx; bd = dist; }
    });
    if (best !== nearIdx) {
      nearIdx = best;
      if (best >= 0) $('near-name').textContent = P[best].num + '. ' + P[best].vn;
    }
    $('near').hidden = !(nearIdx >= 0 && !tour.active && !overlayOpen && started && !uiOpen());
    if (!$('near').hidden) $('touch-hint').hidden = true;
  }
  $('btn-near').addEventListener('click', function () { if (nearIdx >= 0) openPainting(nearIdx); });

  /* ---------- tham quan tự động ---------- */
  var tour = { active: false, idx: -1, phase: 'idle', t: 0, paused: false, from: null, to: null, order: [] };
  var TRAVEL = 3.2, DWELL = 7;
  function viewFor(h) {
    var dist = 3.6;
    return { x: h.x + h.nx * dist, z: h.z + h.nz * dist, yaw: Math.atan2(h.nx, h.nz), pitch: 0.04 };
  }
  function angleLerp(a, b, t) {
    var d = b - a;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return a + d * t;
  }
  function startTour(i) {
    if (!hung.length) return;
    tour.active = true; tour.paused = false;
    $('tour-bar').hidden = false;
    $('btn-tour').classList.add('on');
    if (isTouch) $('joy').hidden = true;
    walkTarget = null;
    goTour(i || 0);
  }
  function goTour(i) {
    var n = hung.length;
    i = (i + n) % n;
    tour.idx = i;
    var h = hung[i];
    tour.from = { x: camera.position.x, z: camera.position.z, yaw: yaw, pitch: pitch };
    tour.to = viewFor(h);
    // nếu đang ở phòng khác, đi vòng qua lối đi giữa: dùng đường thẳng vẫn ổn vì điểm nhìn nằm trong cùng phòng với tranh,
    // nhưng nếu xuất phát từ phòng kia, chèn điểm trung gian ở lối đi giữa.
    tour.mid = null;
    if (Math.sign(tour.from.x || 1) !== Math.sign(tour.to.x || 1) && Math.abs(tour.from.x) > 0.3) {
      var side = tour.from.z >= 0 ? 1 : -1;
      tour.mid = { x: 0, z: side * (ROOM.z1 - DIV.gap / 2) };
    }
    tour.phase = 'move'; tour.t = 0;
    $('tour-title').textContent = h.p.num + '. ' + h.p.vn;
    $('tour-count').textContent = 'Tranh ' + (i + 1) + '/' + n + ' · ' + h.p.painter;
  }
  function stopTour(keep) {
    tour.active = false;
    $('tour-bar').hidden = true;
    $('btn-tour').classList.remove('on');
    if (isTouch && started) $('joy').hidden = false;
  }
  function updateTour(dt) {
    if (!tour.active || tour.paused || overlayOpen) return;
    tour.t += dt;
    if (tour.phase === 'move') {
      var k = Math.min(1, tour.t / TRAVEL);
      var e = k * k * (3 - 2 * k);
      var f = tour.from, to = tour.to;
      if (tour.mid) {
        // đường gấp khúc qua lối đi: nửa đầu tới điểm giữa, nửa sau tới đích
        var m = tour.mid;
        if (e < 0.5) {
          var q = e / 0.5;
          camera.position.x = f.x + (m.x - f.x) * q; camera.position.z = f.z + (m.z - f.z) * q;
        } else {
          var q2 = (e - 0.5) / 0.5;
          camera.position.x = m.x + (to.x - m.x) * q2; camera.position.z = m.z + (to.z - m.z) * q2;
        }
        // nhìn theo hướng đi ở nửa đầu rồi quay về tranh
        var travelYaw = e < 0.5 ? Math.atan2(-(m.x - f.x), -(m.z - f.z)) : to.yaw;
        yaw = angleLerp(yaw, e < 0.5 ? travelYaw : to.yaw, Math.min(1, dt * 3));
      } else {
        camera.position.x = f.x + (to.x - f.x) * e;
        camera.position.z = f.z + (to.z - f.z) * e;
        yaw = angleLerp(f.yaw, to.yaw, e);
      }
      pitch = f.pitch + (to.pitch - f.pitch) * e;
      if (k >= 1) {
        camera.position.x = to.x; camera.position.z = to.z; yaw = to.yaw; pitch = to.pitch;
        tour.phase = 'dwell'; tour.t = 0;
      }
    } else if (tour.phase === 'dwell') {
      if (tour.t >= DWELL) goTour(tour.idx + 1);
    }
  }
  $('tour-prev').addEventListener('click', function () { goTour(tour.idx - 1); });
  $('tour-next').addEventListener('click', function () { goTour(tour.idx + 1); });
  $('tour-pause').addEventListener('click', function () {
    tour.paused = !tour.paused;
    $('tour-pause').textContent = tour.paused ? 'Tiếp tục' : 'Tạm dừng';
  });
  $('tour-open').addEventListener('click', function () { if (tour.idx >= 0) openPainting(hung[tour.idx].idx); });
  $('tour-stop').addEventListener('click', function () { stopTour(); });
  $('btn-tour').addEventListener('click', function () {
    if (tour.active) stopTour(); else startTour(0);
  });

  /* ---------- bản đồ nhỏ ---------- */
  var mapCanvas = document.createElement('canvas');
  mapCanvas.width = 264; mapCanvas.height = 300;
  $('hud-map').appendChild(mapCanvas);
  function drawMap() {
    var g = mapCanvas.getContext('2d');
    var W = mapCanvas.width, H = mapCanvas.height;
    g.clearRect(0, 0, W, H);
    var R = ROOM;
    var pad = 26;
    var sx = (W - 2 * pad) / (R.x1 - R.x0), sz = (H - 2 * pad - 10) / (R.z1 - R.z0);
    function mx(x) { return pad + (x - R.x0) * sx; }
    function mz(z) { return pad + (z - R.z0) * sz; }
    g.strokeStyle = '#8A7868'; g.lineWidth = 3;
    g.strokeRect(mx(R.x0), mz(R.z0), (R.x1 - R.x0) * sx, (R.z1 - R.z0) * sz);
    g.fillStyle = '#B9A48C';
    colliders.slice(0, 2).forEach(function (c) { g.fillRect(mx(c.x0) - 1, mz(c.z0), (c.x1 - c.x0) * sx + 2, (c.z1 - c.z0) * sz); });
    g.fillStyle = '#8A7868'; g.font = '600 17px ' + FONT; g.textAlign = 'center';
    g.fillText('Phòng 1', mx(-6.5), 19);
    g.fillText('Phòng 2', mx(6.5), 19);
    hung.forEach(function (h) {
      var n = countWritten(h.p) > 0;
      g.fillStyle = n ? '#6F8A68' : '#B9573B';
      var x = mx(h.x + h.nx * 0.35), z = mz(h.z + h.nz * 0.35);
      g.beginPath(); g.arc(x, z, 7, 0, Math.PI * 2); g.fill();
    });
    // người xem
    var px = mx(camera.position.x), pz = mz(camera.position.z);
    g.save(); g.translate(px, pz); g.rotate(-yaw);
    g.fillStyle = 'rgba(94,129,153,.35)';
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 26, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); g.closePath(); g.fill();
    g.fillStyle = '#2F5D7C';
    g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  /* ---------- vòng lặp ---------- */
  var last = performance.now(), mapTick = 0;
  function resize() {
    if (!renderer) return;
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // giữ góc nhìn ngang đủ rộng trên màn hình dọc
    var base = 68;
    if (camera.aspect < 1) {
      var hfov = 72 * Math.PI / 180;
      base = Math.min(82, 2 * Math.atan(Math.tan(hfov / 2) / camera.aspect) * 180 / Math.PI);
    }
    camera.fov = base;
    camera.updateProjectionMatrix();
    if (overlayOpen) { zoom.reset(); if (!$('viewer').hidden) fzoom.reset(); }
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });

  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!started) { renderer.render(scene, camera); return; }
    if (!overlayOpen && !uiOpen()) {
      if (tour.active) {
        updateTour(dt);
      } else {
        var f = 0, s = 0;
        if (keys.w || keys.arrowup) f += 1;
        if (keys.s || keys.arrowdown) f -= 1;
        if (keys.d) s += 1;
        if (keys.a) s -= 1;
        if (keys.arrowright) yaw -= 1.6 * dt;
        if (keys.arrowleft) yaw += 1.6 * dt;
        if (joy.active) { f -= joy.y; s += joy.x; }
        var speed = (keys.shift ? 5 : 3.1);
        if (f || s) {
          var len = Math.hypot(f, s);
          if (len > 1) { f /= len; s /= len; }
          var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
          var rx = Math.cos(yaw), rz = -Math.sin(yaw);
          moveBy((fx * f + rx * s) * speed * dt, (fz * f + rz * s) * speed * dt);
        } else if (walkTarget) {
          var dx = walkTarget.x - camera.position.x, dz = walkTarget.z - camera.position.z;
          var d = Math.hypot(dx, dz);
          if (d < 0.15) walkTarget = null;
          else {
            var step = Math.min(d, 3.0 * dt);
            var bx = camera.position.x, bz = camera.position.z;
            moveBy(dx / d * step, dz / d * step);
            if (Math.hypot(camera.position.x - bx, camera.position.z - bz) < step * 0.2) walkTarget = null;
            // quay nhẹ về hướng đi
            var want = Math.atan2(-dx, -dz);
            yaw = angleLerp(yaw, want, Math.min(1, dt * 2.2));
          }
        }
      }
      updateNear();
    } else {
      $('near').hidden = true;
    }
    camera.rotation.set(0, 0, 0);
    camera.rotateY(yaw);
    camera.rotateX(pitch);
    renderer.render(scene, camera);
    mapTick += dt;
    if (mapTick > 0.1 && window.innerWidth > 860) { mapTick = 0; drawMap(); }
  }

  /* ---------- khởi động ---------- */
  function showTouchUI() {
    if (isTouch) {
      $('joy').hidden = false;
      $('touch-hint').hidden = false;
      setTimeout(function () { $('touch-hint').hidden = true; }, 7000);
    }
  }
  function enter(withTour) {
    started = true;
    $('start').hidden = true;
    $('hud').hidden = false;
    showTouchUI();
    if (withTour) startTour(0);
  }
  function readProfile() {
    state.profile.name = $('pf-name').value;
    state.profile.klass = $('pf-klass').value;
    save();
  }
  $('pf-name').value = state.profile.name || '';
  $('pf-klass').value = state.profile.klass || '';
  $('btn-enter').addEventListener('click', function () { readProfile(); enter(false); });
  $('btn-enter-tour').addEventListener('click', function () { readProfile(); enter(true); });
  $('btn-enter-list').addEventListener('click', function () { readProfile(); $('start').hidden = true; openList(); });
  $('btn-list').addEventListener('click', openList);
  $('btn-answers').addEventListener('click', openAnswers);
  $('btn-help').addEventListener('click', function () {
    $('start').hidden = false;
    $('btn-enter').textContent = 'Tiếp tục tham quan';
    clearKeys(); releaseJoy();
  });

  function fallback() {
    webglOK = false;
    $('scene').style.display = 'none';
    $('btn-enter').hidden = true;
    $('btn-enter-tour').hidden = true;
    $('fallback-note').hidden = false;
    $('btn-enter-list').classList.add('btn-main');
    $('btn-enter-list').textContent = 'Xem danh sách 18 bức tranh';
    document.querySelector('.how').hidden = true;
  }

  function init3D() {
    if (!window.THREE || !hasWebGL()) { fallback(); return; }
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'low-power' });
    } catch (e) { renderer = null; }
    if (!renderer) { fallback(); return; }
    webglOK = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xF4E8D4);
    camera = new THREE.PerspectiveCamera(68, 1, 0.05, 80);
    camera.rotation.order = 'YXZ';
    buildRoom();
    resize();
    // vị trí bắt đầu: phòng trái, nhìn về tường tây
    camera.position.set(-4.6, EYE, 0);
    yaw = Math.PI / 2;
    pitch = 0.02;
    var fontsReady = (document.fonts && document.fonts.load) ? Promise.all([
      document.fonts.load('700 40px "Be Vietnam Pro"'),
      document.fonts.load('600 30px "Be Vietnam Pro"'),
      document.fonts.load('400 27px "Be Vietnam Pro"')
    ]).catch(function () {}) : Promise.resolve();
    fontsReady.then(function () {
      hangPaintings(function () {
        hung.sort(function (a, b) { return a.idx - b.idx; });
        window.PT3D.ready = true;
      });
    });
    requestAnimationFrame(tick);
  }

  window.PT3D = {
    ready: false,
    get hung() { return hung.length; },
    open: openPainting,
    startTour: startTour,
    state: function () { return state; },
    cam: function () { return camera ? { x: camera.position.x, z: camera.position.z, yaw: yaw } : null; },
    setCam: function (x, z, y, p) { if (!camera) return; camera.position.x = x; camera.position.z = z; yaw = y; pitch = p || 0; },
    hungInfo: function () { return hung.map(function (h) { return { key: h.p.key, x: h.x, z: h.z, nx: h.nx, nz: h.nz }; }); },
    text: buildText
  };

  updateProgress();
  init3D();
})();
