"""Choose the questions of the 999 full papers and the 999 short tests and write them to sources/mock_papers.json.

Run this only when you want NEW papers:  python Python/tools/make_papers.py --write
The normal build never runs it, so "paper 25" stays the same paper for every class. build_pages.py copies the
stored papers to assets/mock and check_mock.py checks them.

How a slot is written:  12        one question
                        12/40     (A) OR (B)
                        3+4+5+6   parts (i) to (iv) of one question
                        12^51     question 12, with 51 as the choice in place of its last part"""
import collections, json, random, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from check_answers import load
import references
from outside_syllabus import ids, OUTSIDE
NUM = 999


# Not used in papers: topics outside the syllabus, and the lists below. These questions stay on the chapter pages.
DOUBTFUL = ids('sql-q16 21 q-bpys-31 binary-csv-q164 text-files-q69 20')
SAME = ids('binary-csv-q176 177 178 class11-q12.10 class11-q12.11 text-files-q80 stack-q44')  # the same question is in another chapter
UNFIT = ids('binary-csv-q12 14 32 162-163 167 168-172 q-bstk-54 q-bfn-69-70 functions-q37 69 text-files-q14 q-bfh-42 q-review-6 12 13 20')  # too long for the marks, or depends on other text
SKIP = OUTSIDE | set(DOUBTFUL) | set(SAME) | set(UNFIT)

