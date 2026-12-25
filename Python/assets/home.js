/* Home page: class switch, "continue" links and the search box. */
(function () {
  'use strict';
  const C = window.SHChapter, el = C.el, config = JSON.parse(document.getElementById('chapter-config').textContent), $ = id => document.getElementById(id);
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* not saved */ } };
  const link = (text, href, cls) => { const a = el('a', text, cls); a.href = href; return a; };

  /* ---- progress and "carry on" ---- */
  const s = C.state(); let wrong = 0;
  config.chapters.forEach(c => { const done = c.ids.filter(id => C.tried(s[id])).length; wrong += c.ids.filter(id => s[id] && s[id].review).length; if (done) document.querySelectorAll('[data-progress="' + c.key + '"]').forEach(n => { n.textContent = done + ' of ' + c.count + ' tried'; n.classList.add('some'); }); });
  Object.entries(C.read()).forEach(([page, r]) => { if (page !== 'books' && r && r.m) wrong += Object.values(r.m).filter(x => x && x.c === false).length; }); // older question pages
  const back = $('returning'), last = get('sh-last-chapter'), known = last && config.chapters.find(c => c.key === last.key), paper = get('sh-mock-v1');
  if (known) back.append(link('Continue: ' + known.title, 'chapter-' + known.key + '.html#' + (last.tab === 'learn' ? 'continue' : last.tab), 'action primary'));
  if (paper && paper.kind) back.append(link(paper.submitted ? (paper.left ? 'Finish marking paper ' : 'See paper ') + paper.number : 'Finish mock paper ' + paper.number, 'mock-test.html', 'action'));
  if (wrong) back.append(link(wrong === 1 ? 'Try 1 wrong answer again' : 'Try ' + wrong + ' wrong answers again', 'my-revision.html', 'action'));
  back.hidden = !back.children.length;

  /* ---- Class 11 or Class 12 ---- */
  const buttons = [...document.querySelectorAll('.switch button')];
  function choose(cls, save) { buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.class === cls))); ['12', '11'].forEach(x => { $('class' + x).hidden = x !== cls; }); if (save) put('sh-class', cls); }
  const fromHash = () => (/^#class(11|12)$/.exec(location.hash) || [])[1];
  buttons.forEach(b => b.addEventListener('click', () => choose(b.dataset.class, true)));
  choose(fromHash() || String(get('sh-class') || (known && known.cls) || 12)); window.addEventListener('hashchange', () => { if (fromHash()) choose(fromHash(), true); });

  /* ---- search: chapters first, then questions. Small spelling mistakes and plurals are accepted. ---- */
  const stem = w => w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
  const words = t => (t.toLowerCase().match(/[a-z0-9_]+/g) || []).map(stem);
  const SKIP = new Set(['the', 'a', 'an', 'of', 'in', 'and', 'or', 'to', 'for', 'python', 'chapter', 'question', 'note', 'what', 'is', 'how', 'class', 'program', 'programming', 'xi', 'xii', '11', '12', 'cs', 'computer', 'science', 'cbse', 'me', 'my', 'on', 'with']);
  function distance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9; let row = [...Array(b.length + 1).keys()], before = [];
    for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1); } before = row; row = next; }
    return row[b.length];
  }
  const near = (a, b) => a.length > 3 && a[0] === b[0] && distance(a, b) <= (a.length > 6 ? 2 : 1);
  const index = config.chapters.map(c => { const t = words(c.title), all = t.concat(words(c.about), words(c.words)); const list = c.words.split(' '); return { c, title: t, all: new Set(all.concat(list.slice(1).map((w, i) => list[i] + w))) }; });
  const tools = config.tools.map(([href, title, about, w]) => ({ href, title, about, all: words(w) }));
  const vocabulary = new Set(index.flatMap(x => [...x.all]));
  function chapters(query, some) {
    const q = words(query).filter(w => !SKIP.has(w)); if (!q.length) return [];
    return index.map(x => { let score = 0; for (const w of q) { const inTitle = x.title.includes(w) ? 8 : x.title[0].startsWith(w) ? 6 : x.title.some(t => t.startsWith(w)) ? 5 : 0; const other = x.all.has(w) ? 4 : w.length > 2 && [...x.all].some(t => t.startsWith(w)) ? 2 : !vocabulary.has(w) && x.title.some(t => near(w, t)) ? 3 : !vocabulary.has(w) && [...x.all].some(t => near(w, t)) ? 1 : 0; const best = Math.max(inTitle, other); if (!best) { if (!some) return null; } else score += best; } return !score ? null : { c: x.c, score }; }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 4).map(x => x.c);
  }
  /* A word that is in no question is replaced by the closest topic word. */
  function correct(w, seen) { if (seen.has(w) || [...seen].some(x => x.startsWith(w))) return w; let best = w, d = 9; vocabulary.forEach(v => { if (near(w, v)) { const n = distance(w, v); if (n < d) { d = n; best = v; } } }); return best; }
  let data, seen, timer, turn = 0;
  async function load() {
    if (!data) data = Promise.all(config.search.map(C.json)).then(x => { const rows = x.flat().map(r => ({ r, w: words(r[2]) })); seen = new Set(rows.flatMap(x => x.w)); return rows; }).catch(e => { data = null; throw e; });
    return data;
  }
  const names = new Map(config.chapters.map(c => [c.key, c.title]));
  async function search(text) {
    const root = $('search-results'), mine = ++turn, query = text.trim(); if (query.length < 2) { root.replaceChildren(); return; }
    let hits = chapters(query); if (!hits.length) hits = chapters(query, true).slice(0, 2); const typedWords = words(query), helps = tools.filter(t => typedWords.some(w => w.length > 2 && !/^(sql|python|test|exam|mark)$/.test(w) && t.all.includes(w))).slice(0, 2); const top = el('ul', null, 'chapter-rows'); hits.forEach(c => { const li = el('li'), a = link('', 'chapter-' + c.key + '.html', 'chapter-row'); a.append(el('strong', c.title), el('span', c.about, 'about'), el('span', 'Class ' + c.cls, 'count')); li.append(a); top.append(li); });
    helps.forEach(t => { const li = el('li'), a = link('', t.href, 'chapter-row'); a.append(el('strong', t.title), el('span', t.about, 'about')); li.append(a); top.append(li); });
    const waiting = el('p', 'Looking through the questions…', 'meta'); root.replaceChildren(...(top.children.length ? [el('h2', helps.length ? 'Open this' : hits.length === 1 ? 'Chapter' : 'Chapters'), top] : []), waiting);
    let rows; try { rows = await load(); } catch (_) { waiting.textContent = 'The questions could not be searched. Check your connection.'; return; } if (mine !== turn) return;
    const typed = words(query).filter(w => !SKIP.has(w)), q = typed.map(w => correct(w, seen)); const order = new Map(hits.map((c, i) => [c.key, i]));
    const found = !q.length ? [] : rows.filter(x => q.every(w => x.w.some(y => y === w || (w.length > 2 && y.startsWith(w))))).map((x, i) => ({ r: x.r, i, k: (order.has(x.r[1]) ? order.get(x.r[1]) : 5) + (x.r[1].endsWith('.html') ? 10 : 0) })).sort((a, b) => a.k - b.k || a.i - b.i);
    if (!found.length && typed.length > 1 && seen.has(typed.join(''))) return search(typed.join('')); // fire wall, web server
    waiting.remove(); const changed = q.join(' ') !== typed.join(' ') ? ' for “' + q.join(' ') + '”' : '';
    if (!found.length && helps.length && !hits.length) return;
    if (!found.length) { root.append(el('p', top.children.length ? 'No single question has all these words. Open the page above.' : !q.length ? 'Choose a chapter below, or type a topic such as stack or loops.' : 'Nothing found. Check the spelling, or choose a chapter below.')); return; }
    const list = el('ul', null, 'results-list'), more = el('button', 'Show more questions'); more.type = 'button'; let shown = 0;
    const add = () => { found.slice(shown, shown + 10).forEach(({ r }) => { const old = r[1].endsWith('.html'), li = el('li'), a = link('', old ? r[1] + '#' + r[0] : 'chapter-' + r[1] + '.html#' + r[0]); a.append(el('small', old ? 'Older page: ' + (config.pages[r[1]] || '') : names.get(r[1])), el('span', r[2] + (r[2].length > 175 ? '…' : ''))); li.append(a); list.append(li); }); shown += 10; more.hidden = shown >= found.length; };
    add(); more.addEventListener('click', add); root.append(el('h2', found.length + (found.length === 1 ? ' question' : ' questions') + changed), list, more);
  }
  const keep = v => { try { sessionStorage.setItem('sh-search', v); } catch (_) { /* not kept */ } };
  /* Coming back from a result: show the same search again. */
  try { const nav = performance.getEntriesByType('navigation')[0]; if (nav && nav.type === 'back_forward' && !$('hub-search').value) $('hub-search').value = sessionStorage.getItem('sh-search') || ''; } catch (_) { /* start empty */ }
  $('hub-search').addEventListener('input', function () { keep(this.value); clearTimeout(timer); timer = setTimeout(() => search(this.value), 200); });
  if ($('hub-search').value) search($('hub-search').value);
})();
