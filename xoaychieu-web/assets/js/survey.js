/* KHẢO SÁT NĂNG LỰC LINH HOẠT – Learning Agility Scale */
(function () {
  var XC = window.XC, esc = XC.esc, $ = XC.$, $$ = XC.$$;

  /* Gửi phiếu: có địa chỉ Apps Script → gửi; lỗi mạng → xếp hàng chờ gửi lại */
  XC.surveySend = function (rec) {
    var url = window.XC_CONFIG.surveyEndpoint;
    return fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(rec) });
  };
  XC.flushQueue = function () {
    var q = XC.store.get("survey_queue", []);
    if (!q.length || !navigator.onLine || !window.XC_CONFIG.surveyEndpoint) return Promise.resolve(0);
    var sent = 0;
    return q.reduce(function (p, rec) {
      return p.then(function () { return XC.surveySend(rec).then(function () { sent++; }); });
    }, Promise.resolve()).then(function () { XC.store.set("survey_queue", q.slice(sent)); return sent; })
      .catch(function () { XC.store.set("survey_queue", q.slice(sent)); return sent; });
  };
  window.addEventListener("online", function () { XC.flushQueue().then(function (n) { if (n) XC.toast("Đã gửi " + n + " phiếu đang chờ"); }); });

  /* Tạo mã học sinh theo phiếu bản 5.1: 2 chữ đầu tên mẹ + ngày sinh (2 số) + "-" + chữ đầu tên đệm (hoặc X) */
  function plain(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toUpperCase().replace(/[^A-Z]/g, ""); }
  XC.makeStudentCode = function (motherName, day, middleName) {
    var m = plain(motherName).slice(0, 2), d = parseInt(day, 10), mid = plain(middleName).slice(0, 1) || "X";
    if (m.length < 2 || !(d >= 1 && d <= 31)) return "";
    return m + (d < 10 ? "0" : "") + d + "-" + mid;
  };

  XC.pages["khao-sat"] = function (app, params) {
    var S = window.XC_SURVEY, CFG = window.XC_CONFIG;
    var official = !!S.official && S.items.every(function (it) { return (it.text || "").trim(); });
    var demo = !official;
    var storeKey = demo ? "survey_demo" : "survey_local";
    var useForm = !!CFG.surveyFormUrl;

    app.innerHTML = XC.modHead("khao-sat", "Khám phá 5 thành tố năng lực học tập linh hoạt, tham gia khảo sát nghiên cứu chính thức hoặc tự khám phá bằng 16 câu của thang đo.", "blue") +
      '<div class="page-body"><div class="wrap" style="max-width:980px" id="sv"></div></div>';
    var box = $("#sv");

    function intro() {
      var CP = (window.XC_CONTENT.competencies || []);
      var SCN = (window.XC_CHALLENGE.scenarios || []);
      var hist = XC.store.get("self_results", []);
      box.innerHTML =
        '<div class="sec-head" style="margin-bottom:16px"><span class="eyebrow">Phần 1 · Khám phá tự do</span><h2>5 thành tố năng lực học tập linh hoạt</h2><p class="muted">Đọc mô tả, tự hỏi mình đang ở đâu, rồi thử ngay một thử thách liên quan.</p></div>' +
        '<div class="comp-row" style="margin-bottom:44px">' + CP.map(function (c) {
          var sc = SCN.filter(function (x) { return x.id === c.challenge; })[0];
          var dim = S.dimensions.filter(function (d) { return d.key === c.key; })[0];
          return '<div class="comp" style="--c:' + c.color + '"><b>' + esc(c.name) + '</b><span>' + esc(c.desc) + '</span>' + (dim ? '<span class="small" style="opacity:.75">Thang đo: câu ' + dim.items.join(", ") + '</span>' : '') + (sc ? '<a class="chip-link" style="margin:8px 0 0" href="#/challenge?id=' + sc.id + '">🎯 Thử thách: ' + esc(sc.title) + '</a>' : '') + '</div>';
        }).join('') + '</div>' +

        '<div class="sec-head" style="margin-bottom:16px"><span class="eyebrow">Phần 2 · Khảo sát nghiên cứu</span><h2>Tham gia khảo sát chính thức</h2><p class="muted">Dành cho học sinh tham gia nghiên cứu, làm theo lịch và hướng dẫn của thầy cô.</p></div>' +
        (useForm ?
          '<div class="grid g2" style="align-items:start"><div class="card"><h3>① Tạo mã của bạn</h3><p class="small muted">Phiếu không ghi tên. Mã giúp ghép phiếu lần trước với lần sau mà không cần biết bạn là ai. Mã được tạo ngay trên máy bạn, website không lưu và không gửi đi.</p>' +
          '<div class="field"><label for="c-mom">Tên của mẹ (hoặc người chăm sóc chính)</label><input id="c-mom" autocomplete="off" placeholder="VD: Hoa"></div>' +
          '<div class="field"><label for="c-day">Ngày sinh của bạn (chỉ ghi ngày)</label><input id="c-day" type="number" min="1" max="31" inputmode="numeric" placeholder="VD: 7"></div>' +
          '<div class="field"><label for="c-mid">Tên đệm của bạn (để trống nếu không có)</label><input id="c-mid" autocomplete="off" placeholder="VD: Thị"></div>' +
          '<div class="code-out" id="c-out">Mã của bạn: <b>– – – – – –</b></div><p class="small muted" style="margin:8px 0 0">Lần sau, hãy tạo lại mã theo đúng cách này – mã sẽ giống hệt lần trước.</p></div>' +
          '<div class="card" style="background:linear-gradient(135deg,#2F6FD0,#0F8B8D);color:#fff"><h3 style="color:#fff">② Làm phiếu khảo sát</h3><p>Phiếu chính thức của nhóm nghiên cứu (bản 5.1), khoảng <b>15 phút</b>. Phiếu mở trên Google Form; câu trả lời được gửi thẳng về hệ thống của nhóm.</p><a class="btn btn-yellow btn-lg" href="' + esc(CFG.surveyFormUrl) + '" target="_blank" rel="noopener">📝 Mở phiếu khảo sát</a><p class="small" style="margin:14px 0 0;opacity:.9">Không có câu trả lời đúng hay sai. Kết quả không ảnh hưởng đến điểm số, hạnh kiểm.</p></div></div>'
          : researchCard()) +

        '<div class="sec-head" style="margin:48px 0 16px"><span class="eyebrow">Phần 3 · Tự khám phá</span><h2>Hồ sơ 5 thành tố của em</h2><p class="muted">Trả lời 16 câu (Phần II của phiếu) để xem hồ sơ năng lực của mình. Kết quả <b>chỉ hiện trên máy này</b>, không gửi đi và <b>không dùng trong nghiên cứu</b>.</p></div>' +
        (demo ? '<div class="demo-banner">⚠ CHẾ ĐỘ DEMO – chưa có nguyên văn phiếu chính thức.</div>' : '') +
        '<div class="card"><div class="notice small" style="margin-bottom:14px">Nếu em đang tham gia nghiên cứu, hãy làm <b>phiếu chính thức ở Phần 2</b> theo lịch của thầy cô. Không cần làm phần tự khám phá trong thời gian đo.</div>' +
        '<div class="btn-row"><button class="btn btn-primary" id="self-start">🧪 Bắt đầu tự khám phá (khoảng 3 phút)</button>' + (hist.length ? '<button class="btn btn-ghost" id="self-last">Xem kết quả gần nhất (' + esc(hist[0].date) + ')</button>' : '') + '</div>' +
        '<p class="small muted" style="margin:12px 0 0">Nguồn thang đo: ' + esc(S.source) + (S.version ? '<br>' + esc(S.version) : '') + '</p></div>' +
        (useForm ? "" : teacherBox());

      $("#self-start").onclick = function () { form({ self: true }); };
      var sl = $("#self-last"); if (sl) sl.onclick = function () { profile(hist[0].a, hist[0].date); };
      if (useForm) {
        var upd = function () { var c = XC.makeStudentCode($("#c-mom").value, $("#c-day").value, $("#c-mid").value); $("#c-out").innerHTML = "Mã của bạn: <b>" + (c ? esc(c) : "– – – – – –") + "</b>"; };
        ["#c-mom", "#c-day", "#c-mid"].forEach(function (id) { $(id).oninput = upd; });
      } else bindResearch();
    }

    /* Dự phòng khi chưa có Google Form: thu phiếu nghiên cứu ngay trên web */
    function researchCard() {
      return '<div class="card"><h3>' + esc(S.title) + '</h3><div class="notice info small"><b>Bảo vệ thông tin:</b> Không nhập họ tên. Chỉ dùng mã học sinh để ghép dữ liệu giữa các lần đo.</div>' +
        '<div class="grid g2" style="gap:12px">' +
        '<div class="field"><label for="code">Mã học sinh *</label><input id="code" autocomplete="off" placeholder="VD: HO07-T" maxlength="24"></div>' +
        '<div class="field"><label for="cls">Lớp</label><input id="cls" placeholder="VD: 10A1" maxlength="10"></div>' +
        '<div class="field"><label for="round">Lần đo *</label><select id="round">' + S.rounds.map(function (r) { return '<option value="' + r.key + '">' + esc(r.name) + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label for="group">Nhóm *</label><select id="group">' + S.groups.map(function (g) { return '<option value="' + g.key + '">' + esc(g.name) + "</option>"; }).join("") + "</select></div></div>" +
        '<label style="display:flex;gap:10px;align-items:flex-start;margin:6px 0 16px"><input type="checkbox" id="agree" style="width:20px;height:20px;margin-top:3px"> <span>Em đồng ý tham gia khảo sát và hiểu rằng dữ liệu chỉ dùng cho mục đích nghiên cứu của dự án.</span></label>' +
        '<button class="btn btn-primary" id="start">Bắt đầu làm phiếu →</button></div>';
    }
    function bindResearch() {
      var last = XC.store.get("survey_last", {});
      if (last.code) { $("#code").value = last.code; $("#cls").value = last.cls || ""; $("#group").value = last.group || "TN"; }
      if (params.lan) $("#round").value = params.lan;
      if (params.nhom) $("#group").value = params.nhom;
      $("#start").onclick = function () {
        var code = $("#code").value.trim().toUpperCase().replace(/\s+/g, "");
        if (!/^[A-Z0-9._-]{2,24}$/.test(code)) { XC.toast("Mã học sinh chỉ gồm chữ không dấu, số, dấu - hoặc _"); return; }
        if (!$("#agree").checked) { XC.toast("Vui lòng đánh dấu đồng ý tham gia"); return; }
        var meta = { code: code, cls: $("#cls").value.trim(), round: $("#round").value, group: $("#group").value };
        var dup = XC.store.get(storeKey, []).some(function (r) { return r.code === meta.code && r.round === meta.round; });
        if (dup && !confirm("Máy này đã có phiếu của mã " + code + " ở lần đo này. Vẫn làm lại?")) return;
        XC.store.set("survey_last", meta);
        form(meta);
      };
      bindTeacher();
    }

    function form(meta) {
      var ans = {};
      window.scrollTo(0, 0);
      box.innerHTML = (demo ? '<div class="demo-banner">⚠ CHẾ ĐỘ DEMO – câu hỏi giữ chỗ, không phải nội dung thang đo.</div>' : "") +
        '<div class="progress"><i id="pg"></i></div><div class="card" style="margin-top:12px">' +
        (meta.self ? '<span class="tag b">Tự khám phá · kết quả chỉ hiện trên máy này</span>' : '<p class="small muted">Mã: <b>' + esc(meta.code) + "</b> · " + esc((S.rounds.filter(function (r) { return r.key === meta.round; })[0] || {}).name) + " · " + esc((S.groups.filter(function (g) { return g.key === meta.group; })[0] || {}).name) + "</p>") +
        '<h3 style="margin-top:12px">' + esc(S.title) + "</h3>" + (S.instruction ? '<p class="muted">' + esc(S.instruction) + "</p>" : "") +
        '<p class="small" style="background:var(--cream-2);padding:8px 12px;border-radius:10px">' + S.likert.map(function (l, k) { return "<b>" + (k + 1) + "</b> = " + esc(l); }).join(" | ") + "</p>" +
        S.items.map(function (it) {
          var text = demo ? "[Câu " + it.no + " – nội dung chính thức sẽ do nhóm nghiên cứu cung cấp]" : it.text;
          return '<div class="q" id="q' + it.no + '"><div class="qt">' + it.no + ". " + esc(text) + '</div><div class="likert" role="radiogroup" aria-label="Câu ' + it.no + '">' +
            S.likert.map(function (l, k) { return '<label><input type="radio" name="i' + it.no + '" value="' + (k + 1) + '"><b>' + (k + 1) + "</b>" + esc(l) + "</label>"; }).join("") + "</div></div>";
        }).join("") +
        '<div class="btn-row" style="margin-top:20px"><button class="btn btn-primary" id="submit">' + (meta.self ? "Xem hồ sơ của em" : "Gửi phiếu") + '</button><button class="btn btn-ghost" id="cancel">Hủy</button></div></div>';
      $$("input[type=radio]", box).forEach(function (r) {
        r.onchange = function () { ans[r.name.slice(1)] = +r.value; $("#pg").style.width = (Object.keys(ans).length / S.items.length * 100) + "%"; };
      });
      $("#cancel").onclick = function () { intro(); window.scrollTo(0, 0); };
      $("#submit").onclick = function () {
        var miss = S.items.filter(function (it) { return !ans[it.no]; });
        if (miss.length) { XC.toast("Còn " + miss.length + " câu chưa trả lời (câu " + miss[0].no + ")"); $("#q" + miss[0].no).scrollIntoView({ behavior: "smooth", block: "center" }); return; }
        var a = S.items.map(function (it) { return ans[it.no]; });
        if (meta.self) {
          var date = new Date().toLocaleDateString("vi-VN");
          var h = XC.store.get("self_results", []); h.unshift({ date: date, a: a }); XC.store.set("self_results", h.slice(0, 10));
          profile(a, date); return;
        }
        var rec = { ts: new Date().toISOString(), code: meta.code, round: meta.round, group: meta.group, cls: meta.cls, mode: demo ? "demo" : "official", a: a };
        var list = XC.store.get(storeKey, []); list.push(rec); XC.store.set(storeKey, list);
        if (!demo && CFG.surveyEndpoint) {
          var q = XC.store.get("survey_queue", []); q.push(rec); XC.store.set("survey_queue", q);
          XC.flushQueue().then(function (n) { done(n ? "Phiếu đã được gửi về hệ thống của nhóm nghiên cứu." : "Chưa có mạng – phiếu đã lưu trên máy và sẽ tự gửi khi có mạng."); });
        } else done(demo ? "Phiếu DEMO đã lưu trên máy này (không gửi đi)." : "Phiếu đã lưu trên máy này. Giáo viên sẽ xuất dữ liệu để tổng hợp.");
      };
    }

    /* Hồ sơ tự khám phá – chỉ hiển thị, không gửi đi */
    function profile(a, date) {
      window.scrollTo(0, 0);
      var r = XC.scoreResponse({ a: a }, S, null), CP = window.XC_CONTENT.competencies || [], SCN = window.XC_CHALLENGE.scenarios || [];
      var ac = S.attentionCheck, acOk = ac.expected == null || a[ac.item - 1] === +ac.expected;
      var rows = S.dimensions.map(function (d) { var c = CP.filter(function (x) { return x.key === d.key; })[0] || {}; return { d: d, c: c, v: r.dims[d.key] }; });
      var max = Math.max.apply(null, rows.map(function (x) { return x.v; })), min = Math.min.apply(null, rows.map(function (x) { return x.v; }));
      var low = rows.filter(function (x) { return x.v === min; })[0], sc = low && SCN.filter(function (x) { return x.id === low.c.challenge; })[0];
      var prev = XC.store.get("self_results", [])[1];
      var pr = prev ? XC.scoreResponse({ a: prev.a }, S, null) : null;
      box.innerHTML = '<div class="card"><span class="tag b">Tự khám phá · ' + esc(date || "") + '</span><h2 style="margin-top:10px">Hồ sơ 5 thành tố của em</h2>' +
        '<p class="muted">Điểm trung bình theo thang 1–5, cho biết em <b>tự nhận</b> mình thường làm như vậy ở mức nào. Đây không phải điểm số hay chẩn đoán, và không dùng trong nghiên cứu.</p>' +
        (acOk ? "" : '<div class="notice warn small">Câu ' + ac.item + " yêu cầu chọn mức " + ac.expected + ", em đã chọn mức " + a[ac.item - 1] + ". Hãy đọc kỹ từng câu nhé – kết quả lần này có thể chưa phản ánh đúng.</div>") +
        '<div class="prof">' + rows.map(function (x) {
          var w = Math.max(0, (x.v - 1) / 4 * 100);
          var dlt = pr && pr.dims[x.d.key] != null ? x.v - pr.dims[x.d.key] : null;
          return '<div class="prof-row"><div class="prof-name"><b style="color:' + (x.c.color || "var(--teal)") + '">' + esc(x.d.name) + '</b><span class="small muted">Câu ' + x.d.items.join(", ") + '</span></div><div class="prof-bar"><i style="width:' + w + '%;background:' + (x.c.color || "var(--teal)") + '"></i></div><div class="prof-val">' + x.v.toFixed(1).replace(".", ",") + (dlt != null && Math.abs(dlt) >= 0.05 ? '<span class="small muted"> (' + (dlt > 0 ? "+" : "") + dlt.toFixed(1).replace(".", ",") + ")</span>" : "") + "</div></div>";
        }).join("") + "</div>" +
        (pr ? '<p class="small muted">Số trong ngoặc: thay đổi so với lần tự khám phá trước (' + esc(prev.date) + ").</p>" : "") +
        (max !== min ? '<div class="grid g2" style="margin-top:16px"><div class="notice ok small" style="margin:0"><b>Thế mạnh hiện tại:</b> ' + rows.filter(function (x) { return x.v === max; }).map(function (x) { return esc(x.d.name); }).join(", ") + '</div><div class="notice small" style="margin:0"><b>Có thể luyện thêm:</b> ' + esc(low.d.name) + (sc ? ' – thử ngay <a href="#/challenge?id=' + sc.id + '">' + esc(sc.title) + "</a>" : "") + "</div></div>" : "") +
        '<div class="btn-row" style="margin-top:18px"><button class="btn btn-primary" id="again">Làm lại</button>' + XC.diaryBtn("Ghi suy nghĩ vào Nhật ký", "btn-ghost") + '<button class="btn btn-ghost" id="forget">Xóa kết quả trên máy này</button><button class="btn btn-ghost" id="back">← Agility Test</button></div></div>';
      $("#again").onclick = function () { form({ self: true }); };
      $("#back").onclick = function () { intro(); window.scrollTo(0, 0); };
      $("#forget").onclick = function () { XC.store.del("self_results"); XC.toast("Đã xóa kết quả tự khám phá trên máy này"); intro(); };
    }

    function done(msg) {
      box.innerHTML = '<div class="card center"><div style="font-size:3rem">🎉</div><h2>Cảm ơn em đã hoàn thành phiếu!</h2><p class="muted">' + esc(msg) + '</p><div class="btn-row" style="justify-content:center"><button class="btn btn-primary" id="new">Phiếu mới (bạn khác)</button><a class="btn btn-ghost" href="#/">Về trang chủ</a></div></div>';
      $("#new").onclick = function () { XC.store.del("survey_last"); intro(); };
      window.scrollTo(0, 0);
    }

    function teacherBox() {
      var n = XC.store.get(storeKey, []).length, q = XC.store.get("survey_queue", []).length;
      return '<details class="card" style="margin-top:24px"><summary style="cursor:pointer;font-weight:700">👩‍🏫 Dành cho giáo viên – dữ liệu phiếu trên máy này</summary><div style="margin-top:12px">' +
        "<p class='small'>Phiếu " + (demo ? "DEMO" : "chính thức") + " lưu trên máy: <b>" + n + "</b>" + (CFG.surveyEndpoint ? " · Đang chờ gửi: <b>" + q + "</b>" : " · Chưa cấu hình địa chỉ nhận phiếu (surveyEndpoint) – phiếu chỉ lưu trên máy.") + "</p>" +
        '<div class="btn-row"><button class="btn btn-ghost btn-sm" id="exp">⬇ Xuất CSV</button>' + (q ? '<button class="btn btn-ghost btn-sm" id="flush">↻ Gửi lại phiếu chờ</button>' : "") + '<a class="btn btn-ghost btn-sm" href="#/ket-qua">📊 Xem dashboard</a><button class="btn btn-ghost btn-sm" id="wipe">🗑 Xóa dữ liệu trên máy</button></div>' +
        '<p class="small muted" style="margin-top:10px">Link nhanh cho học sinh: thêm <code>?lan=L2&nhom=TN</code> vào sau <code>#/khao-sat</code> để chọn sẵn lần đo và nhóm.</p></div></details>';
    }
    function bindTeacher() {
      $("#exp").onclick = function () {
        var list = XC.store.get(storeKey, []);
        var head = ["ts", "code", "round", "group", "cls", "mode"].concat(S.items.map(function (it) { return "q" + it.no; }));
        XC.download("khao-sat-" + (demo ? "DEMO-" : "") + new Date().toISOString().slice(0, 10) + ".csv", XC.csv([head].concat(list.map(function (r) { return [r.ts, r.code, r.round, r.group, r.cls, r.mode].concat(r.a); }))), "text/csv;charset=utf-8");
      };
      var f = $("#flush"); if (f) f.onclick = function () { XC.flushQueue().then(function (n) { XC.toast("Đã gửi " + n + " phiếu"); intro(); }); };
      $("#wipe").onclick = function () { if (confirm("Xóa toàn bộ phiếu " + (demo ? "demo" : "chính thức") + " lưu trên máy này? Hãy xuất CSV trước.")) { XC.store.del(storeKey); intro(); } };
    }
    intro();
  };
})();
