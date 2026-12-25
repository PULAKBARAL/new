"""Refresh question previews from HTML; include the board revision supplement."""
import json,re
from html_content import ROOT,Parser,Node

def visible(n):
    classes=n.attrs.get('class','').split()
    if n.tag in ('button','script','style','details') or any(c in classes for c in ('solution','ans-box','answer','solution-content','text-green-400','text-green-300')): return ''
    return ' '.join(c if isinstance(c,str) else visible(c) for c in n.children)

def metadata(row, data):
    chapter=data['chapters'][row[0]]
    topic=chapter['topics'][row[1]].lower()
    prompt=row[5].lower()
    kind=data['types'][row[2]]
    extension=('beyond syllabus' in topic or chapter['k']=='set' or topic=='raise & assert'
        or any(term in prompt for term in ('lambda','recursion','recursive','deepcopy','dictreader','dictwriter','csma/','checksum','parity bit','interspace','mesh topology','ring topology','cloud computing','internet of things','bluetooth','wll','cdma','tdma','fdma','subquery','nested quer'))
        or (chapter['k']=='net' and row[1] in (8,9,10))
        or (chapter['k']=='db' and row[1] == 8)
        or (chapter['k']=='exc' and any(term in prompt for term in ('assert','raise ','custom exception','else block','else clause'))))
    marks=1 if kind in ('MCQ','Fill in the Blanks','True / False','Assertion & Reason') else 3 if kind in ('Programming','SQL Queries') else 4 if kind=='Case Study' else 2
    stated=re.search(r'\b([1-5])\s*marks?\b',prompt)
    if stated: marks=int(stated[1])
    level='Foundation' if kind in ('Fill in the Blanks','True / False') else 'Analysis' if kind in ('Case Study','Output-Based','Output / Error Finding','Error Identification') else 'Application'
    guidance=('1 mark for the correct response.' if marks==1 else
        'Suggested rubric: 1 mark for the result/correction; 1 for a valid trace or explanation.' if marks==2 else
        'Suggested rubric: 1 mark for setup, 1 for core logic/query, 1 for the requested result and boundary handling.' if marks==3 else
        'Suggested rubric: allocate marks across the stated subparts; justify design choices. Adjust for the number of subparts.')
    return dict(scope='enrichment' if extension else 'core', marks=marks, level=level, guidance=guidance, editorial=True)

def main():
    path=ROOT/'assets/qbank-data.js'
    data=json.loads(path.read_text(encoding='utf-8-sig').split('=',1)[1].strip().rstrip(';'))
    cache={}
    for page,_ in data['pages']:
        source=ROOT/'sources/html'/page if page.startswith('board_') and (ROOT/'sources/html'/page).exists() else ROOT/page
        cache[page]={n.attrs['id']:n for n in Parser(source.read_text(encoding='utf-8-sig')).root.all(lambda n:'id' in n.attrs)}
    dynamic=(ROOT/'python_File_handling_questions.html').read_text(encoding='utf-8-sig')
    match=re.search(r'const qaData\s*=\s*(\[.*?\]);',dynamic,re.S)
    qa=json.loads(match[1]) if match else []
    for row in data['q']:
        page=data['pages'][row[3]][0];node=cache[page].get(row[4])
        if node: row[5]=re.split(r'\b(?:Answer|Solution)\s*:',re.sub(r'\s+',' ',visible(node)).strip(),maxsplit=1,flags=re.I)[0].strip()[:500]
        elif page=='python_File_handling_questions.html' and row[4].startswith('fhq-'):
            item=qa[int(row[4].split('-')[1])-1]
            prompt=item.get('question',item.get('q',''))
            if prompt: row[5]=re.sub(r'\s+',' ',Parser(prompt).root.text()).strip()[:500]
        topic=data['chapters'][row[0]]['topics'][row[1]]
        extension=('beyond syllabus' in topic.lower() or data['chapters'][row[0]]['k']=='set' or topic=='raise & assert')
        if extension and 'Enrichment' not in row[6]:row[6]=(row[6]+' Enrichment').strip()
    for kind in ('Output-Based','Error Identification'):
        if kind not in data['types']:data['types'].append(kind)
    page='board_revision.html'
    if not any(p[0]==page for p in data['pages']):data['pages'].append([page,'Python Board Revision 2026–27'])
    pi=next(i for i,p in enumerate(data['pages']) if p[0]==page)
    data['q']=[r for r in data['q'] if r[3]!=pi]
    mapping={'Fundamentals':('fund',3),'Strings':('str',2),'Collections':('list',1),'Modules and functions':('func',5),'Exceptions':('exc',0),'Files':('file',0),'Stacks':('stack',1)}
    precise = {
        1: ('fund',3), 2: ('fund',4), 3: ('fund',2), 4: ('fund',4),
        5: ('fund',3), 6: ('fund',4), 7: ('flow',6),
        12: ('str',0), 14: ('dict',2), 15: ('dict',0),
        16: ('dict',1), 17: ('tuple',1), 18: ('tuple',0),
        19: ('list',1), 20: ('list',2), 21: ('tuple',2),
        22: ('func',5), 23: ('func',2), 24: ('func',4),
        25: ('func',1), 26: ('func',3), 27: ('func',3), 28: ('func',8),
        36: ('file',0), 37: ('file',3), 38: ('file',2),
        39: ('file',6), 40: ('file',5), 41: ('file',6), 42: ('file',5),
        49: ('stack',2),
    }
    for q in json.loads((ROOT/'assets/board-review-cases.json').read_text(encoding='utf-8')):
        number=int(q['id'].rsplit('-',1)[1])
        key,ti=precise.get(number,mapping[q['topic']]);ci=next(i for i,c in enumerate(data['chapters']) if c['k']==key)
        data['q'].append([ci,ti,data['types'].index(q['kind']),pi,q['id'],q['prompt'],str(q['marks'])+'-mark '+q['level']])
    supplement={q['id']:q for q in json.loads((ROOT/'assets/board-review-cases.json').read_text(encoding='utf-8'))}
    for row in data['q']:
        meta=metadata(row,data)
        if row[3]==pi:
            q=supplement[row[4]]
            meta.update(scope='core',marks=q['marks'],level=q['level'],guidance='Use the question-specific explanation and marking guidance in the revealed solution.')
        row[6]=re.sub(r'\s*Enrichment\b','',row[6]).strip()
        if meta['scope']=='enrichment': row[6]=(row[6]+' Enrichment').strip()
        row[7:]=[meta]
    path.write_text('window.QBANK = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
    print('Indexed',len(data['q']),'questions')

if __name__=='__main__':main()
