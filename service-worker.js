const CACHE = "borbook-v10";
const FICHIERS = ["./", "./manifest.json", "./icon-192.png", "./icon-512.png"];

// Enlève l'étiquette "redirigé" : sinon Chrome refuse d'ouvrir la page (ERR_FAILED)
async function propre(r) {
  if (!r.redirected) return r;
  return new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers });
}

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(FICHIERS.map((u) => fetch(u, { cache: "no-cache" }).then(propre).then((r) => r.ok && c.put(u, r)).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

// Toujours la dernière version si internet marche, sinon la copie gardée
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const nav = req.mode === "navigate";
  e.respondWith(
    fetch(nav ? req.url : req, { cache: "no-cache" })
      .then(propre)
      .then((r) => {
        if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put(nav ? "./" : req, copie)); }
        return r;
      })
      .catch(() => caches.match(nav ? "./" : req).then((r) => r || caches.match("./")))
  );
});
