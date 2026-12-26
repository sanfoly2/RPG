const SW_APP_VERSION = 'epicos-core-v251';
const MODEL_CACHE = 'epicos-7d-models-v4';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.map((k) => (k !== SW_APP_VERSION && k !== MODEL_CACHE) ? caches.delete(k) : Promise.resolve())
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Modelos 3D (.fbx / .glb): Cache-First no celular (instantâneo após o 1º download)
  if (/\.(fbx|glb)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(MODEL_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((netRes) => {
            if (netRes && netRes.ok) cache.put(req, netRes.clone()).catch(() => {});
            return netRes;
          });
        })
      )
    );
    return;
  }

  // HTML, JS, CSS e manifest: Network-First (sempre baixa a versão mais nova do servidor)
  if (req.mode === 'navigate' || /\.(html|js|css|json)$/i.test(url.pathname)) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((netRes) => {
          if (netRes && netRes.ok) {
            const copy = netRes.clone();
            caches.open(SW_APP_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return netRes;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('/index.html').then((r2) => r2 || new Response('Atualizando jogo... recarregue em 2s.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))))
    );
  }
});