/* THẺ TRẠM NGHỊ LUẬN */
(function () {
  var XC = window.XC, esc = XC.esc, $ = XC.$, $$ = XC.$$;

  function beep() {
    try {
      var A = window.AudioContext || window.webkitAudioContext, ctx = new A();
      [0, 0.25, 0.5].forEach(function (t) {
        var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.22);
      });
    } catch (e) {}
  }

  XC.pages["the-tram"] = function (app) {
    var C = window.XC_CONTENT, cards = C.debateCards;
    var groups = ["Tất cả"].concat(cards.map(function (c) { return c.group; }).filter(function (g, i, a) { return a.indexOf(g) === i; }));
    var S = { filter: "Tất cả", used: [], card: null, flipped: false, roles: ["pro", "con"], teams: ["Đội A", "Đội B"], round: 1, step: 0, dur: 180, left: 180, running: false, t: null };

    app.innerHTML = XC.modHead("the-tram", "Bốc thăm chủ đề – lật thẻ – nhận vai – tranh biện – <b>đổi phe</b> – xây dựng lập luận đối lập – phản tư.", "yellow") +
      '<div class="page-body"><div class="wrap">' +
      (C.debateCardsDemo ? '<div class="notice">Đây là <b>bộ thẻ mẫu</b> để trình diễn. Quản trị viên thay bằng bộ thẻ chính thức của dự án trong trang quản trị (mục Thẻ trạm).</div>' : "") +
      '<div class="steps" id="steps"></div><div class="station"><div>' +
      '<div class="filters"><div class="field"><label for="grp">Nhóm chủ đề</label><select id="grp">' + groups.map(function (g) { return "<option>" + esc(g) + "</option>"; }).join("") + '</select></div><button class="btn btn-primary" id="draw">🎲 Bốc thăm chủ đề</button></div>' +
      '<div class="flip" id="flip" tabindex="0" role="button" aria-label="Lật thẻ"><div class="flip-in"><div class="flip-face flip-front">' + XC.logoSVG().replace("<svg", '<svg style="width:110px;height:110px"') + '<h3 style="color:#fff;margin-top:14px">THẺ TRẠM NGHỊ LUẬN</h3><p class="small" style="margin:0">Bấm "Bốc thăm" rồi chạm để lật thẻ</p></div><div class="flip-face flip-back" id="back"></div></div></div>' +
      '<p class="small muted center" style="margin-top:10px" id="deck-info"></p></div>' +
      '<div id="panel"></div></div>' +
      '<div class="card" style="margin-top:30px"><h3>🗂 Phiếu tranh biện đã lưu trên máy này</h3><div id="saved"></div></div>' +
      "</div></div>";

    var STEPS = ["1. Bốc thăm", "2. Lật thẻ", "3. Phân vai", "4. Tranh biện", "5. Đổi phe", "6. Lập luận đối lập", "7. Phản tư"];
    function steps() { $("#steps").innerHTML = STEPS.map(function (s, i) { return '<span class="' + (i === S.step ? "on" : "") + '">' + s + "</span>"; }).join(""); }
    function pool() { return cards.filter(function (c) { return S.filter === "Tất cả" || c.group === S.filter; }); }
    function deckInfo() { var p = pool(); $("#deck-info").textContent = "Bộ thẻ: " + p.length + " thẻ · đã bốc " + S.used.filter(function (id) { return p.some(function (c) { return c.id === id; }); }).length; }

    function draw() {
      var p = pool().filter(function (c) { return S.used.indexOf(c.id) < 0; });
      if (!p.length) { S.used = []; p = pool(); XC.toast("Đã bốc hết – xáo lại bộ thẻ"); }
      stopTimer();
      var fl = $("#flip"); fl.classList.remove("flipped"); fl.classList.add("shuffle");
      setTimeout(function () {
        fl.classList.remove("shuffle");
        S.card = p[Math.floor(Math.random() * p.length)]; S.used.push(S.card.id);
        S.roles = Math.random() < 0.5 ? ["pro", "con"] : ["con", "pro"]; S.round = 1; S.left = S.dur; S.step = 1;
        $("#back").innerHTML = '<span class="tag y">' + esc(S.card.group) + '</span><div class="topic" style="margin-top:12px">' + esc(S.card.topic) + '</div><p class="small muted" style="margin-top:12px">Chạm lại để úp thẻ</p>';
        steps(); deckInfo(); panel();
      }, 520);
    }
    function flip() { if (!S.card) { draw(); return; } $("#flip").classList.toggle("flipped"); if (S.step < 2) { S.step = 2; steps(); panel(); } }

    function fmt(s) { return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
    function tick() {
      S.left--; updTimer();
      if (S.left <= 0) { stopTimer(); beep(); XC.toast(S.round === 1 ? "Hết giờ! Chuẩn bị ĐỔI PHE" : "Hết giờ hiệp 2!"); }
    }
    function startTimer() { if (S.running || S.left <= 0) return; S.running = true; S.t = setInterval(tick, 1000); if (S.step < 3) S.step = 3; if (S.round === 2) S.step = 4; steps(); updTimer(); }
    function stopTimer() { S.running = false; clearInterval(S.t); updTimer(); }
    function updTimer() {
      var el = $("#timer"); if (!el) return;
      el.textContent = fmt(Math.max(0, S.left)); el.classList.toggle("low", S.left <= 15 && S.left > 0);
      $("#ring").style.width = (S.left / S.dur * 100) + "%";
      var sb = $("#t-start"); if (sb) sb.textContent = S.running ? "⏸ Tạm dừng" : "▶ Bắt đầu";
    }

    function sideHTML(teamIdx) {
      var role = S.roles[teamIdx], c = S.card;
      return '<div class="side ' + role + '"><div class="small" style="opacity:.9;font-weight:800">' + (role === "pro" ? "👍 ỦNG HỘ" : "✋ PHẢN ĐỐI") + '</div><input value="' + esc(S.teams[teamIdx]) + '" data-team="' + teamIdx + '" aria-label="Tên đội"><ul>' + (role === "pro" ? c.pro : c.con).map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") + "</ul></div>";
    }

    function panel() {
      var P = $("#panel");
      if (!S.card) { P.innerHTML = '<div class="card"><h3>Cách chơi</h3><ol class="tasks"><li>Bốc thăm một chủ đề, lật thẻ.</li><li>Hai đội nhận vai Ủng hộ / Phản đối (ngẫu nhiên).</li><li>Tranh biện theo thời gian đếm ngược.</li><li>Trọng tài bấm <b>ĐỔI PHE</b> – hai đội bảo vệ quan điểm vừa phản bác.</li><li>Mỗi em viết lập luận mạnh nhất cho phía đối lập.</li><li>Phản tư: điều gì khiến em nghĩ lại?</li></ol></div>'; return; }
      if (S.step <= 4) {
        P.innerHTML = '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Hiệp ' + S.round + (S.round === 2 ? " · ĐÃ ĐỔI PHE 🔄" : "") + '</h3><div class="field" style="margin:0"><select id="dur" aria-label="Thời lượng">' + [60, 120, 180, 240, 300].map(function (s) { return '<option value="' + s + '"' + (s === S.dur ? " selected" : "") + ">" + s / 60 + " phút</option>"; }).join("") + "</select></div></div>" +
          '<div class="sides">' + sideHTML(0) + sideHTML(1) + "</div>" +
          '<div class="timer" id="timer"></div><div class="timer-ring"><i id="ring"></i></div>' +
          '<div class="btn-row" style="justify-content:center"><button class="btn btn-primary" id="t-start"></button><button class="btn btn-ghost" id="t-reset">↺ Đặt lại</button>' +
          (S.round === 1 ? '<button class="btn btn-orange" id="swap">🔄 ĐỔI PHE</button>' : '<button class="btn btn-blue" id="to-counter">Tiếp: Lập luận đối lập →</button>') + "</div></div>";
        $("#t-start").onclick = function () { S.running ? stopTimer() : startTimer(); };
        $("#t-reset").onclick = function () { stopTimer(); S.left = S.dur; updTimer(); };
        $("#dur").onchange = function () { S.dur = +this.value; stopTimer(); S.left = S.dur; updTimer(); };
        $$("[data-team]").forEach(function (i) { i.oninput = function () { S.teams[+i.getAttribute("data-team")] = i.value; }; });
        var sw = $("#swap"); if (sw) sw.onclick = function () { stopTimer(); S.roles.reverse(); S.round = 2; S.left = S.dur; S.step = 4; steps(); panel(); XC.toast("🔄 ĐỔI PHE! Hãy bảo vệ quan điểm vừa phản bác"); };
        var tc = $("#to-counter"); if (tc) tc.onclick = function () { stopTimer(); S.step = 5; steps(); panel(); };
        updTimer();
      } else if (S.step === 5) {
        P.innerHTML = '<div class="card"><h3>🧠 Xây dựng lập luận đối lập</h3><p class="small muted">Chủ đề: <b>' + esc(S.card.topic) + "</b></p>" +
          field("f-own", "Quan điểm cá nhân của em lúc này (ủng hộ / phản đối / còn phân vân) và lý do chính") +
          field("f-steel", "Lập luận MẠNH NHẤT của phía đối lập – hãy viết như thể em là người của phía đó") +
          field("f-evi", "Bằng chứng / ví dụ thực tế hỗ trợ lập luận đối lập") +
          field("f-resp", "Em đáp lại lập luận đó như thế nào? Có điểm nào em đồng ý không?") +
          '<button class="btn btn-blue" id="to-reflect">Tiếp: Phản tư →</button></div>';
        $("#to-reflect").onclick = function () { S.counter = vals(["f-own", "f-steel", "f-evi", "f-resp"]); S.step = 6; steps(); panel(); };
      } else {
        P.innerHTML = '<div class="card"><h3>🪞 Phản tư sau tranh biện</h3>' + C.debateReflection.map(function (q, i) { return field("r" + i, q); }).join("") +
          '<div class="field"><label for="who">Mã học sinh / tên đội (không bắt buộc, không ghi họ tên đầy đủ)</label><input id="who"></div>' +
          '<div class="btn-row"><button class="btn btn-primary" id="save">💾 Lưu phiếu trên máy này</button><button class="btn btn-ghost" id="dl">⬇ Tải phiếu (.txt)</button><button class="btn btn-yellow" id="again">🎲 Thẻ mới</button></div>' + '<div style="margin-top:12px">' + XC.diaryBtn("Ghi vào Nhật ký phản tư", "btn-ghost") + "</div></div>";
        function record() {
          return { at: new Date().toLocaleString("vi-VN"), who: $("#who").value, topic: S.card.topic, counter: S.counter || [], reflect: C.debateReflection.map(function (q, i) { return { q: q, a: $("#r" + i).value }; }) };
        }
        $("#save").onclick = function () { var l = XC.store.get("debates", []); l.unshift(record()); XC.store.set("debates", l.slice(0, 50)); XC.toast("Đã lưu phiếu tranh biện"); renderSaved(); };
        $("#dl").onclick = function () { XC.download("phieu-tranh-bien.txt", toText(record())); };
        $("#again").onclick = draw;
      }
    }
    function field(id, label) { return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><textarea id="' + id + '" rows="2"></textarea></div>'; }
    function vals(ids) { return ids.map(function (id) { return { q: $("label[for=" + id + "]").textContent, a: $("#" + id).value }; }); }
    function toText(r) {
      return "PHIẾU TRANH BIỆN ĐỔI PHE – XOAY CHIỀU\n" + r.at + (r.who ? "\nNgười/đội: " + r.who : "") + "\nChủ đề: " + r.topic + "\n\n— LẬP LUẬN ĐỐI LẬP —\n" +
        r.counter.map(function (x) { return "• " + x.q + "\n  " + x.a; }).join("\n") + "\n\n— PHẢN TƯ —\n" + r.reflect.map(function (x) { return "• " + x.q + "\n  " + x.a; }).join("\n");
    }
    function renderSaved() {
      var l = XC.store.get("debates", []);
      $("#saved").innerHTML = l.length ? l.map(function (r, i) { return '<div style="padding:8px 0;border-bottom:1px dashed var(--line);display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="small muted">' + esc(r.at) + "</span><b style='flex:1;min-width:200px'>" + esc(r.topic) + '</b><button class="btn btn-ghost btn-sm" data-dl="' + i + '">⬇ Tải</button></div>'; }).join("") + '<button class="btn btn-ghost btn-sm" id="clr" style="margin-top:10px">Xóa tất cả</button>' : '<p class="muted small">Chưa có phiếu nào.</p>';
      $$("[data-dl]").forEach(function (b) { b.onclick = function () { XC.download("phieu-tranh-bien-" + (+b.getAttribute("data-dl") + 1) + ".txt", toText(l[+b.getAttribute("data-dl")])); }; });
      var c = $("#clr"); if (c) c.onclick = function () { if (confirm("Xóa tất cả phiếu đã lưu trên máy này?")) { XC.store.del("debates"); renderSaved(); } };
    }

    $("#grp").onchange = function () { S.filter = this.value; deckInfo(); };
    $("#draw").onclick = draw;
    var fl = $("#flip"); fl.onclick = flip; fl.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } };
    steps(); deckInfo(); panel(); renderSaved();
    XC.cleanup = stopTimer;
  };
})();
