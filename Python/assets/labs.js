/* Starts Python Lab and SQL Lab. */
(function () {
  'use strict';
  const lab = document.getElementById('lab'), list = document.getElementById('challenge-list'), kind = list.dataset.kind;
  const ui = window.SHRunner[kind === 'sql' ? 'mountSql' : 'mountPython'](lab, { code: lab.dataset.start, key: 'lab-' + kind });
  const ex = document.getElementById('examples-data');
  if (ex) JSON.parse(ex.textContent).forEach(([name, code]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'link'; b.textContent = name; b.addEventListener('click', () => { ui.code = code; ui.start(); }); document.getElementById('examples').append(b, ' '); });
  fetch('assets/challenges-' + kind + '.json' + (window.SHChapter && window.SHChapter.at('') || '')).then(r => { if (!r.ok) throw Error(); return r.json(); }).then(items => window.SHRunner.challenges(list, kind, items)).catch(() => { list.textContent = 'The challenges could not be loaded. Check your connection and reload the page.'; });
})();
