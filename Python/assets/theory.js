/* Section buttons for the original lessons in the Learn tab. Without JavaScript every section stays visible. */
(function () {
  'use strict';
  const root = document.querySelector('.old-theory');
  if (!root) return;
  const sections = [...root.querySelectorAll('.theory-section')];
  const links = [...root.querySelectorAll('.theory-nav a')];
  /* On a phone the parts are in one bar that stays at the top. The bar and the "Next part" button say where the reader is. */
  const nav = root.querySelector('.theory-nav'), after = document.querySelector('.after-lesson');
  const name = i => links[i].textContent.replace(/^\s*\d+(-\d+)?\s*[.:]\s*/, '');
  let bar;
  if (nav && sections.length > 1 && links.length === sections.length) {
    links.forEach((a, i) => { a.textContent = name(i); });
    bar = document.createElement('button'); bar.type = 'button'; bar.className = 'parts-bar'; bar.setAttribute('aria-expanded', 'false'); nav.before(bar);
    const open = on => { nav.classList.toggle('open', on); bar.setAttribute('aria-expanded', String(on)); };
    bar.addEventListener('click', () => open(!nav.classList.contains('open')));
    nav.addEventListener('click', () => open(false));
    sections.forEach((s, i) => {
      const foot = document.createElement('p'); foot.className = 'part-foot';
      const go = (k, text, cls) => { const a = document.createElement('a'); a.href = links[k].getAttribute('href'); a.className = cls; a.textContent = text; foot.append(a); };
      if (i) go(i - 1, '← Back', 'part-back');
      if (i < sections.length - 1) go(i + 1, 'Next: ' + name(i + 1) + ' →', 'part-next');
      s.append(foot);
    });
  }
  function show(id) {
    if (id === '' || id === 'learn') id = sections[0].id; // the Back button returns to the first part
    const target = document.getElementById(id), at = sections.findIndex(s => s.id === id || (target && s.contains(target))); // also a heading inside the short lesson
    if (at < 0) return false;
    if (nav) nav.classList.remove('open'); if (bar) bar.setAttribute('aria-expanded', 'false');
    id = sections[at] ? sections[at].id : id; sections.forEach(s => s.classList.toggle('active', s.id === id));
    links.forEach(a => {
      const on = a.hash === '#' + id;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    if (bar) { bar.replaceChildren(Object.assign(document.createElement('small'), { textContent: 'Part ' + (at + 1) + ' of ' + sections.length }), document.createTextNode(name(at))); if (after) after.hidden = at < sections.length - 1 && ![id, sections[at + 1].id].includes('learn-short'); } // the short lesson is not a must
    return true;
  }
  root.classList.add('js');
  if (!show(location.hash.slice(1)) && sections.length) show(sections[0].id);
  // Registered before chapters.js handles the same event, so the section is visible when it scrolls there.
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  root.querySelectorAll('.toggle-solution-btn').forEach(button => {
    const answer = button.nextElementSibling;
    if (!answer || !answer.classList.contains('solution')) return;
    answer.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      answer.hidden = !answer.hidden;
      button.setAttribute('aria-expanded', String(!answer.hidden));
      button.textContent = answer.hidden ? 'Show Answer' : 'Hide Answer';
    });
  });
})();
