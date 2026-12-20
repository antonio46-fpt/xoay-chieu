/* XOAY CHIỀU – tiện ích dùng chung & hình vẽ thương hiệu */
(function () {
  var XC = window.XC = window.XC || {};

  XC.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  XC.$ = function (sel, root) { return (root || document).querySelector(sel); };
  XC.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  XC.store = {
    get: function (k, d) { try { var v = localStorage.getItem("xc_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("xc_" + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem("xc_" + k); } catch (e) {} }
  };

  XC.toast = function (msg, ms) {
    var t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, ms || 2600);
  };

  XC.download = function (name, text, mime) {
    var blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  XC.csv = function (rows) {
    return "﻿" + rows.map(function (r) {
      return r.map(function (c) {
        c = c == null ? "" : String(c);
        return /[",\n;]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
      }).join(",");
    }).join("\r\n");
  };

  XC.parseCSV = function (text) {
    text = text.replace(/^﻿/, "");
    var delim = (text.split("\n")[0].split(";").length > text.split("\n")[0].split(",").length) ? ";" : ",";
    var rows = [], row = [], cur = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cur); cur = ""; }
      else if (ch === "\n") { row.push(cur.replace(/\r$/, "")); rows.push(row); row = []; cur = ""; }
      else cur += ch;
    }
    if (cur !== "" || row.length) { row.push(cur.replace(/\r$/, "")); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim() !== ""; }); });
  };

  XC.isYouTube = function (u) { return /youtu\.?be/.test(u || ""); };
  XC.ytId = function (u) {
    var m = (u || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : "";
  };

  XC.wrap = function (text, max) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    words.forEach(function (w) {
      if ((cur + " " + w).trim().length > max) { if (cur) lines.push(cur); cur = w; }
      else cur = (cur + " " + w).trim();
    });
    if (cur) lines.push(cur);
    return lines;
  };
  XC.svgUri = function (svg) { return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); };

  XC.qrSVG = function (text) {
    if (!window.qrcode) return "";
    try { var q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
    catch (e) { return ""; }
  };
  XC.absUrl = function (p) { try { return new URL(p, location.href).href; } catch (e) { return p; } };

  /* ---------- Hình vẽ thương hiệu ---------- */
  var BLADE = "M200,200 L200,34 C268,38 322,92 326,158 C292,170 246,182 200,200 Z";
  var FOLD = "M200,200 L200,34 C226,74 236,132 200,200 Z";

  XC.pinwheelSVG = function (opts) {
    opts = opts || {};
    var pw = (window.XC_CONTENT && XC_CONTENT.pinwheel) || [];
    var blades = pw.map(function (b, i) {
      return '<g class="pin-blade" data-i="' + i + '" transform="rotate(' + (i * 90) + ' 200 200)" tabindex="0" role="button" aria-label="Cánh ' + XC.esc(b.name) + '">' +
        '<path d="' + BLADE + '" fill="' + b.color + '"/>' +
        '<path d="' + FOLD + '" fill="#fff" opacity=".22"/>' +
        (opts.labels === false ? "" : '<text class="pin-label" x="262" y="120" text-anchor="middle" transform="rotate(42 262 120)">' + XC.esc(b.name) + "</text>") +
        "</g>";
    }).join("");
    var stick = opts.stick ? '<rect x="193" y="200" width="14" height="210" rx="7" fill="#8B5E3C"/><rect x="193" y="200" width="5" height="210" rx="2" fill="#A97A52"/>' : "";
    var axis = (window.XC_CONTENT && XC_CONTENT.axis && XC_CONTENT.axis.name) || "GIỮ TRỤC";
    var parts = axis.split(" ");
    return '<svg class="pinwheel" viewBox="0 ' + (opts.stick ? "0 400 420" : "0 400 400") + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Chong chóng Xoay Chiều">' +
      stick + '<g class="pin-rotor">' + blades + "</g>" +
      '<g class="pin-center" tabindex="0" role="button" aria-label="Tâm chong chóng: ' + XC.esc(axis) + '">' +
      '<circle cx="200" cy="200" r="50" fill="#1E2A2F" stroke="#fff" stroke-width="6"/>' +
      '<text x="200" y="196" text-anchor="middle" font-weight="900" font-size="17" fill="#F2B705">' + XC.esc(parts[0] || "") + "</text>" +
      '<text x="200" y="216" text-anchor="middle" font-weight="900" font-size="17" fill="#fff">' + XC.esc(parts.slice(1).join(" ")) + "</text>" +
      "</g></svg>";
  };

  XC.logoSVG = function () {
    var cols = ["#0F8B8D", "#F2B705", "#E8702A", "#2F6FD0"];
    return '<svg viewBox="0 0 400 400" aria-hidden="true"><g class="pin-rotor">' + cols.map(function (c, i) {
      return '<g transform="rotate(' + i * 90 + ' 200 200)"><path d="' + BLADE + '" fill="' + c + '"/><path d="' + FOLD + '" fill="#fff" opacity=".25"/></g>';
    }).join("") + '</g><circle cx="200" cy="200" r="40" fill="#1E2A2F" stroke="#fff" stroke-width="10"/></svg>';
  };

  /* Hoa hồi xứ Lạng – 8 cánh */
  XC.aniseSVG = function (size, cls) {
    var pods = "";
    for (var i = 0; i < 8; i++) {
      pods += '<g transform="rotate(' + i * 45 + ' 50 50)"><path d="M50,50 C44,38 44,18 50,8 C56,18 56,38 50,50Z" fill="#8E3B1F"/><path d="M50,46 C47,36 47,22 50,14" stroke="#C26A3D" stroke-width="2" fill="none"/><ellipse cx="50" cy="26" rx="3" ry="5" fill="#E6B35A"/></g>';
    }
    return '<svg class="' + (cls || "") + '" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true">' + pods + '<circle cx="50" cy="50" r="6" fill="#5E2410"/></svg>';
  };

  /* Núi đá vôi xứ Lạng */
  XC.mountainsSVG = function () {
    return '<svg viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0,150 C60,90 90,60 130,110 C160,40 200,30 230,100 C270,60 300,80 330,120 C380,40 420,20 470,110 C510,70 540,90 580,130 C640,50 690,40 740,120 C780,80 820,70 860,120 C910,30 960,40 1010,115 C1050,80 1090,90 1130,130 C1180,60 1230,50 1280,120 C1330,80 1380,90 1440,110 L1440,220 L0,220Z" fill="#9FD3CF" opacity=".7"/>' +
      '<path d="M0,180 C70,130 110,110 160,160 C210,100 260,90 300,150 C350,110 400,120 450,165 C520,95 580,90 640,160 C700,120 760,125 820,170 C880,110 940,105 1000,165 C1060,130 1120,130 1180,170 C1240,120 1300,115 1360,160 C1400,140 1420,140 1440,150 L1440,220 L0,220Z" fill="#3FA6A0"/>' +
      '<path d="M0,205 C120,185 240,195 360,200 C520,185 680,200 840,198 C1000,186 1160,200 1300,196 C1380,192 1420,196 1440,198 L1440,220 L0,220Z" fill="#0F8B8D"/>' +
      "</svg>";
  };

  /* Bìa / ảnh tạm tự vẽ (khi chưa có ảnh thật) */
  XC.coverSVG = function (title, sub, color, opts) {
    opts = opts || {};
    var w = opts.w || 600, h = opts.h || 800;
    var lines = XC.wrap(title, opts.wrapAt || 18).slice(0, 4);
    var ty = h * 0.18;
    var txt = lines.map(function (l, i) {
      return '<text x="' + w / 2 + '" y="' + (ty + i * (h * 0.07)) + '" text-anchor="middle" font-family="Be Vietnam Pro,Arial" font-weight="900" font-size="' + (h * 0.055) + '" fill="#fff">' + XC.esc(l) + "</text>";
    }).join("");
    var cols = ["#0F8B8D", "#F2B705", "#E8702A", "#2F6FD0"];
    var cx = w / 2, cy = h * 0.6, s = Math.min(w, h) * 0.0014;
    var pin = '<g transform="translate(' + (cx - 200 * s) + "," + (cy - 200 * s) + ") scale(" + s + ')">' + cols.map(function (c, i) {
      return '<g transform="rotate(' + (i * 90 + (opts.rot || 0)) + ' 200 200)"><path d="' + BLADE + '" fill="' + c + '" stroke="#fff" stroke-width="6"/></g>';
    }).join("") + '<circle cx="200" cy="200" r="40" fill="#1E2A2F" stroke="#fff" stroke-width="8"/></g>';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + color + '"/><stop offset="1" stop-color="#1E2A2F"/></linearGradient></defs>' +
      '<rect width="' + w + '" height="' + h + '" fill="url(#g)"/>' +
      '<path d="M0,' + h * 0.86 + " C" + w * 0.1 + "," + h * 0.7 + " " + w * 0.2 + "," + h * 0.72 + " " + w * 0.3 + "," + h * 0.82 + " C" + w * 0.42 + "," + h * 0.66 + " " + w * 0.55 + "," + h * 0.68 + " " + w * 0.65 + "," + h * 0.83 + " C" + w * 0.78 + "," + h * 0.7 + " " + w * 0.9 + "," + h * 0.72 + " " + w + "," + h * 0.8 + " L" + w + "," + h + " L0," + h + 'Z" fill="#000" opacity=".22"/>' +
      pin + txt +
      (sub ? '<text x="' + w / 2 + '" y="' + h * 0.93 + '" text-anchor="middle" font-family="Be Vietnam Pro,Arial" font-weight="700" font-size="' + h * 0.032 + '" fill="#FFE08A">' + XC.esc(sub) + "</text>" : "") +
      (opts.demo ? '<text x="' + (w - 16) + '" y="30" text-anchor="end" font-family="Arial" font-weight="700" font-size="' + h * 0.025 + '" fill="#fff" opacity=".8">ẢNH TẠM</text>' : "") +
      "</svg>";
    return XC.svgUri(svg);
  };

  /* Trang truyện minh họa tạm */
  XC.comicPageSVG = function (ep, idx, text, total) {
    var w = 600, h = 860, cols = ["#0F8B8D", "#F2B705", "#E8702A", "#2F6FD0"], c = cols[idx % 4];
    var lines = XC.wrap(text, 26);
    var bub = lines.map(function (l, i) { return '<text x="300" y="' + (170 + i * 34) + '" text-anchor="middle" font-family="Be Vietnam Pro,Arial" font-size="25" font-weight="700" fill="#1E2A2F">' + XC.esc(l) + "</text>"; }).join("");
    var bh = 60 + lines.length * 34;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '">' +
      '<rect width="600" height="860" fill="#FFFDF6"/><rect x="24" y="24" width="552" height="812" rx="10" fill="#fff" stroke="#1E2A2F" stroke-width="5"/>' +
      '<rect x="24" y="24" width="552" height="812" rx="10" fill="' + c + '" opacity=".10"/>' +
      '<path d="M24,640 C100,520 160,500 220,600 C280,470 360,470 420,590 C480,520 540,520 576,600 L576,836 L24,836Z" fill="#3FA6A0" opacity=".55"/>' +
      '<path d="M24,720 C140,650 240,690 330,700 C430,660 520,690 576,700 L576,836 L24,836Z" fill="#0F8B8D" opacity=".7"/>' +
      '<g transform="translate(300 560)"><circle cx="0" cy="-90" r="46" fill="#F6D2B0" stroke="#1E2A2F" stroke-width="4"/><path d="M-46,-100 C-40,-150 40,-150 46,-100 C30,-120 -30,-120 -46,-100Z" fill="#1E2A2F"/><circle cx="-16" cy="-90" r="5" fill="#1E2A2F"/><circle cx="16" cy="-90" r="5" fill="#1E2A2F"/><path d="M-14,-66 Q0,-56 14,-66" stroke="#1E2A2F" stroke-width="4" fill="none"/><path d="M-62,60 C-62,-62 62,-62 62,60Z" fill="' + c + '" stroke="#1E2A2F" stroke-width="4"/></g>' +
      '<rect x="70" y="110" width="460" height="' + bh + '" rx="30" fill="#fff" stroke="#1E2A2F" stroke-width="4"/><path d="M280,' + (110 + bh - 2) + ' L300,' + (110 + bh + 40) + ' L320,' + (110 + bh - 2) + 'Z" fill="#fff" stroke="#1E2A2F" stroke-width="4"/><rect x="282" y="' + (110 + bh - 6) + '" width="36" height="8" fill="#fff"/>' + bub +
      '<text x="48" y="70" font-family="Arial" font-weight="800" font-size="20" fill="#1E2A2F">' + XC.esc(ep) + '</text><text x="552" y="70" text-anchor="end" font-family="Arial" font-weight="700" font-size="18" fill="#7C8A8F">Trang ' + (idx + 1) + "/" + total + "</text>" +
      '<text x="300" y="818" text-anchor="middle" font-family="Arial" font-size="15" fill="#fff">TRANG MINH HỌA TẠM – thay bằng trang truyện thật</text></svg>';
    return XC.svgUri(svg);
  };

  /* Một tháng lịch 2027 */
  XC.monthSVG = function (year, m, message) {
    var names = ["THÁNG 1", "THÁNG 2", "THÁNG 3", "THÁNG 4", "THÁNG 5", "THÁNG 6", "THÁNG 7", "THÁNG 8", "THÁNG 9", "THÁNG 10", "THÁNG 11", "THÁNG 12"];
    var cols = ["#0F8B8D", "#F2B705", "#E8702A", "#2F6FD0"], c = cols[m % 4];
    var first = new Date(year, m, 1).getDay(); first = (first + 6) % 7; // T2 = 0
    var days = new Date(year, m + 1, 0).getDate();
    var W = 800, H = 560, gx = 330, gy = 150, cw = 64, ch = 58;
    var head = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map(function (d, i) {
      return '<text x="' + (gx + i * cw + cw / 2) + '" y="' + (gy - 14) + '" text-anchor="middle" font-family="Arial" font-weight="800" font-size="18" fill="' + (i === 6 ? "#E8702A" : "#4A5A60") + '">' + d + "</text>";
    }).join("");
    var cells = "";
    for (var d = 1; d <= days; d++) {
      var p = first + d - 1, r = Math.floor(p / 7), col = p % 7;
      cells += '<text x="' + (gx + col * cw + cw / 2) + '" y="' + (gy + r * ch + 34) + '" text-anchor="middle" font-family="Arial" font-weight="700" font-size="24" fill="' + (col === 6 ? "#E8702A" : "#1E2A2F") + '">' + d + "</text>";
    }
    var msg = XC.wrap((message || "").replace(/^Tháng \d+\s*–\s*([^:]+:\s*)?/, ""), 20).map(function (l, i) {
      return '<text x="40" y="' + (330 + i * 32) + '" font-family="Be Vietnam Pro,Arial" font-weight="700" font-size="24" fill="#fff">' + XC.esc(l) + "</text>";
    }).join("");
    var tag = (message || "").match(/–\s*([^:]+):/);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '">' +
      '<rect width="800" height="560" fill="#FFFBF2"/><rect x="0" y="0" width="300" height="560" fill="' + c + '"/>' +
      '<path d="M0,500 C60,440 100,430 150,480 C200,420 250,430 300,470 L300,560 L0,560Z" fill="#000" opacity=".18"/>' +
      '<text x="40" y="90" font-family="Arial" font-weight="900" font-size="22" fill="#fff" opacity=".85">XOAY CHIỀU ' + year + "</text>" +
      '<text x="40" y="170" font-family="Be Vietnam Pro,Arial" font-weight="900" font-size="52" fill="#fff">' + names[m] + "</text>" +
      (tag ? '<rect x="40" y="200" rx="16" width="' + (tag[1].length * 17 + 30) + '" height="40" fill="#fff"/><text x="55" y="228" font-family="Arial" font-weight="900" font-size="22" fill="' + c + '">' + XC.esc(tag[1].trim()) + "</text>" : "") +
      msg + head + cells +
      '<text x="' + (W - 30) + '" y="' + (H - 24) + '" text-anchor="end" font-family="Arial" font-size="15" fill="#7C8A8F">Đổi cách khi có căn cứ, giữ mục tiêu học tập</text></svg>';
    return svg;
  };
})();
