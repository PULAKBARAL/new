"""Import the supplied books without editing their questions. Standard library only.

Run from the repository root: python Python/tools/import_tex_books.py
Stable IDs use the source book and source question number, never a sorted index.
Generated content records extend the legacy link-only QBANK schema; the catalogue
retains links to the legacy bank while chapter payloads contain full HTML.
"""
from pathlib import Path
import collections
import difflib
import hashlib
import html
import json
import re

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'sources/tex'
OUT = ROOT / 'assets/qbank'
BOOKS = {
    'CBSE_Class11_CS_QuestionBank': ('class11', 'Class 11 Computer Science', 11),
    'CBSE_Class12_Functions_QuestionBank': ('functions', 'Functions', 12),
    'CBSE_Class12_FileHandling_TextFiles': ('text-files', 'Text Files', 12),
    'CBSE_Class12_Binary_CSV_QuestionBank': ('binary-csv', 'Binary and CSV Files', 12),
    'CBSE_Class12_CSV_QuestionBank': ('csv', 'CSV Files', 12),
    'CBSE_Class12_Stack_QuestionBank': ('stack', 'Stack', 12),
    'CBSE_Class12_Computer_Networks': ('networks', 'Computer Networks', 12),
    'CBSE_Class12_Database_SQL': ('sql', 'Database Concepts and SQL', 12),
    'CBSE_Class12_Python_MySQL_Connectivity': ('python-mysql', 'Python–MySQL', 12),
    'CBSE_Class12_Exception_Handling': ('exceptions', 'Exception Handling', 12),
    'CBSE_Class12_SQP_Pattern_Python': ('board-pattern', 'Board Paper Pattern: Python', 12),
}
ISSUES = []
DIAGRAMS = []
DIAGRAM_CROPS = json.loads((ROOT / 'sources/diagram_crops.json').read_text(encoding='utf-8'))
# Reviewed mixed-format questions: a board-paper section is not a question type.
BOARD_TYPES = {10: 'error-correction', 11: 'short-answer', 15: 'program',
               16: 'program', 18: 'program', 20: 'case-study',
               21: 'case-study', 22: 'program'}

# Boxes in a question that hold a file and not an output.
BLOCK_LABELS = {}


def group(s, pos, opening='{', closing='}'):
    """Read a balanced LaTeX group, including nested braces and escaped braces."""
    while pos < len(s) and s[pos].isspace(): pos += 1
    if pos >= len(s) or s[pos] != opening: return '', pos
    start = pos + 1
    depth = 1
    pos += 1
    while pos < len(s):
        if s[pos] == '\\': pos += 2; continue
        if s[pos] == opening: depth += 1
        if s[pos] == closing:
            depth -= 1
            if depth == 0: return s[start:pos], pos + 1
        pos += 1
    raise ValueError('Unclosed group: ' + s[start:start+100])


def plain(s):
    return html.unescape(re.sub('<[^>]+>', '', s))


