import workerSource from 'virtual:scenario-worker'
import {composed} from './compose'
import {archive} from './import'
import {t} from './language'
import {box,flattened} from './model'
import {png} from './png'
import {xmlText} from './powerpoint'
import {deck} from './session'
import type {Item,Slide} from './types'
import {dec,zip} from './zip'

export interface Sheet{name:string;cells:[string,string][]}
export interface Section{title:string;lines:string[]}
export const guard:(ok:unknown)=>asserts ok=ok=>{if(!ok)throw Error()}

export function calcRows(sheets:Sheet[],tab:number,range:string){
 return new Promise<string[][]>((resolve,reject)=>{
  const url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}))
  const worker=new Worker(url)
  function done(rows:string[][]|null){
   clearTimeout(timer);worker.terminate();URL.revokeObjectURL(url)
   if(rows)resolve(rows);else reject(Error())
  }
  const timer=setTimeout(()=>done(null),5000)
  worker.onerror=()=>done(null);worker.onmessage=e=>done(e.data.rows)
  worker.postMessage({calcImport:{sheets,tab,range}})
 })
}
export async function writerOutline(file:File){
 const read=await archive(new Uint8Array(await file.arrayBuffer()))
 const text=async(name:string)=>{const bytes=await read(name,false,true);guard(bytes);return dec.decode(bytes)}
 const json=async(name:string)=>JSON.parse(await text(name))
 const manifest:{format:string;minReaderVersion:number}=await json('manifest.json')
 guard(manifest.format==='penko'&&manifest.minReaderVersion<=1)
 const doc:{title?:string}=await json('document.json')
 const body=document.createElement('template')
 body.innerHTML=await text('content.html')
 const sections:Section[]=[]
 let part:Section|undefined
 for(const p of body.content.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li')){
  if(p.closest('li')!==null&&p.localName!=='li')continue
  const line=p.textContent!.trim().replace(/\s+/g,' ')
  if(!line)continue
  if(p.localName.startsWith('h')||!part){
   const head=p.localName.startsWith('h')
   part={title:head?line:String(doc.title||file.name),lines:[]}
   sections.push(part)
   if(head)continue
  }
  part.lines.push(line)
 }
 guard(sections.length>0&&sections.length<=500)
 return sections
}
export function outlineSlides(sections:Section[],dark:boolean){
 const slides:Slide[]=[]
 for(const section of sections){
  const lines:string[]=[]
  for(let text of section.lines){
   while(text.length>63){
    let cut=text.lastIndexOf(' ',63);if(cut<22)cut=63
    lines.push(text.slice(0,cut));text=text.slice(cut).trimStart()
   }
   if(text)lines.push(text)
  }
  for(let i=0;i<Math.max(lines.length,1);i+=7){
   const title=section.title+(i?' · '+(i/7+1):'')
   const fg=dark?'#fbefdb':'#152e40',accent=dark?'#f9ae71':'#ae3e21'
   const items:Item[]=[box('rect',63,68,82,9,accent),box('text',62,107,1068,107,fg,title,69,true)]
   if(lines.length)items.push(box('text',66,254,1052,338,fg,lines.slice(i,i+7).join('\n'),34))
   items.push(box('text',1056,605,85,42,accent,String(slides.length+1).padStart(2,'0'),25,true))
   slides.push({bg:dark?'#163438':'#fff9ee',transition:'fade',notes:'',items})
   guard(slides.length<=500)
  }
 }
 return slides
}
export async function writerHandout(notes:boolean){
 const parts:Record<string,string|Uint8Array<ArrayBuffer>>={mimetype:'application/vnd.penko.document',
 'manifest.json':JSON.stringify({format:'penko',version:1,minReaderVersion:1,generator:'Penko Show',savedAt:Date.now()}),
 'document.json':JSON.stringify({title:deck.name})}
 let html='',bytes=0
 for(const [i,s] of deck.slides.entries()){
  const visible=flattened(composed(s))
  const labels=visible.items.filter(o=>o.kind==='text'&&o.text.trim()).map(o=>o.text)
  const heading=labels[0]||t('Slide ','Diapositiva ')+(i+1)
  const path='media/slide-'+(i+1)+'.png'
  const picture=await png(visible);bytes+=picture.size;guard(bytes<76000000)
  parts[path]=new Uint8Array(await picture.arrayBuffer())
  html+='<h1>'+xmlText(heading)+'</h1><p><img src="'+path+'" alt="'+xmlText(heading).replaceAll('"','&quot;')+'" width="620"></p>'
  for(const text of labels.slice(1))html+='<p>'+xmlText(text).replaceAll('\n','<br>')+'</p>'
  if(notes&&s.notes)html+='<p>'+xmlText(s.notes).replaceAll('\n','<br>')+'</p>'
 }
 parts['content.html']=html
 return zip(parts)
}
