/* =====================================================================
   DỮ LIỆU MINH HỌA – KHÔNG PHẢI KẾT QUẢ NGHIÊN CỨU
   Sinh ngẫu nhiên (có hạt giống cố định) chỉ để trình diễn giao diện dashboard.
   Không dùng các con số này trong báo cáo.
   ===================================================================== */
(function () {
  var seed = 20270101;
  function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
  function likert(base) { var v = Math.round(base + (rnd() - 0.5) * 2.2); return Math.max(1, Math.min(5, v)); }
  var responses = [];
  var classes = ["10A1", "10A2", "11A1", "11A2"];
  for (var i = 1; i <= 80; i++) {
    var group = i <= 40 ? "TN" : "DC";
    var code = "DEMO-" + (i < 10 ? "0" : "") + i;
    var cls = classes[(i - 1) % 4];
    ["L1", "L2", "L3"].forEach(function (r, ri) {
      if (rnd() < 0.08 && ri > 0) return; // một số em vắng ở lần đo sau
      var base = 3 + (group === "TN" ? ri * 0.3 : ri * 0.08);
      var a = [];
      for (var q = 1; q <= 16; q++) a.push(q === 9 ? (rnd() < 0.93 ? 2 : 4) : likert(base));
      if (rnd() < 0.03) a[5] = null; // phiếu thiếu câu
      var ts = new Date(2026, 9, 1 + ((i * 3 + ri * 18) % 60), 8 + ((i + ri) % 7), (i * 11 + ri * 17) % 60, 0).toISOString();
      responses.push({ ts: ts, code: code, round: r, group: group, cls: cls, a: a });
    });
  }
  window.XC_RESULTS_DEMO = {
    isDemo: true,
    source: "DỮ LIỆU MINH HỌA – sinh ngẫu nhiên, không phải số liệu khảo sát",
    attentionExpectedDemo: 2,
    responses: responses,
    tasks: [
      { week: 1, name: "Hộp thư triết học", assigned: 40, completed: 36 },
      { week: 2, name: "Sản phẩm sáng tạo bản 1", assigned: 40, completed: 33 },
      { week: 3, name: "Tranh biện đổi phe", assigned: 40, completed: 38 },
      { week: 4, name: "Sản phẩm bản 2 & triển lãm", assigned: 40, completed: 31 }
    ],
    evidence: [
      { code: "DEMO-07", round: "L2", text: "[Minh họa] Trước đây em chỉ chép lại vở, tuần này em thử tự đặt câu hỏi và thấy nhớ lâu hơn." },
      { code: "DEMO-15", round: "L3", text: "[Minh họa] Lúc đổi phe em thấy khó chịu, nhưng sau đó em hiểu vì sao bạn nghĩ khác." },
      { code: "DEMO-22", round: "L3", text: "[Minh họa] Bản 2 của nhóm em ngắn hơn nhưng rõ hơn vì nghe theo góp ý của cô." }
    ]
  };
})();
