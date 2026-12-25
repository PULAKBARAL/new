"""Write assets/practice-data.js: the sample files and tables used by Python Lab, SQL Lab and the Run buttons.
The contents are the sample files and tables printed in the question books, so book programs give book outputs."""
from pathlib import Path
import base64, json, pickle, sqlite3
ROOT = Path(__file__).resolve().parents[1]
S = json.loads((ROOT / 'sources/practice_data.json').read_text(encoding='utf-8'))


def main():
    files = {n: {'b': base64.b64encode(t.encode()).decode()} for n, t in S['text'].items()}
    for name, records in S['pickle'].items():
        files[name] = {'b': base64.b64encode(b''.join(pickle.dumps(r) for r in records)).decode()}
    q = lambda v: 'NULL' if v is None else str(v) if isinstance(v, (int, float)) else "'" + v.replace("'", "''") + "'"
    def build(tables):
        sql = []
        for t in tables:
            cols = ', '.join(c + (' COLLATE NOCASE' if 'CHAR' in c.upper() else '') for c in t['columns'])
            sql.append(f"CREATE TABLE {t['name']} ({cols});")
            sql += [f"INSERT INTO {t['name']} VALUES ({', '.join(map(q, r))});" for r in t['rows']]
        sqlite3.connect(':memory:').executescript('\n'.join(sql))
        return '\n'.join(sql)
    schema = build(S['tables']); company = build(S['company'])  # company: the tables used in the SQL lesson
    # The older pages have their own tables and files. Some have the same names but other contents.
    sets = {'staff': build(S['staff']), 'items': build(S['items']), **{i: build(t) for i, t in S['own'].items()},  # own: tables printed inside one question
            # own_files: files that one question describes; Run of this question finds them
            'files_of': {'board': {n: {'b': base64.b64encode(t.encode()).decode()} for n, t in S['board_text'].items()},
                         **{i: {n: {'b': base64.b64encode(v.encode() if isinstance(v, str) else b''.join(pickle.dumps(r) for r in v)).decode()} for n, v in f.items()} for i, f in S['own_files'].items()}}}
    (ROOT / 'assets/practice-data.js').write_text('/* Built by tools/build_practice_data.py */\nwindow.SHData=' + json.dumps({'files': files, 'schema': schema, 'more': S['more'], 'company': company, **sets, 'tables': [t['name'] for t in S['tables']]}, ensure_ascii=False) + ';\n', encoding='utf-8')
    print('Practice files:', len(files), 'tables:', len(S['tables']))


if __name__ == '__main__': main()
