// sw.js — Service Worker · Cardápio Semanal · Silyka Vision™
const CACHE = "cardapio-v1";

// Recursos a guardar em cache na instalação
const PRECACHE = [
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  // React + ReactDOM (UMD)
  "https://unpkg.com/react@18/umd/react.production.min.js",
  "https://unpkg.com/react-dom@18/umd/react-dom.production.min.js",
  // Babel standalone (para JSX em runtime)
  "https://unpkg.com/@babel/standalone/babel.min.js"
];

// ── Instalação: guarda tudo em cache ─────────────────────────────────────────
self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(cache => {
      // Tenta guardar cada recurso; se falhar (offline), continua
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
  // Não intercepta chamadas à API Anthropic (sempre precisam de rede)
  if (event.request.url.includes("api.anthropic.com")) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      // Não está em cache — vai à rede e guarda para a próxima vez
      return fetch(event.request)
        .then(response => {
          // Só guarda respostas válidas de GET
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
          // Offline e não está em cache: devolve a página principal
          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }
        });
    })
  );
});