# Small topics. One paper never has two questions on the same small topic.
TOPIC = {}
for name, text in {
    'list change': 'x11-lists-1 2 3 7', 'one list, two names': 'x11-lists-4 q-review-19', 'sort': 'x11-lists-5 q-review-20', 'slice': 'x11-lists-6 x11-string-1 2', 'nested list': 'x11-lists-8', 'for range': 'x11-flow-o-1 5', 'while': 'x11-flow-o-2',
    'break': 'x11-flow-o-3 4 class11-q5.9', 'if': 'x11-flow-o-6', 'split': 'q-review-8 x11-string-3 9 class11-q12.2 q-review-12', 'string methods': 'x11-string-4 5 6 board-pattern-q11 functions-q102', 'string repeat': 'x11-string-7', 'immutable': 'x11-string-8 x11-tuples-4 6 class11-q12.3 q-review-13 class11-q6.1 q-review-11 q-review-18 class11-q8.1',
    'tuple join': 'x11-tuples-1 class11-q12.4', 'type': 'x11-tuples-2 x11-gettin-3', 'tuple values': 'x11-tuples-3 class11-q8.7', 'tuple methods': 'x11-tuples-5', 'dict change': 'x11-dictio-1 4 6', 'dict get': 'x11-dictio-3 class11-q12.6', 'dict in': 'x11-dictio-2', 'dict key': 'x11-dictio-5 q-review-15 class11-q9.1',
    'precedence': 'x11-gettin-1 2 class11-q4.11 q-review-5', 'logic': 'x11-gettin-4 class11-q4.10', 'bool': 'x11-gettin-5', 'identifier': 'x11-gettin-6', 'print sep': 'x11-gettin-7', 'int()': 'x11-gettin-8 q-review-4 6', 'negative //': 'q-review-1 class11-q12.8', 'math': 'x11-introd-1 2 functions-q97 q-bfn-11 45 58',
    'statistics': 'x11-introd-3 functions-q18', 'random': 'x11-introd-4 5 class11-q12.5 functions-q93 47 q-bfn-10 59 60 q-review-22', 'import': 'x11-introd-6 functions-q3 23 34 25 40 q-bfn-35', 'round': 'functions-q96', 'index': 'class11-q6.2',
    'def': 'functions-q1 24 39 q-bfn-1 36', 'no return': 'functions-q2 11 21 33 38 53 q-bfn-2 40', 'default': 'functions-q4 5 12 13 95 19 28 35 59 63 101 q-bfn-3 4 13 14 31 41 q-review-25', 'return two': 'functions-q6 9 99 64 q-bfn-5 32',
    'scope': 'functions-q7 8 14 88 89 94 20 100 29 30 36 90 62 q-bfn-6 7 8 33 38 46 53 q-review-27', 'argument': 'functions-q10 26 q-bfn-37', 'calls': 'functions-q15', 'order of lines': 'functions-q16 98 32 q-bfn-12', 'list passed': 'functions-q22 q-bfn-9 34 50',
    'finally': 'exceptions-q1 28 q-bex-3 30 38', 'divide by zero': 'exceptions-q2 14 q-bex-29 35 37', 'ValueError': 'exceptions-q3 18 30 q-bex-1 31 q-review-29 32', 'TypeError': 'exceptions-q4 q-bex-10', 'IndexError': 'exceptions-q5 q-bex-2 40 q-review-34', 'NameError': 'exceptions-q6', 'no file': 'exceptions-q7 q-bex-11 text-files-q4 21',
    'KeyError': 'exceptions-q8 q-bex-9', 'except': 'exceptions-q10 16 17 q-bex-33 34 36', 'end of binary file': 'exceptions-q11 26 q-bex-12 binary-csv-q3 17', 'syntax error': 'exceptions-q13 15 27 q-bex-8 32', 'try trace': 'exceptions-q53 q-bex-5', 'exception': 'exceptions-q20-22',
    'file mode': 'text-files-q1 5 9 16 37 38 27 q-bfh-1 2 15 36 q-review-36 binary-csv-q4 5 13 18 21 24 29 36 37 91 102 119 q-bfh-8', 'file pointer': 'text-files-q2 10 13 28 19 79 q-bfh-5 14 binary-csv-q10 11 19 38 181', 'read lines': 'text-files-q3 15 17 33 41 q-bfh-3 4 37 40', 'write lines': 'text-files-q6 7 36', 'with': 'text-files-q8 18 40 31 q-bfh-12 41',
    'path': 'text-files-q84 30 q-bfh-13', 'text or binary': 'text-files-q20 22 23 34 binary-csv-q8 16 20 28 34', 'pickle': 'binary-csv-q1 2 7 9 15 35 39 30 31 33 q-bfh-7 39 6 board-pattern-q19', 'csv file': 'binary-csv-q83 84 88 89 100 104 116 120 109', 'csv rows': 'binary-csv-q85 90 92 93 94 99 101 118 121 107 q-bfh-10 38 q-review-39', 'csv write': 'binary-csv-q86 96 113 117 csv-q72 q-bfh-9',
    'newline': 'binary-csv-q87 95 98 105 q-bfh-11', 'comma in value': 'binary-csv-q97 103 114', 'stack': 'stack-q1 13 q-bstk-1 7 29 stack-q19', 'push pop': 'stack-q2 3 6 14 18 q-bstk-2 3 9 12 31 q-review-43', 'empty stack': 'stack-q4 15 q-bstk-5 6 30', 'peek': 'stack-q5', 'stack trace': 'q-bstk-4 8 10 32 q-review-46',
    'history': 'networks-q1 q-bnet-1', 'modem': 'networks-q2 q-bnet-16', 'connector': 'networks-q3 59 q-bnet-17 networks-q74', 'repeater': 'networks-q4 23 q-bnet-6 36', 'gateway': 'q-bnet-42 networks-q5 42 q-bnet-8 27', 'kind of network': 'networks-q6 72 39 43 q-bnet-10 23 34', 'topology': 'networks-q7 19 38 44 q-bnet-9 47 24 30',
    'e-mail': 'networks-q8 20 46 69 q-bnet-11 44 21', 'remote login': 'networks-q9 73 37 q-bnet-35', 'voice': 'networks-q10 q-bnet-22', 'speed': 'networks-q11 51 q-bnet-3', 'optical fibre': 'networks-q12 66 18 q-bnet-4 28 38', 'IP address': 'networks-q13 32 q-bnet-15', 'HTML and XML': 'networks-q14 22 45 q-bnet-14 31', 'URL': 'networks-q15 34 57 q-bnet-13 48',
    'wireless': 'networks-q16 25 49 q-bnet-5 45 29', 'MAC address': 'networks-q67 33 q-bnet-46 19', 'switching': 'networks-q68 21 40 q-bnet-2 40 43 18', 'switch': 'networks-q17 41 36 q-bnet-7 37 26', 'HTTPS': 'networks-q24 47 q-bnet-12 49 39', 'expand': 'networks-q26-29', 'protocol': 'networks-q31 q-bnet-33', 'web': 'networks-q48 50 35 q-bnet-41 25 32', 'communication': 'networks-q30',
    'describe': 'sql-q1 30 34', 'degree': 'sql-q2 81 90 24 35 q-bsql-2 27', 'keys': 'sql-q3 12 78 20 22 26 27 37 q-bsql-3 31 34 16 23 28', 'DDL': 'sql-q4 36 q-bsql-4 29', 'LIKE': 'sql-q5 23 q-bsql-7 45 19', 'HAVING': 'sql-q6 18 38 58 q-bsql-6 33 38 25', 'counting': 'sql-q7 14 17 41 q-bsql-5 10 32 24', 'ORDER BY': 'sql-q8 59 q-bsql-39 18',
    'NULL': 'sql-q9 83 32 57 q-bsql-14 37', 'two tables': 'sql-q10 42 q-bsql-8 12 35 42 21', 'remove': 'sql-q11 19 40 61 q-bsql-46 26', 'data type': 'sql-q13 39 63', 'DISTINCT': 'sql-q15 q-bsql-9 30', 'terms': 'sql-q80 25 28 q-bsql-1 15', 'BETWEEN': 'sql-q79 q-bsql-11 40', 'ALTER': 'sql-q82 43 87 q-bsql-13', 'constraint': 'sql-q31 84 q-bsql-17', 'OR in WHERE': 'sql-q62 q-bsql-41',
    'UPDATE': 'sql-q60 q-bsql-44 36', 'INSERT': 'q-bsql-43', 'connect': 'python-mysql-q1 2 8 10 q-bpys-1 9', 'cursor': 'python-mysql-q3 14 q-bpys-2 33', 'commit': 'python-mysql-q4 11 15 q-bpys-6 29', 'fetch': 'python-mysql-q5 6 12 q-bpys-3 11 4 30', 'rowcount': 'python-mysql-q7 13 q-bpys-12 32',
    # Programs that are almost the same
    'even and odd': 'functions-q65 75 109 stack-q28 stack-q24', 'vowels': 'functions-q73 92 board-pattern-q16 stack-q31 q-bstk-56', 'largest and smallest': 'functions-q74 108 q-bfn-63 q-review-28', 'palindrome': 'functions-q76 q-bfn-65 q-bstk-52', 'capital letters': 'functions-q81 107 q-bfn-61', 'long words': 'functions-q67 91 q-bfn-66 board-pattern-q15 stack-q32 text-files-q62', 'interest': 'functions-q79 q-bfn-62', 'names from a dictionary': 'functions-q66 112 q-bfn-68 stack-q29 33 46 q-bstk-51', 'divisible by 5': 'stack-q27 q-bstk-50', 'costly items': 'stack-q30 35 44 board-pattern-q22 q-bstk-53',
    'count words in a file': 'text-files-q57 66 q-bfh-65', 'count letters in a file': 'text-files-q58 q-bfh-73', 'lines by first letter': 'text-files-q59 60 81 q-bfh-64', 'one word in a file': 'text-files-q61 64 70', 'long lines': 'text-files-q63 65 board-pattern-q18', 'copy lines': 'text-files-q67 68 q-bfh-66', 'words of a file': 'q-bfh-67', 'placeholder': 'python-mysql-q9 q-bpys-7',
}.items():
    for i in ids(text): assert i not in TOPIC, i; TOPIC[i] = name

