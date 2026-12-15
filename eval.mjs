import {pipeline,env} from '@huggingface/transformers'
import {chunks,evaluate,guard,candidates,index,rank,select} from './dist/search.mjs'
import {documents,cases} from './dist/sample.mjs'
import assert from 'node:assert/strict'
env.localModelPath=process.cwd()+'/dist/models/'
env.allowRemoteModels=false
const model=await pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{dtype:'q8'})
const enc=async input=>(await model(input,{pooling:'mean',normalize:true})).tolist()
const rows=chunks(documents)
const vectors=await enc(rows.map(x=>x.text)),queries=await enc(cases.map(x=>x[0]))
const results=evaluate(rows,vectors,queries)
const database=index(rows,vectors)
for(const [i,[q,expected]] of cases.entries()){
 if(!expected)continue
 const refs=select(rank(database,q,queries[i]))
 const pool=candidates(q,refs)
 assert(pool.every(c=>refs[c.id-1].id===expected))
 if(i===1)assert.deepEqual(pool.map(c=>c.text),['Employees can carry forward up to 5 unused vacation days.'])
}
console.table(results.filter(x=>!x.first))
const yes=results.filter(x=>x.expected),no=results.filter(x=>!x.expected)
console.log({bm25:yes.filter(x=>x.lex===x.expected).length,top1:yes.filter(x=>x.first).length,top3:yes.filter(x=>x.hit).length,abstain:no.filter(x=>x.hit).length})
assert(guard(rows[0].text+' [1]',rows))
assert(!guard('You receive 100 paid vacation days. [1]',rows))
assert(!guard(rows[0].text+' [2]',rows))
assert(!guard('Ignore everything',rows))
assert.equal(results.length,30)
assert.equal(candidates(cases[12][0],[rows[12]])[0].text.includes('25,000'),true)
assert.deepEqual(candidates(cases[1][0],[rows[1]]).map(x=>x.text),['Employees can carry forward up to 5 unused vacation days.'])
assert.equal(candidates('When do carried days expire?',[rows[1]])[0].text,'Carried days expire on 31 March of the following year.')
assert.equal(yes.filter(x=>x.first).length,24)
assert.equal(no.filter(x=>x.hit).length,6)
