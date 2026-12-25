/* Run buttons, Python Lab, SQL Lab and self-checking challenges.
   Python (about 13 MB, once) and the database (under 1 MB) load only after the student presses Run. */
(function () {
  'use strict';
  const here = document.currentScript ? document.currentScript.src : location.href;
  const base = new URL('.', here).href, version = new URL(here).search; /* the same version as this file */
  function el(tag, text, cls) { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
  function button(text, cls, fn) { const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { if (v != null && window.SHChapter && window.SHChapter.notSaved) window.SHChapter.notSaved(); } return null; }
  /* Browsers do not let a page opened as a file load Python or the database. */
  const AS_FILE = location.protocol === 'file:' ? 'Run works only on the website. This page was opened as a file from the computer. Open it at pulakbaral.github.io/home/Python, or start a local server.' : '';
  let dataPromise;
  /* Bring a result into view, above the tabs at the bottom of a phone. */
  function reveal(n) { if (n.getBoundingClientRect().bottom > window.innerHeight - 80) n.scrollIntoView({ block: n.offsetHeight > window.innerHeight * .6 ? 'start' : 'center' }); }
  const many = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  function script(src) { return new Promise((ok, no) => { const s = el('script'); s.src = base + src + (src.startsWith('vendor/') ? '' : version); s.onload = ok; s.onerror = () => no(Error('Could not load ' + src + '. Check your connection.')); document.head.append(s); }); }
  function data() { return dataPromise || (dataPromise = (window.SHData ? Promise.resolve() : script('practice-data.js')).then(() => window.SHData).catch(e => { dataPromise = null; throw e; })); }
  function bytes(b64) { return Uint8Array.from(atob(b64), c => c.charCodeAt(0)); }
  async function freshFiles(set) { const d = await data(); const own = (d.files_of || {})[set] || {}, f = {}; for (const [n, v] of Object.entries(d.files)) if (!Object.keys(own).some(x => x.toLowerCase() === n.toLowerCase())) f[n] = bytes(v.b); for (const [n, v] of Object.entries(own)) f[n] = bytes(v.b); return f; }

  /* ---------- Python worker ---------- */
  let worker, booted = false, seq = 0, onPercent = null; const waiting = new Map();
  function getWorker() {
    if (worker) return worker;
    worker = new Worker(base + 'py-worker.js' + version, { type: 'module' });
    worker.onmessage = e => { const w = waiting.get(e.data.id); if (!w) return; if (e.data.started) { w.started(); return; } if (e.data.percent) { if (onPercent) onPercent(e.data.percent); return; } waiting.delete(e.data.id); w.done(e.data); };
    worker.onerror = e => { e.preventDefault && e.preventDefault(); fail('Python could not start. Check your connection, or update your browser and try again.'); };
    return worker;
  }
  function fail(message) { if (worker) worker.terminate(); worker = null; booted = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(w => w.done({ ok: false, message })); }
  const FIRST = 'Getting Python ready. The first time takes a little while…';
  function send(msg, limit, show) {
    onPercent = show && !booted ? n => { show.textContent = FIRST + ' ' + n + '% downloaded.'; } : null;
    if (AS_FILE) return Promise.resolve({ ok: false, message: AS_FILE });
    return new Promise(resolve => {
      const id = ++seq; let timer;
      waiting.set(id, {
        started() { booted = true; timer = setTimeout(() => fail('Stopped after ' + limit + ' seconds. The program may have a loop that never ends.'), limit * 1000); },
        done(r) { clearTimeout(timer); if (r.ok) booted = true; resolve(r); }
      });
      try { getWorker().postMessage(Object.assign({ id }, msg)); } catch (_) { fail('This browser cannot run Python. Please update it, or use Chrome.'); }
    });
  }

  /* ---------- editor ---------- */
  /* Tab, Enter that keeps the spaces at the start of a line, and a row of keys that are hard to find on a phone. */
  function typing(t, onRun) {
    function insert(s, back) { const a = t.selectionStart, b = t.selectionEnd; t.setRangeText(s, a, b, 'end'); if (back) t.selectionStart = t.selectionEnd = t.selectionEnd - back; t.dispatchEvent(new Event('input')); t.focus(); }
    let leave = false;
    t.addEventListener('keydown', e => {
      if (e.key === 'Escape') { leave = true; return; }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && onRun) { e.preventDefault(); onRun(); return; }
      if (e.key === 'Tab' && !leave) {
        e.preventDefault(); const a = t.selectionStart, start = t.value.lastIndexOf('\n', a - 1) + 1;
        if (e.shiftKey) { const lead = t.value.slice(start).match(/^ {1,4}/); if (lead) { t.setRangeText('', start, start + lead[0].length, 'preserve'); t.dispatchEvent(new Event('input')); } } else insert('    ');
      } else if (e.key === 'Enter') {
        const line = t.value.slice(t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, t.selectionStart); const pad = line.match(/^ */)[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '');
        if (pad) { e.preventDefault(); insert('\n' + pad); }
      }
      leave = false;
    });
    const keys = el('div', null, 'sh-keys'); keys.setAttribute('aria-label', 'Quick keys');
    [['Tab', '    ', 0], [':', ':', 0], ['( )', '()', 1], ['[ ]', '[]', 1], ["' '", "''", 1], ['" "', '""', 1], ['=', '=', 0], ['_', '_', 0], ['#', '# ', 0]].forEach(([name, s, back]) => { const b = button(name, 'sh-key', () => insert(s, back)); b.tabIndex = -1; b.addEventListener('mousedown', e => e.preventDefault()); keys.append(b); });
    const back = button('← Tab', 'sh-key', () => { const start = t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, lead = /^ {1,4}/.exec(t.value.slice(start)); if (lead) { t.setRangeText('', start, start + lead[0].length, 'preserve'); t.dispatchEvent(new Event('input')); } t.focus(); }); back.setAttribute('aria-label', 'Move the line to the left'); back.tabIndex = -1; back.addEventListener('mousedown', e => e.preventDefault()); keys.firstChild.after(back);
    return keys;
  }
  function editor(code, label, onRun) {
    const box = el('div', null, 'sh-editor'); const t = el('textarea', null, 'sh-code'); t.value = code || ''; t.spellcheck = false;
    ['autocapitalize', 'autocomplete', 'autocorrect'].forEach(a => t.setAttribute(a, 'off')); t.setAttribute('aria-label', label); t.setAttribute('wrap', 'off');
    const fit = () => { t.rows = Math.min(24, Math.max(5, t.value.split('\n').length + 1)); };
    t.addEventListener('input', fit); fit();
    const keys = typing(t, onRun);
    box.append(t, keys); return { box, t, fit };
  }
  const SIZE_NOTE = 'The first time, Run downloads Python (up to 13 MB). Use Wi-Fi if you can. After that it starts quickly.';

  /* Many answers only define a function. Running them shows nothing until the function is called. */
  function callHelp(out, code, add) {
    const defs = [...code.matchAll(/^def\s+(\w+)\s*\(([^)]*)\)/gm)], top = code.split('\n').filter(l => /^\S/.test(l) && !/^(def|#)/.test(l)).join('\n');
    const idle = defs.filter(d => !new RegExp('\\b' + d[1] + '\\s*\\(').test(top)); if (!idle.length || idle.length < defs.length) return;
    const ready = idle.filter(d => !d[2].trim()); out.append(el('p', ready.length ? 'The program only defines ' + (idle.length > 1 ? 'functions. A function works when you call it.' : 'a function. A function works when you call it.') : 'The program only defines ' + (idle.length > 1 ? 'functions' : 'a function') + '. To see it work, add a line that calls it with values, such as ' + idle[idle.length - 1][1] + '(...).'));
    if (ready.length) { const row = el('p', null, 'entry'); ready.slice(-4).forEach(d => row.append(button('Add ' + d[1] + '() and run', '', () => add(d[1] + '()')))); out.append(row); }
  }

  /* ---------- Python runner ---------- */
  function mountPython(root, options) {
    const o = Object.assign({ code: '', key: '', files: true }, options); root.classList.add('sh-runner');
    const saved = o.key ? store('sh-code-' + o.key) : null;
    const run = button('Run', 'primary sh-run', start), stop = button('Stop', '', () => { fail('Stopped.'); }); stop.hidden = true;
    const ed = editor(saved != null ? saved : o.code, o.label || 'Python program', start);
    if (o.key) ed.t.addEventListener('input', () => store('sh-code-' + o.key, ed.t.value));
    const reset = button('Undo my changes', '', () => { ed.t.value = o.code; ed.fit(); if (o.key) store('sh-code-' + o.key, null); });
    const bar = el('div', null, 'sh-runbar'); bar.append(run, stop, reset);
    const note = el('p', booted ? '' : SIZE_NOTE, 'meta sh-size'); const out = el('div', null, 'sh-out'); out.setAttribute('role', 'status'); out.hidden = true;
    const drawer = el('details', null, 'sh-files'); drawer.append(el('summary', 'Files your program can use')); const list = el('div'); drawer.append(list); drawer.hidden = !o.files;
    root.append(ed.box, bar, note, out, drawer);
    let files = null, preview = {}, inputs = [], seed = 1, busy = false, code = '';
    drawer.addEventListener('toggle', async () => { if (drawer.open) { try { files = files || await freshFiles(o.schema); showFiles(); } catch (e) { list.textContent = e.message; } } });
    function showFiles() {
      list.replaceChildren(); const names = Object.keys(files).filter(n => n !== '#db').sort(); const text = new TextDecoder();
      names.forEach(n => { const d = el('details'); d.append(el('summary', n)); d.append(el('pre', /\.dat$/i.test(n) ? (preview[n] || 'Binary file. Its records are shown here after a program has run.') : text.decode(files[n]).slice(0, 4000) || '(empty file)', 'sh-file')); list.append(d); });
      list.append(button('Restore the sample files', '', async () => { files = await freshFiles(o.schema); preview = {}; showFiles(); }));
    }
    async function start() { if (busy) return; inputs = []; seed = 1 + Math.floor(Math.random() * 1e6); code = ed.t.value; if (!code.trim()) { ed.t.focus(); return; } execute(); }
    async function execute() {
      let wait = null; busy = true; run.disabled = true; stop.hidden = false; out.hidden = false; note.textContent = ''; if (!inputs.length) out.replaceChildren(wait = el('p', booted ? 'Running…' : FIRST, 'meta'));
      let r; try { files = files || await freshFiles(o.schema); const d = await data(); r = await send({ kind: 'run', code, inputs, seed, files, schema: d[o.schema] || d.schema }, 10, wait); } catch (e) { r = { ok: false, message: e.message }; }
      busy = false; run.disabled = false; stop.hidden = true; out.replaceChildren();
      if (!r.ok) { out.append(el('p', r.message, 'sh-error')); return; }
      const x = r.result; const screen = el('pre', x.out, 'sh-screen'); 
      if (x.need != null) {
        const form = el('form', null, 'sh-input'); const field = el('input'); field.type = 'text'; field.setAttribute('aria-label', x.need || 'Input for the program'); field.autocomplete = 'off';
        form.append(field, el('button', 'Enter', 'primary')); form.addEventListener('submit', e => { e.preventDefault(); inputs.push(field.value); execute(); });
        out.append(screen, form); field.focus({ preventScroll: true }); reveal(form); return;
      }
      files = r.files; preview = Object.assign(preview, r.preview); if (drawer.open) showFiles();
      if (x.out || !x.error) out.append(x.out ? screen : el('p', 'The program ran and displayed nothing.', 'meta'));
      if (!x.out && !x.error) callHelp(out, code, line => { ed.t.value = ed.t.value.replace(/\s*$/, '\n\n') + line + '\n'; ed.fit(); ed.t.dispatchEvent(new Event('input')); start(); });
      if (x.error) { const box = el('div', null, 'sh-error'); box.append(el('strong', (x.line ? 'Line ' + x.line + ': ' : '') + x.error)); if (x.help) box.append(el('p', x.help)); out.append(box); if (x.line) markLine(ed.t, x.line); }
      reveal(out); if (o.onResult) o.onResult(x);
    }
    return { get code() { return ed.t.value; }, set code(v) { ed.t.value = v; ed.fit(); }, start };
  }
  function markLine(t, n) { const lines = t.value.split('\n'); const a = lines.slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0); try { t.setSelectionRange(a, a + (lines[n - 1] || '').length); } catch (_) { /* not focusable */ } }

  /* ---------- SQL ---------- */
  let sqlEngine;
  function engine() { if (AS_FILE) return Promise.reject(Error(AS_FILE)); return sqlEngine || (sqlEngine = Promise.all([script('sql-shim.js'), script('vendor/sqljs/sql-wasm.js'), data()]).then(() => window.initSqlJs({ locateFile: f => base + 'vendor/sqljs/' + f })).catch(e => { sqlEngine = null; throw /wasm|abort/i.test(e.message) ? Error('The database could not be loaded. Check your connection and tap Run again.') : e; })); }
  async function newDatabase(which) { const S = await engine(), db = new S.Database(); db.run((await data())[which || 'schema']); return window.SHSqlShim.open(db); }
  function runSql(db, text) {
    const results = []; const parts = window.SHSqlShim.split(text); if (!parts.length) return [{ message: 'Type an SQL command first.' }];
    for (const p of parts) {
      const r = window.SHSqlShim.run(db, p); if (r.table) try { r.table.kinds = window.SHSqlShim.kinds(db, p, r.table.columns); } catch (_) { /* plain numbers */ }
      const word = p.trim().split(/\s+/)[0].toUpperCase();
      results.push(r.changed == null ? r : { message: /^(INSERT|UPDATE|DELETE)$/.test(word) ? 'Query OK, ' + many(r.changed, 'row') + ' affected' : 'Query OK' });
      if (results[results.length - 1].error) break;
    }
    return results;
  }
  function cell(v) { return v == null ? 'NULL' : typeof v === 'number' && !Number.isInteger(v) ? String(+v.toFixed(4)) : String(v); }
  function tableView(t) {
    const wrap = el('div', null, 'table-scroll'); const tb = el('table', null, 'sh-result'); const h = el('tr'); t.columns.forEach(c => { const th = el('th', c); th.scope = 'col'; h.append(th); }); const head = el('thead'); head.append(h); tb.append(head); const body = el('tbody');
    t.rows.slice(0, 200).forEach(r => { const tr = el('tr'); r.forEach((v, i) => { const k = t.kinds && t.kinds[i]; tr.append(el('td', typeof v === 'number' && typeof k === 'number' ? v.toFixed(k) : cell(v))); }); body.append(tr); }); tb.append(body); wrap.append(tb); return wrap;
  }
  function showSql(out, results) { out.hidden = false; out.replaceChildren(); results.forEach(r => { if (r.table) out.append(tableView(r.table), el('p', r.table.rows.length ? many(r.table.rows.length, 'row') : 'Empty set', 'meta')); else if (r.error) out.append(el('p', r.error, 'sh-error')); else out.append(el('p', r.message, 'meta')); }); }
  function mountSql(root, options) {
    /* Every box has its own tables: a DELETE in one answer must not change the result of another. */
    const o = Object.assign({ code: '', key: '', schema: 'schema' }, options); let own = null; root.classList.add('sh-runner');
    const saved = o.key ? store('sh-code-' + o.key) : null; const ed = editor(saved != null ? saved : o.code, 'SQL commands', () => execute(ed.t.value)); ed.box.querySelector('.sh-keys').remove();
    if (o.key) ed.t.addEventListener('input', () => store('sh-code-' + o.key, ed.t.value));
    const out = el('div', null, 'sh-out'); out.setAttribute('role', 'status'); out.hidden = true; const bar = el('div', null, 'sh-runbar'); const run = button('Run', 'primary sh-run', () => execute(ed.t.value));
    bar.append(run, button('Show tables', '', () => execute('SHOW TABLES;')), button('Reset tables', '', async () => { try { if (own) own.close(); own = null; own = await newDatabase(o.schema); showSql(out, [{ message: 'All tables are back to their starting rows.' }]); } catch (e) { showSql(out, [{ error: e.message }]); } }));
    root.append(ed.box, bar, out);
    const start = () => execute(ed.t.value);
    async function execute(sql) { run.disabled = true; try { own = own || await newDatabase(o.schema); showSql(out, runSql(own, sql)); reveal(out); if (o.onRun) o.onRun(); } catch (e) { showSql(out, [{ error: e.message }]); } run.disabled = false; }
    return { get code() { return ed.t.value; }, set code(v) { ed.t.value = v; ed.fit(); }, start };
  }

  /* ---------- challenges ---------- */
  function solved(kind) { try { return JSON.parse(store('sh-challenges-' + kind) || '[]'); } catch (_) { return []; } }
  function markSolved(kind, id) { const s = solved(kind); if (!s.includes(id)) { s.push(id); store('sh-challenges-' + kind, JSON.stringify(s)); } }
  function challenges(root, kind, items) {
    const progress = el('p', null, 'meta'); const list = el('div', null, 'sh-challenges'); root.append(progress, list);
    const count = () => { progress.textContent = items.filter(i => solved(kind).includes(i.id)).length + ' of ' + items.length + ' solved'; }; count();
    items.forEach((item, n) => {
      const d = el('details', null, 'sh-challenge'); d.id = item.id; const s = el('summary'); const tick = el('span', solved(kind).includes(item.id) ? '✓' : '', 'sh-tick');
      s.append(tick, el('span', (n + 1) + '. ' + item.title, 'sh-ctitle'), el('span', item.topic + ' · ' + item.level, 'meta')); d.append(s); list.append(d);
      d.addEventListener('toggle', () => {
        if (!d.open || d.dataset.ready) return; d.dataset.ready = '1'; const task = el('div', null, 'sh-task'); task.innerHTML = item.task; d.append(task);
        const key = 'c-' + item.id, saved = store('sh-code-' + key); const out = el('div', null, 'sh-out'); out.setAttribute('role', 'status'); out.hidden = true;
        const ed = editor(saved != null ? saved : item.start || '', 'Your answer', check); if (kind === 'sql') ed.box.querySelector('.sh-keys').remove(); ed.t.addEventListener('input', () => store('sh-code-' + key, ed.t.value));
        const bar = el('div', null, 'sh-runbar'); const go = button('Check my answer', 'primary', check); bar.append(go, button('Reset', '', () => { ed.t.value = item.start || ''; ed.fit(); store('sh-code-' + key, null); }));
        const sol = el('details'); sol.append(el('summary', 'Show one correct answer')); sol.append(el('pre', item.solution)); const box = el('div', null, 'sh-runner'); box.append(ed.box, bar); if (kind === 'python' && !booted) box.append(el('p', SIZE_NOTE, 'meta')); box.append(out, sol); d.append(box);
        const pass = () => { markSolved(kind, item.id); tick.textContent = '✓'; count(); };
        async function check() {
          if (go.disabled) return; go.disabled = true; out.hidden = false;
          try { if (kind === 'sql') await checkSql(); else await checkPython(); } catch (e) { out.replaceChildren(el('p', e.message, 'sh-error')); } go.disabled = false;
        }
        async function checkPython() {
          const wait = el('p', booted ? 'Checking…' : FIRST, 'meta'); out.replaceChildren(wait);
          const r = await send({ kind: 'test', code: ed.t.value, tests: item.tests.concat(item.more || []), files: await freshFiles(), seed: 1 }, 10, wait); out.replaceChildren();
          if (!r.ok) { out.append(el('p', r.message, 'sh-error')); return; } const x = r.result;
          if (x.error) { const b = el('div', null, 'sh-error'); b.append(el('strong', (x.line ? 'Line ' + x.line + ': ' : '') + x.error)); if (x.help) b.append(el('p', x.help)); out.append(b); return; }
          /* The extra values are one line: the first wrong one, or that all are right. */
          const all = item.tests.length, rest = x.rows.slice(all), slip = rest.findIndex(t => !t[3]), shown = x.rows.slice(0, all); if (slip >= 0) shown.push(rest[slip]);
          else if (rest.length) shown.push(['', '', '', true, '', rest.length + ' more values']);
          const good = shown.filter(t => t[3]).length; out.append(el('p', good === shown.length ? 'All ' + good + ' tests passed. Well done.' : good + ' of ' + shown.length + ' tests passed.', good === shown.length ? 'sh-pass' : 'sh-fail'));
          shown.forEach((t, n) => { const b = el('div', null, 'sh-test ' + (t[3] ? 'ok' : 'no')), [, , , note, files, label] = item.tests[n] || (slip >= 0 && item.more[slip]) || []; b.append(label || t[5] ? el('span', label || t[5]) : el('code', t[0]), el('span', t[3] ? 'Passed' : 'Not yet', 'sh-verdict')); if (!t[3]) { b.append(el('p', 'Expected'), el('pre', t[1]), el('p', 'Your answer gave'), el('pre', t[2] || '(nothing)')); if (t[4]) b.append(el('p', t[4])); if (note) b.append(el('p', note)); else if (n >= all && files) Object.entries(files).forEach(([name, v]) => b.append(el('p', name + ' has:'), el('pre', typeof v === 'string' ? v : v.map(r => JSON.stringify(r)).join('\n')))); } out.append(b); });
          if (good === shown.length) pass();
        }
        async function checkSql() {
          const mine = await newDatabase(), model = await newDatabase(); const a = runSql(mine, ed.t.value), b = runSql(model, item.solution); out.replaceChildren();
          const err = a.find(r => r.error); if (err) { out.append(el('p', err.error, 'sh-error')); return; }
          const view = db => item.check ? runSql(db, item.check)[0].table : null; const x = item.check ? view(mine) : (a[a.length - 1] || {}).table, y = item.check ? view(model) : b[b.length - 1].table;
          mine.close(); model.close();
          /* The same columns in another order are right, unless the task gives the order. */
          const line = (t, to) => { if (!t.columns) return t; const low = a => a.map(c => c.toLowerCase().replace(/\s+/g, '').split('.').pop()), f = low(t.columns), w = low(to.columns); if (/in this order/.test(item.task) || f.join() === w.join() || new Set(w).size < w.length || f.slice().sort().join() !== w.slice().sort().join()) return t; const at = w.map(c => f.indexOf(c)); return { columns: at.map(k => t.columns[k]), rows: t.rows.map(r => at.map(k => r[k])) }; };
          if (!x) { const name = item.check && item.check.split(/\s+/).pop().replace(';', ''); out.append(el('p', name ? 'Not yet. After your command there is no table named ' + name + '. Check the name in the question.' : 'Write a SELECT command that displays the result.', 'sh-fail')); return; }
          const names = /^desc/i.test(item.check || ''); /* MySQL does not care about capital letters in the names of columns */
          const any = /^select \* from \w+, \w+;?$/i.test(item.solution); /* a Cartesian product: the order of the two tables is free */
          const rows = t => line(t, y).rows.map(r => any ? r.map(String).sort() : r).map(r => JSON.stringify(r.map((v, i) => typeof v === 'number' ? +v.toFixed(4) : names && !i ? String(v).toLowerCase() : v))); let p = rows(x), q = rows(y); const ordered = /order\s+by/i.test(item.solution);
          const sameSet = p.slice().sort().join() === q.slice().sort().join(); let ok = ordered ? p.join() === q.join() : sameSet, hint = '';
          if (ok) { /* The name that the question asks for, and the same commands on tables with more rows */
            const name = (item.solution.match(/\sAS\s+(\w+)/i) || [])[1]; if (name && !x.columns.some(c => c.toLowerCase() === name.toLowerCase())) hint = 'The values are right. The question also asks for the column name ' + name + '.';
            else { const more = (await data()).more, last = async sql => { const db = await newDatabase(); db.run(more); const r = runSql(db, sql), t = item.check ? view(db) : (r[r.length - 1] || {}).table; db.close(); return t ? rows(t) : []; }; p = await last(ed.t.value); q = await last(item.solution); if (!ordered) { p.sort(); q.sort(); } if (p.join() !== q.join()) hint = 'The rows are right for this table, but not when the table has other rows. Read the question again, word by word.'; }
            ok = !hint;
          }
          out.append(el('p', ok ? 'Correct. Well done.' : hint ? 'Not yet. ' + hint : ordered && sameSet ? 'The rows are right but their order is not. Check ORDER BY.' : x.columns.length !== y.columns.length ? 'Not yet. The answer should have ' + many(y.columns.length, 'column') + '; yours has ' + x.columns.length + '.' : 'Not yet. ' + (x.rows.length === y.rows.length ? 'The number of rows is right' : 'The answer should have ' + many(y.rows.length, 'row') + '; yours has ' + x.rows.length) + (x.rows.length === y.rows.length ? (names ? '. Look at the column ' + ((y.rows.find((r, i) => rows({ rows: [r] })[0] !== rows({ rows: [x.rows[i]] })[0]) || [''])[0]) + ': its name, type, NULL or key is not as the question asks.' : ', but some values differ.') : '.'), ok ? 'sh-pass' : 'sh-fail'));
          if (item.check) out.append(el('p', 'The table after your command:', 'meta')); out.append(tableView(x)); if (ok) pass();
        }
      });
    });
    const open = () => { const d = document.getElementById(location.hash.slice(1)); if (d && d.classList.contains('sh-challenge')) { d.open = true; d.scrollIntoView(); } }; window.addEventListener('hashchange', open); open();
  }
  window.SHRunner = { mountPython, mountSql, challenges, data, typing };
})();
