/* My revision: questions marked for review in every chapter, mixed practice, and a progress backup. */
(function () {
  'use strict';
  const C = window.SHChapter, el = C.el, cfg = JSON.parse(document.getElementById('revision-config').textContent); const $ = id => document.getElementById(id);
  const button = (t, c, f) => { const b = el('button', t, c); b.type = 'button'; b.addEventListener('click', f); return b; };
  const cache = new Map(); const get = path => { if (!cache.has(path)) cache.set(path, C.json(path).catch(e => { cache.delete(path); throw e; })); return cache.get(path); };
  const chapterOf = new Map(); cfg.chapters.forEach(c => c.ids.forEach(id => chapterOf.set(id, c)));
  async function questions(ids) { const chapters = [...new Set(ids.map(i => chapterOf.get(i)))]; const all = (await Promise.all(chapters.flatMap(c => c.chunks.map(get)))).flat(); const by = new Map(all.map(q => [q.id, q])); return ids.map(i => by.get(i)).filter(Boolean); }
  function reviewIds() { const s = C.state(); return [...chapterOf.keys()].filter(id => s[id] && s[id].review); }
  function show(root, list, heading) { root.replaceChildren(); if (heading) root.append(el('p', heading, 'meta')); list.forEach(q => { const v = C.question(q, { fresh: true }); const h = v.article.querySelector('h3'); if (h) h.append(' · ', Object.assign(el('a', chapterOf.get(q.id).title), { href: 'chapter-' + chapterOf.get(q.id).key + '.html' })); root.append(v.article); }); }
  /* The older question pages keep their answers under the name of the page: { m: { id: { c: right?, q: first words } } }. */
  function older() {
    const box = $('older-wrong'), all = C.read(); let n = 0; box.replaceChildren();
    cfg.older.forEach(([page, title]) => {
      const m = (all[page] || {}).m || {}, ids = Object.keys(m).filter(id => m[id] && m[id].c === false); if (!ids.length) return; n += ids.length;
      const list = el('ul'); ids.forEach(id => { const li = el('li'), a = el('a', m[id].q || 'Question ' + id.replace(/^q-[a-z]+-/, '')); a.href = page + '#' + id; li.append(a); list.append(li); });
      box.append(el('h3', title), list);
    });
    if (n) box.prepend(el('p', (n === 1 ? 'One wrong answer is' : n + ' wrong answers are') + ' on the older question pages. Open the question and answer it again. When it is right, it leaves this list.')); box.hidden = !n; return n;
  }
  function overview() {
    const s = C.state(), t = $('progress-table'), used = [12, 11].flatMap(cls => cfg.chapters.filter(c => c.cls === cls)).map(c => ({ c, done: c.ids.filter(i => C.tried(s[i])).length, wrong: c.ids.filter(i => s[i] && s[i].review).length })).filter(x => x.done || x.wrong).sort((a, b) => b.wrong - a.wrong); t.replaceChildren(); $('progress-empty').hidden = !!used.length; t.hidden = !used.length;
    const h = el('tr'); ['Chapter', 'Tried', 'To try again'].forEach(x => { const c = el('th', x); c.scope = 'col'; h.append(c); }); t.append(h);
    used.forEach(({ c, done, wrong }) => { const tr = el('tr'), a = el('a', c.title), n = el('td'); a.href = 'chapter-' + c.key + '.html#practise'; n.append(a); tr.append(n, el('td', done + ' of ' + c.ids.length), el('td', wrong)); t.append(tr); });
    const n = reviewIds().length, b = $('review-start'); $('review-count').textContent = n ? 'You have ' + n + (n === 1 ? ' question' : ' questions') + ' to try again. When you answer one correctly, it leaves this list.' : older() ? 'No question from the chapters now.' : 'Nothing here now. When you get a question wrong in a chapter, a test or a mock paper, it comes here.'; if (n) older(); b.hidden = !n; b.textContent = n === 1 ? 'Try this question again' : n <= 10 ? 'Try these ' + n + ' questions again' : 'Try 10 of these ' + n + ' questions again';
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
  const LIST = 'sh-review-list'; /* the open list comes back with the Back button */
  async function retry(ids) { const root = $('review-list'); try { sessionStorage.setItem(LIST, JSON.stringify(ids)); } catch (_) { /* only a comfort */ } root.replaceChildren(el('p', 'Loading…', 'meta')); try { show(root, await questions(ids), 'Your old answers are hidden. For questions without options, compare with the answer, then remove the tick from “Keep in My revision” when you can do it without help.'); root.append(button('Show the next questions', '', () => { overview(); if (reviewIds().length) { $('review-start').click(); $('review-count').scrollIntoView({ block: 'start' }); } else root.replaceChildren(el('p', 'Your list is empty. Well done.')); })); } catch (e) { root.replaceChildren(el('p', e.message)); } }
  $('review-start').addEventListener('click', () => retry(shuffle(reviewIds()).slice(0, 10)));
  try { const nav = performance.getEntriesByType('navigation')[0], ids = JSON.parse(sessionStorage.getItem(LIST) || '[]'); if (nav && nav.type === 'back_forward' && ids.length) retry(ids); } catch (_) { /* start with an empty list */ }
  try { if (/11/.test(localStorage.getItem('sh-class'))) $('mix-class').value = '11'; } catch (_) { /* blocked */ }
  $('mix-start').addEventListener('click', async () => {
    const root = $('mix-list'), cls = +$('mix-class').value, n = +$('mix-size').value, s = C.state(); const pool = shuffle(cfg.chapters.filter(c => c.cls === cls && c.key !== 'board-pattern'));
    const ids = []; const left = pool.map(c => { const fresh = c.ids.filter(i => !(s[i] && (s[i].done || s[i].attempted))); return shuffle(fresh.length ? fresh : c.ids.slice()); }); while (ids.length < n && left.some(a => a.length)) left.forEach(a => { if (a.length && ids.length < n) ids.push(a.pop()); });
    root.replaceChildren(el('p', 'Loading…', 'meta')); try { show(root, await questions(ids), n + ' questions from different chapters. Questions you have not tried come first.'); } catch (e) { root.replaceChildren(el('p', e.message)); }
  });
  const KEYS = /^sh-(progress-v2|syllabus|mock-history|challenges-|code-)/;
  $('backup').addEventListener('click', () => { const out = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (KEYS.test(k)) out[k] = localStorage.getItem(k); } } catch (_) { /* blocked */ } const a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ site: 'Pulak’s Study Hub', saved: new Date().toISOString(), data: out })], { type: 'application/json' })); a.download = 'study-hub-progress.json'; document.body.append(a); a.click(); a.remove(); $('backup-status').textContent = 'The file study-hub-progress.json is in your downloads. Send it to your other device, open this page there and tap “Open a saved file”.'; });
  $('restore').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return; const say = t => { $('backup-status').textContent = t; };
    try {
      const x = JSON.parse(await f.text()); if (!x.data || typeof x.data !== 'object') throw Error(); let n = 0;
      for (const [k, v] of Object.entries(x.data)) {
        if (!KEYS.test(k) || typeof v !== 'string') continue;
        if (k === 'sh-progress-v2') { const mine = C.read(), theirs = JSON.parse(v); mine.books = Object.assign({}, theirs.books, mine.books); for (const [id, r] of Object.entries(theirs.books || {})) { const m = mine.books[id]; mine.books[id] = Object.assign({}, r, m, { done: !!(r.done || (m && m.done)), attempted: !!(r.attempted || (m && m.attempted)) }); } for (const [p, r] of Object.entries(theirs)) if (p !== 'books' && !mine[p]) mine[p] = r; localStorage.setItem(k, JSON.stringify(mine)); }
        else if (/^sh-(syllabus|challenges-)/.test(k)) localStorage.setItem(k, JSON.stringify([...new Set([...JSON.parse(localStorage.getItem(k) || '[]'), ...JSON.parse(v)])]));
        else if (localStorage.getItem(k) == null) localStorage.setItem(k, v); n++;
      }
      say(n ? 'Done. Your saved progress is now on this device too.' : 'This file has no saved progress.'); overview();
    } catch (_) { say('This is not a progress file from this site.'); } e.target.value = '';
  });
  window.addEventListener('pageshow', e => { if (e.persisted) overview(); });
  overview(); document.addEventListener('change', e => { if (e.target.closest('.question-controls')) overview(); }); document.addEventListener('click', e => { if (e.target.closest('.quiz-options,.question>button')) setTimeout(overview); });
})();
