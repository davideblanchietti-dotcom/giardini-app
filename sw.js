// Conserva l'app sul telefono, così si apre anche senza rete.
// A ogni pubblicazione va cambiata VERSIONE.
const VERSIONE = '1.3.0';
const PREFISSO = 'giardini-app-';
const CACHE = PREFISSO + VERSIONE;
const FILE = [
  './', 'index.html', 'config.js', 'manifest.webmanifest', 'css/app.css', 'font/archivo.woff2',
  'js/app.js', 'js/db.js', 'js/util.js', 'js/dati.js', 'js/stato.js', 'js/listino.js',
  'js/impostazioni.js', 'js/carta.js', 'js/scambio.js', 'js/guida.js',
  'js/backup.js', 'js/cantieri.js', 'js/foto.js', 'js/misure.js', 'js/catalogo.js', 'js/piante.js',
  'vendor/exceljs.min.js', 'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs',
  'icone/icona-192.png', 'icone/icona-512.png', 'icone/icona-maschera-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const nome of await caches.keys()) {
      if (nome.startsWith(PREFISSO) && nome !== CACHE) await caches.delete(nome);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'aggiorna') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const chiave = e.request.mode === 'navigate' ? 'index.html' : e.request;
    return (await cache.match(chiave, { ignoreSearch: true })) || fetch(e.request);
  })());
});
