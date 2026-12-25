/* Actual chapter UI functions against dependency-free DOM fixtures.
   These are logic regressions, not a rendered browser/layout test. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');const source=fs.readFileSync(path.join(root,'assets/chapters.js'),'utf8');
function between(a,b){const i=source.indexOf(a),j=source.indexOf(b,i);assert(i>=0&&j>i);return source.slice(i,j);}
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.events={};this.value='';this.checked=false;this.hidden=false;this.open=false;this.dataset={};this.attributes={};this.classList={add(){},toggle(){},contains(){return false;},add(){},remove(){}};this.style={};}
 append(...xs){this.children.push(...xs);} querySelector(){return null;} replaceChildren(...xs){this.children=xs;} setAttribute(k,v){this.attributes[k]=v;}
 addEventListener(k,f){this.events[k]=f;} querySelectorAll(){return [];} after(n){this.afterNode=n;} scrollIntoView(){}
 set innerHTML(s){this.html=s;this.textContent=s.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>');}
}
const nodes=new Map();function node(id){if(!nodes.has(id))nodes.set(id,new Element('div'));return nodes.get(id);}
let savedJSON=JSON.stringify({'board_functions.html':{t:70,d:['q-bfn-1'],m:{}},books:{'old-alias':{done:true}}});
const panels=['learn','practise','board','test'].map(x=>{const e=new Element('section');e.dataset.panel=x;return e;});
const tabs=panels.map(p=>{const e=new Element('button');e.dataset.tab=p.dataset.panel;return e;});
const c={localStorage:{getItem:()=>savedJSON,setItem:(k,v)=>savedJSON=v},key:'sh-progress-v2',
 document:{createElement:t=>new Element(t),createTextNode:t=>({textContent:t}),getElementById:node,querySelectorAll:s=>s==='[data-panel]'?panels:tabs},
 config:{count:0,ids:[]},records:[],shown:20,pageSize:20,currentTab:'',quizItems:[],quizResults:{},
 location:{hash:''},history:{replaceState(){}},setTimeout(){},console};
vm.createContext(c);
vm.runInContext(between('  function read()','  function decorate('),c);
c.decorate=()=>{};
vm.runInContext(between('  function lines(t)','  let records ='),c);
vm.runInContext(between('  function updateProgress()','  function load()'),c);
vm.runInContext(between('  function filtered()','  function renderPractice()'),c);
vm.runInContext(between('  async function tab(','  if(config.key){'),c);
c.save('new-q',{done:true,review:false});let data=JSON.parse(savedJSON);
assert.deepEqual(data['board_functions.html'].d,['q-bfn-1']);assert(data.books['old-alias'].done);assert(data.books['new-q'].done);
assert(c.saved({id:'canonical',aliases:['old-alias']}).done);
assert(c.saved({id:'q-bfn-1',legacy_page:'board_functions.html'}).opened);
const chapters=JSON.parse(fs.readFileSync(path.join(root,'assets/qbank/chapters.json'),'utf8'));
const board=chapters.find(x=>x.key==='board-pattern');
const boardRecords=board.chunks.flatMap(p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8')));
const expectedTypes={10:'error-correction',11:'short-answer',15:'program',16:'program',18:'program',20:'case-study',21:'case-study',22:'program'};
for(const [number,type] of Object.entries(expectedTypes)){
 const q=boardRecords.find(q=>q.id==='board-pattern-q'+number);
 assert(q,'Missing board question '+number);assert.equal(q.type,type);
}
const descendants=e=>[e,...(e.children||[]).flatMap(descendants)];
const q18=boardRecords.find(q=>q.id==='board-pattern-q18');
assert(!descendants(c.question(q18,false).article).some(e=>e.tag==='textarea'),'Q18 is coding, not output prediction');
assert(descendants(c.question({...q18,type:'predict-output'},false).article).some(e=>e.tag==='textarea'),'Output questions retain their draft box');
const ch=chapters.find(x=>x.key==='functions');c.config=ch;c.records=ch.chunks.flatMap(p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8')));
assert.equal(c.filtered().length,c.records.length);
node('type-filter').value='program';assert(c.filtered().every(q=>q.type==='program'));node('type-filter').value='';
node('marks-filter').value='2';assert(c.filtered().every(q=>q.marks===2));node('marks-filter').value='';
node('question-search').value='zzzz-no-match';assert.equal(c.filtered().length,0);node('question-search').value='';
const q=c.records[0];c.save(q.id,{done:true,review:true});node('pending-filter').checked=true;assert(!c.filtered().some(x=>x.id===q.id));node('pending-filter').checked=false;
node('review-filter').checked=true;assert.deepEqual(c.filtered().map(x=>x.id),[q.id]);node('review-filter').checked=false;
const view=c.question(q,false);assert.equal(view.details.open,false);assert.equal(view.details.children[0].textContent,'Show answer');
view.details.open=true;view.details.events.toggle();assert.equal(view.details.children[0].textContent,'Hide answer');
const before=JSON.stringify(JSON.parse(savedJSON).books);view.details.events.toggle();assert.equal(JSON.stringify(JSON.parse(savedJSON).books),before,'Opening an answer must not mark a question done');
c.startQuiz();assert.equal(c.quizItems.length,10);assert.equal(new Set(c.quizItems.map(q=>q.id)).size,10);assert(new Set(c.quizItems.map(q=>q.type)).size>=3);
assert(node('quiz-score').children[0].textContent.includes('0 of 10 answered'));
c.quizResults[c.quizItems[0].id]={ok:true,auto:true};c.quizResults[c.quizItems[1].id]={ok:false,auto:false};c.scoreQuiz();
assert(node('quiz-score').children[0].textContent.includes('2 of 10 answered, 1 right'));assert.equal(node('quiz-score').children[2].children.length,1);
let blocked=false;c.localStorage.setItem=()=>{blocked=true;throw Error('blocked');};assert.doesNotThrow(()=>c.save(q.id,{done:true}));assert(blocked);
// Every older one-mark format with fixed choices must be markable, and a wrong answer must reach My revision.
for(const ch of chapters)for(const p of ch.chunks)for(const q of JSON.parse(fs.readFileSync(path.join(root,p),'utf8'))){assert(q.label,q.id);if(q.type==='assertion-reason')assert(vm.runInContext('isAuto',c)(q),q.id+' has no options');assert(!/mark\(s\)/.test(q.question_html),q.id);}
c.localStorage.setItem=(k,v)=>savedJSON=v;
const auto=c.records.find(q=>vm.runInContext('isAuto',c)(q));c.save(auto.id,{done:false,review:false,pick:null,attempted:false});
let box=descendants(c.question(auto,{fresh:true}).article).find(e=>e.className==='quiz-options');box.children[(auto.correct+1)%auto.options.length].events.click();assert.equal(c.saved(auto).review,true);
box=descendants(c.question(auto,{fresh:true}).article).find(e=>e.className==='quiz-options');box.children[auto.correct].events.click();assert.equal(c.saved(auto).review,false,'A right answer leaves the revision list');
c.localStorage.setItem=()=>{throw Error('blocked');};
c.renderPractice=()=>{};c.window={innerWidth:360,scrollY:0,scrollTo(){}};c.document.querySelector=()=>null;c.renderBoard=()=>{};c.load=async()=>c.records;
(async()=>{
 await c.tab('board',true);assert(panels.filter(p=>!p.hidden).every(p=>p.dataset.panel==='board'));assert.equal(tabs.find(t=>t.dataset.tab==='board').attributes['aria-selected'],'true');
 const heading=node('learn-quick-revision');
 let focused=false,scrolled=false;
 heading.focus=()=>{focused=true;};heading.scrollIntoView=()=>{scrolled=true;};
 c.location.hash='#learn-quick-revision';
 await c.deepLink();
 assert.equal(c.currentTab,'learn');assert(focused && scrolled,'Topic links should focus the requested Learn heading');
 await c.tab('learn',true);assert.equal(node('board-questions').children.length,0);
 c.location.hash='%E0%A4%A';await c.deepLink();assert.equal(c.currentTab,'learn');
 c.load=async()=>{throw Error('Offline');};await c.tab('practise');assert(node('status').textContent.includes('Offline'));
 console.log('PASS: chapter filtering, stable aliases, preservation of legacy progress, explicit completion, reveal behavior, mixed quiz selection/scoring, tab state, malformed fragments and offline/storage failures.');
})().catch(e=>{console.error(e);process.exitCode=1;});
