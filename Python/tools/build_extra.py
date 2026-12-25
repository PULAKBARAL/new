"""Check the extra Class 11 questions by running them. Returns them as question records for build_chapter_hub.py."""
from pathlib import Path
import contextlib, html, io, re, runpy
ROOT = Path(__file__).resolve().parents[1]; E = html.escape


def load():
    rows, n = {}, {}
    for chapter, question, code, options, answer, reason in runpy.run_path(str(ROOT / 'sources/extra_mcq_src.py'))['X']:
        assert len(options) == 4 == len(set(options)), question
        if answer is None:
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf): exec(code, {})
            answer = buf.getvalue().rstrip('\n')
            if answer not in options: raise AssertionError((code, answer, options))
        # Spread the correct answers evenly over (a) to (d), in a fixed order.
        total = sum(n.values()); n[chapter] = n.get(chapter, 0) + 1; want = (total * 7 + total // 4) % 4; options = [o for o in options if o != answer]; options.insert(want, answer); k = want; words = not code and ' ' in question and not re.search(r'[=()\[\]_%.]|^-?\d', ''.join(options))
        show = lambda o: E(o) if words else '<code>' + E(o) + '</code>'
        tick = lambda s: re.sub(r"(?<![\w'])([\w.]+\([^()]*\)|T = \([^()]*\)|s = 'CBSE'|from math import sqrt)", r'<code>\1</code>', E(s, quote=False))
        rows.setdefault(chapter, []).append(dict(id='x11-' + chapter[:6].strip('-') + '-' + str(n[chapter]), book='Board revision', chapter=chapter, section='Board revision', type='mcq', marks=1, marks_editorial=True, **{'class': 11}, sqp=None,
            question_html=tick(question) + ('<br><pre><code class="language-python">' + E(code) + '</code></pre>' if code else '') + '<ol type="a">' + ''.join('<li>' + show(o) + '</li>' for o in options) + '</ol>',
            answer_html='(' + 'abcd'[k] + ') ' + show(answer) + '<br>' + tick(reason), options=[show(o) for o in options], correct=k, pdf=None, source_number=str(n[chapter])))
    return rows


if __name__ == '__main__': r = load(); print({k: len(v) for k, v in r.items()}, sum(map(len, r.values())))
