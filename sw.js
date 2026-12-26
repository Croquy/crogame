// Service worker de Crogame : réseau d'abord, cache en secours (hors ligne).
const CACHE = 'crogame-v1'; // on revalide toujours auprès du serveur (sinon le cache HTTP de 10 min sert une vieille version)
// croquy.github.io héberge aussi My Tools : les caches sont communs à tout le domaine, donc on n'efface que les nôtres (préfixe crogame-).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('crogame-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const r = e.request;
  // Three.js de Circuit Néon (CDN, version figée dans l'adresse) : cache d'abord, pour que le jeu installé marche hors connexion.
  if (r.method === 'GET' && r.url.startsWith('https://cdn.jsdelivr.net/npm/three@')) {
    e.respondWith(caches.match(r.url).then(m => m || fetch(r).then(res => {
      if (res.ok && res.type !== 'opaque') { const c = res.clone(); caches.open(CACHE).then(k => k.put(r.url, c)); }
      return res;
    })));
    return;
  }
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    // cache: 'no-cache' : le navigateur redemande toujours au serveur (réponse 304 légère si rien n'a changé).
    fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || caches.match(new URL('index.html', self.registration.scope).href)))
  );
});
