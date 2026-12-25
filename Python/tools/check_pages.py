"""Check every page: links, question links, scripts, page details and that nothing depends on another website."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote
import json, re
ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self, text): super().__init__(); self.links, self.ids, self.outside, self.title = [], set(), [], ''; self.feed(text)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'): self.ids.add(a['id'])
        if tag == 'a' and a.get('href'): self.links.append(a['href'])
        src = a.get('src') or (a.get('href') if tag == 'link' and a.get('rel') != 'canonical' else None)
        if src: (self.outside if src.startswith('http') else self.links).append(src)


def main():
    chapters = json.loads((ROOT / 'assets/qbank/chapters.json').read_text(encoding='utf-8')); known = {c['key']: set(c['ids']) for c in chapters}
    aliases = {a for c in chapters for f in c['chunks'] for q in json.loads((ROOT / f).read_text(encoding='utf-8')) for a in q.get('aliases', [])}
    pages = {p.name: Page(p.read_text(encoding='utf-8')) for p in ROOT.glob('*.html')}; bad = []
    for name, page in pages.items():
        bad += [(name, 'outside file', x) for x in page.outside]
        for link in page.links:
            if re.match(r'(https?:|mailto:|data:|javascript:|#$)', link): continue
            target, _, frag = link.partition('#'); target = unquote(target.split('?')[0]); frag = unquote(frag)
            if target and not (ROOT / target).exists(): bad.append((name, 'missing file', link)); continue
            other = target or name
            if not frag or other not in pages: continue
            m = re.fullmatch(r'chapter-(.+)\.html', other)
            if m and m[1] in known:
                if frag not in {'learn', 'practise', 'board', 'test'} | pages[other].ids | known[m[1]] | aliases: bad.append((name, 'missing question', link))
    clean = (ROOT / 'assets/clean.js').read_text(encoding='utf-8'); found = dict(re.findall(r"'([\w]+\.html)': \[\['([\w-]+)'", clean))
    for old in re.findall(r"\['([\w-]+)','", clean): 
        if '.html' not in old and not (ROOT / ('chapter-' + old + '.html')).exists(): bad.append(('clean.js', 'missing chapter', old))
    for name in pages:
        if 'assets/clean.js' in (ROOT / name).read_text(encoding='utf-8') and name not in found: bad.append((name, 'older page without a link to its chapter', ''))
    for b in bad[:40]: print(b)
    assert not bad, str(len(bad)) + ' problems'
    for c in chapters:
        for f in c['chunks']:
            for q in json.loads((ROOT / f).read_text(encoding='utf-8')):
                a = q['answer_html']; assert not ('<details' in a and '<summary' not in a), q['id'] + ': the answer is hidden in an empty fold'
                assert re.sub('<[^>]+>', '', a).strip(), q['id'] + ' has no answer'
                if q['type'] in ('mcq', 'assertion-reason') and q.get('correct') is not None: assert len(q['options']) > q['correct'], q['id']
    sw = (ROOT / 'sw.js').read_text(encoding='utf-8')
    for f in re.findall(r"'([\w./-]+\.(?:html|css|js|svg))'", sw.split('START = [')[1].split(']')[0]): assert (ROOT / f).exists(), f
    print('PASS:', len(pages), 'pages,', sum(len(p.links) for p in pages.values()), 'links; no page needs a file from another website.')


if __name__ == '__main__': main()
