/* Offline copy of the pages that the student opened. Newest copy first; the saved copy when there is no Internet or it is very slow.
   All caches of this section begin with "dsa-". Other sections of the site have their own caches: never delete them. */
const PAGES = 'dsa-pages-daa', FIXED = 'dsa-fixed-1', START = ['daa.html', 'offline.html'];
self.addEventListener('install', e => e.waitUntil(caches.open(PAGES).then(c => c.addAll(START)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const plain = u => { const x = new URL(u); x.search = ''; x.hash = ''; if (x.pathname.endsWith('/')) x.pathname += 'daa.html'; return x.href; };
/* the page that was open before this worker was ready sends its address and its files */
self.addEventListener('message', e => { const d = e.data || {}; if (!d.save) return; const here = u => new URL(u).origin === location.origin; if (!here(d.save) || !/\.html$|\/$/.test(new URL(d.save).pathname)) return;
  const add = (name, key, u) => caches.open(name).then(c => c.match(key).then(old => old || fetch(u).then(r => r.ok ? c.put(key, r) : null))).catch(() => {});
  e.waitUntil(Promise.all([add(PAGES, plain(d.save), plain(d.save))].concat((d.files || []).filter(here).map(u => add(FIXED, u, u)))));
});
async function page(e) {
  const key = plain(e.request.url), cache = await caches.open(PAGES), saved = cache.match(key); let timer;
  const net = fetch(e.request).then(r => { if (r.ok && r.type === 'basic') e.waitUntil(cache.put(key, r.clone()).catch(() => {})); return r; });
  const slow = new Promise(done => { timer = setTimeout(async () => { const s = await saved; if (s) done(s); }, 6000); });
  try { return await Promise.race([net, slow]); } catch (_) { return (await saved) || (await cache.match('offline.html')) || Response.error(); } finally { clearTimeout(timer); }
}
/* style sheets and scripts have ?v=... : the address changes when the file changes, so a saved copy is always the right one */
async function file(e) {
  const cache = await caches.open(FIXED), saved = await cache.match(e.request.url); if (saved) return saved; let r;
  try { r = await fetch(e.request); } catch (_) { return (await cache.match(plain(e.request.url), { ignoreSearch: true })) || Response.error(); } /* no Internet: a page that was saved before an update may use the newer file */
  if (r.ok && r.type === 'basic') { const copy = r.clone(); e.waitUntil(cache.put(e.request.url, copy).then(() => cache.keys()).then(all => Promise.all(all.filter(k => plain(k.url) === plain(e.request.url) && k.url !== e.request.url).map(k => cache.delete(k)))).catch(() => {})); } return r;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\.(pdf|zip)$/.test(u.pathname)) return;
  if (e.request.mode === 'navigate') { if (/\.html$|\/$/.test(u.pathname)) e.respondWith(page(e)); return; }
  if (/\/DSA\/assets\//.test(u.pathname)) e.respondWith(file(e));
});
