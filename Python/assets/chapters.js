/* Chapter content extends the existing sh-progress-v2 store; legacy page state is retained. */
(function () {
  'use strict';
  const config = JSON.parse(document.getElementById('chapter-config').textContent);
  const key = 'sh-progress-v2';
  function read() { try { const x = JSON.parse(localStorage.getItem(key) || '{}'); if (!x || typeof x !== 'object' || Array.isArray(x)) return {}; if (x.books && (typeof x.books !== 'object' || Array.isArray(x.books))) x.books = {}; return x; } catch (_) { return {}; } }
  function state() { return read().books || {}; }
  function save(id, changes) { const all = read(); all.books = all.books || {}; all.books[id] = Object.assign({}, all.books[id], changes); try { localStorage.setItem(key, JSON.stringify(all)); } catch (_) { notSaved(); } }
  /* Storage is full or blocked. Say it once, where the student looks. */
  let told = false;
  function notSaved() {
    if (told || !document.body) return; told = true; const n = el('div', null, 'not-saved'); n.setAttribute('role', 'alert'); const x = el('button', 'Close'); x.type = 'button'; x.addEventListener('click', () => n.remove());
    n.append(el('p', 'This browser is not saving your work. You can go on, but your answers and programs are lost when you close the page. Free some space on the phone, or leave private mode.'), x); document.body.append(n);
  }
  function el(tag, text, cls) { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
  function status(text) { const n = document.getElementById('status'); if (n) n.textContent = text; }
  /* Every file is asked for with the version of this page, so an update never mixes old and new files. */
  const at = path => config.v ? path + '?v=' + config.v : path;
  async function json(path) { const r = await fetch(at(path)); if (!r.ok) throw Error('Could not load ' + path); return r.json(); }
  function text(html) { const d = document.createElement('div'); d.innerHTML = html; return d.textContent; }
  function saved(q) { const all=read(),s=all.books||{};const old=q.legacy_page&&all[q.legacy_page];return s[q.id] || (q.aliases || []).map(id => s[id]).find(Boolean) || {opened:!!(old&&old.d&&old.d.includes(q.id)) || (q.legacy_sources||[]).some(x=>all[x.page]&&all[x.page].d&&all[x.page].d.includes(x.id))}; }
  function saveQuestion(q, changes) { save(q.id, Object.assign({}, saved(q), changes)); }
  const TYPES = { 'mcq': 'Multiple choice', 'assertion-reason': 'Assertion and reason', 'very-short': 'Short answer', 'short-answer': 'Short answer', 'distinguish': 'Difference between', 'predict-output': 'Find the output', 'error-correction': 'Find the errors', 'program': 'Write a program', 'case-study': 'Long answer' };
  const typeName = q => q.kind || (q.type === 'program' && q.chapter === 'sql' ? 'Write the query' : TYPES[q.type] || q.type);
  /* Which code blocks can be run: complete Python programs and SQL commands, not outputs, shell sessions or fragments. */
  function language(pre) {
    const code = pre.querySelector('code'), cls = code ? code.className : '', t = pre.textContent;
    if (pre.classList.contains('no-run') || pre.classList.contains('book-output') || /language-text/.test(cls) || />>>|mysql>|^\s*\.\.\.\s*$/m.test(t)) return '';
    if (/language-sql/.test(cls) || /^\s*(select|create|insert|update|delete|alter|drop|show|desc|describe)\b[\s\S]*(;|\bfrom\b|\btable\b|\bvalues\b)/i.test(t)) return 'sql';
    return /\bprint\s*\(|^\s*(def|import|from)\s+\w+/m.test(t) ? 'python' : '';
  }
  let runnerLoad;
  function runner() { return runnerLoad || (runnerLoad = window.SHRunner ? Promise.resolve() : new Promise((ok, no) => { const x = document.createElement('script'); x.src = at('assets/runner.js'); x.onload = ok; x.onerror = () => { runnerLoad = null; no(Error('Could not load the code runner. Check your connection.')); }; document.head.append(x); })); }
  async function openRunner(place, kind, code, key, begin, schema, close, kept) {
    const box = el('div'); place.append(box);
    try { await runner(); const ui = window.SHRunner[kind === 'sql' ? 'mountSql' : 'mountPython'](box, Object.assign({ code, key }, schema ? { schema } : {})); if (kept != null) ui.code = kept; if (close) { const x = el('button', 'Close'); x.type = 'button'; x.addEventListener('click', () => close(ui.code)); box.querySelector('.sh-runbar').append(x); } if (begin) ui.start(); } catch (e) { box.append(el('p', e.message, 'sh-error')); }
  }
  let highlighter;
  function colour(code) {
    if (!highlighter) highlighter = new Promise(ok => { const x = document.createElement('script'); x.src = 'assets/vendor/highlight/highlight.min.js'; x.onload = () => ok(window.hljs); x.onerror = () => ok(null); document.head.append(x); });
    highlighter.then(h => { if (!h || code.children.length) return; const text = code.textContent, kind = /language-sql/.test(code.className) ? 'sql' : 'python'; const out = h.highlight(text, { language: kind }).value; code.innerHTML = out; if (code.textContent !== text) code.textContent = text; });
  }
  let watcher;
  function watchColour(code) {
    if (!window.IntersectionObserver) return;
    if (!watcher) watcher = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { watcher.unobserve(e.target); colour(e.target); } }), { rootMargin: '200px' });
    watcher.observe(code);
  }
  function decorate(root, runnable = true) {
    root.querySelectorAll('pre>code.language-python,pre>code.language-sql').forEach(watchColour);
    /* A wide table slides inside its own box, so that the page itself never becomes wider than the screen. */
    root.querySelectorAll('.question table,.answer table').forEach(t => { if (!t.closest('.table-scroll,.sh-out')) { const box = el('div', null, 'table-scroll'); t.before(box); box.append(t); } t.querySelectorAll('td').forEach(d => { if (/^\d{4}-\d\d-\d\d$/.test(d.textContent.trim())) d.style.whiteSpace = 'nowrap'; }); });
    root.querySelectorAll('pre').forEach(pre => {
      if (pre.parentElement.classList.contains('code-wrap') || pre.closest('.sh-runner')) return;
      const wrap = el('div', null, 'code-wrap'); pre.before(wrap); wrap.append(pre); pre.tabIndex = 0;
      const b = el('button', 'Copy code', 'copy'); b.type = 'button'; const tools = el('div', null, 'code-tools'); wrap.prepend(tools); tools.append(b);
      const kind = runnable ? language(pre) : '';
      if (kind) { let kept = null; const go = el('button', 'Run', 'copy run'); go.type = 'button'; go.setAttribute('aria-label', 'Run this code'); tools.prepend(go); go.addEventListener('click', () => { /* The editor takes the place of the program, so the reader does not lose the place in the lesson. */
        const place = el('div', null, 'run-here'); pre.hidden = tools.hidden = true; wrap.append(place);
        openRunner(place, kind, pre.textContent, '', true, pre.dataset.set || (kind === 'sql' && pre.closest('.old-theory') ? 'company' : ''), code => { kept = code; place.remove(); pre.hidden = tools.hidden = false; wrap.scrollIntoView({ block: 'center' }); }, kept);
      }); }
      b.addEventListener('click', async () => {
        const value = pre.textContent;
        try {
          if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
          else { const t = el('textarea'); t.value = value; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (!ok) throw Error(); }
          b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy code', 1500);
        } catch (_) { b.textContent = 'Select code to copy'; }
      });
    });
  }
  function lines(t) { return t.replace(/\u00a0/g, ' ').replace(/\r/g, '').split('\n').map(x => x.trimEnd()).join('\n').replace(/^\n+|\n+$/g, '').split('\n'); }
  /* The first output box of the answer, only when the question itself has one program and one output. */
  function expectedOutput(q) {
    const d = document.createElement('div'); d.innerHTML = q.answer_html; if (!d.querySelectorAll) return '';
    const o = [...d.querySelectorAll('pre.book-output,pre>code.language-text')]; if (o.length !== 1 || q.chapter === 'sql') return '';
    return o[0].textContent;
  }
  function compareOutput(mine, expected) {
    if (!mine.trim()) return { ok: false, text: 'Write your output first.' };
    /* The name of the error is enough: "IndexError" for "IndexError: pop from empty list". */
    const b = lines(expected), a = lines(mine).map((x, i) => { const e = /^(\w*(?:Error|Exception))\b/.exec(b[i] || ''); return e && x.trim().startsWith(e[1]) ? b[i] : x; }); if (a.join('\n') === b.join('\n')) return { ok: true, text: 'Correct. It matches exactly.' };
    const flat = x => x.join('').replace(/\s+/g, ''); const words = x => x.map(l => l.trim().split(/\s+/).join(' ').replace(/\s*([[\]{}(),:])\s*/g, '$1')).join('\n'); if (words(a) === words(b)) return { ok: true, text: 'Correct. Only the spaces are a little different.' };
    if (flat(a) === flat(b)) return { ok: false, text: 'The values are right, but a space or a line break is not in the right place.' };
    if (flat(a).toLowerCase() === flat(b).toLowerCase()) return { ok: false, text: 'Check the capital and small letters.' };
    const same = (x, y) => x !== undefined && y !== undefined && flat([x]) === flat([y]), n = b.findIndex((x, i) => !same(x, a[i])); return { ok: false, text: n < 0 ? 'You have written more lines than the program displays.' : a[n] === undefined ? (n === 1 ? 'The first line is right.' : 'The first ' + n + ' lines are right.') + ' The program displays more.' : 'Not yet. Look again at line ' + (n + 1) + '.' };
  }
  /* q.also: a second option that is right, too. The question is the teacher's and is not changed. */
  const right = (q, i) => i === q.correct || (q.also || []).includes(i);
  const isAuto = q => q.correct != null && (q.options || []).length > 1;
  /* The tables and files that a question uses. The books print them once; here every question shows its own. */
  let refData;
  function refs() { return refData || (refData = json('assets/qbank/reference.json').catch(e => { refData = null; throw e; })); }
  function refTitle(q) { const all = q.refs.filter(r => !r.startsWith('note:')), file = all.every(r => /^(file|board):/.test(r)), names = all.map(r => r.split(':')[1]); return !all.length ? 'How to connect' : 'See the ' + (file ? 'file' : 'table') + (all.length > 1 ? 's' : '') + ' ' + (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' : '') + names[names.length - 1]; }
  function showRefs(q, open) {
    const d = el('details', null, 'tables-note'), place = el('div'); d.append(el('summary', refTitle(q)), place);
    const fill = async () => { if (place.children.length) return; try { const all = await refs(); place.innerHTML = q.refs.map(r => all[r]).join(''); if (q.refs.some(r => /^(file|board):.*\.(txt|csv)$/i.test(r))) place.append(el('p', 'Every line of the file ends with a line break (\\n), also the last one.', 'meta')); } catch (_) { place.textContent = 'This could not be loaded. Check your connection.'; } };
    d.addEventListener('toggle', () => { if (d.open) fill(); }); if (open) { d.open = true; fill(); } return d;
  }
  const tried = s => !!(s && (s.done || s.attempted));
  /* Options as buttons. A right answer takes the question off the My revision list; a wrong answer puts it there. */
  function options(q, body, article, st, opts) {
    const all = [...body.querySelectorAll('ol[type=a]')]; if (all.length) all[all.length - 1].remove();
    const box = el('div', null, 'quiz-options'), said = el('p', null, 'check-result'); said.setAttribute('role', 'status'); let picked = null;
    const again = el('button', 'Try again', 'link'); again.type = 'button'; again.hidden = true;
    const listed = !!st.review; const mark = pick => {
      picked = pick; const ok = right(q, pick);
      [...box.children].forEach((b, i) => { b.classList.toggle('correct', pick != null && (i === q.correct || (i === pick && ok))); b.classList.toggle('wrong', i === pick && !ok); b.setAttribute('aria-pressed', String(i === pick)); });
      said.textContent = pick == null ? '' : ok ? (opts.fresh && listed ? 'Correct. This question is now off your list.' : 'Correct.') : 'Not correct. The answer is (' + 'abcdef'[q.correct] + ').'; said.className = 'check-result ' + (pick == null ? '' : ok ? 'ok' : 'no'); again.hidden = pick == null || !!opts.quiz;
    };
    again.addEventListener('click', () => { saveQuestion(q, { pick: null }); mark(null); const d = article.querySelector('details.main-answer'); if (d) d.open = false; });
    q.options.forEach((o, i) => { const b = el('button'); b.type = 'button'; b.innerHTML = '<span class="letter">(' + 'abcdef'[i] + ')</span> <span>' + o + '</span>'; b.addEventListener('click', () => {
      if (picked != null) return; const ok = right(q, i); mark(i); saveQuestion(q, { attempted: true, pick: i, done: true, review: !ok }); updateProgress();
      article.querySelectorAll('input[data-field]').forEach(c => { c.checked = !!saved(q)[c.dataset.field]; }); const d = article.querySelector('details.main-answer'); if (d) d.open = true; if (opts.onAnswer) opts.onAnswer(ok, true, i);
    }); box.append(b); });
    article.append(box, said, again); if (st.pick != null && !opts.fresh && !opts.quiz) mark(st.pick); else if (opts.quiz && opts.pick != null) mark(opts.pick);
  }
  /* A link to another question works also outside the chapter: in My revision and in a mock paper it opens the chapter. */
  function links(root, q) { if (config.key !== q.chapter) root.querySelectorAll('a[href^="#"]').forEach(a => { a.href = 'chapter-' + q.chapter + '.html' + a.getAttribute('href'); a.target = '_blank'; }); }
  /* One question card. opts.quiz: inside a test. opts.fresh: hide the old answer so that it can be tried again. */
  function question(q, opts) {
    opts = opts === true ? { quiz: true } : opts || {}; const quiz = opts.quiz;
    const article = el('article', null, 'question'); article.id = (quiz ? 't-' : '') + q.id;
    if(q.context_html){const shared=el('aside',null,'shared-context');shared.innerHTML=q.context_html;article.append(shared);}
    article.append(el('h3', (quiz ? '' : (q.label || 'Question ' + q.source_number) + ' · ') + typeName(q) + (q.marks ? ' · ' + q.marks + ' mark' + (q.marks > 1 ? 's' : '') : '') + (q.chapter === 'board-pattern' && q.class === 12 ? ' · Class 12' : '') + (q.sqp ? ' · Like Q' + q.sqp + ' of the sample paper' : '')));
    if (q.outside) article.append(el('p', 'Extra: this topic is not named in the CBSE syllabus.', 'meta'));
    const body = el('div', null, 'question-body'); body.innerHTML = q.question_html; article.append(body);
    if (q.after) { const p = el('p'), a = el('a', q.after.split('-q')[1] ? 'Question ' + q.after.split('-q')[1] : 'the question before this one'); a.href = '#' + q.after; p.append('Read ', a, ' first.'); body.prepend(p); }
    if (q.refs) article.append(showRefs(q, q.type === 'predict-output'));
    const st = saved(q), auto = isAuto(q);
    let check;
    if (q.type === 'predict-output') {
      article.classList.add('hold-run'); /* Run appears only after the student has tried. */
      const label = el('label', 'Write the output you expect'); const input = el('textarea'); input.value = quiz ? opts.draft || '' : opts.fresh ? '' : st.draft || ''; input.setAttribute('aria-label', 'Your output for ' + (q.label || q.id)); input.addEventListener('input', () => { if (opts.onType) opts.onType(input.value); saveQuestion(q, { draft: input.value, attempted: !!input.value.trim() || !!saved(q).attempted }); }); label.append(input); article.append(label);
      const expected = expectedOutput(q);
      if (expected) { check = el('button', 'Check my output'); const result = el('p', null, 'check-result'); check.type = 'button'; result.setAttribute('role', 'status'); check.addEventListener('click', () => { const v = compareOutput(input.value, expected); result.textContent = quiz ? v.text.replace(/^Not yet. Look again at line (\d+)\.$/, 'Not right. Line $1 is different. Read the answer below.') : v.text; result.className = 'check-result ' + (v.ok ? 'ok' : 'no'); if (!input.value.trim()) return; article.classList.remove('hold-run'); saveQuestion(q, Object.assign({ attempted: true, draft: input.value, review: !v.ok }, v.ok ? { done: true } : {})); article.querySelectorAll('input[data-field]').forEach(c => { c.checked = !!saved(q)[c.dataset.field]; }); updateProgress(); if (quiz && opts.onAnswer) opts.onAnswer(v.ok, true); }); article.append(check, result); }
    }
    if (auto) options(q, body, article, st, opts);
    const lab = !quiz && ['program', 'case-study', 'error-correction', 'short-answer'].includes(q.type) && (['sql'].includes(q.chapter) ? 'sql' : ['networks', 'computer-system', 'societal-impact', 'introduction-to-problem-solving', 'number-system-encoding-schemes-and-boolean-logic'].includes(q.chapter) ? '' : 'python');
    if (lab) { const wrong = q.type === 'error-correction' && body.querySelector('pre>code') ? body.querySelector('pre>code').textContent : ''; /* the faulty program, ready to be corrected */
      const w = el('button', wrong ? 'Correct the code here and run it' : lab === 'sql' ? 'Write and run your SQL here' : 'Write and run your program here', 'write'); w.type = 'button'; w.addEventListener('click', () => { w.hidden = true; const place = el('div'); w.after(place); openRunner(place, lab, wrong || (lab === 'sql' ? '' : '# Type your program here\n'), 'q-' + q.id, false, q.data || '', () => { place.remove(); w.hidden = false; }); }); article.append(w); }
    const details = el('details', null, 'main-answer'); const summary = el('summary', 'Show answer'); details.append(summary);
    const answer = el('div', null, 'answer'); answer.innerHTML = q.answer_html;
    (q.answer_variants || []).forEach(v => { const d = el('details'); d.append(el('summary', 'Another explanation')); const content = el('div'); content.innerHTML = v.answer_html; d.append(content); answer.append(d); });
    details.append(answer); article.append(details);
    details.addEventListener('toggle', () => { summary.textContent = details.open ? 'Hide answer' : 'Show answer'; if (details.open) article.classList.remove('hold-run'); });
    if (!quiz) {
      const controls = el('div', null, 'question-controls');
      [['done','I have done this question'],['review','Keep in My revision']].forEach(([field,label]) => {
        if (auto && field === 'done') return;
        const l = el('label', null, 'tick'); const c = el('input'); c.type = 'checkbox'; c.checked = !!st[field]; c.dataset.field = field; c.addEventListener('change', () => { saveQuestion(q,Object.assign({[field]:c.checked},c.checked&&field==='done'?{attempted:true}:{})); updateProgress(); }); l.append(c, document.createTextNode(label)); controls.append(l);
      });
      const link = el('button', 'Copy link', 'link'); link.type = 'button'; link.setAttribute('aria-label', 'Copy a link to this question'); link.addEventListener('click', async () => { const url = location.href.replace(/[^/]*$/, '') + 'chapter-' + q.chapter + '.html#' + q.id; try { await navigator.clipboard.writeText(url); link.textContent = 'Link copied'; } catch (_) { link.textContent = url; } setTimeout(() => { link.textContent = 'Copy link'; }, 2500); }); controls.append(link);
      article.append(controls);
    }
    links(article, q); decorate(article); return { article, details, body, check };
  }
  let records = [], loaded, currentTab = '', quizResults = {}, quizItems = [], quizTyped = {};
  function updateProgress() {
    const n = document.getElementById('chapter-progress'); if (!n) return;
    const s = state(), rows = records.length ? records.map(saved) : (config.ids || []).map(id => s[id]).filter(Boolean);
    const done = rows.filter(tried).length, wrong = rows.filter(x => x.review).length;
    n.textContent = done ? done + ' of ' + config.count + ' questions tried' + (wrong ? ', ' + wrong + ' to try again' : '') : config.count + ' questions';
  }
  function load() {
    if (!loaded) loaded = Promise.all(config.chunks.map(json)).then(parts => { records = parts.flat(); updateProgress(); return records; }).catch(e => { loaded = null; throw e; });
    return loaded;
  }
  const pageSize = 20; let shown = pageSize;
  function filtered() {
    const type = document.getElementById('type-filter').value.split(',').filter(Boolean), marks = document.getElementById('marks-filter').value;
    const words = document.getElementById('question-search').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const pending = document.getElementById('pending-filter').checked, review = document.getElementById('review-filter').checked;
    return records.filter(q => (!type.length || type.includes(q.type)) && (!marks || q.marks === +marks) && (!pending || !tried(saved(q))) && (!review || saved(q).review) && words.every(w => text(q.question_html).toLowerCase().includes(w)));
  }
  function renderPractice() {
    const rows = filtered(), list = document.getElementById('questions'), get = id => document.getElementById(id); list.replaceChildren();
    get('linked').hidden = true; get('choose').hidden = false;
    rows.slice(0, shown).forEach(q => list.append(question(q).article));
    const chosen = ['type-filter', 'marks-filter', 'question-search'].some(id => get(id).value) || ['pending-filter', 'review-filter'].some(id => get(id).checked);
    get('question-count').textContent = !rows.length ? 'No question matches these choices.' : rows.length > shown ? 'Showing ' + shown + ' of ' + rows.length + ' questions.' : rows.length === 1 ? '1 question.' : rows.length + ' questions.';
    get('reset-filters').hidden = !chosen; get('load-more').hidden = shown >= rows.length; get('load-more').textContent = 'Show ' + Math.min(pageSize, rows.length - shown) + ' more';
    if (!rows.length && get('type-filter').value && get('marks-filter').value) {
      const type = get('type-filter').selectedOptions[0].textContent, marks = get('marks-filter').selectedOptions[0].textContent;
      const button = (text, clear) => { const b = el('button', text); b.type = 'button'; b.addEventListener('click', () => { get(clear).value = ''; renderPractice(); }); return b; };
      const p = el('p', null, 'entry'); p.append(button('Show: ' + type, 'marks-filter'), button('Show: ' + marks, 'type-filter')); list.append(p);
    }
  }
  function resetFilters(){['type-filter','marks-filter','question-search'].forEach(id=>document.getElementById(id).value='');['pending-filter','review-filter'].forEach(id=>document.getElementById(id).checked=false);shown=pageSize;history.replaceState(null,'','#practise');renderPractice();}
  function renderBoard() {
    const root = document.getElementById('board-questions'); root.replaceChildren();
    records.filter(q => q.sqp).sort((a,b) => a.sqp-b.sqp).forEach(q => root.append(question(q).article));
  }
  /* A link to one question, for example from a teacher: say where the student is and what comes next. */
  function renderLinked(q) {
    const get = id => document.getElementById(id), strip = get('linked'), next = records[records.indexOf(q) + 1]; get('choose').hidden = true; strip.hidden = false; get('load-more').hidden = true;
    const all = el('button', 'See all ' + records.length + ' questions'); all.type = 'button'; all.addEventListener('click', () => { resetFilters(); goTop('practise', true); });
    const p = el('p', null, 'entry'); if (next) { const a = el('a', 'Next question', 'action primary'); a.href = '#' + next.id; p.append(a); } p.append(all);
    strip.replaceChildren(el('p', 'You opened one question from the chapter ' + config.title + '.'), p); get('questions').replaceChildren(question(q).article);
  }
  const places = {};
  function goTop(name, always) {
    const panel = document.getElementById(name), bar = document.querySelector('.tabs'); if (!panel || !panel.getBoundingClientRect) return;
    const y = Math.max(0, panel.getBoundingClientRect().top + window.scrollY - (window.innerWidth > 600 ? bar.offsetHeight + 8 : 8)); if (always || window.scrollY > y) window.scrollTo(0, y);
  }
  async function tab(name, replace) {
    if (!['learn','practise','board','test'].includes(name)) name='learn'; if (name==='board' && config.key && !document.getElementById('board')) name='practise'; currentTab=name;try{localStorage.setItem('sh-last-chapter',JSON.stringify({key:config.key,title:config.title,tab:name}));}catch(_){/* not saved */}
    document.querySelectorAll('[data-panel]').forEach(n=>n.hidden=n.dataset.panel!==name);
    document.querySelectorAll('[data-tab]').forEach(n=>{n.setAttribute('aria-selected',String(n.dataset.tab===name));n.tabIndex=n.dataset.tab===name?0:-1;});
    if (replace) history.replaceState(null,'','#'+name);
    if(name!=='practise')document.getElementById('questions').replaceChildren();
    if(name!=='board'){const n=document.getElementById('board-questions');if(n)n.replaceChildren();}
    if (name==='learn') { status(''); return; }
    status('Loading the questions…');
    try { await load(); if(currentTab!==name)return;status('');
      if(name==='practise')renderPractice();if(name==='board')renderBoard();if(name==='test'&&!quizItems.length)oldTest();
    } catch(e){status('The questions could not be loaded ('+e.message+'). Check your connection and open the page again.');}
  }
  /* "Continue" on the home page opens the lesson where the student stopped reading: the same part and the same line. */
  let line = 0;
  async function goOn() {
    let last; try { last = JSON.parse(localStorage.getItem('sh-last-chapter')); } catch (_) { /* nothing saved */ }
    history.replaceState(null, '', '#' + (last && last.key === config.key && last.part || 'learn')); if (last && last.part) window.dispatchEvent(new HashChangeEvent('hashchange')); else await tab('learn');
    const box = last && last.key === config.key && (last.part ? document.getElementById(last.part) : document.getElementById('learn')); if (box && last.at > 0) setTimeout(() => window.scrollTo(0, window.scrollY + box.getBoundingClientRect().top + last.at), 80);
  }
  async function deepLink(event) {
    let hash;try{hash=decodeURIComponent(location.hash.slice(1));}catch(_){hash='learn';}
    if (hash === 'continue') return goOn();
    if(!hash || ['learn','practise','board','test'].includes(hash)){if(currentTab&&event)places[currentTab]=window.scrollY;await tab(hash||'learn');if(event)goTop(hash||'learn');
      else if(hash==='test'&&Object.keys(quizResults).length){const next=quizItems.find(q=>!quizResults[q.id]);if(next)document.getElementById('t-'+next.id).scrollIntoView({block:'start'});} /* go on with the first question without an answer */
      return;}
    if (hash.startsWith('learn-')) {
      await tab('learn');
      const heading = document.getElementById(hash);
      if (heading) {
        heading.focus({preventScroll:true});
        heading.scrollIntoView({block:'start'});
      }
      return;
    }
    await tab('practise');if(!records.length)return;const q=records.find(q=>q.id===hash||(q.aliases||[]).includes(hash));
    if(q)renderLinked(q);else document.getElementById('question-count').textContent='That question was not found. Here are all the questions of this chapter.';
    goTop('practise',true);
  }
  /* The test is kept on the device, also after the browser is closed. */
  const TEST = () => 'sh-test-' + config.key;
  function keepTest() { try { localStorage.setItem(TEST(), JSON.stringify({ ids: quizItems.map(q => q.id), results: quizResults, typed: quizTyped })); } catch (_) { notSaved(); } }
  function oldTest() { try { const t = JSON.parse(localStorage.getItem(TEST()) || sessionStorage.getItem(TEST())); const items = t.ids.map(id => records.find(q => q.id === id)); if (!items.length || items.some(q => !q)) return false; quizItems = items; quizResults = t.results || {}; quizTyped = t.typed || {}; showTest(); return true; } catch (_) { return false; } }
  function startQuiz() {
    const groups={};records.forEach(q=>(groups[q.type]||(groups[q.type]=[])).push(q));
    Object.values(groups).forEach(a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}});
    /* twin: the same question stands in two books */const used=new Set();quizItems=[];quizResults={};quizTyped={};while(quizItems.length<10&&Object.values(groups).some(a=>a.length)){Object.values(groups).forEach(a=>{const q=quizItems.length<10&&a.pop();if(q&&!used.has(q.twin||q.id)){used.add(q.twin||q.id);quizItems.push(q);}});}
    showTest();
  }
  function showTest() {
    const root=document.getElementById('quiz');root.replaceChildren();const start=document.getElementById('start-quiz');start.textContent='Start a new test';start.className='';
    quizItems.forEach((q,n)=>{
      const before=quizResults[q.id];const answered=(ok,auto,pick)=>{const r=quizResults[q.id];if(r&&(auto||r.auto))return;quizResults[q.id]={ok,auto,pick};if(!auto)saveQuestion(q,{done:true,review:!ok,attempted:true});scoreQuiz();updateProgress();};
      const view=question(q,{quiz:true,draft:quizTyped[q.id],onType:v=>{quizTyped[q.id]=v;keepTest();},onAnswer:answered,pick:before&&before.pick});root.append(el('p','Question '+(n+1)+' of '+quizItems.length,'test-count'),view.article);
      if(isAuto(q))return;
      const box=el('div',null,'self-mark');box.hidden=true;box.append(el('p','Compare your answer with the solution. Did you get it right?'));
      [['Yes, I got it right',true],['No, I got it wrong',false]].forEach(([label,ok])=>{const b=el('button',label);b.type='button';const on=()=>{[...box.querySelectorAll('button')].forEach(x=>{x.classList.remove('correct','wrong');x.setAttribute('aria-pressed','false');});b.classList.add(ok?'correct':'wrong');b.setAttribute('aria-pressed','true');};b.addEventListener('click',()=>{on();answered(ok,false);});box.append(b);if(before){if(before.ok===ok)on();box.hidden=false;}});
      view.details.addEventListener('toggle',()=>{const r=quizResults[q.id];if(view.details.open)box.hidden=!!(r&&r.auto);});if(view.check)view.check.addEventListener('click',()=>{view.details.open=true;});view.article.append(box);
    });scoreQuiz();
  }
  function scoreQuiz(){keepTest();
    const results=Object.values(quizResults),right=results.filter(x=>x.ok).length,total=quizItems.length,root=document.getElementById('quiz-score');root.className='exam-route';
    root.replaceChildren(el('p',results.length===total?'You got '+right+' out of '+total+'.':results.length+' of '+total+' answered, '+right+' right so far.',results.length===total?'big':''));
    const wrong=quizItems.filter(q=>quizResults[q.id]&&!quizResults[q.id].ok);if(!wrong.length)return;
    const ul=el('ul');wrong.forEach(q=>{const li=el('li');const b=el('button','Question '+(quizItems.indexOf(q)+1),'link');b.type='button';b.addEventListener('click',()=>document.getElementById('t-'+q.id).scrollIntoView({block:'start'}));const words=text(q.question_html.replace(/<ol type="?a"?>[\s\S]*<\/ol>/,'').replace(/<\/?(p|div|h\d|li|td|th|pre)\b[^>]*>|<br\s*\/?>/g,' $& ')).replace(/\s+/g,' ').trim();li.append(b,': '+(words.length>70?words.slice(0,70).replace(/\s\S*$/,'')+' …':words));ul.append(li);});
    const again=el('a','Read the lesson again');again.href='#learn';const p=el('p');p.append(again);root.append(el('p','Look at these again. They are also saved in My revision.'),ul,p);
  }
  if(config.key){
    document.querySelectorAll('[data-tab]').forEach(b=>{b.addEventListener('click',async()=>{const was=currentTab,name=b.dataset.tab;places[was]=window.scrollY;await tab(name,true);if(was!==name&&places[name]!=null)window.scrollTo(0,places[name]);else goTop(name);});b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const all=[...document.querySelectorAll('[data-tab]')];const i=all.indexOf(b);const n=e.key==='Home'?0:e.key==='End'?all.length-1:(i+(e.key==='ArrowRight'?1:all.length-1))%all.length;all[n].focus();all[n].click();});});
    ['type-filter','marks-filter','pending-filter','review-filter','question-search'].forEach(id=>document.getElementById(id).addEventListener('input',()=>{shown=pageSize;renderPractice();}));
    document.getElementById('load-more').addEventListener('click',()=>{shown+=pageSize;renderPractice();});
    document.getElementById('reset-filters').addEventListener('click',resetFilters);
    document.getElementById('start-quiz').addEventListener('click',async()=>{try{await load();startQuiz();goTop('test',true);}catch(e){status(e.message);}});
    document.querySelectorAll('details[data-lesson]').forEach(d=>d.addEventListener('toggle',async()=>{
      if(!d.open||d.dataset.loaded)return;d.dataset.loaded='loading';const target=d.querySelector('.lesson-content');target.textContent='Loading notes…';
      try{const r=await fetch(at(d.dataset.lesson));if(!r.ok)throw Error();target.innerHTML=await r.text();decorate(target);d.dataset.loaded='yes';}catch(_){delete d.dataset.loaded;target.textContent='Could not load notes. Close and reopen to retry, or use the older page below.';}
    }));
    window.addEventListener('scroll', () => { if (currentTab !== 'learn' || line) return; line = setTimeout(() => { line = 0; if (currentTab !== 'learn') return; const part = document.querySelector('.old-theory.js .theory-section.active'), box = part || document.getElementById('learn'); try { localStorage.setItem('sh-last-chapter', JSON.stringify({ key: config.key, title: config.title, tab: 'learn', part: part ? part.id : '', at: Math.round(-box.getBoundingClientRect().top) })); } catch (_) { /* not saved */ } }, 300); }, { passive: true });
    /* Back from another page: the questions come later than the page, so the browser cannot find the old place by itself. */
    const SPOT='sh-spot-'+config.key;window.addEventListener('pagehide',()=>{try{sessionStorage.setItem(SPOT,JSON.stringify({hash:location.hash,y:window.scrollY,shown}));}catch(_){/* not saved */}});
    const nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];let spot=null;if(nav&&nav.type==='back_forward'){try{spot=JSON.parse(sessionStorage.getItem(SPOT));}catch(_){/* nothing saved */}if(spot&&spot.hash===location.hash&&spot.hash==='#practise')shown=Math.max(shown,spot.shown||0);else spot=null;}
    window.addEventListener('hashchange',deepLink);decorate(document.getElementById('learn'));updateProgress();deepLink().then(()=>{if(spot)window.scrollTo(0,spot.y);});
  }
  window.SHChapter = { el, at, notSaved, json, decorate, links, question, saved, saveQuestion, state, read, key, text, TYPES, isAuto, tried, refs, refTitle };
})();
