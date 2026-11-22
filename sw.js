// Change VERSION à chaque mise à jour pour forcer le rafraîchissement.
const VERSION = "chaine-v3";
const FILES = ["./", "index.html", "commun.js", "manifest.json", "icon-192.png", "icon-512.png", "img/cerveau.png", "img/ampoule.png", "img/trophee.png", "img/manette.png", "img/cube.png", "img/graphique.png", "img/etincelles.png", "img/plume.png", "img/info.png", "img/cloche.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("chaine-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return; // Supabase et CDN : jamais en cache
  e.respondWith(
    fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html")))
  );
});
