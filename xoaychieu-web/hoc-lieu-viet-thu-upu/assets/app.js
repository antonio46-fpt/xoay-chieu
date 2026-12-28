(function () {
  'use strict';
  var D = window.VT_DATA;
  var C = D.chuDe;
  var KEY = 'xc_viet_thu_upu_v1';
  var app = document.getElementById('app');
  var saveEl = document.getElementById('save-state');
  var filter = 'all';
  var query = '';

  function blank() { return { profile: {}, t: {}, mo: {} }; }
  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var st = raw ? JSON.parse(raw) : null;
      if (!st || typeof st !== 'object') return blank();
      st.profile = st.profile || {}; st.t = st.t || {}; st.mo = st.mo || {};
      return st;
    } catch (e) { return blank(); }
  }
  var state = load();
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { window.localStorage.setItem(KEY, JSON.stringify(state)); saveEl.textContent = 'Đã lưu trên máy này'; }
      catch (e) { saveEl.textContent = 'Không lưu được trên trình duyệt này'; }
    }, 250);
  }
  function getT(k) { state.t[k] = state.t[k] || {}; return state.t[k]; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function arr(x) { return Array.isArray(x) ? x : [x]; }
  var BUOC_MAU = { 'Thử': '#B9573B', 'Nghĩ': '#C98A1E', 'Nối': '#5E7F58', 'Chia sẻ': '#4F7389', 'Giữ trục': '#9A5B7A' };
  var NHOM = {}; D.nhom.forEach(function (n) { NHOM[n.id] = n; });

  function field(scope, name, value, rows, cls, ph) {
    return '<textarea class="field ' + (cls || '') + '" rows="' + (rows || 3) + '" data-scope="' + scope + '" data-name="' + esc(name) + '"' +
      (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' + esc(value || '') + '</textarea>';
  }
  function words(s) { s = String(s || '').trim(); return s ? s.split(/\s+/).length : 0; }
  function status(c) {
    var st = state.t[String(c.lan)] || {};
    var b1 = String(st.b1 || '').trim(), b2 = String(st.b2 || '').trim();
    if (b1 && b2) return 'xong';
    if (b1 || b2 || String(st.pt1 || '').trim() || String(st.pt2 || '').trim()) return 'dang';
    return '';
  }

  /* ---------- trang mở đầu + danh mục ---------- */
  function chips(c) {
    return c.nhom.map(function (n) { return '<span class="chip chip-' + n + '">' + esc(NHOM[n].ten) + '</span>'; }).join('');
  }
  function tile(c) {
    var s = status(c);
    return '<a class="tile' + (c.lan === 56 ? ' tile-hot' : '') + '" href="#/chu-de/' + c.lan + '">' +
      '<div class="tile-top"><span class="tile-lan">Lần ' + c.lan + ' · ' + c.nam + '</span>' +
      (s === 'xong' ? '<span class="st st-xong">Đã viết 2 bản</span>' : s === 'dang' ? '<span class="st st-dang">Đang viết</span>' : '') + '</div>' +
      '<p class="tile-de">' + esc(c.de) + '</p>' +
      '<div class="chips">' + chips(c) + '</div></a>';
  }
  function listHtml() {
    var q = query.trim().toLowerCase();
    var items = C.filter(function (c) {
      if (filter !== 'all' && c.nhom.indexOf(filter) < 0) return false;
      if (q && (c.de.toLowerCase().indexOf(q) < 0 && String(c.nam).indexOf(q) < 0)) return false;
      return true;
    });
    if (!items.length) return '<p class="empty">Không có chủ đề nào khớp. Thử bỏ bớt từ khoá hoặc chọn nhóm khác.</p>';
    return items.map(tile).join('');
  }
  function filtersHtml() {
    var h = '<button type="button" class="fbtn' + (filter === 'all' ? ' on' : '') + '" data-filter="all">Tất cả (' + C.length + ')</button>';
    D.nhom.forEach(function (n) {
      var k = C.filter(function (c) { return c.nhom.indexOf(n.id) >= 0; }).length;
      h += '<button type="button" class="fbtn' + (filter === n.id ? ' on' : '') + '" data-filter="' + n.id + '">' + esc(n.ten) + ' (' + k + ')</button>';
    });
    return h;
  }
  function renderHome() {
    var M = D.moDau;
    var done = C.filter(function (c) { return status(c) === 'xong'; }).length;
    var h = '';
    h += '<section class="cover"><div class="kicker">XOAY CHIỀU · AGILITY LAB</div>' +
      '<h1>Viết thư, xoay chiều</h1>' +
      '<p class="sub">Học liệu rèn viết thư và năng lực linh hoạt trong học tập qua ' + C.length + ' chủ đề viết thư quốc tế UPU (1987 đến 2027)</p>' +
      '<div class="profile"><label>Người viết: <input type="text" data-scope="profile" data-name="ten" value="' + esc(state.profile.ten || '') + '" placeholder="Tên hoặc biệt danh (không bắt buộc)"></label></div>' +
      '<div class="cover-actions"><a class="btn btn-main" href="#/danh-sach">Xem ' + C.length + ' chủ đề</a><a class="btn" href="#/chu-de/56">Bắt đầu với chủ đề năm 2027</a></div>' +
      '</section>';

    h += '<section class="block card preface"><h2 class="sec">Mỗi lá thư là một lần thử</h2>' +
      M.loi.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
      '<div class="model"><h3 class="sub-title">Đi cùng mô hình Xoay Chiều</h3><ol class="steps">' +
      M.buoc.map(function (b, i) {
        return '<li class="step' + (b.ten === 'Giữ trục' ? ' step-truc' : '') + '"><span class="num" style="background:' + BUOC_MAU[b.ten] + '">' + (b.ten === 'Giữ trục' ? '◎' : (i + 1)) + '</span>' +
          '<div><b>' + esc(b.ten) + '</b><p>' + esc(b.mo) + '</p></div></li>';
      }).join('') + '</ol>' +
      '<p class="model-note">Bốn cánh Thử, Nghĩ, Nối, Chia sẻ quay quanh trục Giữ trục.</p></div>' +
      '<h3 class="sub-title">Năm mặt của năng lực linh hoạt</h3><div class="mats">' +
      M.mat.map(function (m) { return '<div class="mat"><b>' + esc(m.ten) + '</b><p>' + esc(m.mo) + '</p></div>'; }).join('') +
      '</div><p class="ket">' + esc(M.ket) + '</p></section>';

    h += '<section class="block" id="danh-sach"><h2 class="sec">Danh mục chủ đề<small>Mỗi chủ đề ghi lần tổ chức và năm. Một chủ đề có thể thuộc nhiều nhóm.</small></h2>' +
      '<div class="progress-line">Đã viết đủ hai bản: <b>' + done + '/' + C.length + '</b> chủ đề</div>' +
      '<div class="filters" id="filters">' + filtersHtml() + '</div>' +
      '<div class="search-row"><input type="search" id="search" placeholder="Tìm chủ đề, ví dụ: đại dương, 2016" value="' + esc(query) + '" aria-label="Tìm chủ đề"></div>' +
      '<div class="grid" id="grid">' + listHtml() + '</div></section>';

    h += '<section class="block nav-cards">' +
      '<a class="nav-card" href="#/goi-y"><b>Gợi ý chung về viết thư</b><span>Giữ thể loại thư, chọn người nhận, tránh lỗi thường gặp, tự kiểm tra trước khi nộp.</span></a>' +
      '<a class="nav-card" href="#/giao-vien"><b>Gợi ý cho giáo viên</b><span>Cách lồng vào tiết học Đọc hiểu, Viết, Nói và nghe.</span></a>' +
      (TG ? '<a class="nav-card" href="#/thu-giai"><b>Đọc và góp ý thư đoạt giải</b><span>Tóm tắt và nhận xét các thư đoạt giải Nhất quốc tế và giải Nhất quốc gia của Việt Nam.</span></a>' : '') +
      '</section>';
    h += '<p class="source">' + esc(D.nguon) + '</p>';
    app.innerHTML = h;
    document.title = 'Viết thư, xoay chiều · Học liệu viết thư theo các chủ đề UPU';
  }

  /* ---------- trang chủ đề ---------- */
  function renderTopic(lan) {
    var idx = -1;
    C.forEach(function (c, i) { if (c.lan === lan) idx = i; });
    if (idx < 0) { location.hash = '#/'; return; }
    var c = C[idx], k = String(c.lan), st = getT(k), sc = 't:' + k;
    var h = '<div class="pnav-top"><a href="#/danh-sach">← Danh mục chủ đề</a><span>Chủ đề ' + (idx + 1) + '/' + C.length + '</span></div>';
    h += '<article class="sheet">';
    h += '<header class="topic-head"><div class="tile-lan">Lần ' + c.lan + ' · Năm ' + c.nam + '</div><div class="chips">' + chips(c) + '</div>' +
      '<blockquote class="de"><span class="de-label">Đề bài</span>' + esc(c.de) + '</blockquote></header>';

    h += '<section class="part"><h2 class="ph"><span class="pnum">1</span>Hiểu đề</h2>' +
      arr(c.hieu).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</section>';

    h += '<section class="part"><h2 class="ph"><span class="pnum">2</span>Người nhận hoặc vai viết</h2>';
    var v = arr(c.vai);
    if (v.length > 1) h += '<ul>' + v.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>';
    else h += '<p>' + esc(v[0]) + '</p>';
    h += '<label class="mini-label">Người nhận và vai viết mình chọn:</label>' +
      field(sc, 'chon', st.chon, 2, 'small', 'Ví dụ: viết cho một đứa em nhỏ, với vai là chính mình') + '</section>';

    h += '<section class="part"><h2 class="ph"><span class="pnum">3</span>Câu hỏi dẫn đường</h2><div class="qs">';
    c.hoi.forEach(function (q, i) {
      h += '<div class="q"><div class="q-head"><span class="q-step" style="background:' + (BUOC_MAU[q.b] || '#8A7868') + '">' + esc(q.b) + '</span><span class="q-text">' + esc(q.q) + '</span></div>' +
        field(sc, 'q' + i, st['q' + i], 2, 'small', 'Ghi nhanh ý nghĩ của bạn (không bắt buộc)') + '</div>';
    });
    h += '</div></section>';

    h += '<section class="part"><h2 class="ph"><span class="pnum">4</span>Bản 1 · Thử viết theo cách của mình</h2>' +
      letterBox(sc, st, 'b1', 'Bản 1') + '</section>';

    h += sameYearBlock(c);

    h += '<section class="part xoay"><h2 class="ph"><span class="pnum">5</span>Nhiệm vụ xoay chiều</h2><p class="xoay-task">' + esc(c.xoay) + '</p></section>';

    h += '<section class="part"><h2 class="ph"><span class="pnum">6</span>Bản 2 · Viết sau khi xoay chiều</h2>' +
      letterBox(sc, st, 'b2', 'Bản 2') + '</section>';

    h += '<section class="part pt"><h2 class="ph"><span class="pnum">7</span>Nhìn lại hai bản</h2>' +
      '<label class="mini-label">Điều gì thay đổi giữa bản 1 và bản 2? Vì sao?</label>' + field(sc, 'pt1', st.pt1, 3, '', '') +
      '<label class="mini-label">Điều gì giữ nguyên giữa hai bản, vì đó là trục, là ý chính của lá thư?</label>' + field(sc, 'pt2', st.pt2, 3, '', '') +
      '<label class="mini-label">Lần sau gặp một đề tương tự, mình sẽ thử điều gì khác?</label>' + field(sc, 'pt3', st.pt3, 2, '', '') +
      '</section>';

    if (c.mau) {
      var m = c.mau;
      h += '<section class="part mau"><details id="mau-details"' + (state.mo.mau ? ' open' : '') + '><summary><span class="pnum">8</span>Tham khảo: ' + esc(m.tieuDe) + '</summary>' +
        '<p class="mau-note">' + esc(m.ghiChu) + '</p>' +
        '<div class="letter mau-letter">' + m.doan.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
        '<h3 class="sub-title">Đọc xong, thử góp ý</h3><ol class="gop-y">' + m.gopY.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol>' +
        field(sc, 'mau', st.mau, 3, '', 'Ghi góp ý của bạn về thư mẫu') + '</details></section>';
    }
    h += '</article>';

    var prev = C[idx - 1], next = C[idx + 1];
    h += '<nav class="pn-nav">' +
      (prev ? '<a class="btn" href="#/chu-de/' + prev.lan + '">← Lần ' + prev.lan + ' · ' + prev.nam + '</a>' : '<span></span>') +
      '<a class="btn btn-soft" href="#/danh-sach">Danh mục</a>' +
      (next ? '<a class="btn" href="#/chu-de/' + next.lan + '">Lần ' + next.lan + ' · ' + next.nam + ' →</a>' : '<span></span>') +
      '</nav>';
    app.innerHTML = h;
    document.title = 'Lần ' + c.lan + ' (' + c.nam + ') · Viết thư, xoay chiều';
  }
  function letterBox(sc, st, n, label) {
    return '<div class="letter"><div class="lhead"><b>' + label + '</b>' +
      '<label class="lto">Gửi: <input type="text" data-scope="' + sc + '" data-name="' + n + 'to" value="' + esc(st[n + 'to'] || '') + '" placeholder="người nhận"></label></div>' +
      field(sc, n, st[n], 12, 'letter-field', 'Lời chào thân mến,\n\n...') +
      '<div class="lfoot"><span class="wc" data-wc="' + n + '">' + words(st[n]) + ' từ</span>' +
      '<label class="lsign">Kí tên: <input type="text" data-scope="' + sc + '" data-name="' + n + 'sign" value="' + esc(st[n + 'sign'] || '') + '"></label></div></div>';
  }

  /* ---------- gợi ý ---------- */
  function renderGoiY() {
    var G = D.goiY, h = '<div class="pnav-top"><a href="#/">← Trang mở đầu</a></div><article class="sheet">';
    h += '<h1 class="page-title">Gợi ý chung về viết thư</h1>';
    G.phan.forEach(function (p) {
      h += '<section class="part"><h2 class="ph">' + esc(p.ten) + '</h2><ul>' + p.y.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>';
    });
    h += '<section class="part"><h2 class="ph">Những lỗi nên tránh</h2><ul>' + G.loi.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>';
    h += '<section class="part pt"><h2 class="ph">Kiểm tra trước khi nộp</h2><ul class="checks">' + G.kiemTra.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>';
    h += '</article><p class="source">' + esc(D.nguon) + '</p>';
    app.innerHTML = h;
    document.title = 'Gợi ý chung về viết thư · Viết thư, xoay chiều';
  }
  function renderGV() {
    var G = D.giaoVien, h = '<div class="pnav-top"><a href="#/">← Trang mở đầu</a></div><article class="sheet">';
    h += '<h1 class="page-title">Gợi ý cho giáo viên</h1><p>' + esc(G.moDau) + '</p>';
    h += '<div class="gv-grid">' + G.cach.map(function (c) { return '<div class="gv"><b>' + esc(c.ten) + '</b><p>' + esc(c.mo) + '</p></div>'; }).join('') + '</div>';
    h += '<section class="part"><h2 class="ph">Lưu ý khi dùng</h2><ul>' + G.luuY.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>';
    if (TG) h += '<section class="part"><h2 class="ph">Đọc và góp ý thư đoạt giải</h2><p>Mục <a href="#/thu-giai">Đọc và góp ý thư đoạt giải</a> có phần tóm tắt và nhận xét các thư đoạt giải Nhất quốc tế từ năm 1972 đến 2026 và giải Nhất cấp quốc gia của Việt Nam. Có thể để người học viết bản 1, đọc thư đoạt giải cùng năm, rồi mới làm nhiệm vụ xoay chiều. Các thư không ghi tên người viết.</p></section>';
    h += '</article>';
    app.innerHTML = h;
    document.title = 'Gợi ý cho giáo viên · Viết thư, xoay chiều';
  }


  /* ---------- Đọc và góp ý thư đoạt giải ---------- */
  var TG = window.VT_THU_GIAI || null;
  var tgFilter = 'all';
  var tgQuery = '';
  function tgById(id) { var r = null; if (TG) TG.thu.forEach(function (t) { if (t.id === id) r = t; }); return r; }
  function tgSameYear(nam) { return TG ? TG.thu.filter(function (t) { return t.nam === nam; }) : []; }
  function tgCapLabel(t) {
    if (t.cap === 'qg') return t.xemTai ? 'Giải Nhất quốc gia của Việt Nam, cũng là giải Nhất quốc tế' : 'Giải Nhất quốc gia của Việt Nam';
    return t.dong ? 'Đồng giải Nhất quốc tế' : 'Giải Nhất quốc tế';
  }
  function tgTitle(t) {
    var s = 'Năm ' + t.nam + ' · Lần ' + t.lan;
    if (t.dong) s += t.id.slice(-1) === 'a' ? ' · Thư đồng giải thứ nhất' : ' · Thư đồng giải thứ hai';
    return s;
  }
  function topicOfYear(nam) { var r = null; C.forEach(function (c) { if (c.nam === nam) r = c; }); return r; }
  function tgCard(t) {
    var href = '#/thu-giai/' + (t.xemTai || t.id);
    var body = t.xemTai ? '<p class="tg-snip">Thư này cũng đoạt giải Nhất quốc tế, phần tóm tắt và nhận xét ở trang thư quốc tế cùng năm.</p>'
      : '<p class="tg-snip">' + esc(t.tt) + '</p>';
    return '<a class="tile tg-tile" href="' + href + '">' +
      '<div class="tile-top"><span class="tile-lan">' + esc(tgTitle(t)) + '</span></div>' +
      '<div class="chips"><span class="chip tg-cap tg-cap-' + t.cap + '">' + esc(tgCapLabel(t)) + '</span>' +
      (t.cap === 'qt' && t.nuoc ? '<span class="chip tg-nuoc">' + esc(t.nuoc) + '</span>' : '') + '</div>' +
      '<p class="tile-de tg-de"><b>Chủ đề:</b> ' + esc(t.de) + '</p>' + body + '</a>';
  }
  function tgListHtml() {
    var q = tgQuery.trim().toLowerCase();
    var items = TG.thu.filter(function (t) {
      if (tgFilter !== 'all' && t.cap !== tgFilter) return false;
      if (q && (t.de.toLowerCase().indexOf(q) < 0 && String(t.nam).indexOf(q) < 0 && (t.nuoc || '').toLowerCase().indexOf(q) < 0)) return false;
      return true;
    });
    if (!items.length) return '<p class="empty">Không có thư nào khớp. Thử bỏ bớt từ khoá hoặc chọn cấp giải khác.</p>';
    var h = '';
    [['qt', 'Giải Nhất quốc tế (huy chương Vàng), 1972 đến 2026'], ['qg', 'Giải Nhất cấp quốc gia của Việt Nam']].forEach(function (g) {
      var sub = items.filter(function (t) { return t.cap === g[0]; });
      if (!sub.length) return;
      h += '<section class="tg-group" data-group="' + g[0] + '"><h2 class="sec">' + g[1] + ' <small>' + sub.length + ' mục</small></h2>' +
        '<div class="grid">' + sub.map(tgCard).join('') + '</div></section>';
    });
    return h;
  }
  function tgFiltersHtml() {
    var n = { all: TG.thu.length, qt: 0, qg: 0 };
    TG.thu.forEach(function (t) { n[t.cap]++; });
    return [['all', 'Tất cả'], ['qt', 'Giải Nhất quốc tế'], ['qg', 'Giải Nhất quốc gia của Việt Nam']].map(function (f) {
      return '<button type="button" class="fbtn' + (tgFilter === f[0] ? ' on' : '') + '" data-tg-filter="' + f[0] + '" aria-pressed="' + (tgFilter === f[0]) + '">' + f[1] + ' (' + n[f[0]] + ')</button>';
    }).join('');
  }
  function renderThuGiaiList(preset) {
    tgFilter = preset ? (preset === 'quoc-te' ? 'qt' : 'qg') : 'all';
    tgQuery = '';
    var M = TG.meta;
    var h = '<div class="pnav-top"><a href="#/">← Trang mở đầu</a></div>';
    h += '<article class="sheet tg-intro"><h1 class="page-title">Đọc và góp ý thư đoạt giải</h1>' +
      M.gioiThieu.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
      '<p class="tg-use"><b>Cách dùng:</b> ' + esc(M.cachDung) + '</p></article>';
    h += '<section class="block" id="tg-danh-sach"><div class="filters" id="tg-filters">' + tgFiltersHtml() + '</div>' +
      '<div class="search-row"><input type="search" id="tg-search" placeholder="Tìm theo năm, chủ đề hoặc nước, ví dụ: 2016, đại dương" value="' + esc(tgQuery) + '" aria-label="Tìm thư đoạt giải"></div>' +
      '<div id="tg-list">' + tgListHtml() + '</div></section>';
    h += '<section class="block card"><h2 class="sec">Vài nhận xét chung từ những thư đã đọc</h2>' +
      '<p>Những nhận xét dưới đây chỉ dựa trên 58 thư quốc tế và 22 thư quốc gia đã đọc. Đây là những cách viết hay gặp, không phải công thức để đoạt giải.</p><ul class="tg-chung">' +
      M.nhanXetChung.map(function (x) { return '<li><b>' + esc(x[0]) + '</b> ' + esc(x[1]) + '</li>'; }).join('') + '</ul>' +
      '<p class="tg-note">' + esc(M.qgLuuY) + '</p></section>';
    app.innerHTML = h;
    document.title = 'Đọc và góp ý thư đoạt giải · Viết thư, xoay chiều';
  }
  function renderThuGiaiOne(id) {
    var t = tgById(id);
    if (!t) { location.hash = '#/thu-giai'; return; }
    if (t.xemTai) { location.replace(location.href.split('#')[0] + '#/thu-giai/' + t.xemTai); return; }
    var list = TG.thu.filter(function (x) { return !x.xemTai; });
    var pos = -1; list.forEach(function (x, i) { if (x.id === id) pos = i; });
    var h = '<div class="pnav-top"><a href="#/thu-giai">← Danh mục thư đoạt giải</a><span>Thư ' + (pos + 1) + '/' + list.length + '</span></div>';
    h += '<article class="sheet tg-one">';
    h += '<header class="topic-head"><div class="tile-lan">' + esc(tgTitle(t)) + '</div><div class="chips"><span class="chip tg-cap tg-cap-' + t.cap + '">' + esc(t.capTen) + '</span>' +
      (t.nuoc ? '<span class="chip tg-nuoc">' + esc(t.nuoc) + '</span>' : '') + '</div>' +
      '<blockquote class="de"><span class="de-label">Chủ đề</span>' + esc(t.de) + '</blockquote></header>';
    h += '<section class="part"><h2 class="ph">Tóm tắt</h2><p>' + esc(t.tt) + '</p></section>';
    h += '<section class="part"><h2 class="ph">Nhận xét</h2><div class="tg-nx">' +
      '<div class="tg-nx-item"><b>Cách chọn người nhận</b><p>' + esc(t.nn) + '</p></div>' +
      '<div class="tg-nx-item"><b>Cách nhập vai và giọng thư</b><p>' + esc(t.nv) + '</p></div>' +
      '<div class="tg-nx-item"><b>Cách triển khai</b><p>' + esc(t.tk) + '</p></div></div></section>';
    h += '<section class="part tg-hoi"><h2 class="ph">Gợi ý câu hỏi để đọc và góp ý</h2><p>' + esc(t.ch) + '</p></section>';
    if (t.luuy) h += '<p class="tg-note"><b>Lưu ý:</b> ' + esc(t.luuy) + '</p>';
    if (t.nguon && t.nguon.length) h += '<p class="source tg-nguon">Nguồn tóm tắt: ' + esc(t.nguon.join('; ')) + '.</p>';
    var same = tgSameYear(t.nam).filter(function (x) { return x.id !== t.id && !x.xemTai; });
    var tp = topicOfYear(t.nam);
    if (same.length || tp) {
      h += '<section class="part tg-links"><h2 class="ph">Xem thêm</h2><div class="tg-link-row">';
      same.forEach(function (x) { h += '<a class="btn" href="#/thu-giai/' + x.id + '">' + esc(tgCapLabel(x)) + ' năm ' + x.nam + (x.dong ? (x.id.slice(-1) === 'a' ? ', thư thứ nhất' : ', thư thứ hai') : '') + '</a>'; });
      if (tp) h += '<a class="btn btn-main" href="#/chu-de/' + tp.lan + '">Viết với chủ đề năm ' + tp.nam + ' (lần ' + tp.lan + ')</a>';
      h += '</div></section>';
    }
    h += '</article>';
    var prev = list[pos - 1], next = list[pos + 1];
    h += '<nav class="pn-nav">' +
      (prev ? '<a class="btn" href="#/thu-giai/' + prev.id + '">← ' + esc(tgTitle(prev)) + '</a>' : '<span></span>') +
      '<a class="btn btn-soft" href="#/thu-giai">Danh mục thư</a>' +
      (next ? '<a class="btn" href="#/thu-giai/' + next.id + '">' + esc(tgTitle(next)) + ' →</a>' : '<span></span>') +
      '</nav>';
    app.innerHTML = h;
    document.title = tgCapLabel(t) + ' năm ' + t.nam + ' · Viết thư, xoay chiều';
  }
  function sameYearBlock(c) {
    var same = tgSameYear(c.nam);
    if (!same.length) return '';
    var h = '<section class="part tg-same"><h2 class="ph">Đọc và góp ý: thư đoạt giải cùng năm</h2>' +
      '<p class="tg-same-note">Viết xong bản 1, bạn có thể đọc phần tóm tắt và nhận xét thư đoạt giải năm ' + c.nam + ' để xem người viết đã chọn người nhận, vai viết và cách triển khai thế nào, rồi mới làm nhiệm vụ xoay chiều.</p><div class="tg-link-row">';
    var both = same.some(function (t) { return t.xemTai; });
    same.forEach(function (t) {
      if (t.xemTai) return;
      var label;
      if (t.cap === 'qt' && both) label = 'Giải Nhất quốc tế năm ' + t.nam + ' (cũng là giải Nhất quốc gia của Việt Nam)';
      else if (t.cap === 'qt') label = (t.dong ? 'Đồng giải Nhất quốc tế' : 'Giải Nhất quốc tế') + ' năm ' + t.nam + (t.dong ? (t.id.slice(-1) === 'a' ? ', thư thứ nhất' : ', thư thứ hai') : '');
      else if (t.xemTai) label = 'Giải Nhất quốc gia của Việt Nam năm ' + t.nam + ' (cũng là giải Nhất quốc tế)';
      else label = 'Giải Nhất quốc gia của Việt Nam năm ' + t.nam;
      h += '<a class="btn tg-btn tg-btn-' + t.cap + '" href="#/thu-giai/' + (t.xemTai || t.id) + '">' + esc(label) + '</a>';
    });
    h += '</div></section>';
    return h;
  }

  /* ---------- điều hướng ---------- */
  function route() {
    var hash = location.hash || '#/';
    var m;
    window.scrollTo(0, 0);
    if ((m = hash.match(/^#\/chu-de\/(\d+)/))) renderTopic(parseInt(m[1], 10));
    else if (hash.indexOf('#/goi-y') === 0) renderGoiY();
    else if (hash.indexOf('#/giao-vien') === 0) renderGV();
    else if (TG && /^#\/thu-giai\/?(quoc-te|quoc-gia)?\/?$/.test(hash)) renderThuGiaiList((hash.match(/(quoc-te|quoc-gia)/) || [])[1]);
    else if (TG && (m = hash.match(/^#\/thu-giai\/([a-z0-9-]+)\/?$/))) renderThuGiaiOne(m[1]);
    else {
      renderHome();
      if (hash === '#/danh-sach') { var el = document.getElementById('danh-sach'); if (el) el.scrollIntoView(); }
    }
  }
  window.addEventListener('hashchange', route);

  function store(el) {
    var scope = el.getAttribute('data-scope'), name = el.getAttribute('data-name');
    if (scope === 'profile') state.profile[name] = el.value;
    else if (scope.indexOf('t:') === 0) getT(scope.slice(2))[name] = el.value;
    save();
    if (name === 'b1' || name === 'b2') {
      var wc = app.querySelector('[data-wc="' + name + '"]');
      if (wc) wc.textContent = words(el.value) + ' từ';
    }
  }
  app.addEventListener('input', function (e) {
    var el = e.target;
    if (el && el.getAttribute && el.getAttribute('data-scope')) store(el);
    if (el && el.id === 'tg-search' && TG) {
      tgQuery = el.value;
      document.getElementById('tg-list').innerHTML = tgListHtml();
    }
    if (el && el.id === 'search') {
      query = el.value;
      document.getElementById('grid').innerHTML = listHtml();
    }
  });
  app.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-filter]') : null;
    if (b) {
      filter = b.getAttribute('data-filter');
      document.getElementById('filters').innerHTML = filtersHtml();
      document.getElementById('grid').innerHTML = listHtml();
    }
  });
  app.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-tg-filter]') : null;
    if (b && TG) {
      tgFilter = b.getAttribute('data-tg-filter');
      document.getElementById('tg-filters').innerHTML = tgFiltersHtml();
      document.getElementById('tg-list').innerHTML = tgListHtml();
    }
  });
  app.addEventListener('toggle', function (e) {
    if (e.target && e.target.id === 'mau-details') { state.mo.mau = e.target.open; save(); }
  }, true);

  /* ---------- tải bài / in ---------- */
  function val(o, k) { return String((o && o[k]) || '').trim(); }
  function buildText() {
    var out = ['VIẾT THƯ, XOAY CHIỀU', 'Học liệu viết thư theo các chủ đề UPU · XOAY CHIỀU · AGILITY LAB', ''];
    if (val(state.profile, 'ten')) out.push('Người viết: ' + val(state.profile, 'ten'), '');
    var n = 0;
    C.forEach(function (c) {
      var st = state.t[String(c.lan)] || {};
      var keys = ['chon', 'b1', 'b2', 'pt1', 'pt2', 'pt3', 'mau'].concat(c.hoi.map(function (_, i) { return 'q' + i; }));
      if (!keys.some(function (k) { return val(st, k); })) return;
      n++;
      out.push('==================================================');
      out.push('LẦN ' + c.lan + ' · NĂM ' + c.nam);
      out.push('Đề: ' + c.de);
      out.push('==================================================', '');
      if (val(st, 'chon')) out.push('Người nhận và vai viết mình chọn: ' + val(st, 'chon'), '');
      var anyQ = c.hoi.some(function (_, i) { return val(st, 'q' + i); });
      if (anyQ) {
        out.push('CÂU HỎI DẪN ĐƯỜNG');
        c.hoi.forEach(function (q, i) { out.push('- [' + q.b + '] ' + q.q); out.push('  ' + (val(st, 'q' + i) || '(chưa ghi)')); });
        out.push('');
      }
      out.push('BẢN 1' + (val(st, 'b1to') ? ' · Gửi: ' + val(st, 'b1to') : ''));
      out.push(val(st, 'b1') || '(chưa viết)');
      if (val(st, 'b1sign')) out.push('Kí tên: ' + val(st, 'b1sign'));
      out.push('');
      out.push('NHIỆM VỤ XOAY CHIỀU: ' + c.xoay, '');
      out.push('BẢN 2' + (val(st, 'b2to') ? ' · Gửi: ' + val(st, 'b2to') : ''));
      out.push(val(st, 'b2') || '(chưa viết)');
      if (val(st, 'b2sign')) out.push('Kí tên: ' + val(st, 'b2sign'));
      out.push('');
      out.push('NHÌN LẠI HAI BẢN');
      out.push('Điều gì thay đổi giữa bản 1 và bản 2? ' + (val(st, 'pt1') || '(chưa viết)'));
      out.push('Điều gì giữ nguyên, vì đó là trục? ' + (val(st, 'pt2') || '(chưa viết)'));
      out.push('Lần sau mình sẽ thử điều gì khác? ' + (val(st, 'pt3') || '(chưa viết)'));
      if (val(st, 'mau')) out.push('', 'Góp ý về thư mẫu: ' + val(st, 'mau'));
      out.push('');
    });
    if (!n) out.push('(Chưa có bài viết nào được lưu.)');
    return out.join('\n');
  }
  document.getElementById('btn-download').addEventListener('click', function () {
    var blob = new Blob(['\ufeff' + buildText()], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Viet-thu-xoay-chieu_bai-viet.txt';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });
  var openedForPrint = [];
  window.addEventListener('beforeprint', function () {
    openedForPrint = [];
    Array.prototype.forEach.call(document.querySelectorAll('details'), function (d) { if (!d.open) { d.open = true; openedForPrint.push(d); } });
    Array.prototype.forEach.call(document.querySelectorAll('textarea.field'), function (t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 4) + 'px'; });
  });
  window.addEventListener('afterprint', function () {
    openedForPrint.forEach(function (d) { d.open = false; });
    Array.prototype.forEach.call(document.querySelectorAll('textarea.field'), function (t) { t.style.height = ''; });
  });
  document.getElementById('btn-print').addEventListener('click', function () { window.print(); });

  route();
})();
