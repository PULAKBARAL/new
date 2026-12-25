"""Build the chapter hub from imported books and preserve existing board URLs.
Run import_tex_books.py first. Original pages are retained in sources/html.
"""
from pathlib import Path
import html
import json
import re
import shutil
from html_content import Parser
import build_extra
import references
import runnable
from outside_syllabus import OUTSIDE
from chapter_info import ABOUT, WORDS, UNITS, TOOL_WORDS, unit_of

ROOT=Path(__file__).resolve().parents[1]


def read_options(q):
    """Older website questions keep options as plain text. Read them so that they can be marked for the student."""
    if q['type']!='mcq' or q.get('options'):return
    m=re.search(r'<ul>((?:<li>\([a-d]\).*?</li>)+)</ul>',q['question_html'],re.S)
    a=re.match(r'\s*(?:Answer|Solution)?\s*:?\s*\(([a-d])\)',re.sub('<[^>]+>','',q['answer_html']).strip())
    if not m or not a:return
    options=re.findall(r'<li>\([a-d]\)\s*(.*?)</li>',m[1],re.S);k='abcd'.index(a[1])
    plain=lambda x:re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>','',x))).strip()
    if k>=len(options) or plain(options[k])[:12] not in plain(q['answer_html']):return
    q['options'],q['correct']=options,k
    q['question_html']=q['question_html'].replace(m[0],'<ol type="a">'+''.join('<li>'+o+'</li>' for o in options)+'</ol>')


AR_OPTIONS=['Both A and R are true and R is the correct explanation of A.','Both A and R are true but R is not the correct explanation of A.','A is true but R is false.','A is false but R is true.']
AR_CHECK=[r'both.*true.*(?<!not )(the |a )?(correct )?expla',r'both.*true.*not',r'a is true.*r is (false|incorrect)|r is false',r'a is false.*r is true']
plain_text=lambda h:re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>',' ',h))).strip()


# Types that no rule can find, each checked by reading the question.
REVIEWED_TYPES={**dict.fromkeys(['binary-csv-q179','csv-q71','functions-q91','python-mysql-q38','python-mysql-q39','python-mysql-q40','python-mysql-q41','stack-q16','stack-q17','stack-q44','stack-q45','stack-q46'],'program'),'class11-q2.19':'very-short','functions-q86':'predict-output'}
# Marks given by this site (not by a book) that did not fit the question: five parts of one mark each.
REVIEWED_MARKS={'q-bnet-50':5,'q-bnet-51':5,'q-bnet-53':5,**{'q-bsql-%d'%n:1 for n in range(58,70)}}  # one query is 1 mark, as in the CBSE paper and in the question book (sql-q64: four queries, 4 marks)
# Words that are right in the printed book but not on a page. The book files are not changed.
WEB_WORDS=[('binary-csv-q43','holds the five records given at the front of this book','holds the five records shown with this question'),
 ('python-mysql-q48','(sample table at the start of this book)','(the table is shown with this question)'),
 ('text-files-q78','is as given at the start of this book','is as shown with this question'),
 ('python-mysql-q14','Q in Section H creates the table PRODUCT this way','Q 46 creates the table PRODUCT this way'),
 ('binary-csv-q87','The reason is explained in full in Section C.','The reason is explained in full in Q 105.'),
 ('binary-csv-q95','see Section C.','see Q 105.'),('binary-csv-q96','see Section E.','see Q 127.'),('text-files-q39','in Q52 of this book','in Q 52')]


def web_words(qs,home):
    """"Q 105" becomes a link to this question, also when it is in another chapter."""
    for q in qs:
        if q.get('context_html'):q['context_html']=q['context_html'].replace('All three questions use this file','This question uses the file')  # here every question shows the file itself
        for i,old,new in WEB_WORDS:
            if i!=q['id']:continue
            part=next(p for p in ('question_html','answer_html') if re.search(re.sub(r'\\?\s+',r'\\s+',re.escape(old)),q[p]))
            q[part]=re.sub(re.sub(r'\\?\s+',r'\\s+',re.escape(old)),new,q[part],count=1)
        if q.get('legacy_page') or not q.get('book_key'):continue
        def link(m):
            to=q['book_key']+'-q'+m[1]
            return m[0] if to not in home else '<a href="'+('' if home[to]==home[q['id']] else 'chapter-'+home[to]+'.html')+'#'+to+'">Question '+m[1]+'</a>'
        q['answer_html']=re.sub(r'\bQ (\d+)\b',link,q['answer_html'].replace('\xa0',' ') if re.search(r'\bQ\xa0\d',q['answer_html']) else q['answer_html'])


ALSO={'binary-csv-q164':[3]}  # (d) is false as well: input() raises EOFError, too
TWIN={'board-pattern-q10':'class11-q12.10','board-pattern-q11':'class11-q12.11'}  # the same question in two books: never both in one test
AFTER={'binary-csv-q48':'binary-csv-q47','binary-csv-q81':'binary-csv-q80','q-bfh-70':'q-bfh-69'}  # these start with "the previous question"; filters can hide it
# The older pages say in a heading what kind of question follows.
PAGE_TYPES={'Error Identification':('error-correction',''),'Output-Based Questions':('predict-output',''),'Fill in the Blanks':('very-short','Fill in the blank'),'True / False':('very-short','True or false'),'Find and Correct the Statement':('very-short','Correct the statement')}


