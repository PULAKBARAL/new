"""Last step of the build: give this version of the site a short name and write it into every page (?v=...).
The name is made from the contents, so it changes only when a page or a file in assets changes."""
import hashlib
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]


def main():
    h = hashlib.sha256(); pages = [p for p in sorted(ROOT.glob('*.html')) if '__V__' in p.read_text(encoding='utf-8')]
    for p in pages + [p for p in sorted((ROOT / 'assets').rglob('*')) if p.is_file() and 'vendor' not in p.parts and p.name not in ('duplicate-review.json', 'output-checks.json')]:
        h.update(p.relative_to(ROOT).as_posix().encode()); h.update(p.read_bytes().replace(b'\r\n', b'\n') if p.suffix not in ('.png',) else p.read_bytes())
    name = h.hexdigest()[:8]
    for p in pages: p.write_text(p.read_text(encoding='utf-8').replace('__V__', name), encoding='utf-8', newline='\n')
    print('Version', name, 'in', len(pages), 'pages')


if __name__ == '__main__': main()
