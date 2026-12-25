/* Mixed test: a random choice from the chapter tests. The same test comes back after a reload. */
(function () {
  'use strict'; const D = window.DSA, $ = D.$, $$ = D.$$, host = $('#mixed'), sect = host.dataset.sect, NAME = 'mixed-' + sect, KEY = 'dsa-mixed-' + sect; const all = {}; window.DSATests.forEach(c => c.q.forEach(h => { all[h.match(/id="([^"]+)"/)[1]] = [c, h]; }));
  const get = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) && v.length && v.every(i => all[i]) ? v : null; } catch (_) { return null; } };
  const show = ids => { $('#mixed-q').innerHTML = ids.map((id, n) => all[id][1].replace(/<h3>([^<]*)/, (m, t) => '<h3>Question ' + (n + 1) + ' · ' + all[id][0].c.replace(/&/g, '&amp;') + ' · ' + t)).join(''); $('#choose').hidden = true; host.hidden = false; D.test(host, NAME); };
  const drop = () => { try { localStorage.removeItem(KEY); localStorage.removeItem('dsa-test-' + NAME); localStorage.removeItem('dsa-done-' + NAME); } catch (_) { /* nothing saved */ } };
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  $('#choose').addEventListener('submit', e => { e.preventDefault(); const c = $$('[name=c]:checked').map(x => x.value), note = $('#choose-note'); if (!c.length) { note.textContent = 'Choose at least one chapter.'; note.hidden = false; return; } note.hidden = true; const n = Number($('#many').value), pools = mix(c.slice()).map(k => mix(window.DSATests.find(t => t.k === k).q.map(h => h.match(/id="([^"]+)"/)[1]))), ids = []; while (ids.length < n && pools.some(p => p.length)) pools.forEach(p => { if (p.length && ids.length < n) ids.push(p.pop()); }); drop(); try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (_) { D.canSave(); } show(ids); host.scrollIntoView(); });
  $('#mixed-new').addEventListener('click', () => { const some = $$('.question', host).some(q => D.given(q) !== null) && !$('.test-end', host).hidden; if (some && !confirm('Leave this test? Your answers in it are deleted.')) return; drop(); location.reload(); });
  const old = get(); if (old) show(old);
})();
