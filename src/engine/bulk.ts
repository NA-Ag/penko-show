// Detect the delimiter on the first unquoted record. Treat every value as literal text.
import {checkActivity} from './activities'
import type {Slide} from './types'

export function slideRows(raw:string){
 if(raw.length>1000000)throw Error('limit')
 const text=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n+$/,'')
 let quoted=false
 const counts=new Map([['\t',0],[';',0],[',',0]])
 for(const ch of text){
  if(ch==='"')quoted=!quoted
  if(quoted)continue
  if(ch==='\n')break
  if(counts.has(ch))counts.set(ch,counts.get(ch)!+1)
 }
 const sep=[...counts].sort((a,b)=>b[1]-a[1])[0][0]
 const rows:string[][]=[]
 let row:string[]=[],value='',closed=false
 quoted=false
 for(let i=0;i<=text.length;i++){
  const ch=text[i]??'\n'
  if(quoted){
   if(ch!=='"')value+=ch
   else if(text[i+1]==='"'){value+='"';i++}
   else{quoted=false;closed=true}
  }else if(ch===sep||ch==='\n'){
   row.push(value);value='';closed=false
   if(row.length>100)throw Error('limit')
   if(ch==='\n'){
    if(row.some(x=>x!==''))rows.push(row)
    row=[]
    if(rows.length>501)throw Error('limit')
   }
  }else if(closed)throw Error('quotes')
  else if(ch==='"'&&!value)quoted=true
  else value+=ch
 }
 if(quoted||rows.length<2)throw Error('rows')
 const headers=rows.shift()!.map(s=>s.trim())
 if(headers.some(h=>!h)||new Set(headers).size!==headers.length||rows.some(r=>r.length!==headers.length))throw Error('columns')
 return {headers,rows}
}
export function fillSlide(base:Slide,headers:string[],row:string[],fields:Map<number,number>){
 const slide=structuredClone(base)
 let count=0,expanded=0
 const fill=(str:string)=>str.replace(/\{\{([^{}]+)\}\}/g,(_,name:string)=>{
  const col=headers.indexOf(name.trim())
  if(col<0)throw Error('field')
  expanded+=row[col].length
  if(expanded>1000000)throw Error('limit')
  count++;return row[col]
 })
 for(const [i,a] of slide.items.entries()){
  if(a.hidden)continue
  if(a.kind==='text'){
   const old=a.text
   if(fields.has(i)){a.text=row[fields.get(i)!];count++}
   else a.text=fill(old)
   if(a.trigger&&a.trigger.name===old&&a.text.trim())a.trigger.name=a.text.trim().slice(0,80)
  }
  if(a.live?.type==='quiz'||a.live?.type==='flip'){
   a.live.title=fill(a.live.title);a.live.answer=fill(a.live.answer)
   if(a.live.type==='quiz')a.live.choices=a.live.choices.map(fill)
   checkActivity(a.live)
  }
 }
 if(!count)throw Error('empty')
 return slide
}