def tidy(q,cls):
    """Make every question easier to use on a phone. The wording of the question does not change."""
    for part in ('question_html','answer_html'):
        q[part]=re.sub(r"``([^<`]{1,120}?)(?:&#x27;&#x27;|'')",r'“\1”',q[part])
    q['question_html']=re.sub(r'<em>\(Pattern of SQP[^<]*</em>\s*(<br\s*/?>)?\s*','',q['question_html'])
    q['question_html']=re.sub(r'<p>[^<]{0,40} · \d mark\(s\) · \w+</p>\s*','',q['question_html'])
    if q['type']=='assertion-reason':q['question_html']=q['question_html'].replace('<strong>A:</strong>','<strong>Assertion (A):</strong>',1).replace('<strong>R:</strong>','<strong>Reason (R):</strong>',1)  # the same form everywhere, as in the CBSE paper
    if '<summary' not in q['answer_html']:q['answer_html']=re.sub(r'</?details[^>]*>','',q['answer_html']).strip()  # an empty fold hid these answers
    inline=re.search(r'<h3>(.*?)\s*\(a\)\s*(.*?)\s*\(b\)\s*(.*?)\s*\(c\)\s*(.*?)\s*\(d\)\s*(.*?)</h3>',q['question_html'],re.S)
    if q['type']=='mcq' and not q.get('options') and inline:
        q['question_html']='<h3>'+inline[1]+'</h3>';q['options']=list(inline.groups()[1:]);q['correct']='abcd'.index(re.match(r'\s*\(([a-d])\)',plain_text(q['answer_html']))[1])
    listed=re.search(r'<ol type="a">((?:<li>.*?</li>\s*)+)</ol>',q['question_html'],re.S)
    if q['type']=='predict-output' and q['marks']==1 and not q.get('options') and listed and re.match(r'\s*\([a-d]\)',plain_text(q['answer_html'])):
        q['type'],q['options'],q['correct']='mcq',re.findall(r'<li>(.*?)</li>',listed[1],re.S),'abcd'.index(re.match(r'\s*\(([a-d])\)',plain_text(q['answer_html']))[1])
    if q['type']=='assertion-reason' and not q.get('options'):
        # The four choices are always the same, so they can be shown as buttons and marked.
        text=plain_text(q['answer_html']);k='abcd'.index(re.search(r'\(([a-d])\)',text[:60])[1])
        assert re.search(AR_CHECK[k],text.split(')',1)[1][:140].lower().replace('assertion','a').replace('reason','r')) or len(text)<20,(q['id'],k,text[:140])
        q['question_html']=re.sub(r'<ol type="a">(?:(?!</ol>).)*[Bb]oth (?:(?!</ol>).)*</ol>','',q['question_html'],flags=re.S)
        q['question_html']=re.sub(r'(?:<br>)?\s*Choose:\s*\(a\) Both A and R.*?A is false but R is true\.','',q['question_html'],flags=re.S)
        q['options'],q['correct']=AR_OPTIONS,k
    if q['type']=='very-short' and (cls==11 or (q['marks'] or 0)>=3):
        text=plain_text(q['question_html'])
        if re.search(r'\b(write|develop|create)\b.{0,60}\b(program|function|script|python code)\b',text,re.I) and '<pre' in q['answer_html']:q['type']='program'
        elif cls==11 and q['marks'] and q['marks']>=4:q['type']='case-study'
    if q['type']=='very-short' and (q['marks'] or 0)>=4:q['type']='case-study'
    if q.get('legacy_page')=='board_revision.html':
        lines=re.fullmatch(r'\s*<h3>(.*)</h3>\s*',q['question_html'],re.S);lines=lines[1].split('<br>') if lines else []
        if q['type']=='error-correction' and len(lines)>2 and any(x.startswith('    ') for x in lines):  # a program without its spaces cannot be read
            q['question_html']='<pre><code class="language-python">'+'\n'.join(lines[:-1])+'</code></pre><h3>'+lines[-1]+'</h3>'
        q['answer_html']=re.sub(r'<p>Output \(final newline included\):</p><pre><code>(.*?)\n?</code></pre>',r'<p class="block-label">Output</p><pre class="book-output"><code>\1</code></pre>',q['answer_html'],flags=re.S)
        if q['type']=='very-short' and re.match(r'(True|False)\b',plain_text(q['answer_html'])):q['kind']='True or false'
    q['type']=REVIEWED_TYPES.get(q['id'],q['type'])
    if q['id'] in REVIEWED_MARKS:q['marks']=REVIEWED_MARKS[q['id']]
    if q['id'] in OUTSIDE and 'not named in the CBSE syllabus' not in q['question_html']:q['outside']=True
    if q['id'] in AFTER:q['after']=AFTER[q['id']]
    if q['id'] in TWIN:q['twin']=TWIN[q['id']]
    if q['id'] in ALSO:q['also']=ALSO[q['id']]
    references.attach(q)


def number(qs,book_count):
    """A short name for each question. Numbers of the question book are kept, so "Question 12" is the same in the PDF."""
    books=[q['book'] for q in qs[:book_count]];main=max(set(books),key=books.count) if books else None;extra=0
    for q in qs:
        if q['book']==main and not q.get('legacy_page'):q['label']='Question '+str(q['source_number'])
        else:extra+=1;q['label']='Extra question '+str(extra)


