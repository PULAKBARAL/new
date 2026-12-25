"""Reproduce original PDF crops. Requires Poppler's pdftoppm on PATH.

Run from any directory: python Python/tools/extract_book_diagrams.py
Coordinates are [left, top, width, height] in PDF points (1/72 inch).
Page numbers are physical PDF pages, starting at 1.
"""
import json
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def main():
    renderer = shutil.which('pdftoppm')
    if not renderer:
        raise SystemExit('Install Poppler and put pdftoppm on PATH to regenerate the PNGs.')
    crops = json.loads((ROOT / 'sources/diagram_crops.json').read_text(encoding='utf-8'))
    count = 0
    for diagrams in crops.values():
        for diagram in diagrams:
            dest = ROOT / diagram['src']
            dest.parent.mkdir(parents=True, exist_ok=True)
            box = [round(v * diagram['dpi'] / 72) for v in diagram['rect_points']]
            args = [renderer, '-f', str(diagram['page']), '-l', str(diagram['page']),
                    '-r', str(diagram['dpi']), '-png', '-singlefile']
            for option, value in zip(('-x', '-y', '-W', '-H'), box):
                args.extend([option, str(value)])
            subprocess.run(args + [str(ROOT / 'downloads' / diagram['pdf']),
                                   str(dest.with_suffix(''))], check=True)
            count += 1
    print(f'Extracted {count} original PDF diagrams.')


if __name__ == '__main__':
    main()
