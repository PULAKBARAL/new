/* Small navigation enhancement; all chapter links remain usable without JS. */
(function () {
    'use strict';
    /* Older page -> the chapter that now has its notes, questions and test. */
    var CHAPTERS = {
        'Python_Basic_PartI.html': [['getting-started-with-python','Getting Started with Python']],
        'Python_Basic_PartII.html': [['flow-of-control','Flow of Control'],['lists','Lists'],['tuples','Tuples'],['strings','Strings'],['dictionaries','Dictionaries']],
        'Python_loop_questions.html': [['flow-of-control','Flow of Control']],
        'Python_Revision.html': [['board-pattern','Board Paper Pattern']],
        'python_Function.html': [['functions','Functions'],['introduction-to-python-modules','Python Modules']],
        'python_Function_questions.html': [['functions','Functions']],
        'python_File_handling_text.html': [['text-files','Text Files'],['exceptions','Exception Handling']],
        'python_File_handling_binary.html': [['binary-files','Binary Files']],
        'python_File_handling_csv.html': [['csv','CSV Files']],
        'python_File_handling_MCQ.html': [['text-files','Text Files'],['binary-files','Binary Files'],['csv','CSV Files']],
        'python_File_handling_questions.html': [['text-files','Text Files'],['binary-files','Binary Files'],['csv','CSV Files']],
        'python_stack_questions.html': [['stack','Stack']],
        'python_network.html': [['networks','Computer Networks']],
        'python_SQL.html': [['sql','Database and SQL']],
        'SQL_questions.html': [['sql','Database and SQL']],
        'Python_SQL_Interface.html': [['python-mysql','Python and MySQL']]
    };
    function newer(after) {
        var list = CHAPTERS[location.pathname.split('/').pop()]; if (!list) return;
        var box = document.createElement('div'); box.className = 'clean-newer';
        var text = document.createElement('p');
        text.textContent = list.length === 1 ? 'This is an older page. The new chapter has notes, other questions and a test.' : 'This is an older page. Its topics now have their own chapters, with notes, other questions and a test.';
        box.appendChild(text);
        list.forEach(function (c) { var a = document.createElement('a'); a.href = 'chapter-' + c[0] + '.html'; a.textContent = list.length === 1 ? 'Open the chapter: ' + c[1] : c[1]; box.appendChild(a); });
        after.insertAdjacentElement('afterend', box); return box;
    }
    /* A link can open one question far down the page: say above it which page this is and which chapter has the notes. */
    function from() {
        var list = CHAPTERS[location.pathname.split('/').pop()], id = '';
        try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
        var old = document.querySelector('.clean-from'); if (old) old.remove();
        var q = /^fhq-\d+$/.test(id) ? document.getElementById('main-content') : /^q-/.test(id) && document.getElementById(id);
        if (!list || !q) return;
        var p = document.createElement('p'); p.className = 'clean-from';
        p.append('This question is on the older page “' + document.title.split('|')[0].trim() + '”. Notes and more questions: ');
        list.forEach(function (c, i) { var a = document.createElement('a'); a.href = 'chapter-' + c[0] + '.html'; a.textContent = c[1]; if (i) p.append(', '); p.appendChild(a); });
        p.append('.');
        if (q.id === 'main-content') q.parentNode.insertBefore(p, q); else q.insertBefore(p, q.firstChild);
    }
    function init() {
        var main = document.querySelector('main') || document.querySelector('.hub-wrap') || document.querySelector('.container') || document.body;
        if (main !== document.body) {
            if (!main.id) main.id = 'study-content';
            var skip = document.createElement('a'); skip.href = '#' + main.id;
            skip.className = 'clean-skip'; skip.textContent = 'Skip to study content';
            document.body.insertBefore(skip, document.body.firstChild);
        }
        var nav = document.createElement('nav'); nav.className = 'clean-bar'; nav.setAttribute('aria-label', 'Study navigation');
        [['python.html','Pulak’s Study Hub','clean-brand'],['python.html','Chapters',''],['mock-test.html','Mock papers',''],['python-lab.html','Run code',''],['my-revision.html','My revision',''],['python.html#tools','All tools','clean-more']].forEach(function (row) {
            var a = document.createElement('a'); a.href = row[0]; a.textContent = row[1]; a.className = row[2];
            if (location.pathname.split('/').pop() === row[0]) a.setAttribute('aria-current','page');
            nav.appendChild(a);
        });
        document.body.insertBefore(nav, document.body.firstChild); var banner = newer(nav);
        from(); window.addEventListener('hashchange', from);
        if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () { /* the page still works online */ });
        var sidebar = document.getElementById('sidebar-nav');
        if (!sidebar) return;
        var aside = sidebar.closest('aside');
        var tabs = Array.from(sidebar.querySelectorAll('.tab-link[data-target]'));
        if (!aside || !tabs.length) return;
        var controls = document.createElement('div'); controls.className = 'clean-mobile-nav';
        function selector(labelText) {
            var label = document.createElement('label'); label.textContent = labelText;
            var select = document.createElement('select'); label.appendChild(select); controls.appendChild(label); return select;
        }
        var sections = selector('Question type / section');
        tabs.forEach(function (tab) {
            var option = document.createElement('option'); option.value = tab.dataset.target;
            option.textContent = tab.textContent.replace(/\s+/g,' ').trim(); sections.appendChild(option);
            if (tab.classList.contains('active')) sections.value = tab.dataset.target;
            tab.addEventListener('click', function () { sections.value = tab.dataset.target; });
            if (!tab.hasAttribute('href')) {
                tab.tabIndex = 0; tab.setAttribute('role','button');
                tab.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tab.click(); } });
            }
        });
        sections.addEventListener('change', function () {
            var tab = tabs.find(function (t) { return t.dataset.target === sections.value; }); if (tab) tab.click();
        });
        if (window.PAGE_TOPICS && document.querySelector('.tp-panel')) {
            var topics = selector('Topic');
            var topicButtons = Array.from(document.querySelectorAll('.tp-btn'));
            var available = new Set(topicButtons.map(function (button) { return button._key; }));
            topics.add(new Option('All topics','|'));
            window.PAGE_TOPICS.topics.forEach(function (t) {
                if (!available.has(t[0]+'|')) return;
                var group = document.createElement('optgroup'); group.label = t[1];
                group.appendChild(new Option('All: ' + t[1],t[0]+'|'));
                t[2].forEach(function (sub) { if (available.has(t[0]+'|'+sub[0])) group.appendChild(new Option(sub[1],t[0]+'|'+sub[0])); }); topics.appendChild(group);
            });
            topics.addEventListener('change', function () {
                var button = Array.from(document.querySelectorAll('.tp-btn')).find(function (b) { return b._key === topics.value; }); if (!button) return;
                button.click();
                var said = Array.from(document.querySelectorAll('.tp-banner')).find(function (b) { return b.offsetParent; });
                if (said) said.scrollIntoView({ block: 'start' });
            });
            // The filter can also change by the topic buttons, by “Show all” and by a link to a hidden question.
            document.addEventListener('tp-filter', function () {
                var selected = topicButtons.find(function (button) { return button.getAttribute('aria-pressed') === 'true'; });
                topics.value = selected ? selected._key : '|';
            });
        }
        (banner || nav).insertAdjacentElement('afterend',controls);
        aside.classList.add('ui-course-sidebar');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init);
    else init();
})();
