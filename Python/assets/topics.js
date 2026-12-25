/* Topic-wise navigation for question pages that are organised by question type.
   The page defines window.PAGE_TOPICS = {
     topics: [[key, name, [[subKey, subName], ...]], ...],
     map:    { "q-xx-1": ["topicKey", "subKey"], ... },
     isNew:  ["q-xx-80", ...],     // optional: questions added later (shown with a NEW chip)
     board:  ["q-xx-12", ...]      // optional: board-pattern questions (shown with a Board chip)
   };
   This script adds a "Topics" panel to the sidebar, a topic/subtopic filter that works across all
   question-type tabs, a small topic chip on every question, and a "Topic map" listing every question. */
(function () {
    var D = window.PAGE_TOPICS;
    if (!D) return;
    var isNew = {}, board = {};
    (D.isNew || []).forEach(function (id) { isNew[id] = 1; });
    (D.board || []).forEach(function (id) { board[id] = 1; });
    var ids = Object.keys(D.map).filter(function (id) { return document.getElementById(id); });
    var state = { t: '', s: '' };

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }
    function topic(k) { return D.topics.filter(function (t) { return t[0] === k; })[0]; }
    function subName(tk, sk) { var t = topic(tk); return t[2].filter(function (s) { return s[0] === sk; })[0][1]; }
    function count(tk, sk) {
        return ids.filter(function (id) { var m = D.map[id]; return m[0] === tk && (!sk || m[1] === sk); }).length;
    }
    function matches(id) {
        var m = D.map[id];
        return !state.t || (m[0] === state.t && (!state.s || m[1] === state.s));
    }
    function preview(node) {
        var c = node.cloneNode(true);
        Array.prototype.forEach.call(c.querySelectorAll('.solution, .ans-box, button, pre, ul, ol, table, .tp-chips, .sh-hint, .clean-from, .tag'), function (x) { x.remove(); });
        var t = (c.textContent || '').replace(/\s+/g, ' ').trim().replace(/^Q?\d+\.\s*/, '');
        return t.length > 110 ? t.slice(0, 107).replace(/\s+\S*$/, '') + '…' : t;
    }

    /* ---------- chips on each question ---------- */
    ids.forEach(function (id) {
        var node = document.getElementById(id), m = D.map[id];
        var box = el('span', 'tp-chips');
        var chip = el('span', 'tp-chip', subName(m[0], m[1]));
        chip.title = topic(m[0])[1] + ' › ' + subName(m[0], m[1]);
        box.appendChild(chip);
        if (board[id]) box.appendChild(el('span', 'tp-chip tp-board', 'Board pattern'));
        if (isNew[id]) box.appendChild(el('span', 'tp-chip tp-new', 'NEW'));
        node.insertBefore(box, node.firstChild);
    });

    /* ---------- sidebar panel ---------- */
    var nav = document.getElementById('sidebar-nav');
    var card = nav ? nav.parentElement : null;
    if (!card) return;
    var panel = el('div', card.className + ' tp-panel');
    panel.appendChild(el('h2', 'tp-title', 'Browse by Topic'));
    var list = el('div', 'tp-list');
    panel.appendChild(list);
    var buttons = [];
    function addBtn(parent, label, n, tk, sk, cls) {
        var b = el('button', 'tp-btn ' + (cls || ''));
        b.type = 'button';
        b.appendChild(el('span', 'tp-name', label));
        b.appendChild(el('span', 'tp-n', String(n)));
        b.addEventListener('click', function () { setFilter(tk, sk); });
        b._key = tk + '|' + sk;
        buttons.push(b);
        parent.appendChild(b);
        return b;
    }
    addBtn(list, 'All topics', ids.length, '', '', 'tp-all');
    D.topics.forEach(function (t) {
        var n = count(t[0]);
        if (!n) return;
        var wrap = el('div', 'tp-group');
        wrap._key = t[0];
        addBtn(wrap, t[1], n, t[0], '', 'tp-topic');
        var subs = el('div', 'tp-subs');
        t[2].forEach(function (s) {
            var k = count(t[0], s[0]);
            if (k) addBtn(subs, s[1], k, t[0], s[0], 'tp-sub');
        });
        wrap.appendChild(subs);
        list.appendChild(wrap);
    });
    var mapBtn = el('button', 'tp-mapbtn', 'Topic map — all questions');
    mapBtn.type = 'button';
    mapBtn.addEventListener('click', openMap);
    panel.appendChild(mapBtn);
    card.parentNode.insertBefore(panel, card.nextSibling);

    /* ---------- filtering ---------- */
    var sections = Array.prototype.slice.call(document.querySelectorAll('.content-section')).filter(function (sec) {
        return ids.some(function (id) { return sec.contains(document.getElementById(id)); });
    });
    var banners = sections.map(function (sec) {
        var b = el('div', 'tp-banner');
        b.hidden = true;
        var h = sec.querySelector('h2');
        if (h && h.nextSibling) h.parentNode.insertBefore(b, h.nextSibling); else sec.insertBefore(b, sec.firstChild);
        return b;
    });
    function linkFor(sec) { return document.querySelector('.tab-link[data-target="' + sec.id + '"]'); }

    // A question marked by a heading (e.g. several sub-questions sharing one code stem) owns the
    // elements after it up to the next question; the shared stem is hidden when all its parts are.
    function unit(id) {
        var node = document.getElementById(id), out = [node];
        if (!/^H[1-6]$/.test(node.tagName)) return out;
        for (var e = node.nextElementSibling; e && !(e.id && D.map[e.id]); e = e.nextElementSibling) out.push(e);
        return out;
    }
    var stems = [];
    ids.forEach(function (id) {
        var node = document.getElementById(id);
        if (/^H[1-6]$/.test(node.tagName) && stems.indexOf(node.parentElement) < 0) stems.push(node.parentElement);
    });

    function setFilter(tk, sk) {
        state.t = tk; state.s = sk;
        apply(true);
    }
    function apply(switchTab) {
        ids.forEach(function (id) {
            var hide = !matches(id);
            unit(id).forEach(function (e) { e.classList.toggle('tp-hide', hide); });
        });
        stems.forEach(function (st) {
            var any = ids.some(function (id) { var n = document.getElementById(id); return n.parentElement === st && matches(id); });
            st.classList.toggle('tp-hide', !any);
        });
        buttons.forEach(function (b) { var on = b._key === state.t + '|' + state.s; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
        Array.prototype.forEach.call(list.querySelectorAll('.tp-group'), function (g) { g.classList.toggle('open', g._key === state.t); });
        var firstWith = null, activeEmpty = false;
        sections.forEach(function (sec, i) {
            var n = ids.filter(function (id) { return sec.contains(document.getElementById(id)) && matches(id); }).length;
            var link = linkFor(sec);
            if (link) {
                var badge = link.querySelector('.tp-badge');
                if (!badge) { badge = el('span', 'tp-badge'); link.appendChild(badge); }
                badge.textContent = state.t ? String(n) : '';
                badge.hidden = !state.t;
                link.classList.toggle('tp-off', !!state.t && n === 0);
            }
            if (n && !firstWith) firstWith = link;
            if (sec.classList.contains('active') && n === 0) activeEmpty = true;
            var b = banners[i];
            b.hidden = !state.t;
            if (state.t) {
                b.textContent = '';
                b.appendChild(document.createTextNode('Showing ' + n + (n === 1 ? ' question' : ' questions') + ' on '));
                b.appendChild(el('strong', '', topic(state.t)[1] + (state.s ? ' › ' + subName(state.t, state.s) : '')));
                var clr = el('button', 'tp-clear', 'Show all');
                clr.type = 'button';
                clr.addEventListener('click', function () { setFilter('', ''); });
                b.appendChild(clr);
            }
        });
        var onQuestionTab = sections.some(function (sec) { return sec.classList.contains('active'); });
        if (switchTab && state.t && firstWith && (activeEmpty || !onQuestionTab)) firstWith.click();
        document.dispatchEvent(new Event('tp-filter'));
    }

    /* ---------- topic map (modal) ---------- */
    var modal = null, previousFocus = null;
    function openMap() {
        previousFocus = document.activeElement;
        if (!modal) {
            modal = el('div', 'tp-modal');
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.setAttribute('aria-label', 'Topic map');
            var box = el('div', 'tp-modal-box');
            var head = el('div', 'tp-modal-head');
            head.appendChild(el('h2', '', 'Topic map'));
            var x = el('button', 'tp-close', 'Close');
            x.type = 'button';
            x.setAttribute('aria-label', 'Close');
            x.addEventListener('click', closeMap);
            head.appendChild(x);
            box.appendChild(head);
            var body = el('div', 'tp-modal-body');
            D.topics.forEach(function (t) {
                if (!count(t[0])) return;
                body.appendChild(el('h3', 'tp-map-topic', t[1] + ' (' + count(t[0]) + ')'));
                t[2].forEach(function (s) {
                    var qs = ids.filter(function (id) { var m = D.map[id]; return m[0] === t[0] && m[1] === s[0]; });
                    if (!qs.length) return;
                    body.appendChild(el('div', 'tp-map-sub', s[1]));
                    var ul = el('ul', 'tp-map-list');
                    qs.forEach(function (id) {
                        var li = el('li');
                        var a = el('a', '', preview(document.getElementById(id)) || id);
                        a.href = '#' + id;
                        var sec = sections.filter(function (sc) { return sc.contains(document.getElementById(id)); })[0];
                        var link = sec && linkFor(sec);
                        if (link) li.appendChild(el('span', 'tp-map-type', link.textContent.replace(/^\d+\.\s*/, '').replace(/\d+$/, '').trim()));
                        if (isNew[id]) li.appendChild(el('span', 'tp-chip tp-new', 'NEW'));
                        li.appendChild(a);
                        a.addEventListener('click', function (e) {
                            e.preventDefault();
                            closeMap();
                            go(id);
                        });
                        ul.appendChild(li);
                    });
                    body.appendChild(ul);
                });
            });
            box.appendChild(body);
            modal.appendChild(box);
            modal.addEventListener('click', function (e) { if (e.target === modal) closeMap(); });
            document.addEventListener('keydown', function (e) {
                if (!modal.classList.contains('show')) return;
                if (e.key === 'Escape') { e.preventDefault(); closeMap(); return; }
                if (e.key !== 'Tab') return;
                var focusable = modal.querySelectorAll('button, a[href]');
                var first = focusable[0], last = focusable[focusable.length - 1];
                if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
                    e.preventDefault(); last.focus();
                } else if (!e.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
                    e.preventDefault(); first.focus();
                }
            });
            document.body.appendChild(modal);
        }
        modal.classList.add('show');
        document.documentElement.classList.add('tp-lock');
        modal.querySelector('.tp-close').focus();
    }
    function closeMap() {
        modal.classList.remove('show');
        document.documentElement.classList.remove('tp-lock');
        if (previousFocus && previousFocus.isConnected) previousFocus.focus();
    }
    function go(id) {
        if (!matches(id)) setFilter('', '');
        if (location.hash === '#' + id) {
            // same hash: hashchange will not fire, so trigger it manually
            try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        }
        location.hash = id;
    }
    // A deep link to a question hidden by the filter clears the filter first.
    window.addEventListener('hashchange', function () {
        var id;
        try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
        if (D.map[id] && !matches(id)) setFilter('', '');
    });

    apply(false);
})();