class Latex:
    """Small explicit renderer for the book dialect, not a general TeX engine."""
    def __init__(self, qid, pdf):
        self.qid, self.pdf = qid, pdf
        self.diagram_index = 0
        self.notes = []

    def render(self, s, literal=False):
        out = []
        i = 0
        while i < len(s):
            c = s[i]
            if c == '%':
                end = s.find('\n', i); i = len(s) if end < 0 else end; continue
            if c == '{':
                v, i = group(s, i); out.append(self.render(v,literal)); continue
            if c == '$' and not literal: i += 1; continue
            base = re.match(r'\$_\{?(\d+)\}?\$', s[i:]) if c == '$' else None  # a number base inside code, such as (1012)_2
            if base: out.append('<sub>'+base[1]+'</sub>'); i += len(base[0]); continue
            if c == '~': out.append(' '); i += 1; continue
            if c in '^_' and i+1 < len(s) and not literal:
                if s[i+1] == '{': v, i = group(s, i+1)
                else: v, i = s[i+1], i+2
                tag = 'sup' if c == '^' else 'sub'
                out.append('<'+tag+'>'+self.render(v)+'</'+tag+'>'); continue
            if c != '\\':
                if not literal and s[i:i+3] == '---': out.append('—'); i+=3; continue
                if not literal and s[i:i+2] == '--': out.append('–'); i+=2; continue
                if not literal and s[i:i+2] in ('``', "''"): out.append('“' if c == '`' else '”'); i+=2; continue
                out.append(html.escape(c)); i += 1; continue
            m = re.match(r'\\([A-Za-z]+|.)', s[i:], re.S)
            if not m: out.append('\\'); i += 1; continue
            cmd = m[1]; i += len(m[0])
            # TeX consumes delimiter whitespace after a named control word.
            if cmd.isalpha():
                while i < len(s) and s[i].isspace(): i += 1
            if cmd in ('[',']','(',')'): continue
            if cmd == '\\':  # a line break may carry a distance, such as \\[2pt]
                gap = re.match(r'\[-?[\d.]+(?:pt|mm|cm|em|ex)\]', s[i:]); i += len(gap[0]) if gap else 0
            if cmd.isspace():out.append(' ');continue
            if cmd == 'begin':
                env, i = group(s, i)
                # Find matching end, allowing nested lists of the same kind.
                start, depth = i, 1
                token = re.compile(r'\\(begin|end)\{' + re.escape(env) + r'\}')
                end = None
                for e in token.finditer(s, i):
                    depth += 1 if e[1] == 'begin' else -1
                    if depth == 0: end = e; break
                if end is None: raise ValueError((self.qid, 'Unclosed environment', env))
                body = s[start:end.start()]; i = end.end()
                out.append(self.environment(env, body)); continue
            tags = {'py':'code', 'texttt':'code', 'textbf':'strong', 'emph':'em', 'textit':'em', 'underline':'u', 'overline':'span', 'mathbf':'strong'}
            if cmd in tags:
                v, i = group(s, i)
                tag = tags[cmd]
                if cmd == 'underline' and re.fullmatch(r'\s*\\hspace\*?\{[^}]*\}\s*', v): out.append('________'); continue  # a blank to fill in
                style = ' class="overline"' if cmd == 'overline' else ''
                out.append('<'+tag+style+'>'+self.render(v,literal or cmd in ('py','texttt'))+'</'+tag+'>'); continue
            if cmd == 'footnote':  # shown after the answer, not in the middle of the sentence
                v, i = group(s,i); self.notes.append(self.render(v)); continue
            if cmd in ('mbox','text','centerline'):
                v, i = group(s,i); out.append(self.render(v,literal)); continue
            if cmd in ('frac','dfrac'):
                a,i=group(s,i);b,i=group(s,i);out.append('('+self.render(a)+')/('+self.render(b)+')');continue
            if cmd == 'sqrt':
                v,i=group(s,i);out.append('√('+self.render(v)+')');continue
            if cmd == 'url':
                v,i=group(s,i);out.append('<a href="'+html.escape(v,quote=True)+'">'+html.escape(v)+'</a>');continue
            if cmd in ('section','subsection','subsubsection','chapter'):
                if s[i:i+1]=='*':i+=1
                v,i=group(s,i);out.append('<h3>'+self.render(v)+'</h3>');continue
            symbols={'times':' × ', 'cdot':' · ', 'div':' ÷ ', 'rightarrow':' → ', 'leftarrow':' ← ', 'uparrow':' ↑ ', 'le':' ≤ ', 'ge':' ≥ ', 'infty':'∞', 'approx':' ≈ ', 'oplus':' ⊕ ', 'dots':'…','ldots':'…','cdots':'…','textquotesingle':"'",'textquotedbl':'&quot;','textbackslash':'\\','textasciigrave':'`','textgreater':'&gt;','textless':'&lt;','textbullet':' • ', 'quad':' ', 'qquad':' ', 'hfill':' ', 'par':'<br>', '\\':'<br>', ' ':' ', ',':' ', ';':' ', '!':'', '%':'%', '#':'#', '_':'_', '&':'&amp;', '{':'{', '}':'}', '$':'$'}
            if cmd in symbols:
                out.append(symbols[cmd]);continue
            if cmd in ('vspace','hspace','needspace','color'):
                if s[i:i+1]=='*':i+=1
                _,i=group(s,i);continue
            if cmd == 'textcolor':
                _,i=group(s,i);v,i=group(s,i);out.append(self.render(v));continue
            if cmd == 'rule':
                _,i=group(s,i);_,i=group(s,i);out.append('________');continue
            if cmd in ('markboth','addcontentsline'):
                for _ in range(2 if cmd=='markboth' else 3): _,i=group(s,i)
                continue
            if cmd in ('small','scriptsize','footnotesize','normalsize','large','Large','LARGE','Huge','bfseries','itshape','centering','noindent','sloppy','newpage','clearpage','smallskip','medskip','bigskip','toprule','midrule','bottomrule','hline','left','right','displaystyle','tableofcontents'):
                continue
            # Never silently drop an unknown command.
            ISSUES.append({'id':self.qid,'issue':'Unsupported LaTeX command', 'command':cmd})
            out.append('<span class="source-note">[Source notation: '+html.escape(cmd)+']</span>')
        return ''.join(out)

    def environment(self, env, body):
        if env in ('code','sqlcode','pyout','filebox'):
            lang = 'sql' if env=='sqlcode' else 'python' if env=='code' else 'text'
            steps = 'Algorithm' if re.match(r'\s*Step 1\b', body) else 'Pseudocode' if re.match(r'\s*START\b', body) else 'Output'
            label = '<p class="block-label">'+(steps if env=='pyout' else 'File contents')+'</p>' if env in ('pyout','filebox') else ''
            # Listings are verbatim, including spaces, backslashes and braces.
            return label+'<pre><code class="language-'+lang+'">'+html.escape(body.strip('\r\n'))+'</code></pre>'
        if env in ('outbox', 'corrected'):
            # Corrected listings carry \underline marks, so they are not program output.
            fixed = env == 'corrected' or r'\underline{' in body
            label = 'Corrected code' if fixed else BLOCK_LABELS.get(self.qid, 'Output')
            return '<p class="block-label">'+label+'</p><pre class="book-output">'+re.sub(r'<br>\n?','\n',self.render(body).strip())+'</pre>'
        if env == 'tikzpicture':
            crop = DIAGRAM_CROPS[self.qid][self.diagram_index]
            self.diagram_index += 1
            assert crop['pdf'] == self.pdf and (ROOT / crop['src']).is_file(), self.qid
            DIAGRAMS.append({'id': self.qid, **crop})
            src = html.escape(crop['src'], quote=True)
            return ('<figure class="book-diagram"><a href="'+src+'" target="_blank" rel="noopener">'
                    '<img src="'+src+'" alt="'+html.escape(crop['alt'], quote=True)+'"'
                    ' width="'+str(crop['width'])+'" height="'+str(crop['height'])+'"'
                    ' loading="lazy" decoding="async"></a><figcaption>'
                    'Tap the picture to make it bigger. <a href="downloads/'+self.pdf+'#page='+str(crop['page'])+'">'
                    'The same picture in the question book (PDF), page '+str(crop['page'])+'</a></figcaption></figure>')
        if env in ('enumerate','itemize'):
            body=body.lstrip(); opts=''
            if body.startswith('['):opts,j=group(body,0,'[',']');body=body[j:]
            # Split only top-level items, preserving nested lists.
            parts=[];last=0;depth=0
            for m in re.finditer(r'\\(?:begin\{[^}]+\}|end\{[^}]+\}|item\b)',body):
                if m[0].startswith('\\begin'):depth+=1
                elif m[0].startswith('\\end'):depth-=1
                elif depth==0:
                    if body[last:m.start()].strip():parts.append(body[last:m.start()])
                    last=m.end()
            if body[last:].strip():parts.append(body[last:])
            tag='ol' if env=='enumerate' else 'ul'; typ=''
            if 'alph' in opts:typ=' type="a"'
            elif 'roman' in opts:typ=' type="i"'
            elif 'Roman' in opts:typ=' type="I"'
            return '<'+tag+typ+'>'+''.join('<li>'+self.render(x).strip()+'</li>' for x in parts)+'</'+tag+'>'
        if env in ('tabular','longtable'):
            body=body.lstrip()
            if body.startswith('['):_,j=group(body,0,'[',']');body=body[j:].lstrip()
            _,j=group(body,0);body=body[j:]
            body=re.sub(r'\\(?:toprule|midrule|bottomrule|hline)\b','',body)
            rows=[]
            for row in re.split(r'\\\\(?:\[[^\]]*\])?',body):
                if not row.strip():continue
                cells=re.split(r'(?<!\\)&',row)
                rows.append('<tr>'+''.join('<td>'+self.render(c).strip()+'</td>' for c in cells)+'</tr>')
            return '<div class="table-scroll"><table><tbody>'+''.join(rows)+'</tbody></table></div>'
        if env == 'multicols':
            body=body.lstrip();_,j=group(body,0);return self.render(body[j:])
        if env == 'minipage':
            body=body.lstrip()
            if body.startswith('['):_,j=group(body,0,'[',']');body=body[j:].lstrip()
            _,j=group(body,0);return '<div>'+self.render(body[j:])+'</div>'
        if env in ('aligned','align','align*'): body = re.sub(r'(?<!\\)&+', ' ', body)  # alignment marks are not text
        if env in ('center','aligned','align','align*','scopebox','keybox','pitfall'):
            return '<div class="book-note">'+self.render(body)+'</div>'
        ISSUES.append({'id':self.qid,'issue':'Unsupported environment','command':env})
        return self.render(body)


