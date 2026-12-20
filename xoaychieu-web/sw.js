/* Dọn service worker cũ của Xoay Chiều 4.0 (bản hash SPA trước đây).
   Bản website mới chạy thuần tĩnh không cần cache offline; worker này tự xoá cache và tự gỡ đăng ký. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    try {
      var keys = await caches.keys();
      await Promise.all(keys.map(function (k) { return caches.delete(k); }));
    } catch (e) {}
    try { await self.registration.unregister(); } catch (e) {}
    var clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach(function (c) { try { c.navigate(c.url); } catch (e) {} });
  })());
});
