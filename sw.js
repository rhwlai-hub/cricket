// The offline copy (version 64): the service worker for the GitHub Pages
// site, which build.js writes to site/sw.js with this build's cache name and
// files. The first visit saves the game on the phone; after that it opens
// from the saved copy, with or without a connection. A new build changes this
// file (its cache name), so the phone fetches it, saves the new version and
// deletes the old: the update shows the next time the game is opened.
const CACHE = 'cricket-bfb06bf57da0';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png'];
// The page's font, saved the first time it loads (the game falls back to a
// system font until then).
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== 'fonts').map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open('fonts').then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  if (url.origin !== self.location.origin) return;
  // The game's own files: the saved copy first, the network if it isn't saved.
  e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })
    .then((hit) => hit || (req.mode === 'navigate' ? c.match('./index.html') : null))
    .then((hit) => hit || fetch(req))));
});
