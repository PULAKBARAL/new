"""One check for every mistake corrected in December 2026, so that it cannot come back.
Reads the built question files and runs the corrected programs. Standard library only."""
import contextlib, html, io, json, os, re, sqlite3, tempfile
from pathlib import Path
import references
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'assets/qbank'
text = lambda h: html.unescape(re.sub('<[^>]+>', '', h))
prose = lambda h: text(re.sub(r'<pre.*?</pre>|<code.*?</code>', ' ', h, flags=re.S))


def load():
    q = {}
    for c in json.loads((DATA / 'chapters.json').read_text(encoding='utf-8')):
        for chunk in c['chunks']: q.update({x['id']: x for x in json.loads((ROOT / chunk).read_text(encoding='utf-8'))})
    return q


def code(q, n=0): return [html.unescape(re.sub('<[^>]+>', '', m)) for m in re.findall(r'<pre[^>]*><code class="language-python">(.*?)</code></pre>', q['answer_html'], re.S)][n]


def run(program, files=None):
    out = io.StringIO(); back = os.getcwd()
    with tempfile.TemporaryDirectory() as d:
        os.chdir(d)
        try:
            for n, t in (files or {}).items(): Path(n).write_text(t, encoding='utf-8')
            with contextlib.redirect_stdout(out): exec(compile(program, 'answer', 'exec'), {'__name__': '__main__'})
            made = {p.name: p.read_text(encoding='utf-8') for p in Path(d).iterdir() if p.name not in (files or {})}
        finally: os.chdir(back)
    return out.getvalue(), made