def slug(s):
    return re.sub('[^a-z0-9]+','-',plain(s).lower()).strip('-')


BLOCK=r'(?:p|div|ul|ol|li|table|tbody|tr|td|h[1-6]|pre|br|details|aside)'


def paragraphs(markup):
    """An empty line in the book starts a new paragraph. Without this, an answer runs into its explanation."""
    parts=re.split(r'(<pre.*?</pre>)',markup.strip(),flags=re.S)
    for i in range(0,len(parts),2):
        parts[i]=re.sub(r'(?<=\S)[ \t]*\n[ \t]*\n\s*(?=\S)',lambda m:'\n' if re.search(r'</?'+BLOCK+r'\b[^>]*>$',parts[i][:m.start()]) or re.match(r'</?'+BLOCK+r'\b',parts[i][m.end():]) else '<br>\n',parts[i])
    return ''.join(parts)


def question_type(section, q, book):
    t=section.lower()
    if 'assertion' in t or re.search(r'Assertion.*Reason|Choose:.*Both A and R are true',q,re.S):return 'assertion-reason'
    if 'case' in t or 'long answer' in t:return 'case-study'
    if re.search(r'label=\(\\alph',q) and ('multiple choice' in t or 'objective' in t or book in ('class11','board-pattern') or 'board paper' in t):return 'mcq'
    if 'distinguish' in t:return 'distinguish'
    if any(x in t for x in ('error','rewrite','correct')):return 'error-correction'
    if 'output' in t:return 'predict-output'
    if 'program' in t or 'queries' in t or 'sql commands' in t:return 'program'
    if book=='board-pattern':return 'board-pattern'
    if re.search(r'(?:predict|write|find|what is).*output',plain(q),re.I):return 'predict-output'
    return 'very-short'


