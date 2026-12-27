// Conserva l'app sul telefono, così si apre anche senza rete.
// A ogni pubblicazione va cambiata VERSIONE.
const VERSIONE = '1.12.0';
const PREFISSO = 'giardini-app-';
const CACHE = PREFISSO + VERSIONE;
const FILE = [
  './', 'index.html', 'config.js', 'manifest.webmanifest', 'css/app.css', 'font/archivo.woff2',
  'js/app.js', 'js/db.js', 'js/util.js', 'js/dati.js', 'js/stato.js', 'js/listino.js',
  'js/impostazioni.js', 'js/carta.js', 'js/botanica.js', 'js/scambio.js', 'js/guida.js',
  'js/backup.js', 'js/cantieri.js', 'js/foto.js', 'js/misure.js', 'js/catalogo.js', 'js/piante.js',
  'js/render.js', 'js/gemini.js', 'js/disegni.js', 'js/preventivi.js', 'js/documenti.js', 'js/quaderno.js', 'js/meteo.js', 'js/comuni.js', 'js/periodici.js', 'js/giro.js', 'js/fatture.js', 'js/rapportini.js', 'js/stima.js', 'js/arboricoltura.js',
  'vendor/pdf-lib.min.js', 'vendor/docx.min.js',
  'vendor/exceljs.min.js', 'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs',
  'icone/icona-192.png', 'icone/icona-512.png', 'icone/icona-maschera-512.png',
];

// Le foto delle piante stanno a parte, così un aggiornamento non le scarica di nuovo. Se ne cambia una, cambiare il numero.
const CACHE_FOTO = 'giardini-foto-1';
const FOTO = `
  prunus-laurocerasus photinia-x-fraseri carpinus-betulus buxus-sempervirens
  taxus-baccata viburnum-tinus pyracantha-coccinea nandina-domestica
  ilex-aquifolium euonymus-japonicus hydrangea-macrophylla hydrangea-paniculata
  hydrangea-quercifolia camellia-japonica spiraea-japonica forsythia-x-intermedia
  hibiscus-syriacus abelia-x-grandiflora cornus-alba weigela-florida
  rosa-rugosa lavandula-angustifolia salvia-nemorosa hosta
  hemerocallis pennisetum-alopecuroides miscanthus-sinensis echinacea-purpurea
  nepeta-x-faassenii heuchera hylotelephium-spectabile vinca-minor
  pachysandra-terminalis ajuga-reptans hedera-helix cotoneaster-dammeri
  hypericum-calycinum thymus-serpyllum juniperus-horizontalis acer-palmatum
  lagerstroemia-indica betula-pendula acer-campestre magnolia-grandiflora
  magnolia-x-soulangeana cercis-siliquastrum liquidambar-styraciflua tilia-cordata
  prunus-serrulata ginkgo-biloba trachelospermum-jasminoides wisteria-sinensis
  clematis parthenocissus-tricuspidata jasminum-nudiflorum hydrangea-petiolaris
`.trim().split(/\s+/).map(n => `img/piante/${n}.webp`);

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await (await caches.open(CACHE)).addAll(FILE.map(f => new Request(f, { cache: 'reload' })));
    const foto = await caches.open(CACHE_FOTO);
    const mancano = [];
    for (const f of FOTO) if (!await foto.match(f)) mancano.push(f);
    await foto.addAll(mancano);
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const nome of await caches.keys()) {
      if ((nome.startsWith(PREFISSO) && nome !== CACHE) || (nome.startsWith('giardini-foto-') && nome !== CACHE_FOTO)) await caches.delete(nome);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'aggiorna') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(url.pathname.includes('/img/piante/') ? CACHE_FOTO : CACHE);
    const chiave = e.request.mode === 'navigate' ? 'index.html' : e.request;
    return (await cache.match(chiave, { ignoreSearch: true })) || fetch(e.request);
  })());
});
