// sw.js — Service Worker · Cardápio Semanal · Silyka Vision™
const CACHE = "cardapio-v2";

const PRECACHE = [
  "/silykane-cardapio-maputo/",
  "/silykane-cardapio-maputo/index.html",
  "/silykane-cardapio-maputo/manifest.json",
  "/silykane-cardapio-maputo/icon-192.png",
  "/silykane-cardapio-maputo/icon-512.png",
  "https://unpkg.com/react@18/umd/react.production.min.js",
  "https://unpkg.com/react-dom@18/umd/react-dom.production.min.js",
  "https://unpkg.com/@babel/standalone/babel.min.js"
];

// ── Instalação: guarda tudo em cache ─────────────────────────────────────────
self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(cache => {
      return Promise.allSettled(
        PRECACHE.map(url =>
          cache.add(url).catch(() => console.warn("SW: não cacheado:", url))
        )
      );
    })
  );
});

// ── Activação: remove caches antigos ─────────────────────────────────────────
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE).map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ── Fetch: cache-first, fallback para rede ────────────────────────────────────
self.addEventListener("fetch", event => {
  if (event.request.url.includes("api.anthropic.com")) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request)
        .then(response => {
          if (
            response.ok &&
            event.request.method === "GET" &&
            !event.request.url.includes("chrome-extension")
          ) {
            const clone = response.clone();
            caches.open(CACHE).then(cache => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => {
          if (event.request.mode === "navigate") {
            return caches.match("/silykane-cardapio-maputo/index.html");
          }
        });
    })
  );
});