TYPES=[('Multiple choice','mcq'),('Assertion and reason','assertion-reason'),('Short answer','very-short,short-answer'),('Difference between','distinguish'),('Find the output','predict-output'),('Find the errors','error-correction'),('Write a program','program'),('Long answer','case-study')]
DATA=ROOT/'assets/qbank'
ARCHIVE=ROOT/'sources/html'
E=html.escape
LEGACY_MAP={'fund':'getting-started-with-python','flow':'flow-of-control','str':'strings','list':'lists','tuple':'tuples','dict':'dictionaries','func':'functions','exc':'exceptions','file':'text-files','stack':'stack','net':'networks','db':'sql','pysql':'python-mysql','set':'lists'}
LESSONS={
 'getting-started-with-python':['Python_Basic_PartI.html'], 'flow-of-control':['Python_Basic_PartII.html','Python_loop_questions.html'],
 'strings':['Python_Basic_PartII.html'],'lists':['Python_Basic_PartII.html'],'tuples':['Python_Basic_PartII.html'],'dictionaries':['Python_Basic_PartII.html'],
 'introduction-to-python-modules':['python_Function.html'],'functions':['python_Function.html','python_Function_questions.html'],
 'text-files':['python_File_handling_text.html','python_File_handling_questions.html'],'binary-files':['python_File_handling_binary.html'],
 'csv':['python_File_handling_csv.html'],'stack':['python_stack_questions.html'],'networks':['python_network.html'],'sql':['python_SQL.html','SQL_questions.html'],'python-mysql':['Python_SQL_Interface.html'],
 'exceptions':['python_File_handling_text.html'], 'board-pattern':['Python_Revision.html']}
SYLLABUS = 'https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/Computer_Science_SecP2_2026-27.pdf'
SAMPLE_PAPER = 'https://cbseacademic.nic.in/web_material/SQP/ClassXII_2026_27/ComputerScience-SQP.pdf'


THEORY = ROOT / 'sources/theory'  # original (July 2026) lessons in their original look


# The short lesson (sources/learn, in simple English) is one part of these lessons. The text tells what the original lesson does not have.
SHORT = {'networks': 'XML and web hosting', 'sql': 'SHOW DATABASES, USE, SHOW TABLES, and adding or removing a primary key', 'strings': 'len(), startswith(), partition() and more methods', 'lists': 'loops, len(), +, in, copies, min(), max() and sum()',
         'tuples': 'tuple(), min(), max() and sum()', 'dictionaries': 'len(), min(), max() and sorted()', 'getting-started-with-python': 'l-value and r-value, and logical errors', 'python-mysql': 'format() in a query',
         'stack': 'the 3-mark board question, a push function and a pop function that share one stack', 'exceptions': 'exceptions in every kind of program, not only in files'}
# The first part of lessons that had only one part.
FIRST = {'strings': 'Strings', 'dictionaries': 'Dictionaries', 'exceptions': 'Exceptions in files', 'tuples': 'Tuples'}
PART = '<section class="theory-section theory-basics" id="%s" tabindex="-1"><div class="question-block"><div class="space-y-4">'


def split_lists_and_tuples(key, lesson):
    """The original lesson has lists and tuples in one part. Each chapter begins with its own topic. No word is changed."""
    start = lesson.index('<h3 class="text-xl font-semibold text-blue-300 pt-4">Lists (')
    middle = lesson.index('<h3 class="text-xl font-semibold text-blue-300 pt-4">Tuples (')
    close = '</div>\n                </div></section>'
    end = lesson.index(close, middle)
    lists, tuples = lesson[start:middle], lesson[middle:end]
    if key == 'lists':
        lesson = lesson[:middle] + close + '\n' + PART % 'learn-tuples-text' + tuples + lesson[end:]
        return lesson.replace('4. Lists &amp; Tuples</a>', 'Lists</a><a href="#learn-tuples-text">Tuples</a>', 1)
    return lesson[:start] + tuples + close + '\n' + PART % 'learn-lists-text' + lists + lesson[end:]


def cards(table, short=False):
    """Tables with examples of code are too wide for a phone. There each row becomes a card (see .cards in theory.css)."""
    names = [plain_text(h) for h in re.findall(r'<th[^>]*>(.*?)</th>', table[0], re.S)]
    last = [plain_text(re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)[-1]) for r in re.findall(r'<tr.*?</tr>', table[0], re.S) if '<td' in r]
    wide = short and len(names) > 2 and max(map(len, last), default=0) > 24
    if not names or not wide and 'Example' not in names[-1] and names[0] != 'Regular loop approach': return table[0]
    out = table[0].replace('<table class="', '<table class="cards ', 1) if '<table class="' in table[0] else table[0].replace('<table', '<table class="cards"', 1)

    def row(r):
        n = iter(names)
        return re.sub(r'<td', lambda m: '<td data-label="' + html.escape(next(n)) + '"', r[0])
    return re.sub(r'<tr.*?</tr>', row, out, flags=re.S)


def render_theory(key, title=''):
    """Return the original lesson for a chapter, or '' when the old site had none."""
    source = THEORY / (key + '.html')
    if not source.exists():
        return ''
    lesson = source.read_text(encoding='utf-8')
    if key in ('lists', 'tuples'): lesson = split_lists_and_tuples(key, lesson)
    lesson = re.sub(r'<table.*?</table>', cards, lesson, flags=re.S)
    if key == 'lists': lesson = lesson.replace('7. Sets</a>', '7. Sets (not in the syllabus)</a>', 1)
    if key not in SHORT: return lesson
    if key in FIRST:
        first = re.search(r'<section class="theory-section[^>]* id="([^"]+)"', lesson)[1]
        links = '<a href="#' + first + '">' + FIRST[key] + '</a>' + ('<a href="#learn-lists-text">Lists</a>' if key == 'tuples' else '')
        assert ' theory-single"><div class="theory-body">' in lesson
        lesson = lesson.replace(' theory-single"><div class="theory-body">', '"><nav class="theory-nav" aria-label="Lesson sections">' + links + '</nav><div class="theory-body">', 1)
    link = '<a href="#learn-short">Short lesson</a>'
    part = '<section class="theory-section short-lesson" id="learn-short" tabindex="-1"><h2>Short lesson: ' + html.escape(title) + '</h2><p class="meta">In simple English. It also has: ' + SHORT[key] + '.</p>' + render_lesson(key) + '</section>\n'
    if key == 'lists':  # before tuples and sets
        lesson = lesson.replace('<a href="#learn-tuples-text">', link + '<a href="#learn-tuples-text">', 1)
        at = lesson.index(PART % 'learn-tuples-text')
    else:
        lesson = lesson.replace('</nav>', link + '</nav>', 1)
        at = lesson.rindex('</div></article>')
    lesson = lesson[:at] + part + lesson[at:]
    return '<p class="easy-way">Do you want an easier start? Read the <a href="#learn-short">short lesson in simple English</a> first.</p>' + lesson


