const VERSION = 'imperium-v51';
const CORE = ['./', 'index.html', 'guard.js', 'vendor/fonts/cinzel-latin-500-normal.woff2', 'vendor/fonts/cinzel-latin-700-normal.woff2', 'vendor/fonts/archivo-latin-wdth-normal.woff2', 'styles.css', 'app.js', 'motion.js', 'food.js', 'ejercicios.js', 'ejercicios3d.js', 'config.js', 'manifest.webmanifest',
  'vendor/chart.umd.min.js', 'vendor/supabase.min.js', 'vendor/three.module.min.js', 'icons/favicon-48.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'img/guerrero.webp', 'img/torso.webp', 'img/torso2.webp', 'img/augusto.webp', 'img/joven.webp'];

self.addEventListener('install', e => {
  // cache: 'reload' = ignora la memoria HTTP del navegador (GitHub Pages permite guardarla 10 min).
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Datos en vivo (Supabase): siempre red, nunca caché.
  if (url.hostname.endsWith('supabase.co')) return;
  const sameOrigin = url.origin === location.origin;
  if (!sameOrigin) return; // nada de terceros pasa por la caché
  // Archivos propios: red primero (para recibir actualizaciones), caché si no hay conexión.
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { // revalida siempre con el servidor
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } // un error del servidor no pisa la copia buena
    return res;
  }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

// Avisos push: alguien de tu grupo empezó a entrenar. Siempre se muestra la notificación (es lo que exige el navegador).
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { /* sin datos */ }
  const t = String(d.t || 'Imperium').slice(0, 80), b = String(d.b || '').slice(0, 160), k = String(d.k || 'imperium').slice(0, 40);
  e.waitUntil(self.registration.showNotification(t, { body: b, icon: 'icons/icon-192.png', badge: 'icons/favicon-48.png', tag: k, renotify: true, data: { go: '#/arena' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || '#/arena';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => 'focus' in x);
    if (c) { c.postMessage({ go }); return c.focus(); }
    return self.clients.openWindow('./' + go);
  }));
});