def parse_book(file):
    key,title,cls=BOOKS[file.stem];s=file.read_text(encoding='utf-8-sig')
    token=re.compile(r'\\(?P<head>chapter|section|part)\*?\{|\\begin\{(?P<env>question|qbox)\}')
    section='';chapter=title;part='';num=0;chapter_num=0;within=0;records=[]
    for m in token.finditer(s):
        if m.group('head'):
            value,_=group(s,m.end()-1)
            if m.group('head')=='part':part=value
            elif key=='class11' and m.group('head')=='chapter' and not '*' in m[0]:
                chapter=value;chapter_num+=1;within=0
            else:section=value
            continue
        env=m.group('env');pos=m.end();number=None;marks=None
        if env=='qbox':
            label,pos=group(s,pos);n=re.search(r'Q\s*(\d+)',label);number=int(n[1]) if n else None
            mark=re.search(r'\[(\d+)\s*mark',label);marks=int(mark[1]) if mark else None
        elif s[pos:pos+1]=='[':
            label,pos=group(s,pos,'[',']');marks=int(label) if label.isdigit() else None
        end=s.index(r'\end{'+env+'}',pos);question=s[pos:end].strip()
        ansenv='answer' if env=='question' else 'abox'
        am=re.search(r'\\begin\{'+ansenv+r'\}(.*?)\\end\{'+ansenv+r'\}',s[end:],re.S)
        if not am:raise ValueError((file.name,num,'Missing answer'))
        num+=1;within+=1
        source_number=f'{chapter_num}.{within}' if key=='class11' else str(number or num)
        qid=key+'-q'+source_number
        chapter_key=slug(chapter) if key=='class11' else key
        if chapter_key.startswith('board-paper-pattern-'):chapter_key='board-pattern'
        if key=='binary-csv':chapter_key='csv' if 'CSV' in part else 'binary-files'
        render=Latex(qid,file.with_suffix('.pdf').name)
        if qid=='board-pattern-q18':BLOCK_LABELS[qid]='File contents'
        qhtml=render.render(question);BLOCK_LABELS.clear();ahtml=render.render(am[1].strip())
        ahtml=re.sub(r'(?:<strong>)?Output:?(?:</strong>)?:?\s*(?:<br>)?\s*(?=<p class="block-label">Output</p>)','',ahtml)
        qhtml,ahtml=paragraphs(qhtml),paragraphs(ahtml)
        ahtml+=''.join('<p>Note: '+n.strip()+'</p>' for n in render.notes)
        sqp=re.search(r'Pattern of SQP Q\s*(\d+)',question,re.I)
        typ=question_type(section,question,key)
        if key == 'board-pattern' and int(source_number) in BOARD_TYPES:
            typ = BOARD_TYPES[int(source_number)]
        # A long question in parts is not a multiple choice question, although both use (a), (b), (c).
        parts=set(re.findall(r'(?m)^\s*(?:\\textbf\{)?\(([a-e])\)',am[1]))
        if typ=='mcq' and len(parts)>1 and (marks or 1)>1:typ='case-study' if marks>=4 else 'very-short'
        if typ=='very-short' and marks==1 and len(parts)==1 and re.search(r'label=\(\\alph',question):typ='mcq'
        options=[];correct=None
        if typ=='mcq':
            # Options may use four list items or a single item with (b)/(c)/(d).
            om=re.search(r'\\begin\{enumerate\}(.*?)\\end\{enumerate\}',question,re.S)
            if om:
                raw=re.sub(r'^\[[^\]]*\]','',om[1].strip())
                opts=[x.strip() for x in re.split(r'\\item\b|\\quad\s*\([b-d]\)',raw) if x.strip()]
                options=[render.render(x).strip() for x in opts]
                answer=plain(ahtml).strip();cm=re.match(r'\(?([a-d])\)',answer,re.I)
                if cm and 2<=len(options)<=5:correct=ord(cm[1].lower())-97
                if correct is not None and correct>=len(options):correct=None
                if correct is None:ISSUES.append({'id':qid,'issue':'MCQ needs manual key/options review; self-check only'})
        if not plain(qhtml).strip() or not plain(ahtml).strip():raise ValueError((qid,'Empty content'))
        if re.search(r'\\(?:py|textbf|begin)\b',qhtml+ahtml):raise ValueError((qid,'Unconverted markup'))
        context_html=''
        if key=='text-files' and num in (79,80,81):
            start=s.index('All three questions use this file')
            stop=s.index(r'\end{filebox}',start)+len(r'\end{filebox}')
            context_html=render.render(s[start:stop])
        heading='Board Paper Pattern' if chapter_key=='board-pattern' else chapter if key=='class11' else ('CSV Files' if chapter_key=='csv' else 'Binary Files' if chapter_key=='binary-files' else title)
        heading=heading.replace('---','—').replace('--','–')
        records.append(dict(id=qid,book=title,book_key=key,chapter=chapter_key,chapter_title=heading,section=plain(render.render(section)),type=typ,marks=marks,**{'class':cls},sqp=int(sqp[1]) if sqp else None,question_html=qhtml,answer_html=ahtml,context_html=context_html,options=options,correct=correct,pdf=file.with_suffix('.pdf').name,source_number=source_number,source_hash=hashlib.sha256((question+am[1]).encode()).hexdigest(),raw_question=question,raw_answer=am[1]))
    expected=len(re.findall(r'\\begin\{(?:question|qbox)\}',s))
    assert expected==len(records),(file.name,expected,len(records))
    # Preserve appendix learning material, rather than inventing new source text.
    appendix=re.search(r'\\(?:chapter|section)\*?\{(?:Appendix|Quick Revision)',s)
    notes=Latex(key+'-revision',file.with_suffix('.pdf').name).render(s[appendix.start():s.index(r'\end{document}')]) if appendix else ''
    return records,notes


