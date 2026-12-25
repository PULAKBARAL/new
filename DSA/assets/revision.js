/* My revision: wrong questions of all chapters and results of the tests. */
(function () {
  'use strict'; const D = window.DSA, $ = D.$, el = D.el, host = $('#revision'), up = '../';
  function paint() {
    const v = D.read(); host.textContent = ''; const wrong = Object.keys(v.q).filter(id => !v.q[id].r && window.DSAQ[id]), all = Object.keys(v.q).filter(id => window.DSAQ[id]).length;
    if (!all) { host.append(el('p', 'You have not answered a question yet. Open a chapter and press "Practise".', 'notice')); return; }
    host.append(el('p', 'You answered ' + all + (all === 1 ? ' question. ' : ' questions. ') + (wrong.length ? wrong.length + (wrong.length === 1 ? ' is' : ' are') + ' in this list.' : 'None is wrong. Well done.')));
    Object.keys(window.DSAC).forEach(k => { const w = wrong.filter(id => window.DSAQ[id][0] === k).sort((a, b) => window.DSAQ[a][3] - window.DSAQ[b][3] || window.DSAQ[a][2] - window.DSAQ[b][2]); if (!w.length) return; const c = window.DSAC[k]; host.append(el('h2', c[0])); const ul = el('ul', null, 'results'); w.forEach(id => { const q = window.DSAQ[id], li = el('li'), a = el('a', (q[3] ? 'Test question ' : 'Question ') + q[2] + ': ' + q[4] + (q[4].length >= 110 ? '…' : '')); a.href = up + q[1] + '#' + id; a.onclick = () => { try { sessionStorage.setItem('dsa-again', id); } catch (_) { /* not saved */ } }; const b = el('a', 'Read again: ' + q[6]); b.href = up + q[1] + '#' + q[5]; b.className = 'read'; li.append(a, b); ul.append(li); }); host.append(ul); });
    const t = Object.keys(v.t); if (t.length) { host.append(el('h2', 'Test results')); const ul = el('ul'); t.sort((a, b) => v.t[b].d - v.t[a].d).forEach(k => { const c = window.DSAC[k]; ul.append(el('li', (c ? c[0] : k === 'mixed-daa' ? 'Mixed test DAA' : 'Mixed test DSA') + ': ' + v.t[k].s + ' of ' + v.t[k].n + ' (' + new Date(v.t[k].d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ')')); }); host.append(ul); }
    const b = el('button', 'Delete my saved work'); b.type = 'button'; b.onclick = () => { if (confirm('Delete all saved answers and test results of DSA and DAA in this browser? This cannot be undone.')) { D.change(x => { x.q = {}; x.t = {}; x.last = null; }); try { Object.keys(localStorage).filter(k => k.startsWith('dsa-test-') || k.startsWith('dsa-done-') || k.startsWith('dsa-mixed-')).forEach(k => localStorage.removeItem(k)); } catch (_) { /* nothing saved */ } paint(); } }; host.append(el('h2', 'Start again'), b);
  }
  paint(); window.addEventListener('storage', paint); window.addEventListener('pageshow', paint);
})();
