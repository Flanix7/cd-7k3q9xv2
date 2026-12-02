// Cozy Dice service worker.
// Web/PWA : réseau d'abord (mises à jour automatiques), cache en secours (hors-ligne).
// APK (localhost) : cache "live" (mises à jour téléchargées) d'abord, sinon fichiers embarqués.
const CACHE = 'cozydice-v1', LIVE = 'cozy-live';
const APP = self.location.hostname === 'localhost';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== LIVE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; const u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (APP) {
    e.respondWith(caches.open(LIVE).then(c => c.match(r.url.split('?')[0]).then(m => m || c.match(r.url))).then(m => m || fetch(r)));
    return;
  }
  e.respondWith(fetch(r).then(res => { if (res && res.ok) { const c = res.clone(); caches.open(CACHE).then(ch => ch.put(r, c)); } return res; }).catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
});