def normalize(s):
    # Punctuation and case matter in Python/SQL; never erase operators for merging.
    return re.sub(r'\s+',' ',plain(s)).strip() + repr([plain(x) for x in re.findall(r'<pre[^>]*>(.*?)</pre>',s,re.S)])


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    chapter_notes=json.loads((ROOT/'sources/chapter_notes.json').read_text(encoding='utf-8'))
    all_records=[];table=[];notes={};missing=[]
    for stem,(key,title,cls) in BOOKS.items():
        file=SOURCE/(stem+'.tex')
        if not file.exists():missing.append(stem);continue
        records,note=parse_book(file);all_records+=records;notes[key]=note
        table.append(dict(book=title,expected=len(records),imported=len(records),duplicates=0))
    if missing:raise ValueError('Missing books: '+', '.join(missing))
    canonical={};records=[];merges=[]
    for q in all_records:
        text=normalize(q['question_html']);match=canonical.get(text)
        if match:
            # Never silently merge different answers.
            same=normalize(q['answer_html'])==normalize(match['answer_html'])
            if same or len(text)>50:
                match.setdefault('aliases',[]).append(q['id'])
                match.setdefault('also_in',[]).append({'book':q['book'],'pdf':q['pdf'],'number':q['source_number']})
                if q['sqp'] and not match['sqp']:match['sqp']=q['sqp']
                if q.get('context_html') and not match.get('context_html'):match['context_html']=q['context_html']
                if not same:
                    match.setdefault('answer_variants',[]).append({'book':q['book'],'answer_html':q['answer_html']})
                    ISSUES.append({'id':q['id'],'issue':'Same question, different explanation: both answers preserved','other':match['id']})
                merges.append({'removed':q['id'],'kept':match['id'],'reason':'Equal normalized question; all answer variants preserved'})
                next(t for t in table if t['book']==q['book'])['duplicates']+=1
                continue
            ISSUES.append({'id':q['id'],'issue':'Same question, different answer: retained both','other':match['id']})
        canonical[text]=q;records.append(q)
    chapters=collections.OrderedDict()
    for q in records:chapters.setdefault(q['chapter'],[]).append(q)
    manifest=[];search=[]
    for key,qs in chapters.items():
        chunks=[];batch=[];size=0
        for q in qs:
            clean={k:v for k,v in q.items() if not k.startswith('raw_')}
            n=len(json.dumps(clean,ensure_ascii=False).encode())
            if batch and size+n>220000:
                chunks.append(batch);batch=[];size=0
            batch.append(clean);size+=n
            search.append([q['id'],key,plain(q['question_html'])[:150],q['type'],q['marks']])
        if batch:chunks.append(batch)
        paths=[]
        for i,chunk in enumerate(chunks):
            name=f'{key}-{i+1}.json';(OUT/name).write_text(json.dumps(chunk,ensure_ascii=False,separators=(',',':')),encoding='utf-8');paths.append('assets/qbank/'+name)
        books=list(dict.fromkeys(q['book_key'] for q in qs))
        if key=='csv':books.append('csv')
        pdfs=list(dict.fromkeys(q['pdf'] for q in qs))
        if key=='csv':pdfs.append('CBSE_Class12_CSV_QuestionBank.pdf')
        if key=='sql':pdfs.append('CBSE_Class12_SQL_Exercise_Bank.pdf')
        note=''.join(notes.get(b,'') for b in dict.fromkeys(books))
        if key in chapter_notes:note=chapter_notes[key]
        elif qs[0]['class']==11:note=''
        note_path=f'{key}-notes.html';(OUT/note_path).write_text(note,encoding='utf-8')
        context=''
        if key=='sql':
            source=(SOURCE/'CBSE_Class12_Database_SQL.tex').read_text(encoding='utf-8')
            a=source.index(r'\section*{Sample tables used throughout}')
            b=source.index(r'\section*{Section A')
            context=Latex('sql-reference-tables','CBSE_Class12_Database_SQL.pdf').render(source[a:b])
        if key=='python-mysql':
            source=(SOURCE/'CBSE_Class12_Python_MySQL_Connectivity.tex').read_text(encoding='utf-8')
            a=source.index(r'\section*{Sample table used throughout}')
            b=source.index(r'\medskip',source.index(r'\end{tabular}',a))
            context=Latex('python-mysql-reference-table','CBSE_Class12_Python_MySQL_Connectivity.pdf').render(source[a:b])
        context_path=f'{key}-context.html';(OUT/context_path).write_text(context,encoding='utf-8')
        manifest.append(dict(key=key,title=qs[0]['chapter_title'],cls=12 if key=='board-pattern' else qs[0]['class'],classes=[11,12] if key=='board-pattern' else [qs[0]['class']],count=len(qs),chunks=paths,pdfs=list(dict.fromkeys(pdfs)),notes='assets/qbank/'+note_path,context='assets/qbank/'+context_path))
    (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    report=dict(books=table,total_source=len(all_records),unique=len(records),merges=merges,issues=list({json.dumps(x,sort_keys=True):x for x in ISSUES}.values()),diagrams=DIAGRAMS)
    (OUT/'import-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    for t in table: print('{book}: {expected} expected / {imported} imported / {duplicates} merged'.format(**t))
    print('Total:',len(all_records),'Unique:',len(records),'Issues:',len(report['issues']),'Diagrams:',len(DIAGRAMS))


if __name__=='__main__':main()