def main():
    # The Python part of the runner is a text inside a JavaScript file: a wrong quote there would stop every program on the site.
    worker = (ROOT / 'assets/py-worker.js').read_text(encoding='utf-8'); compile(worker.split('const HARNESS = `')[1].split('`;')[0].replace('\\\\', '\\'), 'py-worker.js', 'exec')
    Q = load(); ref = json.loads((DATA / 'reference.json').read_text(encoding='utf-8')); long = references.LONG
    # Every question shows the tables and files that it needs, and they are the right ones.
    for i, q in Q.items():
        for r in q.get('refs', []): assert r in ref, (i, r)
        body = references.plain(q['question_html'])
        if i.startswith('q-bsql') and q['type'] in long: assert q['refs'] and all(r.startswith('staff:') for r in q['refs']) and q['data'] == 'staff', i
        if i.startswith('q-bpys') and q['type'] in long and re.search(r'\b(STUDENT|ITEMS)\b', body + references.plain(q['answer_html'])): assert all(r.startswith(('items:', 'note:')) for r in q['refs']) and q['data'] == 'items', i
        if re.search(r'\bSTAFF\b', body): assert 'staff:STAFF' in q.get('refs', []), i
        if q['type'] == 'predict-output' and re.search(r'["\'](POEM|STORY)\.TXT["\'], *"r|["\'](STUDENT|EMP)\.(DAT|CSV)["\']', body) and '"w' not in body: assert q.get('refs'), i
        assert not re.search(r"\$|``|''|&=|~|\[\d+pt\]|\\\\(?!n)|is called \.", prose(q['question_html']) + prose(re.sub(r'"\\\\n"', '', q['answer_html']))), (i, 'LaTeX marks in the text')
    for q in Q.values(): assert not re.search(r'[^\s>][ \t]*\n[ \t]*\n(?!\s*<)', re.sub(r'<pre.*?</pre>', '<pre>', q['answer_html'], flags=re.S)) or q.get('legacy_page'), (q['id'], 'an empty line of the book is lost')
    for i, name in (('q-bfh-53', 'board:poem.txt'), ('q-bfh-56', 'board:story.txt'), ('binary-csv-q123', 'file:STUDENT.CSV'), ('text-files-q42', 'file:POEM.TXT')): assert Q[i]['refs'] == [name], i
    assert Q['binary-csv-q43']['refs'] == ['file:STUDENT.DAT', 'note:bytes'] and Q['binary-csv-q164']['also'] == [3]
    # Kinds of question.
    for i in ('class11-q1.20', 'class11-q2.11', 'class11-q2.20', 'class11-q3.20'): assert Q[i]['type'] != 'mcq' and Q[i]['correct'] is None, i
    for i, k in (('binary-csv-q162', 1), ('binary-csv-q163', 2), ('binary-csv-q164', 1)): assert Q[i]['type'] == 'mcq' and Q[i]['correct'] == k, i
    assert Q['binary-csv-q176']['type'] == 'assertion-reason' and Q['binary-csv-q176']['correct'] == 2 and 'Choose' not in Q['binary-csv-q176']['question_html']
    for q in Q.values(): assert q['type'] != 'mcq' or (q['correct'] is not None and (q['marks'] or 1) == 1), q['id']
    for a, b, p in ((37, 46, 'q-bfn-'), (34, 41, 'q-bex-'), (42, 51, 'q-bfh-'), (34, 41, 'q-bstk-'), (37, 46, 'q-bsql-'), (34, 39, 'q-bpys-')):
        for n in range(a, b + 1): assert Q[p + str(n)]['type'] == 'error-correction', p + str(n)
    assert Q['functions-q91']['type'] == 'program' and Q['class11-q2.19']['type'] == 'very-short' and Q['q-bnet-50']['marks'] == Q['q-bnet-51']['marks'] == Q['q-bnet-53']['marks'] == 5
    assert Q['binary-csv-q48']['after'] == 'binary-csv-q47' and Q['binary-csv-q81']['after'] == 'binary-csv-q80'
    # Second check of the text answers.
    assert Q['text-files-q20']['correct'] == 1 and 'next question' not in text(Q['binary-csv-q164']['answer_html']) and 'belongs only' not in text(Q['binary-csv-q171']['answer_html']) and 'no single file' not in text(Q['binary-csv-q170']['answer_html'])
    assert 'Cost per byte falls in this same order' in text(Q['class11-q1.19']['answer_html']) and 'Department of Electronics' in text(Q['class11-q2.12']['answer_html'])
    act = text(Q['class11-q11.16']['answer_html']); assert 'dishonestly (Section 66 with Section 43)' in re.sub(r'\s+', ' ', act) and 'TypeError on many Windows' in re.sub(r'\s+', ' ', text(Q['binary-csv-q174']['answer_html'])).replace('(or ', '')
    assert sum(q.get('kind') == 'True or false' for q in Q.values()) == 67 and sum(q.get('kind') == 'Fill in the blank' for q in Q.values()) == 60
    # Sample outputs show what the user typed.
    for i, t in {'q-bex-41': 'Enter a number: abc\nTry again', 'q-bex-52': 'Enter divisor: 0', 'q-bex-56': 'File name: marks.txt', 'q-bstk-52': 'Enter a string: radar', 'q-bstk-54': 'Element: 10', 'q-bstk-55': 'Package name: Gold', 'q-bfh-68': 'Book no: 104', 'q-bfh-71': 'Name: Mira', 'q-bpys-46': 'RollNo: 6', 'q-bpys-49': 'Item number: 102'}.items(): assert t in text(Q[i]['answer_html']), i
    assert not any('Output-Based tab' in q['answer_html'] or 'program comments' in q['answer_html'] for q in Q.values())
    # Words that belong to the printed book only; one form of assertion and reason; tables printed in one question can be used by Run.
    for q in Q.values():
        t = re.sub(r'\s+', ' ', text(q['question_html'] + ' ' + q['answer_html'])); assert not re.search(r'this book|see Section [A-H]|in Section [A-H]\b|Source PDF', t), (q['id'], 'book words'); assert not re.search(r'<strong>[AR]:</strong>', q['question_html']), q['id']
    for i, tables in references.D['own'].items():
        assert Q[i]['data'] == i
        for t in tables: assert all(str(v) in text(Q[i]['question_html']) for r in t['rows'] for v in r if v is not None), (i, t['name'])
    # Programs that gave a wrong result for some values.
    second = code(Q['class11-q7.16'])
    for L in ([45, 12, 78, 33, 90, 21], [90, 45, 12], [5, 9], [9, 5], [100, 99, 98], [1, 3, 2]): assert run(re.sub(r'^L = .*$', 'L = ' + str(L), second, flags=re.M))[0].split() == ['Largest', ':', str(max(L)), 'Second', 'largest', ':', str(sorted(L)[-2])], L
    assert run(code(Q['text-files-q64']) + '\nCOUNT_MILES()', {'POEM.TXT': 'ten miles to go\nshe smiles\nmiles and miles\n'})[0].strip().endswith('= 2')
    out, made = run(code(Q['text-files-q67']) + '\nCOPYLINES()', {'STORY.TXT': 'The end\nover there\nsee the dog\n'}); assert out.startswith('2 ') and made['NEW.TXT'] == 'The end\nsee the dog\n'
    assert 'every term 0 and' in Q['class11-q5.15']['answer_html'] and 'input(' in Q['stack-q38']['answer_html'] and 'seek(0, 2)' in Q['binary-csv-q38']['answer_html']
    assert Q['functions-q85']['answer_html'].count('aboveAvg(scores)') == 1 and Q['functions-q87']['answer_html'].count('countPass(students)') == 1
    program = code(Q['python-mysql-q44']); assert program.index('SELECT * FROM STUDENT') < program.index('UPDATE') and 'rowcount' not in program
    # The practice tables of the older pages give the printed results.
    js = (ROOT / 'assets/practice-data.js').read_text(encoding='utf-8'); d = json.loads(js[js.index('=') + 1:].strip().rstrip(';')); db = sqlite3.connect(':memory:'); db.executescript(d['staff'])
    assert db.execute('SELECT DName, SUM(Salary) FROM STAFF NATURAL JOIN DEPT GROUP BY DName ORDER BY DName').fetchall() == [('HR', 38000), ('IT', 108000), ('Sales', 136000)]
    assert set(d['files_of']['board']) == set(references.D['board_text'])
    print('PASS: tables and files of', sum('refs' in q for q in Q.values()), 'questions, kinds of question, sample outputs and corrected programs.')


if __name__ == '__main__': main()
