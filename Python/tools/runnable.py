"""Mark code blocks that cannot usefully be run on the site, so that they show no Run button:
unfinished fragments, blocks that use names defined elsewhere, and programs that need files or tables the site does not have."""
import ast, builtins, html, json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'sources/practice_data.json').read_text(encoding='utf-8'))
FILES = set(D['text']) | set(D['pickle']); TABLES = {t['name'].lower() for t in D['tables']}; COMPANY = {t['name'].lower() for t in D['company']}
SETS = {**{k: {t['name'].lower() for t in D[k]} for k in ('staff', 'items')}, **{k: {t['name'].lower() for t in v} for k, v in D['own'].items()}}; BOARD = set(D['board_text'])  # tables and files of the older pages
OWN = {k: set(v) for k, v in D['own_files'].items()}  # files that belong to one question
PRE = re.compile(r'<pre(?P<a>[^>]*)>(?P<b>.*?)</pre>', re.S)
SQL = re.compile(r'^\s*(?:--[^\n]*\n\s*)*(select|create|insert|update|delete|alter|drop|show|desc|describe|use)\b', re.I)


def undefined(tree):
    made, used = set(dir(builtins)) | {'__name__'}, set()
    for n in ast.walk(tree):
        if isinstance(n, ast.Name): (used if isinstance(n.ctx, ast.Load) else made).add(n.id)
        elif isinstance(n, (ast.FunctionDef, ast.ClassDef)): made.add(n.name)
        elif isinstance(n, ast.arg): made.add(n.arg)
        elif isinstance(n, ast.alias): made.add((n.asname or n.name).split('.')[0])
        elif isinstance(n, ast.ExceptHandler) and n.name: made.add(n.name)
    return used - made


def tables_ok(text, known):
    made = {t.lower() for t in re.findall(r'create\s+table\s+(?:if\s+not\s+exists\s+)?(\w+)', text, re.I)}
    used = {t.lower() for t in re.findall(r'\b(?:from|into|join|desc|describe|alter\s+table|drop\s+table)\s+(\w+)', text, re.I)} | {t.lower() for t in re.findall(r'^\s*update\s+(\w+)', text, re.I | re.M)}
    return used <= known | made


def can_run(text, legacy=False, lesson='', data=''):
    if '____' in text or not text.strip(): return False
    if SQL.match(text):
        if re.search(r'foreign\s+key', text, re.I): return False
        return tables_ok(text, COMPANY if lesson == 'sql' else SETS[data] if data in SETS else set() if legacy else TABLES)
    try: tree = ast.parse(text)
    except SyntaxError: return legacy == 'errors'
    if undefined(tree) and legacy != 'errors': return False
    if 'mysql' in text:
        if lesson: return False
        strings = ' '.join(n.value for n in ast.walk(tree) if isinstance(n, ast.Constant) and isinstance(n.value, str))
        return tables_ok(strings, SETS[data] if data in SETS else set() if legacy else TABLES)
    if 'module_name' in text: return False
    for m in re.finditer(r'open\(\s*[\'"]([^\'"]+)[\'"]\s*(?:,\s*[\'"](\w[b+]*)[\'"])?', text):
        name, mode = m[1], m[2] or 'r'
        if data == 'board' and name in BOARD or name in OWN.get(data, ()): continue
        if mode[0] == 'r' and (name not in FILES or (legacy and legacy != 'errors')) and not re.search(r'open\(\s*[\'"]' + re.escape(name) + r'[\'"]\s*,\s*[\'"][wa]', text[:m.start()]): return False
    # Names such as "marks.csv" passed to a function that opens them
    if any(isinstance(n, ast.Constant) and isinstance(n.value, str) and re.fullmatch(r'[\w-]+\.(txt|csv|dat)', n.value, re.I) and n.value not in FILES and n.value not in OWN.get(data, ()) and not (data == 'board' and n.value in BOARD) and not re.search(r'[\'"]' + re.escape(n.value) + r'[\'"]\s*,\s*[\'"][wa]', text) for n in ast.walk(tree)): return False
    return True


def mark(markup, legacy=False, lesson='', data=''):
    def one(m):
        if 'book-output' in m['a'] or 'language-text' in m['b'][:60]: return m[0]
        text = html.unescape(re.sub(r'<[^>]+>', '', re.sub(r'<br\s*/?>', '\n', m['b'])))
        if can_run(text, legacy, lesson, data): return '<pre data-set="' + data + '"' + m['a'] + '>' + m['b'] + '</pre>' if data else m[0]
        a = m['a']; a = re.sub(r'class="', 'class="no-run ', a, count=1) if 'class="' in a else a + ' class="no-run"'
        return '<pre' + a + '>' + m['b'] + '</pre>'
    return PRE.sub(one, markup)
