/* Bộ nhớ đệm ngoại tuyến: lần đầu mở web có mạng, các lần sau vẫn trình diễn được khi mất mạng.
   Khi cập nhật nội dung lớn, đổi số phiên bản bên dưới. */
var CACHE = "xoaychieu-v4.1";
var CORE = ["./", "index.html", "assets/css/style.css", "assets/css/data-console.css", "assets/icon.svg", "manifest.webmanifest",
  "assets/vendor/qrcode.js", "assets/js/preview.js", "assets/js/core.js", "assets/js/app.js", "assets/js/cards.js",
  "assets/js/challenge.js", "assets/js/survey.js", "assets/js/dashboard.js",
  "data/config.js", "data/content.js", "data/challenge.js", "data/survey.js", "data/results.js", "data/results-demo.js"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  var sameOrigin = url.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !font) return; // không lưu nhật ký, YouTube, Facebook...
  if (req.headers.get("range")) return; // video phát trực tiếp
  e.respondWith(fetch(req).then(function (res) {
    if (res && (res.ok || res.type === "opaque") && !/\.(mp4|webm)$/i.test(url.pathname)) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
    return res;
  }).catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match("index.html"); }); }));
});
