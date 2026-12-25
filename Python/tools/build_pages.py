"""Build the labs, mock papers, revision, reference, practical and syllabus pages, and the files for offline use.
Run after build_chapter_hub.py, build_practice_data.py and build_challenges.py."""
from pathlib import Path
import html, json, re, runpy
from build_chapter_hub import shell, SITE, ROOT, DATA, SAMPLE_PAPER, SYLLABUS
E = html.escape
R = runpy.run_path(str(ROOT / 'sources/reference_src.py'))
MS = 'https://cbseacademic.nic.in/web_material/SQP/ClassXII_2026_27/ComputerScience-MS.pdf'
code = lambda s: '<code>' + E(s) + '</code>'
embed = lambda i, v: '<script type="application/json" id="' + i + '">' + json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('</', r'<\/') + '</script>'


def table(head, rows): return '<table><thead><tr>' + ''.join('<th scope="col">' + h + '</th>' for h in head) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join('<td>' + c + '</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table>'


def write(name, title, body, description, scripts=(), config=None): (ROOT / name).write_text(shell(title, body, config or {}, name, description, scripts), encoding='utf-8')


def records():
    chapters = json.loads((DATA / 'chapters.json').read_text(encoding='utf-8')); out = []
    for c in chapters:
        for chunk in c['chunks']: out += [dict(q, _chunk=chunk, _key=c['key'], _cls=c['cls']) for q in json.loads((ROOT / chunk).read_text(encoding='utf-8'))]
    return chapters, out


# Exam-pattern questions belong to a topic too: the result of a mock paper tells the student which chapter to read again.
REAL_CHAPTER = {'binary-csv-q168': 'csv', 'binary-csv-q178': 'csv', 'binary-csv-q179': 'csv', 'q-review-40': 'text-files', 'q-bfh-22': 'text-files', 'q-bfh-29': 'text-files', 'board-pattern-q10': 'flow-of-control', 'board-pattern-q11': 'lists', 'board-pattern-q15': 'functions', 'board-pattern-q16': 'functions', 'board-pattern-q18': 'text-files', 'board-pattern-q19': 'binary-files', 'board-pattern-q20': 'binary-files', 'board-pattern-q21': 'csv', 'board-pattern-q22': 'stack',
                'class11-q12.12': 'strings', 'class11-q12.2': 'strings', 'class11-q12.3': 'tuples', 'class11-q12.4': 'tuples', 'class11-q12.5': 'introduction-to-python-modules', 'class11-q12.6': 'dictionaries', 'class11-q12.8': 'getting-started-with-python'}


def mock(qs, chapters):
    """The papers are fixed in sources/mock_papers.json (see make_papers.py). Here they are only written in a short form."""
    import make_papers
    stored = json.loads((ROOT / 'sources/mock_papers.json').read_text(encoding='utf-8')); chunk = {q['id']: q['_chunk'] for q in qs}
    used = sorted({i for v in stored.values() for paper in v for slot in paper for i in re.split(r'[/+^]', slot)}); at = {i: str(n) for n, i in enumerate(used)}; chunks = sorted({chunk[i] for i in used})
    folder = ROOT / 'assets/mock'; folder.mkdir(exist_ok=True)
    for kind, papers in stored.items():
        for n in range(0, len(papers), 100): (folder / f'{kind}-{n // 100 + 1}.json').write_text(json.dumps([[re.sub(r'[^/+^]+', lambda m: at[m[0]], slot) for slot in p] for p in papers[n:n + 100]], separators=(',', ':')), encoding='utf-8')
    title = {c['key']: c['title'] for c in chapters if c['key'] != 'board-pattern'}; home = {q['id']: REAL_CHAPTER.get(q['id'], q['_key']) for q in qs}; keys = sorted({home[i] for i in used}); assert all(k in title for k in keys), keys
    # The marking scheme for "push and pop" or "write and read" does not fit a question that asks for only one of them.
    asks = {q['id']: re.sub('<[^>]+>', ' ', q['question_html']).lower() for q in qs}; no_scheme = sorted(i for i in used if home[i] == 'stack' and 'pop' not in asks[i] or i in ('binary-csv-q157', 'binary-csv-q159'))
    cfg = {'noScheme': no_scheme, 'chunks': chunks, 'chapters': [[k, title[k]] for k in keys], 'ids': [[i, chunks.index(chunk[i]), keys.index(home[i])] for i in used], 'sections': {'A': '1 mark each.', 'B': '2 marks each.', 'C': '3 marks each.', 'D': '4 marks each.', 'E': '5 marks each.'},
           'papers': {'full': {'name': 'Full paper', 'minutes': 180, 'about': '37 questions, 70 marks, 3 hours. The sections, marks, units and choices are as in the CBSE sample paper 2026–27.', 'slots': make_papers.slots_of('full')},
                      'short': {'name': 'Short test', 'minutes': 40, 'about': '13 questions, 20 marks, 40 minutes. Good for quick practice.', 'slots': make_papers.slots_of('short')}}}
    body = '<h1 class="chapter-title">Mock papers</h1><p>For Class 12. Practise with a full paper or a short test. The site marks the one-mark questions. For long answers you see the solution and give yourself marks.</p><div id="mock"></div><aside class="exam-route no-print"><h2>The official papers</h2><p>Solve these too. They come from CBSE.</p><p><a href="' + SAMPLE_PAPER + '">Sample question paper 2026–27</a> · <a href="' + MS + '">Marking scheme</a></p></aside>' + embed('mock-config', cfg)
    write('mock-test.html', 'Mock papers for Class 12 Computer Science', body, 'Free CBSE Class 12 Computer Science (083) mock papers: 37 questions, 70 marks, with sections, marks and choices as in the 2026–27 sample paper, a timer, solutions and a print option.', ['runner.js', 'mock.js'])
    return {k: len(v) for k, v in stored.items()}


def labs():
    P = json.loads((ROOT / 'assets/challenges-python.json').read_text(encoding='utf-8')); S = json.loads((ROOT / 'assets/challenges-sql.json').read_text(encoding='utf-8')); data = json.loads((ROOT / 'sources/practice_data.json').read_text(encoding='utf-8'))
    start = 'name = input("What is your name? ")\nprint("Hello", name)\n\nfor i in range(1, 6):\n    print(i, i * i)\n'
    boot = '<script defer src="assets/labs.js?v=__V__"></script>'
    examples = [('Read a text file', 'f = open("POEM.TXT", "r")\nfor line in f:\n    print(line.strip())\nf.close()\n'), ('Read a binary file', 'import pickle\n\nf = open("STUDENT.DAT", "rb")\ntry:\n    while True:\n        print(pickle.load(f))\nexcept EOFError:\n    f.close()\n'), ('Read a CSV file', 'import csv\n\nf = open("STUDENT.CSV", "r", newline="")\nfor row in csv.reader(f):\n    print(row)\nf.close()\n'), ('Stack', 'S = []\nfor n in [10, 20, 30]:\n    S.append(n)\nwhile S != []:\n    print(S.pop())\nprint("Stack Empty")\n'), ('Python with MySQL', R['CONNECT'] + '\n')]
    body = '<h1 class="chapter-title">Python Lab</h1><p class="switch links"><a href="python-lab.html" aria-current="page">Python</a><a href="sql-lab.html">SQL</a></p><p>Type a program and tap <strong>Run</strong>. You do not need to install anything. For practice with checking, go to the <a href="#challenges">'+str(len(P))+' challenges</a>.</p><section><h2 class="sr">Your program</h2><div id="lab" data-start="' + E(start, quote=True) + '"></div><p class="meta">Try an example: <span id="examples"></span></p></section><section id="challenges"><h2>Challenges</h2><p>Every challenge asks for a function, so learn <a href="chapter-functions.html">functions</a> (<code>def</code> and <code>return</code>) first. Open a challenge, write the function and tap <strong>Check my answer</strong>. The site tries your function with different values and shows which ones are right.</p><div id="challenge-list" data-kind="python"></div></section>' + embed('examples-data', examples)
    write('python-lab.html', 'Python Lab: run Python in your browser', body, 'Write and run Python programs in the browser, with input, text, binary and CSV files, and ' + str(len(P)) + ' challenges that check your answer.', ['runner.js', 'labs.js'])
    tabs = ''.join('<details><summary>' + t['name'] + '</summary><div class="table-scroll">' + table([c.split()[0] for c in t['columns']], [[E('NULL' if v is None else str(v)) for v in r] for r in t['rows']]) + '</div></details>' for t in data['tables'])
    body = '<h1 class="chapter-title">SQL Lab</h1><p class="switch links"><a href="python-lab.html">Python</a><a href="sql-lab.html" aria-current="page">SQL</a></p><p>Type a MySQL command and tap <strong>Run</strong>. If you change or delete rows, <strong>Reset tables</strong> brings them back. For practice with checking, go to the <a href="#challenges">'+str(len(S))+' challenges</a>.</p><section><h2 class="sr">Your SQL commands</h2><div id="lab" data-start="SELECT Name, Marks FROM STUDENT WHERE Marks &gt; 75;"></div></section><section><h2>The tables</h2>' + tabs + '</section><section id="challenges"><h2>Challenges</h2><p>Open a challenge, write the query and tap <strong>Check my answer</strong>. Any query that gives the correct rows is accepted.</p><div id="challenge-list" data-kind="sql"></div></section><p class="meta">The practice database accepts the MySQL commands in the CBSE syllabus. It is a small database in your browser, not MySQL itself, so some messages and number formats are different. If you are not sure about a command, try it in MySQL on a computer too.</p>'
    write('sql-lab.html', 'SQL Lab: practise MySQL queries', body, 'Practise CBSE Class 12 SQL queries in the browser on sample tables, with ' + str(len(S)) + ' challenges that check your answer.', ['runner.js', 'labs.js'])


def revision(chapters):
    cfg = {'chapters': [{k: c[k] for k in ('key', 'title', 'cls', 'ids', 'chunks')} for c in chapters], 'older': [p for p in json.loads((ROOT / 'assets/qbank-data.js').read_text(encoding='utf-8').split('=', 1)[1].strip().rstrip(';'))['pages'] if not p[0].startswith(('chapter-', 'board_'))]}
    body = '<h1 class="chapter-title">My revision</h1><p>Try the questions you got wrong again, until you can do all of them.</p><section><h2>Your wrong answers</h2><p id="review-count"></p><button type="button" class="primary" id="review-start" hidden>Try them again</button><div id="review-list"></div><div id="older-wrong" class="links-list" hidden></div></section><section><h2>Mixed practice</h2><p>Questions from different chapters together, as in the exam.</p><div class="filters"><label>Class<select id="mix-class"><option value="12">Class 12</option><option value="11">Class 11</option></select></label><label>How many questions<select id="mix-size"><option>5</option><option selected>10</option><option>20</option></select></label></div><button type="button" class="primary" id="mix-start">Show the questions</button><div id="mix-list"></div></section><section><h2>Your progress</h2><p id="progress-empty">You have not tried any questions yet. <a href="python.html">Choose a chapter</a>.</p><div class="table-scroll"><table id="progress-table"></table></div></section><section><h2 id="backup-title">Move your progress to another phone</h2><p>Your progress is saved only on this device. Save it as a file here, then open the file on the other phone. The marks of your mock papers go with it, but the answers that you wrote in a paper stay on this device.</p><div class="entry"><button type="button" id="backup">Save as a file</button><label class="action">Open a saved file<input type="file" id="restore" accept="application/json,.json" class="sr"></label></div><p id="backup-status" role="status"></p></section>' + embed('revision-config', cfg)
    write('my-revision.html', 'My revision', body, 'Go over the questions you got wrong, practise mixed questions and see your progress in every chapter.', ['revision.js'])


def reference():
    calc = lambda rows: table(['Example', 'Result', 'Meaning'], [[code(e), code(repr(eval(e))), E(m)] for e, m in rows]); two = lambda h, rows, c=True: table(h, [[code(a) if c else E(a), E(b)] for a, b in rows]); slug = lambda t: re.sub('[^a-z0-9]+', '-', t.lower()).strip('-'); heads = []; sec = lambda t, x: heads.append(t) or '<section id="' + slug(t) + '"><h2>' + t + '</h2>' + x + '</section>'
    maths = table(['Example', 'Result', 'Meaning'], [[code(d), code(repr(eval(e))), E(m)] for e, d, m in R['MATHS']]); errors = table(['Error', 'Example', 'Reason'], [[n, code(c) if c else 'see Functions', E(m)] for n, c, m in R['ERRORS']])
    modes = table(['Text', 'Binary', 'Use', 'File missing', 'Old data', 'Pointer'], [[code(a), code(b), c, d, e, f] for a, b, c, d, e, f in R['MODES']])
    body = '<h1 class="chapter-title">Quick reference</h1><p>What to remember for Class 12 Computer Science. Tap a topic, or <button type="button" id="print-page" class="link no-print">print this page</button>.</p>JUMP<div class="ref">' + sec('Strings', calc(R['STRINGS'])) + sec('Lists and tuples', calc(R['LISTS'])) + sec('Methods that change a list', two(['Method', 'Effect'], R['LISTCHANGE'])) + sec('Stack', two(['Write', 'Effect'], R['STACK'])) + sec('Dictionaries', calc(R['DICTS'])) + sec('Operators and numbers', calc(R['OPS'])) + sec('math and statistics', maths) + sec('random', two(['Function', 'Possible result'], R['RANDOM'])) + sec('File modes', modes) + sec('Working with files', two(['Command', 'Effect'], R['FILES'])) + sec('Errors and their causes', errors) + sec('SQL commands', two(['Command', 'Use'], R['SQLREF'])) + sec('Order of the parts of SELECT', '<p>' + code(R['SQLORDER']) + '</p>') + sec('SQL conditions and functions', two(['Write', 'Meaning'], R['SQLCOND'])) + sec('Keys and terms', two(['Term', 'Meaning'], R['KEYS'], False)) + sec('Python with MySQL', '<pre><code class="language-python">' + E(R['CONNECT']) + '</code></pre><p>After INSERT, UPDATE or DELETE, call ' + code('con.commit()') + '.</p>') + sec('Protocols', two(['Protocol', 'Use'], R['NET'], False)) + sec('Network devices', two(['Device', 'Work'], R['DEVICES'], False)) + sec('Network case study', two(['Asked', 'Usual answer'], R['CASE'], False)) + '</div>'
    body = body.replace('JUMP', '<nav class="jump-links no-print" aria-label="Topics on this page">' + ''.join('<a href="#' + slug(h) + '">' + h + '</a>' for h in heads) + '</nav>', 1)
    write('quick-reference.html', 'Quick reference for Class 12 Computer Science', body, 'One-page reference for CBSE Class 12 Computer Science: string and list methods, file modes, SQL commands, protocols and network devices.')


def practical(chapters):
    where = {i: c['key'] for c in chapters for i in c['ids']}
    links = ''.join('<h3>' + g + '</h3><ol>' + ''.join('<li><a href="chapter-' + where[q] + '.html#' + q + '">' + E(t) + '</a></li>' for t, q in L) + '</ol>' for g, L in R['REPORT'])
    viva = ''.join('<h3>' + g + '</h3>' + ''.join('<details><summary>' + E(q) + '</summary><p>' + E(a) + '</p></details>' for q, a in L) for g, L in R['VIVA'])
    body = '<h1 class="chapter-title">Practical examination</h1><p>The Class 12 practical carries 30 marks.</p>' + table(['Part', 'Marks'], [[E(a), str(b)] for a, b in R['SCHEME12']]) + '<p class="meta">From the <a href="' + SYLLABUS + '">CBSE syllabus 2026–27</a>. The report file needs at least 15 Python programs, 5 sets of SQL queries and 4 programs that connect Python with MySQL.</p><h2>Programs for the report file</h2><p>Each link opens the question with its solution. Run the program, then write it in your file with its output. Your teacher’s list comes first if it is different.</p>' + links + '<h2>Viva questions</h2><p>Say your answer aloud before you open the answer.</p><div class="qa">' + viva + '</div>'
    write('practical.html', 'Class 12 practical: programs and viva questions', body, 'CBSE Class 12 Computer Science practical: marks, programs for the report file with solutions, and viva questions with answers.')


def syllabus(chapters):
    keys = {c['key'] for c in chapters}; body = '<h1 class="chapter-title">Syllabus checklist</h1><p>Tick a topic when you can answer questions on it without help. The list follows the <a href="' + SYLLABUS + '">CBSE syllabus 2026–27</a>.</p><p class="switch links"><a href="#class12">Class 12</a><a href="#class11">Class 11</a></p>'
    for cls, units in ((12, R['SYL12']), (11, R['SYL11'])):
        body += '<section data-syllabus="' + str(cls) + '"><h2 id="class' + str(cls) + '">Class ' + str(cls) + '</h2><p class="syl-count meta" role="status"></p>'
        for u, (name, marks, topics) in enumerate(units, 1):
            body += '<h3>' + name + ' — ' + str(marks) + ' marks</h3><ul class="syl">'
            for t, k in topics:
                assert k in keys, k
                body += '<li><label><input type="checkbox" value="' + str(cls) + '.' + str(u) + '.' + re.sub('[^a-z0-9]+', '-', t.lower()).strip('-') + '"><span>' + E(t) + '</span></label><a href="chapter-' + k + '.html">Open chapter</a></li>'
            body += '</ul>'
        body += '</section>'
    write('syllabus.html', 'CBSE Computer Science syllabus checklist 2026–27', body, 'Checklist of the CBSE Computer Science (083) syllabus 2026–27 for Classes 11 and 12, with a chapter link for every topic.')


def support(chapters):
    write('offline.html', 'No connection', '<h1 class="chapter-title">You are offline</h1><p>This page has not been saved on your device yet. Pages you have opened before still work.</p><p><a class="action primary" href="python.html">Go to the chapters</a></p>', 'Offline page')
    app = {'name': 'Pulak’s Study Hub: Computer Science', 'short_name': 'Study Hub', 'description': 'CBSE Computer Science notes, questions, mock papers and labs', 'start_url': 'python.html', 'scope': './', 'display': 'standalone', 'background_color': '#f7f8f6', 'theme_color': '#116657', 'lang': 'en-IN',
           'icons': [{'src': 'assets/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'assets/icon-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'assets/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}],
           'shortcuts': [{'name': 'Mock papers', 'url': 'mock-test.html'}, {'name': 'Python Lab', 'url': 'python-lab.html'}, {'name': 'My revision', 'url': 'my-revision.html'}]}
    (ROOT / 'manifest.webmanifest').write_text(json.dumps(app, ensure_ascii=False, indent=1), encoding='utf-8')
    pages = ['python.html', 'mock-test.html', 'python-lab.html', 'sql-lab.html', 'my-revision.html', 'quick-reference.html', 'practical.html', 'syllabus.html', 'offline.html'] + ['chapter-' + c['key'] + '.html' for c in chapters]
    index = json.loads((ROOT / 'assets/qbank-data.js').read_text(encoding='utf-8').split('=', 1)[1].strip().rstrip(';')); legacy = [p for p, _ in index['pages'] if not p.startswith('board_')] + ['python_File_handling_binary.html', 'python_File_handling_csv.html']
    # The short address .../home/Python/ opens the home page of the Python section.
    (ROOT / 'index.html').write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Python Study Hub</title><meta http-equiv="refresh" content="0;url=python.html"><link rel="canonical" href="' + SITE + 'python.html"><script>location.replace("python.html"+location.search+location.hash)</script></head><body><p><a href="python.html">Open the Python Study Hub</a></p></body></html>\n', encoding='utf-8')
    core = pages + ['./'] + ['assets/' + f for f in ('chapters.css', 'chapters.js', 'shell.js', 'theory.css', 'theory.js', 'home.js', 'mock.js', 'revision.js', 'runner.js', 'labs.js', 'sql-shim.js', 'practice-data.js', 'challenges-python.json', 'challenges-sql.json', 'icon.svg', 'icon-192.png', 'vendor/highlight/highlight.min.js', 'qbank/reference.json')] + [x for c in chapters for x in c['chunks']]
    core += sorted('assets/mock/' + p.name for p in (ROOT / 'assets/mock').glob('*.json')) + [str(p.relative_to(ROOT)).replace('\\', '/') for p in sorted((ROOT / 'image/books').glob('*.png'))] + sorted('assets/qbank/' + p.name for p in DATA.glob('search-*.json'))
    python = ['assets/py-worker.js'] + ['assets/vendor/pyodide/' + f for f in ('pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json')] + ['assets/vendor/sqljs/sql-wasm.js', 'assets/vendor/sqljs/sql-wasm.wasm']
    (ROOT / 'assets/offline.json').write_text(json.dumps({'core': core, 'python': python, 'vendor': re.search(r"VENDOR = '([^']+)'", (ROOT / 'sw.js').read_text(encoding='utf-8'))[1]}), encoding='utf-8')
    for f in core + python: assert (ROOT / f).exists(), f
    mb = sum((ROOT / f).stat().st_size for f in core if f != './') / 1e6
    for name in ('python.html', 'question_bank.html'):
        p = ROOT / name; p.write_text(p.read_text(encoding='utf-8').replace('OFFLINE_MB', str(max(1, round(mb)))), encoding='utf-8')
    urls = [p for p in pages if p != 'offline.html'] + legacy
    (ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join('<url><loc>' + SITE + p + '</loc></url>\n' for p in urls) + '</urlset>\n', encoding='utf-8')
    return round(mb, 1), round(sum((ROOT / f).stat().st_size for f in python) / 1e6, 1)


def main():
    chapters, qs = records(); sizes = mock(qs, chapters); labs(); revision(chapters); reference(); practical(chapters); syllabus(chapters); print('Stored papers:', sizes); print('Offline size (MB):', *support(chapters))


if __name__ == '__main__': main()
