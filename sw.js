/* SciLINEAR LiveLab service worker v3.7.3
   只快取空白表單頁本身（livelab.html / manifest / icons），
   讓加入主畫面後可離線開啟。任務資料在 URL fragment（# 之後），
   不會送到伺服器，也不會進快取；草稿存在瀏覽器 localStorage。
   註冊條件：https 或 localhost，且 sw.js 與 livelab.html 同目錄。 */
"use strict";
var CACHE = "scilinear-livelab-v3.7.3";
var CORE = ["./livelab.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", function (ev) {
  ev.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener("activate", function (ev) {
  ev.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (ev) {
  var req = ev.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* 不碰外部資源 */
  var isPage = req.mode === "navigate" || url.pathname.endsWith("livelab.html");
  if (isPage) {
    /* 頁面 network-first：有網拿新版，沒網用快取的空白表單 */
    ev.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put("./livelab.html", copy); });
        return res;
      }).catch(function () {
        return caches.match("./livelab.html", { ignoreSearch: true });
      })
    );
    return;
  }
  ev.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(req);
    })
  );
});
