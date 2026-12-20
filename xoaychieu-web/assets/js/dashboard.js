/* KẾT QUẢ NGHIÊN CỨU – dashboard thống kê MÔ TẢ (không tính giá trị p) */
(function () {
  var XC = window.XC, esc = XC.esc, $ = XC.$, $$ = XC.$$;
  var SERIES = ["#2DD4BF", "#FB923C", "#60A5FA"]; // bộ màu sáng hơn cho nền tối, vẫn phân biệt được

  function mean(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : null; }
  function sd(a) { if (a.length < 2) return null; var m = mean(a); return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (a.length - 1)); }
  function f2(x) { return x == null ? "–" : x.toFixed(2).replace(".", ","); }

  function fmtTime(v) {
    if (!v) return "";
    var d = new Date(v);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  function copyLegacy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.pointerEvents = "none";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    ta.remove();
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return copyLegacy(text); });
    }
    return Promise.resolve(copyLegacy(text));
  }

  function xuatRawHead(S) {
    return ["code", "round", "group", "cls", "valid", "reason"].concat(S.items.map(function (i) { return "q" + i.no; })).concat(S.dimensions.map(function (d) { return d.key + "_" + d.name; }));
  }

  function xuatRawRow(r, S) {
    return [r.code, r.round, r.group, r.cls, r.valid ? 1 : 0, r.reason].concat(r.a).concat(S.dimensions.map(function (d) { return r.dims[d.key] == null ? "" : r.dims[d.key].toFixed(3); }));
  }

  /* Chấm điểm một phiếu */
  XC.scoreResponse = function (r, S, expected) {
    var a = (r.a || []).map(function (v) { v = +v; return v >= 1 && v <= 5 ? v : null; });
    var out = { code: r.code, round: r.round, group: r.group, cls: r.cls || "", a: a, valid: true, reason: "" };
    if (a.length < 16 || a.some(function (v) { return v == null; })) { out.valid = false; out.reason = "Thiếu câu trả lời"; }
    if (out.valid && r.extraFail) { out.valid = false; out.reason = "Không đạt câu kiểm tra chú ý khác của phiếu"; }
    var ac = S.attentionCheck;
    if (out.valid && expected != null && a[ac.item - 1] !== +expected) { out.valid = false; out.reason = "Không đạt câu kiểm tra chú ý"; }
    out.dims = {};
    S.dimensions.forEach(function (d) {
      var vals = d.items.map(function (n) { var v = a[n - 1]; if (v == null) return null; return (S.reverseItems || []).indexOf(n) >= 0 ? 6 - v : v; });
      out.dims[d.key] = vals.some(function (v) { return v == null; }) ? null : mean(vals);
    });
    return out;
  };

  function normRound(v) { v = String(v || "").toUpperCase().replace(/\s/g, ""); var m = v.match(/(\d)/); return m ? "L" + m[1] : v; }
  function normGroup(v) { v = String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ|Đ/g, "D").toUpperCase().replace(/[^A-Z]/g, "").replace(/^NHOM/, ""); if (/^(TN|THUCNGHIEM)/.test(v)) return "TN"; if (/^(DC|DOICHUNG)/.test(v)) return "DC"; return "?"; }
  XC.csvToResponses = function (text) {
    var S = window.XC_SURVEY;
    var rows = XC.parseCSV(text); if (rows.length < 2) return [];
    function norm(x) { return String(x || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim(); }
    function key(x) { return norm(x).replace(/[^\p{L}\p{N}]/gu, ""); }
    var h = rows[0].map(norm), hk = rows[0].map(key);
    function col(names) { for (var i = 0; i < names.length; i++) { var k = h.indexOf(names[i]); if (k >= 0) return k; } return -1; }
    function colHas(parts, not) { for (var i = 0; i < h.length; i++) { if (parts.every(function (p) { return h[i].indexOf(p) >= 0; }) && !(not && not.some(function (n) { return h[i].indexOf(n) >= 0; }))) return i; } return -1; }
    // Cột mã, lần, nhóm, lớp: tên ngắn hoặc tiêu đề Google Form
    var ci = col(["code", "ma", "mã", "mã học sinh", "ma_hs"]); if (ci < 0) ci = colHas(["mã"], ["mã hóa"]);
    var ri = col(["round", "lan", "lần", "lần đo"]); if (ri < 0) ri = colHas(["lần khảo sát"]); if (ri < 0) ri = colHas(["lần đo"]);
    var gi = col(["group", "nhom", "nhóm"]); if (gi < 0) gi = colHas(["nhóm"], ["dân tộc"]);
    var li = col(["cls", "lop", "lớp", "class"]); if (li < 0) li = colHas(["lớp (ghi rõ"]); if (li < 0) li = colHas(["lớp"], ["khối"]);
    // Cột câu hỏi: q1..q16, hoặc khớp theo nguyên văn câu hỏi
    var qi = S.items.map(function (it) {
      var k = col(["q" + it.no, "c" + it.no, "cau" + it.no, "câu " + it.no]); if (k >= 0) return k;
      var t = key(it.text).slice(0, 40); if (!t) return -1;
      for (var i = 0; i < hk.length; i++) if (hk[i].indexOf(t) >= 0) return i;
      return -1;
    });
    var missing = S.items.filter(function (it, i) { return qi[i] < 0; }).map(function (it) { return it.no; });
    if (ci < 0 || ri < 0 || missing.length) throw new Error("Không tìm thấy cột: " + [ci < 0 ? "mã học sinh" : "", ri < 0 ? "lần khảo sát" : "", missing.length ? "câu " + missing.join(", ") : ""].filter(Boolean).join("; ") + ". Cần cột mã, lần khảo sát và 16 câu Phần II (tiêu đề q1…q16 hoặc nguyên văn câu hỏi).");
    // Các câu kiểm tra chú ý khác trong phiếu đầy đủ ("Ở câu này, bạn hãy chọn mức N")
    var extra = [];
    h.forEach(function (x, i) { var m = x.match(/chọn mức\s*(\d)/); if (m && qi.indexOf(i) < 0) extra.push({ i: i, v: +m[1] }); });
    var labels = S.likert.map(key);
    function val(v) {
      v = String(v == null ? "" : v).trim(); if (!v) return null;
      var d = v.match(/^\s*([1-5])\b/); if (d) return +d[1];
      var k = labels.indexOf(key(v)); return k >= 0 ? k + 1 : null;
    }
    return rows.slice(1).map(function (r) {
      return { code: String(r[ci] || "").trim().toUpperCase().replace(/\s+/g, ""), round: normRound(r[ri]), group: gi >= 0 ? normGroup(r[gi]) : "?", cls: li >= 0 ? r[li] : "",
        a: qi.map(function (k) { return val(r[k]); }), extraFail: extra.some(function (e) { return val(r[e.i]) !== e.v; }) };
    }).filter(function (r) { return r.code; });
  };

  /* Biểu đồ cột nhóm */
  function groupedBars(el, cats, series, opt) {
    opt = opt || {};
    var W = 900, H = 340, ml = 44, mr = 12, mt = 16, mb = 58, pw = W - ml - mr, ph = H - mt - mb;
    var y0 = opt.min != null ? opt.min : 1, y1 = opt.max != null ? opt.max : 5;
    function Y(v) { return mt + ph - (v - y0) / (y1 - y0) * ph; }
    var band = pw / cats.length, ns = series.length, bw = Math.min(24, (band * 0.66 - (ns - 1) * 2) / ns), gw = ns * bw + (ns - 1) * 2;
    var g = "";
    for (var t = y0; t <= y1 + 1e-9; t += (opt.step || 1)) g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="#243247" stroke-width="1"/><text x="' + (ml - 8) + '" y="' + (Y(t) + 4) + '" text-anchor="end" font-size="12" fill="#94A3B8">' + (opt.pct ? t + "%" : t) + "</text>";
    var bars = "";
    cats.forEach(function (c, ci) {
      var x0 = ml + ci * band + (band - gw) / 2;
      series.forEach(function (s, si) {
        var v = s.values[ci]; if (v == null) return;
        var x = x0 + si * (bw + 2), y = Y(v), b = Y(y0), h = Math.max(0, b - y), r = Math.min(4, h);
        var d = "M" + x + "," + b + "V" + (y + r) + "Q" + x + "," + y + " " + (x + r) + "," + y + "H" + (x + bw - r) + "Q" + (x + bw) + "," + y + " " + (x + bw) + "," + (y + r) + "V" + b + "Z";
        var tip = "<b>" + esc(c) + "</b><br>" + esc(s.name) + ": <b>" + (opt.pct ? Math.round(v) + "%" : f2(v)) + "</b>" + (s.sds && s.sds[ci] != null ? "<br>Độ lệch chuẩn: " + f2(s.sds[ci]) : "") + (s.ns ? "<br>n = " + s.ns[ci] : "");
        bars += '<g class="bar" data-tip="' + esc(tip) + '"><rect x="' + (x - 3) + '" y="' + mt + '" width="' + (bw + 6) + '" height="' + ph + '" fill="transparent"/><path d="' + d + '" fill="' + s.color + '"/></g>';
      });
      var lines = XC.wrap(c, 14);
      bars += lines.map(function (l, k) { return '<text x="' + (ml + ci * band + band / 2) + '" y="' + (H - mb + 20 + k * 15) + '" text-anchor="middle" font-size="12.5" fill="#CBD5E1">' + esc(l) + "</text>"; }).join("");
    });
    el.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="' + esc(opt.label || "Biểu đồ") + '">' + g + '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(y0) + '" y2="' + Y(y0) + '" stroke="#334155"/>' + bars + "</svg>";
    bindTips(el);
  }
  function hbars(el, items, color) {
    var W = 900, rowH = 40, ml = 300, mr = 60, H = items.length * rowH + 20, pw = W - ml - mr;
    var s = "";
    items.forEach(function (it, i) {
      var y = 10 + i * rowH, w = Math.max(0, it.v / 100 * pw), r = Math.min(4, w);
      var d = "M" + ml + "," + (y + 8) + "H" + (ml + w - r) + "Q" + (ml + w) + "," + (y + 8) + " " + (ml + w) + "," + (y + 8 + r) + "V" + (y + 30 - r) + "Q" + (ml + w) + "," + (y + 30) + " " + (ml + w - r) + "," + (y + 30) + "H" + ml + "Z";
      s += '<g class="bar" data-tip="' + esc("<b>" + it.label + "</b><br>" + it.tip) + '"><rect x="0" y="' + y + '" width="' + W + '" height="' + rowH + '" fill="transparent"/><text x="' + (ml - 10) + '" y="' + (y + 24) + '" text-anchor="end" font-size="13" fill="#CBD5E1">' + esc(it.label) + '</text><rect x="' + ml + '" y="' + (y + 8) + '" width="' + pw + '" height="22" rx="4" fill="#1E293B"/><path d="' + d + '" fill="' + color + '"/><text x="' + (ml + w + 8) + '" y="' + (y + 24) + '" font-size="13" font-weight="700" fill="#F8FAFC">' + Math.round(it.v) + "%</text></g>";
    });
    el.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Tỷ lệ hoàn thành nhiệm vụ">' + s + "</svg>";
    bindTips(el);
  }
  function bindTips(el) {
    var tip = $("#tip") || (function () { var d = document.createElement("div"); d.id = "tip"; d.className = "tip"; document.body.appendChild(d); return d; })();
    $$(".bar", el).forEach(function (b) {
      function show(e) { tip.innerHTML = b.getAttribute("data-tip"); tip.style.display = "block"; var p = e.touches ? e.touches[0] : e; tip.style.left = Math.min(window.innerWidth - 270, p.clientX + 14) + "px"; tip.style.top = (p.clientY + 14) + "px"; $$("path", b).forEach(function (x) { x.style.opacity = 1; }); }
      b.addEventListener("mousemove", show); b.addEventListener("touchstart", show, { passive: true });
      b.addEventListener("mouseleave", function () { tip.style.display = "none"; });
    });
  }
  function legend(series) { return '<div class="legend">' + series.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + "</span>"; }).join("") + "</div>"; }

  XC.pages["ket-qua"] = function (app) {
    var S = window.XC_SURVEY, R = window.XC_RESULTS, D = window.XC_RESULTS_DEMO;
    var ECO = R.ecosystem || [];
    var state = { src: R.hasRealData ? "real" : "demo", csv: null, csvName: "", group: "ALL", round: "L1", table: false, feedLimit: 8 };

    app.innerHTML = '<div class="xk-research-page">' +
      XC.modHead("ket-qua", "Kết quả nghiên cứu, thống kê và minh chứng khoa học. Phân biệt rõ: (A) nghiên cứu can thiệp 4 tuần và (B) hiệu quả của toàn bộ hệ sinh thái Agility Lab.", "dark") +
      '<div class="page-body"><div class="wrap" id="db"></div></div></div>';
    var box = $("#db");

    function source() {
      if (state.src === "real") return { responses: R.responses, tasks: R.tasks, evidence: R.evidence, expected: S.attentionCheck.expected, label: R.source || "Số liệu chính thức của nhóm nghiên cứu", demo: false };
      if (state.src === "csv") return { responses: state.csv, tasks: [], evidence: [], expected: S.attentionCheck.expected, label: "Tệp nhập: " + state.csvName + " (chỉ hiển thị trên máy này, chưa đăng)", demo: false };
      if (state.src === "local") return { responses: XC.store.get("survey_local", []), tasks: [], evidence: [], expected: S.attentionCheck.expected, label: "Phiếu chính thức lưu trên máy này", demo: false };
      return { responses: D.responses, tasks: D.tasks, evidence: D.evidence, expected: D.attentionExpectedDemo, label: D.source, demo: true };
    }

    function render() {
      var src = source();
      var rows = src.responses.map(function (r) { return XC.scoreResponse(r, S, src.expected); });
      var valid = rows.filter(function (r) { return r.valid; });
      var unk = rows.filter(function (r) { return !S.groups.some(function (g) { return g.key === r.group; }); }).length;
      var codes = {}; rows.forEach(function (r) { codes[r.code] = 1; });
      var byCode = {}; valid.forEach(function (r) { (byCode[r.code] = byCode[r.code] || {})[r.round] = 1; });
      var matched = Object.keys(byCode).filter(function (c) { return S.rounds.every(function (rd) { return byCode[c][rd.key]; }); }).length;
      var gCount = {}; S.groups.forEach(function (g) { gCount[g.key] = Object.keys(codes).filter(function (c) { return rows.some(function (r) { return r.code === c && r.group === g.key; }); }).length; });

      function cell(grp, rd, dk) {
        var v = valid.filter(function (r) { return (grp === "ALL" || r.group === grp) && r.round === rd && r.dims[dk] != null; }).map(function (r) { return r.dims[dk]; });
        return { n: v.length, m: mean(v), sd: sd(v) };
      }
      var dimNames = S.dimensions.map(function (d) { return d.name; });
      var s1 = S.rounds.map(function (rd, i) { var cs = S.dimensions.map(function (d) { return cell(state.group, rd.key, d.key); }); return { name: rd.name.split(" (")[0], color: SERIES[i], values: cs.map(function (c) { return c.m; }), sds: cs.map(function (c) { return c.sd; }), ns: cs.map(function (c) { return c.n; }) }; });
      var s2 = S.groups.map(function (g, i) { var cs = S.dimensions.map(function (d) { return cell(g.key, state.round, d.key); }); return { name: g.name, color: SERIES[i], values: cs.map(function (c) { return c.m; }), sds: cs.map(function (c) { return c.sd; }), ns: cs.map(function (c) { return c.n; }) }; });

      var sourceOptions =
        (R.hasRealData ? '<option value="real">Số liệu chính thức</option>' : "") +
        '<option value="demo">Dữ liệu minh họa (demo)</option>' +
        (XC.store.get("survey_local", []).length ? '<option value="local">Phiếu trên máy này</option>' : "") +
        (state.csv ? '<option value="csv">Tệp CSV đã nhập</option>' : "");

      var versionPill = /5\.1/.test(String(S.version || "")) ? "SURVEY v5.1" : (S.official ? "SURVEY OFFICIAL" : "SURVEY DEMO");
      var versionTone = /5\.1/.test(String(S.version || "")) ? "cyan" : (S.official ? "cyan" : "amber");
      var srcPillLabel = state.src === "real" ? "REAL DATA" : state.src === "csv" ? "CSV SOURCE" : state.src === "local" ? "LOCAL MODE" : "DEMO DATA";
      var srcPillTone = state.src === "real" ? "emerald" : state.src === "csv" ? "cyan" : state.src === "local" ? "violet" : "amber";
      var topPills = xkPill(versionPill, versionTone) + xkPill(srcPillLabel, srcPillTone) + xkPill("ANONYMOUS LOG", "violet");
      var topCards =
        xkCard("01", "PHIẾU", rows.length, "Tổng số phiếu trong nguồn hiện tại", "cyan") +
        xkCard("02", "HỢP LỆ", valid.length, rows.length ? Math.round(valid.length / rows.length * 100) + "% đạt kiểm tra chú ý" : "Chưa có phiếu nào", "emerald") +
        xkCard("03", "HỌC SINH", Object.keys(codes).length, "Số mã học sinh khác nhau", "violet") +
        xkCard("04", "ĐỦ 3 LẦN", matched, "Có đủ L1 · L2 · L3", "amber");
      var groupChips = '<div class="xk-group-chips" aria-label="Số học sinh theo nhóm">' +
        S.groups.map(function (g) { return '<span class="xk-tag xk-tag--violet">+ ' + esc(g.name) + " · " + gCount[g.key] + " HS</span>"; }).join("") +
        "</div>";

      var rawList = src.responses || [];
      var feedPairs = rows.map(function (r, i) {
        var raw = rawList[i] || {};
        var moc = raw.ts ? Date.parse(raw.ts) : NaN;
        return { r: r, raw: raw, i: i, key: "r" + i, moc: isNaN(moc) ? 0 : moc, coThoiGian: !!raw.ts && !isNaN(moc) };
      });
      if (feedPairs.some(function (p) { return p.coThoiGian; })) {
        feedPairs.sort(function (a, b) { return b.moc - a.moc || b.i - a.i; });
      } else {
        feedPairs.reverse();
      }
      var feedMap = {};
      feedPairs.forEach(function (p) { feedMap[p.key] = p; });
      var feedLimit = Math.max(8, state.feedLimit || 8);
      var feedShown = feedPairs.slice(0, feedLimit);

      function feedDetailHtml(r) {
        var dims = S.dimensions.map(function (d) {
          var v = r.dims[d.key];
          return "<div><dt>" + esc(d.name) + "</dt><dd>" + esc(v == null ? "—" : f2(v)) + "</dd></div>";
        }).join("");
        var answers = S.items.map(function (it, i) {
          var v = r.a[i];
          return '<span class="xk-ans' + (v == null ? " is-missing" : "") + '"><b>' + esc(String(it.no)) + "</b>" + esc(v == null ? "—" : String(v)) + "</span>";
        }).join("");
        return '<div class="xk-detail-grid">' +
          '<div class="xk-detail-block"><h4>Điểm thành tố</h4><dl class="xk-dim-list">' + dims + "</dl></div>" +
          '<div class="xk-detail-block"><h4>16 câu trả lời</h4><div class="xk-answer-grid">' + answers + "</div>" +
          '<p class="xk-detail-status ' + (r.valid ? "is-valid" : "is-invalid") + '">' + (r.valid ? "Phiếu hợp lệ" : "Phiếu bị loại: " + esc(r.reason || "không rõ lý do")) + "</p>" +
          "</div></div>";
      }

      var feedHtml = '<section class="xk-directory" aria-label="Directory feed — phiếu Survey v5.1">' +
        '<div class="xk-dir-head"><div><p class="xk-kicker">DIRECTORY FEED // LATEST UPDATES</p><h3 class="xk-dir-title">Phiếu Survey v5.1</h3></div>' +
        '<span class="xk-dir-count">' + feedShown.length + " / " + feedPairs.length + ' phiếu</span></div>';
      if (!feedPairs.length) {
        feedHtml += '<div class="xk-empty"><span class="xk-empty-code">QUERY // EMPTY</span><p>Chưa có phiếu nào trong nguồn này.</p><span>Chọn nguồn khác hoặc nhập CSV để bắt đầu.</span></div>';
      } else {
        feedHtml += '<ul class="xk-dir-list">' + feedShown.map(function (p) {
          var r = p.r, raw = p.raw || {};
          var roundObj = S.rounds.filter(function (rd) { return rd.key === r.round; })[0];
          var groupObj = S.groups.filter(function (g) { return g.key === r.group; })[0];
          var timeText = fmtTime(raw.ts);
          var timeAttr = p.coThoiGian ? ' datetime="' + esc(String(raw.ts)) + '"' : "";
          var detailId = "xk-feed-detail-" + p.key;
          var idx = ("00" + (p.i + 1)).slice(-3);
          var groupTone = r.group === "TN" ? "emerald" : r.group === "DC" ? "amber" : "slate";
          return '<li class="xk-dir-row">' +
            '<div class="xk-dir-rowhead">' +
              '<span class="xk-dir-index">#' + idx + "</span>" +
              '<div class="xk-dir-main">' +
                '<p class="xk-dir-name">Mã ' + esc(r.code) + "</p>" +
                '<p class="xk-dir-sub">' + esc(roundObj ? roundObj.name : "Lần đo " + r.round) + " · " + esc(groupObj ? groupObj.name : "Nhóm chưa rõ") + " · Lớp " + esc(r.cls || "—") + "</p>" +
                '<div class="xk-dir-tags">' +
                  '<span class="xk-tag xk-tag--cyan">+' + esc(r.round) + "</span>" +
                  '<span class="xk-tag xk-tag--' + groupTone + '">+' + esc(r.group || "?") + "</span>" +
                  (r.cls ? '<span class="xk-tag xk-tag--slate">+LỚP ' + esc(r.cls) + "</span>" : "") +
                  '<span class="xk-tag ' + (r.valid ? "xk-tag--emerald" : "xk-tag--danger") + '">+' + (r.valid ? "HỢP LỆ" : "LOẠI") + "</span>" +
                "</div>" +
              "</div>" +
              '<div class="xk-dir-side">' +
                '<time class="xk-dir-time"' + timeAttr + ' title="' + (timeText ? esc(timeText) : "Nguồn dữ liệu không kèm thời gian") + '">' + (timeText || "—") + "</time>" +
                '<div class="xk-dir-actions">' +
                  '<button type="button" class="xk-btn xk-btn--ghost xk-btn--sm" data-xk-open="' + detailId + '" aria-controls="' + detailId + '" aria-expanded="false">Xem chi tiết</button>' +
                  '<button type="button" class="xk-btn xk-btn--secondary xk-btn--sm" data-xk-csv="' + p.key + '">Xuất CSV</button>' +
                  '<button type="button" class="xk-btn xk-btn--ghost xk-btn--sm" data-xk-copy="' + p.key + '">Sao chép JSON</button>' +
                "</div>" +
              "</div>" +
            "</div>" +
            '<div class="xk-dir-detail" id="' + detailId + '" hidden>' + feedDetailHtml(r) + "</div>" +
          "</li>";
        }).join("") + "</ul>";
        feedHtml += '<div class="xk-dir-foot">' +
          (feedPairs.length > feedLimit
            ? '<button type="button" class="xk-btn xk-btn--ghost xk-btn--sm" id="xkFeedMore">Hiện thêm ' + Math.min(8, feedPairs.length - feedLimit) + " phiếu</button>"
            : "<span>Đã hiển thị toàn bộ " + feedPairs.length + " phiếu trong nguồn.</span>") +
          "</div>";
      }
      feedHtml += "</section>";

      box.innerHTML =
        '<div class="xk-console">' +
        '<section class="xk-console-head"><div><p class="xk-kicker">SURVEY v5.1 // CSV DATA CONSOLE</p><h2 class="xk-console-title">Dữ liệu khảo sát</h2><p class="xk-console-desc">Theo dõi dữ liệu Survey v5.1 theo nguồn hiện tại; phần phân tích thành tố, nhiệm vụ và minh chứng ở bên dưới.</p></div>' +
        '<div class="xk-pill-row">' + topPills + "</div></section>" +
        (src.demo ? '<div class="demo-banner">⚠ DỮ LIỆU MINH HỌA – các con số dưới đây được sinh ngẫu nhiên để trình diễn giao diện. KHÔNG phải kết quả nghiên cứu, không được trích dẫn.</div>' : "") +
        '<div class="xk-telemetry">' + topCards + "</div>" +
        groupChips +
        '<div class="xk-toolbar"><div class="xk-toolbar-group"><label class="xk-label" for="src">NGUỒN DỮ LIỆU</label><select id="src" class="xk-select">' + sourceOptions + "</select></div>" +
        '<div class="xk-toolbar-group"><span class="xk-label">CSV / CHẾ ĐỘ XEM</span><div class="xk-btn-row">' +
        '<label class="xk-btn xk-btn--secondary" title="Nhập CSV chi tiết từ Google Sheet hoặc tệp kết quả">📂 Nhập tệp CSV<input type="file" id="csvf" accept=".csv,text/csv" class="sr"></label>' +
        '<button type="button" class="xk-btn xk-btn--primary" id="ex-raw">⬇ Xuất CSV chi tiết</button>' +
        '<button type="button" class="xk-btn xk-btn--secondary" id="ex-sum">⬇ Xuất CSV tổng hợp</button>' +
        '<button type="button" class="xk-btn xk-btn--ghost" id="tbl">' + (state.table ? "📊 Xem biểu đồ" : "▦ Xem dạng bảng") + "</button>" +
        "</div></div></div>" +
        '<p class="xk-source">Nguồn: ' + esc(src.label) + "</p>" +
        (unk ? '<div class="notice warn small">' + unk + ' phiếu chưa có thông tin nhóm thực nghiệm / đối chứng nên không xuất hiện trong phần so sánh hai nhóm. Phiếu Google Form hiện chưa có câu hỏi về nhóm: hãy thêm cột <b>Nhóm</b> (ghi TN hoặc ĐC) vào Google Sheet trước khi tải CSV.</div>' : "") +
        feedHtml +
        '<div class="part-head"><span class="part-tag">A</span><div><h2>Nghiên cứu can thiệp 4 tuần</h2><p class="muted" style="margin:0">Thang Learning Agility Scale, 3 lần đo, nhóm thực nghiệm và đối chứng. Kết quả phần này chỉ phản ánh chương trình can thiệp 4 tuần.</p></div></div>' +
        (src.expected == null ? '<div class="notice warn small" style="margin-top:16px">Chưa khai báo đáp án câu kiểm tra chú ý (câu ' + S.attentionCheck.item + ') trong <code>data/survey.js</code> → hiện chỉ loại phiếu thiếu câu trả lời.</div>' : "") +
        (state.table ? tableHTML() :
          '<div class="grid" style="margin-top:24px"><div class="card chart-card"><h3>5 thành tố qua 3 lần đo</h3><div class="filters" style="margin:8px 0 0"><div class="field"><select id="grp" aria-label="Nhóm"><option value="ALL">Tất cả học sinh</option>' + S.groups.map(function (g) { return '<option value="' + g.key + '"' + (state.group === g.key ? " selected" : "") + ">" + esc(g.name) + "</option>"; }).join("") + "</select></div></div>" + legend(s1) + '<div class="chart" id="c1"></div></div>' +
          '<div class="card chart-card"><h3>Thực nghiệm và đối chứng</h3><div class="filters" style="margin:8px 0 0"><div class="field"><select id="rnd" aria-label="Lần đo">' + S.rounds.map(function (r) { return '<option value="' + r.key + '"' + (state.round === r.key ? " selected" : "") + ">" + esc(r.name) + "</option>"; }).join("") + "</select></div></div>" + legend(s2) + '<div class="chart" id="c2"></div></div></div>' +
          '<p class="small muted" style="margin-top:8px">Điểm trung bình thành tố trên thang 1–5 (trục bắt đầu từ 1 = mức thấp nhất của thang). Di chuột / chạm vào cột để xem độ lệch chuẩn và cỡ mẫu.</p>') +
        '<div class="grid" style="margin-top:24px;align-items:start"><div class="card"><h3>Tỷ lệ hoàn thành nhiệm vụ</h3>' + (src.tasks && src.tasks.length ? '<div class="chart" id="c3"></div>' : '<p class="muted small">Chưa có số liệu nhiệm vụ.</p>') + "</div>" +
        '<div class="card"><h3>Minh chứng định tính</h3>' + (src.evidence && src.evidence.length ? src.evidence.map(function (e) { return '<blockquote class="xk-quote">' + esc(e.text) + '<div class="small muted">— ' + esc(e.code) + (e.round ? " · " + esc(e.round) : "") + "</div></blockquote>"; }).join("") : '<p class="muted small">Chưa có minh chứng.</p>') + "</div></div>" +
        '<div class="notice info small" style="margin-top:24px"><b>Nguyên tắc khoa học:</b> Trang này chỉ trình bày <b>thống kê mô tả</b> (cỡ mẫu, trung bình, độ lệch chuẩn). Website không tính giá trị p và không tự đưa ra kết luận thống kê; kiểm định (ví dụ t-test, ANOVA đo lặp) do nhóm nghiên cứu thực hiện bằng phần mềm chuyên dụng và ghi rõ trong báo cáo. Điểm trò chơi Challenge không được dùng ở đây.</div>' +
        '<div class="part-head" style="margin-top:56px"><span class="part-tag" style="background:var(--orange)">B</span><div><h2>Hệ sinh thái Agility Lab</h2><p class="muted" style="margin:0">Chỉ số sử dụng và minh chứng của 9 không gian khám phá, đánh giá riêng.</p></div></div>' +
        '<div class="notice warn small"><b>Phân biệt:</b> Kết quả phần A không được suy rộng thành hiệu quả của toàn bộ hệ sinh thái Agility Lab, và các chỉ số phần B không phải là bằng chứng về hiệu quả can thiệp. Hai phần được thu thập và báo cáo độc lập.</div>' +
        (ECO.length ? '<div class="stat-strip">' + ECO.map(function (e) { return '<div class="stat"><div class="n" style="font-size:1.6rem">' + esc(e.value) + '</div><div class="l">' + esc(e.name) + (e.note ? '<br><span class="small" style="opacity:.75">' + esc(e.note) + '</span>' : '') + '</div></div>'; }).join('') + '</div>'
          : '<div class="card"><p class="muted" style="margin:0">Chưa có số liệu hệ sinh thái. Nhóm có thể bổ sung trong trang quản trị (mục Kết quả nghiên cứu → Hệ sinh thái), ví dụ: số lượt sử dụng từng không gian, số trường/giáo viên áp dụng, phản hồi người dùng, sản phẩm học sinh được lan tỏa. Website không tự tạo các con số này.</p></div>') +
        '<div class="btn-row" style="margin-top:16px"><a class="btn btn-ghost btn-sm" href="#/lan-toa">📣 Hoạt động lan tỏa & sản phẩm học sinh</a></div>' +
        "</div>";

      if (!state.table) {
        groupedBars($("#c1"), dimNames, s1, { label: "Điểm trung bình 5 thành tố theo lần đo" });
        groupedBars($("#c2"), dimNames, s2, { label: "So sánh nhóm thực nghiệm và đối chứng" });
        $("#grp").onchange = function () { state.group = this.value; render(); };
        $("#rnd").onchange = function () { state.round = this.value; render(); };
      }
      if (src.tasks && src.tasks.length) hbars($("#c3"), src.tasks.map(function (t) { return { label: "Tuần " + t.week + ": " + t.name, v: t.assigned ? t.completed / t.assigned * 100 : 0, tip: t.completed + "/" + t.assigned + " học sinh hoàn thành" }; }), SERIES[0]);

      $("#src").value = state.src;
      $("#src").onchange = function () { state.src = this.value; state.feedLimit = 8; render(); };
      $("#tbl").onclick = function () { state.table = !state.table; render(); };
      $("#csvf").onchange = function () {
        var f = this.files[0]; if (!f) return;
        var rd = new FileReader(); rd.onload = function () {
          try { state.csv = XC.csvToResponses(rd.result); state.csvName = f.name; state.src = "csv"; state.feedLimit = 8; render(); XC.toast("Đã nhập " + state.csv.length + " phiếu"); }
          catch (e) { alert("Không đọc được tệp: " + e.message); }
        }; rd.readAsText(f, "utf-8");
      };
      $("#ex-raw").onclick = function () {
        var head = ["code", "round", "group", "cls", "valid", "reason"].concat(S.items.map(function (i) { return "q" + i.no; })).concat(S.dimensions.map(function (d) { return d.key + "_" + d.name; }));
        XC.download("ket-qua-chi-tiet" + (src.demo ? "-MINH-HOA" : "") + ".csv", XC.csv([head].concat(rows.map(function (r) { return [r.code, r.round, r.group, r.cls, r.valid ? 1 : 0, r.reason].concat(r.a).concat(S.dimensions.map(function (d) { return r.dims[d.key] == null ? "" : r.dims[d.key].toFixed(3); })); }))), "text/csv");
      };
      $("#ex-sum").onclick = function () {
        var out = [["thanh_to", "lan_do", "nhom", "n", "trung_binh", "do_lech_chuan"]];
        S.dimensions.forEach(function (d) { S.rounds.forEach(function (rd) { ["ALL"].concat(S.groups.map(function (g) { return g.key; })).forEach(function (g) { var c = cell(g, rd.key, d.key); out.push([d.name, rd.key, g, c.n, c.m == null ? "" : c.m.toFixed(3), c.sd == null ? "" : c.sd.toFixed(3)]); }); }); });
        if (src.demo) out.unshift(["DU LIEU MINH HOA - KHONG PHAI KET QUA NGHIEN CUU"]);
        XC.download("ket-qua-tong-hop" + (src.demo ? "-MINH-HOA" : "") + ".csv", XC.csv(out), "text/csv");
      };

      $$("[data-xk-open]", box).forEach(function (btn) {
        btn.onclick = function () {
          var el = document.getElementById(btn.getAttribute("data-xk-open"));
          if (!el) return;
          var mo = el.hasAttribute("hidden");
          if (mo) el.removeAttribute("hidden"); else el.setAttribute("hidden", "");
          btn.setAttribute("aria-expanded", mo ? "true" : "false");
          btn.textContent = mo ? "Thu gọn" : "Xem chi tiết";
        };
      });
      $$("[data-xk-copy]", box).forEach(function (btn) {
        btn.onclick = function () {
          var p = feedMap[btn.getAttribute("data-xk-copy")];
          if (!p) return;
          var payload = {};
          Object.keys(p.raw || {}).forEach(function (k) { payload[k] = p.raw[k]; });
          payload.valid = p.r.valid; payload.reason = p.r.reason; payload.dims = p.r.dims;
          var cu = btn.textContent;
          copyText(JSON.stringify(payload, null, 2)).then(function (ok) {
            btn.textContent = ok ? "Đã chép ✓" : "Lỗi chép";
            setTimeout(function () { btn.textContent = cu; }, 1600);
          });
        };
      });
      $$("[data-xk-csv]", box).forEach(function (btn) {
        btn.onclick = function () {
          var p = feedMap[btn.getAttribute("data-xk-csv")];
          if (!p) return;
          var ma = String(p.r.code || "phieu").replace(/[^A-Za-z0-9._-]/g, "_");
          XC.download("phieu-" + ma + "-" + p.r.round + (src.demo ? "-MINH-HOA" : "") + ".csv", XC.csv([xuatRawHead(S), xuatRawRow(p.r, S)]), "text/csv");
        };
      });
      var more = $("#xkFeedMore");
      if (more) more.onclick = function () { state.feedLimit = feedLimit + 8; render(); };

      function tableHTML() {
        return '<div class="table-wrap" style="margin-top:24px"><table class="data"><thead><tr><th>Thành tố</th><th>Lần đo</th>' + S.groups.map(function (g) { return "<th>" + esc(g.name) + "<br><span class='small muted'>TB (ĐLC) · n</span></th>"; }).join("") + "<th>Tất cả</th></tr></thead><tbody>" +
          S.dimensions.map(function (d) {
            return S.rounds.map(function (rd, k) {
              return "<tr>" + (k === 0 ? '<td rowspan="' + S.rounds.length + '"><b>' + esc(d.name) + '</b><div class="small muted">Câu ' + d.items.join(", ") + "</div></td>" : "") + "<td>" + esc(rd.name.split(" (")[0]) + "</td>" +
                S.groups.map(function (g) { return '<td class="num">' + fmtCell(cell(g.key, rd.key, d.key)) + "</td>"; }).join("") + '<td class="num">' + fmtCell(cell("ALL", rd.key, d.key)) + "</td></tr>";
            }).join("");
          }).join("") + "</tbody></table></div>";
      }
      function fmtCell(c) { return c.n ? f2(c.m) + " (" + f2(c.sd) + ") · " + c.n : "–"; }
    }
    function stat(n, l) { return '<div class="stat"><div class="n">' + n + '</div><div class="l">' + esc(l) + "</div></div>"; }
    function xkPill(label, tone) { return '<span class="xk-pill xk-pill--' + tone + '">' + esc(label) + "</span>"; }
    function xkCard(code, label, value, note, tone) {
      return '<article class="xk-stat xk-stat--' + tone + '">' +
        '<div class="xk-stat-head"><span class="xk-stat-code">' + code + '</span><span class="xk-stat-label">' + esc(label) + "</span></div>" +
        '<p class="xk-stat-value">' + esc(String(value)) + "</p>" +
        '<p class="xk-stat-note">' + esc(note) + "</p>" +
        "</article>";
    }
    render();
    XC.cleanup = function () { var t = $("#tip"); if (t) t.style.display = "none"; };
  };
})();
