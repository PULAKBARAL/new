/* Offline support.
   Pages: newest copy first, saved copy when there is no connection or it is very slow.
   Files with ?v=... belong to one version of the site and never change, so the saved copy is used first. This keeps a page
   and its files on the same version during an update.
   Large fixed files (Python, SQL, images): saved copy first. PDFs are never saved automatically.
   Change VENDOR when a file under assets/vendor or image changes. */
const PAGES = 'sh-pages', VENDOR = 'sh-vendor-1';
const START = ['python.html', 'offline.html', 'assets/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(PAGES).then(c => c.addAll(START)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('sh-vendor-') && n !== VENDOR).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
const plain = url => url.split('#')[0].split('?')[0];
const any = url => caches.match(plain(url), { ignoreSearch: true }).then(r => r || null);
const keep = (cache, key, r) => caches.open(cache).then(c => c.put(key, r)).catch(() => { /* storage full: the page still works online */ });
async function page(e, isPage) {
  const request = e.request;
  const saved = any(request.url); let timer;
  const net = fetch(request).then(r => { if (r.ok && r.type === 'basic') e.waitUntil(keep(PAGES, plain(request.url), r.clone())); return r; });
  e.waitUntil(net.catch(() => { /* no connection */ }));
  try {
    const have = await saved; if (!have) return await net;
    return await Promise.race([net, new Promise(ok => { timer = setTimeout(() => ok(have), 4000); })]);
  } catch (_) { return (await saved) || (isPage ? (await caches.match('offline.html')) : Response.error()); } finally { clearTimeout(timer); }
}
async function versioned(e) {
  const request = e.request;
  const cache = await caches.open(PAGES), saved = await cache.match(request.url); if (saved) return saved;
  try {
    const r = await fetch(request);
    if (r.ok && r.type === 'basic') { const copy = r.clone(); e.waitUntil(cache.put(request.url, copy).then(() => cache.keys(request.url, { ignoreSearch: true })).then(all => Promise.all(all.filter(x => x.url !== request.url).map(x => cache.delete(x)))).catch(() => { /* storage full */ })); }
    return r;
  } catch (_) { return (await any(request.url)) || Response.error(); }
}
async function fixed(e) { const request = e.request, saved = await caches.open(VENDOR).then(c => c.match(plain(request.url))); if (saved) return saved; const r = await fetch(request); if (r.ok && r.type === 'basic') e.waitUntil(keep(VENDOR, plain(request.url), r.clone())); return r; }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname) || u.pathname.endsWith('.pdf')) return;
  e.respondWith(/\/assets\/vendor\/|\/image\//.test(u.pathname) ? fixed(e) : u.searchParams.has('v') ? versioned(e) : page(e, e.request.mode === 'navigate'));
});
