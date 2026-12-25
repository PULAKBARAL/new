from html.parser import HTMLParser
from pathlib import Path
import re, json, sys
ROOT=Path(__file__).resolve().parents[1]
class Node:
    def __init__(self,tag='',attrs=(),parent=None):
        self.tag=tag; self.attrs=dict(attrs); self.parent=parent; self.children=[]
    def text(self):
        return ''.join(c if isinstance(c,str) else c.text() for c in self.children)
    def all(self, pred):
        out=[]
        for c in self.children:
            if isinstance(c,Node):
                if pred(c): out.append(c)
                out+=c.all(pred)
        return out
class Parser(HTMLParser):
    def __init__(self,s):
        super().__init__(convert_charrefs=True); self.root=Node(); self.cur=self.root; self.source=s; self.lines=[0]; self.lines += [m.end() for m in re.finditer('\n',s)]; self.feed(s)
    def handle_starttag(self,t,a):
        n=Node(t,a,self.cur); n.start=self.lines[self.getpos()[0]-1]+self.getpos()[1]; self.cur.children.append(n)
        if t not in ('area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'): self.cur=n
    def handle_endtag(self,t):
        p=self.cur
        while p.parent:
            if p.tag==t:
                p.end=self.lines[self.getpos()[0]-1]+self.getpos()[1]+len(t)+3
                self.cur=p.parent; return
            p=p.parent
    def handle_data(self,s): self.cur.children.append(s)
def tree(file): return Parser((ROOT/file).read_text(encoding='utf-8-sig')).root
def compact(n):
    if n.tag in ('style','script','nav','aside','button'): return ''
    if n.tag=='pre': return '\n```\n'+n.text()+'\n```\n'
    s=''.join(c if isinstance(c,str) else compact(c) for c in n.children)
    if n.tag in ('p','li','h1','h2','h3','h4','tr','div','section'): s+='\n'
    return s
if __name__=='__main__':
    f=sys.argv[1]; root=tree(f)
    if len(sys.argv)>2 and sys.argv[2]=='questions':
        for q in root.all(lambda n:n.attrs.get('id','').startswith('q-')):
            print('\nID',q.attrs['id'],compact(q))
    else:
        s=compact(root)
        if len(sys.argv)>2 and sys.argv[2]=='notes':
            for n in root.all(lambda n:n.attrs.get('id','').startswith('q-')): n.children=[]
            s=compact(root)
        s=re.sub(r'\n[ \t]*\n+', '\n',s)
        print(s)