def render_lesson(key):
    """Build a static lesson. Its section links must never request question data."""
    source = (ROOT / 'sources/learn' / (key + '.html')).read_text(encoding='utf-8')
    lead, sections = source.split('</p>', 1)
    links = []

    def heading(match):
        title = match[1]
        anchor = 'learn-' + re.sub('[^a-z0-9]+', '-', title.lower()).strip('-')
        links.append(f'<li><a href="#{anchor}">{title}</a></li>')
        return f'<h2 id="{anchor}" tabindex="-1">{title}</h2>'

    body = re.sub(r'<h2>([^<]+)</h2>', heading, sections)
    body = re.sub(r'<table.*?</table>', lambda t: cards(t, True), body, flags=re.S)
    sources = f'<a href="{SYLLABUS}">CBSE Computer Science (083) syllabus, 2026–27</a>'
    if key == 'board-pattern':
        sources += f' · <a href="{SAMPLE_PAPER}">Official Class 12 sample paper</a>'
    return ('<article class="learn-guide">' + lead + '</p>'
            '<nav aria-label="In this lesson" class="learn-index"><strong>In this lesson</strong>'
            '<ol>' + ''.join(links) + '</ol></nav>' + body +
            '<p class="meta">' + sources + '</p></article>')


def dump(path,value):path.write_text(json.dumps(value,ensure_ascii=False,separators=(',',':')),encoding='utf-8')


NAV=[('python.html','Chapters'),('mock-test.html','Mock papers'),('python-lab.html','Run code'),('my-revision.html','My revision')]
TOOLS=[('mock-test.html','Mock papers','A full paper of 70 marks, or a short test of 20 marks'),('my-revision.html','My revision','The questions you got wrong, to try again'),('python-lab.html','Python Lab','Type a Python program and run it'),('sql-lab.html','SQL Lab','Type a MySQL query and see the result'),('quick-reference.html','Quick reference','Methods, file modes and SQL on one page'),('practical.html','Practical and viva','Programs for your file and viva questions'),('syllabus.html','Syllabus checklist','Tick the topics you have finished')]


def menu(page):
    """The Menu button on every page: all tools and all chapters, so that any page is two taps away."""
    link=lambda h,t:'<a href="'+h+'"'+(' aria-current="page"' if h==page else '')+'>'+E(t)+'</a>'
    chapters=json.loads((DATA/'chapters.json').read_text(encoding='utf-8'));out='<h2>Practise and revise</h2><div class="menu-links">'+''.join(link(h,t) for h,t,_ in TOOLS)+'</div>'
    for cls in (12,11):
        out+='<h2>Class '+str(cls)+' chapters</h2><div class="menu-links">'+''.join(link('chapter-'+c['key']+'.html',c['title']) for c in chapters if cls in c.get('classes',[c['cls']]))+'</div>'
    return '<details class="menu"><summary>Menu</summary><div class="menu-panel"><p class="menu-top"><a href="python.html">Home</a> <a href="../index.html">All subjects</a> <button type="button" id="theme-toggle">Dark screen</button></p>'+out+'</div></details>'
SITE='https://pulakbaral.github.io/home/Python/'
THEME_START="<script>try{document.documentElement.dataset.theme=localStorage.getItem('sh-theme')==='dark'?'dark':'light'}catch(e){}</script>"
ICONS='<link rel="icon" href="assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="assets/icon-192.png"><link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#116657">'


def shell(title,body,config,page='',description='',scripts=()):
    """One frame for every page: navigation, theme, offline support and page details for search engines."""
    theory='class="old-theory' in body
    description=description or 'CBSE Computer Science (083), Classes 11 and 12: chapter notes, practice questions with answers, mock papers and code you can run.'
    head='<meta name="description" content="'+E(description)+'"><title>'+E(title)+' | Python Study Hub</title>'
    if page:head+='<link rel="canonical" href="'+SITE+page+'"><meta property="og:type" content="website"><meta property="og:title" content="'+E(title)+'"><meta property="og:description" content="'+E(description)+'"><meta property="og:url" content="'+SITE+page+'"><meta property="og:image" content="'+SITE+'assets/icon-512.png">'
    config=dict(config,v='__V__')
    nav=''.join('<a href="'+h+'"'+(' aria-current="page"' if h==page or (h=='python-lab.html' and page=='sql-lab.html') else '')+'>'+t+'</a>' for h,t in NAV)
    return ('<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+THEME_START+head+ICONS
        +'<link rel="stylesheet" href="assets/chapters.css?v=__V__">'+('<link rel="stylesheet" href="assets/theory.css?v=__V__"><script src="assets/theory.js?v=__V__" defer></script>' if theory else '')
        +'<script src="assets/chapters.js?v=__V__" defer></script><script src="assets/shell.js?v=__V__" defer></script>'+''.join('<script src="assets/'+x+'?v=__V__" defer></script>' for x in scripts)
        +'</head><body><a class="skip" href="#main">Skip to content</a><header class="topbar"><div class="topline"><a class="brand" href="python.html">Pulak’s Study Hub <span>Computer Science</span></a><nav class="mainnav" aria-label="Main">'+nav+'</nav>'+menu(page)+'</div></header><main class="wrap" id="main">'+body
        +'<noscript><p>Turn on JavaScript for practice, saved progress and running code. The lesson links and PDFs work without it.</p></noscript><p id="status" class="status" role="status"></p><footer class="footer">Made by a teacher for practice. This is not an official CBSE site. Your progress is saved only on this device. <a href="my-revision.html#backup-title">Copy it to another device</a> · <a href="../index.html">All subjects</a></footer></main><script type="application/json" id="chapter-config">'
        +json.dumps(config,ensure_ascii=False).replace('</',r'<\/')+'</script></body></html>')


