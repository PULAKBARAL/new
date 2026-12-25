/* Pages of the DSA and DAA sections: tabs, questions, chapter test, saved progress. No server: everything stays in this browser.
   Names in the browser storage begin with "dsa-". Names that begin with "sh-" belong to another section and are never touched. */
(function () {
  'use strict';
  const D = window.DSA = {}, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s)); D.$ = $; D.$$ = $$;
  const el = D.el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined && text !== null) e.textContent = text; if (cls) e.className = cls; return e; };
  D.root = document.documentElement.dataset.root || ''; /* path from this page to the folder that holds DSA/ and DAA/ */

  /* ---------- saved progress ---------- */
  const KEY = 'dsa-progress-v1', blank = () => ({ q: {}, t: {}, last: null, seen: {} }); let memory = null, warned = false;
  D.read = () => { if (memory) return memory; try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? Object.assign(blank(), v) : blank(); } catch (_) { return blank(); } };
  D.change = f => { const v = D.read(); f(v); try { localStorage.setItem(KEY, JSON.stringify(v)); memory = null; return true; } catch (_) { memory = v; warn(); return false; } };
  function warn() { if (warned) return; warned = true; const p = el('p', 'This browser cannot save your work now (its storage is full or switched off). You can continue, but your answers are lost when you close this page.', 'notice bad'); p.setAttribute('role', 'alert'); p.classList.add('stay'); const b = el('button', 'OK'); b.type = 'button'; b.addEventListener('click', () => p.remove()); p.append(' ', b); const m = $('main'); if (m) m.prepend(p); }
  D.canSave = () => { try { localStorage.setItem('dsa-check', '1'); localStorage.removeItem('dsa-check'); return true; } catch (_) { return false; } };
  D.mark = (id, right) => { D.change(v => { v.q[id] = { r: right ? 1 : 0, d: Date.now() }; }); document.dispatchEvent(new CustomEvent('dsa-progress')); };

  /* ---------- theme ---------- */
  const themeButton = $('#theme'); const showTheme = () => { if (themeButton) themeButton.textContent = document.documentElement.dataset.theme === 'dark' ? 'Light screen' : 'Dark screen'; };
  if (themeButton) themeButton.addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('dsa-theme', t); } catch (_) { warn(); } showTheme(); }); showTheme();
  const menu = $('details.menu'); if (menu) { document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } }); }

  /* ---------- copy buttons ---------- */
  document.addEventListener('click', async e => { const b = e.target.closest('button.copy'); if (!b) return; const code = b.parentElement.querySelector('pre'); try { await navigator.clipboard.writeText(code.innerText.replace(/\u00a0/g, ' ')); b.textContent = 'Copied'; } catch (_) { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected: press Copy'; } setTimeout(() => { b.textContent = 'Copy'; }, 2500); });

  /* ---------- answers that the site can mark ---------- */
  const clean = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ').replace(/\s*([,;:()=+\-*/^<>])\s*/g, '$1').replace(/[.,;]$/, '');
  D.same = (given, wanted) => { const g = clean(given).replace(/^=/, ''); if (!g) return false; return wanted.split('|').some(w => { w = clean(w); if (w === g) return true; const n = x => /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(x) ? Number(x) : /^[+-]?\d+\/\d+$/.test(x) ? x.split('/').reduce((a, b) => a / b) : NaN; const b = n(w); let a = n(g.replace(/,(?=\d{3}\b)/g, '')); if (isNaN(a) && !isNaN(b)) { const m = g.match(/^([+-]?[\d.,/]+)\s*[a-z]{3,}[a-z ]*\.?$/); if (m) a = n(m[1].replace(/,(?=\d{3}\b)/g, '')); } /* 16 bytes, 2 links */ if (isNaN(b) && !/[ ,]/.test(w) && g.replace(/ /g, '') === w) return true; /* A B C * + */ if (!isNaN(a) && !isNaN(b)) return Math.abs(a - b) <= 0.005 * (Number.isInteger(b) ? 0.2 : 1); const list = x => x.replace(/[,\s]+/g, ' ').trim(); if (!/[ ,]/.test(w)) return false; const lw = list(w); if (list(g) === lw) return true; let h = g.replace(/->|→|[;|()[\]{}]/g, ' '); if (!w.includes('-')) h = h.replace(/-/g, ' '); h = list(h); return h === lw || /^\S( \S)+$/.test(lw) && h === lw.replace(/ /g, ''); }); };
  /* What is chosen in a question box: null = nothing yet */
  D.given = q => { const r = $('input[type=radio]:checked', q); if (r) return r.value; const t = $('input[data-answer]', q); return t && t.value.trim() ? t.value : null; };
  D.right = (q, g) => q.dataset.kind === 'mcq' ? g === q.dataset.key : D.same(g, q.dataset.key);
  D.showChoice = (q, g) => { $$('.opt', q).forEach(o => { const i = $('input', o); o.classList.toggle('right', i.value === q.dataset.key); o.classList.toggle('wrong', i.value === g && g !== q.dataset.key); }); };
  D.clearChoice = q => $$('.opt', q).forEach(o => o.classList.remove('right', 'wrong'));

  /* ---------- tabs ---------- */
  const tabs = $$('[role=tab]'), panels = $$('[data-panel]');
  const places = {};      /* the place in every tab, so that the reader comes back to the same line */
  function open(name, push, keep) {
    const before = document.body.dataset.open, y = window.scrollY; if (push && before) { places[before] = y; history.replaceState({ y: y }, ''); }
    if (!panels.length) return; if (!panels.some(p => p.dataset.panel === name)) name = 'learn'; panels.forEach(p => { p.hidden = p.dataset.panel !== name; }); tabs.forEach(t => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }); document.body.dataset.open = name;
    if (push) { history.pushState(null, '', '#' + name); } if (push && before !== name && places[name]) window.scrollTo(0, places[name]); else if (!keep) window.scrollTo(0, Math.max(0, name === 'learn' ? 0 : ($('.tabs').getBoundingClientRect().top + scrollY - 8) * (innerWidth > 700 ? 1 : 0) || 0)); document.dispatchEvent(new CustomEvent('dsa-tab', { detail: name }));
  }
  D.open = open;
  tabs.forEach((t, i) => { t.addEventListener('click', () => open(t.dataset.tab, true)); t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); open(n.dataset.tab, true, true); e.preventDefault(); } }); });
  function route(first, still) {
    if (!panels.length) return; let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (_) { /* a broken address opens the lesson */ } if (!h) { open('learn', false, first && scrollY > 0); return; } if (panels.some(p => p.dataset.panel === h)) { open(h, false, first && scrollY > 0); return; }
    const t = document.getElementById(h); if (!t) { open('learn', false); return; } const p = t.closest('[data-panel]'); if (p) open(p.dataset.panel, false, true); else if (!document.body.dataset.open) open('learn', false, true); for (let d = t.matches('details') ? t : t.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true; if (t.matches('.old-sec') && window.DSAOld) window.DSAOld(t); if (still) return;
    const lab = t.closest('.lab-panel'); if (lab && !lab.getClientRects().length) { const b = $$('button[onclick]').find(x => x.getAttribute('onclick').includes("'" + lab.id + "'")); if (b) b.click(); }
    requestAnimationFrame(() => { let v = t; while (v.parentElement && !v.getClientRects().length) v = v.parentElement; v.scrollIntoView({ block: 'start' }); if (t.classList.contains('question')) { t.tabIndex = -1; t.focus({ preventScroll: true }); } });
  }
  let done = false;
  window.addEventListener('hashchange', () => { if (done) { done = false; return; } route(false); });
  window.addEventListener('popstate', e => { const y = e.state && e.state.y; if (typeof y === 'number') { done = true; setTimeout(() => { done = false; }, 400); route(true, true); requestAnimationFrame(() => { window.scrollTo(0, y); setTimeout(() => window.scrollTo(0, y), 60); }); } else if (!location.hash) route(false); });

  /* ---------- practise ---------- */
  const slug = document.body.dataset.chapter; const box = $('#practise');
  if (slug && box) {
    const all = $$('.question', box);
    const paint = () => { const v = D.read(); all.forEach(q => { const r = v.q[q.id]; q.classList.toggle('did', !!r); const s = $('.q-state', q); if (s) s.textContent = r ? (r.r ? '✓ right' : '✗ revise') : ''; }); const n = all.filter(q => v.q[q.id]).length; $$('.chapter-count').forEach(c => { c.textContent = n ? n + ' of ' + all.length + ' questions done' : all.length + ' questions'; }); };
    all.forEach(q => {
      const auto = q.dataset.key !== undefined, say = $('.q-say', q), ans = $('details.answer', q);
      if (auto) { $('form', q).addEventListener('submit', e => { e.preventDefault(); const g = D.given(q); if (g === null) { say.textContent = q.dataset.kind === 'mcq' ? 'Choose one answer first.' : 'Type your answer first.'; say.className = 'q-say'; return; } const ok = D.right(q, g); if (q.dataset.kind === 'mcq') D.showChoice(q, g); say.textContent = ok ? 'Right.' : 'Not right. Read the answer below, then try again later. The question is now in My revision.'; say.className = 'q-say ' + (ok ? 'good' : 'no'); D.mark(q.id, ok); ans.open = true; });
        q.addEventListener('input', () => { D.clearChoice(q); say.textContent = ''; }); }
      $$('button[data-self]', q).forEach(b => b.addEventListener('click', () => { const ok = b.dataset.self === '1'; D.mark(q.id, ok); $('.q-self', q).textContent = ok ? 'Saved as right.' : 'Saved in My revision.'; }));
    });
    const kind = $('#f-kind'), state = $('#f-state'), none = $('#f-none');
    const filter = () => { const v = D.read(); let n = 0; all.forEach(q => { const r = v.q[q.id], ok = (!kind.value || q.dataset.group === kind.value) && (!state.value || (state.value === 'new' ? !r : state.value === 'wrong' ? r && !r.r : r && r.r)); q.hidden = !ok; if (ok) n++; }); none.hidden = n > 0; $('#f-count').textContent = n + (n === 1 ? ' question' : ' questions'); };
    if (kind) { kind.onchange = state.onchange = filter; filter(); }
    document.addEventListener('dsa-progress', paint); window.addEventListener('storage', e => { if (e.key === KEY) paint(); }); paint();
    const hv = () => { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (_) { /* a broken address */ } const q = h && document.getElementById(h); if (q && q.hidden) { kind.value = ''; state.value = ''; filter(); } }; window.addEventListener('hashchange', hv); hv();
  }

  /* ---------- a test of questions that the site marks (chapter test and mixed test) ---------- */
  D.test = function (host, name) {
    const form = $('form', host), qs = $$('.question', form), SAVE = 'dsa-test-' + name, DONE = 'dsa-done-' + name, res = $('.test-result', host), note = $('.test-note', host); let done = false;
    const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } }, put = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (_) { warn(); } };
    const answers = () => { const a = {}; qs.forEach(q => { const g = D.given(q); if (g !== null) a[q.id] = g; }); return a; }, fill = a => qs.forEach(q => { const g = a[q.id]; $$('input[type=radio]', q).forEach(r => { r.checked = r.value === g; }); const t = $('input[data-answer]', q); if (t) t.value = g || ''; });
    const count = () => { $('.test-count', host).textContent = done ? 'Finished' : Object.keys(answers()).length + ' of ' + qs.length + ' answered'; };
    const say = (q, text, ok) => { const s = $('.q-say', q); s.textContent = text; s.className = 'q-say ' + (ok === undefined ? '' : ok ? 'good' : 'no'); };
    const lock = (q, on) => $$('input', q).forEach(i => { i.disabled = on; });
    /* one wrong question again, without a change of the result of the test */
    const again = q => { let b = $('button.one', q); if (!b) { b = el('button', '', 'one'); b.type = 'button'; $('.q-say', q).after(b); b.addEventListener('click', () => { if (b.dataset.step === 'try') { D.clearChoice(q); lock(q, false); $$('input[type=radio]', q).forEach(r => { r.checked = false; }); const t = $('input[data-answer]', q); if (t) t.value = ''; const a = $('details.answer', q); a.open = false; a.hidden = true; say(q, 'Answer it again. The result of the test does not change.'); b.textContent = 'Check this question'; b.dataset.step = 'check'; return; } const g = D.given(q); if (g === null) { say(q, 'Give an answer first.'); return; } const ok = D.right(q, g); if (q.dataset.kind === 'mcq') { D.clearChoice(q); D.showChoice(q, g); } D.mark(q.id, ok); say(q, ok ? 'Right. It is not in My revision any more.' : 'Not right.', ok); const a = $('details.answer', q); a.hidden = false; a.open = !ok; if (ok) b.hidden = true; else { b.textContent = 'Try again'; b.dataset.step = 'try'; } if (done) lock(q, true); }); } b.hidden = false; b.textContent = done ? 'Try again' : 'Check only this question'; b.dataset.step = done ? 'try' : 'check'; };
    const show = (a, first) => {
      done = true; let good = 0; const wrong = []; fill(a); qs.forEach(q => { const g = a[q.id] === undefined ? null : a[q.id], ok = g !== null && D.right(q, g); if (ok) good++; else wrong.push(q); if (q.dataset.kind === 'mcq') D.showChoice(q, g); lock(q, true); say(q, ok ? 'Right.' : g === null ? 'No answer.' : 'Not right.', ok); const d = $('details.answer', q); d.hidden = false; d.open = !ok; if (!ok) again(q); });
      if (first) D.change(v => { qs.forEach(q => { const w = wrong.includes(q); if (w && a[q.id] === undefined && v.q[q.id] && v.q[q.id].r) return; v.q[q.id] = { r: w ? 0 : 1, d: Date.now() }; }); v.t[name] = { s: good, n: qs.length, d: Date.now() }; });
      res.hidden = false; res.textContent = ''; res.append(el('h3', 'Your result: ' + good + ' of ' + qs.length + ' questions right, ' + qs.reduce((n, q) => n + (wrong.includes(q) ? 0 : Number(q.dataset.marks || 1)), 0) + ' of ' + qs.reduce((n, q) => n + Number(q.dataset.marks || 1), 0) + ' marks')); res.append(el('p', good === qs.length ? 'All answers are right. Go on to the next chapter.' : 'Read these parts again. The wrong questions are now in My revision.')); if (wrong.length) { const ul = el('ul'); wrong.forEach(q => { const li = el('li'), l = el('a', 'Question ' + (qs.indexOf(q) + 1)); l.href = '#' + q.id; li.append(l, document.createTextNode(': ')); const r = $('a.ref', q); if (r) { const b = el('a', r.textContent.replace(/^Read: /, 'read "') + '"'); b.href = r.getAttribute('href'); li.append(b); } ul.append(li); }); res.append(ul); } $('.test-end', host).hidden = true; $('.test-again', host).hidden = false; count();
    };
    const old = get(DONE); if (old) show(old, false); else { fill(get(SAVE) || {}); const v = D.read(); qs.forEach(q => { if (v.q[q.id] && !v.q[q.id].r) again(q); }); } count(); form.addEventListener('input', e => { if (!done) { const own = answers(), q = e.target.closest('.question'), a = Object.assign({}, own, get(SAVE) || {}); if (q) { if (own[q.id] === undefined) delete a[q.id]; else a[q.id] = own[q.id]; } put(SAVE, Object.keys(a).length ? a : null); count(); } }); window.addEventListener('storage', e => { if (e.key === SAVE && e.newValue && !done) { fill(get(SAVE) || {}); count(); } });
    form.addEventListener('submit', e => {
      e.preventDefault(); if (done) return; const open = qs.filter(q => D.given(q) === null); if (open.length && note.dataset.asked !== String(open.length)) { note.dataset.asked = open.length; note.textContent = open.length + (open.length === 1 ? ' question has' : ' questions have') + ' no answer (question ' + open.map(q => qs.indexOf(q) + 1).join(', ') + '). Press "Finish the test" again to stop here.'; return; }
      note.textContent = ''; const a = answers(); put(DONE, a); put(SAVE, null); show(a, true); res.tabIndex = -1; res.focus({ preventScroll: true }); res.scrollIntoView({ block: 'start' });
    });
    $('.test-again', host).addEventListener('click', () => { done = false; put(DONE, null); form.reset(); qs.forEach(q => { D.clearChoice(q); lock(q, false); say(q, ''); const a = $('details.answer', q); a.open = false; a.hidden = true; const b = $('button.one', q); if (b) b.hidden = true; }); res.hidden = true; $('.test-end', host).hidden = false; $('.test-again', host).hidden = true; note.dataset.asked = ''; count(); host.scrollIntoView({ block: 'start' }); });
  };
  /* "Read: ..." and then Back: come back to the same question */
  document.addEventListener('click', e => { const a = e.target.closest('a.ref'), q = a && a.closest('.question'); if (q && a.getAttribute('href').startsWith('#')) history.replaceState(null, '', '#' + q.id); }, true);
  if (slug && $('#test form')) D.test($('#test'), slug);
  /* from My revision: the question is open again, without the old answer */
  try { const id = sessionStorage.getItem('dsa-again'); if (id) { sessionStorage.removeItem('dsa-again'); const q = document.getElementById(id), b = q && $('button.one', q); if (b && b.dataset.step === 'try' && !b.hidden) b.click(); } } catch (_) { /* nothing saved */ }

  /* ---------- tracers, print, last place ---------- */
  if (window.DSATrace) $$('[data-trace]').forEach(b => { try { window.DSATrace.player(b); } catch (e) { b.textContent = 'This example could not start. Please reload the page.'; console.error(e); } });
  $$('button.print').forEach(b => b.addEventListener('click', () => window.print())); window.addEventListener('beforeprint', () => { const part = $$('#learn:not([hidden]) details.old-sec[open]').find(d => { const r = d.getBoundingClientRect(); return r.top < innerHeight / 2 && r.bottom > innerHeight / 2; }); if (part) { document.body.classList.add('print-part'); part.classList.add('this-part'); return; } $$('[data-panel]:not([hidden]) details').forEach(d => { if (!d.open && !d.classList.contains('old-sec') && !d.classList.contains('answer')) { d.open = true; d.dataset.wasClosed = '1'; } }); }); window.addEventListener('afterprint', () => { document.body.classList.remove('print-part'); $$('.this-part').forEach(d => d.classList.remove('this-part')); }); window.addEventListener('afterprint', () => $$('details[data-was-closed]').forEach(d => { d.open = false; delete d.dataset.wasClosed; }));
  if (slug) { const remember = () => { const tab = document.body.dataset.open || 'learn'; let head = null; if (tab === 'learn') { $$('#learn h2[id]').forEach(h => { if (h.getBoundingClientRect().top < 140) head = h; }); const part = $$('#learn details.old-sec[open]').find(d => { const r = d.getBoundingClientRect(); return r.top < 140 && r.bottom > 140; }); if (part) head = { id: part.id, textContent: 'Full notes, ' + $('summary', part).textContent.trim() }; } if (tab === 'practise' || tab === 'test') { const q = $$('#' + tab + ' .question').filter(x => !x.hidden && x.getBoundingClientRect().top < 220).pop(); if (q) head = { id: q.id, textContent: (tab === 'test' ? 'Chapter test, ' : 'Practise, ') + $('h3', q).textContent.split(' · ')[0].trim().replace('Q', 'q') }; } D.change(v => { v.last = { u: document.body.dataset.path + '#' + (head ? head.id : tab), c: document.body.dataset.name, p: head ? head.textContent : ({ learn: 'Learn', trace: 'Trace it', program: 'C programs', practise: 'Practise', test: 'Chapter test', sheet: 'One-page summary' })[tab] || 'Learn', d: Date.now() }; }); }; let wait = null; window.addEventListener('scroll', () => { clearTimeout(wait); wait = setTimeout(remember, 900); }, { passive: true }); document.addEventListener('dsa-tab', remember); D.remember = remember; }
  if (!D.canSave()) warn(); route(true);

  /* ---------- wide parts of the full notes can be moved with the keyboard ---------- */
  const reach = d => $$('div, pre, canvas', d).forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX) && !e.hasAttribute('tabindex')) { e.tabIndex = 0; if (e.tagName === 'DIV' && !e.getAttribute('role')) { e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'Wide part, move it left and right'); } } if (innerWidth < 700 && e.tagName === 'DIV' && (e.querySelector(':scope > svg, :scope > canvas') || e.matches('.scroll') && !e.closest('.old')) && e.scrollWidth > e.clientWidth + 6 && !(e.nextElementSibling && e.nextElementSibling.className === 'move-hint')) { const t = document.createElement('p'); t.className = 'move-hint'; t.textContent = e.matches('.scroll') ? '← Move the table to the side →' : '← Move the picture to the side →'; e.after(t); if (e.querySelector(':scope > #fib-canvas')) e.scrollLeft = (e.scrollWidth - e.clientWidth) / 2; } });
  $$('details').forEach(d => { d.addEventListener('toggle', () => { if (d.open) reach(d); }); if (d.open) reach(d); d.addEventListener('click', () => setTimeout(() => reach(d), 60)); });

  /* ---------- offline copy ---------- */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    const own = /\/DAA\//.test(location.pathname) ? 'DAA' : 'DSA', none = () => { /* the page still works with the Internet */ };
    navigator.serviceWorker.register('sw.js').catch(none); navigator.serviceWorker.register('../' + (own === 'DAA' ? 'DSA' : 'DAA') + '/sw.js').catch(none);
    /* the first page was opened before the worker was ready: save it now */
    if (!navigator.serviceWorker.controller) window.addEventListener('load', () => navigator.serviceWorker.ready.then(r => { const w = r.active; if (w) w.postMessage({ save: location.href, files: performance.getEntriesByType('resource').map(x => x.name).filter(x => x.includes('/DSA/assets/')) }); }).catch(none));
  }
})();
