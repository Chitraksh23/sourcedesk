import {documents,cases} from './sample.mjs'
const ignore=new Set('i a can is where when do does the of in to have how why on am we for much me an from are with our who should by about if there my what will at it any be get many you need and or which as per employee company please tell could would that this'.split(' '))
const tokens=s=>(s.toLowerCase().match(/[\p{L}\d]+/gu)||[]).filter(t=>!ignore.has(t)).map(t=>t.length>4?t.replace(/s$/,''):t)
export function chunks(docs){
 const out=[]
 for(const doc of docs)doc.pages.forEach(({text,loc},j)=>{
  const words=text.trim().split(/\s+/)
  for(let k=0;k<words.length;k+=90){
   const part=words.slice(k,k+115).join(' ')
   if(part.trim())out.push({id:doc.id+'-'+j+'-'+k,name:doc.name,loc,text:part,doc:doc.id})
   if(k+115>=words.length)break
  }
 })
 return out
}
export function index(rows,vectors=[]){
 const df=new Map()
 const items=rows.map((r,i)=>{
 const words=tokens(r.text),tf=new Map()
 for(const w of words)tf.set(w,(tf.get(w)||0)+1)
 for(const w of tf.keys())df.set(w,(df.get(w)||0)+1)
 return {r,words,tf,v:vectors[i]}
 })
 const avg=items.reduce((a,x)=>a+x.words.length,0)/items.length||1
 return {items,df,avg}
}
export function rank(idx,q,v,filter=''){
 const query=[...new Set(tokens(q))]
 if(!query.length)return []
 const scored=idx.items.filter(x=>!filter||x.r.doc===filter).map(({r,words,tf,v:vec})=>{
 let bm=0,hits=0,phrase=0,cos=0
 query.forEach((w,i)=>{
 const f=tf.get(w)||0
 if(!f)return
 hits++
 bm+=Math.log(1+(idx.items.length-(idx.df.get(w)||0)+.5)/((idx.df.get(w)||0)+.5))*f*2.2/(f+1.2*(.25+.75*words.length/idx.avg))
 if(i&&words.some((t,k)=>t===w&&words[k-1]===query[i-1]))phrase++
 })
 if(v&&vec)for(let i=0;i<v.length;i++)cos+=v[i]*vec[i]
 return {...r,bm,cos,hits,coverage:hits/query.length,phrase,rrf:0}
 })
 for(const field of ['bm','cos'])scored.slice().sort((a,b)=>b[field]-a[field]).filter(x=>x[field]>0).slice(0,20).forEach((x,i)=>x.rrf+=1/(20+i))
 for(const x of scored){
 x.score=4*x.rrf+.54*x.cos+.21*x.coverage+.07*Math.min(x.phrase,2)
 x.ok=x.hits>0&&(x.coverage>=.5||x.cos>=.38||x.hits>=2)||x.cos>=.57
 }
 return scored.sort((a,b)=>b.score-a.score)
}
export function select(rows){
 const matches=rows.filter(x=>x.ok)
 if(!matches.length)return []
 return matches.filter(x=>x.score>=matches[0].score*.75).slice(0,3)
}
export function evaluate(rows,vs,qs){
 const idx=index(rows,vs)
 return cases.map(([q,expected],i)=>{
 const all=rank(idx,q,qs[i]),best=select(all),lex=all.filter(x=>x.bm>0).sort((a,b)=>b.bm-a.bm)
 const pos=best.findIndex(x=>x.id===expected)
 return {q,expected,actual:best[0]?.id||null,lex:lex[0]?.id||null,hit:expected?pos>=0:!best.length,first:expected?pos===0:!best.length}
 })
}
export function candidates(q,refs){
 const query=new Set(tokens(q))
 const sentences=refs.slice(0,1).flatMap((r,i)=>r.text.split(/(?<=[.!?])\s+/).filter(t=>t.length>=14&&t.split(/\s+/).length>=4).map(text=>{
 const words=new Set(tokens(text))
 const matches=[...query].filter(t=>words.has(t)).length
 return {text,id:i+1,matches}
 }))
 const numeric=/\b(how many|how much|when|what time|cost|price|fee|budget|limit|cap|allowance)\b/i.test(q)
 const specific=sentences.filter(x=>/\d|₹|\b(one|two|three|four|five|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(x.text))
 const pool=numeric&&specific.length?specific:sentences
 const best=Math.max(0,...pool.map(s=>s.matches))
 return pool.filter(s=>s.matches>=best*.66).slice(0,9)
}
export function guard(draft,refs){
 const facts=draft.split(/\n+/).map(s=>s.trim()).filter(Boolean)
 if(!facts.length||facts.length>3)return false
 return facts.every(line=>{
 const m=line.match(/^(.+?)\s*\[(\d+)\]\.?$/)
 if(!m||!refs[Number(m[2])-1])return false
 const source=refs[Number(m[2])-1].text
 return m[1].length>=14&&source.includes(m[1])
 })
}