P = {k: ids(v) for k, v in {
    'loops and lists': 'x11-lists-1-5 7 8 x11-flow-o-1-6', 'strings': 'x11-string-3-7 9 q-review-8 class11-q12.2', 'can change or not': 'x11-string-8 x11-tuples-4 6 class11-q12.3 x11-dictio-5 q-review-15 x11-gettin-6 x11-lists-4', 'tuples and lists': 'x11-tuples-1-3 5 class11-q12.4 x11-lists-1 2 3 7 8', 'random': 'x11-introd-4 5 class11-q12.5 functions-q93 q-bfn-10 q-review-22',
    'dictionaries': 'x11-dictio-1-4 6 class11-q12.6', 'operators': 'x11-gettin-1 2 4 5 7 x11-flow-o-1-6', 'numbers': 'x11-gettin-3 8 q-review-1 class11-q12.8 x11-introd-1 2 3 functions-q96 97 q-bfn-11', 'slices and strings': 'x11-string-1 2 x11-lists-6 x11-string-4-7 9 x11-lists-8',
    'functions': 'functions-q1 2 4-16 88 89 94 95 98 q-bfn-1-9 12-14', 'exceptions': 'exceptions-q1-8 10 11 13 53 q-bex-1-3 5 8-12 q-review-29',
    'files': 'text-files-q1-10 13 15 84 q-bfh-1-15 q-review-36 binary-csv-q1-5 7-11 13 15 83-97 csv-q72', 'stack': 'stack-q1-6 q-bstk-1-10 12 q-review-43',
    'media and networks': 'networks-q1 3 6 7 11 12 16 66 72 q-bnet-1 3 4 5 9 10', 'devices and addresses': 'networks-q2 4 5 13 67 3 q-bnet-6 7 8 15', 'switching and protocols': 'networks-q8 9 10 14 15 68 q-bnet-2 11-14',
    'tables and keys': 'sql-q2 3 12 13 78 80 81 90 q-bsql-1-3', 'SELECT': 'sql-q5-10 14 15 79 q-bsql-5-12 14', 'SQL commands': 'sql-q1 4 11 82 q-bsql-4 13', 'Python and MySQL': 'python-mysql-q1-10 q-bpys-1 2 3 4 6 7 9 11 12',
    'AR Python': 'binary-csv-q16-21 98-103 181 q-bfh-36-41 board-pattern-q19 q-review-39 exceptions-q14-18 q-bex-29-33 q-review-32 functions-q19-23 99 100 q-bfn-31-36 q-review-25 4 11 18 q-bstk-29-32 q-review-46 text-files-q16-21', 'AR database': 'sql-q17-20 22 23 83 q-bsql-31-36 python-mysql-q11-15 q-bpys-29 30 32 33',
    'functions 2': 'functions-q24-26 28-30 32-36 38-40 90', 'files 2': 'text-files-q22 23 27 28 30 33 34 36-38 40 41 79 binary-csv-q28 29 33-39 104 105 116-120 exceptions-q20-22 26-28 30', 'find errors': 'functions-q58-64 107 108 q-bfn-37-46 q-review-27 exceptions-q41-43 q-bex-34-38 40 41 q-review-34 text-files-q50 51 53 q-bfh-46-48 51 binary-csv-q51-53 57 58 q-bfh-43 44 binary-csv-q132 133 135 137 138 q-bfh-45 49 50 q-review-41 board-pattern-q10',
    'write function 2': 'functions-q65 68 70 71 73 74 76 78', 'strings and lists 2': 'class11-q4.10 4.11 class11-q5.9 class11-q6.1 class11-q6.2 class11-q8.1 8.7 class11-q9.1 q-review-12 13 19 20 5 6', 'trace 2': 'functions-q41-46 48-55 103-106 q-bfn-48-58 class11-q12.12 exceptions-q31 35 37-40 54 q-bex-42-45 49-51 q-review-33',
    'SQL errors 2': 'sql-q57-63 q-bsql-37-46', 'SQL ideas 2': 'sql-q24-28 31 32 36-43', 'network facts 2': 'networks-q26-29 31-34 38 57 59 q-bnet-42-49', 'network differences 2': 'networks-q40-51',
    'text file 3': 'text-files-q57-68 70 81 q-bfh-64-67 73', 'stack 3': 'stack-q27-37 45 46 q-bstk-50-53 55-57 q-review-49 board-pattern-q22', 'write function 3': 'functions-q66 67 72 75 77 79-81 111-113 q-bfn-61-68 q-review-28',
    'CSV 4': 'csv-q71 board-pattern-q21 binary-csv-q179 157 159 167', 'Python and MySQL 4': 'python-mysql-q42 44 46-51', 'network case 5': 'networks-q60-65 q-bnet-50 51', 'network part': 'networks-q30 35-37 39 q-bnet-16-19 21-25',
}.items()}
OR2 = {'functions 2': ids('functions-q101'), 'write function 2': ids('functions-q91 109 board-pattern-q15'), 'strings and lists 2': ids('functions-q102 board-pattern-q11'), 'SQL 2': ids('sql-q84 87'), 'network 2': ids('networks-q69 73'), 'text file 3': ids('text-files-q82 board-pattern-q18'), 'write function 3': ids('functions-q92 110 board-pattern-q16'), 'network case 5': ids('networks-q70 71')}
STAFF1, STAFF2 = ids('q-bsql-58-62 64 65 66 69'), ids('q-bsql-63 67 68'); OUT = {'STAFF': ids('q-bsql-47-50 53-57'), 'STUDENT': ids('sql-q44-49 55')}
BIN2, BIN3 = ids('binary-csv-q60 62 69 73'), ids('binary-csv-q61 63-68')

