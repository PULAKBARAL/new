"""Check all 999 full papers and all 999 short tests: pattern, marks, choices, small topics and stored files. Standard library only."""
import collections, itertools, json, re
from pathlib import Path
import make_papers as M
ROOT = Path(__file__).resolve().parents[1]
split = lambda s: re.split(r'[/+^]', s)


def main():
    Q = M.load(); stored = json.loads((ROOT / 'sources/mock_papers.json').read_text(encoding='utf-8'))
    for kind, slots in (('full', M.FULL), ('short', M.SHORT)):
        papers = stored[kind]; assert len(papers) == M.NUM
        for number, paper in enumerate(papers, 1):
            where = (kind, number); every = [i for s in paper for i in split(s)]; assert len(paper) == len(slots), where
            assert len(set(every)) == len(every), (where, 'the same question twice'); assert not set(every) & M.SKIP, (where, 'a question that must not be used')
            topics = [M.TOPIC[i] for n, s in enumerate(paper) if slots[n][2][0] in ('one', 'or') or '^' in s and slots[n][0] == 5 for i in split(s) if i in M.TOPIC]; assert len(set(topics)) == len(topics), (where, 'two questions on one small topic', [t for t, c in collections.Counter(topics).items() if c > 1])
            for n, s in enumerate(paper):
                marks, unit, rule = slots[n]; at = (where, n + 1, s)
                for i in split(s): assert i in Q, (at, 'question missing'); assert not re.search(r'previous question|question above|Continuing from', M.references.plain(Q[i]['question_html'])), at
                if marks == 1: q = Q[s]; assert q['correct'] is not None and len(q['options']) > 1 and q['marks'] == 1, at; continue
                for side in s.split('/'):
                    main_part, _, last = side.partition('^'); parts = main_part.split('+')
                    if len(parts) == 1: assert Q[parts[0]]['marks'] == marks, (at, Q[parts[0]]['marks'])
                    elif marks == 5: assert [Q[i]['marks'] for i in parts] == [2, 3], at
                    else: assert len(parts) == marks == 4 and len({Q[i]['type'] for i in parts}) == 1, at
                choice = '/' in s or '^' in s or bool(re.search(r'\bOR\b', M.references.plain(Q[split(s)[0]]['question_html'])))
                if kind == 'full': assert choice or n + 1 not in (22, 24, 25, 27, 28, 29, 31, 32, 34, 37), (at, 'no choice')
        units = collections.Counter()
        for m, u, _ in slots: units[u] += m
        assert kind == 'short' or units == {'Programming': 40, 'Database': 20, 'Networks': 10}; assert sum(units.values()) == (70 if kind == 'full' else 20)
        same = [len(set(a) & set(b)) for a, b in itertools.combinations([[i for s in p for i in split(s)] for p in papers[:20]], 2)]
        assert sum(same) / len(same) < (4 if kind == 'full' else .5), 'papers 1 to 20 share too many questions'
        # The files that the page reads say the same as the source.
        cfg = json.loads(re.search(r'id="mock-config">(.*?)</script>', (ROOT / 'mock-test.html').read_text(encoding='utf-8'), re.S)[1].replace('<\\/', '</')); built = []
        for n in range(1, 11): built += json.loads((ROOT / f'assets/mock/{kind}-{n}.json').read_text(encoding='utf-8'))
        assert [[re.sub(r'\d+', lambda m: cfg['ids'][int(m[0])][0], s) for s in p] for p in built] == papers
        for i, c, t in cfg['ids']: assert cfg['chapters'][t][0] != 'board-pattern' and '"id":"' + i + '"' in chunk(cfg['chunks'][c]), i
        assert [(s['marks'], s['unit']) for s in cfg['papers'][kind]['slots']] == [(m, u) for m, u, _ in slots]
    print('PASS: 999 full papers and 999 short tests; questions shared by two of the papers 1 to 20:', round(sum(same) / len(same), 2), '(short)')


CHUNKS = {}
def chunk(f):
    if f not in CHUNKS: CHUNKS[f] = (ROOT / f).read_text(encoding='utf-8')
    return CHUNKS[f]


if __name__ == '__main__': main()
