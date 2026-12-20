/* XOAY CHIỀU CHALLENGE – trò chơi tình huống */
(function () {
  var XC = window.XC, esc = XC.esc, $ = XC.$, $$ = XC.$$;

  XC.pages["challenge"] = function (app, params) {
    var G = window.XC_CHALLENGE, SC = G.scenarios;
    var prog = XC.store.get("challenge", {});
    app.innerHTML = XC.modHead("challenge", "Trò chơi và thử thách tình huống luyện 5 thành tố năng lực linh hoạt: chọn – nhận phản hồi – đón dữ kiện mới – điều chỉnh. Chơi tự do, không theo tuần.", "dark") +
      '<div class="page-body"><div class="wrap" id="ch"></div></div>';
    var box = $("#ch");

    function total() { return SC.reduce(function (s, x) { return s + ((prog[x.id] && prog[x.id].xp) || 0); }, 0); }
    function map() {
      box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:18px"><p class="muted" style="max-width:700px;margin:0">' + esc(G.intro) + '</p><span class="xp">⭐ ' + total() + " / " + SC.length * 6 + " điểm trải nghiệm</span></div>" +
        (G.demo ? '<div class="notice small">Bộ tình huống mẫu của website – nhóm có thể chỉnh sửa, bổ sung trong trang quản trị.</div>' : "") +
        '<div class="notice info small"><b>Lưu ý:</b> Điểm trải nghiệm chỉ dùng trong trò chơi để khuyến khích học sinh. <b>Không</b> phải điểm thang đo năng lực linh hoạt và không dùng trong phân tích nghiên cứu.</div>' +
        '<div class="ch-map">' + SC.map(function (s, i) {
          var p = prog[s.id];
          return '<button class="ch-node" data-s="' + i + '" style="background:' + s.color + (s.color === "#F2B705" ? ";color:#2A1E00" : "") + '">' + (p ? '<span class="done">✓ ' + p.xp + "/6</span>" : "") + '<div class="small" style="font-weight:800;opacity:.9">' + esc(s.competency).toUpperCase() + '</div><h3 style="margin:.3em 0;color:inherit">' + esc(s.title) + '</h3><div class="small">' + (p ? "Chơi lại →" : "Bắt đầu →") + "</div></button>";
        }).join("") + "</div>" +
        (Object.keys(prog).length ? '<div class="btn-row" style="margin-top:20px"><button class="btn btn-ghost btn-sm" id="reset">↺ Chơi lại từ đầu</button></div>' : "") +
        (Object.keys(prog).length === SC.length ? '<div class="card center" style="margin-top:20px"><h2>🏆 Hoàn thành Xoay Chiều Challenge!</h2><p class="muted">Hãy ghi lại tình huống em thấy khó nhất vào nhật ký phản tư.</p>' + XC.diaryBtn() + "</div>" : "");
      $$("[data-s]").forEach(function (b) { b.onclick = function () { play(SC[+b.getAttribute("data-s")]); }; });
      var r = $("#reset"); if (r) r.onclick = function () { if (confirm("Xóa tiến trình trò chơi trên máy này?")) { prog = {}; XC.store.del("challenge"); map(); } };
    }

    function play(s) {
      var st = { c1: null, c2: null };
      window.scrollTo(0, 0);
      function render() {
        var light = s.color === "#F2B705";
        var h = '<button class="btn btn-ghost btn-sm" id="back">← Bản đồ tình huống</button>' +
          '<div class="card" style="margin-top:16px;border-top:6px solid ' + s.color + '"><span class="tag" style="background:' + s.color + ";color:" + (light ? "#2A1E00" : "#fff") + '">' + esc(s.competency) + '</span><h2 style="margin-top:10px">' + esc(s.title) + '</h2><p style="font-size:1.05rem">' + esc(s.situation) + "</p>" +
          "<h3>Em sẽ làm gì?</h3>" + choices(s.choices, st.c1, "c1");
        if (st.c1 != null) {
          var f = s.choices[st.c1];
          h += fb(f) + '<div class="newinfo">🔔 ' + esc(s.newInfo) + '</div><h3>Với dữ kiện mới, em điều chỉnh phương án thế nào?</h3>' + choices(s.choices2, st.c2, "c2");
        }
        if (st.c2 != null) {
          var f2 = s.choices2[st.c2], xp = s.choices[st.c1].points + f2.points;
          h += fb(f2) + '<div class="card" style="background:var(--cream-2);box-shadow:none;margin-top:10px"><span class="xp">⭐ +' + xp + ' điểm trải nghiệm</span><h3 style="margin-top:12px">🪞 Phản tư</h3><p>' + esc(s.reflect) + '</p><textarea id="rf" style="width:100%;min-height:70px;border:1.5px solid var(--line);border-radius:10px;padding:10px;font:inherit">' + esc((prog[s.id] && prog[s.id].reflect) || "") + '</textarea><div class="btn-row" style="margin-top:10px"><button class="btn btn-primary" id="done">Lưu & về bản đồ</button><button class="btn btn-ghost" id="retry">↺ Chơi lại tình huống</button></div></div>';
        }
        h += "</div>";
        box.innerHTML = h;
        $("#back").onclick = map;
        $$("[data-c1]").forEach(function (b) { b.onclick = function () { if (st.c1 == null) { st.c1 = +b.getAttribute("data-c1"); render(); } }; });
        $$("[data-c2]").forEach(function (b) { b.onclick = function () { if (st.c2 == null) { st.c2 = +b.getAttribute("data-c2"); render(); setTimeout(function () { var d = $("#done"); if (d) d.scrollIntoView({ behavior: "smooth", block: "center" }); }, 50); } }; });
        var d = $("#done"); if (d) d.onclick = function () {
          prog[s.id] = { xp: s.choices[st.c1].points + s.choices2[st.c2].points, reflect: $("#rf").value, at: Date.now() };
          XC.store.set("challenge", prog); XC.toast("Đã lưu tiến trình"); map(); window.scrollTo(0, 0);
        };
        var rt = $("#retry"); if (rt) rt.onclick = function () { st = { c1: null, c2: null }; render(); };
      }
      render();
    }
    function choices(list, picked, key) {
      return list.map(function (c, i) {
        return '<button class="choice ' + (picked === i ? "picked" : "") + '" data-' + key + '="' + i + '" ' + (picked != null ? "disabled" : "") + ">" + String.fromCharCode(65 + i) + ". " + esc(c.text) + "</button>";
      }).join("");
    }
    function fb(f) {
      var cls = f.points >= 3 ? "good" : f.points >= 1 ? "mid" : "low";
      var icon = f.points >= 3 ? "🌟" : f.points >= 1 ? "💡" : "🔁";
      return '<div class="feedback ' + cls + '"><b>' + icon + " Phản hồi (+" + f.points + "):</b> " + esc(f.feedback) + "</div>";
    }

    var target = SC.filter(function (x) { return x.id === params.id; })[0];
    if (target) play(target); else map();
  };
})();
