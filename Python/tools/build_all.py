"""Rebuild the whole Python section and check it. Run from anywhere:  python Python/tools/build_all.py"""
import shutil, subprocess, sys
from pathlib import Path
T = Path(__file__).resolve().parent
for name in ('import_tex_books.py', 'build_practice_data.py', 'build_challenges.py', 'build_chapter_hub.py', 'build_pages.py', 'refresh_question_index.py', 'stamp.py', 'check_books.py', 'check_answers.py', 'check_mock.py', 'check_site.py', 'check_pages.py'):
    print('\n==', name, flush=True); subprocess.run([sys.executable, str(T / name)], check=True, cwd=T)
node = shutil.which('node')
if node:
    for name in ('check_chapters.cjs', 'check_logic.cjs', 'check_navigation.cjs', 'check_performance.cjs'):
        print('\n==', name, flush=True); subprocess.run([node, str(T / name)], check=True)
else: print('\nNode.js is not installed, so four of the checks were skipped. The pages are built.')
print('\nAll done.')
