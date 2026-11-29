// ---------- service worker ----------
// Při každé změně souborů aplikace zvyš CACHE_V. Nový soubor přidej do FILES.
// Soubory se berou jen z cache dané verze – nová verze přijde celá najednou, nikdy napůl.
const CACHE_V = 'bd-18';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/app.js', './js/data.js', './js/game.js', './js/gen.js', './js/i18n.js', './js/pwa.js',
  './js/solver.js', './js/store.js', './js/ui.js', './js/ui-num.js', './js/ui-word.js', './js/util.js',
  './js/worker.js', './js/words.js', './js/dict.js', './js/match.js', './js/net.js', './js/ui-match.js',
  './js/update.js', './js/levels.js', './js/progress.js', './js/ui-prog.js', './js/daily.js', './js/ui-daily.js',
  './js/ui-rapid.js', './js/events.js', './js/stats.js', './js/sfx.js', './js/ui-stats.js',
  './js/challenge.js', './js/ui-challenge.js', './js/friends.js', './js/ui-friends.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' obejde mezipaměť prohlížeče (GitHub Pages posílá max-age 10 min)
  e.waitUntil(caches.open(CACHE_V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
  // nečeká se na skipWaiting – nová verze se aktivuje až na pokyn z lišty v aplikaci
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bd-') && k !== CACHE_V).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });

// nejdřív z cache; co v ní není (např. seznamy slov), stáhne se a uloží
// cizí adresy (server tabulky) a jiné než GET požadavky se necachují
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE_V).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') c.put(req, res.clone());
    return res;
  }));
});
