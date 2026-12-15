import {chunks} from './search.mjs'
function sections(s){
 return s.replace(/\r/g,'').split(/\n\s*\n/).map(t=>t.trim()).filter(Boolean).map((text,i)=>({loc:'Paragraph '+(i+1),text}))
}
function sheet(rows){
 const [header,...body]=rows
 if(!header||!body.length)throw Error('Include a header and at least one data row.')
 return body.map((row,i)=>({loc:'Row '+(i+2),text:row.map((v,j)=>String(header[j]??'Column '+(j+1))+': '+(v instanceof Date?v.toISOString().slice(0,10):v??'')).join(' · ')}))
}
export async function parse(file){
 if(file.size>10*1024*1024)throw Error('Each file must be under 10 MB.')
 const ext=file.name.toLowerCase().split('.').at(-1)
 let pages=[]
 if(ext==='pdf'){
 const pdfjs=await import('./vendor/pdf.min.mjs')
 pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href
 const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise
 try{
 if(pdf.numPages>150)throw Error('Maximum 150 pages per PDF.')
 for(let i=1;i<=pdf.numPages;i++){
 const page=await pdf.getPage(i),content=await page.getTextContent()
 const text=content.items.map(x=>x.str).join(' ').replace(/\s+/g,' ').trim()
 if(text)pages.push({loc:'Page '+i,text})
 }
 }finally{await pdf.destroy()}
 }else if(ext==='docx')pages=sections((await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value)
 else if(ext==='xlsx')pages=sheet(await readXlsxFile(file))
 else if(ext==='csv'){
 const parsed=Papa.parse(await file.text(),{skipEmptyLines:'greedy'})
 if(parsed.errors.some(x=>x.code!=='UndetectableDelimiter'))throw Error('Please check CSV quoting.')
 pages=sheet(parsed.data)
 }else if(['txt','md'].includes(ext))pages=sections(await file.text())
 else throw Error('Unsupported file type.')
 if(!pages.length)throw Error('No selectable text found. Scans need OCR first.')
 const doc={id:crypto.randomUUID(),name:file.name,pages:pages.map(p=>({...p,text:p.text.replace(/\s+/g,' ').trim()}))}
 if(pages.length>600||pages.reduce((s,p)=>s+p.text.length,0)>350000||chunks([doc]).length>600)throw Error('File exceeds the 600-passage or 350,000-character limit.')
 return doc
}
