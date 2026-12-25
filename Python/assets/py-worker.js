/* Runs a student's Python program away from the page, so an endless loop can be stopped. */
import { loadPyodide } from './vendor/pyodide/pyodide.mjs';
const base = new URL('.', import.meta.url).href;
let py, ready, SQL;
const HARNESS = `
import sys, os, io, traceback, builtins, types, random
class _NeedInput(BaseException):
    def __init__(self, prompt): self.prompt = prompt
class _TooMuch(BaseException): pass
class _Out(io.TextIOBase):
    def __init__(self): self.parts=[]; self.size=0
    def writable(self): return True
    def write(self, s):
        self.size += len(s)
        if self.size > 60000: raise _TooMuch()
        self.parts.append(s); return len(s)
    def text(self): return ''.join(self.parts)
_HELP = {
 'SyntaxError':'Python could not read this line. Check for a missing colon, bracket or quote, on this line or the one above.',
 'IndentationError':'The spaces at the start of this line are wrong. Lines in the same block must begin at the same place.',
 'TabError':'Tabs and spaces are mixed. Use 4 spaces for each level.',
 'NameError':'This name has no value yet. Check the spelling and the capital letters. Text needs quotes: "Ravi".',
 'UnboundLocalError':'The function gives this variable a value, so it is local, but it is used before it has one. Add a global statement if you meant the global variable.',
 'TypeError':'The values here have the wrong type or number. Common causes: joining a string and a number, or giving too few arguments.',
 'ValueError':'The type is right but the value is not, for example int("abc").',
 'IndexError':'This position does not exist. The last index is len(...) - 1.',
 'KeyError':'This key is not in the dictionary. Test with in, or use get().',
 'ZeroDivisionError':'A number is being divided by zero.',
 'AttributeError':'This type has no method or attribute with that name. Check the spelling and the type.',
 'FileNotFoundError':'No file with this name exists. Open the Files list below to see the names.',
 'EOFError':'The end of the file was reached. With pickle.load(), catch EOFError to stop the loop.',
 'ModuleNotFoundError':'This module is not available here. math, random, statistics, csv, pickle and mysql.connector are.',
 'RecursionError':'The function keeps calling itself and never stops.',
 'UnsupportedOperation':'The file mode does not allow this. A file opened with "r" can only be read, a file opened with "w" or "a" can only be written.',
}
_MORE = [
 ('expected an indented block','Put 4 spaces before this line. Lines inside if, else, for, while and def start further to the right.'),
 ('unexpected indent','There are too many spaces at the start of this line.'),
 ('does not match any outer','The spaces at the start of this line do not agree with the lines above. Lines of the same block start at the same place.'),
 ("instead of '='",'Use == to compare two values. One = sign gives a value to a name.'),
 ("expected ':'",'Write a colon : at the end of this line. Lines with if, elif, else, for, while and def need it.'),
 ('was never closed','A bracket is opened but not closed. Write the missing bracket.'),
 ('unterminated string','The closing quote of this text is missing. A text with an apostrophe needs double quotes on both sides.'),
 ('forgot a comma','A comma or a + is missing between two values.'),
 ("'method' object",'The brackets are missing after a method, for example con.cursor() or cur.fetchall().'),
 ('builtin_function_or_method','The brackets are missing after a function or method, for example L.pop() or s.upper().'),
 ("'function' object",'The brackets are missing after the name of the function.'),
 ("has no attribute 'commit'",'commit() belongs to the connection, not to the cursor: con.commit().'),
 ("'list' object cannot be interpreted as an integer",'range() needs a whole number: range(len(L)).'),
 ("'str' object cannot be interpreted as an integer",'A whole number is needed here. input() gives a string: use int(input()).'),
 ('Missing parentheses in call','Write brackets: print("Hello").'),
 ('leading zeros','A number cannot start with 0. Write 7, not 07.'),
 ('indices must be integers','The index in [ ] must be a whole number. input() gives a string, so use int(input()).'),
 ("'list' object is not callable",'Use square brackets for one item of a list: L[0], not L(0).'),
 ("'tuple' object is not callable",'Use square brackets for one item of a tuple: t[0], not t(0).'),
 ("'dict' object is not callable",'Use square brackets for one value of a dictionary: d["key"], not d("key").'),
 ("'str' object is not callable",'A name that holds text is used like a function. Did you use str, input or print as the name of a variable?'),
 ("'tuple' object does not support item",'A tuple cannot be changed. Make a new tuple, or use a list.'),
 ("'str' object does not support item",'A string cannot be changed. Make a new string, for example with replace() or a slice.'),
 ("'int' object is not iterable",'A loop needs something with many values. To repeat n times write: for i in range(n):'),
 ('not in list','This value is not in the list. Test it first: if x in L:'),
 ('list assignment index','This index does not exist yet. Use append() to add a new item at the end.'),
 ("'list' object has no attribute",'A list has no method with this name. To add an item use append(). For the number of items write len(L).'),
 ("'tuple' object has no attribute",'A tuple cannot be changed, so it has only count() and index().'),
 ('to unpack','The number of names on the left and the number of values on the right are different.'),
 ('could not convert string to float','float() can read only a number, for example "3.5".'),
 ('invalid literal for int()','int() can read only a whole number, for example "35". For a number with a point use float().'),
 ('missing 1 required','The function needs one more value in the brackets.'),
 ("not supported between instances of 'str' and 'int'",'A string and a number cannot be compared. input() gives a string: use int(input()).'),
 ('end-relative seeks','In a text file only seek(0, 2) works from the end. Open the file with "rb" to move back from the end.'),
 ('cur-relative seeks','In a text file seek() works only from the start of the file. Open the file with "rb" for other moves.'),
 ("for -: 'str' and 'str'",'Two strings cannot be subtracted. input() gives a string: use int(input()) for a number.'),
 ('closed file','The file is already closed. Read or write before close(), or inside the with block.'),
 ('Could not process parameters','Write the values as a tuple, also for one value: (x,). The comma is needed.'),
 ('Unread result found','Some rows of the last SELECT are not read yet. Use fetchall() before the next execute().'),
 ("not supported between instances of 'int' and 'str'",'A string and a number cannot be compared. input() gives a string: use int(input()).'),
]
def _help(kind, msg, line=''):
    import re, math
    msg=str(msg)
    if kind=='SyntaxError':
        if re.match(r'\\s*else\\s+if\\b',line): return 'Python has no "else if". Write elif.'
        if re.match(r'\\s*(If|Elif|Else|For|While|Def|Return|Try|Except|Import|From|Class|With)\\b',line): return 'Python words are written in small letters: if, else, for, while, def, return.'
        if re.search(r'\\w(\\+\\+|--)\\s*$',line): return 'Python has no ++ or --. Write x = x + 1.'
        if 'Maybe you meant' in msg and '==' in msg and not re.match(r'\\s*(if|elif|while)\\b',line): return 'Only one name can stand on the left of =, for example n = n + 1. A name has no minus sign and no space: total_marks.'
        if 'invalid character' in msg and re.search('[\\u2018\\u2019\\u201c\\u201d]',msg+line): return 'This quote mark was copied from a document. Type it again on your keyboard.'
        if 'without a default' in msg: return 'Parameters with a default value come last: def f(b, a=5).'
    if kind=='NameError':
        m=re.match(r"name '(\\w+)'",msg); n=m.group(1) if m else ''
        if n in ('math','random','csv','pickle','statistics','mysql'): return 'The module '+n+' is not loaded. Write import '+(n if n!='mysql' else 'mysql.connector')+' in the first line.'
        for mod in (math,random):
            if n and not n.startswith('_') and hasattr(mod,n): return n+' is in the module '+mod.__name__+'. Write import '+mod.__name__+' and then '+mod.__name__+'.'+n+'.'
    if 'write() argument must be str, not bytes' in msg or kind=='UnicodeDecodeError' or 'bytes-like object is required' in msg: return 'The mode of the file does not fit. A binary file (.dat, pickle) needs "rb", "wb" or "ab". A text or CSV file needs "r", "w" or "a".'
    if "must have a 'write' attribute" in msg: return 'First the data, then the file: pickle.dump(data, f).'
    if "must have 'read' and 'readline'" in msg or "load() missing" in msg or 'load() takes' in msg: return 'Write the file in the brackets: pickle.load(f).'
    if "'return' outside function" in msg: return 'return works only inside a function. Check the def line and the spaces at the start of this line.'
    if 'write() argument must be str' in msg: return 'write() takes only a string. Use str() for a number.'
    if 'pop from empty' in msg: return 'The list (or stack) is empty, so there is nothing to pop. Test it first: if len(stack) == 0'
    if "'NoneType' object" in msg: return 'This name holds None. append(), insert(), sort() and remove() change the list and return None, so do not write L = L.append(x). A function without return also gives None.'
    if msg.endswith("with base 10: ''"): return 'int() got an empty text. Nothing was typed.'
    if 'can only concatenate str' in msg or 'unsupported operand' in msg and "'str'" in msg and "'str' and 'str'" not in msg: return 'A string and a number cannot be joined or added. input() gives a string: use int(input()) for a number, or str(x) to join.'
    for part,text in _MORE:
        if part in msg: return text
    return _HELP.get(kind)
_file=builtins.open
def _open(file,*a,**k): # the browser uses another number for "file not found" than Windows
    try: return _file(file,*a,**k)
    except FileNotFoundError: raise FileNotFoundError(2,'No such file or directory',file) from None
builtins.open=_open
def _sh_run(code, inputs, seed):
    out=_Out(); inputs=list(inputs); used=[0]
    def _input(prompt=''):
        out.write(str(prompt))
        if used[0] >= len(inputs): raise _NeedInput(str(prompt))
        v=inputs[used[0]]; used[0]+=1; out.write(v+'\\n'); return v
    real=(sys.stdout,sys.stderr,builtins.input)
    ns={'__name__':'__main__'}
    result={'need':None,'error':None,'help':None,'line':None}
    random.seed(seed)
    try:
        sys.stdout=sys.stderr=out; builtins.input=_input
        exec(compile(code,'main.py','exec'),ns)
    except _NeedInput as e: result['need']=e.prompt
    except _TooMuch: result['error']='The program printed too much, so it was stopped.'; result['help']='Check that the loop ends.'
    except SystemExit: pass
    except BaseException as e:
        kind=type(e).__name__
        lines=[f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename=='main.py']
        line=e.lineno if isinstance(e,SyntaxError) else (lines[-1] if lines else None)
        msg=e.msg if isinstance(e,SyntaxError) else str(e)
        text=code.split('\\n'); result.update(error=kind+(': '+msg if msg else ''),line=line,help=_help(kind,msg,text[line-1] if line and line<=len(text) else ''))
    finally:
        sys.stdout,sys.stderr,builtins.input=real
        for v in list(ns.values()):
            if isinstance(v,io.IOBase):
                try: v.close()
                except Exception: pass
        ns.clear()
    result['out']=out.text(); return result
def _lines(t): return [l.rstrip() for l in t.split('\\n') if l.strip()] # empty lines do not count: print(line) of a file gives them
def _put(files):
    import pickle
    for n,v in files.items():
        if isinstance(v,str):
            with _file(n,'w',encoding='utf-8') as f: f.write(v)
        else:
            with _file(n,'wb') as f:
                for r in v: pickle.dump(r,f)
def _records(name):
    import pickle; out=[]
    with _file(name,'rb') as f:
        while True:
            try: out.append(pickle.load(f))
            except EOFError: return out
def _rows(name):
    import csv
    with _file(name,newline='') as f: return [r for r in csv.reader(f) if r]
def _same(a,b):
    import math
    if isinstance(a,float) or isinstance(b,float): return isinstance(a,(int,float)) and isinstance(b,(int,float)) and math.isclose(a,b,rel_tol=1e-9,abs_tol=1e-9)
    if type(a)==type(b) and isinstance(a,(list,tuple)): return len(a)==len(b) and all(_same(x,y) for x,y in zip(a,b))
    if isinstance(a,dict) and isinstance(b,dict): return a.keys()==b.keys() and all(_same(a[k],b[k]) for k in a)
    return a==b
def _sh_test(code, tests, seed):
    """tests: list of [call, expected repr, mode]; mode 'return' compares the value, 'print' the displayed text."""
    rows=[]; ns={'__name__':'__main__'}; out=_Out(); real=(sys.stdout,builtins.input)
    def _noinput(p=''): raise RuntimeError('Do not use input() here. The tests give the values to your function.')
    random.seed(seed)
    try:
        sys.stdout=out; builtins.input=_noinput
        try: exec(compile(code,'main.py','exec'),ns)
        except BaseException as e:
            line=getattr(e,'lineno',None) or ([f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename=='main.py'] or [None])[-1]
            text=code.split('\\n'); return {'error':type(e).__name__+': '+str(getattr(e,'msg',None) or e),'line':line,'help':_help(type(e).__name__,str(e),text[line-1] if line and line<=len(text) else ''),'rows':[]}
        ns.update(records=_records,rows=_rows)
        for call,expected,mode,*more in tests:
            if len(more)>1: _put(more[1])
            sys.stdout=o=_Out(); got=None
            try:
                value=eval(compile(call,'test','eval'),ns)
                got=o.text().rstrip() if mode=='print' else value
                want=expected if mode=='print' else eval(expected)
                ok=_lines(got)==_lines(want) if mode=='print' else (isinstance(got,str) and got.split()==want.split()) if mode=='words' else (_same(got,want) and (type(got)==type(want) or (isinstance(got,(int,float)) and isinstance(want,(int,float)) and not isinstance(got,bool) and not isinstance(want,bool))))
                note=''
                if not ok and mode!='print' and value is None and o.text().strip(): note='Your function displays the answer. The question asks it to return the answer.'
                if not ok and mode=='print' and not got and value is not None: note='Your function returns the answer. The question asks it to display the answer.'
                rows.append([call,want if mode=='print' else repr(want),got if mode=='print' else repr(got),ok,note])
            except BaseException as e: rows.append([call,expected,type(e).__name__+': '+str(e),False,_help(type(e).__name__,str(e)) or ''])
    finally: sys.stdout,builtins.input=real
    return {'rows':rows,'error':None}
# ---- mysql.connector, connected to the practice database in the browser ----
import js, json, datetime, decimal, re as _re
_m=types.ModuleType('mysql'); _c=types.ModuleType('mysql.connector'); _m.connector=_c; _m.__path__=[]
class Error(Exception): pass
class InterfaceError(Error): pass
class DatabaseError(Error): pass
class ProgrammingError(DatabaseError): pass
class IntegrityError(DatabaseError): pass
class DataError(DatabaseError): pass
class OperationalError(DatabaseError): pass
class InternalError(DatabaseError): pass
def _kind(m):
    if m.startswith(('Duplicate entry','FOREIGN KEY')) or 'cannot be null' in m: return IntegrityError
    if m.startswith(('Incorrect ','Data too long','Column count')): return DataError
    return ProgrammingError
def _conv(v,kind=None):
    if kind is not None and isinstance(v,(int,float)): return float(v) if kind=='float' else decimal.Decimal(repr(v)).quantize(decimal.Decimal(1).scaleb(-kind),decimal.ROUND_HALF_UP)
    if isinstance(v,str) and _re.fullmatch(r'\\d{4}-\\d\\d-\\d\\d',v):
        try: return datetime.date.fromisoformat(v)
        except ValueError: return v
    return v
# The rows of a SELECT wait at the server until they are fetched: rowcount grows with every fetch, and a new command must wait.
class _Cursor:
    def __init__(self,con,buffered=False,dictionary=False): self._con=con; self._all=buffered; self._dict=dictionary; self._rows=None; self._pos=0; self.rowcount=-1; self.description=None; self._open=True; self.column_names=()
    def execute(self,query,params=None):
        if not self._open or not self._con._open: raise ProgrammingError('Cursor is not connected')
        self._con._free()
        self._rows=None; self.rowcount=-1; self.description=None
        if params is not None and not isinstance(params,(tuple,list)): raise ProgrammingError('Could not process parameters: %s(%s), it must be of type list, tuple or dict'%(type(params).__name__,params))
        args=list(params or [])
        n=len(_re.findall(r'%s',query))
        if args and n!=len(args): raise ProgrammingError('Not all parameters were used in the SQL statement' if n<len(args) else 'Not enough parameters for the SQL statement')
        if args:
            for quoted,value in zip([m.group(1) for m in _re.finditer(r'''(['"]?)%s''',query)],args):
                if quoted and not isinstance(value,(int,float)): raise ProgrammingError("You have an error in your SQL syntax near '%s'. Write %%s without quotes. The connector adds them."%value)
            query=query.replace("'%s'",'%s').replace('"%s"','%s').replace('%s','?')
        elif n and not _re.search(r"'[^']*%s[^']*'",query): raise ProgrammingError("You have an error in your SQL syntax near '%s'. Give the values as the second argument of execute().")
        args=[a.isoformat() if isinstance(a,(datetime.date,datetime.datetime)) else a for a in args]
        use=_re.match(r'\\s*use\\s+(\\w+)',query,_re.I)
        if use: self._con._db=use.group(1)
        elif not self._con._db and not _re.match(r'\\s*(create|drop|show)\\s+databases?\\b',query,_re.I): raise ProgrammingError('1046 (3D000): No database selected. Write database="school" in connect(), or run USE first.')
        r=json.loads(js.shSql(query,json.dumps(args)))
        if r.get('error'): raise _kind(r['error'])(r['error'])
        self._pos=0
        if r.get('columns') is not None:
            self.column_names=tuple(r['columns']); self.description=[(c,None,None,None,None,None,1) for c in r['columns']]
            kinds=r.get('kinds') or [None]*len(r['columns'])
            self._rows=[tuple(_conv(v,k) for v,k in zip(row,kinds)) for row in r['rows']]
            if self._dict: self._rows=[dict(zip(self.column_names,row)) for row in self._rows]
            if self._all: self.rowcount=len(self._rows)
            else: self.rowcount=0; self._con._wait=self
        else:
            self._rows=[]; self.rowcount=r.get('changed',0)
            if self._con.autocommit: js.shSql('COMMIT','[]')
    def executemany(self,query,seq):
        t=0
        for p in seq:
            if not isinstance(p,(tuple,list)): raise InterfaceError('Failed executing the operation; Could not process parameters: %s(%s), it must be of type list, tuple or dict'%(type(p).__name__,p))
            self.execute(query,p); t+=self.rowcount
        self.rowcount=t
    def _take(self,n):
        if self._rows is None: raise InterfaceError('No result set to fetch from')
        r=self._rows[self._pos:self._pos+n]; self._pos+=len(r)
        if not self._all and self.description: self.rowcount=self._pos
        if self._con._wait is self and (len(r)<n or self._pos>=len(self._rows)): self._con._wait=None
        return r
    def fetchone(self): return (self._take(1) or [None])[0]
    def fetchmany(self,size=1): return self._take(size)
    def fetchall(self): return self._take(len(self._rows or [])+1)
    def __iter__(self): return iter(self.fetchall())
    def close(self): self._con._free(); self._open=False; return True
class _Connection:
    def __init__(self,name=None,autocommit=False): self._open=True; self._db=name; self.autocommit=autocommit; self._wait=None
    def _free(self):
        if self._wait is not None: raise InternalError('Unread result found')
    def cursor(self,buffered=False,dictionary=False,**k):
        if not self._open: raise OperationalError('MySQL Connection not available.')
        self._free(); return _Cursor(self,buffered,dictionary)
    def commit(self): self._free(); js.shSql('COMMIT','[]')
    def rollback(self): self._free(); js.shSql('ROLLBACK','[]')
    def is_connected(self): return self._open
    def close(self): js.shSql('ROLLBACK','[]'); self._open=False; self._wait=None
def connect(*,host='localhost',user=None,password=None,passwd=None,database=None,db=None,**k):
    name=database or db
    if name and name.lower() not in ('school','practice'): raise ProgrammingError("1049 (42000): Unknown database '%s'. The practice database here is called school."%name)
    return _Connection(name,bool(k.get('autocommit')))
_c.connect=_c.Connect=connect
for _e in (Error,InterfaceError,DatabaseError,ProgrammingError,IntegrityError,DataError,OperationalError,InternalError): setattr(_c,_e.__name__,_e)
sys.modules['mysql']=_m; sys.modules['mysql.connector']=_c
os.makedirs('/work',exist_ok=True); os.chdir('/work')
`;
let db, open = false;
async function sqlReady() {
  if (SQL) return;
  const [code, shim] = await Promise.all(['vendor/sqljs/sql-wasm.js', 'sql-shim.js'].map(f => fetch(base + f + (f.startsWith('vendor/') ? '' : new URL(import.meta.url).search)).then(r => { if (!r.ok) throw Error('Could not load the database'); return r.text(); })));
  (0, eval)(shim); (0, eval)(code + '\n;self.initSqlJs=initSqlJs;');
  SQL = await self.initSqlJs({ locateFile: f => base + 'vendor/sqljs/' + f });
}
self.shSql = (text, params) => {
  try {
    if (!db) return JSON.stringify({ error: 'The practice database is not ready.' });
    const word = text.trim().split(/\s+/)[0].toUpperCase();
    if (word === 'COMMIT' || word === 'ROLLBACK') { if (open) { db.run(word); open = false; } return '{}'; }
    const parts = self.SHSqlShim.split(text); if (parts.length > 1) return JSON.stringify({ error: 'Use execute() for one SQL command at a time.' });
    if (/^(INSERT|UPDATE|DELETE|REPLACE)$/.test(word) && !open) { db.run('BEGIN'); open = true; }
    if (/^(CREATE|ALTER|DROP)$/.test(word) && open) { db.run('COMMIT'); open = false; }
    const t = self.SHSqlShim.run(db, text, JSON.parse(params));
    if (t.table) try { t.table.kinds = self.SHSqlShim.kinds(db, text, t.table.columns); } catch (_) { /* numbers without a kind */ }
    return JSON.stringify(t.message ? { changed: 0 } : t.table || t);
  } catch (e) { return JSON.stringify({ error: self.SHSqlShim.explain(e.message) }); }
};
/* Count the large files while they arrive, so that the page can show how much is still to come. */
const SIZE = 12.2e6; let got = 0, told = 0, tell = null; const get = self.fetch.bind(self);
self.fetch = async (what, options) => {
  const r = await get(what, options);
  if (!tell || !r.ok || !r.body || typeof TransformStream === 'undefined' || !/pyodide\.asm\.wasm|python_stdlib\.zip/.test(String(what && what.url || what))) return r;
  const count = new TransformStream({ transform(part, out) { got += part.length; if (got - told > 2e5) { told = got; if (tell) tell(Math.min(99, Math.round(got / SIZE * 100))); } out.enqueue(part); } });
  return new Response(r.body.pipeThrough(count), { status: r.status, headers: r.headers });
};
/* After a lost connection the next Run starts again from the beginning. */
function boot(id) {
  if (!ready) { got = told = 0; tell = percent => self.postMessage({ id, percent }); ready = (async () => { try { py = await loadPyodide({ indexURL: base + 'vendor/pyodide/' }); } catch (_) { throw Error('Python could not be downloaded. Check your connection and tap Run again.'); } py.runPython(HARNESS); })().catch(e => { ready = null; throw e; }).finally(() => { tell = null; }); }
  return ready;
}
self.onmessage = async e => {
  const { id, kind, code, inputs, files, seed, tests, schema } = e.data;
  try {
    await boot(id); if (kind === 'boot') { self.postMessage({ id, ok: true }); return; }
    self.postMessage({ id, started: true });
    for (const f of py.FS.readdir('/work')) if (f !== '.' && f !== '..') { try { py.FS.unlink('/work/' + f); } catch (_) { try { py.FS.rmdir('/work/' + f); } catch (_) { /* keep */ } } }
    for (const [name, data] of Object.entries(files || {})) if (name !== '#db') py.FS.writeFile('/work/' + name, data);
    let database = files && files['#db'];
    if (/mysql/.test(code)) { await sqlReady(); if (db) db.close(); open = false; db = database ? new SQL.Database(database) : new SQL.Database(); if (!database && schema) db.run(schema); self.SHSqlShim.open(db); }
    let result;
    if (kind === 'test') { py.globals.set('_a', py.toPy([code, tests, seed || 1])); result = py.runPython('_sh_test(*_a)').toJs({ dict_converter: Object.fromEntries }); }
    else { py.globals.set('_a', py.toPy([code, inputs || [], seed || 1])); result = py.runPython('_sh_run(*_a)').toJs({ dict_converter: Object.fromEntries }); }
    const after = {};
    for (const f of py.FS.readdir('/work')) if (f !== '.' && f !== '..') { try { after[f] = py.FS.readFile('/work/' + f); } catch (_) { /* a folder */ } }
    const preview = {};
    py.globals.set('_names', py.toPy(Object.keys(after).filter(n => /\.dat$/i.test(n))));
    Object.assign(preview, py.runPython(`
def _pv():
    import pickle
    r={}
    for n in _names:
        L=[]
        try:
            with open(n,'rb') as f:
                while len(L)<40:
                    try: L.append(repr(pickle.load(f)))
                    except EOFError: break
        except Exception as e: L.append('(cannot be read further: '+type(e).__name__+')')
        r[n]='\\n'.join(L)
    return r
_pv()`).toJs({ dict_converter: Object.fromEntries }));
    if (/mysql/.test(code) && db) { if (open) { db.run('ROLLBACK'); open = false; } after['#db'] = db.export(); } else if (database) after['#db'] = database;
    self.postMessage({ id, ok: true, result, files: after, preview });
  } catch (err) { self.postMessage({ id, ok: false, message: String(err && err.message || err).slice(0, 300) }); }
};
