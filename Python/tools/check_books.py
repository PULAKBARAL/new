"""Validate book imports, preserved code, generated routes, payloads and examples.
Output mismatches are reported for the teacher, never silently corrected.
"""
import ast
import collections
import difflib
import html
import hashlib
import json
from pathlib import Path
import re
import subprocess
import struct
import sys
import tempfile
from html_content import Parser
from import_tex_books import parse_book, BOOKS, normalize

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'assets/qbank'
REPORT=ROOT/'BOOK_IMPORT_REVIEW.md'


def main():
    manifest=json.loads((DATA/'chapters.json').read_text(encoding='utf-8'))
    report=json.loads((DATA/'import-report.json').read_text(encoding='utf-8'))
    checksums=json.loads((ROOT/'sources/book_checksums.json').read_text(encoding='utf-8'))
    for relative,digest in checksums.items():
        assert hashlib.sha256((ROOT/relative).read_bytes()).hexdigest()==digest,relative
    records=[];max_payload=0
    for c in manifest:
        payload=sum((ROOT/p).stat().st_size for p in c['chunks']);max_payload=max(max_payload,payload)
        assert payload<300000,(c['key'],payload)
        qs=[]
        for path in c['chunks']:qs+=json.loads((ROOT/path).read_text(encoding='utf-8'))
        assert len(qs)==c['count'],c['key']
        records+=qs
        for pdf in c['pdfs']:assert (ROOT/'downloads'/pdf).read_bytes().startswith(b'%PDF-')
        page=ROOT/('chapter-'+c['key']+'.html');source=page.read_text(encoding='utf-8')
        parsed=Parser(source).root
        config=next(n for n in parsed.all(lambda n:n.attrs.get('id')=='chapter-config'))
        actual=json.loads(config.text());assert actual['chunks']==c['chunks']
        assert all('id="'+x+'"' in source for x in ('learn','practise','test')) and ('id="board"' in source)==('id="tab-board"' in source)
        assert 'qbank-data.js' not in source and 'cdn.' not in source
        for n in parsed.all(lambda n:'data-lesson' in n.attrs):
            lesson=ROOT/n.attrs['data-lesson'];assert lesson.exists()
            fragment=Parser(lesson.read_text(encoding='utf-8')).root
            assert fragment.all(lambda n:n.tag in ('h2','h3'))
            for image in fragment.all(lambda n:n.tag=='img'):
                assert (ROOT/image.attrs['src']).exists()
                assert image.attrs.get('alt')
    by={q['id']:q for q in records};assert len(by)==len(records),'Duplicate IDs'
    crops=json.loads((ROOT/'sources/diagram_crops.json').read_text(encoding='utf-8'))
    expected_diagrams=[{'id':qid,**d} for qid,diagrams in crops.items() for d in diagrams]
    assert len(expected_diagrams)==13
    assert sorted(report['diagrams'],key=lambda d:d['src'])==sorted(expected_diagrams,key=lambda d:d['src'])
    for qid,diagrams in crops.items():
        q=by[qid]
        images=Parser(q['question_html']+q['answer_html']).root.all(lambda n:n.tag=='img')
        assert [n.attrs['src'] for n in images]==[d['src'] for d in diagrams],qid
        for node,d in zip(images,diagrams):
            png=(ROOT/d['src']).read_bytes()
            assert png[:8]==b'\x89PNG\r\n\x1a\n',d['src']
            assert struct.unpack('>II',png[16:24])==(d['width'],d['height']),d['src']
            assert node.attrs['alt']==d['alt'] and node.attrs['loading']=='lazy'
            assert int(node.attrs['width'])==d['width'] and int(node.attrs['height'])==d['height']
    assert all('Diagram in the PDF' not in json.dumps(q) for q in records)
    aliases={a:q['id'] for q in records for a in q.get('aliases',[])}
    assert len(manifest)==21
    board=next(c for c in manifest if c['key']=='board-pattern')
    assert board['classes']==[11,12] and board['title']=='Board Paper Pattern'
    home=Parser((ROOT/'python.html').read_text(encoding='utf-8')).root
    for cls in (11,12):
        section=next(n for n in home.all(lambda n:n.attrs.get('id')=='class'+str(cls)))
        assert section.all(lambda n:n.attrs.get('href')=='chapter-board-pattern.html')
    old=(ROOT/'chapter-board-paper-pattern-cbse-sample-paper-2026-27.html').read_text(encoding='utf-8')
    assert 'location.replace("chapter-board-pattern.html"+location.hash)' in old
    for c in manifest:
        assert '--' not in c['title']
        page=Parser((ROOT/('chapter-'+c['key']+'.html')).read_text(encoding='utf-8')).root
        assert all('--' not in n.text() for n in page.all(lambda n:n.tag in ('title','h1')))
    story=['The monsoon reached Kolkata early this year.','Streets filled with water in minutes.','the children made paper boats and sailed them in the lanes.','The city slowed down but did not stop.']
    for number in (79,80,81):
        context=by['text-files-q'+str(number)]['context_html']
        assert all(line in html.unescape(context) for line in story)
    mysql=Parser((DATA/'python-mysql-context.html').read_text(encoding='utf-8')).root
    assert len(mysql.all(lambda n:n.tag=='tr'))==9
    assert all(word in mysql.text() for word in ('STUDENT','Aarav','Rohan','NULL','Ananya'))
    text_answers=' '.join(Parser(q['answer_html']).root.text() for q in records if q['chapter']=='text-files')
    assert 'D:'+chr(92)*2+'Class12'+chr(92)*2+'POEM.TXT' in text_answers
    assert not re.search(r'D:\\+\s+Class12',text_answers)
    notes=json.loads((ROOT/'sources/chapter_notes.json').read_text(encoding='utf-8'))
    for c in manifest:
        if c['cls']==11 or c['key'] in ('exceptions','networks','sql','python-mysql'):
            assert (ROOT/c['notes']).read_text(encoding='utf-8')==notes[c['key']]
    assert not (ROOT/'CBSE_CS_All_Question_Books').exists()
    assert not (DATA/'search.json').exists()
    assert not (ROOT/'Study_Hub_Python_Improvement_Prompt.md').exists()
    assert (ROOT.parent/'Study_Hub_Python_Improvement_Prompt.md').exists()
    imported=[]
    for stem in BOOKS:
        src=ROOT/'sources/tex'/(stem+'.tex')
        qs,_=parse_book(src);imported+=qs
        for q in qs:
            assert q['id'] in by or q['id'] in aliases,('Lost question',q['id'])
            for field,raw in [('question_html','raw_question'),('answer_html','raw_answer')]:
                source_blocks=re.findall(r'\\begin\{(?:code|sqlcode|pyout|filebox)\}(.*?)\\end\{(?:code|sqlcode|pyout|filebox)\}',q[raw],re.S)
                rendered=Parser(q[field]).root
                rendered_blocks=[n.text() for n in rendered.all(lambda n:n.tag=='pre')]
                for block in source_blocks:assert block.strip('\r\n') in rendered_blocks,(q['id'],'Verbatim code changed')
    assert len(imported)==report['total_source']==1022
    for q in records:
        assert q['question_html'].strip() and q['answer_html'].strip(),q['id']
        assert not re.search(r'\\(?:begin|textbf|py)\b',q['question_html']+q['answer_html']),q['id']
        for field in ('question_html','answer_html'):
            for node in Parser(q[field]).root.all(lambda n:n.tag in ('img','a')):
                target=node.attrs.get('src',node.attrs.get('href','')).split('#')[0]
                if target and not re.match(r'https?://|mailto:',target):assert (ROOT/target).exists(),(q['id'],target)
                if node.tag=='img':assert node.attrs.get('alt'),q['id']
    routes=json.loads((DATA/'redirects.json').read_text(encoding='utf-8'))
    for page,ids in routes.items():
        source=(ROOT/page).read_text(encoding='utf-8');assert 'location.replace' in source
        for qid,chapter in ids.items():assert by[aliases.get(qid,qid)]['chapter']==chapter,(page,qid)
    output=[]
    for q in imported:
        if q['type']=='error-correction':continue
        pres=Parser(q['question_html']).root.all(lambda n:n.tag=='pre')
        codes=[n.text() for n in pres if n.all(lambda n:n.attrs.get('class')=='language-python')]
        if not codes:continue
        aps=Parser(q['answer_html']).root.all(lambda n:n.tag=='pre')
        expected=[n.text() for n in aps if n.attrs.get('class')=='book-output' or n.all(lambda n:n.attrs.get('class')=='language-text')]
        for i,code in enumerate(codes):
            row={'id':q['id'],'block':i+1}
            # The books sometimes provide the initial value in prose before the code.
            before=q['question_html'].split('<pre',1)[0]
            initial=[]
            for node in Parser(before).root.all(lambda n:n.tag=='code'):
                try:
                    init=ast.parse(node.text())
                    if init.body and all(isinstance(n,ast.Assign) and isinstance(n.targets[0],ast.Name) for n in init.body):
                        for n in init.body:ast.literal_eval(n.value)
                        initial.append(node.text())
                except (SyntaxError,ValueError,TypeError):pass
            code='\n'.join(initial+[code])
            try:tree=ast.parse(code)
            except SyntaxError:row.update(status='skipped',reason='Intentionally erroneous or incomplete code');output.append(row);continue
            names={n.id for n in ast.walk(tree) if isinstance(n,ast.Name)}
            modules={a.name for n in ast.walk(tree) if isinstance(n,ast.Import) for a in n.names}|{n.module for n in ast.walk(tree) if isinstance(n,ast.ImportFrom)}
            if names&{'open','input','eval','exec','compile','__import__','exit','quit','help','breakpoint'} or modules-{'math','statistics'}:
                row.update(status='skipped',reason='Input, files, random output or dependency requires a dedicated fixture');output.append(row);continue
            if not expected:row.update(status='skipped',reason='Answer has no explicit output block; requires manual comparison');output.append(row);continue
            if len(codes)!=len(expected) and (len(codes)>1 or len(expected)>1):row.update(status='skipped',reason='Multiple outputs/alternatives require manual matching');output.append(row);continue
            with tempfile.TemporaryDirectory(prefix='book-output-') as folder:
                p=Path(folder)/'example.py';p.write_text(code,encoding='utf-8')
                try:r=subprocess.run([sys.executable,'-I',str(p)],cwd=folder,capture_output=True,text=True,timeout=3)
                except subprocess.TimeoutExpired:row.update(status='mismatch',reason='Execution timeout');output.append(row);continue
            norm=lambda x:'\n'.join(s.rstrip() for s in x.strip().splitlines())
            want=expected[min(i,len(expected)-1)]
            matched=r.returncode==0 and norm(r.stdout)==norm(want)
            expected_error=re.search(r'(?m)^([A-Za-z]+(?:Error|Exception)):',want)
            actual_error=re.search(r'(?m)^([A-Za-z]+(?:Error|Exception)):',r.stderr)
            if expected_error and actual_error and expected_error[1]==actual_error[1] and norm(r.stdout)==norm(want[:expected_error.start()]):
                matched=True;row['note']='Output prefix and exception type match; message wording may vary by Python version.'
            row.update(status='pass' if matched else 'mismatch',expected=want,actual=r.stdout,error=r.stderr.splitlines()[-1] if r.stderr.strip() else '')
            output.append(row)
    (DATA/'output-checks.json').write_text(json.dumps(output,ensure_ascii=False,indent=2),encoding='utf-8')
    # Near matches are suggestions only: changing an operator can change the answer.
    bank=json.loads((ROOT/'assets/qbank-data.js').read_text(encoding='utf-8').split('=',1)[1].strip().rstrip(';'))
    candidates=[]
    for q in imported:
        prompt=re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>','',q['question_html']))).strip()
        if len(prompt)<35:continue
        for r in bank['q']:
            preview=re.sub(r'^Q?\d+[.)]?\s*','',r[5]).strip()
            if not .8<len(prompt)/max(1,len(preview))<1.25:continue
            a=set(prompt.lower().split());b=set(preview.lower().split())
            if len(a&b)/max(1,len(a|b))<.78:continue
            ratio=difflib.SequenceMatcher(None,prompt,preview,autojunk=False).ratio()
            if ratio>.88:candidates.append({'book_id':q['id'],'existing':bank['pages'][r[3]][0]+'#'+r[4],'similarity':round(ratio,3)})
    (DATA/'duplicate-review.json').write_text(json.dumps(candidates,indent=2),encoding='utf-8')
    counts=collections.Counter(x['status'] for x in output)
    lines=['# Book import and chapter hub review','', 'Authoritative sources: `sources/tex/`; PDFs: `downloads/`. Current source/PDF bytes are verified against `sources/book_checksums.json`; authorised corrections and original hashes are recorded in `sources/book_errata.json`. The redundant uploaded folder was removed.','', '| Book | Source questions | Imported | Merged into another record |','|---|---:|---:|---:|']
    lines += ['| {book} | {expected} | {imported} | {duplicates} |'.format(**t) for t in report['books']]
    lines += ['',f"{report['total_source']} source questions; {report['unique']} canonical book records, plus {len(records)-report['unique']} migrated website board questions. {len(records)} inline questions across {len(manifest)} chapter pages. Other existing lesson questions remain reachable through chapter links and global search.",'','## Verification','',f"Source counts, stable-ID/alias coverage, verbatim code preservation, PDF presence, chapter payload counts and redirects passed. Largest complete chapter question payload: {max_payload:,} bytes; Learn loads no question payload. Search indexes load only after typing.",'',f"Book code checks: {counts['pass']} passed; {counts['mismatch']} require review; {counts['skipped']} skipped with explicit reasons. See `assets/qbank/output-checks.json`. These checks do not establish correctness of every answer.",'','## Possible errors and items needing attention','', '- Source answers are preserved, including questionable claims. The brief prohibits silently correcting them.', '- Text Files Q2 describes tell() as a byte offset. In text mode its return value is an opaque position cookie; the new lesson warns about this.', '- Text Files Q11 describes binary data as exactly as held in memory. Serialised data is not necessarily a literal memory image.', '- Stack Q1 offers both LIFO and FILO. Its explanation acknowledges this; the question is self-assessed, not automatically graded.']
    lines += ['- '+x['id']+': '+x['issue'] for x in report['issues'] if x['id']!='stack-q1']
    lines += ['','### Output comparisons needing review','']
    lines += ['- '+x['id']+' block '+str(x['block'])+': '+('execution error or expected exception' if x.get('error') else x.get('reason','output differs')) for x in output if x['status']=='mismatch'] or ['None.']
    diagram_bytes=sum((ROOT/d['src']).stat().st_size for d in expected_diagrams)
    lines += ['','### Diagrams','',
        f'All 13 diagram occurrences are cropped from the supplied PDFs (including the authorised Q3.19 correction): 11 network diagrams and two Class 11 flowcharts. PNGs total {diagram_bytes:,} bytes. All crops were visually inspected for complete labels and connections.',
        'Images load lazily, resize within the chapter panel, have descriptive alt text and explicit dimensions, and link to the full-size PNG and source PDF page. They remain inside the original question/answer location.',
        'Crop coordinates, physical PDF page numbers and resolution are recorded in `sources/diagram_crops.json`. To reproduce the PNGs, install Poppler with `pdftoppm` on PATH and run `python Python/tools/extract_book_diagrams.py` before the normal import/build. Ordinary website rebuilds use the saved PNGs and need no PDF renderer.',
        '', '| Question | PDF page | PNG |', '|---|---:|---|']
    lines += ['| '+d['id']+' | '+str(d['page'])+' | `'+d['src']+'` |' for d in expected_diagrams]
    lines += ['','## Duplicates','', 'Exact normalised question matches are merged only with code blocks preserved verbatim. Different explanations remain available as answer variants. All source IDs map to canonical IDs. Complete merge list: `assets/qbank/import-report.json`.',f'{len(candidates)} possible overlaps with the older website bank are listed in `assets/qbank/duplicate-review.json`. Near matches are not automatically removed because differences in code, conditions or explanations can matter.','', '## Remaining root temporary files','']
    lines += ['- `'+f.name+'`' for f in ROOT.parent.iterdir() if '_tmp' in f.name or f.name in ('New Text Document.txt','__pycache__')]
    lines += ['','## Page changes','', '- `python.html` and `question_bank.html`: class/chapter cards, progress, on-demand question search, book downloads and board route.', '- `chapter-*.html`: shared Learn / Practise / Board / Test layout, mobile bottom tabs, filters, saved output drafts, explicit completion/review flags, mixed quizzes and previous/next links.', '- Eight old `board_*.html` pages: fragment-preserving redirects to the matching chapter and question. Source HTML remains in `sources/html/`.', '- Other original lesson URLs remain unchanged. Selected existing notes are also available on demand inside the new Learn panels.', '- Existing `sh-progress-v2` data is retained. Book state is stored under its `books` property; previous board-question opens are recognised separately from explicit completion.', '', '## Preview and rebuild','', 'From the repository root in PowerShell:','', '```powershell','python Python/tools/import_tex_books.py','python Python/tools/build_chapter_hub.py','python Python/tools/check_books.py','python -m http.server 8000 --bind 127.0.0.1','```','', 'Open http://127.0.0.1:8000/Python/python.html . For phone testing on the same trusted Wi-Fi, use `python -m http.server 8000 --bind 0.0.0.0`, allow private-network access if Windows asks, and open `http://YOUR-PC-LAN-IP:8000/Python/python.html` on the phone. Use `ipconfig` to find the PC IPv4 address. Stop the server with Ctrl+C.', '', 'Check phone navigation, horizontal code/table scrolling, answer hiding, output drafts, persistence after reload, review flags, quiz scoring, PDF downloads and old bookmarks. Check SQL reference tables, diagram enlargement and source PDF links.', '', 'Rendered browser/mobile layout and full browser integration have not been verified in this session. Existing legacy lesson pages still have their prior CDN dependencies; the new chapter UI uses local CSS and JavaScript only. No commit, push or merge has been made.']
    lines += ['', '## Reviewed website overlaps', '', '- `q-bfn-47` → `functions-q41`; both explanations retained.', '- `q-bex-54` → `exceptions-q46`; both solutions and their sample runs retained.', '- `q-net-264` → `networks-q40` in the new bank; the original lesson URL remains available.', '- `q-fnq-88` is retained separately: its code omits the final print, so it has a different output.', '', '## Chapter-by-chapter inventory', '', '| Page | Inline questions | Question data bytes |', '|---|---:|---:|']
    lines += ['| `chapter-'+c['key']+'.html` | '+str(c['count'])+' | '+str(sum((ROOT/p).stat().st_size for p in c['chunks']))+' |' for c in manifest]
    lines += ['', '## Follow-up fixes (6 December 2026)', '',
        '- Restored the exact story.txt contents on Text Files Q79–Q81, including direct links and quiz views. Added the eight-row STUDENT reference table to Python–MySQL practice and Board panels.',
        '- Merged the two board-pattern chapters into one Board Paper Pattern page linked from both classes. Stable question IDs and the old Class 11 board URL are preserved. Chapter/title text no longer contains LaTeX double/triple hyphens.',
        '- At narrow widths, the four bottom tabs use equal shrinking grid tracks. Tables and code scroll within their containers; flex children, notes, images and previous/next links cannot force their parent wider. The 390px layout still requires a rendered browser check; source and structure checks are not a visual test.',
        '- Class 11 revision material is chapter-specific. Added short Learn notes for Exceptions, Networks, SQL and Python–MySQL. These four supplied books have no appendices: their introductions, reference material and worked explanations were used instead. Editorial summaries live in sources/chapter_notes.json.',
        '- Corrected TeX control-word delimiter whitespace, preserving the doubled backslashes in the Python Windows-path literal without inserting spaces.',
        '- Removed the redundant CBSE_CS_All_Question_Books folder after verifying all 11 TeX/PDF pairs against retained copies; SHA-256 checksums are saved in sources/book_checksums.json. Moved Study_Hub_Python_Improvement_Prompt.md to the repository root. Removed unused assets/qbank/search.json and its generation step. Root temporary files were initially retained; the requested cleanup was completed on 7 December (see below).',
        '- Re-ran import, content, link, code, progress, navigation and syntax checks. No commit, push or merge.']
    cleanup=json.loads((ROOT/'sources/cleanup-2026-12-07.json').read_text(encoding='utf-8-sig'))
    assert all(not (ROOT.parent/p).exists() for p in cleanup['removed'])
    tex=(ROOT/'sources/tex/CBSE_Class11_CS_QuestionBank.tex').read_text(encoding='utf-8')
    assert r'|- ($(dec.north)+(0,4mm)$)' in tex
    assert r'|- (init.west)' not in tex
    lines += ['', '## Corrections and cleanup (7 December 2026)', '',
        '- Q3.19 loop now returns just above the decision, without resetting sum or i. Corrected the TeX, the PDF vector path on physical page 18, and the PNG crop. Inspected the corrected crop. The PDF was updated directly because local TeX compilation was unavailable; a full TeX rebuild remains unverified. Source/PDF hashes and provenance are recorded in sources/book_errata.json.',
        '- Board Pattern Q10: error-correction; Q11: short-answer (with an alternative output question); Q15, Q16, Q18 and Q22: program; Q20 and Q21: case-study. Output draft boxes now appear only for predict-output questions; Q18 has none. Regression checks cover these types and Q18 rendering.',
        '- Removed the nine unused website files after checking references. Removed the requested root temporary files and folders. Exact removal list:']
    lines += ['- `'+p+'`' for p in cleanup['removed']]
    REPORT.write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print('PASS structural checks:',len(imported),'source questions;',len(records),'inline records; max chapter bytes',max_payload)
    print('Output checks:',dict(counts),'Potential legacy overlaps:',len(candidates))


if __name__=='__main__':main()
