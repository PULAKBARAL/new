"""Execute original practice solutions in disposable directories; validate question links."""
import json,subprocess,sys,tempfile,pickle,re
from pathlib import Path
from html_content import ROOT,Parser

def main():
    cases=json.loads((ROOT/'assets/board-review-cases.json').read_text(encoding='utf-8'))
    tested=0
    for q in cases:
        if not q['code']:continue
        with tempfile.TemporaryDirectory(prefix='cbse-python-') as folder:
            work=Path(folder)
            for name,value in q['files'].items():
                if isinstance(value,dict) and 'pickle' in value:
                    with (work/name).open('wb') as f:
                        for record in value['pickle']:pickle.dump(record,f)
                else:(work/name).write_text(value,encoding='utf-8')
            script=work/'case.py';script.write_text(q['code']+'\n'+q['checks']+'\n',encoding='utf-8')
            result=subprocess.run([sys.executable,str(script)],cwd=work,text=True,capture_output=True,timeout=5)
            assert result.returncode==0,(q['id'],result.stderr)
            if q['output'] is not None:assert result.stdout==q['output'],(q['id'],repr(result.stdout),repr(q['output']))
            tested+=1
    data=json.loads((ROOT/'assets/qbank-data.js').read_text(encoding='utf-8').split('=',1)[1].strip().rstrip(';'))
    anchors={}
    for page,_ in data['pages']:
        text=(ROOT/page).read_text(encoding='utf-8-sig')
        anchors[page]={n.attrs['id'] for n in Parser(text).root.all(lambda n:'id' in n.attrs)}
    dynamic=(ROOT/'python_File_handling_questions.html').read_text(encoding='utf-8-sig')
    qa=json.loads(re.search(r'const qaData\s*=\s*(\[.*?\]);',dynamic,re.S)[1])
    for row in data['q']:
        page=data['pages'][row[3]][0]
        if page=='python_File_handling_questions.html' and row[4].startswith('fhq-'):
            assert 1 <= int(row[4].split('-')[1]) <= len(qa),row
            continue
        assert row[4] in anchors[page],(page,row[4])
    assert len(cases)==49
    assert len({q['kind'] for q in cases})==7
    print(f'PASS: {tested} executable cases (including edge assertions); {len(data["q"])} indexed destinations checked (including dynamic file questions).')

if __name__=='__main__':main()
