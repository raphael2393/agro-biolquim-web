/* Facturación Agrobiolquim — service worker.
   Primero internet (para recibir siempre la última versión); sin conexión usa la copia guardada. */
const VERSION = 'agb-fact-v2';
const PRECACHE = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'js/app.js', 'js/config.js', 'js/store.js', 'js/util.js', 'js/calc.js', 'js/defaults.js', 'js/ui.js',
  'js/layout.js', 'js/barcode.js', 'js/render-html.js', 'js/render-pdf.js',
  'js/qr.js', 'js/ver.js', 'ver.html', 'vendor/qrcode.mjs',
  'js/views/editor.js', 'js/views/listas.js', 'js/views/historial.js', 'js/views/config.js',
  'vendor/jspdf.umd.min.js', 'vendor/jspdf.plugin.autotable.min.js',
  'img/logo-ui.png', 'img/logo-doc.jpg',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('agb-fact-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((r) => {
        if (r.ok) { const c = r.clone(); caches.open(VERSION).then((x) => x.put(req, c)); }
        return r;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