A = lambda *pools: ('one', [i for p in pools for i in P[p]])
PAIR = lambda a, b=None, ready=(): ('or', P[a], P[b or a], list(ready))
FULL = [(1, 'Programming', A('loops and lists')), (1, 'Programming', A('strings')), (1, 'Programming', A('can change or not')), (1, 'Database', A('tables and keys')), (1, 'Programming', A('tuples and lists')), (1, 'Programming', A('random')), (1, 'Programming', A('dictionaries')), (1, 'Networks', A('media and networks')),
        (1, 'Database', A('SELECT')), (1, 'Programming', A('operators')), (1, 'Programming', A('numbers')), (1, 'Networks', A('devices and addresses')), (1, 'Database', A('tables and keys', 'SELECT')), (1, 'Programming', A('exceptions')), (1, 'Database', A('tables and keys')), (1, 'Programming', A('functions')), (1, 'Networks', A('switching and protocols')), (1, 'Programming', A('slices and strings')),
        (1, 'Database', A('SQL commands', 'Python and MySQL')), (1, 'Programming', A('AR Python')), (1, 'Database', A('AR database')),
        (2, 'Programming', PAIR('functions 2', 'files 2', OR2['functions 2'])), (2, 'Programming', A('find errors')), (2, 'Programming', PAIR('write function 2', None, OR2['write function 2'])), (2, 'Programming', PAIR('strings and lists 2', None, OR2['strings and lists 2'])), (2, 'Programming', A('trace 2')), (2, 'Database', PAIR('SQL errors 2', 'SQL ideas 2', OR2['SQL 2'])), (2, 'Networks', PAIR('network facts 2', 'network differences 2', OR2['network 2'])),
        (3, 'Programming', PAIR('text file 3', None, OR2['text file 3'])), (3, 'Programming', A('stack 3')), (3, 'Programming', PAIR('write function 3', None, OR2['write function 3'])),
        (4, 'Database', ('sql one table',)), (4, 'Programming', A('CSV 4')), (4, 'Database', ('sql two tables',)), (4, 'Database', A('Python and MySQL 4')), (5, 'Programming', ('binary',)), (5, 'Networks', ('network case',))]
