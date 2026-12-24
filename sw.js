// Keeps the game's own files on the device so it opens without internet.
// Change the version when you change any file, so devices pick it up.
const V = 'alphabet-11';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
// The letters' font comes from Google Fonts once, while online, and is kept too. Without it the game still works, in the device's own font.
const FONT = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&display=swap';
const isFont = u => u.startsWith('https://fonts.googleapis.com/') || u.startsWith('https://fonts.gstatic.com/');
const keepFont = async c => {
  const r = await fetch(FONT);
  if (!r.ok) return;
  const css = await r.clone().text();
  await c.put(FONT, r);
  const urls = [...new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]))];
  await Promise.all(urls.map(async u => { const f = await fetch(u); if (f.ok) await c.put(u, f); }));
};
self.addEventListener('install', e => e.waitUntil(
  caches.open(V).then(async c => {
    await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    await keepFont(c).catch(() => {});
  }).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('alphabet-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = e.request.url;
  if (e.request.method !== 'GET') return;
  if (isFont(u)) {
    e.respondWith(caches.match(u, { ignoreVary: true }).then(r => r || fetch(e.request).then(async f => {
      if (f.ok) { const k = f.clone(); await caches.open(V).then(c => c.put(u, k)).catch(() => {}); }
      return f;
    })));
    return;
  }
  if (!u.startsWith(self.registration.scope)) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
