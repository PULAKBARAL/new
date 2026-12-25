/* Dependency-free regressions of actual site functions with small UI fixtures.
   Complements (does not replace) check_interactions.cjs and visual browser checks. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const between = (s, a, b) => { const start = s.indexOf(a); const end = s.indexOf(b, start); assert(start >= 0 && end > start); return s.slice(start, end); };
const classes = () => { const set = new Set(); return { contains: x => set.has(x), toggle(x, on) { on ? set.add(x) : set.delete(x); }, add: x => set.add(x), remove: x => set.delete(x) }; };
const ui = () => ({ value: '', textContent: '', hidden: true, style: {}, classList: classes(), setAttribute() {} });

// Actual reveal-counter event handler: repeated hide/show must count once.
const functionPage = read('python_Function_questions.html');
const buttons = [1, 2].map(i => ({ nextElementSibling: { style: { display: 'none' }, classList: { contains: s => s === 'solution' } },
    closest: () => ({ id: 'q-fnq-' + i }), addEventListener(event, f) { this.handler = f; } }));
const score = { textContent: '0' };
const counterSource = between(functionPage, 'const revealedQuestions = new Set();', '\n        });\n    </script>');
vm.runInNewContext(counterSource, { document: { getElementById: () => score, querySelectorAll: () => buttons } });
for (const display of ['block', 'none', 'block']) { buttons[0].nextElementSibling.style.display = display; buttons[0].handler(); }
assert.equal(score.textContent, 1);
buttons[1].nextElementSibling.style.display = 'block'; buttons[1].handler(); assert.equal(score.textContent, 2);

// Actual MCQ setup: stable IDs survive ordering changes and multi-answer items stay ungraded.
const study = read('assets/study.js');
let boxes = ['q-a', 'q-b'].map(id => ({ textContent: 'Answer: (b). Explanation', closest: () => ({ id }),
    list: { children: ['(a) First', '(b) Second'].map(textContent => ({ tagName: 'LI', textContent })) } }));
let wired = [];
const mcq = { document: { querySelectorAll: () => boxes }, readJSON: () => ({}), STORE_KEY: 'test', page: 'page',
    pageState: () => ({ m: {} }), findOptionList: b => b.list, getComputedStyle: () => ({ display: 'none' }),
    wireQuestion: (list, lis, opts, letters, box, id) => wired.push(id), writeJSON() {}, updateChip() {} };
vm.createContext(mcq);
vm.runInContext(between(study, '    function answerLetters(', '    function findRevealButton('), mcq);
mcq.setupMCQ(); assert.deepEqual(wired, ['q-a', 'q-b']);
boxes.reverse(); wired = []; mcq.setupMCQ(); assert.deepEqual(wired, ['q-b', 'q-a']);
boxes[0].textContent = 'Answer: (a) and (b). Both required'; wired = []; mcq.setupMCQ(); assert.deepEqual(wired, ['q-a']);

// Actual bank filtering and practice selection, using the real question data.
// Retained legacy-bank routines; chapter UI is checked by check_chapters.cjs.
const bank = read('sources/html/question_bank.html');
const data = JSON.parse(read('assets/qbank-data.js').replace(/^window\.QBANK\s*=\s*/, '').trim().replace(/;$/, ''));
const controls = new Map(); const control = id => { if (!controls.has(id)) controls.set(id, ui()); return controls.get(id); };
const chapters = data.chapters.map((c, ci) => ({ c, ci, sec: ui(), nav: ui(), navN: ui(), opt: ui(), meta: ui(),
    topics: c.topics.map((title, ti) => { const rows = data.q.filter(r => r[0] === ci && r[1] === ti); return { title, rows, det: ui(), cnt: ui(), items: rows.map(r => ({ r, li: ui(), hay: r[5].toLowerCase() })) }; }) }));
const ctx = { state: { q: '', cls: 0, type: -1, scope: 'all', practice: null }, D: data, chapters,
    document: { getElementById: control, querySelectorAll: () => [] }, typeBox: { querySelectorAll: () => [] },
    resultEl: ui(), goTo() {}, rowKey: r => r[3] + ':' + r[4] };
vm.createContext(ctx);
vm.runInContext(between(bank, '    function apply() {', "\n    document.getElementById('qb-reset-practice')"), ctx);
const shown = () => chapters.flatMap(ch => ch.topics.flatMap(t => t.items.filter(it => !it.li.classList.contains('qb-hide'))));
ctx.apply(); assert.equal(shown().length, data.q.length);
ctx.state.scope = 'core'; ctx.apply(); assert.equal(shown().length, data.q.filter(r => r[7].scope === 'core').length);
ctx.state.scope = 'enrichment'; ctx.apply(); assert.equal(shown().length, data.q.filter(r => r[7].scope === 'enrichment').length);
ctx.state.q = 'zzzz-no-match'; ctx.apply(); assert.equal(shown().length, 0);
const chapter = chapters.find(ch => ch.c.k === 'func');
ctx.startPractice(chapter); assert.equal(shown().length, 10);
assert(shown().every(it => data.chapters[it.r[0]].k === 'func' && it.r[7].scope === 'core'));
assert(new Set(shown().map(it => it.r[2])).size >= 3);
ctx.state.practice = null; ctx.state.cls = 11; ctx.apply();
assert(shown().every(it => data.chapters[it.r[0]].cls === 11));

// Actual modal keyboard handler: Tab wraps, Escape closes.
const topics = read('assets/topics.js');
const first = { focus() { modalCtx.document.activeElement = this; } };
const last = { focus() { modalCtx.document.activeElement = this; } };
let handler, closed = false;
const modalCtx = { document: { activeElement: first, addEventListener: (name, f) => { handler = f; } },
    modal: { classList: { contains: () => true }, contains: el => el === first || el === last, querySelectorAll: () => [first, last] },
    closeMap() { closed = true; } };
vm.runInNewContext(between(topics, "            document.addEventListener('keydown'", '\n            document.body.appendChild(modal);'), modalCtx);
handler({ key: 'Tab', shiftKey: true, preventDefault() {} }); assert.equal(modalCtx.document.activeElement, last);
handler({ key: 'Tab', shiftKey: false, preventDefault() {} }); assert.equal(modalCtx.document.activeElement, first);
handler({ key: 'Escape', preventDefault() {} }); assert(closed);
console.log('PASS: reveal counter, stable/reordered MCQ IDs, multi-answer exclusion, real-data scope/class/search filtering, diverse 10-question practice and dialog keyboard logic.');