REV = ['loops and lists', 'strings', 'can change or not', 'tuples and lists', 'random', 'dictionaries', 'operators', 'numbers', 'slices and strings']
SHORT = [(1, 'Programming', A(*REV)), (1, 'Programming', A('functions')), (1, 'Programming', A('exceptions')), (1, 'Programming', A('files')), (1, 'Programming', A('stack')), (1, 'Networks', A('media and networks', 'devices and addresses', 'switching and protocols')), (1, 'Database', A('tables and keys', 'SELECT', 'SQL commands')), (1, 'Programming', A('AR Python')),
         (2, 'Programming', A('find errors')), (2, 'Programming', A('trace 2')), (2, 'Database', A('SQL errors 2', 'SQL ideas 2')), (3, 'Programming', A('text file 3')), (3, 'Programming', A('stack 3'))]
HARD = set(ids('q-review-1 class11-q12.8 12.5 functions-q93 98 x11-flow-o-5 x11-gettin-2 x11-lists-4 x11-tuples-6 exceptions-q53 functions-q88 94 sql-q81 90 q-bstk-8 binary-csv-q15 97 text-files-q15 functions-q43 45 46 52 103-105 q-bfn-51 57 class11-q12.12 q-bstk-45 48 q-bfn-54 stack-q36 37 q-bstk-52 57 text-files-q65 66 70 functions-q92 110 113 q-bfn-67 68 board-pattern-q16 python-mysql-q46 47 51 binary-csv-q66-68 157 167 180'))


