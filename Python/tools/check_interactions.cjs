/* Offline DOM regression suite; install jsdom separately, then set DOM_TEST_MODULE
   to its entry point if it is not on Node's module path. No browser or network used. */
const { JSDOM, VirtualConsole } = require(process.env.DOM_TEST_MODULE || 'jsdom');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function load(name, saved = null) {
    const errors = [];
    const console = new VirtualConsole();
    console.on('jsdomError', e => { if (!String(e).includes('Could not parse CSS')) errors.push(String(e)); });
    const dom = new JSDOM(fs.readFileSync(path.join(root, name), 'utf8'), {
        url: 'https://offline-test.invalid/Python/' + name,
        runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console
    });
    const w = dom.window;
    w.scrollTo = () => {};
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.fetch = async url => { const file = path.join(root, url); const body = fs.readFileSync(file, 'utf8'); return { ok: true, text: async () => body, json: async () => JSON.parse(body) }; };
    w.navigator.clipboard = { writeText: async () => {} };
    if (saved) w.localStorage.setItem('sh-progress-v2', saved);
    // Local style text only. External CDN links and scripts are never requested.
    w.document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
        const href = link.getAttribute('href');
        if (/^https?:/.test(href)) return;
        const file = path.join(root, href);
        if (fs.existsSync(file)) {
            const style = w.document.createElement('style'); style.textContent = fs.readFileSync(file, 'utf8');
            w.document.head.appendChild(style);
        }
    });
    const deferred = [];
    for (const script of [...w.document.querySelectorAll('script')]) {
        const src = script.getAttribute('src');
        if (src && /^https?:/.test(src)) continue;
        if (src && script.defer) { deferred.push(src); continue; }
        if (script.type && !['text/javascript', 'application/javascript'].includes(script.type)) continue;
        w.eval(src ? fs.readFileSync(path.join(root, src), 'utf8') : script.textContent);
    }
    deferred.forEach(src => w.eval(fs.readFileSync(path.join(root, src), 'utf8')));
    await pause(80);
    assert.deepEqual(errors, [], name + ': script errors');
    return { dom, w, d: w.document, errors };
}

(async () => {
    let ctx = await load('chapter-functions.html');
    let { w, d } = ctx;
    assert.equal(d.querySelectorAll('#questions .question').length, 0);
    d.querySelector('[data-tab="practise"]').click(); await pause(100);
    assert.equal(d.querySelectorAll('#questions .question').length, 20);
    const type = d.getElementById('type-filter');
    type.value = 'program'; type.dispatchEvent(new w.Event('input'));
    assert([...d.querySelectorAll('#questions .question h3')].every(n => n.textContent.includes('program')));
    type.value = ''; type.dispatchEvent(new w.Event('input'));
    const firstCard = d.querySelector('#questions .question');
    assert.equal(firstCard.querySelector('details').open, false);
    firstCard.querySelector('.question-controls input').click();
    assert(JSON.parse(w.localStorage.getItem('sh-progress-v2')).books[firstCard.id].done);
    const search = d.getElementById('question-search');
    search.value = 'zzzz-no-question'; search.dispatchEvent(new w.Event('input'));
    assert.equal(d.querySelectorAll('#questions .question').length, 0);
    d.querySelector('[data-tab="test"]').click(); await pause(30);
    d.getElementById('start-quiz').click(); await pause(30);
    assert.equal(d.querySelectorAll('#quiz .question').length, 10);
    const ids = [...d.querySelectorAll('[id]')].map(n => n.id);
    assert.equal(ids.length, new Set(ids).size);
    assert.deepEqual(ctx.errors, []); ctx.dom.window.close();

    ctx = await load('python_Function_questions.html'); ({ w, d } = ctx);
    const first = d.querySelector('#q-fnq-76 .toggle-solution-btn');
    first.click(); assert.equal(d.getElementById('score-num').textContent, '1');
    first.click(); first.click(); assert.equal(d.getElementById('score-num').textContent, '1');
    d.querySelector('#q-fnq-77 .toggle-solution-btn').click();
    assert.equal(d.getElementById('score-num').textContent, '2');
    d.querySelector('#q-fnq-78 .sh-opt:nth-child(3)').click();
    const saved = w.localStorage.getItem('sh-progress-v2');
    const progress = JSON.parse(saved)['python_Function_questions.html'];
    assert.equal(progress.m['q-fnq-78'].c, true);
    assert(progress.d.includes('q-fnq-78'));
    const open = d.querySelector('.tp-mapbtn'); open.focus(); open.click();
    const close = d.querySelector('.tp-close');
    assert.equal(d.activeElement, close);
    assert.equal(d.querySelector('.tp-modal').getAttribute('aria-modal'), 'true');
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
    assert.equal(d.activeElement, [...d.querySelectorAll('.tp-modal a')].pop());
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(d.activeElement, open);
    assert(!d.querySelector('.tp-modal').classList.contains('show'));
    const filter = [...d.querySelectorAll('.tp-topic')].find(b => b.querySelector('.tp-n').textContent !== '0');
    filter.click(); assert.equal(filter.getAttribute('aria-pressed'), 'true');
    w.location.hash = '%E0%A4%A'; await pause(30); // malformed fragment must not crash navigation
    assert.deepEqual(ctx.errors, []); ctx.dom.window.close();
    ctx = await load('python_Function_questions.html', saved);
    assert(ctx.d.querySelector('#q-fnq-78 .sh-opt:nth-child(3)').classList.contains('sh-correct'));
    ctx.dom.window.close();

    ctx = await load('python_network.html');
    ctx.d.querySelector('[data-target="sec13"]').click();
    assert(ctx.d.getElementById('sec13').classList.contains('active'));
    assert.equal(ctx.d.getElementById('sec13').parentElement.tagName, 'MAIN');
    assert.deepEqual(ctx.errors, []); ctx.dom.window.close();
    console.log('PASS: scope/class/search filters, mixed chapter practice, reveal counter, stable quiz persistence, topic filtering, dialog focus/keyboard, malformed hashes and network tab.');
})().catch(error => { console.error(error); process.exitCode = 1; });
