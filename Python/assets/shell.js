/* Theme button, offline support and small page helpers used by every new page. */
(function () {
  'use strict';
  const root = document.documentElement, b = document.getElementById('theme-toggle');
  function label() { const dark = root.dataset.theme === 'dark'; if (b) { b.textContent = dark ? 'Light screen' : 'Dark screen'; } }
  if (b) b.addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('sh-theme', root.dataset.theme); } catch (_) { /* not saved */ } label(); }); label();
  const menu = document.querySelector('.menu');
  if (menu) {
    document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
    menu.addEventListener('toggle', () => { document.body.classList.toggle('menu-open', menu.open); });
  }
  /* Back to top: shown when the reader starts to scroll up, so that it does not cover the text. */
  const up = document.createElement('button'); up.type = 'button'; up.className = 'to-top'; up.textContent = '↑ Top'; up.hidden = true; up.setAttribute('aria-label', 'Go to the top of the page');
  up.addEventListener('click', () => window.scrollTo(0, 0)); document.body.append(up); let waiting = false, last = 0;
  window.addEventListener('scroll', () => { if (waiting) return; waiting = true; requestAnimationFrame(() => { waiting = false; const y = window.scrollY; if (Math.abs(y - last) < 6) return; up.hidden = y > last || y < window.innerHeight * 2; last = y; }); }, { passive: true });
  /* Wide tables: say that there is more on the right. */
  if (window.IntersectionObserver) {
    const seen = new WeakSet(), look = new IntersectionObserver(list => list.forEach(e => {
      const t = e.target; if (!e.isIntersecting || seen.has(t)) return; seen.add(t); look.unobserve(t);
      let box = t; while (box && box !== document.body && !(box.scrollWidth > box.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(box).overflowX))) box = box.parentElement;
      if (!box || box === document.body || box.previousElementSibling && box.previousElementSibling.classList.contains('swipe')) return;
      const p = document.createElement('p'); p.className = 'swipe'; p.textContent = t.tagName === 'PRE' ? 'Slide the code sideways to see all of it →' : 'Slide the table sideways to see all of it →'; box.before(p); box.tabIndex = 0;
    }));
    const focusable = n => requestAnimationFrame(() => n.querySelectorAll('.table-scroll,.overflow-x-auto,pre,table').forEach(x => { if (x.scrollWidth > x.clientWidth && x.tabIndex < 0 && /auto|scroll/.test(getComputedStyle(x).overflowX)) x.tabIndex = 0; }));
    const add = n => { if (n.querySelectorAll) { focusable(n); n.querySelectorAll('table,.question-body pre').forEach(t => look.observe(t)); } };
    add(document); document.addEventListener('toggle', e => { if (e.target.open) focusable(e.target); }, true); new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(add))).observe(document.body, { childList: true, subtree: true });
  }
  /* The first visit loads its files before offline support is ready. Save them too, so that this page opens again without the Internet. */
  const version = (document.currentScript && new URL(document.currentScript.src).search) || '';
  async function saveOpenPage() {
    const scope = new URL('./', location.href).href, cache = await caches.open('sh-pages');
    const loaded = performance.getEntriesByType('resource').map(x => x.name).filter(x => x.startsWith(scope + 'assets/') && !x.includes('/assets/vendor/'));
    for (const url of new Set([location.href.split('#')[0].split('?')[0], ...loaded])) if (!(await cache.match(url))) { const r = await fetch(url); if (r.ok) await cache.put(url, r); }
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    const first = !navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').then(() => first && navigator.serviceWorker.ready).then(ready => { if (ready) setTimeout(() => saveOpenPage().catch(() => { /* storage full or connection lost */ }), 1000); }).catch(() => { /* pages still work online */ });
  }
  const print = document.getElementById('print-page'); if (print) print.addEventListener('click', () => window.print());
  const save = document.getElementById('save-offline'), said = document.getElementById('offline-status');
  if (save) {
    if (!('caches' in window)) { save.hidden = true; if (said) said.textContent = 'This browser cannot save pages for offline use.'; }
    save.addEventListener('click', async () => {
      save.disabled = true; const withPython = document.getElementById('offline-python').checked;
      try {
        const list = await (await fetch('assets/offline.json' + version)).json(); const files = list.core.concat(withPython ? list.python : []); const cache = await caches.open('sh-pages'), fixed = await caches.open(list.vendor); let n = 0, failed = 0;
        for (let i = 0; i < files.length; i += 4) { await Promise.all(files.slice(i, i + 4).map(async f => { try { const big = /^(assets\/vendor|image)\//.test(f), url = big || !f.startsWith('assets/') ? f : f + version; if (big && (await fixed.match(url))) { n++; return; } const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw Error(); await (big ? fixed : cache).put(url, r); } catch (_) { failed++; } n++; })); said.textContent = 'Saving file ' + n + ' of ' + files.length + '…'; }
        said.textContent = failed ? failed + (failed === 1 ? ' file' : ' files') + ' could not be saved. Check your connection and try again.' : 'Saved. The site now opens without the Internet on this device.';
      } catch (_) { said.textContent = 'Could not save. Check your connection and free storage, then try again.'; }
      save.disabled = false;
    });
  }
  document.querySelectorAll('[data-syllabus]').forEach(list => {
    let done; try { done = new Set(JSON.parse(localStorage.getItem('sh-syllabus') || '[]')); } catch (_) { done = new Set(); }
    const boxes = [...list.querySelectorAll('input[type=checkbox]')], out = list.querySelector('.syl-count'); const count = () => { out.textContent = boxes.filter(x => x.checked).length + ' of ' + boxes.length + ' topics done'; };
    boxes.forEach(x => { x.checked = done.has(x.value); x.addEventListener('change', () => { let now; try { now = new Set(JSON.parse(localStorage.getItem('sh-syllabus') || '[]')); } catch (_) { now = new Set(); } if (x.checked) now.add(x.value); else now.delete(x.value); try { localStorage.setItem('sh-syllabus', JSON.stringify([...now])); } catch (_) { if (window.SHChapter) window.SHChapter.notSaved(); } count(); }); }); count();
  });
})();
