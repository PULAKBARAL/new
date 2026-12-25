/* ==========================================================================
   Pulak's Study Hub — shared interactivity for the Python pages
   - light / dark theme switch (light by default)
   - reading progress bar, back-to-top, floating toolbar
   - syntax highlighting + copy buttons on code blocks
   - click-to-answer MCQs with instant feedback
   - progress tracking saved in this browser (shown on the hub page)
   Nothing here changes the text of a page; it only adds controls and styling.
   ========================================================================== */
(function () {
    'use strict';

    // New schema deliberately leaves old positional records untouched.
    var STORE_KEY = 'sh-progress-v2';
    var LAST_KEY = 'sh-last';
    var THEME_KEY = 'sh-theme';
    var REVEAL_SEL = '.toggle-solution-btn, .toggle-btn, .btn-solution, .accordion-button';
    var page = (location.pathname.split('/').pop() || 'python.html');
    var isHub = !!document.querySelector('a.chapter-card');

    /* ---------- storage helpers (never break the page if storage is blocked) ---------- */
    function readJSON(key, fallback) {
        try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
        catch (e) { return fallback; }
    }
    function writeJSON(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    }
    function pageState(all, name) {
        all[name] = all[name] || { t: 0, d: [], m: {} };
        all[name].d = all[name].d || [];
        all[name].m = all[name].m || {};
        return all[name];
    }

    /* ---------- small UI helpers ---------- */
    var ICONS = {
        sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
        moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
        up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
        search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
        play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'
    };
    function ring(pct) {
        var r = 6, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
        return '<svg class="sh-ring" viewBox="0 0 16 16"><circle cx="8" cy="8" r="' + r + '" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2.5"/>' +
            '<circle cx="8" cy="8" r="' + r + '" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="' + c.toFixed(2) +
            '" stroke-dashoffset="' + off.toFixed(2) + '" transform="rotate(-90 8 8)"/></svg>';
    }
    var toastTimer;
    function toast(msg) {
        var t = document.getElementById('sh-toast');
        if (!t) { t = document.createElement('div'); t.id = 'sh-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
        t.textContent = msg;
        t.classList.add('sh-show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { t.classList.remove('sh-show'); }, 2200);
    }

    /* ======================= THEME ======================= */
    function currentTheme() { return document.documentElement.getAttribute('data-theme') || 'light'; }

    // Inline style colours (written directly in the HTML) can't be overridden by the stylesheet,
    // so in light mode they are softened here. Originals are remembered so dark mode restores them.
    var adapted = [];
    function parseRGB(s) {
        var m = s && s.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
        return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    }
    function lum(c) {
        var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    }
    function toHSL(c) {
        var r = c.r / 255, g = c.g / 255, b = c.b / 255;
        var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, s = 0, l = (max + min) / 2;
        if (max !== min) {
            var d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
            h *= 60;
        }
        return { h: h, s: s, l: l };
    }
    function hsl(h, s, l) { return 'hsl(' + Math.round(h) + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%)'; }
    function setImportant(el, prop, value) {
        adapted.push([el, prop, el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]);
        el.style.setProperty(prop, value, 'important');
    }
    function adaptInlineColours() {
        var nodes = document.body.querySelectorAll('[style]');
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (el.closest('pre, svg, #sh-toolbar, #sh-toast, #sh-progress')) continue;
            var st = el.getAttribute('style') || '';
            if (!/(background|color|border)/i.test(st)) continue;
            var cs = getComputedStyle(el);
            var bg = parseRGB(cs.backgroundColor);
            var fg = parseRGB(cs.color);
            var hasOwnColour = /color/i.test(st.replace(/background[^;]*/gi, '').replace(/border[^;]*/gi, ''));
            var lightText = fg && fg.a > 0.2 && lum(fg) > 0.35;
            if (bg && bg.a > 0.04 && /background/i.test(st)) {
                var hb = toHSL(bg);
                // Dark neutral panels, translucent overlays, and coloured chips with light text → soft tint
                if (lum(bg) < 0.3 && (hb.s < 0.45 || bg.a < 0.9 || (hasOwnColour && lightText))) {
                    setImportant(el, 'background-color', hsl(hb.h, Math.min(hb.s, 0.7), bg.a < 0.9 ? 0.96 : 0.92));
                }
            }
            // Darken light text only when it now sits on a light background
            if (hasOwnColour && lightText && lum(effectiveBg(el)) > 0.5) {
                var hf = toHSL(fg);
                setImportant(el, 'color', hsl(hf.h, Math.min(hf.s, 0.85), hf.s < 0.12 ? 0.22 : hf.h > 30 && hf.h < 200 ? 0.22 : 0.3)); // yellow and green look lighter than red and blue
            }
            if (/border/i.test(st)) {
                var bc = parseRGB(cs.borderTopColor);
                if (bc && bc.a > 0.2 && lum(bc) < 0.25 && parseFloat(cs.borderTopWidth) > 0) {
                    var hc = toHSL(bc);
                    setImportant(el, 'border-color', hsl(hc.h, Math.min(hc.s, 0.6), 0.85));
                }
            }
        }
    }
    function effectiveBg(el) {
        for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
            var c = parseRGB(getComputedStyle(n).backgroundColor);
            if (c && c.a > 0.5) return c;
        }
        return parseRGB(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
    }
    function restoreInlineColours() {
        for (var i = adapted.length - 1; i >= 0; i--) {
            var a = adapted[i];
            if (a[2]) a[0].style.setProperty(a[1], a[2], a[3]); else a[0].style.removeProperty(a[1]);
        }
        adapted = [];
    }
    function applyTheme(theme, save) {
        document.documentElement.setAttribute('data-theme', theme);
        if (save) { try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ } }
        restoreInlineColours();
        if (theme === 'light') adaptInlineColours();
        var btn = document.getElementById('sh-theme');
        if (btn) {
            btn.innerHTML = theme === 'light' ? ICONS.moon : ICONS.sun;
            btn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
            btn.title = btn.getAttribute('aria-label');
        }
    }

    /* ======================= CODE BLOCKS ======================= */
    // Highlight only code that approaches the viewport. Plain code and Copy work offline.
    var highlighterRequest = null, codeObserver = null;
    function loadHighlighter() {
        if (window.hljs) return Promise.resolve(window.hljs);
        if (highlighterRequest) return highlighterRequest;
        highlighterRequest = new Promise(function (resolve) {
            var script = document.createElement('script');
            script.src = 'assets/vendor/highlight/highlight.min.js';
            script.async = true;
            script.onload = function () { resolve(window.hljs || null); };
            script.onerror = function () { resolve(null); };
            document.head.appendChild(script);
        });
        return highlighterRequest;
    }
    function colourCode(target) {
        if (target.children.length || target.textContent.trim().length <= 12) return;
        loadHighlighter().then(function (highlighter) {
            if (!highlighter || !target.isConnected || target.children.length) return;
            var text = target.textContent;
            try {
                var result = highlighter.highlightAuto(text, ['python', 'sql']);
                if (result.relevance < 5) return;
                target.innerHTML = result.value;
                if (target.textContent !== text) target.textContent = text;
                else target.classList.add('hljs');
            } catch (e) { /* optional decoration must never break study content */ }
        });
    }
    function observeCode(target) {
        if (target.children.length || target.textContent.trim().length <= 12) return;
        // Older browsers retain readable, uncoloured code without extra downloads.
        if (!window.IntersectionObserver) return;
        if (!codeObserver) codeObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { codeObserver.unobserve(entry.target); colourCode(entry.target); }
            });
        }, { rootMargin: '160px' });
        codeObserver.observe(target);
    }
    function enhanceCode() {
        var pres = document.querySelectorAll('pre');
        for (var i = 0; i < pres.length; i++) {
            var pre = pres[i];
            if (pre.dataset.shDone) continue;
            pre.dataset.shDone = '1';
            var target = pre.querySelector('code') || pre;
            observeCode(target);
            // Copy button lives in a wrapper (not inside <pre>) so the code's own text is untouched.
            // Pages that already have their own copy button (.pre-wrap) are left as they are.
            var parent = pre.parentElement;
            if (!pre.closest('.sh-opt')) pre.tabIndex = 0; // a long line can be read with the keyboard
            if (!parent || parent.classList.contains('pre-wrap') || parent.classList.contains('sh-pre-wrap')) continue;
            var wrap = document.createElement('div');
            wrap.className = 'sh-pre-wrap';
            parent.insertBefore(wrap, pre);
            wrap.appendChild(pre);
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sh-copy';
            btn.textContent = 'Copy';
            btn.setAttribute('aria-label', 'Copy code');
            wrap.appendChild(btn);
        }
    }
    // Some pages build questions on click; enhance their code blocks as they appear.
    function watchNewCode() {
        if (!window.MutationObserver) return;
        var pending = false;
        new MutationObserver(function (muts) {
            for (var i = 0; i < muts.length; i++) {
                for (var j = 0; j < muts[i].addedNodes.length; j++) {
                    var n = muts[i].addedNodes[j];
                    if (n.nodeType === 1 && (n.tagName === 'PRE' || (n.querySelector && n.querySelector('pre:not([data-sh-done])')))) {
                        if (!pending) {
                            pending = true;
                            requestAnimationFrame(function () { pending = false; enhanceCode(); wrapTables(); });
                        }
                        return;
                    }
                }
            }
        }).observe(document.body, { childList: true, subtree: true });
    }
    function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
        return new Promise(function (resolve, reject) {
            var ta = document.createElement('textarea');
            ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
            document.body.removeChild(ta);
        });
    }
    document.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('.sh-copy');
        if (!btn) return;
        e.preventDefault(); e.stopPropagation();
        var pre = btn.parentNode.querySelector('pre');
        if (!pre) return;
        copyText(pre.textContent.replace(/\s+$/, '') + '\n').then(function () {
            btn.textContent = 'Copied ✓'; btn.classList.add('sh-done');
            setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('sh-done'); }, 1600);
        }, function () { toast('Could not copy — select the code and press Ctrl+C'); });
    }, true);

    function wrapTables() {
        var tables = document.querySelectorAll('table');
        for (var i = 0; i < tables.length; i++) {
            var t = tables[i], p = t.parentElement;
            if (!p || p.classList.contains('sh-table-wrap') || /overflow-x-auto|overflow-auto/.test(p.className)) continue;
            var w = document.createElement('div');
            w.className = 'sh-table-wrap';
            p.insertBefore(w, t); w.appendChild(t);
        }
        reachable();
    }
    // A table that is wider than the screen can be moved with the keyboard. A hidden section has no width, so look again when one opens.
    function reachable() {
        document.querySelectorAll('.sh-table-wrap, .overflow-x-auto, [style*="overflow-x"]').forEach(function (w) {
            if (w.scrollWidth > w.clientWidth + 1 && !w.querySelector('a, button')) w.tabIndex = 0;
        });
    }
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.tab-link, .tab-button, button')) setTimeout(reachable, 60); });

    /* ======================= PROGRESS TRACKING ======================= */
    var tracker = { mode: 'none', items: [], total: 0 };
    function trackItems() {
        if (tracker.mode === 'items') return Array.prototype.slice.call(document.querySelectorAll('.sidebar-item'));
        return tracker.items;
    }
    function itemKey(el) {
        var owner = el.closest('[id^="q-"]');
        return owner ? owner.id : (el.id || el.getAttribute('data-target') || el.textContent.trim());
    }
    function setupTracking() {
        var reveal = document.querySelectorAll(REVEAL_SEL);
        var sidebar = document.querySelectorAll('.sidebar-item');
        var tabs = document.querySelectorAll('.tab-link, .tab-button');
        if (sidebar.length) { tracker.mode = 'items'; tracker.total = sidebar.length; }
        else if (reveal.length) { tracker.mode = 'reveal'; tracker.items = Array.prototype.slice.call(reveal); tracker.total = reveal.length; }
        else if (tabs.length) { tracker.mode = 'tabs'; tracker.items = Array.prototype.slice.call(tabs); tracker.total = tabs.length; }
        if (!tracker.total) return;

        var all = readJSON(STORE_KEY, {});
        var st = pageState(all, page);
        st.t = tracker.total;
        st.v = Date.now();
        if (tracker.mode === 'tabs') {
            tracker.items.forEach(function (el) { var key = itemKey(el); if (el.classList.contains('active') && st.d.indexOf(key) < 0) st.d.push(key); });
        }
        writeJSON(STORE_KEY, all);
        markSeen(st);

        document.addEventListener('click', function (e) {
            if (!e.target.closest) return;
            var sel = tracker.mode === 'items' ? '.sidebar-item' : tracker.mode === 'reveal' ? REVEAL_SEL : '.tab-link, .tab-button';
            var el = e.target.closest(sel);
            if (!el) return;
            var idx = trackItems().indexOf(el);
            if (idx < 0) return;
            recordDone(itemKey(el));
        }, true);
    }
    function recordDone(idx) {
        var all = readJSON(STORE_KEY, {});
        var st = pageState(all, page);
        st.t = tracker.total;
        if (st.d.indexOf(idx) >= 0) return;
        st.d.push(idx);
        st.v = Date.now();
        writeJSON(STORE_KEY, all);
        markSeen(st);
    }
    function markSeen(st) {
        if (tracker.mode === 'reveal') {
            tracker.items.forEach(function (el, i) {
                if (st.d.indexOf(itemKey(el)) >= 0 && !el.classList.contains('accordion-button')) el.classList.add('sh-seen');
            });
        }
        updateChip(st);
    }
    function chipLabel(st) {
        var unit = (tracker.mode === 'tabs' ? 'sections' : tracker.mode === 'items' ? 'questions' : 'answers') + ' opened';
        var score = '';
        var mk = Object.keys(st.m || {});
        if (mk.length) {
            var ok = mk.filter(function (k) { return st.m[k] && st.m[k].c; }).length;
            score = ' · MCQ ' + ok + '/' + mk.length;
        }
        // On a phone only the numbers fit; the words are in .sh-long.
        return Math.min(st.d.length, st.t) + '/' + st.t + '<span class="sh-long"> ' + unit + score + '</span>';
    }
    function updateChip(st) {
        var chip = document.getElementById('sh-chip');
        if (!chip || !st || !st.t) return;
        chip.innerHTML = ring(st.d.length / st.t) + '<span class="sh-label">' + chipLabel(st) + '</span>';
        chip.title = chip.querySelector('.sh-label').textContent + ' on this page (saved on this device)';
    }

    /* ======================= CLICK-TO-ANSWER MCQs ======================= */
    function findOptionList(box) {
        var el = box.previousElementSibling, steps = 0;
        while (el && steps < 4) {
            if (el.tagName === 'UL' || el.tagName === 'OL') return el;
            if (!/^(BUTTON|BR|SPAN)$/.test(el.tagName)) return null;
            el = el.previousElementSibling; steps++;
        }
        return null;
    }
    function answerLetters(box) {
        var txt = (box.textContent || '').replace(/\s+/g, ' ').trim();
        var m = txt.match(/^(?:Answer|Solution)\s*:?\s*(.{0,90})/i);
        if (!m || !/^\(([a-e])\)/i.test(m[1])) return null;
        var letters = [], re = /\(([a-e])\)/gi, r;
        var head = m[1].split(/[.;—]/)[0];
        while ((r = re.exec(head))) letters.push(r[1].toLowerCase());
        return letters.length ? letters : null;
    }
    function setupMCQ() {
        var boxes = document.querySelectorAll('.solution, .ans-box');
        var all = readJSON(STORE_KEY, {});
        var st = pageState(all, page);
        var made = 0;
        for (var i = 0; i < boxes.length; i++) {
            var box = boxes[i];
            var list = findOptionList(box);
            if (!list) continue;
            var lis = Array.prototype.filter.call(list.children, function (c) { return c.tagName === 'LI'; });
            if (lis.length < 2 || lis.length > 6 || lis.length !== list.children.length) continue;
            var letters = answerLetters(box);
            if (!letters || letters.length !== 1) continue; // Multi-answer items use the full revealed solution, not single-choice grading.
            if (getComputedStyle(box).display !== 'none') continue; // answer already visible → not a quiz
            var optLetters = lis.map(function (li, k) {
                var m = (li.textContent || '').trim().match(/^\(([a-e])\)/i);
                return m ? m[1].toLowerCase() : 'abcdef'.charAt(k);
            });
            if (!letters.every(function (l) { return optLetters.indexOf(l) >= 0; })) continue;
            var owner = box.closest('[id^="q-"]');
            if (!owner) continue; // Only persist questions with stable source IDs.
            var id = owner.id;
            wireQuestion(list, lis, optLetters, letters, box, id, st.m[id]);
            made++;
        }
        if (made) {
            writeJSON(STORE_KEY, all);
            updateChip(pageState(readJSON(STORE_KEY, {}), page));
        }
    }
    function findRevealButton(list, box) {
        var el = list.nextElementSibling;
        while (el && el !== box) {
            if (el.matches && el.matches('button')) return el;
            el = el.nextElementSibling;
        }
        return null;
    }
    function stem(list) {
        var text = '';
        for (var n = list.parentNode.firstChild; n && n !== list; n = n.nextSibling) {
            if (n.nodeType === 3 || (n.nodeType === 1 && !/tp-|sh-hint|clean-/.test(n.className))) text += ' ' + n.textContent;
        }
        text = text.replace(/\s+/g, ' ').trim();
        return text.length > 90 ? text.slice(0, 90).replace(/\s\S*$/, '') + ' …' : text;
    }
    function wireQuestion(list, lis, optLetters, correct, box, id, saved) {
        list.classList.add('sh-opts');
        list.setAttribute('role', 'group');
        list.setAttribute('aria-label', 'Options');
        // Options that already start with "(a)" don't need an extra bullet/letter marker
        if (lis.every(function (li) { return /^\s*\([a-e]\)/i.test(li.textContent || ''); })) list.classList.add('sh-prefixed');
        var hint = document.createElement('span');
        hint.className = 'sh-hint';
        hint.textContent = 'Tap an option to check your answer';
        list.parentNode.insertBefore(hint, list);
        lis.forEach(function (li, k) {
            li.classList.add('sh-opt');
            li.setAttribute('role', 'button');
            // Code inside an option is part of the option: no button and no tab stop of its own.
            li.querySelectorAll('.sh-copy').forEach(function (b) { b.remove(); });
            li.querySelectorAll('pre').forEach(function (p) { p.removeAttribute('tabindex'); p.style.whiteSpace = 'pre-wrap'; });
            li.setAttribute('tabindex', '0');
            li.addEventListener('click', function () { choose(k, true); });
            li.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(k, true); }
            });
        });
        function choose(k, live) {
            if (list.classList.contains('sh-answered')) return;
            var pick = optLetters[k];
            var ok = correct.indexOf(pick) >= 0;
            list.classList.add('sh-answered');
            lis.forEach(function (li, j) {
                li.setAttribute('tabindex', '-1');
                if (correct.indexOf(optLetters[j]) >= 0) li.classList.add('sh-correct');
            });
            if (!ok) lis[k].classList.add('sh-wrong');
            if (!live) return;
            var all = readJSON(STORE_KEY, {});
            var st = pageState(all, page);
            st.m[id] = { p: pick, c: ok, q: stem(list) }; // My revision lists the wrong ones with their first words.
            st.v = Date.now();
            writeJSON(STORE_KEY, all);
            updateChip(st);
            toast(ok ? 'Correct! Well done ✓' : 'Not quite — check the explanation below');
            var btn = findRevealButton(list, box);
            if (btn && getComputedStyle(box).display === 'none') btn.click();
        }
        if (saved && saved.p && saved.c) {
            var k = optLetters.indexOf(saved.p);
            if (k >= 0) choose(k, false);
        } else if (saved && saved.p) hint.textContent = 'You got this wrong last time. Try again.';
    }

    /* ======================= TOOLBAR, PROGRESS BAR ======================= */
    function buildChrome() {
        var bar = document.createElement('div');
        bar.id = 'sh-progress';
        bar.setAttribute('aria-hidden', 'true');
        document.body.appendChild(bar);

        var tb = document.createElement('div');
        tb.id = 'sh-toolbar';
        tb.setAttribute('role', 'toolbar');
        tb.setAttribute('aria-label', 'Page tools');
        tb.innerHTML =
            '<span id="sh-chip" class="sh-chip" style="display:none"></span>' +
            '<button type="button" id="sh-theme"></button>' +
            '<button type="button" id="sh-top" aria-label="Back to top" title="Back to top">' + ICONS.up + '</button>';
        document.body.appendChild(tb);

        document.getElementById('sh-theme').addEventListener('click', function () {
            applyTheme(currentTheme() === 'light' ? 'dark' : 'light', true);
        });
        document.getElementById('sh-top').addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

        var ticking = false, lastY = window.scrollY;
        function onScroll() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(function () {
                var h = document.documentElement.scrollHeight - window.innerHeight;
                var p = h > 0 ? window.scrollY / h : 0;
                bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, p)) + ')';
                document.getElementById('sh-top').classList.toggle('sh-show', window.scrollY > 500);
                // The buttons lie over the text on a phone: hide them while the student reads on.
                if (Math.abs(window.scrollY - lastY) > 8) { tb.classList.toggle('sh-away', window.scrollY > lastY && p < 0.98); lastY = window.scrollY; }
                ticking = false;
            });
        }
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        onScroll();
    }
    function showChip() {
        var chip = document.getElementById('sh-chip');
        if (chip && chip.innerHTML) chip.style.display = '';
    }

    /* ======================= HUB PAGE ======================= */
    function setupHub() {
        var cards = Array.prototype.slice.call(document.querySelectorAll('a.chapter-card'));
        var all = readJSON(STORE_KEY, {});
        var started = 0, completed = 0;
        cards.forEach(function (card) {
            var href = (card.getAttribute('href') || '').split('/').pop();
            var st = all[href];
            var desc = card.querySelector('.card-desc');
            if (!desc) return;
            var done = 0, total = 0;
            if (st && st.t) { total = st.t; done = Math.min(st.d ? st.d.length : 0, total); }
            var answered = st && st.m ? Object.keys(st.m).length : 0;
            var pct = total ? done / total : 0;
            if (done || answered) started++;
            if (total && done >= total) completed++;
            var wrap = document.createElement('div');
            wrap.className = 'sh-card-progress' + (total && done >= total ? ' sh-complete' : '');
            var label = !st ? 'Not started yet' :
                (total && done >= total) ? 'Completed ✓' :
                Math.round(pct * 100) + '% explored' + (answered ? ' · ' + answered + (answered === 1 ? ' MCQ tried' : ' MCQs tried') : '');
            wrap.innerHTML = '<div class="sh-track"><div class="sh-fill" style="width:' + Math.round(pct * 100) + '%"></div></div>' +
                '<div class="sh-ptext">' + label + '</div>';
            desc.parentNode.appendChild(wrap);
        });

        // Search + continue
        var anchor = document.querySelector('.flex.flex-wrap.gap-4.justify-center') || document.getElementById('class11');
        if (anchor) {
            var tools = document.createElement('div');
            tools.className = 'sh-hub-tools';
            var last = readJSON(LAST_KEY, null);
            var html = '<label class="sh-search">' + ICONS.search +
                '<input type="search" id="sh-search" placeholder="Search chapters and topics…" aria-label="Search chapters and topics"></label>';
            if (last && last.p && last.p !== 'python.html') {
                html += '<a class="sh-continue" href="' + last.p + '">' + ICONS.play + 'Continue: ' +
                    String(last.title || last.p).replace(/[<>&"]/g, '').split('|')[0].trim().slice(0, 40) + '</a>';
            }
            tools.innerHTML = html;
            anchor.parentNode.insertBefore(tools, anchor);
            var none = document.createElement('p');
            none.className = 'sh-noresults sh-hidden';
            none.textContent = 'No chapters match your search.';
            var lastGrid = cards.length ? cards[cards.length - 1].parentNode : null;
            if (lastGrid) lastGrid.parentNode.insertBefore(none, lastGrid.nextSibling);
            document.getElementById('sh-search').addEventListener('input', function () {
                var q = this.value.trim().toLowerCase(), shown = 0;
                cards.forEach(function (c) {
                    var hit = !q || c.textContent.toLowerCase().indexOf(q) >= 0;
                    c.classList.toggle('sh-hidden', !hit);
                    if (hit) shown++;
                });
                document.querySelectorAll('.section-header').forEach(function (h) {
                    var grid = h.nextElementSibling;
                    if (!grid) return;
                    var visible = grid.querySelectorAll('a.chapter-card:not(.sh-hidden)').length;
                    h.classList.toggle('sh-hidden', !visible);
                    grid.classList.toggle('sh-hidden', !visible);
                });
                none.classList.toggle('sh-hidden', shown > 0);
            });
        }

        var chip = document.getElementById('sh-chip');
        if (chip) {
            chip.innerHTML = ring(cards.length ? completed / cards.length : 0) +
                '<span class="sh-label">' + started + '/' + cards.length + ' chapters started</span>';
            chip.title = 'Your progress across all chapters (saved in this browser)';
        }
    }

    /* ======================= DEEP LINKS (from the chapter-wise Question Bank) ======================= */
    // page.html#q-xx-12 opens the tab / accordion that holds that question, scrolls to it and highlights it.
    function revealTarget() {
        var id = '';
        try { id = decodeURIComponent((location.hash || '').slice(1)); } catch (e) { return; }
        if (!id) return;
        var m = /^fhq-(\d+)$/.exec(id);
        if (m) {
            var lb = document.getElementById('long-question-btn');
            if (lb) lb.click();
            if (window.fhqOpen) {   // topic-wise page: open by question id
                window.fhqOpen(parseInt(m[1], 10));
                var mc = document.getElementById('main-content');
                if (mc) setTimeout(function () { mc.scrollIntoView({ block: 'start' }); flash(mc); }, 150);
                return;
            }
            var item = document.querySelectorAll('.sidebar-item')[parseInt(m[1], 10) - 1];
            if (item) {
                item.click();
                var main = document.getElementById('main-content') || item;
                setTimeout(function () { flash(main); }, 150);
            }
            return;
        }
        var el = document.getElementById(id);
        if (!el) return;
        var sec = el.closest('.content-section, .tab-content');
        if (sec && sec.id && !sec.classList.contains('active')) {
            var link = document.querySelector('.tab-link[data-target="' + sec.id + '"]');
            if (!link) {
                link = Array.prototype.filter.call(document.querySelectorAll('.tab-button'), function (b) {
                    return (b.getAttribute('onclick') || '').indexOf("'" + sec.id + "'") >= 0;
                })[0];
            }
            if (link) link.click();
        }
        var acc = el.closest('.accordion-content');
        var btn = acc && acc.previousElementSibling;
        if (btn && btn.classList.contains('accordion-button') && !btn.classList.contains('active')) btn.click();
        setTimeout(function () { flash(el); }, 400);
    }
    function flash(el) {
        el.scrollIntoView({ behavior: 'smooth', block: el.offsetHeight > window.innerHeight * 0.8 ? 'start' : 'center' }); // a long question begins at its first line
        el.classList.remove('sh-target');
        void el.offsetWidth;
        el.classList.add('sh-target');
        setTimeout(function () { el.classList.remove('sh-target'); }, 3200);
    }

    /* ======================= INIT ======================= */
    function init() {
        buildChrome();
        applyTheme(currentTheme(), false);
        wrapTables();
        enhanceCode();
        watchNewCode();
        if (isHub) {
            setupHub();
        } else {
            writeJSON(LAST_KEY, { p: page, title: document.title, ts: Date.now() });
            setupTracking();
            setupMCQ();
            revealTarget();
            window.addEventListener('hashchange', revealTarget);
        }
        showChip();
    }
    if (document.readyState === 'complete') init();
    else window.addEventListener('load', init);
})();
