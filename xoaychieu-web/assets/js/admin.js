/* TRANG QUẢN TRỊ – trình sửa nội dung dạng biểu mẫu */
(function () {
  var XC = window.XC, esc = XC.esc, $ = XC.$;
  var SETS = {
    config: { name: "Cấu hình chung", global: "XC_CONFIG", file: "config.js" },
    content: { name: "Nội dung website", global: "XC_CONTENT", file: "content.js" },
    challenge: { name: "Xoay Chiều Challenge", global: "XC_CHALLENGE", file: "challenge-cu.js" },
    survey: { name: "Phiếu khảo sát", global: "XC_SURVEY", file: "survey.js" },
    results: { name: "Kết quả nghiên cứu", global: "XC_RESULTS", file: "results.js" }
  };
  var SUB = {
    content: [["lab", "Định vị Agility Lab"], ["modules", "9 phân hệ"], ["tour", "Lộ trình Trải nghiệm ngay"], ["competencies", "5 thành tố"], ["home", "Trang chủ"], ["pinwheel", "Mô hình chong chóng"], ["axis", "Tâm chong chóng"], ["journey", "Hành trình 4 tuần"], ["comicSeries", "Bộ truyện"], ["comics", "Các tập truyện"], ["films", "Rạp phim"], ["debateCards", "Thẻ trạm"], ["debateCardsDemo", "Nhãn bộ thẻ mẫu"], ["debateReflection", "Câu hỏi phản tư tranh biện"], ["calendarMonths", "Thông điệp lịch 2027"], ["publications", "Ấn phẩm"], ["teacherDocs", "Tài liệu giáo viên"], ["rubric", "Rubric"], ["rubricDemo", "Nhãn rubric đề xuất"], ["outreach", "Lan tỏa"]]
  };
  var LABEL = {
    siteName: "Tên website", slogan: "Khẩu hiệu", message: "Thông điệp", place: "Địa phương", year: "Năm học", diary: "Ứng dụng nhật ký", url: "Đường dẫn", allowEmbed: "Cho phép mở trong trang",
    fanpageUrl: "Đường dẫn Fanpage Facebook", surveyFormUrl: "Link Google Form khảo sát (link gửi học sinh – KHÔNG dán link chỉnh sửa)", surveyEndpoint: "Địa chỉ nhận phiếu khảo sát (Apps Script – dự phòng)", contact: "Liên hệ công khai", team: "Nhóm thực hiện", school: "Trường",
    problem: "Vấn đề nghiên cứu", question: "Câu hỏi nghiên cứu", goals: "Mục tiêu (mỗi dòng một mục tiêu)", key: "Mã", name: "Tên", color: "Màu (mã hex)", desc: "Mô tả", demo: "Là nội dung mẫu (bỏ chọn khi đã là sản phẩm thật)",
    week: "Tuần", competency: "Thành tố năng lực", title: "Tiêu đề", goal: "Mục tiêu", tasks: "Nhiệm vụ (mỗi dòng một nhiệm vụ)", materials: "Học liệu liên quan (vd: truyen:tap-1, phim:phim-1, challenge:tu-duy, the-tram)",
    intro: "Giới thiệu", id: "Mã định danh (không dấu, không trùng)", summary: "Tóm tắt", cover: "Ảnh bìa", pdf: "Tệp PDF", pages: "Ảnh từng trang (mỗi dòng một ảnh)", demoPanels: "Lời thoại trang minh họa tạm", questions: "Câu hỏi phản tư (mỗi dòng một câu)",
    duration: "Thời lượng", video: "Video (MP4 trong media/phim/ hoặc liên kết YouTube)", thumb: "Ảnh đại diện", group: "Nhóm", topic: "Chủ đề / nhận định", pro: "Gợi ý phía ỦNG HỘ (mỗi dòng một ý)", con: "Gợi ý phía PHẢN ĐỐI (mỗi dòng một ý)",
    type: "Loại (calendar / book / item / cards)", previews: "Ảnh xem trước (mỗi dòng một ảnh)", qr: "Ảnh mã QR (để trống = tự tạo)", kind: "Loại tài liệu", file: "Tệp tải về", criterion: "Tiêu chí", levels: "Các mức (mỗi dòng một mức)",
    activities: "Hoạt động", date: "Thời gian", image: "Ảnh", contest: "Cuộc thi", rules: "Thể lệ (mỗi dòng một ý)", studentWorks: "Sản phẩm học sinh", author: "Tác giả (chỉ ghi khi được đồng ý)",
    scenarios: "Các tình huống", situation: "Tình huống", choices: "Lựa chọn ban đầu", choices2: "Lựa chọn sau dữ kiện mới", text: "Nội dung", points: "Điểm trải nghiệm (0–3)", feedback: "Phản hồi", newInfo: "Dữ kiện mới", reflect: "Câu hỏi phản tư",
    version: "Phiên bản phiếu", official: "Đã có nguyên văn chính thức (chỉ chọn khi đã dán đủ 16 câu)", source: "Nguồn", instruction: "Lời dẫn phiếu", likert: "Nhãn thang Likert (5 dòng)", items: "Các câu hỏi", no: "Số câu", dimensions: "Thành tố & câu tính điểm",
    attentionCheck: "Câu kiểm tra chú ý", item: "Câu số", expected: "Đáp án đúng (1–5, để trống nếu chưa có)", reverseItems: "Câu tính điểm đảo (mỗi dòng một số)", rounds: "Các lần đo", groups: "Các nhóm",
    hasRealData: "Đã có số liệu thật", responses: "Các phiếu", assigned: "Số HS được giao", completed: "Số HS hoàn thành", evidence: "Minh chứng định tính", code: "Mã học sinh", round: "Lần đo",
    debateCardsDemo: "Bộ thẻ là bản mẫu", identity: "Định danh", en: "Tên tiếng Anh", vi: "Tên tiếng Việt", short: "Tên ngắn trên menu", icon: "Biểu tượng", route: "Địa chỉ trang (không đổi)", blade: "Cánh chong chóng liên quan", programNote: "Ghi chú phân biệt chương trình 4 tuần", tip: "Lời hướng dẫn", challenge: "Mã thử thách liên quan", ecosystem: "Hệ sinh thái Agility Lab (chỉ số riêng, không lấy từ nghiên cứu 4 tuần)", value: "Giá trị", note: "Ghi chú / nguồn", rubricDemo: "Rubric là bản đề xuất"
  };
  var PATHKEY = /^(cover|pdf|video|thumb|image|file|qr)$/;
  var PATHFOLDER = { cover: "truyen", pdf: "an-pham", video: "phim", thumb: "phim", image: "hoat-dong", file: "tai-lieu", qr: "an-pham", pages: "truyen", previews: "an-pham" };

  var data = {}, cur = "config", curSub = null;
  Object.keys(SETS).forEach(function (k) {
    var d = XC.store.get("draft_" + k, null);
    data[k] = d || JSON.parse(JSON.stringify(window[SETS[k].global]));
  });
  var henOverview = null;

  function xkPill(label, tone, title) {
    return '<span class="xk-pill xk-pill--' + tone + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + esc(label) + '</span>';
  }

  function xkStat(code, label, value, note, tone) {
    return '<article class="xk-stat xk-stat--' + tone + '">' +
      '<div class="xk-stat-head"><span class="xk-stat-code">' + code + '</span><span class="xk-stat-label">' + esc(label) + '</span></div>' +
      '<p class="xk-stat-value">' + esc(String(value)) + '</p>' +
      '<p class="xk-stat-note">' + esc(note) + '</p>' +
      '</article>';
  }

  /* Các chỉ số chỉ đọc từ dữ liệu đang có; không sửa CSV, bản nháp hay luồng gửi phiếu. */
  function refreshOverview() {
    var S = window.XC_SURVEY || {};
    var CFG = window.XC_CONFIG || {};
    var R = data.results || {};
    var list = Array.isArray(R.responses) ? R.responses : [];
    var expected = S.attentionCheck ? S.attentionCheck.expected : null;
    var valid = 0;
    if (typeof XC.scoreResponse === "function") {
      list.forEach(function (r) {
        try { if (XC.scoreResponse(r, S, expected).valid) valid++; } catch (e) {}
      });
    } else {
      valid = list.length;
    }
    var local = XC.store.get("survey_local", []);
    var queue = XC.store.get("survey_queue", []);
    local = Array.isArray(local) ? local : [];
    queue = Array.isArray(queue) ? queue : [];
    var pct = list.length ? Math.round(valid / list.length * 100) : null;

    var stats = $("#admStats");
    if (stats) stats.innerHTML =
      xkStat("01", "PHIẾU CHÍNH THỨC", list.length, "Trong Kết quả nghiên cứu", "cyan") +
      xkStat("02", "HỢP LỆ", valid, pct == null ? "Chưa có phiếu để chấm" : pct + "% theo câu kiểm tra chú ý", "emerald") +
      xkStat("03", "TRÊN MÁY NÀY", local.length, "Phiếu Survey v5.1 lưu cục bộ", "violet") +
      xkStat("04", "CHỜ GỬI SHEET", queue.length, CFG.surveyEndpoint ? "Hàng đợi Apps Script" : "Chưa cấu hình endpoint", "amber");

    var pills = [];
    var ver = /5\.1/.test(String(S.version || "")) ? "SURVEY v5.1" : (S.official ? "SURVEY OFFICIAL" : "SURVEY DEMO");
    pills.push(xkPill(ver, S.official ? "cyan" : "amber", S.version || ""));
    if (CFG.surveyFormUrl) pills.push(xkPill("FORM LINKED", "emerald", CFG.surveyFormUrl));
    if (CFG.surveyEndpoint) pills.push(xkPill("APPS SCRIPT", "cyan", CFG.surveyEndpoint));
    if (!CFG.surveyFormUrl && !CFG.surveyEndpoint) pills.push(xkPill("LOCAL MODE", "violet", "Chưa gắn Google Form hay Apps Script; phiếu chỉ lưu trên máy."));
    var drafts = Object.keys(SETS).filter(function (k) { return XC.store.get("draft_" + k, null) !== null; });
    pills.push(drafts.length ? xkPill("LOCAL DRAFT " + drafts.length, "amber", "Các mục có bản nháp: " + drafts.map(function (k) { return SETS[k].name; }).join(", ")) : xkPill("FILES CLEAN", "slate", "Không có bản nháp nào trên máy này."));
    pills.push(xkPill("ANONYMOUS LOG", "violet", "Không lưu họ tên học sinh; chỉ dùng mã."));
    var pillBox = $("#admPills");
    if (pillBox) pillBox.innerHTML = pills.join("");

    var csv = $("#admCsv");
    if (csv) csv.disabled = list.length === 0;
  }

  function nav() {
    $("#snav").innerHTML = Object.keys(SETS).map(function (k) {
      var h = '<button data-k="' + k + '" class="' + (k === cur && !curSub ? "on" : "") + '">' + SETS[k].name + (XC.store.get("draft_" + k, null) ? " •" : "") + "</button>";
      if (SUB[k] && k === cur) h += SUB[k].map(function (s) { return '<button class="sub ' + (curSub === s[0] ? "on" : "") + '" data-k="' + k + '" data-s="' + s[0] + '">' + s[1] + "</button>"; }).join("");
      return h;
    }).join("");
    Array.prototype.forEach.call(document.querySelectorAll("#snav button"), function (b) {
      b.onclick = function () { cur = b.getAttribute("data-k"); curSub = b.getAttribute("data-s") || (SUB[cur] ? SUB[cur][0][0] : null); nav(); edit(); window.scrollTo(0, 0); };
    });
    refreshOverview();
  }

  function edit() {
    var ed = $("#ed"); ed.innerHTML = "";
    var h = document.createElement("h2"); h.textContent = SETS[cur].name + (curSub ? " › " + SUB[cur].filter(function (s) { return s[0] === curSub; })[0][1] : ""); ed.appendChild(h);
    if (cur === "survey") ed.insertAdjacentHTML("beforeend", '<div class="notice warn small">Chỉ dán <b>nguyên văn</b> bản chuyển ngữ đã được nhóm thông qua. Không tự soạn câu hỏi. Không thay đổi cấu trúc tính điểm nếu chưa thống nhất với nhóm nghiên cứu.</div>');
    if (cur === "results") ed.insertAdjacentHTML("beforeend", '<div class="notice small">Chỉ nhập <b>số liệu thật</b>. Cách nhanh: xuất CSV từ Google Sheet (cột code, round, group, cls, q1…q16) → bấm nút dưới đây.<div class="btn-row" style="margin-top:8px"><label class="btn btn-primary btn-sm" style="cursor:pointer">📂 Nhập CSV vào “Các phiếu”<input type="file" id="rcsv" accept=".csv" class="sr"></label></div></div>');
    if (cur === "content" && curSub) {
      ed.appendChild(node(data.content[curSub], [curSub], curSub));
    } else ed.appendChild(node(data[cur], [], null));
    var rc = $("#rcsv"); if (rc) rc.onchange = function () {
      var f = this.files[0], rd = new FileReader();
      rd.onload = function () { try { var r = XC.csvToResponses(rd.result); data.results.responses = r; data.results.hasRealData = r.length > 0; dirty(); edit(); XC.toast("Đã nhập " + r.length + " phiếu"); } catch (e) { alert(e.message); } };
      rd.readAsText(f, "utf-8");
    };
  }

  function getAt(path) { var o = data[cur]; path.forEach(function (p) { o = o[p]; }); return o; }
  function setAt(path, v) { var o = data[cur]; for (var i = 0; i < path.length - 1; i++) o = o[path[i]]; o[path[path.length - 1]] = v; dirty(); }
  function dirty() {
    $("#status").textContent = "Có thay đổi chưa lưu nháp.";
    if (henOverview) clearTimeout(henOverview);
    henOverview = setTimeout(refreshOverview, 180);
  }
  function lab(k) { return LABEL[k] || k; }

  function blank(v) {
    if (Array.isArray(v)) return [];
    if (v && typeof v === "object") { var o = {}; Object.keys(v).forEach(function (k) { o[k] = blank(v[k]); }); return o; }
    if (typeof v === "string") return ""; if (typeof v === "number") return 0; return v;
  }

  function node(v, path, key) {
    if (Array.isArray(v)) {
      var objs = v.length && typeof v[0] === "object" && v[0] !== null;
      if (!objs) return primArray(v, path, key);
      if (v.length > 40) {
        var w = document.createElement("div"); w.className = "f";
        w.innerHTML = "<label>" + esc(lab(key)) + "</label><p class='small muted'>" + v.length + " mục – quá nhiều để sửa bằng biểu mẫu. Dùng chức năng nhập CSV ở trên.</p>";
        return w;
      }
      var fs = document.createElement("fieldset"); fs.innerHTML = "<legend>" + esc(lab(key)) + " (" + v.length + ")</legend>";
      v.forEach(function (it, i) {
        var d = document.createElement("details"); d.className = "item";
        var t = it.title || it.topic || it.name || it.criterion || it.text || it.code || ("Mục " + (i + 1));
        d.innerHTML = '<summary><span class="t">' + (i + 1) + ". " + esc(String(t).slice(0, 80)) + '</span><button class="mini" data-a="up">↑</button><button class="mini" data-a="down">↓</button><button class="mini" data-a="dup">⧉</button><button class="mini" data-a="del">✕</button></summary>';
        var inner = document.createElement("div");
        Object.keys(it).forEach(function (k) { inner.appendChild(node(it[k], path.concat([i, k]), k)); });
        d.appendChild(inner); fs.appendChild(d);
        d.querySelectorAll("summary .mini").forEach(function (b) {
          b.onclick = function (e) {
            e.preventDefault(); var a = b.getAttribute("data-a"), arr = getAt(path);
            if (a === "del") { if (!confirm("Xóa mục này?")) return; arr.splice(i, 1); }
            if (a === "up" && i > 0) arr.splice(i - 1, 0, arr.splice(i, 1)[0]);
            if (a === "down" && i < arr.length - 1) arr.splice(i + 1, 0, arr.splice(i, 1)[0]);
            if (a === "dup") arr.splice(i + 1, 0, JSON.parse(JSON.stringify(arr[i])));
            dirty(); edit();
          };
        });
      });
      var add = document.createElement("button"); add.className = "btn btn-ghost btn-sm"; add.textContent = "+ Thêm mục";
      add.onclick = function () { var arr = getAt(path); arr.push(blank(arr[0] || {})); dirty(); edit(); };
      fs.appendChild(add);
      return fs;
    }
    if (v && typeof v === "object") {
      var f2 = document.createElement("fieldset"); if (key) f2.innerHTML = "<legend>" + esc(lab(key)) + "</legend>";
      Object.keys(v).forEach(function (k) { f2.appendChild(node(v[k], path.concat([k]), k)); });
      return f2;
    }
    var w2 = document.createElement("div"); w2.className = "f";
    if (typeof v === "boolean") {
      w2.innerHTML = '<label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" ' + (v ? "checked" : "") + "> " + esc(lab(key)) + "</label>";
      w2.querySelector("input").onchange = function () { setAt(path, this.checked); };
      return w2;
    }
    if (typeof v === "number" || v === null) {
      w2.innerHTML = "<label>" + esc(lab(key)) + '</label><input type="number" value="' + (v == null ? "" : v) + '">';
      w2.querySelector("input").oninput = function () { setAt(path, this.value === "" ? null : +this.value); };
      return w2;
    }
    var long = String(v).length > 70 || /desc|summary|problem|question|situation|feedback|intro|text|instruction|topic|reflect|goal/.test(key || "");
    var isPath = PATHKEY.test(key || "");
    w2.innerHTML = "<label>" + esc(lab(key)) + "</label>" + (isPath ? '<div class="path-row"><input type="text"><label class="btn btn-ghost btn-sm" style="cursor:pointer;white-space:nowrap">📁 Chọn tệp<input type="file" class="sr"></label></div><div class="hint">Chép tệp vào thư mục media/' + (PATHFOLDER[key] || "") + '/ rồi ghi đường dẫn, hoặc dán liên kết https://</div>' : (long ? "<textarea></textarea>" : '<input type="text">'));
    var inp = w2.querySelector("textarea, input[type=text]"); inp.value = v;
    inp.oninput = function () { setAt(path, inp.value); };
    var fp = w2.querySelector("input[type=file]");
    if (fp) fp.onchange = function () { if (this.files[0]) { inp.value = "media/" + (PATHFOLDER[key] || "") + "/" + this.files[0].name; setAt(path, inp.value); XC.toast("Nhớ chép tệp " + this.files[0].name + " vào thư mục media/" + (PATHFOLDER[key] || "")); } };
    return w2;
  }

  function primArray(v, path, key) {
    var w = document.createElement("div"); w.className = "f";
    var nums = v.length ? typeof v[0] === "number" : /items|reverseItems/.test(key || "");
    var isPaths = /pages|previews/.test(key || "");
    w.innerHTML = "<label>" + esc(lab(key)) + "</label><textarea rows='" + Math.max(3, Math.min(12, v.length + 1)) + "'></textarea>" + (isPaths ? '<label class="btn btn-ghost btn-sm" style="cursor:pointer;margin-top:6px">📁 Chọn nhiều tệp<input type="file" multiple class="sr"></label><div class="hint">Mỗi dòng một ảnh, theo thứ tự trang. Chép ảnh vào media/' + PATHFOLDER[key] + "/</div>" : '<div class="hint">Mỗi dòng một mục.</div>');
    var ta = w.querySelector("textarea"); ta.value = v.join("\n");
    ta.oninput = function () {
      var arr = ta.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
      if (nums) arr = arr.map(Number).filter(function (n) { return !isNaN(n); });
      setAt(path, arr);
    };
    var fp = w.querySelector("input[type=file]");
    if (fp) fp.onchange = function () {
      var names = Array.prototype.map.call(this.files, function (f) { return f.name; }).sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); });
      ta.value = names.map(function (n) { return "media/" + PATHFOLDER[key] + "/" + n; }).join("\n"); ta.oninput();
    };
    return w;
  }

  function fileText(k) {
    return "/* " + SETS[k].name.toUpperCase() + " – tạo từ trang quản trị Xoay Chiều ngày " + new Date().toLocaleString("vi-VN") + " */\nwindow." + SETS[k].global + " = " + JSON.stringify(data[k], null, 2) + ";\n";
  }
  $("#save").onclick = function () { XC.store.set("draft_" + cur, data[cur]); $("#status").textContent = "Đã lưu nháp “" + SETS[cur].name + "” trên máy này."; nav(); };
  $("#preview").onclick = function () { XC.store.set("draft_" + cur, data[cur]); XC.store.set("preview", 1); localStorage.setItem("xc_preview", "1"); window.open("app.html", "_blank"); nav(); };
  $("#dl").onclick = function () { XC.download(SETS[cur].file, fileText(cur), "text/javascript;charset=utf-8"); $("#status").innerHTML = "Đã tải <b>" + SETS[cur].file + "</b>. Thay tệp này vào thư mục <code>data/</code> rồi đăng lại website."; };
  $("#admCsv").onclick = function () {
    var S = window.XC_SURVEY || {};
    var items = Array.isArray(S.items) ? S.items : [];
    var list = Array.isArray(data.results && data.results.responses) ? data.results.responses : [];
    if (!list.length) return;
    var head = ["code", "round", "group", "cls"].concat(items.map(function (it) { return "q" + it.no; }));
    var rows = list.map(function (r) {
      var a = Array.isArray(r.a) ? r.a : [];
      return [r.code, r.round, r.group, r.cls].concat(items.map(function (it, i) { return a[i] == null ? "" : a[i]; }));
    });
    XC.download("phieu-khao-sat-admin-" + new Date().toISOString().slice(0, 10) + ".csv", XC.csv([head].concat(rows)), "text/csv;charset=utf-8");
    $("#status").textContent = "Đã xuất CSV " + list.length + " phiếu đang có trong Kết quả nghiên cứu.";
  };
  $("#revert").onclick = function () {
    if (!confirm("Bỏ bản nháp “" + SETS[cur].name + "” và quay về nội dung trong tệp gốc?")) return;
    XC.store.del("draft_" + cur); data[cur] = JSON.parse(JSON.stringify(window[SETS[cur].global]));
    if (!Object.keys(SETS).some(function (k) { return XC.store.get("draft_" + k, null); })) localStorage.removeItem("xc_preview");
    nav(); edit(); $("#status").textContent = "Đã quay về tệp gốc.";
  };
  $("#brand-logo").innerHTML = XC.logoSVG();
  nav(); edit();
})();