def serialize(n, excluded=None):
    if isinstance(n,str):return E(n)
    if n.tag in ('button','script','style') or (excluded and excluded(n)):return ''
    if n.tag=='pre' and 'out-box' in n.attrs.get('class',''):return '<pre class="book-output">'+''.join(serialize(c,excluded) for c in n.children)+'</pre>'
    lang=re.search(r'language-(?:python|sql)',n.attrs.get('class','')) if n.tag=='code' else None
    if lang:return '<code class="'+lang[0]+'">'+''.join(serialize(c,excluded) for c in n.children)+'</code>'
    attrs=''.join(' '+k+'="'+E(v or '',quote=True)+'"' for k,v in n.attrs.items() if k in ('href','src','alt','colspan','rowspan','type'))
    children=''.join(serialize(c,excluded) for c in n.children)
    if n.tag in ('img','br','hr'):return '<'+n.tag+attrs+'>'
    return '<'+n.tag+attrs+'>'+children+'</'+n.tag+'>'


def main():
    ARCHIVE.mkdir(parents=True,exist_ok=True)
    manifest=json.loads((DATA/'manifest.json').read_text(encoding='utf-8'))
    by={c['key']:c for c in manifest}
    bank=json.loads((ROOT/'assets/qbank-data.js').read_text(encoding='utf-8').split('=',1)[1].strip().rstrip(';'))
    for name in ['python.html','question_bank.html']+[p[0] for p in bank['pages'] if p[0].startswith('board_')]:
        if not (ARCHIVE/name).exists():shutil.copy2(ROOT/name,ARCHIVE/name)
    legacy={k:[] for k in by};board_rows={k:[] for k in by};redirects={};near=[]
    cache={};headings={}
    for row in bank['q']:
        ck=LEGACY_MAP[bank['chapters'][row[0]]['k']]
        if ck=='text-files':
            topic=bank['chapters'][row[0]]['topics'][row[1]].lower()
            if 'binary' in topic:ck='binary-files'
            elif 'csv' in topic:ck='csv'
        page,title=bank['pages'][row[3]]
        if not page.startswith('board_'):
            legacy[ck].append({'id':row[4],'page':page,'preview':row[5],'type':bank['types'][row[2]]});continue
        if page not in cache:
            s=(ARCHIVE/page).read_text(encoding='utf-8');cache[page]=Parser(s).root;head=''
            for m in re.finditer(r'<h2>([^<]+)</h2>|id="(q-[\w-]+)"',s):
                if m[1]:head=html.unescape(m[1])
                else:headings[m[2]]=head
        root=cache[page];node=next(n for n in root.all(lambda n:n.attrs.get('id')==row[4]))
        is_answer=lambda n:n.tag=='details' or any(x in n.attrs.get('class','').split() for x in ('solution','ans-box','answer'))
        answers=node.all(is_answer)
        assert answers,(page,row[4],'No answer')
        answer=''.join(serialize(n,lambda x:x.tag=='summary') for n in answers)
        prompt=''.join(serialize(c,is_answer) for c in node.children)
        typ={'MCQ':'mcq','Assertion & Reason':'assertion-reason','Programming':'program','Output-Based':'predict-output','Output / Error Finding':'predict-output','Error Identification':'error-correction','SQL Queries':'program','Case Study':'case-study'}.get(bank['types'][row[2]],'very-short')
        q=dict(id=row[4],book=title,chapter=ck,section='Existing board practice',type=typ,marks=row[7]['marks'],marks_editorial=True,**{'class':bank['chapters'][row[0]]['cls']},sqp=None,question_html=prompt,answer_html=answer,options=[],correct=None,pdf=None,source_number=row[4].rsplit('-',1)[1],legacy_page=page)
        if headings[row[4]] in PAGE_TYPES:
            q['type'],kind=PAGE_TYPES[headings[row[4]]]
            if kind:q['kind']=kind
        board_rows[ck].append(q);redirects.setdefault(page,{})[row[4]]=ck
    references.write()
    # Keep legacy links available without loading their full questions.
    search=[];all_records=[];extra=build_extra.load()
    home={q['id']:c['key'] for c in manifest for chunk in c['chunks'] for q in json.loads((ROOT/chunk).read_text(encoding='utf-8'))}
    for rows in board_rows.values():
        for q in rows:read_options(q)
    for c in manifest:
        qs=[]
        for chunk in c['chunks']:qs+=json.loads((ROOT/chunk).read_text(encoding='utf-8'))
        book_count=len(qs)
        # Reviewed near matches: identical tasks; retain every original explanation.
        reviewed={'q-bfn-47':'functions-q41','q-bex-54':'exceptions-q46'}
        for old in board_rows[c['key']]:
            canonical=next((q for q in qs if q['id']==reviewed.get(old['id'])),None)
            if canonical:
                canonical.setdefault('aliases',[]).append(old['id'])
                canonical.setdefault('answer_variants',[]).append({'book':old['book'],'answer_html':old['answer_html']})
                canonical.setdefault('legacy_sources',[]).append({'page':old['legacy_page'],'id':old['id']})
            else:qs.append(old)
        if c['key']=='networks':
            canonical=next(q for q in qs if q['id']=='networks-q40')
            old=next((r for r in legacy[c['key']] if r['id']=='q-net-264'),None)
            if old:
                original=Parser((ROOT/old['page']).read_text(encoding='utf-8')).root
                n=next(n for n in original.all(lambda n:n.attrs.get('id')==old['id']))
                answers=n.all(lambda n:'solution' in n.attrs.get('class','').split())
                canonical.setdefault('answer_variants',[]).append({'book':'Original networks lesson','answer_html':''.join(serialize(a) for a in answers)})
                canonical.setdefault('aliases',[]).append(old['id'])
                canonical.setdefault('legacy_sources',[]).append({'page':old['page'],'id':old['id']})
                legacy[c['key']].remove(old)
        qs+=[dict(q,chapter_title=c['title']) for q in extra.get(c['key'],[])]
        for q in qs:tidy(q,c['cls'])
        web_words(qs,home)
        number(qs,book_count)
        if c['cls']==11:qs.sort(key=lambda q:not (q['correct'] is not None and (q['marks'] or 1)==1))  # beginners: first the easy questions that the site marks
        for q in qs:
            kind='errors' if q['type']=='error-correction' or (q.get('legacy_page') and q['type']=='predict-output' and not re.search(r'\.(txt|csv|dat)|mysql',q['question_html'],re.I)) else bool(q.get('legacy_page'))
            for part in ('question_html','answer_html'):q[part]=runnable.mark(q[part],kind,data=q.get('data',''))
        c['book_count']=book_count;c['count']=len(qs);c['ids']=[q['id'] for q in qs]
        chunks=[];batch=[];size=0
        for q in qs:
            n=len(json.dumps(q,ensure_ascii=False).encode())
            if batch and size+n>210000:chunks.append(batch);batch=[];size=0
            batch.append(q);size+=n
            search.append([q['id'],c['key'],plain_text(re.sub(r'<ol type="a">.*',' ',re.sub(r'<em>\(Pattern of SQP[^<]*</em>','',q['question_html']),flags=re.S) if q.get('options') else q['question_html'])[:180],q['type'],q['marks']])
        if batch:chunks.append(batch)
        c['chunks']=[]
        for i,chunk in enumerate(chunks):
            name=f'assets/qbank/{c["key"]}-study-{i+1}.json';dump(ROOT/name,chunk);c['chunks'].append(name)
        all_records+=qs
        search.extend([r['id'],r['page'],r['preview'][:180],r['type'],None] for r in legacy[c['key']])
    search_paths=[]
    for i in range(0,len(search),600):
        path=f'assets/qbank/search-{i//600+1}.json';dump(ROOT/path,search[i:i+600]);search_paths.append(path)
    # Syllabus order: programming, then networks, then database; board practice last.
    order=['functions','exceptions','text-files','binary-files','csv','stack','networks','sql','python-mysql','board-pattern']
    manifest.sort(key=lambda c:(c['cls'],order.index(c['key']) if c['key'] in order else -1))
    dump(DATA/'chapters.json',manifest)
    for index,c in enumerate(manifest):
        key=c['key'];title=c['title']
        name,marks=unit_of(key,c['cls'])
        unit=name+(' (unit total: '+str(marks)+' marks)' if marks else '')
        if key=='board-pattern':unit='Questions like the CBSE sample paper'
        c['unit']=unit
        original_theory=render_theory(key,title)
        learn=original_theory or render_lesson(key)
        learn+='<p class="after-lesson"><a class="action primary" href="#practise">Now practise: '+str(c['count'])+' questions &rarr;</a></p>'
        learn+='<div class="learn-references">'
        lessons=LESSONS.get(key,[])
        if lessons:
            learn+='<h2>More on this chapter</h2>'
            for lesson in lessons:
                root=Parser((ROOT/lesson).read_text(encoding='utf-8')).root
                # Only learning sections: sections containing question IDs remain in the practice links.
                sections=root.all(lambda n:(set(n.attrs.get('class','').split()) & {'content-section','tab-content'} or n.tag=='section') and not n.all(lambda x:x.attrs.get('id','').startswith('q-')) and bool(n.all(lambda x:x.tag in ('h2','h3'))))
                selected_ids={'strings':{'sec5'},'lists':{'sec4'},'tuples':{'sec4'},'dictionaries':{'sec6'},'flow-of-control':{'sec2','sec3'},'introduction-to-python-modules':{'modules'},'exceptions':{'exception_handling'}}
                if key in selected_ids:sections=[n for n in sections if n.attrs.get('id') in selected_ids[key]]
                # Avoid rendering nested selected sections twice.
                chosen=[]
                for n in sections:
                    parent=n.parent
                    while parent and parent not in sections:parent=parent.parent
                    if parent is None:chosen.append(n)
                content=''.join(serialize(n,lambda x:x.tag in ('nav','aside')) for n in chosen)
                if content.strip() and not original_theory:
                    file='assets/qbank/lesson-'+key+'-'+Path(lesson).stem+'.html';(ROOT/file).write_text(content,encoding='utf-8')
                    learn+='<details data-lesson="'+file+'"><summary>'+E(dict(bank['pages']).get(lesson,lesson))+' (opens here)</summary><div class="lesson-content"></div></details>'
            learn+='<p>Older pages, with some more questions:</p><ul>'+''.join('<li><a href="'+p+'">'+E(dict(bank['pages']).get(p,p))+'</a></li>' for p in lessons)+'</ul>'
        notes=(ROOT/c['notes']).read_text(encoding='utf-8')
        if notes:
            learn+='<details><summary>Short notes for revision</summary>'+notes+'</details>'
        if key=='board-pattern':
            original=Parser((ARCHIVE/'board_revision.html').read_text(encoding='utf-8')).root
            learn+='<details><summary>Python revision by topic</summary>'
            for sec in original.all(lambda n:n.tag=='section' and n.attrs.get('id') in ('syllabus','notes')):learn+=serialize(sec)
            learn+='</details>'
        learn+='</div>'
        context=(ROOT/c['context']).read_text(encoding='utf-8')
        if context:context='<details class="tables-note"><summary>See the tables used in these questions</summary>'+context+'</details>'
        mine=[q for q in all_records if q['chapter']==key];n=lambda t:sum(q['type'] in t.split(',') for q in mine)
        marks_used=sorted({q['marks'] for q in mine if q['marks']})
        filters='<div class="filters"><label>Type of question<select id="type-filter"><option value="">All types ('+str(len(mine))+')</option>'+''.join('<option value="'+t+'">'+(label if key!='sql' or t!='program' else 'Write the query')+' ('+str(n(t))+')</option>' for label,t in TYPES if n(t))+'</select></label><label>Marks<select id="marks-filter"><option value="">Any marks</option>'+''.join('<option value="'+str(m)+'">'+str(m)+(' mark' if m==1 else ' marks')+' ('+str(sum(q['marks']==m for q in mine))+')</option>' for m in marks_used)+'</select></label></div><details class="more-filters"><summary>More ways to choose</summary><div class="filters"><label class="check"><input type="checkbox" id="pending-filter">Only questions I have not tried</label><label class="check"><input type="checkbox" id="review-filter">Only questions I got wrong</label></div><label class="searchbox">Find a word in this chapter<input type="search" id="question-search" placeholder="For example: return"></label></details>'
        more='<details><summary>'+str(len(legacy[key]))+' more questions on the older pages</summary><ul class="legacy-list">'+''.join('<li><a href="'+r['page']+'#'+r['id']+'">'+E(r['preview'][:180])+'</a></li>' for r in legacy[key])+'</ul></details>' if legacy[key] else ''
        pdfs=''.join(' · <a href="downloads/'+p+'">Question book'+(' '+str(i) if len(c['pdfs'])>1 else '')+' (PDF)</a>' for i,p in enumerate(c['pdfs'],1))
        has_board=any(q.get('sqp') for q in mine)
        body='<p class="crumb"><a href="python.html">Home</a> / <a href="python.html#class'+str(c['cls'])+'">Class '+str(c['cls'])+'</a> / '+E(title)+'</p><h1 class="chapter-title">'+E(title)+'</h1><p class="meta">'+E(unit)+'</p><p class="meta"><span id="chapter-progress">'+str(c['count'])+' questions</span>'+pdfs+'</p>'
        if key=='board-pattern':body=body.replace(' / <a href="python.html#class12">Class 12</a> / ', ' / Classes 11 and 12 / ')
        body+='<nav class="tabs'+('' if has_board else ' three')+'" role="tablist" aria-label="Study steps">'+''.join('<button type="button" role="tab" data-tab="'+t+'" id="tab-'+t+'" aria-controls="'+t+'" aria-selected="'+str(t=='learn').lower()+'">'+label+'</button>' for t,label in [('learn','Learn'),('practise','Practise'),('board','Exam style'),('test','Test')] if has_board or t!='board')+'</nav>'
        disclaimer='<p>These are new questions of the same kind as in the CBSE sample paper 2026–27. <a href="'+SAMPLE_PAPER+'">Open the official sample paper (PDF)</a></p>'
        board_links=''
        if key=='board-pattern':
            pattern=[q for q in all_records if q.get('sqp') and not q.get('legacy_page')]
            board_links='<details><summary>More questions like the sample paper, from other chapters</summary><ul>'+''.join('<li><a href="chapter-'+q['chapter']+'.html#'+q['id']+'">Like Q'+str(q['sqp'])+' of the sample paper: '+E(q['chapter_title'])+', '+q['label']+'</a></li>' for q in sorted(pattern,key=lambda q:q['sqp']))+'</ul></details>'
        panels={'learn':runnable.mark(learn,lesson=key),
            'practise':'<div id="linked" class="linked" hidden></div><div id="choose"><h2>Practise</h2>'+filters+context+'<p class="count-line"><span id="question-count" role="status"></span> <button type="button" id="reset-filters" class="link" hidden>Clear the filter</button></p></div><div id="questions"></div><button type="button" id="load-more" hidden>Show 20 more</button>'+more,
            'board':'<h2>Questions in the style of the sample paper</h2>'+disclaimer+board_links+context+'<div id="board-questions"></div>',
            'test':'<h2>Test yourself</h2><p>Ten questions of different types. Tap an option, or write your answer in your notebook and compare it with the solution. Your score is at the end.</p><button type="button" class="primary" id="start-quiz">Start the test</button><div id="quiz"></div><div id="quiz-score" aria-live="polite"></div>'}
        if not has_board:del panels['board']
        body+=''.join('<section class="panel" role="tabpanel" aria-labelledby="tab-'+t+'" id="'+t+'" data-panel="'+t+'"'+(' hidden' if t!='learn' else '')+'>'+v+'</section>' for t,v in panels.items())
        body+='<nav class="pager" aria-label="Chapter navigation">'+('<a href="chapter-'+manifest[index-1]['key']+'.html"><small>← Previous chapter</small>'+E(manifest[index-1]['title'])+'</a>' if index else '<span></span>')+('<a href="chapter-'+manifest[index+1]['key']+'.html"><small>Next chapter →</small>'+E(manifest[index+1]['title'])+'</a>' if index+1<len(manifest) else '')+'</nav>'
        (ROOT/('chapter-'+key+'.html')).write_text(shell(title,body,c,'chapter-'+key+'.html',title+' for CBSE Class '+str(c['cls'])+' Computer Science (083): notes, '+str(c['count'])+' questions with answers, board-pattern practice and a self-test.'),encoding='utf-8')
    total=str(sum(c['count'] for c in manifest));by_key={c['key']:c for c in manifest}
    home='<section class="hero"><h1>CBSE Computer Science</h1><p>Notes and '+total+' questions with answers for Classes 11 and 12.</p></section><div id="returning" class="returning" hidden></div>'
    home+='<label class="searchbox">Find a chapter or a topic<input id="hub-search" type="search" autocomplete="off" placeholder="For example: stack, loops, join"></label><div id="search-results" aria-live="polite"></div>'
    home+='<div class="switch" role="group" aria-label="Your class"><button type="button" data-class="12" aria-pressed="true">Class 12</button><button type="button" data-class="11" aria-pressed="false">Class 11</button></div>'
    for cls in (12,11):
        home+='<section id="class'+str(cls)+'" class="class-list"><h2 class="sr">Class '+str(cls)+' chapters</h2>'
        for name,marks,keys in UNITS[cls]:
            home+='<h3 class="unit">'+E(name)+(' <span>'+str(marks)+' marks</span>' if marks else '')+'</h3><ul class="chapter-rows">'
            for k in keys:
                c=by_key[k];home+='<li><a class="chapter-row" href="chapter-'+k+'.html"><strong>'+E(c['title'])+'</strong><span class="about">'+E(ABOUT[k])+'</span><span class="count" data-progress="'+k+'">'+str(c['count'])+' questions</span></a></li>'
            home+='</ul>'
        home+='</section>'
    assert sorted(k for cls in UNITS for u in UNITS[cls] for k in u[2] if k!='board-pattern')==sorted(k for k in by_key if k!='board-pattern')
    home+='<section class="exam-route"><h2>How to study a chapter</h2><ol class="steps"><li><strong>Learn:</strong> read the notes and run the programs.</li><li><strong>Practise:</strong> answer the questions and check each answer.</li><li><strong>Test:</strong> take ten mixed questions and see your score.</li></ol><p>Questions you get wrong are kept in <a href="my-revision.html">My revision</a>.</p></section>'
    home+='<section id="tools"><h2>Practise and revise</h2><div class="tools-grid">'+''.join('<a href="'+h+'"><strong>'+t+'</strong><span>'+d+'</span></a>' for h,t,d in TOOLS)+'</div></section>'
    home+='<details class="exam-route"><summary>Use this site without the Internet</summary><p>Save the notes, questions and papers on this device (about OFFLINE_MB MB).</p><p><label class="tick"><input type="checkbox" id="offline-python"> Also save Python and SQL, so that programs run without the Internet (about 15 MB more)</label></p><button type="button" class="primary" id="save-offline">Save on this device</button><p id="offline-status" role="status"></p></details>'
    home+='<details><summary>Older lesson pages</summary><ul class="legacy-list">'+''.join('<li><a href="'+p+'">'+E(t)+'</a></li>' for p,t in bank['pages'] if not p.startswith('board_'))+'</ul></details>'
    config={'tools':[[h,t,d,TOOL_WORDS[h]] for h,t,d in TOOLS],'chapters':[dict({k:c[k] for k in ('key','title','count','ids','cls')},about=ABOUT[c['key']],words=WORDS[c['key']]) for c in manifest],'search':search_paths,'pages':dict(bank['pages'])}
    for file in ('python.html','question_bank.html'):(ROOT/file).write_text(shell('Class 11 and 12 Computer Science notes and questions',home,config,'python.html',scripts=['home.js']),encoding='utf-8')
    # Source copies remain untouched; old question fragments route to their new chapter.
    for page,mapping in redirects.items():
        default=next(iter(mapping.values()))
        if page=='board_revision.html':default='board-pattern'
        fallback='<ul>'+''.join('<li id="'+qid+'"><a href="chapter-'+ck+'.html#'+qid+'">'+qid+'</a></li>' for qid,ck in mapping.items())+'</ul>'
        script='const routes='+json.dumps(mapping)+';let id="";try{id=decodeURIComponent(location.hash.slice(1))}catch(e){}const chapter=routes[id]||'+json.dumps(default)+';location.replace("chapter-"+chapter+".html#"+(routes[id]?encodeURIComponent(id):"practise"));'
        (ROOT/page).write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Continue to chapter practice</title><link rel="stylesheet" href="assets/chapters.css"></head><body><main class="wrap"><h1>This practice set is now in your chapter.</h1><p><a href="chapter-'+default+'.html#practise">Continue to chapter practice</a></p><noscript><p>Choose your saved question below.</p></noscript>'+fallback+'</main><script>'+script+'</script></body></html>',encoding='utf-8')
    old_board=ROOT/'chapter-board-paper-pattern-cbse-sample-paper-2026-27.html'
    old_board.write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Board Paper Pattern</title></head><body><p><a href="chapter-board-pattern.html">Open Board Paper Pattern</a></p><script>location.replace("chapter-board-pattern.html"+location.hash);</script></body></html>',encoding='utf-8')
    dump(DATA/'redirects.json',redirects)
    print('Built',len(manifest),'chapter pages;',len(all_records),'inline questions;',sum(map(len,legacy.values())),'preserved lesson links;',len(redirects),'redirects')


if __name__=='__main__':main()
