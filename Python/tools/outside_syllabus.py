"""Questions on topics that the CBSE syllabus 2026-27 for Classes 11 and 12 does not name. They stay on the site with a short
note, and the mock papers never use them."""
import re


def ids(text):
    """'sql-q1 3 5-7' -> sql-q1, sql-q3, sql-q5, sql-q6, sql-q7"""
    out, head = [], ''
    for w in text.split():
        m = re.fullmatch(r'(.*?)([\d.]+)(?:-(\d+))?', w); head = m[1] or head
        out += [head + str(n) for n in range(int(m[2]), int(m[3]) + 1)] if m[3] else [head + m[2]]
    return out


NOT_IN_SYLLABUS = {'else, raise, assert and own exceptions are not named in the syllabus': ids('exceptions-q9 12 19 29 32 36 44 50 q-bex-4 6 7 18 20 24 28 39 46 47 48 55'), 'fetchmany and rollback are not named in the syllabus': ids('q-bpys-5 8 10 16 41'),
                   'a stack is asked only with a list, not with TOP and MAX': ids('q-bstk-11 18 28'), 'infix and postfix are not in the syllabus': ids('q-bstk-20'), 'queue is not in the syllabus': ids('q-bstk-33'), 'pickle.dumps is not in the syllabus': ids('binary-csv-q26'),
                   'DNS is not named in the syllabus': ids('q-bnet-20'), 'static and dynamic pages are not named in the syllabus': ids('q-bnet-52')}

OUTSIDE = {i for v in NOT_IN_SYLLABUS.values() for i in v}
