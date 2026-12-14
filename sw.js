// Funzionamento senza internet: salva i file dell'app nel dispositivo.
const VERSIONE = 'pb-v24';
const FILE = [
  './', './index.html', './css/app.css', './manifest.webmanifest',
  './js/app.js', './js/calcolo.js', './js/ingredienti.js', './js/regole.js', './js/modelli.js', './js/store.js', './js/procedimento.js', './js/pdf.js', './js/vendor/jspdf.umd.min.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== VERSIONE).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
// Prima la rete (per avere gli aggiornamenti), poi la copia salvata se manca internet.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => { const copia = r.clone(); caches.open(VERSIONE).then((c) => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
  );
});
