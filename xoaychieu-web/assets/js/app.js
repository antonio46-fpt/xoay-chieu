/* XOAY CHIỀU – AGILITY LAB: điều hướng & các trang nội dung */
(function () {
  var XC = window.XC, esc = XC.esc, $ = XC.$, $$ = XC.$$;
  var CFG = window.XC_CONFIG, C = window.XC_CONTENT;
  XC.pages = XC.pages || {};

  var MODS = C.modules || [];
  var ALIAS = {};
  MODS.forEach(function (m) { ALIAS[m.key] = m.route; });
  function mod(route) { return MODS.filter(function (m) { return m.route === route; })[0]; }
  XC.mod = mod;

  function demoBadge(o) { return o && o.demo ? ' <span class="demo-badge">Bản mẫu</span>' : ""; }
  XC.demoBadge = demoBadge;
  function pageHead(title, desc, cls) {
    return '<section class="page-head ' + (cls || "") + '"><div class="wrap"><h1>' + title + "</h1><p>" + desc + '</p></div><div class="deco">' + XC.logoSVG() + "</div></section>";
  }
  XC.pageHead = pageHead;
  /* Đầu trang phân hệ: tên tiếng Anh + tên tiếng Việt */
  function modHead(route, desc, cls) {
    var m = mod(route) || { en: "", vi: "" };
    return '<section class="page-head ' + (cls || "") + '"><div class="wrap"><a class="mod-back" href="#/">← Agility Lab</a><div class="mod-en">' + (m.icon || "") + " " + esc(m.en) + "</div><h1>" + esc(m.vi) + "</h1><p>" + desc + '</p></div><div class="deco">' + XC.logoSVG() + "</div></section>";
  }
  XC.modHead = modHead;
  function diaryBtn(label, cls) {
    return '<a class="btn ' + (cls || "btn-primary") + '" href="' + esc(CFG.diary.url) + '" target="_blank" rel="noopener">📔 ' + (label || "Mở Nhật ký phản tư") + "</a>";
  }
  XC.diaryBtn = diaryBtn;

  /* ---------------- KHUNG TRANG ---------------- */
  function shell() {
    $("#topnav").innerHTML = '<a href="#/" data-r=""><b>Lab</b><small>Trang chủ</small></a>' + MODS.map(function (m) {
      return '<a href="#/' + m.route + '" data-r="' + m.route + '" title="' + esc(m.en + " – " + m.vi) + '"><b>' + esc(m.en.replace(/^Agility\s+/, "")) + "</b><small>" + esc(m.short || m.vi) + "</small></a>";
    }).join("");
    $("#brand-logo").innerHTML = XC.logoSVG();
    $("#menu-btn").onclick = function () { $("#topnav").classList.toggle("open"); };
    $("#footer").innerHTML =
      '<div class="wrap"><div class="cols"><div><h4>' + esc(CFG.siteName) + "</h4><p><b>" + esc(CFG.identity || "") + "</b><br>" + esc(CFG.slogan) + "</p><p class='small'>" + esc(CFG.message) + "<br>Dự án khoa học kỹ thuật phát triển năng lực học tập linh hoạt của học sinh THPT tại " + esc(CFG.place) + ". " + esc(CFG.team) + (CFG.school ? " – " + esc(CFG.school) : "") + "</p></div>" +
      "<div><h4>9 không gian khám phá</h4><ul>" + MODS.map(function (m) { return '<li><a href="#/' + m.route + '">' + esc(m.en) + "</a> <span class='small' style='opacity:.7'>– " + esc(m.short || "") + "</span></li>"; }).join("") + "</ul></div>" +
      '<div><h4>Thêm</h4><ul><li><a href="#/lan-toa">Lan tỏa dự án</a></li><li><a href="#/nhat-ky?tuan=1">Chương trình 4 tuần</a></li><li><a href="admin.html">Quản trị nội dung</a></li></ul>' + (CFG.contact ? "<p class='small'>Liên hệ: " + esc(CFG.contact) + "</p>" : "") + "</div></div>" +
      '<p class="small" style="margin-top:20px;opacity:.7">Website không thu thập họ tên học sinh. Nhật ký phản tư được lưu trong ứng dụng riêng của nhóm, có đăng nhập.</p></div>';
  }

  function route() {
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("?"), name = parts[0], params = {};
    (parts[1] || "").split("&").forEach(function (kv) { if (kv) { var p = kv.split("="); params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ""); } });
    if (ALIAS[name]) name = ALIAS[name];
    var fn = XC.pages[name] || XC.pages[""];
    if (XC.cleanup) { try { XC.cleanup(); } catch (e) {} XC.cleanup = null; }
    var app = $("#app");
    app.innerHTML = "";
    app.className = "fade-in";
    fn(app, params);
    var active = XC.pages[name] ? name : "";
    $$("#topnav a").forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-r") === active); });
    $("#topnav").classList.remove("open");
    var m = mod(name);
    document.title = (m ? m.en + " – " : name === "lan-toa" ? "Lan tỏa – " : "") + "Xoay Chiều – Agility Lab";
    tourBar(name);
    if (params.tuan) { var j = $("#journey"); if (j) setTimeout(function () { j.scrollIntoView({ behavior: "smooth" }); }, 60); return; }
    window.scrollTo(0, 0);
  }

  /* ---------------- TRẢI NGHIỆM NGAY (tour cho khách & BGK) ---------------- */
  var TOUR = C.tour || [];
  function tourIdx() { try { var v = sessionStorage.getItem("xc_tour"); return v == null ? -1 : +v; } catch (e) { return -1; } }
  function setTour(i) { try { if (i < 0) sessionStorage.removeItem("xc_tour"); else sessionStorage.setItem("xc_tour", i); } catch (e) {} }
  XC.startTour = function () { setTour(0); if ((location.hash.replace(/^#\/?/, "") || "") === TOUR[0].route) route(); else location.hash = "#/" + TOUR[0].route; };
  function tourBar() {
    var old = $("#tourbar"); if (old) old.remove();
    var i = tourIdx(); if (i < 0 || !TOUR[i]) return;
    var st = TOUR[i], m = mod(st.route);
    var b = document.createElement("div"); b.id = "tourbar"; b.className = "tourbar";
    b.innerHTML = '<div class="tb-head"><b>▶ Trải nghiệm nhanh</b><span>' + (i + 1) + " / " + TOUR.length + '</span><button class="tb-x" aria-label="Kết thúc">✕</button></div>' +
      '<div class="tb-step"><b>' + esc(m ? m.en + " · " + m.vi : "Trang chủ Agility Lab") + "</b><p>" + esc(st.tip) + "</p></div>" +
      '<div class="tb-nav"><button class="btn btn-ghost btn-sm" data-t="-1" ' + (i === 0 ? "disabled" : "") + '>‹ Trước</button><div class="tb-dots">' + TOUR.map(function (_, k) { return '<i class="' + (k === i ? "on" : k < i ? "done" : "") + '"></i>'; }).join("") + "</div>" +
      (i < TOUR.length - 1 ? '<button class="btn btn-primary btn-sm" data-t="1">Tiếp ›</button>' : '<button class="btn btn-yellow btn-sm" data-t="end">Hoàn thành ✓</button>') + "</div>";
    document.body.appendChild(b);
    $(".tb-x", b).onclick = function () { setTour(-1); b.remove(); };
    $$("[data-t]", b).forEach(function (x) {
      x.onclick = function () {
        var v = x.getAttribute("data-t");
        if (v === "end") { setTour(-1); b.remove(); XC.toast("Cảm ơn quý vị đã trải nghiệm Agility Lab!"); location.hash = "#/"; return; }
        var n = i + +v; setTour(n); var r = TOUR[n].route;
        if ((location.hash.replace(/^#\/?/, "").split("?")[0]) === r) route(); else location.hash = "#/" + r;
      };
    });
  }

  /* ---------------- TRANG CHỦ ---------------- */
  XC.pages[""] = function (app) {
    var L = C.lab || {}, H = C.home;
    var bl = C.pinwheel;
    function bladeCard(i) { var b = bl[i]; return '<div class="blade-item" data-i="' + i + '" style="color:' + b.color + '" tabindex="0" role="button"><b>' + esc(b.name) + '</b><span class="small" style="color:var(--ink-2)">' + esc(b.question) + "</span></div>"; }
    app.innerHTML =
      '<section class="lab-hero"><div class="wrap center">' +
      '<span class="eyebrow">' + esc(L.identity || CFG.identity) + " · " + esc(CFG.place) + "</span>" +
      '<h1 class="lab-title">XOAY CHIỀU <span>AGILITY LAB</span></h1>' +
      '<p class="lab-slogan">' + esc(L.slogan || CFG.slogan).split("–").map(function (t, k) { return '<span style="color:' + ["#0F8B8D", "#E8702A", "#2F6FD0"][k % 3] + '">' + t.trim() + "</span>"; }).join('<i class="sep">–</i>') + "</p>" +
      '<div class="btn-row" style="justify-content:center;margin-top:18px"><button class="btn btn-orange btn-lg" id="tour-start">▶ Trải nghiệm ngay</button><a class="btn btn-ghost btn-lg" href="#spaces" id="to-spaces">Khám phá 9 không gian ↓</a></div>' +
      '<p class="small muted" style="margin-top:8px">Dành cho khách tham quan và Ban giám khảo: lộ trình hướng dẫn 10 điểm dừng, khoảng 8–10 phút.</p></div>' +
      '<div class="wrap lab-model"><div class="blade-col">' + bladeCard(0) + bladeCard(1) + '</div><div class="pin-stage" id="model-pin">' + XC.pinwheelSVG() + '</div><div class="blade-col">' + bladeCard(2) + bladeCard(3) + "</div></div>" +
      '<div class="wrap" style="position:relative;z-index:3"><div class="card model-detail" id="model-detail"></div></div>' +
      '<div class="mountains">' + XC.mountainsSVG() + "</div></section>" +

      '<section class="section" style="padding-top:40px"><div class="wrap"><div class="grid g2" style="align-items:stretch">' +
      '<div class="card"><span class="eyebrow">Agility Lab là gì?</span><h3>Phòng thí nghiệm học tập linh hoạt trực tuyến</h3><p class="muted">' + esc(L.intro) + "</p></div>" +
      '<div class="card"><span class="eyebrow">Vấn đề</span><h3>Khi nào nên đổi cách học?</h3><p class="muted">' + esc(H.problem) + '</p><p style="margin:0"><b>' + esc(CFG.message) + "</b></p></div></div></div></section>" +

      '<section class="section alt" id="spaces"><div class="wrap"><div class="sec-head"><span class="eyebrow">9 không gian khám phá</span><h2>Tự do chọn nơi bắt đầu</h2><p class="muted">Mọi không gian đều mở – không cần theo thứ tự, không khóa học liệu theo tiến độ.</p></div><div class="spaces">' +
      MODS.map(function (m) {
        var b = bl.filter(function (x) { return x.name === m.blade; })[0];
        return '<a class="space" href="#/' + m.route + '" style="--c:' + m.color + '"><div class="sp-top"><span class="sp-ic">' + m.icon + '</span><span class="sp-blade" style="background:' + (b ? b.color : "#1E2A2F") + '">' + esc(m.blade) + '</span></div><div class="sp-en">' + esc(m.en) + "</div><h3>" + esc(m.vi) + '</h3><p>' + esc(m.desc) + '</p><span class="sp-go">Khám phá →</span></a>';
      }).join("") + "</div></div></section>" +

      '<section class="section"><div class="wrap"><div class="sec-head"><span class="eyebrow">Nền tảng khoa học</span><h2>5 thành tố năng lực học tập linh hoạt</h2></div><div class="comp-row">' +
      (C.competencies || []).map(function (c) { return '<a class="comp" href="#/khao-sat" style="--c:' + c.color + '"><b>' + esc(c.name) + "</b><span>" + esc(c.desc) + "</span></a>"; }).join("") + "</div></div></section>" +

      '<section class="section alt"><div class="wrap"><div class="program"><div><span class="eyebrow">Bên trong Agility Journal</span><h2>Chương trình can thiệp 4 tuần</h2><p class="muted">' + esc(L.programNote) + '</p><a class="btn btn-primary" href="#/nhat-ky?tuan=1">Xem chương trình trong Agility Journal →</a></div><div class="timeline">' +
      C.journey.map(function (w) { var lt = w.color === "#F2B705"; return '<a class="week" href="#/nhat-ky?tuan=' + w.week + '" style="background:' + w.color + ';text-decoration:none;min-height:140px' + (lt ? ";color:#2A1E00" : "") + '"><div class="wk">TUẦN ' + w.week + '</div><h3 style="font-size:1rem;' + (lt ? "color:#2A1E00" : "") + '">' + esc(w.title) + '</h3><div class="cp">' + esc(w.competency) + '</div><div class="big">' + w.week + "</div></a>"; }).join("") +
      "</div></div></div></section>" +

      '<section class="section"><div class="wrap center"><div style="display:inline-flex;gap:10px;align-items:center;margin-bottom:8px">' + XC.aniseSVG(42, "anise-spin") + '<span class="eyebrow" style="margin:0">Từ xứ Lạng</span>' + XC.aniseSVG(42, "anise-spin") + '</div><h2>"' + esc(CFG.message) + '"</h2><p class="muted">Như cánh chong chóng xoay theo gió trên đỉnh Mẫu Sơn – trục vẫn đứng vững.</p></div></section>';

    $("#tour-start").onclick = XC.startTour;
    $("#to-spaces").onclick = function (e) { e.preventDefault(); $("#spaces").scrollIntoView({ behavior: "smooth" }); };
    var detail = $("#model-detail");
    function show(i) {
      $$("#model-pin .pin-blade").forEach(function (b) { b.classList.toggle("on", +b.getAttribute("data-i") === i); });
      $$(".blade-item").forEach(function (b) { b.classList.toggle("on", +b.getAttribute("data-i") === i); });
      if (i < 0) { detail.innerHTML = '<span class="tag" style="background:#1E2A2F;color:#F2B705">TÂM CHONG CHÓNG</span><h3 style="margin-top:8px">' + esc(C.axis.name) + '</h3><p class="muted" style="margin:0">' + esc(C.axis.desc) + "</p>"; return; }
      var b = bl[i];
      var related = MODS.filter(function (m) { return m.blade === b.name; });
      detail.innerHTML = '<span class="tag" style="background:' + b.color + ';color:#fff">CÁNH ' + (i + 1) + '</span><h3 style="margin-top:8px;color:' + b.color + '">' + esc(b.name) + "</h3><p>" + esc(b.desc) + '</p><p class="muted" style="margin-bottom:' + (related.length ? "10px" : "0") + '"><b>Câu hỏi tự vấn:</b> ' + esc(b.question) + "</p>" +
        (related.length ? '<div>' + related.map(function (m) { return '<a class="chip-link" href="#/' + m.route + '">' + m.icon + " " + esc(m.en) + "</a>"; }).join("") + "</div>" : "");
    }
    show(-1);
    $$("#model-pin .pin-blade, .blade-item").forEach(function (el) {
      var f = function () { $("#model-pin .pinwheel").classList.add("paused"); show(+el.getAttribute("data-i")); };
      el.addEventListener("click", f); el.addEventListener("keydown", function (e) { if (e.key === "Enter") f(); });
    });
    $("#model-pin .pin-center").addEventListener("click", function () { show(-1); });
  };

  /* ---------------- AGILITY JOURNAL (nhật ký + chương trình 4 tuần) ---------------- */
  function materialLink(m) {
    var p = m.split(":"), t = p[0], id = p[1];
    if (t === "truyen") { var c = C.comics.filter(function (x) { return x.id === id; })[0]; return c ? '<a class="chip-link" href="#/truyen?tap=' + id + '">📚 ' + esc(c.title) + "</a>" : ""; }
    if (t === "phim") { var f = C.films.filter(function (x) { return x.id === id; })[0]; return f ? '<a class="chip-link" href="#/phim?id=' + id + '">🎬 ' + esc(f.title) + "</a>" : ""; }
    if (t === "challenge") { var s = (window.XC_CHALLENGE.scenarios || []).filter(function (x) { return x.id === id; })[0]; return s ? '<a class="chip-link" href="#/challenge?id=' + id + '">🎯 ' + esc(s.title) + "</a>" : ""; }
    if (t === "the-tram") return '<a class="chip-link" href="#/the-tram">🃏 Agility Debate</a>';
    return '<span class="chip-link">' + esc(m) + "</span>";
  }
  XC.pages["nhat-ky"] = function (app, params) {
    var L = C.lab || {};
    var cur = +(params.tuan || 1);
    app.innerHTML = modHead("nhat-ky", "Ứng dụng nhật ký phản tư Xoay Chiều (giữ nguyên dữ liệu, đăng nhập, chức năng) và chương trình can thiệp 4 tuần của nghiên cứu.") +
      '<div class="page-body"><div class="wrap"><div class="diary-hero">' +
      '<div class="card" style="background:linear-gradient(135deg,#0F8B8D,#2F6FD0);color:#fff"><h2 style="color:#fff">Nhật ký phản tư Xoay Chiều</h2><p>Dành 10 phút ghi lại: em đã THỬ gì, NGHĨ gì, NỐI với ai, CHIA SẺ điều gì – và mục tiêu (TRỤC) của em có còn vững không. Nhật ký dùng được bất cứ lúc nào, không chỉ trong 4 tuần.</p>' +
      '<div class="btn-row">' + diaryBtn("Mở ứng dụng Nhật ký", "btn-yellow") + (CFG.diary.allowEmbed ? '<button class="btn btn-ghost" id="embed-btn">⛶ Mở ngay trong trang</button>' : "") + "</div>" +
      '<p class="small" style="margin-top:14px;opacity:.9">Nút "Mở ứng dụng" mở nhật ký ở thẻ mới – cách ổn định nhất trên mọi điện thoại.</p></div>' +
      '<div class="card"><h3>Gợi ý câu hỏi phản tư</h3>' + C.pinwheel.map(function (b) { return '<p><span class="tag" style="background:' + b.color + ';color:#fff">' + esc(b.name) + "</span> " + esc(b.question) + "</p>"; }).join("") +
      '<p style="margin:0"><span class="tag" style="background:#1E2A2F;color:#F2B705">GIỮ TRỤC</span> Mục tiêu học tập của mình tuần này vẫn là gì?</p></div></div>' +
      '<div class="notice info" style="margin-top:24px"><b>Bảo vệ riêng tư:</b> Nội dung nhật ký được lưu trong ứng dụng riêng của nhóm (Google), có đăng nhập. Website này không đọc, không sao chép và không công khai nhật ký của học sinh. Nếu chế độ "Mở ngay trong trang" hiện khung trắng, hãy bấm "Mở trong thẻ mới" – dữ liệu không bị ảnh hưởng.</div>' +

      '<section id="journey" style="padding-top:30px"><div class="sec-head" style="margin-bottom:18px"><span class="eyebrow">Chương trình can thiệp</span><h2>Hành trình 4 tuần</h2><p class="muted">' + esc(L.programNote) + ' Học liệu gợi ý bên dưới vẫn mở tự do cho mọi người trong các không gian khác.</p></div>' +
      '<div class="tabs" id="wk-tabs"></div><div id="wk-body"></div></section>' +
      "</div></div>";
    function render() {
      $("#wk-tabs").innerHTML = C.journey.map(function (w) { return '<button class="tab ' + (w.week === cur ? "on" : "") + '" data-w="' + w.week + '" style="' + (w.week === cur ? "background:" + w.color + (w.color === "#F2B705" ? ";color:#2A1E00" : "") : "") + '">Tuần ' + w.week + "</button>"; }).join("");
      var w = C.journey.filter(function (x) { return x.week === cur; })[0];
      var light = w.color === "#F2B705";
      $("#wk-body").innerHTML =
        '<div class="week" style="background:' + w.color + ';min-height:0;margin-bottom:20px' + (light ? ";color:#2A1E00" : "") + '"><div class="wk">TUẦN ' + w.week + " · " + esc(w.competency).toUpperCase() + '</div><h2 style="margin:.2em 0;' + (light ? "" : "color:#fff") + '">' + esc(w.title) + '</h2><p style="margin:0">' + esc(w.goal) + '</p><div class="big">' + w.week + "</div></div>" +
        '<div class="week-detail"><div class="card"><h3>✅ Nhiệm vụ</h3><ol class="tasks">' + w.tasks.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol></div>" +
        '<div class="card"><h3>📦 Học liệu gợi ý</h3><div>' + (w.materials || []).map(materialLink).join("") + '</div><h3 style="margin-top:16px">📔 Phản tư cuối tuần</h3><p class="muted small">Ghi lại hành trình tuần ' + w.week + " trong ứng dụng Nhật ký phản tư.</p>" + diaryBtn("Mở Nhật ký phản tư") + "</div></div>" +
        '<div class="btn-row" style="margin-top:20px;justify-content:space-between">' + (cur > 1 ? '<button class="btn btn-ghost" data-go="' + (cur - 1) + '">← Tuần ' + (cur - 1) + "</button>" : "<span></span>") + (cur < C.journey.length ? '<button class="btn btn-primary" data-go="' + (cur + 1) + '">Tuần ' + (cur + 1) + " →</button>" : "") + "</div>";
      $$("[data-w],[data-go]").forEach(function (b) { b.onclick = function () { cur = +(b.getAttribute("data-w") || b.getAttribute("data-go")); render(); }; });
    }
    render();
    var eb = $("#embed-btn");
    if (eb) eb.onclick = function () {
      var o = document.createElement("div"); o.className = "embed-overlay";
      o.innerHTML = '<div class="embed-bar"><b>📔 Agility Journal – Nhật ký phản tư</b><a class="btn btn-yellow btn-sm" href="' + esc(CFG.diary.url) + '" target="_blank" rel="noopener">Mở trong thẻ mới ↗</a><button class="btn btn-ghost btn-sm" id="embed-close">✕ Đóng</button></div><iframe src="' + esc(CFG.diary.url) + '" title="Nhật ký phản tư" allow="clipboard-write"></iframe>';
      document.body.appendChild(o); document.body.style.overflow = "hidden";
      var close = function () { o.remove(); document.body.style.overflow = ""; };
      $("#embed-close", o).onclick = close;
      XC.cleanup = close;
    };
  };
  /* Địa chỉ cũ #/hanh-trinh vẫn dùng được: chuyển vào Agility Journal */
  XC.pages["hanh-trinh"] = function (app, params) { location.replace("#/nhat-ky?tuan=" + (params.tuan || 1)); };

  /* ---------------- TRUYỆN TRANH ---------------- */
  function comicCover(c, i) { return c.cover || XC.coverSVG(c.title, C.comicSeries.title, ["#E8702A", "#0F8B8D", "#2F6FD0", "#7A4FB5"][i % 4], { demo: true, rot: i * 20 }); }
  function comicPages(c) {
    if (c.pages && c.pages.length) return c.pages;
    var panels = c.demoPanels || [c.summary];
    return panels.map(function (t, i) { return XC.comicPageSVG(c.title.split(":")[0], i, t, panels.length); });
  }
  XC.pages["truyen"] = function (app, params) {
    app.innerHTML = modHead("truyen", "Bộ truyện <b>" + esc(C.comicSeries.title) + "</b> – " + esc(C.comicSeries.intro), "orange") +
      '<div class="page-body"><div class="wrap">' +
      (C.comics.some(function (c) { return c.demo; }) ? '<div class="notice">Các tập có nhãn <span class="demo-badge">Bản mẫu</span> đang dùng trang minh họa tạm. Quản trị viên thêm ảnh từng trang hoặc tệp PDF truyện thật theo hướng dẫn trong tệp HUONG-DAN.</div>' : "") +
      '<div class="grid g4">' + C.comics.map(function (c, i) {
        return '<div class="card hover comic-card"><div class="media-ph"><img loading="lazy" src="' + esc(comicCover(c, i)) + '" alt="Bìa ' + esc(c.title) + '"></div><span class="tag o">' + esc(c.competency) + "</span>" + demoBadge(c) + '<h3 style="margin-top:8px">' + esc(c.title) + '</h3><p class="muted small">' + esc(c.summary) + '</p><div class="btn-row"><button class="btn btn-orange btn-sm" data-read="' + i + '">📖 Đọc truyện</button>' + (c.pdf ? '<a class="btn btn-ghost btn-sm" href="' + esc(c.pdf) + '" download>⬇ PDF</a>' : "") + "</div></div>";
      }).join("") + "</div></div></div>";
    $$("[data-read]").forEach(function (b) { b.onclick = function () { openReader(C.comics[+b.getAttribute("data-read")]); }; });
    if (params.tap) { var c = C.comics.filter(function (x) { return x.id === params.tap; })[0]; if (c) openReader(c); }
  };

  function openReader(c) {
    var pages = comicPages(c), i = 0, zoom = 1, usePdf = !!(c.pdf && !(c.pages && c.pages.length));
    var r = document.createElement("div"); r.className = "reader"; r.setAttribute("role", "dialog");
    document.body.appendChild(r); document.body.style.overflow = "hidden";
    var saved = XC.store.get("comic_" + c.id, {});
    function close() { r.remove(); document.body.style.overflow = ""; document.removeEventListener("keydown", key); }
    function key(e) { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); if (e.key === "Escape") close(); }
    document.addEventListener("keydown", key);
    XC.cleanup = close;
    function go(d) { i = Math.max(0, Math.min(pages.length, i + d)); zoom = 1; draw(); }
    function draw() {
      var end = i >= pages.length;
      r.innerHTML = '<div class="reader-bar"><span class="title">' + esc(c.title) + "</span>" +
        (!end && !usePdf ? '<button class="icon-btn" data-z="-1" aria-label="Thu nhỏ">−</button><button class="icon-btn" data-z="0" aria-label="Vừa màn hình">' + Math.round(zoom * 100) + '%</button><button class="icon-btn" data-z="1" aria-label="Phóng to">+</button>' : "") +
        (c.pdf ? '<a class="icon-btn" style="display:grid;place-items:center;text-decoration:none" href="' + esc(c.pdf) + '" target="_blank" rel="noopener">PDF ↗</a>' : "") +
        '<button class="icon-btn" data-close aria-label="Đóng">✕</button></div>' +
        (usePdf && !end ? '<iframe src="' + esc(c.pdf) + '" title="' + esc(c.title) + '"></iframe>' :
          '<div class="reader-stage ' + (zoom > 1 ? "zoomed" : "") + '">' + (end ? reflectHTML() : '<img src="' + esc(pages[i]) + '" alt="Trang ' + (i + 1) + '" style="' + (zoom > 1 ? "width:" + zoom * 100 + "%" : "") + '">') + "</div>") +
        '<div class="reader-foot">' + (usePdf ? '<button class="icon-btn" data-nav="end" style="padding:0 16px">' + (end ? "← Quay lại PDF" : "Câu hỏi phản tư →") + "</button>" :
          '<button class="icon-btn" data-nav="-1" ' + (i === 0 ? "disabled" : "") + '>‹ Trước</button><span class="small">' + (end ? "Phản tư" : "Trang " + (i + 1) + " / " + pages.length) + '</span><button class="icon-btn" data-nav="1" ' + (end ? "disabled" : "") + ">" + (i === pages.length - 1 ? "Phản tư ›" : "Sau ›") + "</button>") + "</div>";
      $("[data-close]", r).onclick = close;
      $$("[data-z]", r).forEach(function (b) { b.onclick = function () { var z = +b.getAttribute("data-z"); zoom = z === 0 ? 1 : Math.max(1, Math.min(3, zoom + z * 0.5)); draw(); }; });
      $$("[data-nav]", r).forEach(function (b) { b.onclick = function () { var v = b.getAttribute("data-nav"); if (v === "end") { i = end ? 0 : pages.length; draw(); } else go(+v); }; });
      var stage = $(".reader-stage", r);
      if (stage && !end) {
        var sx = null;
        stage.addEventListener("touchstart", function (e) { if (e.touches.length === 1 && zoom === 1) sx = e.touches[0].clientX; }, { passive: true });
        stage.addEventListener("touchend", function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
        var img = $("img", stage); if (img) img.ondblclick = function () { zoom = zoom > 1 ? 1 : 2; draw(); };
      }
      var sv = $("#rf-save", r);
      if (sv) sv.onclick = function () {
        var ans = $$("textarea", r).map(function (t) { return t.value; });
        XC.store.set("comic_" + c.id, { answers: ans, at: new Date().toISOString() }); saved = { answers: ans };
        XC.toast("Đã lưu câu trả lời trên máy này");
      };
    }
    function reflectHTML() {
      return '<div class="reflect-box"><span class="eyebrow">Phản tư sau tập truyện</span><h3>' + esc(c.title) + "</h3>" +
        (c.questions || []).map(function (q, k) { return '<label class="small"><b>' + (k + 1) + ". " + esc(q) + '</b></label><textarea>' + esc((saved.answers || [])[k] || "") + "</textarea>"; }).join("") +
        '<div class="btn-row"><button class="btn btn-orange" id="rf-save">💾 Lưu trên máy này</button>' + diaryBtn("Ghi vào Nhật ký") + '</div><p class="small muted" style="margin-top:10px">Câu trả lời chỉ lưu trên thiết bị đang dùng, không gửi đi đâu.</p></div>';
    }
    draw();
  }

  /* ---------------- RẠP PHIM ---------------- */
  function filmThumb(f, i) {
    if (f.thumb) return f.thumb;
    if (XC.isYouTube(f.video) && XC.ytId(f.video)) return "https://i.ytimg.com/vi/" + XC.ytId(f.video) + "/hqdefault.jpg";
    return XC.coverSVG(f.title, "Rạp phim Xoay Chiều", ["#2F6FD0", "#0F8B8D", "#E8702A"][i % 3], { w: 800, h: 450, wrapAt: 26, demo: true });
  }
  XC.pages["phim"] = function (app, params) {
    var cur = 0;
    C.films.forEach(function (f, i) { if (f.id === params.id) cur = i; });
    app.innerHTML = modHead("phim", "Thư viện phim hoạt hình giáo dục do nhóm dự án thực hiện. Xem phim, suy ngẫm và kết nối với năng lực tương ứng.", "blue") +
      '<div class="page-body"><div class="wrap"><div class="film-layout"><div id="film-main"></div><div class="film-list" id="film-list"></div></div></div></div>';
    function render() {
      var f = C.films[cur];
      var player;
      if (!f.video) player = '<div class="player" style="background:url(' + "'" + filmThumb(f, cur) + "'" + ') center/cover"><div style="background:rgba(0,0,0,.6);padding:14px 20px;border-radius:12px;text-align:center">🎬 Phim đang được hoàn thiện<br><span class="small">Quản trị viên thêm tệp MP4 hoặc liên kết YouTube.</span></div></div>';
      else if (XC.isYouTube(f.video)) player = '<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/' + XC.ytId(f.video) + '?rel=0" title="' + esc(f.title) + '" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>';
      else player = '<div class="player"><video controls preload="metadata" playsinline poster="' + esc(f.thumb || "") + '"><source src="' + esc(f.video) + '" type="video/mp4">Trình duyệt không hỗ trợ video.</video></div>';
      $("#film-main").innerHTML = player +
        '<div class="card" style="margin-top:16px"><span class="tag b">' + esc(f.competency) + "</span>" + demoBadge(f) + (f.duration ? ' <span class="small muted">· ' + esc(f.duration) + "</span>" : "") +
        '<h2 style="margin-top:8px;font-size:1.5rem">' + esc(f.title) + '</h2><p class="muted">' + esc(f.summary) + "</p>" +
        '<h3>💭 Câu hỏi suy ngẫm</h3><ol class="tasks">' + (f.questions || []).map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("") + "</ol>" +
        '<div class="btn-row" style="margin-top:14px">' + diaryBtn("Ghi suy ngẫm vào Nhật ký") + '<a class="btn btn-ghost" href="#/challenge">🎯 Thử Challenge</a></div></div>';
      $("#film-list").innerHTML = '<h3>Danh sách tập</h3>' + C.films.map(function (x, i) {
        return '<button class="film-item ' + (i === cur ? "on" : "") + '" data-f="' + i + '"><div class="media-ph wide"><img loading="lazy" src="' + esc(filmThumb(x, i)) + '" alt=""></div><div><b style="font-size:.95rem">' + esc(x.title) + '</b><div class="small muted">' + esc(x.competency) + "</div></div></button>";
      }).join("");
      $$("[data-f]").forEach(function (b) { b.onclick = function () { cur = +b.getAttribute("data-f"); render(); window.scrollTo({ top: 0, behavior: "smooth" }); }; });
    }
    render();
  };

  /* ---------------- LỊCH & ẤN PHẨM ---------------- */
  function pubCover(p, i) {
    if (p.cover) return p.cover;
    if (p.type === "calendar") return XC.svgUri(XC.monthSVG(2027, 0, C.calendarMonths[0]));
    return XC.coverSVG(p.title, "Xoay Chiều", ["#0F8B8D", "#E8702A", "#2F6FD0", "#7A4FB5", "#D79F00"][i % 5], { w: 800, h: 600, wrapAt: 22, demo: true, rot: i * 15 });
  }
  function pubPages(p, i) {
    if (p.previews && p.previews.length) return p.previews.map(function (s) { return { src: s }; });
    if (p.type === "calendar") return C.calendarMonths.map(function (msg, m) { return { svg: XC.monthSVG(2027, m, msg) }; });
    return [{ src: pubCover(p, i) }];
  }
  XC.pages["an-pham"] = function (app) {
    app.innerHTML = modHead("an-pham", "Lịch, vở, sổ tay và các ấn phẩm Xoay Chiều đồng hành mỗi ngày: xem trước, phóng to, tải PDF và quét mã QR.", "yellow") +
      '<div class="page-body"><div class="wrap"><div class="grid g3">' + C.publications.map(function (p, i) {
        var qr = p.qr ? '<img src="' + esc(p.qr) + '" alt="QR">' : (p.pdf && /^https?:/.test(location.protocol) ? XC.qrSVG(XC.absUrl(p.pdf)) : "");
        return '<div class="card hover pub-card"><div class="media-ph" data-pv="' + i + '"><img loading="lazy" src="' + esc(pubCover(p, i)) + '" alt="' + esc(p.title) + '"></div>' + demoBadge(p) +
          '<h3 style="margin-top:6px">' + esc(p.title) + '</h3><p class="muted small">' + esc(p.desc) + "</p>" +
          '<div class="btn-row"><button class="btn btn-primary btn-sm" data-pv="' + i + '">🔍 Xem trước</button>' + (p.pdf ? '<a class="btn btn-yellow btn-sm" href="' + esc(p.pdf) + '" download>⬇ Tải PDF</a>' : '<span class="btn btn-ghost btn-sm" disabled>PDF sắp có</span>') + "</div>" +
          (qr ? '<div style="margin-top:12px;display:flex;gap:10px;align-items:center"><div class="qr-box">' + qr + '</div><span class="small muted">Quét mã để tải trên điện thoại</span></div>' : "") + "</div>";
      }).join("") + "</div></div></div>";
    $$("[data-pv]").forEach(function (b) { b.onclick = function () { var i = +b.getAttribute("data-pv"); XC.lightbox(C.publications[i].title, pubPages(C.publications[i], i)); }; });
  };

  XC.lightbox = function (title, pages) {
    var i = 0, z = false, o = document.createElement("div"); o.className = "lightbox";
    document.body.appendChild(o); document.body.style.overflow = "hidden";
    function close() { o.remove(); document.body.style.overflow = ""; document.removeEventListener("keydown", key); }
    function key(e) { if (e.key === "Escape") close(); if (e.key === "ArrowRight") { i = Math.min(pages.length - 1, i + 1); draw(); } if (e.key === "ArrowLeft") { i = Math.max(0, i - 1); draw(); } }
    document.addEventListener("keydown", key); XC.cleanup = close;
    function draw() {
      var p = pages[i];
      o.innerHTML = '<div class="reader-bar"><span class="title">' + esc(title) + '</span><button class="icon-btn" data-zz>' + (z ? "Thu nhỏ" : "Phóng to") + '</button><button class="icon-btn" data-x>✕</button></div><div class="lb-stage ' + (z ? "zoomed" : "") + '">' + (p.svg || '<img src="' + esc(p.src) + '" alt="">') + "</div>" +
        (pages.length > 1 ? '<div class="reader-foot"><button class="icon-btn" data-n="-1">‹</button><span class="small">' + (i + 1) + " / " + pages.length + '</span><button class="icon-btn" data-n="1">›</button></div>' : "");
      $("[data-x]", o).onclick = close;
      $("[data-zz]", o).onclick = function () { z = !z; draw(); };
      $$("[data-n]", o).forEach(function (b) { b.onclick = function () { i = Math.max(0, Math.min(pages.length - 1, i + +b.getAttribute("data-n"))); draw(); }; });
      var st = $(".lb-stage", o), sx = null;
      st.addEventListener("touchstart", function (e) { if (!z) sx = e.touches[0].clientX; }, { passive: true });
      st.addEventListener("touchend", function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) { i = Math.max(0, Math.min(pages.length - 1, i + (dx < 0 ? 1 : -1))); draw(); } });
      var svg = $("svg", st); if (svg) { svg.removeAttribute("width"); svg.removeAttribute("height"); svg.style.width = z ? "180%" : "min(100%, 900px)"; }
    }
    draw();
  };

  /* ---------------- GÓC GIÁO VIÊN ---------------- */
  XC.pages["giao-vien"] = function (app) {
    app.innerHTML = modHead("giao-vien", "Học liệu, sổ tay và hướng dẫn dành cho giáo viên: triển khai mô hình chong chóng lâu dài hoặc theo chương trình can thiệp 4 tuần.", "dark") +
      '<div class="page-body"><div class="wrap">' +
      '<div class="notice info">Agility Lab dùng được quanh năm: giáo viên có thể chọn từng không gian cho tiết học, hoạt động trải nghiệm hoặc sinh hoạt lớp. Kế hoạch 4 tuần bên dưới dành cho chương trình can thiệp nghiên cứu.</div>' +
      '<h2>📁 Tài liệu tải về</h2><div class="grid g3">' + C.teacherDocs.map(function (d) {
        var link = d.file === "#print-cards" ? '<button class="btn btn-primary btn-sm" data-print>🖨 In bộ thẻ</button>' : (d.file ? '<a class="btn btn-primary btn-sm" href="' + esc(d.file) + '" download>⬇ Tải về</a>' : '<span class="btn btn-ghost btn-sm" disabled>Sắp cập nhật</span>');
        return '<div class="card"><span class="tag">' + esc(d.kind) + '</span><h3 style="margin-top:8px">' + esc(d.title) + '</h3><p class="muted small">' + esc(d.desc) + "</p>" + link + "</div>";
      }).join("") + "</div>" +
      '<h2 style="margin-top:44px">🗓 Kế hoạch tổ chức 4 tuần</h2><div class="table-wrap"><table class="data"><thead><tr><th>Tuần</th><th>Thành tố</th><th>Hoạt động chính</th><th>Mục tiêu</th><th>Nhiệm vụ</th></tr></thead><tbody>' +
      C.journey.map(function (w) { return "<tr><td><b>" + w.week + "</b></td><td>" + esc(w.competency) + "</td><td>" + esc(w.title) + "</td><td>" + esc(w.goal) + "</td><td>" + w.tasks.map(esc).join("<br>• ") .replace(/^/, "• ") + "</td></tr>"; }).join("") + "</tbody></table></div>" +
      '<h2 style="margin-top:44px">📏 Rubric đánh giá sản phẩm bản 1 → bản 2 ' + (C.rubricDemo ? '<span class="demo-badge">Bản đề xuất</span>' : "") + '</h2><div class="table-wrap"><table class="data"><thead><tr><th>Tiêu chí</th><th>Mức 1</th><th>Mức 2</th><th>Mức 3</th><th>Mức 4</th></tr></thead><tbody>' +
      C.rubric.map(function (r) { return "<tr><td><b>" + esc(r.criterion) + "</b></td>" + r.levels.map(function (l) { return "<td>" + esc(l) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" +
      '<div class="notice info" style="margin-top:30px"><b>Gợi ý tổ chức:</b> Mỗi tuần dành 1 tiết hoạt động trải nghiệm + 10 phút nhật ký phản tư cuối tuần. Thẻ trạm nghị luận có thể chiếu lên máy chiếu (mục Thẻ trạm) hoặc in ra giấy. Khảo sát thực hiện 3 lần: trước, giữa/ngay sau và sau thực nghiệm.</div>' +
      "</div></div>";
    var pb = $("[data-print]"); if (pb) pb.onclick = XC.printCards;
  };
  XC.printCards = function () {
    var d = document.createElement("div"); d.className = "print-only";
    d.innerHTML = "<h2>Thẻ trạm nghị luận Xoay Chiều</h2>" + C.debateCards.map(function (c, i) {
      return '<div class="pcard"><b>THẺ ' + (i + 1) + " · " + esc(c.group) + "</b><p style='font-size:15px;font-weight:700'>" + esc(c.topic) + "</p><p><b>Gợi ý ủng hộ:</b> " + c.pro.map(esc).join("; ") + "</p><p><b>Gợi ý phản đối:</b> " + c.con.map(esc).join("; ") + "</p></div>";
    }).join("");
    document.body.appendChild(d); window.print(); setTimeout(function () { d.remove(); }, 800);
  };

  /* ---------------- LAN TỎA ---------------- */
  XC.pages["lan-toa"] = function (app) {
    var O = C.outreach;
    var fb = CFG.fanpageUrl ? '<iframe src="https://www.facebook.com/plugins/page.php?href=' + encodeURIComponent(CFG.fanpageUrl) + '&tabs=timeline&width=500&height=600&small_header=false&adapt_container_width=true" style="width:100%;max-width:500px;height:600px;border:0;border-radius:12px;background:#fff" title="Fanpage Xoay Chiều" loading="lazy" allow="encrypted-media"></iframe><div style="margin-top:10px"><a class="btn btn-blue" href="' + esc(CFG.fanpageUrl) + '" target="_blank" rel="noopener">👍 Theo dõi Fanpage</a></div>'
      : '<div class="notice">Chưa có đường dẫn Fanpage. Quản trị viên điền <b>fanpageUrl</b> trong tệp <code>data/config.js</code> (hoặc trang quản trị) để hiển thị Fanpage tại đây.</div>';
    function ph(x, i) { return x.image || XC.coverSVG(x.title, "", ["#0F8B8D", "#E8702A", "#2F6FD0"][i % 3], { w: 800, h: 450, wrapAt: 26, demo: true }); }
    app.innerHTML = pageHead("Lan tỏa Agility Lab", "Fanpage, hoạt động truyền thông, cuộc thi Tranh biện đổi phe và sản phẩm của học sinh.") +
      '<div class="page-body"><div class="wrap"><div class="grid g2" style="align-items:start"><div><h2>📣 Fanpage Xoay Chiều</h2>' + fb + "</div>" +
      '<div class="card" style="background:linear-gradient(135deg,#E8702A,#F2B705);color:#fff"><span class="eyebrow" style="color:#fff">Cuộc thi</span><h2 style="color:#fff">' + esc(O.contest.title) + "</h2><p>" + esc(O.contest.desc) + '</p><ol class="tasks">' + O.contest.rules.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + '</ol><a class="btn btn-ghost" href="#/the-tram" style="margin-top:12px">🃏 Mở thẻ trạm để luyện tập</a></div></div>' +
      '<h2 style="margin-top:44px">📸 Hoạt động</h2><div class="grid g3">' + O.activities.map(function (a, i) { return '<div class="card"><div class="media-ph wide" style="margin-bottom:10px"><img loading="lazy" src="' + esc(ph(a, i)) + '" alt=""></div>' + demoBadge(a) + "<h3>" + esc(a.title) + "</h3>" + (a.date ? '<div class="small muted">' + esc(a.date) + "</div>" : "") + '<p class="muted small">' + esc(a.desc) + "</p></div>"; }).join("") + "</div>" +
      '<h2 style="margin-top:44px">🌟 Sản phẩm học sinh</h2><div class="grid g3">' + O.studentWorks.map(function (a, i) { return '<div class="card"><div class="media-ph wide" style="margin-bottom:10px"><img loading="lazy" src="' + esc(ph(a, i + 1)) + '" alt=""></div>' + demoBadge(a) + "<h3>" + esc(a.title) + "</h3>" + (a.author ? '<div class="small muted">' + esc(a.author) + "</div>" : "") + '<p class="muted small">' + esc(a.desc) + "</p></div>"; }).join("") + "</div>" +
      '<p class="small muted" style="margin-top:20px">Chỉ đăng hình ảnh, sản phẩm khi đã có sự đồng ý của học sinh và phụ huynh. Không ghi thông tin cá nhân nhạy cảm.</p></div></div>';
  };

  /* ---------------- KHỞI ĐỘNG ---------------- */
  function netState() { document.body.classList.toggle("is-offline", !navigator.onLine); }
  document.addEventListener("DOMContentLoaded", function () {
    shell(); route(); netState();
    window.addEventListener("hashchange", route);
    window.addEventListener("online", netState); window.addEventListener("offline", netState);
    if (XC.previewOn) {
      var b = document.createElement("div"); b.className = "notice warn"; b.style.cssText = "margin:0;border-radius:0;text-align:center";
      b.innerHTML = "<b>Đang xem BẢN NHÁP trên máy này</b> (chưa đăng lên Internet). <button class='btn btn-sm btn-ghost' id='pv-off'>Tắt xem nháp</button>";
      document.body.insertBefore(b, document.body.firstChild);
      $("#pv-off").onclick = function () { XC.store.del("preview"); location.reload(); };
    }
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !XC.previewOn) navigator.serviceWorker.register("sw.js").catch(function () {});
  });
})();
