/* Mock papers. The questions of every paper number are stored in assets/mock, so a paper number always means the same paper.
   A question can have a choice, (A) OR (B); parts, (i) to (iv); or a choice for its last part. Only the chosen one counts. */
(function () {
  'use strict';
  const C = window.SHChapter, el = C.el, root = document.getElementById('mock'); const cfg = JSON.parse(document.getElementById('mock-config').textContent);
  const KEY = 'sh-mock-v1', HIST = 'sh-mock-history', OLD = 'sh-mock-old', LETTER = 'AB', ROMAN = ['i', 'ii', 'iii', 'iv', 'v'];
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const button = (t, c, f) => { const b = el('button', t, c); b.type = 'button'; b.addEventListener('click', f); return b; };
  const marksText = m => m + (m > 1 ? ' marks' : ' mark'), html = (tag, h, c) => { const n = el(tag, null, c); n.innerHTML = h; return n; };
  const TITLE = document.title; let paper, questions, timer, tables = {}; const topic = {}, typed = {};

  /* ---------- the questions of a paper ---------- */
  async function load(p) {
    const set = await C.json('assets/mock/' + p.kind + '-' + Math.ceil(p.number / 100) + '.json'), rows = set[(p.number - 1) % 100];
    const parse = s => s.split('/').map(side => { const [main, last] = side.split('^'); return { ids: main.split('+').map(Number), last: last === undefined ? null : +last }; }), slots = rows.map(parse);
    const all = [...new Set(slots.flat().flatMap(a => a.last === null ? a.ids : [...a.ids, a.last]))];
    const parts = await Promise.all([...new Set(all.map(i => cfg.ids[i][1]))].map(c => C.json(cfg.chunks[c]))), by = new Map(parts.flat().map(q => [q.id, q])), q = i => by.get(cfg.ids[i][0]); all.forEach(i => { topic[cfg.ids[i][0]] = cfg.chapters[cfg.ids[i][2]]; });
    if (all.some(i => q(i).refs)) tables = await C.refs();
    return slots.map((sides, n) => { const s = cfg.papers[p.kind].slots[n]; return { n: n + 1, marks: s.marks, section: s.section, unit: s.unit, scheme: s.scheme, sides: sides.map(a => ({ parts: a.ids.map(q), last: a.last === null ? null : q(a.last) })) }; });
  }
  const single = i => i.sides.length === 1 && i.sides[0].parts.length === 1 ? i.sides[0].parts[0] : null;
  const auto = i => !!single(i) && C.isAuto(single(i));
  const every = side => side.last ? [...side.parts, side.last] : side.parts;
  /* Some questions hold (A) OR (B) in their own text. */
  const ownChoice = i => { const q = single(i); return !!q && !auto(i) && (q.chapter === 'networks' ? /^\s*\(A\)[\s\S]*\bOR\b[\s\S]*\(B\)/ : /\(A\)[\s\S]*\bOR\b[\s\S]*\(B\)/).test(C.text(q.question_html)); }; /* in a network case only the last part has a choice */
  const choice = i => i.sides.length > 1 || ownChoice(i);
  const partMarks = (i, side) => side.parts.length === 2 ? [2, i.marks - 2] : side.parts.map(() => i.marks / side.parts.length);

  /* ---------- keeping the student's work ---------- */
  let unsaved = false;
  function warn() { if (document.getElementById('not-saved')) return; const w = el('p', 'This browser is not saving your answers. Do not close or reload this page before you finish. Free some space on the phone, or leave private mode, and then type again.', 'sh-error'); w.id = 'not-saved'; w.setAttribute('role', 'alert'); const bar = root.querySelector('.exam-bar'); if (bar) bar.after(w); else root.prepend(w); }
  /* Another tab may have the same paper open, so only the answer that changed is written over the stored paper. */
  /* The last ten submitted papers stay on the device, so a new paper never deletes them. */
  const older = () => get(OLD, []);
  function keepOld(p) { let a = older().filter(x => x.start !== p.start).concat([p]).slice(-10); while (a.length && !put(OLD, a)) a = a.slice(1); return a.length > 0; }
  function save(p, n) {
    if (p.submitted && (get(KEY, null) || p).start !== p.start) { const ok = keepOld(p); if (!ok) warn(); return ok; }
    const old = get(KEY, null);
    if (n !== undefined && old && old.start === p.start && !old.submitted) ['answers', 'pick'].forEach(f => { const now = Object.assign({}, old[f], { [n]: (p[f] || {})[n] }); if (now[n] === undefined) delete now[n]; p[f] = now; }); if (n !== undefined) p.at = n;
    const ok = put(KEY, p); if (!ok) { unsaved = true; warn(); } else if (unsaved) { unsaved = false; const w = document.getElementById('not-saved'); if (w) w.remove(); } return ok;
  }
  const drop = () => { try { localStorage.removeItem(KEY); } catch (_) { /* nothing to remove */ } };
  /* Time is counted in small steps. Setting the clock of the phone back does not give more time. */
  const limit = p => cfg.papers[p.kind].minutes * 60000;
  function tick(p) { const now = Date.now(); p.used = (p.used || 0) + Math.max(0, now - (p.last || now)); p.last = now; return limit(p) - p.used; }
  const ago = p => limit(p) - (p.used || 0) - Math.max(0, Date.now() - (p.last || Date.now()));
  function mins(ms) { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); }

  /* The Back button of the phone goes from a paper to the list of papers. */
  function view(name) { root.replaceChildren(el('p', name === 'print' ? 'Preparing the paper…' : 'Opening the paper…', 'meta')); if (history.state && history.state.mock) history.replaceState({ mock: name }, '', '#' + name); else history.pushState({ mock: name }, '', '#' + name); }
  const leave = () => { if (history.state && history.state.mock) history.back(); else home(); };
  window.addEventListener('popstate', () => { if (!(history.state && history.state.mock)) { home(); window.scrollTo(0, 0); setTimeout(() => window.scrollTo(0, 0), 60); } });
  window.addEventListener('storage', e => {
    if (e.key !== KEY || !paper) return; let now = null; try { now = JSON.parse(e.newValue); } catch (_) { /* broken */ }
    if (paper.submitted && older().some(o => o.start === paper.start)) return; // an older paper is open; the other tab works on the newest one
    if (now && now.start === paper.start && !!now.submitted === !!paper.submitted) { if (!paper.submitted) { paper.answers = now.answers || {}; paper.pick = now.pick || {}; refresh(); } return; }
    clearInterval(timer); paper = null; const d = el('div', null, 'exam-route'); d.append(el('p', 'This paper was changed in another tab or window. Work in only one of them.'), button('Open the latest version', 'primary', () => { home(); })); root.replaceChildren(d); document.body.classList.remove('sitting', 'marking');
  });
  let refresh = () => {};
  window.addEventListener('hashchange', () => { if (/^#(full|short)-\d{1,3}$/.test(location.hash) && !paper) { home(); window.scrollTo(0, 0); } });

  /* Ask before something is lost. */
  function sure(after, text, yes, no, act) { const y = window.scrollY, old = document.getElementById('confirm'); if (old) old.remove(); const d = el('div', null, 'exam-route'); d.id = 'confirm'; d.tabIndex = -1; d.append(el('p', text), button(yes, 'primary', () => { d.remove(); act(); }), document.createTextNode(' '), button(no, '', () => { d.remove(); window.scrollTo(0, y); })); after.after(d); d.scrollIntoView({ block: 'center' }); d.focus(); }

  function home() {
    clearInterval(timer); paper = null; refresh = () => {}; root.replaceChildren(); document.title = TITLE; document.body.classList.remove('sitting', 'marking', 'printing');
    if (history.state && history.state.mock) history.replaceState(null, '', location.pathname + location.search);
    const live = get(KEY, null), sent = /^#(full|short)-(\d{1,3})$/.exec(location.hash);
    /* Read the paper again: it may have newer answers from another tab. */
    const open = () => { const now = get(KEY, null); if (!now) home(); else if (now.submitted) result(now); else sit(now); };
    if (live) {
      const b = el('div', null, 'exam-route'), title = cfg.papers[live.kind].name + ' ' + live.number, row = el('div', null, 'entry');
      if (!live.submitted) { const left = ago(live); b.append(el('h2', 'You have not finished ' + title), el('p', left > 0 ? 'Time left: ' + mins(left) + '. Your answers are saved.' : 'The time is up. Your answers are saved.')); row.append(button('Continue the paper', 'primary', open), button('Delete it', '', () => sure(row, 'Delete this paper and your answers?', 'Yes, delete', 'No, keep it', () => { drop(); home(); }))); }
      else { b.append(el('h2', live.left ? 'You have not finished marking ' + title : 'Your last paper: ' + title), el('p', live.left ? live.left + (live.left === 1 ? ' answer is' : ' answers are') + ' not marked yet.' : 'You can look at the questions and solutions again.')); row.append(button(live.left ? 'Finish marking' : 'See the paper again', 'primary', open)); }
      b.append(row); root.append(b);
    }
    const begin = (p, near) => { if (live && live.submitted) { if (keepOld(live)) sit(p); else sure(near, 'There is no space to keep your last paper. If you start a new paper, the answers of the old one are deleted.', 'Start the new paper', 'Go back', () => sit(p)); } else if (live) sure(near, 'You have an unfinished paper. If you start a new paper, its answers are deleted.', 'Start the new paper', 'Go back', () => sit(p)); else sit(p); };
    /* The link of one paper, for example mock-test.html#full-25. */
    if (sent && cfg.papers[sent[1]] && +sent[2] >= 1) { const kind = sent[1], number = +sent[2], b = el('div', null, 'exam-route'), row = el('div', null, 'entry'); typed[kind] = number; row.append(button('Start this paper', 'primary', () => begin({ kind, number, start: Date.now(), last: Date.now(), used: 0, answers: {}, pick: {} }, row))); b.append(el('h2', cfg.papers[kind].name + ' ' + number), el('p', 'This link is for one paper. ' + cfg.papers[kind].about), row); root.prepend(b); }
    const grid = el('div', null, 'grid two');
    for (const [kind, p] of Object.entries(cfg.papers)) {
      typed[kind] = typed[kind] || 1 + Math.floor(Math.random() * 999);
      const card = el('section', null, 'chapter-card-v2'); card.append(el('h3', p.name), el('p', p.about)); const label = el('label', 'Paper number (1 to 999)', 'paper-number'), n = el('input'); n.type = 'text'; n.inputMode = 'numeric'; n.autocomplete = 'off'; n.value = typed[kind]; label.append(n);
      const bad = el('p', null, 'sh-error'); bad.setAttribute('role', 'alert'); bad.hidden = true; n.addEventListener('input', () => { bad.hidden = true; });
      const go = act => () => { const t = n.value.trim(); if (/^\d{1,4}$/.test(t) && +t >= 1 && +t <= 999) { typed[kind] = +t; act(+t); } else { bad.textContent = 'Type a whole number from 1 to 999.'; bad.hidden = false; n.focus(); } }; const row = el('div', null, 'entry');
      row.append(button('Start the paper', 'primary', go(number => begin({ kind, number, start: Date.now(), last: Date.now(), used: 0, answers: {}, pick: {} }, row))), button('Print', '', go(number => print(kind, number, false))), button('Print with answers', '', go(number => print(kind, number, true))), button('Copy link', 'link', go(async function (number) { const b = row.lastChild, url = location.href.split('#')[0] + '#' + kind + '-' + number; try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } catch (_) { b.textContent = url; } setTimeout(() => { b.textContent = 'Copy link'; }, 4000); })));
      card.append(label, el('p', 'The same number always gives the same questions.', 'meta'), bad, row); grid.append(card);
    }
    root.append(grid, el('p', 'Teachers: to give one paper to the whole class, send its link. Everyone who has the number can also open the answers. For a test in the classroom, print the paper without its number: tap Print, and then “Class test”.', 'meta'));
    const h = get(HIST, []); if (h.length) { root.append(el('h2', 'Your results')); const t = el('table'), r = el('tr'), wrap = el('div', null, 'table-scroll'); ['Date', 'Paper', 'Marks', 'Time taken', 'Your answers'].forEach(x => { const c = el('th', x); c.scope = 'col'; r.append(c); }); t.append(r); h.slice().reverse().forEach(x => { const tr = el('tr');[new Date(x.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), cfg.papers[x.kind].name + ' ' + x.number, x.got + ' / ' + x.out + (x.left ? ' (' + x.left + ' not marked)' : ''), Math.round(x.time / 60000) + ' min'].forEach(v => tr.append(el('td', v))); const see = el('td'), p = older().find(o => o.start === x.date); if (live && live.start === x.date) see.textContent = 'At the top of this page'; else if (p) { const b = button(p.left ? 'Finish marking' : 'See again', '', () => { const now = older().find(o => o.start === x.date); if (now) result(now); }); b.setAttribute('aria-label', b.textContent + ': ' + cfg.papers[x.kind].name + ' ' + x.number); see.append(b); } else see.textContent = '–'; tr.append(see); t.append(tr); }); wrap.append(t); root.append(wrap); }
  }

  /* ---------- showing one question ---------- */
  function sectionHead(s) { const d = el('div', null, 'paper-section'); d.append(el('h2', 'Section ' + s), el('p', cfg.sections[s])); return d; }
  function intro(side) { const q = side.parts[0]; return side.parts.length === 1 ? '' : q.type === 'predict-output' ? 'Write the output of these SQL queries.' : q.chapter === 'sql' ? 'Write SQL queries to do the following.' : 'The binary file STUDENT.DAT has one record for each student, as a list [RollNo, Name, Marks].'; }
  const text = q => { const d = html('div', q.question_html); if (q.kind === 'Fill in the blank') d.prepend(el('strong', 'Fill in the blank: ')); return d; };
  function sideBody(i, side) {
    const d = el('div'), t = intro(side); if (t) d.append(el('p', t));
    if (side.parts.length === 1) { const x = text(side.parts[0]); if (auto(i)) { const o = x.querySelectorAll('ol[type=a]'); if (o.length) o[o.length - 1].remove(); } d.append(x); }
    else side.parts.forEach((q, k) => { const r = el('div', null, 'part'); r.append(el('strong', '(' + ROMAN[k] + ')'), text(q), el('span', '[' + partMarks(i, side)[k] + ']', 'part-marks')); d.append(r); });
    if (side.last) { const last = side.parts.length > 1 ? 'part (' + ROMAN[side.parts.length - 1] + ')' : 'the last part'; d.append(el('p', 'OR', 'or'), el('p', 'You can answer this in place of ' + last + '. It has the same marks.'), text(side.last)); }
    return d;
  }
  function body(i) {
    /* Tables and files stand above the question when (A) and (B) use the same ones, and otherwise inside (A) or (B). */
    const d = el('div', null, 'question-body'), refs = side => [...new Set(every(side).flatMap(q => q.refs || []))], context = side => [...new Set(every(side).map(q => q.context_html).filter(Boolean))], sig = side => refs(side).slice().sort().join() + context(side).join();
    const box = side => { const r = refs(side), c = context(side), a = el('details', null, 'shared-context'); a.open = true; a.append(el('summary', r.length ? C.refTitle({ refs: r }) : 'See the file'), html('div', c.join('') + r.map(x => tables[x]).join(''))); return a; }, common = i.sides.every(s => sig(s) === sig(i.sides[0]));
    if (common && sig(i.sides[0])) d.append(box(i.sides[0]));
    i.sides.forEach((side, k) => { if (k) d.append(el('p', 'OR', 'or')); const x = sideBody(i, side); if (!common && sig(side)) x.prepend(box(side)); if (i.sides.length > 1) { const r = el('div', null, 'side'); r.append(el('strong', '(' + LETTER[k] + ')'), x); d.append(r); } else d.append(x); }); return d;
  }
  function solution(i, only) {
    const d = el('div', null, 'answer');
    i.sides.forEach((side, k) => {
      if (only !== undefined && only !== k) return; if (i.sides.length > 1) d.append(el('h4', 'Answer to (' + LETTER[k] + ')'));
      side.parts.forEach((q, m) => { if (side.parts.length > 1) d.append(el('p', '(' + ROMAN[m] + ') ' + marksText(partMarks(i, side)[m]), 'block-label')); d.append((() => { const a = html('div', q.answer_html); C.links(a, q); return a; })()); });
      if (side.last) d.append(el('p', 'The choice after OR', 'block-label'), (() => { const a = html('div', side.last.answer_html); C.links(a, side.last); return a; })());
    }); return d;
  }
  /* Marks for single steps: from the solution, or else from the CBSE marking scheme for the same kind of question. */
  const hasSteps = side => side.parts.some(q => /marks?:|\bmarks? (for|each)/i.test(C.text(q.answer_html)) || /\[\d\]/.test(C.text(q.answer_html.replace(/<(pre|code)[\s\S]*?<\/\1>/g, ' ')))) /* row[2] in a program is not a mark */;
  const cbse = i => i.scheme ? 'How CBSE gives the marks in question ' + i.scheme[0] + ' of its sample paper 2026–27: ' + i.scheme[1] + ' If your question has other parts, share its marks between its own steps in the same way.' : '';
  function heading(i) { const h = el('h3', null, 'paper-q'); h.append(el('span', 'Q' + i.n), el('span', marksText(i.marks))); return h; }

  /* ---------- answering ---------- */
  async function sit(p) {
    view('paper'); clearInterval(timer); let set; try { set = await load(p); } catch (e) { root.replaceChildren(el('p', e.message + '. Check your connection and try again.'), button('Try again', 'primary', () => sit(p)), document.createTextNode(' '), button('Back to all papers', '', leave)); return; }
    if (!(history.state && history.state.mock)) return; /* The student went back while the paper was loading. */
    questions = set; paper = p; p.answers = p.answers || {}; p.pick = p.pick || {}; tick(p); document.body.classList.add('sitting'); document.body.classList.remove('marking'); root.replaceChildren();
    const bar = el('div', null, 'exam-bar'), clock = el('strong', mins(limit(p) - p.used), 'clock'), done = el('span'); clock.setAttribute('role', 'timer'); const jump = el('div', null, 'jump'), links = el('div', null, 'jump-grid'); jump.hidden = true; const list = button('Questions', '', () => { jump.hidden = !jump.hidden; list.setAttribute('aria-expanded', String(!jump.hidden)); }); list.setAttribute('aria-expanded', 'false'); jump.append(done, links); bar.append(clock, list, button('Submit', 'primary', () => ask()), jump); root.append(bar);
    root.append(el('h2', cfg.papers[p.kind].name + ' — paper ' + p.number, 'paper-title'), el('p', 'Tap an option for the one-mark questions. Write the long answers in your notebook, or type them here. Where you see OR, answer only one of the two. After you submit, you see the solutions and give yourself marks for the long answers. You can leave this page and come back: your answers are saved. The clock does not stop.', 'meta'));
    save(p); const fields = []; let last = '';
    questions.forEach(i => {
      if (i.section !== last) { root.append(sectionHead(i.section)); last = i.section; }
      const a = el('article', null, 'question'); a.id = 'mq' + i.n; a.append(heading(i), body(i));
      const choose = (legend, name, labels, key) => { const f = el('fieldset', null, 'choices' + (key === 'pick' ? ' pick' : '')); f.append(el('legend', legend, key === 'pick' ? '' : 'sr')); labels.forEach((t, k) => { const l = el('label'), r = el('input'); r.type = 'radio'; r.name = name; r.addEventListener('change', () => { p[key][i.n] = k; save(p, i.n); count(); }); fields.push(() => { r.checked = p[key][i.n] === k; }); const s = el('span'); if (key === 'pick') s.textContent = t; else s.innerHTML = '(' + 'abcdef'[k] + ') ' + t; l.append(r, s); f.append(l); }); a.append(f); };
      if (auto(i)) choose('Options for question ' + i.n, 'q' + i.n, single(i).options, 'answers');
      else {
        if (choice(i)) choose('I am answering', 'p' + i.n, ['(A)', '(B)'], 'pick');
        const t = el('textarea', null, 'answer-box'); t.rows = Math.min(8, 1 + i.marks * 2); t.placeholder = 'Write your answer here'; t.setAttribute('aria-label', 'Your answer to question ' + i.n); t.spellcheck = false;['autocapitalize', 'autocomplete', 'autocorrect'].forEach(x => t.setAttribute(x, 'off')); fields.push(() => { if (document.activeElement !== t) t.value = p.answers[i.n] || ''; }); t.addEventListener('input', () => { p.answers[i.n] = t.value; save(p, i.n); count(); }); a.append(t);
        const lines = () => { t.rows = Math.min(20, Math.max(1 + i.marks * 2, t.value.split('\n').length + 1)); }; t.addEventListener('input', lines); fields.push(lines);
        if (i.unit === 'Programming' || every(i.sides[0])[0].chapter === 'python-mysql') { const keys = window.SHRunner.typing(t); keys.hidden = true; t.addEventListener('focus', () => { keys.hidden = false; }); a.append(keys); }
      }
      root.append(a); links.append(button(String(i.n), '', () => { jump.hidden = true; list.setAttribute('aria-expanded', 'false'); a.scrollIntoView({ block: 'start' }); })); links.lastChild.setAttribute('aria-label', 'Go to question ' + i.n);
    });
    const has = i => auto(i) ? p.answers[i.n] !== undefined : !!String(p.answers[i.n] || '').trim();
    root.append(button('Submit the paper', 'primary', () => ask())); C.decorate(root, false); refresh = () => { fields.forEach(f => f()); count(); }; refresh();
    function count() { done.textContent = questions.filter(has).length + ' of ' + questions.length + ' answered'; [...links.children].forEach((l, k) => l.classList.toggle('has', has(questions[k]))); }
    function ask(up) { jump.hidden = true; const none = questions.filter(i => !has(i)).map(i => i.n), side = questions.filter(i => choice(i) && has(i) && p.pick[i.n] === undefined).map(i => i.n); sure(bar, (up ? 'The time is up. ' : '') + (none.length ? (none.length === 1 ? 'Question ' + none[0] + ' has' : none.length === questions.length ? 'No question has' : 'Questions ' + none.join(', ') + ' have') + (none.length === questions.length ? ' an answer here. ' : ' no answer here. ') : '') + (side.length ? 'You did not choose (A) or (B) in question' + (side.length > 1 ? 's ' : ' ') + side.join(', ') + '. ' : '') + 'Submit the paper now?', 'Yes, submit', 'Keep writing', submit); }
    let warned = false, beat = 0; timer = setInterval(() => { const left = tick(p); clock.textContent = left > 0 ? mins(left) : 'Time is up'; clock.classList.toggle('low', left < 600000); if (++beat % 10 === 0) { const s = get(KEY, null); if (s && s.start === p.start && !s.submitted) { s.used = p.used; s.last = p.last; put(KEY, s); } } if (left <= 0 && !warned) { warned = true; ask(true); } }, 1000);
    /* Go on at the question where the student stopped. */
    const at = p.at && document.getElementById('mq' + p.at); if (at) at.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
  }
  function submit() {
    const p = paper; tick(p); p.submitted = true; p.spent = Math.min(p.used, limit(p)); p.score = {}; questions.forEach(i => { if (auto(i)) p.score[i.n] = p.answers[i.n] === single(i).correct ? i.marks : 0; });
    /* Only multiple choice answers are known now. The rest are added when the student gives marks. */
    questions.forEach(i => { if (auto(i)) C.saveQuestion(single(i), { attempted: true, done: true, review: !p.score[i.n] }); }); save(p); result(p);
  }

  /* ---------- marking ---------- */
  async function result(p) {
    clearInterval(timer); refresh = () => {}; if (paper !== p) { view('paper'); let set; try { set = await load(p); } catch (e) { root.replaceChildren(el('p', e.message + '. Check your connection and try again.'), button('Try again', 'primary', () => result(p)), document.createTextNode(' '), button('Back to all papers', '', leave)); return; } if (!(history.state && history.state.mock)) return; questions = set; paper = p; }
    document.body.classList.remove('sitting'); root.replaceChildren(); window.scrollTo(0, 0); document.body.classList.add('marking'); const score = p.score, spent = p.spent; p.pick = p.pick || {};
    const bar = el('div', null, 'exam-bar'), sum = el('strong'), next = button('Next to mark', 'primary', () => {
      const i = questions.find(i => score[i.n] === undefined); if (!i) { window.scrollTo(0, 0); return; }
      const a = document.getElementById('mq' + i.n), here = a.getBoundingClientRect(), old = document.getElementById('mark-first'); if (old) old.remove();
      if (here.top < window.innerHeight / 2 && here.bottom > 120) { const s = a.querySelector('.self'), w = el('p', 'First choose your marks for this question.', 'sh-error'); w.id = 'mark-first'; w.setAttribute('role', 'alert'); s.after(w); s.scrollIntoView({ block: 'center' }); s.querySelector('select').focus({ preventScroll: true }); } else a.scrollIntoView({ block: 'start' });
    }); bar.append(sum, next); root.append(bar);
    const box = el('div', null, 'exam-route result'); box.setAttribute('aria-live', 'polite'); const again = button('Back to all papers', '', leave); root.append(el('h2', cfg.papers[p.kind].name + ' — paper ' + p.number), box, el('p', 'The site has marked the one-mark questions. For the others, compare your answer with the solution and choose your marks. Questions where you lose marks go to My revision.', 'meta')); let last = '';
    questions.forEach(i => {
      if (i.section !== last) { root.append(sectionHead(i.section)); last = i.section; }
      const a = el('article', null, 'question'), q = single(i); a.id = 'mq' + i.n; a.append(heading(i), body(i));
      if (auto(i)) { const u = el('ul', null, 'marked'); q.options.forEach((o, k) => { const li = html('li', '(' + 'abcdef'[k] + ') ' + o); if (k === q.correct) { li.className = 'ok'; li.append(el('strong', k === p.answers[i.n] ? ' Your answer is right: 1 mark' : ' Correct answer')); } if (k === p.answers[i.n] && k !== q.correct) { li.className = 'no'; li.append(el('strong', ' Your answer: 0 marks')); } u.append(li); }); a.append(u); }
      const picked = choice(i) ? p.pick[i.n] : undefined;
      if (auto(i) && p.answers[i.n] === undefined) a.append(el('p', 'You did not answer this question.', 'meta'));
      else if (!auto(i) && String(p.answers[i.n] || '').trim()) a.append(el('p', 'Your answer' + (picked === undefined ? '' : ' to (' + LETTER[picked] + ')'), 'block-label'), el('pre', p.answers[i.n], 'yours'));
      else if (!auto(i)) a.append(el('p', 'Nothing is typed here. Did you write the answer in your notebook? Compare it with the solution.', 'meta'));
      const d = el('details'); d.append(el('summary', 'Solution'), solution(i)); d.open = !auto(i); a.append(d);
      if (!auto(i)) {
        if (choice(i)) a.append(el('p', 'Only one of the two counts. Give marks for ' + (picked === undefined ? 'the one that you answered.' : '(' + LETTER[picked] + ').'), 'meta'));
        const side = i.sides[i.sides.length > 1 ? picked || 0 : 0]; if (!hasSteps(side)) { if (i.scheme && !side.parts.some(q => cfg.noScheme.includes(q.id))) a.append(el('p', cbse(i), 'meta')); else if (side.parts.length === 1) a.append(el('p', 'The solution gives no marks for single steps. Count the points or steps of the solution that you have, and give yourself the same share of the marks.', 'meta')); }
        const l = el('label', 'Your marks out of ' + i.marks + ': ', 'self'); const m = el('select'); m.append(new Option('Choose', '')); for (let v = 0; v <= i.marks; v += .5) m.append(new Option(String(v), String(v))); if (score[i.n] !== undefined) m.value = String(score[i.n]);
        m.addEventListener('change', () => { if (m.value === '') delete score[i.n]; else { score[i.n] = +m.value; i.sides[i.sides.length > 1 ? picked || 0 : 0].parts.forEach(x => C.saveQuestion(x, Object.assign({ attempted: true, review: score[i.n] < i.marks }, score[i.n] || String(p.answers[i.n] || '').trim() ? { done: true } : {}))); } total(); }); l.append(m); a.append(l);
      }
      root.append(a);
    });
    root.append(button('Back to all papers', '', leave)); C.decorate(root, false); total();
    function total() {
      const left = questions.filter(i => score[i.n] === undefined).length, got = Object.values(score).reduce((a, b) => a + b, 0), out = questions.reduce((a, i) => a + i.marks, 0); box.replaceChildren(el('p', got + ' / ' + out, 'big')); box.append(el('p', left ? 'So far. ' + left + (left === 1 ? ' answer is' : ' answers are') + ' waiting for your marks. Tap “Next to mark”.' : 'All answers are marked. Time taken: ' + Math.round(spent / 60000) + (Math.round(spent / 60000) === 1 ? ' minute.' : ' minutes.')));
      const t = el('table'); const r = el('tr');['Unit', 'Marks'].forEach(x => { const c = el('th', x); c.scope = 'col'; r.append(c); }); t.append(r);[...new Set(questions.map(i => i.unit))].forEach(u => { const q = questions.filter(i => i.unit === u); const tr = el('tr'); tr.append(el('td', u), el('td', q.reduce((a, i) => a + (score[i.n] || 0), 0) + ' / ' + q.reduce((a, i) => a + i.marks, 0))); t.append(tr); }); box.append(t);
      /* Which chapters to read again: the marks that were lost, chapter by chapter. */
      const lost = {}; questions.forEach(i => { const s = score[i.n]; if (s === undefined || s === i.marks) return; const side = i.sides[i.sides.length > 1 ? p.pick[i.n] || 0 : 0], [key, title] = topic[side.parts[0].id]; const x = lost[key] || (lost[key] = { key, title, marks: 0, list: [] }); x.marks += i.marks - s; x.list.push(i.n); });
      const rows = Object.values(lost).sort((a, b) => b.marks - a.marks);
      if (rows.length) { const ul = el('ul', null, 'revise'); rows.forEach(x => { const li = el('li'), a = el('a', x.title); a.href = 'chapter-' + x.key + '.html'; li.append(a, ': ' + x.marks + (x.marks === 1 ? ' mark' : ' marks') + ' lost'); const go = el('div', null, 'numbers'); go.append(el('span', x.list.length === 1 ? 'Question' : 'Questions')); li.append(go); x.list.forEach(n => { const b = button(String(n), '', () => document.getElementById('mq' + n).scrollIntoView({ block: 'start' })); b.setAttribute('aria-label', 'Go to question ' + n); go.append(b); }); ul.append(li); }); const r = el('p'), a = el('a', 'My revision'); a.href = 'my-revision.html'; r.append('You can try these questions again in ', a, '.'); box.append(el('h3', left ? 'Where you lost marks so far' : 'What to read again, most lost marks first'), ul, r); }
      box.append(again);
      sum.textContent = (left ? '' : 'Your marks: ') + got + ' / ' + out + (left ? ' · ' + left + ' to mark' : ''); next.textContent = left ? 'Next to mark' : 'See your result';
      p.left = left; save(p); const h = get(HIST, []), row = { date: p.start, kind: p.kind, number: p.number, got, out, time: spent, left }, at = h.findIndex(x => x.date === p.start); if (at < 0) h.push(row); else h[at] = row; put(HIST, h.slice(-20));
    }
  }

  /* ---------- printing ---------- */
  async function print(kind, number, answers) {
    view('print'); let set; try { set = await load({ kind, number }); } catch (e) { root.replaceChildren(el('p', e.message + '. Check your connection and try again.'), button('Back to all papers', '', leave)); return; } if (!(history.state && history.state.mock)) return;
    root.replaceChildren(); document.body.classList.add('printing'); document.title = cfg.papers[kind].name + ' ' + number + (answers ? ' - answers for the teacher' : ' - question paper'); const p = cfg.papers[kind], tools = el('div', null, 'entry no-print'); tools.append(button('Print or save as PDF', 'primary', async () => { await Promise.all([...root.querySelectorAll('.sheet img')].map(x => x.decode().catch(() => { /* printed without the picture */ }))); window.print(); }), button('Back to all papers', '', leave)); root.append(tools);
    const s = el('div', null, 'sheet'), name = el('p', p.name + ' ' + number + (answers ? ' with answers' : '')), choice = set.some(i => i.sides.length > 1); s.append(el('h2', 'Computer Science (083) — Class XII'), name, el('p', 'Time: ' + (p.minutes >= 60 ? p.minutes / 60 + (p.minutes === 60 ? ' hour' : ' hours') : p.minutes + ' minutes') + '     Maximum marks: ' + set.reduce((a, i) => a + i.marks, 0)), el('p', 'This paper has ' + set.length + ' questions. All are compulsory.' + (choice ? ' Where you see OR, answer only one of the two.' : '') + ' In one-mark questions write the letter and the text of the option. Write programs in Python.', 'meta')); let last = '';
    set.forEach(i => { if (i.section !== last) { s.append(sectionHead(i.section)); last = i.section; } const a = el('div', null, i.marks === 1 ? 'pq one' : 'pq'); const h = el('p', null, 'paper-q'); h.append(el('strong', i.n + '.'), el('span', '[' + i.marks + ']')); a.append(h, body(i)); if (auto(i)) { const o = el('ol', null, single(i).options.every(x => C.text(x).length < 34) ? 'short' : ''); o.type = 'a'; single(i).options.forEach(x => o.append(html('li', x))); a.append(o); } if (answers) { const n = solution(i); n.prepend(el('strong', 'Answer')); const used = i.sides.filter(x => !hasSteps(x)); if (i.scheme && used.length) n.append(el('p', cbse(i).replace(' If your question has other parts, share its marks between its own steps in the same way.', ''), 'meta')); a.append(n); } s.append(a); });
    const foot = el('p', 'Practice paper from Pulak’s Study Hub (pulakbaral.github.io/home/Python). It is not an official CBSE paper.', 'meta'); s.append(foot);
    /* In a class test the sheet must not show where the answers are. */
    if (!answers) { const note = el('p', '', 'meta no-print'), test = button('Class test: no paper number', '', () => { name.replaceChildren(...['School', 'Name', 'Class and roll number', 'Date'].map(x => el('span', x + ':', 'fill'))); name.className = 'fills'; foot.textContent = 'This is not an official CBSE paper.'; test.remove(); document.title = 'Class test - Computer Science'; note.textContent = 'The number and the web address are not on the sheet now. Write the number down for yourself: ' + p.name + ' ' + number + '. The questions are also on this site with their answers, so do not allow phones.'; }); tools.append(test, note); } s.querySelectorAll('img').forEach(x => { x.loading = 'eager'; }); s.querySelectorAll('pre').forEach(x => { x.tabIndex = 0; }); root.append(s); window.scrollTo(0, 0);
    /* A short question is not divided between two pages. */
    s.querySelectorAll('.pq').forEach(x => x.classList.toggle('keep', x.offsetHeight < 480));
  }

  /* After a reload in the middle of a paper, open the same paper again. */
  const live = get(KEY, null); if (location.hash === '#paper' && live && cfg.papers[live.kind]) { if (live.submitted) result(live); else sit(live); } else { if (/^#(paper|print)$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); home(); }
})();
