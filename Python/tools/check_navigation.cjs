/* Exercise clean.js navigation with lightweight event fixtures, without network. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
class Element {
    constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.events = {}; this.value = ''; this.textContent = ''; this.dataset = {}; this.classes = new Set(); this.classList = { add: x => this.classes.add(x), contains: x => this.classes.has(x) }; }
    appendChild(child) { this.children.push(child); return child; }
    insertBefore(child) { this.children.unshift(child); }
    insertAdjacentElement(where, child) { this.adjacent = child; }
    setAttribute(k, v) { this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k]; }
    hasAttribute(k) { return k in this.attrs; }
    addEventListener(k, f) { (this.events[k] ||= []).push(f); }
    emit(k, e = {}) { (this.events[k] || []).forEach(f => f.call(this, e)); }
    click() { this.clicks = (this.clicks || 0) + 1; this.emit('click'); }
    add(option) { this.appendChild(option); }
}
const body = new Element('body'), main = new Element('main'), aside = new Element('aside');
const tabs = ['notes', 'questions'].map((id, i) => { const t = new Element('a'); t.dataset.target = id; t.textContent = id; if (!i) t.classes.add('active'); return t; });
const buttons = ['|', 'basics|', 'basics|types'].map(key => { const b = new Element('button'); b._key = key; return b; });
const sidebar = { closest: () => aside, querySelectorAll: () => tabs };
const events = new Element('events');
const doc = { readyState: 'complete', body, title: 'Functions', addEventListener: (k, f) => events.addEventListener(k, f),
    querySelector: s => s === 'main' ? main : s === '.tp-panel' ? {} : null,
    querySelectorAll: s => s === '.tp-banner' ? [] : buttons, getElementById: () => sidebar, createElement: tag => new Element(tag) };
const window = new Element('window');
window.PAGE_TOPICS = { topics: [['basics','Basics',[['types','Types'],['empty','No questions']]]] };
const context = { document: doc, window, navigator: {}, location: { pathname: '/Python/python_Function_questions.html', hash: '' },
    Option: function (text, value) { const e = new Element('option'); e.textContent = text; e.value = value; return e; } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../assets/clean.js'), 'utf8'), context);
assert.equal(main.id, 'study-content');
const nav = body.children.find(x => x.className === 'clean-bar');
assert.deepEqual(nav.children.map(x => x.href), ['python.html','python.html','mock-test.html','python-lab.html','my-revision.html','python.html#tools']);
assert(aside.classes.has('ui-course-sidebar'));
const [sections, topics] = (assert.equal(nav.adjacent.className, 'clean-newer'), assert.equal(nav.adjacent.children[1].href, 'chapter-functions.html'), nav.adjacent.adjacent).children.map(label => label.children[0]);
assert.equal(sections.value, 'notes'); sections.value = 'questions'; sections.emit('change'); assert.equal(tabs[1].clicks, 1);
tabs[0].click(); assert.equal(sections.value, 'notes');
assert.equal(topics.children[1].children.length, 2); // Empty subtopic excluded.
topics.value = 'basics|types'; topics.emit('change'); assert.equal(buttons[2].clicks, 1);
// topics.js tells the page after every change of the filter: a button, "Show all" or a link to a hidden question.
events.emit('tp-filter'); assert.equal(topics.value, '|');
buttons[2].setAttribute('aria-pressed','true'); events.emit('tp-filter'); assert.equal(topics.value, 'basics|types');
let prevented = false; tabs[1].emit('keydown', { key: 'Enter', preventDefault() { prevented = true; } });
assert(prevented); assert.equal(tabs[1].clicks, 2);
console.log('PASS: shared navigation, skip target, mobile section/topic changes, empty-topic exclusion, hash synchronization and keyboard activation.');
