(function () {
  'use strict';

  var D = window.TDH_DATA;
  var P = D.paintings;
  var F = D.front;
  var KEY = 'xc_tranh_danh_hoa_v1';
  var app = document.getElementById('app');
  var saveEl = document.getElementById('save-state');

  /* ---------- lưu trữ cục bộ ---------- */
  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var st = raw ? JSON.parse(raw) : {};
      if (!st || typeof st !== 'object') st = {};
      st.profile = st.profile || {};
      st.p = st.p || {};
      st.free = st.free || {};
      st.end = st.end || {};
      st.check = st.check || {};
      return st;
    } catch (e) {
      return { profile: {}, p: {}, free: {}, end: {}, check: {} };
    }
  }
  var state = load();
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(state));
        saveEl.textContent = 'Đã lưu trên máy này';
      } catch (e) {
        saveEl.textContent = 'Không lưu được trên trình duyệt này';
      }
    }, 250);
  }
  function getP(key) { state.p[key] = state.p[key] || {}; return state.p[key]; }

  /* ---------- tiện ích ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
  var STEP_COLORS = ['#B9573B', '#E0A23A', '#6F8A68', '#5E8199', '#9A5B7A'];
  var SLOGAN_COLORS = ['#B9573B', '#E0A23A', '#6F8A68'];
  var WHY_COLORS = ['#F7E0CF', '#E3ECDF', '#DCE6EA', '#F3E3D9', '#F5EBCB'];

  function field(scope, name, value, rows, cls, ph) {
    return '<textarea class="field ' + (cls || '') + '" rows="' + (rows || 3) + '" data-scope="' + scope + '" data-name="' + esc(name) + '"' +
      (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' + esc(value || '') + '</textarea>';
  }
  function input(scope, name, value, cls, ph) {
    return '<input type="text" class="' + (cls || '') + '" data-scope="' + scope + '" data-name="' + esc(name) + '" value="' + esc(value || '') + '"' +
      (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>';
  }
  function store(el) {
    var scope = el.getAttribute('data-scope');
    var name = el.getAttribute('data-name');
    var v = el.value;
    if (scope === 'profile') state.profile[name] = v;
    else if (scope === 'free') state.free[name] = v;
    else if (scope === 'end') state.end[name] = v;
    else if (scope.indexOf('p:') === 0) getP(scope.slice(2))[name] = v;
    save();
  }

  /* ---------- tiến độ ---------- */
  function paintingFields(p) {
    var names = ['obs1', 'obs2', 'feel1', 'feel2', 'feel3', 'title', 'transfer', 'fb', 'fix'];
    if (p.batu) names.push('batu1', 'batu2', 'batu3');
    names = names.concat(writeFieldNames(p));
    return names;
  }
  function writeFieldNames(p) {
    var w = p.write, out = [], i, k = p.key;
    if (w.kind === 'cols' || w.kind === 'three') {
      w.cols.forEach(function (_, i) { out.push('w' + i); });
      (w.after || []).forEach(function (_, i) { out.push('r' + i); });
      if (w.kind === 'three') w.cols.forEach(function (_, i) { out.push('c' + i); });
    } else if (w.kind === 'diary') { out.push('w0', 'date'); }
    else if (w.kind === 'letter') { out.push('w0', 'to', 'sign'); }
    else if (w.kind === 'single') { out.push('w0'); }
    else if (w.kind === 'poem') { out.push('w0', 'w1'); (w.after || []).forEach(function (_, i) { out.push('r' + i); }); }
    else if (w.kind === 'mosaic') { out.push('w0', 'c0', 'c1', 'c2'); }
    else if (w.kind === 'dialogue2') {
      for (i = 0; i < w.lines; i++) out.push('d0_' + i + 'a', 'd0_' + i + 'b', 'd1_' + i + 'a', 'd1_' + i + 'b');
      (w.after || []).forEach(function (_, i) { out.push('r' + i); });
    } else if (w.kind === 'dialogue1') {
      for (i = 0; i < w.lines; i++) out.push('d0_' + i + 'a', 'd0_' + i + 'b');
    }
    return out;
  }
  function progress(p) {
    var st = state.p[p.key] || {};
    var names = paintingFields(p);
    var n = names.filter(function (nm) { return String(st[nm] || '').trim() !== ''; }).length;
    return { n: n, total: names.length };
  }

  /* ---------- trang mở đầu ---------- */
  var filter = 'all';
  function renderHome() {
    var h = '';
    h += '<section class="cover">';
    h += '<div class="kicker">' + esc(F.kicker) + '</div>';
    h += '<h1>' + nl2br(F.title) + '</h1>';
    h += '<div class="sub">' + esc(F.sub) + '</div>';
    h += '<div class="tag">' + esc(F.tag) + '</div>';
    h += '<div class="tag2">' + esc(F.tag2) + '</div>';
    h += '<div class="slogan">' + esc(F.slogan) + '</div>';
    h += '<div class="profile"><label>Họ và tên: ' + input('profile', 'name', state.profile.name) + '</label>';
    h += '<label>Lớp: ' + input('profile', 'klass', state.profile.klass) + '</label></div>';
    h += '<div class="note">' + esc(F.note) + '<br>Ảnh tranh: Wikimedia Commons, phạm vi công cộng.</div>';
    h += '</section>';

    h += '<section class="block"><h2 class="sec">Lời nói đầu</h2><div class="card preface">';
    F.preface_intro.forEach(function (t) { h += '<p>' + esc(t) + '</p>'; });
    h += '<h3 class="sub-title">' + esc(F.why_title) + '</h3><div class="why">';
    F.why.forEach(function (w, i) {
      h += '<div class="why-item" style="background:' + WHY_COLORS[i % WHY_COLORS.length] + '"><b>' + esc(w[0]) + '</b><p>' + esc(w[1]) + '</p></div>';
    });
    h += '</div><p class="quote">' + esc(F.preface_end) + '</p></div></section>';

    h += '<section class="block"><h2 class="sec">Năm bước học linh hoạt<small>Mỗi bức tranh trong phiếu đều đi qua năm bước này.</small></h2><div class="steps">';
    F.steps.forEach(function (s, i) {
      h += '<div class="step"><div class="num" style="background:' + STEP_COLORS[i] + '">' + esc(s[0]) + '</div>';
      h += '<div><h3>Bước ' + esc(s[0]) + '. ' + esc(s[1]) + '</h3><p>' + esc(s[2]) + '</p><p class="ask">Em tự hỏi: ' + esc(F.step_ask[i]) + '</p></div>';
      h += '<span class="pill" style="background:' + STEP_COLORS[i] + '">' + esc(s[3]) + '</span></div>';
    });
    h += '</div><p class="quote">' + esc(F.steps_note) + '</p></section>';

    h += '<section class="block"><div class="two-col"><div class="card"><h3 class="sub-title" style="margin-top:0">Khẩu hiệu dự án và năm bước</h3><div class="smap">';
    F.slogan_map.forEach(function (m, i) {
      h += '<div class="smap-row"><b style="background:' + SLOGAN_COLORS[i] + '">' + esc(m[0]) + '</b><span>' + esc(m[1]) + '</span></div>';
    });
    h += '</div></div><div class="card"><h3 class="sub-title" style="margin-top:0">Lời nhắc nhỏ khi viết</h3><ul class="tips">';
    F.tips.forEach(function (t) { h += '<li>' + esc(t) + '</li>'; });
    h += '</ul></div></div></section>';

    h += '<section class="block" id="danh-sach"><h2 class="sec">Mười tám bức tranh<small>Sắp xếp theo thời gian sáng tác.</small></h2>';
    h += '<div class="filters" role="group" aria-label="Lọc tranh theo nhiệm vụ viết">';
    [['all', 'Tất cả 18 tranh'], ['Bước 2', 'Tạo nhiều phiên bản (Bước 2)'], ['Bước 3', 'Đổi góc nhìn (Bước 3)']].forEach(function (f) {
      h += '<button type="button" data-filter="' + f[0] + '" class="' + (filter === f[0] ? 'on' : '') + '">' + f[1] + '</button>';
    });
    h += '</div><div class="grid">';
    P.forEach(function (p) {
      if (filter !== 'all' && p.step !== filter) return;
      var pr = progress(p);
      var pct = Math.round(pr.n / pr.total * 100);
      h += '<a class="tile" href="#/tranh/' + p.key + '"><div class="thumb"><img src="assets/img/' + p.key + '-thumb.webp" alt="' + esc(p.vn) + '" loading="lazy">';
      h += '<span class="num">' + p.num + '</span>' + (pr.n > 0 ? '<span class="done">' + (pr.n >= pr.total ? 'Đã viết đủ' : 'Đang viết') + '</span>' : '') + '</div>';
      h += '<div class="body"><h3>' + esc(p.vn) + '</h3><div class="meta">' + esc(p.painter) + ', ' + esc(p.year) + '</div>';
      h += '<span class="tt">' + esc(p.task_type) + '</span>';
      h += '<div class="prog" title="Đã viết ' + pr.n + '/' + pr.total + ' ô"><i style="width:' + pct + '%"></i></div></div></a>';
    });
    h += '</div></section>';

    h += '<section class="block"><h2 class="sec">Sau khi đi qua mười tám bức tranh</h2><div class="extra-links">';
    h += '<a href="#/buc-tranh-em-chon"><b>Bức tranh em chọn</b><span>Học không giới hạn: em tự tìm một bức tranh em yêu thích.</span></a>';
    h += '<a href="#/ket-luan"><b>Kết luận</b><span>“Còn cách nào khác để kể câu chuyện này không?”</span></a>';
    h += '<a href="#/tu-danh-gia"><b>Phiếu tự đánh giá</b><span>Đánh dấu X vào ô đúng với em. Nên làm sau mỗi 3 đến 4 bức tranh.</span></a>';
    h += '</div>';
    h += '<div class="card teacher" style="margin-top:16px"><details><summary>Dành cho giáo viên · Hướng dẫn sử dụng</summary>';
    h += '<p>' + esc(F.teacher_intro) + '</p><b>Một hoạt động 20 phút lồng vào tiết học</b><div class="flow">';
    F.teacher_flow.forEach(function (r) { h += '<div class="flow-row"><b>' + esc(r[0]) + '</b><b>' + esc(r[1]) + '</b><span>' + esc(r[2]) + '</span></div>'; });
    h += '</div><b style="display:block;margin-top:12px">Gợi ý thêm</b><ul class="tips">';
    F.teacher_tips.forEach(function (t) { h += '<li>' + esc(t) + '</li>'; });
    h += '</ul><b style="display:block;margin-top:12px">Gợi ý chọn tranh theo nhiệm vụ viết</b>';
    h += '<p style="margin:4px 0">Tạo nhiều phiên bản (Bước 2): tranh 01, 04, 08, 09, 12, 13, 14, 16, 17, 18.<br>Đổi góc nhìn (Bước 3): tranh 02, 03, 05, 06, 07, 10, 11, 15.<br>Mọi tranh đều có phần Quan sát đa góc (Bước 1), Chuyển giao (Bước 4) và Phản hồi (Bước 5).</p>';
    h += '</details></div></section>';

    app.innerHTML = h;
    document.title = 'Em nghĩ gì về tranh danh hoạ? · Phiếu tương tác';
  }

  /* ---------- phần viết sáng tạo ---------- */
  function boxOpen(cls, i, title, hint) {
    var s = '<div class="wbox ' + cls + ' v' + (i % 3) + '">';
    if (title) s += '<h4>' + esc(title) + '</h4>';
    if (hint) s += '<p class="hint">' + esc(hint) + '</p>';
    return s;
  }
  function afterFields(p, st, sc) {
    var s = '';
    (p.write.after || []).forEach(function (a, i) {
      s += '<div class="reflect"><p class="q"><b>' + esc(a[1]) + '</b></p>' + field(sc, 'r' + i, st['r' + i], 2) + '</div>';
    });
    return s;
  }
  function dialogue(p, st, sc, v, speakers) {
    var s = '<div class="dlg">';
    for (var i = 0; i < p.write.lines; i++) {
      var a = 'd' + v + '_' + i + 'a', b = 'd' + v + '_' + i + 'b';
      var who = st[a];
      s += '<div class="dlg-line">' + input(sc, a, who, 'who', 'Nhân vật') + input(sc, b, st[b], 'say', '') + '</div>';
    }
    return s + '</div>';
  }
  function renderWrite(p) {
    var w = p.write, st = getP(p.key), sc = 'p:' + p.key, s = '';
    if (w.kind === 'cols' || w.kind === 'poem') {
      s += '<div class="wcols n' + w.cols.length + (w.kind === 'poem' ? ' poem' : '') + '">';
      w.cols.forEach(function (c, i) {
        s += boxOpen('', i, c[0], c[1]) + field(sc, 'w' + i, st['w' + i], w.kind === 'poem' && i === 0 ? 8 : 7) + '</div>';
      });
      s += '</div>' + afterFields(p, st, sc);
    } else if (w.kind === 'three') {
      s += '<div class="wcols n3">';
      w.cols.forEach(function (c, i) {
        s += boxOpen('', i, '', '') + '<div class="char-name"><span>' + esc(c[0]) + ':</span>' + input(sc, 'c' + i, st['c' + i], '', 'Tên nhân vật') + '</div>';
        s += '<p class="hint">' + esc(c[1]) + '</p>' + field(sc, 'w' + i, st['w' + i], 5) + '</div>';
      });
      s += '</div>' + afterFields(p, st, sc);
    } else if (w.kind === 'diary') {
      s += '<div class="diary"><div class="dhead"><b>' + esc(w.head) + '</b><label>Ngày: ' + input(sc, 'date', st.date) + '</label></div>';
      s += field(sc, 'w0', st.w0, 12) + '</div>';
    } else if (w.kind === 'letter') {
      s += '<div class="letter"><div class="lhead"><b>' + esc(w.head) + '</b></div>';
      s += '<div class="lrow"><label>Gửi:</label>' + input(sc, 'to', st.to) + '</div>';
      s += field(sc, 'w0', st.w0, 12);
      s += '<div class="sign"><div class="lrow"><label>Ký tên:</label>' + input(sc, 'sign', st.sign) + '</div></div></div>';
    } else if (w.kind === 'single') {
      s += boxOpen('', 0, '', w.cols[0][1]) + field(sc, 'w0', st.w0, 12) + '</div>';
    } else if (w.kind === 'mosaic') {
      s += '<div class="mosaic"><div class="chars">';
      w.chars.forEach(function (c, i) {
        s += '<label><span>' + esc(c[0]) + '</span>' + input(sc, 'c' + i, st['c' + i]) + '</label>';
      });
      s += '</div>' + boxOpen('', 0, '', w.cols[0][1]) + field(sc, 'w0', st.w0, 11) + '</div></div>';
    } else if (w.kind === 'dialogue2') {
      s += '<div class="wcols n2">';
      w.cols.forEach(function (c, i) {
        s += boxOpen('', i, c[0], c[1]) + dialogue(p, st, sc, i) + '</div>';
      });
      s += '</div>' + afterFields(p, st, sc);
    } else if (w.kind === 'dialogue1') {
      s += boxOpen('', 0, '', 'Hai chiếc ghế lần lượt lên tiếng.') + dialogue(p, st, sc, 0) + '</div>';
    }
    return s;
  }

  /* ---------- trang một bức tranh ---------- */
  function infoRows(p) {
    var rows = [['Tên tranh', p.vn], ['Tên gốc', p.orig], ['Hoạ sĩ', p.painter], ['Năm', p.year], ['Chất liệu', p.medium], ['Nơi lưu giữ', p.museum]];
    var s = '<dl>';
    rows.forEach(function (r) { s += '<div class="row"><dt>' + r[0] + ':</dt> <dd>' + esc(r[1]) + '</dd></div>'; });
    if (p.note) s += '<div class="note">' + esc(p.note) + '</div>';
    return s + '</dl>';
  }
  function renderPainting(key) {
    var idx = -1;
    P.forEach(function (p, i) { if (p.key === key) idx = i; });
    if (idx < 0) { location.hash = '#/'; return; }
    var p = P[idx], st = getP(key), sc = 'p:' + key;
    var stepName = p.step === 'Bước 2' ? 'Tạo nhiều phiên bản' : 'Đổi góc nhìn';
    var h = '';
    h += '<div class="pnav-top"><a class="btn" href="#/danh-sach">← Về danh sách</a><span class="crumbs">Tranh ' + p.num + ' · ' + esc(p.vn) + ' · ' + esc(p.painter) + '</span></div>';
    h += '<div class="phead"><span class="num">' + p.num + '</span><div><h1>' + esc(p.vn) + '</h1><div class="painter">' + esc(p.painter) + '</div></div></div>';

    h += '<p class="part-label">Trang trái của phiếu</p>';
    h += '<div class="partA"><div class="art" id="art" tabindex="0" role="button" aria-label="Phóng to tranh ' + esc(p.vn) + '">';
    h += '<img src="assets/img/' + p.key + '.webp" alt="' + esc(p.vn) + ', ' + esc(p.painter) + '"><span class="zoom-hint">Bấm để phóng to</span></div>';
    h += '<div class="info-col"><div class="info"><h2>THÔNG TIN TÁC PHẨM</h2>' + infoRows(p) + '</div>';
    if (p.batu) {
      h += '<div class="batu"><div class="lbl">Ba từ em chọn để tả bức tranh:</div><div class="batu-row">';
      for (var b = 1; b <= 3; b++) h += input(sc, 'batu' + b, st['batu' + b]);
      h += '</div></div>';
    }
    h += '</div></div>';

    h += '<div class="sheet"><div class="sec-head"><span class="pill" style="background:#B9573B">QUAN SÁT ĐA GÓC</span><span class="tag">Bước 1</span></div>';
    h += '<p class="q"><b>Lần đầu nhìn.</b> ' + esc(p.obs1) + '</p>' + field(sc, 'obs1', st.obs1, 3);
    h += '<p class="q"><b>Nhìn kỹ hơn.</b> ' + esc(p.obs2) + '</p>' + field(sc, 'obs2', st.obs2, 4);
    h += '</div>';

    h += '<div class="sheet"><div class="sec-head"><span class="pill" style="background:#E0A23A">EM CẢM THẤY, EM NGHĨ</span><span class="tag">Bày tỏ suy nghĩ</span></div>';
    h += '<p class="q"><b>Cảm xúc đầu tiên.</b> ' + esc(p.feel1) + '</p>' + field(sc, 'feel1', st.feel1, 3);
    h += '<p class="q"><b>Điều em thích, điều em băn khoăn.</b> ' + esc(p.feel2) + '</p>' + field(sc, 'feel2', st.feel2, 3);
    h += '<p class="q"><b>Câu hỏi gửi hoạ sĩ.</b> ' + esc(p.feel3) + '</p>' + field(sc, 'feel3', st.feel3, 2);
    h += '</div>';

    h += '<p class="part-label" style="margin-top:26px">Trang phải của phiếu</p>';
    h += '<div class="sheet"><div class="task"><div class="sec-head" style="margin:0"><span class="pill" style="background:#B9573B">VIẾT SÁNG TẠO · ' + esc(p.task_type.toUpperCase()) + '</span>';
    h += '<span class="tag">Luyện ' + esc(p.step) + ': ' + stepName + '</span></div><p>' + esc(p.task) + '</p></div>';
    h += '<div class="title-row"><label for="wtitle">Tên bài viết của em:</label><input id="wtitle" type="text" data-scope="' + sc + '" data-name="title" value="' + esc(st.title || '') + '"></div>';
    h += renderWrite(p);
    h += '</div>';

    h += '<div class="sheet transfer"><div class="sec-head"><span class="pill" style="background:#6F8A68">CHUYỂN GIAO · Bước 4</span></div>';
    h += '<p class="q" style="margin-top:0">' + esc(p.transfer) + '</p>' + field(sc, 'transfer', st.transfer, 4) + '</div>';

    h += '<div class="sheet feedback"><div class="sec-head"><span class="pill" style="background:#5E8199">PHẢN HỒI LINH HOẠT · Bước 5</span></div>';
    h += '<p class="q" style="margin-top:0">' + esc(p.feedback) + '</p>';
    h += '<div class="fb-row"><label>Bạn góp ý:</label>' + field(sc, 'fb', st.fb, 2) + '</div>';
    h += '<div class="fb-row"><label>Em sẽ chỉnh sửa:</label>' + field(sc, 'fix', st.fix, 2) + '</div></div>';

    var prev = P[idx - 1], next = P[idx + 1];
    h += '<div class="pn-nav">';
    h += prev ? '<a class="btn" href="#/tranh/' + prev.key + '">← Tranh trước: ' + esc(prev.vn) + '</a>' : '<span class="btn" disabled aria-disabled="true">← Tranh trước</span>';
    h += '<a class="btn btn-main mid" href="#/danh-sach">Về danh sách</a>';
    h += next ? '<a class="btn" href="#/tranh/' + next.key + '">Tranh sau: ' + esc(next.vn) + ' →</a>' : '<a class="btn" href="#/buc-tranh-em-chon">Bức tranh em chọn →</a>';
    h += '</div>';

    app.innerHTML = h;
    document.title = 'Tranh ' + p.num + ' · ' + p.vn + ' · Em nghĩ gì về tranh danh hoạ?';
    var art = document.getElementById('art');
    art.addEventListener('click', function () { openViewer(p); });
    art.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openViewer(p); } });
  }

  /* ---------- các trang cuối phiếu ---------- */
  function backBar(title) {
    return '<div class="pnav-top"><a class="btn" href="#/">← Về danh sách</a><span class="crumbs">' + esc(title) + '</span></div>';
  }
  var freeImgUrl = null;
  function renderFree() {
    var st = state.free, sc = 'free';
    var h = backBar('Bức tranh em chọn');
    h += '<h2 class="sec">Bức tranh em chọn<small>Học không giới hạn: em tự tìm một bức tranh em yêu thích.</small></h2><div class="card">';
    h += '<div class="two-col" style="margin-top:0"><div class="drop" id="drop">';
    if (freeImgUrl) h += '<img src="' + freeImgUrl + '" alt="Ảnh bức tranh em chọn">';
    else h += '<span>Dán ảnh hoặc phác hoạ lại bức tranh<br><small>Bấm để chọn ảnh từ máy (ảnh chỉ hiện trên máy này, không gửi đi đâu)</small></span>';
    h += '<input type="file" accept="image/*" id="free-file" aria-label="Chọn ảnh bức tranh"></div><div class="free-info" style="grid-template-columns:1fr">';
    [['ten', 'Tên tranh:'], ['hoasi', 'Hoạ sĩ:'], ['nam', 'Năm:'], ['noi', 'Nơi lưu giữ:'], ['nguon', 'Nguồn ảnh em dùng:']].forEach(function (r) {
      h += '<label>' + r[1] + '<input type="text" data-scope="free" data-name="' + r[0] + '" value="' + esc(st[r[0]] || '') + '"></label>';
    });
    h += '</div></div>';
    [['why', 'Vì sao em chọn bức tranh này?'], ['see', 'Lần đầu nhìn và khi nhìn kỹ, em thấy gì?'],
     ['task', 'Em tự đặt một nhiệm vụ viết cho bức tranh này (hai phiên bản, đổi góc nhìn, đổi kết thúc, lá thư...) và thực hiện nó.'],
     ['link', 'Bức tranh này nói gì với việc học hoặc cuộc sống của em?']].forEach(function (r) {
      h += '<p class="q"><b>' + esc(r[1]) + '</b></p>' + field(sc, r[0], st[r[0]], 4);
    });
    h += '</div><div class="pn-nav"><a class="btn" href="#/tranh/kiss">← Tranh 18: Nụ hôn</a><a class="btn btn-main mid" href="#/">Về danh sách</a><a class="btn" href="#/ket-luan">Kết luận →</a></div>';
    app.innerHTML = h;
    document.title = 'Bức tranh em chọn · Em nghĩ gì về tranh danh hoạ?';
    document.getElementById('free-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      if (freeImgUrl) URL.revokeObjectURL(freeImgUrl);
      freeImgUrl = URL.createObjectURL(f);
      renderFree();
    });
  }
  function renderEnd() {
    var h = backBar('Kết luận');
    h += '<h2 class="sec">Kết luận</h2><div class="card preface">';
    F.conclusion.forEach(function (t) { h += '<p>' + esc(t) + '</p>'; });
    h += '<div class="concl-q">' + esc(F.conclusion_q) + '</div>';
    h += '<p class="q"><b>Câu trả lời của em, sau khi đi hết cuốn phiếu:</b></p>' + field('end', 'answer', state.end.answer, 5);
    h += '<p class="quote">' + esc(F.conclusion_end) + '</p></div>';
    h += '<div class="pn-nav"><a class="btn" href="#/buc-tranh-em-chon">← Bức tranh em chọn</a><a class="btn btn-main mid" href="#/">Về danh sách</a><a class="btn" href="#/tu-danh-gia">Phiếu tự đánh giá →</a></div>';
    app.innerHTML = h;
    document.title = 'Kết luận · Em nghĩ gì về tranh danh hoạ?';
  }
  function renderCheck() {
    var st = state.check;
    var h = backBar('Phiếu tự đánh giá');
    h += '<h2 class="sec">Phiếu tự đánh giá<small>Đánh dấu X vào ô đúng với em. Nên làm sau mỗi 3 đến 4 bức tranh.</small></h2><div class="card">';
    h += '<div style="overflow-x:auto"><table class="check"><thead><tr><th>Năng lực</th><th>Em đã...</th><th>Chưa</th><th>Đôi khi</th><th>Thường xuyên</th></tr></thead><tbody>';
    F.checklist.forEach(function (r, i) {
      h += '<tr><td class="grp">' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td>';
      ['chua', 'doi', 'thuong'].forEach(function (v) {
        h += '<td class="c"><input type="radio" name="ck' + i + '" data-ck="' + i + '" value="' + v + '"' + (st[i] === v ? ' checked' : '') + ' aria-label="' + esc(r[1]) + '"></td>';
      });
      h += '</tr>';
    });
    h += '</tbody></table></div>';
    [['changed', 'Bức tranh làm em thay đổi suy nghĩ nhiều nhất là bức nào? Em đã thay đổi điều gì?'],
     ['tip', 'Một góp ý của bạn giúp em viết tốt hơn:'],
     ['next', 'Lần tới, em muốn thử một cách mới nào khi viết?']].forEach(function (r) {
      h += '<p class="q"><b>' + esc(r[1]) + '</b></p>' + field('end', r[0], state.end[r[0]], 3);
    });
    h += '</div><div class="pn-nav"><a class="btn" href="#/ket-luan">← Kết luận</a><a class="btn btn-main mid" href="#/">Về danh sách</a><span></span></div>';
    app.innerHTML = h;
    document.title = 'Phiếu tự đánh giá · Em nghĩ gì về tranh danh hoạ?';
  }

  /* ---------- điều hướng ---------- */
  function route() {
    var hash = location.hash || '#/';
    var m;
    window.scrollTo(0, 0);
    if ((m = hash.match(/^#\/tranh\/([a-z]+)/))) renderPainting(m[1]);
    else if (hash.indexOf('#/buc-tranh-em-chon') === 0) renderFree();
    else if (hash.indexOf('#/ket-luan') === 0) renderEnd();
    else if (hash.indexOf('#/tu-danh-gia') === 0) renderCheck();
    else {
      renderHome();
      if (hash === '#/danh-sach') {
        var el = document.getElementById('danh-sach');
        if (el) el.scrollIntoView();
      }
    }
  }
  window.addEventListener('hashchange', route);

  app.addEventListener('input', function (e) {
    var el = e.target;
    if (el && el.getAttribute && el.getAttribute('data-scope')) store(el);
  });
  app.addEventListener('change', function (e) {
    var el = e.target;
    if (el && el.getAttribute && el.hasAttribute('data-ck')) {
      state.check[el.getAttribute('data-ck')] = el.value;
      save();
    }
  });
  app.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-filter]') : null;
    if (b) { filter = b.getAttribute('data-filter'); renderHome(); document.getElementById('danh-sach').scrollIntoView(); }
  });

  /* ---------- tải bài / in ---------- */
  function val(o, k) { return String((o && o[k]) || '').trim(); }
  function line(label, v) { return label + ' ' + (v || '(chưa viết)') + '\n'; }
  function buildText() {
    var out = [];
    out.push('EM NGHĨ GÌ VỀ TRANH DANH HOẠ?');
    out.push(F.sub);
    out.push('');
    out.push(line('Họ và tên:', val(state.profile, 'name')));
    out.push(line('Lớp:', val(state.profile, 'klass')));
    P.forEach(function (p) {
      var st = state.p[p.key] || {};
      var pr = progress(p);
      if (pr.n === 0) return;
      out.push('');
      out.push('==================================================');
      out.push('Tranh ' + p.num + ' · ' + p.vn + ' · ' + p.painter);
      out.push('==================================================');
      if (p.batu) out.push(line('Ba từ em chọn để tả bức tranh:', [val(st, 'batu1'), val(st, 'batu2'), val(st, 'batu3')].filter(Boolean).join(', ')));
      out.push('');
      out.push('QUAN SÁT ĐA GÓC · Bước 1');
      out.push(line('Lần đầu nhìn.', val(st, 'obs1')));
      out.push(line('Nhìn kỹ hơn.', val(st, 'obs2')));
      out.push('');
      out.push('EM CẢM THẤY, EM NGHĨ');
      out.push(line('Cảm xúc đầu tiên.', val(st, 'feel1')));
      out.push(line('Điều em thích, điều em băn khoăn.', val(st, 'feel2')));
      out.push(line('Câu hỏi gửi hoạ sĩ.', val(st, 'feel3')));
      out.push('');
      out.push('VIẾT SÁNG TẠO · ' + p.task_type.toUpperCase());
      out.push(line('Tên bài viết của em:', val(st, 'title')));
      out = out.concat(writeText(p, st));
      out.push('');
      out.push('CHUYỂN GIAO · Bước 4');
      out.push(val(st, 'transfer') || '(chưa viết)');
      out.push('');
      out.push('PHẢN HỒI LINH HOẠT · Bước 5');
      out.push(line('Bạn góp ý:', val(st, 'fb')));
      out.push(line('Em sẽ chỉnh sửa:', val(st, 'fix')));
    });
    var f = state.free;
    if (Object.keys(f).some(function (k) { return val(f, k); })) {
      out.push('', '==================================================', 'Bức tranh em chọn', '==================================================');
      [['ten', 'Tên tranh:'], ['hoasi', 'Hoạ sĩ:'], ['nam', 'Năm:'], ['noi', 'Nơi lưu giữ:'], ['nguon', 'Nguồn ảnh em dùng:']].forEach(function (r) { out.push(line(r[1], val(f, r[0]))); });
      [['why', 'Vì sao em chọn bức tranh này?'], ['see', 'Lần đầu nhìn và khi nhìn kỹ, em thấy gì?'],
       ['task', 'Em tự đặt một nhiệm vụ viết cho bức tranh này (hai phiên bản, đổi góc nhìn, đổi kết thúc, lá thư...) và thực hiện nó.'],
       ['link', 'Bức tranh này nói gì với việc học hoặc cuộc sống của em?']].forEach(function (r) { out.push('', r[1]); out.push(val(f, r[0]) || '(chưa viết)'); });
    }
    var en = state.end;
    if (val(en, 'answer')) {
      out.push('', '==================================================', 'Kết luận', '==================================================');
      out.push(F.conclusion_q);
      out.push(line('Câu trả lời của em, sau khi đi hết cuốn phiếu:', val(en, 'answer')));
    }
    var ck = state.check;
    if (Object.keys(ck).length || val(en, 'changed') || val(en, 'tip') || val(en, 'next')) {
      var lab = { chua: 'Chưa', doi: 'Đôi khi', thuong: 'Thường xuyên' };
      out.push('', '==================================================', 'Phiếu tự đánh giá', '==================================================');
      F.checklist.forEach(function (r, i) { out.push('- ' + r[0] + ': ' + r[1] + ' → ' + (lab[ck[i]] || '(chưa chọn)')); });
      out.push('', line('Bức tranh làm em thay đổi suy nghĩ nhiều nhất là bức nào? Em đã thay đổi điều gì?', val(en, 'changed')));
      out.push(line('Một góp ý của bạn giúp em viết tốt hơn:', val(en, 'tip')));
      out.push(line('Lần tới, em muốn thử một cách mới nào khi viết?', val(en, 'next')));
    }
    out.push('', 'Bài viết được lưu trên máy đang mở, không gửi đi đâu.');
    return out.join('\n') + '\n';
  }
  function writeText(p, st) {
    var w = p.write, out = [], i, j;
    function block(label, v) { if (label) out.push(label); out.push(v || '(chưa viết)'); }
    if (w.kind === 'cols' || w.kind === 'poem') {
      w.cols.forEach(function (c, i) { block(c[0] + (c[1] ? ': ' + c[1] : ':'), val(st, 'w' + i)); });
      (w.after || []).forEach(function (a, i) { block(a[1], val(st, 'r' + i)); });
    } else if (w.kind === 'three') {
      w.cols.forEach(function (c, i) { block(c[0] + (val(st, 'c' + i) ? ': ' + val(st, 'c' + i) : '') , val(st, 'w' + i)); });
      (w.after || []).forEach(function (a, i) { block(a[1], val(st, 'r' + i)); });
    } else if (w.kind === 'diary') {
      if (val(st, 'date')) out.push('Ngày: ' + val(st, 'date'));
      block('', val(st, 'w0'));
    } else if (w.kind === 'letter') {
      if (val(st, 'to')) out.push('Gửi: ' + val(st, 'to'));
      block('', val(st, 'w0'));
      if (val(st, 'sign')) out.push('Ký tên: ' + val(st, 'sign'));
    } else if (w.kind === 'single') {
      block('', val(st, 'w0'));
    } else if (w.kind === 'mosaic') {
      out.push('Ba nhân vật: ' + [val(st, 'c0'), val(st, 'c1'), val(st, 'c2')].filter(Boolean).join(' · '));
      block('', val(st, 'w0'));
    } else if (w.kind === 'dialogue2' || w.kind === 'dialogue1') {
      var vers = w.kind === 'dialogue2' ? 2 : 1;
      for (j = 0; j < vers; j++) {
        if (vers === 2) out.push(w.cols[j][0] + ': ' + w.cols[j][1]);
        var any = false;
        for (i = 0; i < w.lines; i++) {
          var a = val(st, 'd' + j + '_' + i + 'a'), b = val(st, 'd' + j + '_' + i + 'b');
          if (a || b) { out.push('  ' + (a || '...') + ': ' + b); any = true; }
        }
        if (!any) out.push('  (chưa viết)');
      }
      (w.after || []).forEach(function (a, i) { block(a[1], val(st, 'r' + i)); });
    }
    return out;
  }
  document.getElementById('btn-download').addEventListener('click', function () {
    var text = '\ufeff' + buildText();
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Em-nghi-gi-ve-tranh-danh-hoa_bai-viet.txt';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });
  document.getElementById('btn-print').addEventListener('click', function () {
    /* mở rộng ô viết để in đủ chữ */
    Array.prototype.forEach.call(document.querySelectorAll('textarea.field'), function (t) {
      t.style.height = 'auto'; t.style.height = (t.scrollHeight + 4) + 'px';
    });
    window.print();
  });

  /* ---------- trình xem tranh phóng to ---------- */
  var viewer = document.getElementById('viewer');
  var stage = document.getElementById('viewer-stage');
  var vimg = document.getElementById('viewer-img');
  var vlevel = document.getElementById('v-level');
  var vz = { s: 1, fit: 1, x: 0, y: 0 };
  var pointers = {};
  var lastDist = 0;
  var lastTap = 0;

  function apply() {
    vimg.style.transform = 'translate(' + vz.x + 'px,' + vz.y + 'px) scale(' + vz.s + ')';
    vlevel.textContent = Math.round(vz.s / vz.fit * 100) + '%';
  }
  function clamp() {
    var sw = stage.clientWidth, sh = stage.clientHeight;
    var iw = vimg.naturalWidth * vz.s, ih = vimg.naturalHeight * vz.s;
    if (iw <= sw) vz.x = (sw - iw) / 2; else vz.x = Math.min(0, Math.max(sw - iw, vz.x));
    if (ih <= sh) vz.y = (sh - ih) / 2; else vz.y = Math.min(0, Math.max(sh - ih, vz.y));
  }
  function fitView() {
    var sw = stage.clientWidth, sh = stage.clientHeight;
    vz.fit = Math.min(sw / vimg.naturalWidth, sh / vimg.naturalHeight);
    vz.s = vz.fit;
    clamp(); apply();
  }
  function zoomAt(factor, cx, cy) {
    var ns = Math.max(vz.fit * 0.5, Math.min(vz.fit * 8, vz.s * factor));
    var k = ns / vz.s;
    vz.x = cx - (cx - vz.x) * k;
    vz.y = cy - (cy - vz.y) * k;
    vz.s = ns;
    clamp(); apply();
  }
  function openViewer(p) {
    viewer.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('viewer-title').textContent = p.vn + ' · ' + p.painter;
    vimg.alt = p.vn;
    var go = function () { fitView(); };
    vimg.onload = go;
    vimg.src = 'assets/img/' + p.key + '.webp';
    if (vimg.complete && vimg.naturalWidth) go();
    document.getElementById('v-close').focus();
  }
  function closeViewer() { viewer.hidden = true; document.body.style.overflow = ''; }
  document.getElementById('v-close').addEventListener('click', closeViewer);
  document.getElementById('v-in').addEventListener('click', function () { zoomAt(1.4, stage.clientWidth / 2, stage.clientHeight / 2); });
  document.getElementById('v-out').addEventListener('click', function () { zoomAt(1 / 1.4, stage.clientWidth / 2, stage.clientHeight / 2); });
  document.getElementById('v-reset').addEventListener('click', fitView);
  document.addEventListener('keydown', function (e) { if (!viewer.hidden && e.key === 'Escape') closeViewer(); });
  window.addEventListener('resize', function () { if (!viewer.hidden) fitView(); });
  stage.addEventListener('wheel', function (e) {
    e.preventDefault();
    var r = stage.getBoundingClientRect();
    zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  function pts() { return Object.keys(pointers).map(function (k) { return pointers[k]; }); }
  stage.addEventListener('pointerdown', function (e) {
    stage.setPointerCapture(e.pointerId);
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    stage.classList.add('drag');
    var ps = pts();
    if (ps.length === 2) lastDist = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
    var now = Date.now();
    if (ps.length === 1 && now - lastTap < 320) {
      var r = stage.getBoundingClientRect();
      if (vz.s > vz.fit * 1.05) fitView(); else zoomAt(2.5, e.clientX - r.left, e.clientY - r.top);
    }
    lastTap = now;
  });
  stage.addEventListener('pointermove', function (e) {
    if (!pointers[e.pointerId]) return;
    var prev = pointers[e.pointerId];
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ps = pts();
    if (ps.length === 1) {
      vz.x += e.clientX - prev.x; vz.y += e.clientY - prev.y; clamp(); apply();
    } else if (ps.length === 2) {
      var d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      var r = stage.getBoundingClientRect();
      var cx = (ps[0].x + ps[1].x) / 2 - r.left, cy = (ps[0].y + ps[1].y) / 2 - r.top;
      if (lastDist > 0) zoomAt(d / lastDist, cx, cy);
      lastDist = d;
    }
  });
  function up(e) {
    delete pointers[e.pointerId];
    if (pts().length < 2) lastDist = 0;
    if (pts().length === 0) stage.classList.remove('drag');
  }
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);

  route();
})();
