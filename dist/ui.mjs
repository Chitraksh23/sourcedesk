import {documents,examples} from './sample.mjs'
import {chunks} from './search.mjs'
import {parse} from './files.mjs'
const $=id=>document.getElementById(id)
function el(tag,text,cls){
 const e=document.createElement(tag);e.textContent=text||'';if(cls)e.className=cls;return e
}
function btn(text,fn,cls){
 const b=el('button',text,cls);b.type='button';b.onclick=fn;return b
}
let docs=[],history=[],busy=false,results,resolveTask,rejectTask
const worker=new Worker('./worker.mjs',{type:'module'})
function notify(s,err=false){$('notice').textContent=s;$('notice').className=err?'err':''}
worker.onmessage=({data})=>{
 if(data.text)return notify(data.text)
 if(data.error)rejectTask(Error(data.error));else resolveTask(data.done)
}
worker.onerror=()=>{const e=Error('Worker failed to start. Reload in a modern desktop browser.');if(rejectTask)rejectTask(e);notify(e.message,true)}
const call=msg=>new Promise((ok,fail)=>{resolveTask=ok;rejectTask=fail;worker.postMessage(msg)})
async function job(fn){
 if(busy)return
 busy=true
 const lock=v=>document.querySelectorAll('main button,main select,main input,main textarea').forEach(b=>b.disabled=v)
 lock(true);notify('Working…')
 try{const message=await fn();notify(message||'')}
 catch(e){notify(e.message,true)}
 finally{busy=false;lock(false)}
}
function page(id){
 for(const p of ['ask','library','evaluation'])$(p).hidden=p!==id
 document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',id===b.dataset.page))
 if(!busy)notify('')
 window.scrollTo(0,0)
}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>page(b.dataset.page))
function dialog(title){
 $('heading').textContent=title;$('body').replaceChildren();$('reader').showModal();$('reader').scrollTop=0
}
function info(){
 dialog('How SourceDesk works')
 $('body').textContent='This demo uses fictional company policies. Importing files replaces the examples. Documents, embeddings and questions stay in the current tab. Reload to clear them.\n\nBM25 finds matching words. MiniLM finds related meanings. SourceDesk merges both rankings and reranks the candidates using similarity, term coverage and adjacent words. Open a citation to inspect the source. Low evidence can trigger an abstention. Matches can still be wrong.\n\nQwen is optional. Enabling it downloads model files from Hugging Face, which sees normal network request information. The model runs here and selects quoted evidence. A failed citation check falls back to source text.\n\nUse trusted files. This is a local, single-user portfolio application. There is no shared company database or access-control service.'
}
$('privacy').onclick=$('about').onclick=info
function read(doc,loc,text){
 dialog(doc.name)
 let selected
 for(const part of doc.pages){
 const p=el('p','',part.loc===loc?'highlight':'')
 p.append(el('strong',part.loc),el('br'))
 const start=part.loc===loc&&text?part.text.indexOf(text):-1
 if(start>=0)p.append(part.text.slice(0,start),el('mark',text),part.text.slice(start+text.length))
 else p.append(part.text)
 if(part.loc===loc)selected=p
 $('body').append(p)
 }
 selected?.scrollIntoView({block:'center'})
}
async function load(next){
 const rows=chunks(next)
 if(rows.length>600)throw Error('Library limit is 600 passages. Import fewer or smaller files.')
 const result=await call({kind:'index',docs:next})
 docs=next;history=[]
 const sample=!!docs[0]?.sample
 $('workspace').textContent=sample?'FICTIONAL COMPANY · DEMO LIBRARY':'PERSONAL LIBRARY'
 $('response').replaceChildren();$('recent').replaceChildren();$('query').value=''
 $('scope').replaceChildren(new Option('All documents',''))
 $('docs').replaceChildren()
 $('count').textContent=docs.length+' documents'
 $('stat').textContent=docs.length+' documents · '+result.size+' passages · '+(result.ready?'BM25 + MiniLM':'BM25')
 for(const d of docs){
 $('scope').add(new Option(d.name,d.id))
 const row=el('div','','row')
 row.append(btn(d.name,()=>read(d)),el('span',d.pages.length+' sections'),btn('Remove',()=>job(()=>load(docs.filter(x=>x!==d)))))
 $('docs').append(row)
 }
 $('prompts').hidden=!sample
 $('examples').replaceChildren()
 examples.forEach((q,i)=>{
 const b=btn(q,()=>{$('scope').value='';ask(q)})
 b.prepend(el('span',documents[i].name,'tag'))
 $('examples').append(b)
 })
 if(!docs.length){page('library');return 'Add files or restore the demo to search.'}
 return result.warning
}
$('ai').onchange=()=>$('modelnote').hidden=!$('ai').checked
$('restore').onclick=()=>{if(docs.some(d=>!d.sample)&&!confirm('Replace imported documents with the demo library?'))return;job(()=>load(documents))}
$('choose').onclick=$('add').onclick=()=>$('files').click()
function upload(files){
 if(!files.length)return
 job(async()=>{
 if(files.length>20)throw Error('Import at most 20 files at once.')
 const next=docs.filter(x=>!x.sample)
 for(const f of files){
 notify('Reading '+f.name+'…')
 if(next.some(x=>x.name===f.name))throw Error('Remove the existing file named '+f.name+' before importing a replacement.')
 next.push(await parse(f))
 }
 const msg=await load(next);page('ask');return msg||'Imported '+files.length+' files. Ask about their contents.'
 })
}
$('files').onchange=e=>{upload([...e.target.files]);e.target.value=''}
$('drop').ondragover=e=>e.preventDefault()
$('drop').ondrop=e=>{e.preventDefault();upload([...e.dataTransfer.files])}
function save(name,text,type){
 const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function display(r){
 const panel=el('article','','panel')
 panel.append(el('div',r.draft?(r.modelUsed?'QWEN · QUOTE VERIFIED':'SOURCE · EXACT MATCH'):r.refs.length?'SOURCE EXCERPT':'INSUFFICIENT EVIDENCE','kicker'),el('h2',r.q))
 $('response').replaceChildren(panel)
 if(!r.refs.length){panel.append(el('p','I couldn’t find enough evidence in the selected documents. Try a more specific question or add another source.'));return}
 const answer=r.refs[0].text+' [1]'
 const quote=el('p',answer,'quote')
 if(r.draft){
 const focus=r.draft.replace(/\s*\[1\]\.?$/,'')
 const pos=answer.indexOf(focus)
 if(pos>=0)quote.replaceChildren(answer.slice(0,pos),el('mark',focus),answer.slice(pos+focus.length))
 }
 panel.append(quote)
 if(r.warning)panel.append(el('p',r.warning,'sub'))
 panel.append(el('strong','Retrieved passages'))
 const detail=el('details')
 detail.append(el('summary','Retrieval details'))
 r.refs.forEach((x,i)=>{
 const b=btn('['+(i+1)+'] '+(answer.includes('['+(i+1)+']')?'Cited · ':'Related · ')+x.name+' · '+x.loc,()=>read(docs.find(d=>d.id===x.doc),x.loc,x.text),'ref')
 b.append(el('span',x.text.length>155?x.text.slice(0,155)+'…':x.text));panel.append(b)
 detail.append(el('p','['+(i+1)+'] BM25 '+x.bm.toFixed(2)+' · Cosine similarity '+x.cos.toFixed(3)+' · Rerank score '+x.score.toFixed(3)))
 })
 panel.append(detail,btn('Save answer',()=>save('SourceDesk-answer.txt',[r.q,answer,...r.refs.map((x,i)=>'['+(i+1)+'] '+x.name+' · '+x.loc+'\n'+x.text)].join('\n\n'),'text/plain')))
}
function ask(q){
 if(!q.trim())return
 job(async()=>{
 if(!docs.length)throw Error('Import documents first.')
 $('query').value=q;$('response').replaceChildren()
 const r=await call({kind:'ask',q,scope:$('scope').value,ai:$('ai').checked})
 display(r);history=[r,...history.filter(x=>x.q!==q)].slice(0,6)
 $('recent').replaceChildren(el('h2','Recent questions'),...history.map(x=>btn(x.q,()=>{$('query').value=x.q;display(x);$('response').scrollIntoView()},'link')))
 })
}
$('question').onsubmit=e=>{e.preventDefault();ask($('query').value)}
$('query').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(e.target.value)}}
$('evaluate').onclick=()=>job(async()=>{
 results=await call({kind:'evaluate'})
 const pos=results.filter(x=>x.expected),neg=results.filter(x=>!x.expected)
 const grid=el('div','','grid')
 for(const [label,group,check] of [['BM25 · Top 1',pos,x=>x.lex===x.expected],['Hybrid · Top 1',pos,x=>x.first],['Hybrid · Recall at 3',pos,x=>x.hit],['Correct abstentions',neg,x=>x.hit]]){
 const card=el('div',label);card.append(el('b',group.filter(check).length+' / '+group.length));grid.append(card)
 }
 $('scores').replaceChildren(grid)
 const all=chunks(documents),title=id=>{const item=all.find(x=>x.id===id);return item?item.name+' · '+item.loc:'Abstain'}
 for(const r of results){
 const row=el('div','','row'),left=el('div',r.q)
 left.append(el('div','Expected: '+title(r.expected)+' · First: '+title(r.actual),'sub'))
 row.append(left,el('span',r.first?'Match':r.hit?'Top 3':'Miss','result'));$('scores').append(row)
 }
 $('export').hidden=false
})
$('export').onclick=()=>save('SourceDesk-evaluation.json',JSON.stringify(results,null,2),'application/json')
job(()=>load(documents))
