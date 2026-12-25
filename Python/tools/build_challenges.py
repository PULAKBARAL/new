"""Run every solution, record its results as the expected ones and write assets/challenges-*.json."""
from pathlib import Path
import base64, contextlib, csv, io, json, os, pickle, runpy, tempfile
ROOT = Path(__file__).resolve().parents[1]


def write(files):
    for n, v in (files or {}).items():
        if isinstance(v, str): Path(n).write_text(v, encoding='utf-8')
        else: Path(n).write_bytes(b''.join(pickle.dumps(r) for r in v))


def records(name):
    out = []
    with open(name, 'rb') as f:
        while True:
            try: out.append(pickle.load(f))
            except EOFError: return out


def rows(name):
    with open(name, newline='') as f: return [r for r in csv.reader(f) if r]


def main():
    src = runpy.run_path(str(ROOT / 'sources/challenges_src.py'))
    data = json.loads((ROOT / 'assets/practice-data.js').read_text(encoding='utf-8').split('=', 1)[1].strip().rstrip(';'))
    home = os.getcwd(); out = []
    for c in src['P']:
        with tempfile.TemporaryDirectory() as d:
            os.chdir(d)
            for n, v in data['files'].items(): Path(n).write_bytes(base64.b64decode(v['b']))
            ns = {}; exec(c['solution'], ns); tests = []
            def one(call, strict):
                more = call if isinstance(call, dict) else {}; call = more.get('call', call); write(more.get('files')); mode = more.get('mode', c['mode'])
                extra = [more.get('note', ''), more.get('files', {}), more.get('label', '')] if more else []
                buf = io.StringIO()
                with contextlib.redirect_stdout(buf): value = eval(call, {**ns, 'records': records, 'rows': rows})
                if mode == 'print':
                    assert value is None and (buf.getvalue() or not strict), c['id']; return [call, buf.getvalue().rstrip(), 'print', *extra]
                assert (more or not buf.getvalue()) and value is not None, c['id']; return [call, repr(value), mode, *extra]
            tests = [one(x, True) for x in c['calls']]; more = [one(x, False) for x in c['more']]
            os.chdir(home)
        head = c['solution'].split('def ')[1].split(':')[0]
        start = (c['start'] or '') + 'def ' + head + ':\n    '
        out.append({k: c[k] for k in ('id', 'title', 'topic', 'level', 'task', 'solution')} | {'tests': tests, 'more': more, 'start': start})
    dump = lambda name, v: (ROOT / 'assets' / name).write_text(json.dumps(v, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    dump('challenges-python.json', out); dump('challenges-sql.json', src['S'])
    ids = [c['id'] for c in out + src['S']]; assert len(ids) == len(set(ids))
    print('Challenges:', len(out), 'Python,', len(src['S']), 'SQL')


if __name__ == '__main__': main()
