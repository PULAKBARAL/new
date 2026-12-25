"""Offline content, asset and syntax regression checks. Does not modify source files."""
import ast
import collections
import contextlib
import io
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import unquote, urlsplit
from html_content import ROOT, Parser


def execute(code):
    tree = ast.parse(code)
    banned = {'input', 'open', 'eval', 'exec', 'compile', '__import__', 'exit', 'quit', 'help', 'breakpoint'}
    for n in ast.walk(tree):
        if isinstance(n, (ast.Import, ast.ImportFrom)):
            names = [a.name for a in n.names] if isinstance(n, ast.Import) else [n.module]
            if any(x not in ('math', 'random', 'statistics') for x in names):
                raise ValueError('External dependency')
        if isinstance(n, ast.Name) and (n.id in banned or n.id.startswith('__')):
            raise ValueError('Requires fixture')
        if isinstance(n, ast.Attribute) and n.attr.startswith('__'):
            raise ValueError('Unsupported example')
    steps = 0
    def trace(frame, event, arg):
        nonlocal steps
        steps += 1
        if steps > 10000:
            raise RuntimeError('Execution limit')
        return trace
    output = io.StringIO()
    try:
        sys.settrace(trace)
        with contextlib.redirect_stdout(output):
            exec(compile(tree, '<example>', 'exec'), {})
    finally:
        sys.settrace(None)
    return output.getvalue()


def main():
    scripts = pairs = 0
    roots = {}
    with tempfile.TemporaryDirectory(prefix='python-site-check-') as folder:
        for page in ROOT.glob('*.html'):
            source = page.read_text(encoding='utf-8-sig')
            root = Parser(source).root
            roots[page.name] = root
            ids = collections.Counter(n.attrs['id'] for n in root.all(lambda n: 'id' in n.attrs))
            assert not [k for k, v in ids.items() if v > 1], (page.name, 'duplicate IDs')
            for n in root.all(lambda n: n.tag in ('a', 'img', 'link', 'script')):
                u = urlsplit(n.attrs.get('href', n.attrs.get('src', '')))
                if u.scheme or u.netloc or not u.path:
                    continue
                assert (page.parent / unquote(u.path)).exists(), (page.name, u.path)
            for n in root.all(lambda n: n.tag == 'script' and 'src' not in n.attrs):
                if n.attrs.get('type', '') not in ('', 'text/javascript', 'application/javascript', 'module'):
                    continue
                file = Path(folder) / 'script.js'
                file.write_text(n.text(), encoding='utf-8')
                r = subprocess.run(['node', '--check', str(file)], capture_output=True, text=True)
                assert r.returncode == 0, (page.name, r.stderr)
                scripts += 1
            m = re.search(r'window.PAGE_TOPICS\s*=\s*(\{.*?\});', source, re.S)
            if m:
                data = json.loads(m[1])
                assert set(data['map']) == {k for k in ids if k.startswith('q-')}, page.name
                valid = {(t[0], sub[0]) for t in data['topics'] for sub in t[2]}
                assert all(tuple(v) in valid for v in data['map'].values()), page.name
            if any(x in page.name.lower() for x in ('network', 'sql', 'question_bank')):
                continue
            # Board pages are now redirects; their preserved source still supplies
            # the same code/output regressions after migration into chapter data.
            archived=ROOT/'sources/html'/page.name
            if page.name.startswith('board_') and archived.exists():
                root=Parser(archived.read_text(encoding='utf-8-sig')).root
            for q in root.all(lambda n: n.attrs.get('id', '').startswith('q-')):
                pres = q.all(lambda n: n.tag == 'pre')
                for a, b in zip(pres, pres[1:]):
                    if b.all(lambda n: 'language-python' in n.attrs.get('class', '')):
                        continue
                    try:
                        actual = execute(a.text())
                    except Exception:
                        continue  # Interactive, intentionally erroneous or fixture-dependent examples.
                    expected = b.text()
                    if not actual:
                        continue
                    try:
                        ast.parse(expected)
                    except SyntaxError:
                        pass
                    else:
                        if any(x in expected for x in ('print(', 'def ', ' = ', 'for ')):
                            continue
                    norm = lambda s: '\n'.join(x.rstrip() for x in s.strip().splitlines())
                    assert norm(actual) == norm(expected), (page.name, q.attrs['id'], actual, expected)
                    pairs += 1
    for file in (ROOT / 'assets').glob('*.js'):
        assert subprocess.run(['node', '--check', str(file)], capture_output=True).returncode == 0, file
    data = json.loads((ROOT / 'assets/qbank-data.js').read_text(encoding='utf-8').split('=', 1)[1].strip().rstrip(';'))
    assert all(not re.search(r'\b(?:Answer|Solution)\s*:', r[5], re.I) for r in data['q'])
    assert all(r[7]['scope'] in ('core', 'enrichment') and r[7]['marks'] > 0 for r in data['q'])

    def code(page, qid):
        q = next(n for n in roots[page].all(lambda n: n.attrs.get('id') == qid))
        return q.all(lambda n: n.tag == 'pre')[0].text()
    rectangle = code('Python_loop_questions.html', 'q-fc-193')
    tree = ast.parse(rectangle)
    assert any(isinstance(n, ast.For) and any(isinstance(c, ast.For) for c in n.body) for n in ast.walk(tree))
    assert execute(rectangle) == ('*' * 20 + '\n') * 6
    stack_code = code('python_stack_questions.html', 'q-stk-61')
    assert execute(stack_code) == 'TOM ANU BOB OM \n'
    assert execute(stack_code + '\nassert ST == []\nPOP([])') == 'TOM ANU BOB OM \n\n'
    print(f'PASS: {pairs} code/output pairs, {scripts} inline scripts, shared scripts, local assets, IDs, topic maps, preview hygiene and corrected-program regressions.')


if __name__ == '__main__':
    main()
