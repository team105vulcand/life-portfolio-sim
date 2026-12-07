/* Life Portfolio service worker — offline-first cache of the static export. */
const VERSION = "lp-v1";
const BASE = self.location.pathname.replace(/\/sw\.js$/, "");
const PRECACHE = ["/", "/life-map/", "/experiences/", "/simulator/", "/portfolio/", "/frontier/", "/memories/", "/review/", "/settings/", "/manifest.webmanifest", "/icon.svg"].map((p) => BASE + p);

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

// Navigations & assets: network first, fall back to cache; cache every successful same-origin GET.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match(BASE + "/") : undefined))),
  );
});
