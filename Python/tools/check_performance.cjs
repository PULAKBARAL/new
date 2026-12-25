/* Verify lazy highlighting without making any network requests. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, '../assets/study.js'), 'utf8');
const fragment = source.slice(source.indexOf('    var highlighterRequest'), source.indexOf('    function enhanceCode()'));
function fixture() {
    const scripts = [], watched = [];
    let callback;
    function Observer(cb) { callback = cb; this.observe = t => watched.push(t); this.unobserve = () => {}; }
    const context = { window: { IntersectionObserver: Observer }, IntersectionObserver: Observer,
        document: { createElement: () => ({}), head: { appendChild: s => scripts.push(s) } } };
    vm.createContext(context); vm.runInContext(fragment, context);
    return { context, scripts, watched, intersect: targets => callback(targets.map(target => ({ target, isIntersecting: true }))) };
}
function code() {
    return { children: [], textContent: 'print("Python example")', isConnected: true,
        classList: { add() {} }, set innerHTML(value) { this.textContent = value; } };
}
(async () => {
    const f = fixture(), a = code(), b = code();
    f.context.observeCode(a); f.context.observeCode(b);
    assert.equal(f.scripts.length, 0, 'Hidden/offscreen code must not download highlighting');
    f.intersect([a, b]); assert.equal(f.scripts.length, 1, 'Share one request across visible blocks');
    f.context.window.hljs = { highlightAuto: text => ({ relevance: 10, value: text }) };
    f.scripts[0].onload(); await Promise.resolve(); await Promise.resolve();
    assert.equal(a.textContent, 'print("Python example")');
    const offline = fixture(), c = code(); offline.context.observeCode(c); offline.intersect([c]);
    offline.scripts[0].onerror(); await Promise.resolve(); await Promise.resolve();
    assert.equal(c.textContent, 'print("Python example")', 'Network failure preserves code');
    const legacy = fixture(); delete legacy.context.window.IntersectionObserver;
    legacy.context.observeCode(code()); assert.equal(legacy.scripts.length, 0);
    console.log('PASS: no offscreen requests, one shared visible-code request, preserved code, offline and older-browser fallbacks.');
})().catch(error => { console.error(error); process.exitCode = 1; });