def difficulty(q):
    """1 easy (remember one fact), 2 medium, 3 hard (several steps, or a common trap)."""
    if q['id'] in HARD: return 3
    text = q['question_html']
    if q['marks'] == 1: return 2 if '<pre' in text or 'print(' in text or q['type'] == 'assertion-reason' else 1
    if q['type'] in ('very-short', 'distinguish'): return 1
    return 2


class Maker:
    def __init__(self, Q, seed): self.Q, self.rng, self.used, self.last, self.turn = Q, random.Random(seed), collections.Counter(), {}, 0

    def pick(self, pool, paper, topics, ban=()):
        ok = [i for i in dict.fromkeys(pool) if i not in paper and i not in ban and TOPIC.get(i) not in topics]
        if not ok: raise LookupError('no question left')
        # The questions that were used least; of these, one of the half that was not used for the longest time.
        # So all questions come equally often, and papers with neighbouring numbers share very little.
        low = min(self.used[i] for i in ok); ok = [i for i in ok if self.used[i] == low]
        ok.sort(key=lambda i: (self.last.get(i, 0), self.rng.random())); i = self.rng.choice(ok[:max(1, (len(ok) + 1) // 2)])
        paper.append(i); topics.add(TOPIC.get(i, i)); return i

    def some(self, pool, n, paper):
        out = []
        for _ in range(n): out.append(self.pick(pool, paper, set()))
        return sorted(out, key=lambda i: (len(i), i))

    def slot(self, kind, paper, topics):
        if kind[0] == 'one': return self.pick(kind[1], paper, topics)
        if kind[0] == 'or':
            a, b, ready = kind[1:]; ready = [i for i in ready if TOPIC.get(i) not in topics]; share = len(ready) / (len(ready) + min(len(a), len(b)))
            if ready and self.rng.random() < share: return self.pick(ready, paper, topics)
            x = self.pick(a, paper, topics); names = {r.split(':')[1].lower(): r for r in self.Q[x].get('refs', [])}
            # (A) and (B) never use two different files or tables with the same name.
            clash = [i for i in b if any(names.get(r.split(':')[1].lower(), r) != r for r in self.Q[i].get('refs', []))]; return x + '/' + self.pick(b, paper, topics, clash)
        if kind[0] == 'sql one table':
            form = self.pick(['STAFF', 'STUDENT', 'PATIENT', 'SALES', 'CLUB', 'CHANGE'], paper, set()); paper.remove(form); self.used[form] += 1
            if form == 'CLUB': return self.pick(['sql-q85'], paper, set())
            if form == 'STAFF': return '+'.join(self.some(STAFF1, 4, paper)) + '/' + '+'.join(self.some(OUT['STAFF'], 4, paper))
            if form in ('STUDENT', 'CHANGE'): return self.pick(['sql-q64' if form == 'STUDENT' else 'sql-q69'], paper, set()) + '/' + '+'.join(self.some(OUT['STUDENT'], 4, paper))
            one = self.pick(['sql-q75' if form == 'PATIENT' else 'sql-q77'], paper, set())
            return one + '/' + (self.pick(['sql-q89'], paper, set()) if self.rng.random() < .4 else '+'.join(self.some(OUT[self.rng.choice(['STAFF', 'STUDENT'])], 4, paper)))
        if kind[0] == 'sql two tables':
            staff = any(i in STAFF1 or i in OUT['STAFF'] for i in paper)
            form = self.pick(['sql-q65', 'sql-q66', 'sql-q86', 'sql-q88'] + ([] if staff else ['staff']), paper, set())
            if form == 'staff':
                paper.remove('staff'); joins = STAFF2[:]; self.rng.shuffle(joins); parts = self.some(STAFF1, 2, paper) + joins; paper += joins; self.used['staff'] += 1
                return '+'.join(parts[:4]) + '^' + parts[4]
            return form + {'sql-q65': '^sql-q51', 'sql-q66': '^sql-q52'}.get(form, '')
        if kind[0] == 'binary':
            whole = ['board-pattern-q20', 'binary-csv-q180', 'binary-csv-q75', 'binary-csv-q76']
            if self.rng.random() < .3: return self.pick(whole, paper, set())
            return self.pick(BIN2, paper, set()) + '+' + self.pick(BIN3, paper, set())
        if kind[0] == 'network case':
            if self.rng.random() < .2: return self.pick(OR2['network case 5'], paper, set())
            return self.pick(P['network case 5'], paper, set()) + '^' + self.pick(P['network part'], paper, topics)

    def paper(self, slots):
        best = None; start = self.used.copy(); self.turn += 1
        for _ in range(12):
            keep = self.used.copy(); chosen, topics, out = [], set(), [None] * len(slots)
            # Small groups first, so that they are not left without a free topic.
            order = sorted(range(len(slots)), key=lambda n: (slots[n][2][0] not in ('sql one table', 'binary'), slots[n][2][0] != 'sql two tables', len(slots[n][2][1]) if len(slots[n][2]) > 1 else 99))
            try:
                for n in order:
                    out[n] = self.slot(slots[n][2], chosen, topics); self.used.update(re.split(r'[/+^]', out[n]))
            except LookupError: self.used = keep; continue
            level = sum(slots[n][0] * max(difficulty(self.Q[i]) for i in re.split(r'[/+^]', out[n])) for n in range(len(slots))) / sum(s[0] for s in slots)
            if best is None or abs(level - 1.95) < best[0]: best = (abs(level - 1.95), out, self.used)
            self.used = keep
            if best[0] < .03: break
        self.used = best[2]
        for i in self.used - start: self.last[i] = self.turn
        return best[1]


def make():
    Q = load(); out = {}
    for pools in list(P.values()) + list(OR2.values()): pools[:] = [i for i in pools if i not in SKIP]
    for name, pool in P.items():
        for i in pool: assert i in Q, (name, i)
    for kind, slots, seed in (('full', FULL, 37), ('short', SHORT, 13)):
        for s in slots:
            if s[2][0] == 'one': s[2][1][:] = [i for i in s[2][1] if i not in SKIP]
        m = Maker(Q, seed); out[kind] = [m.paper(slots) for _ in range(NUM)]
    return out


# How the marking scheme of the CBSE sample paper 2026-27 divides the marks of the same question, in simple words.
# https://cbseacademic.nic.in/web_material/SQP/ClassXII_2026_27/ComputerScience-MS.pdf
SCHEME = {23: 'the same share of the marks for each mistake that is found and corrected.',
          24: '½ mark for the def line, 1 mark for the logic, ½ mark for printing or returning the result.',
          29: '½ mark for the def line, ½ mark for opening the file, 1½ marks for reading the file and for the logic, ½ mark for the result.',
          30: '1½ marks for the push function and 1½ marks for the pop function.',
          31: '½ mark for the def line, 2 marks for the logic, ½ mark for printing or returning the result.',
          33: 'function that writes: ½ mark each for the input, for opening the file to append, for the writer object and for writerow(). Function that reads: ½ mark each for opening the file, for the reader object, for changing text to a number and for showing the result.',
          35: '½ mark each for the import, the connection, the cursor and closing the connection; 1 mark for the SQL command; 1 mark for execute(), with commit() when the program changes the table.',
          36: 'function that writes: ½ mark each for the def line, for opening the file, for the input and for dump(). Function that reads: ½ mark for the def line, ½ mark for opening the file, 1 mark for the loop with load() and try-except, 1 mark for the condition and the result.'}
SHORT_SCHEME = {9: 23, 12: 29, 13: 30}  # question of the short test: the same kind of question in the full paper


def slots_of(kind):
    marks = {1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E'}
    out = []
    for n, (m, u, _) in enumerate(FULL if kind == 'full' else SHORT, 1):
        out.append({'section': marks[m], 'marks': m, 'unit': u}); k = n if kind == 'full' else SHORT_SCHEME.get(n)
        if k in SCHEME: out[-1]['scheme'] = [k, SCHEME[k]]
    return out


if __name__ == '__main__':
    papers = make()
    if '--write' in sys.argv:
        (ROOT / 'sources/mock_papers.json').write_text('{\n' + ',\n'.join(json.dumps(k) + ': [\n' + ',\n'.join(json.dumps(p) for p in v) + ']' for k, v in papers.items()) + '\n}\n', encoding='utf-8'); print('Written: sources/mock_papers.json')
    else: print('Nothing written. Add --write to replace the stored papers. Every paper number then gives other questions.')
