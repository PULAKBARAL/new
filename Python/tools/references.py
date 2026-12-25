"""The tables and files that a question needs.

The question books and the older pages print them only once, at the front. On the site a question also stands alone
(a link, a mock paper, My revision), so every question carries the names of its tables and files in q['refs'].
Their contents are in assets/qbank/reference.json. q['data'] names the set of sample data that Run must use."""
import html, json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'sources/practice_data.json').read_text(encoding='utf-8'))
plain = lambda h: re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', ' ', h)))
# Older page: the set of sample data printed on it.
SETS = {'board_sql.html': 'staff', 'board_python_mysql.html': 'items', 'board_file_handling.html': 'board'}
BYTES = '<p>In this file the five records begin at byte 0, 28, 55, 83 and 111.</p>'
LOGIN = '<p class="meta">The programs connect with host localhost, user root, password tiger and database school.</p>'
LONG = ('program', 'predict-output', 'error-correction', 'case-study')
BOOK_FILES = {**D['text'], **{n: '\n'.join(map(repr, r)) for n, r in D['pickle'].items()}}
names = lambda tables: [t['name'] for t in tables]
found = lambda words, text: [w for w in words if re.search(r'(?<![\w.])' + re.escape(w) + r'(?![\w(])', text)]


def table_html(t):
    head = ''.join('<th scope="col">' + html.escape(c.split()[0]) + '</th>' for c in t['columns'])
    rows = ''.join('<tr>' + ''.join('<td>' + html.escape('NULL' if v is None else str(v)) + '</td>' for v in r) + '</tr>' for r in t['rows'])
    return '<p class="ref-name"><strong>Table: ' + t['name'] + '</strong></p><div class="table-scroll"><table><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>'


def file_html(name, text):
    word = 'Records in the binary file ' if name in D['pickle'] else 'File: '
    return '<p class="ref-name"><strong>' + word + name + '</strong></p><pre class="book-output"><code>' + html.escape(text.rstrip('\n')) + '</code></pre>'


def write():
    out = {'book:' + t['name']: table_html(t) for t in D['tables']}
    for s in ('staff', 'items'): out.update({s + ':' + t['name']: table_html(t) for t in D[s]})
    out['note:login'] = LOGIN; out['note:bytes'] = BYTES
    out.update({'file:' + n: file_html(n, t) for n, t in BOOK_FILES.items()}); out.update({'board:' + n: file_html(n, t) for n, t in D['board_text'].items()})
    (ROOT / 'assets/qbank/reference.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def attach(q):
    """Give the question its tables and files. Nothing is added when the question already prints them."""
    if q['id'] == 'binary-csv-q43': q['refs'] = ['file:STUDENT.DAT', 'note:bytes']; return  # the output needs the length of the records
    if q['id'] in D['own']: q['data'] = q['id']; return
    if q['id'] in D['own_files']: q['data'] = q['id']; return
    if q.get('context_html'): return
    text, answer = plain(q['question_html']), plain(q['answer_html']); data = SETS.get(q.get('legacy_page')); long = q['type'] in LONG; refs = []
    if data in ('staff', 'items'):
        named = found(names(D[data]), text + (' ' + answer if long else ''))
        if named and '<table' not in q['question_html']: refs = [data + ':' + n for n in names(D[data]) if n in named or n in found(names(D[data]), answer)]
        if long: q['data'] = data
    elif q['chapter'] in ('sql', 'python-mysql') and '<table' not in q['question_html']:
        some = names(D['tables']); named = found(some, text + (' ' + answer if long else ''))
        if named: refs = ['book:' + n for n in some if n in found(some, text + ' ' + answer)]
    elif data == 'board' and long:
        for n in found(D['board_text'], text):
            if plain(D['board_text'][n].split('\n')[0]) not in text and n in ('poem.txt', 'story.txt', 'result.csv'): refs.append('board:' + n)
            q['data'] = data
    elif q.get('book_key') in ('text-files', 'binary-csv') and long:
        for n in found(BOOK_FILES, text):
            if plain(BOOK_FILES[n].split('\n')[0]) not in text: refs.append('file:' + n)
    if q['chapter'] == 'python-mysql' and q['type'] == 'program' and 'passw' not in text: refs.append('note:login')
    if refs: q['refs'] = refs
