import {useState} from 'react'
import {clipCaptions} from '../../engine/clips'
import {t} from '../../engine/language'
import {deck} from '../../engine/session'
import {Cancel,failure,openSheet} from '../menu'
import {objectCaption} from '../names'
import {download} from '../output'
import {apply,change,editor} from '../store'
import {BenchSelect,boxOf,Drawing,useAlive,Workbench} from '../ui'

export const openReading=(n:number)=>openSheet(t('Accessibility','Accesibilidad')+' · '+(n+1)+' / '+deck.slides.length,<ReadingReview n={n}/>)
export const openReview=()=>openSheet(t('Review files','Archivos de revisión'),<TextReview/>,'workbench')

const visuals=['image','art','model','table','chart']
function ReadingReview({n}:{n:number}){
 const s=deck.slides[n],[texts,setTexts]=useState(()=>s.items.map(a=>a.alt||''))
 const described=s.items.map(a=>!a.hidden&&a.kind!=='text'&&(visuals.includes(a.kind)||!!a.alt))
 function save(){
  change(()=>s.items.forEach((a,i)=>{
   if(!described[i])return
   const text=texts[i].trim()
   if(text)a.alt=text
   else delete a.alt
  }))
  openReading(n)
 }
 return <>
  <div>
   <button disabled={!n} onClick={()=>openReading(n-1)}>{'← '+t('Previous','Anterior')}</button>
   <button disabled={n===deck.slides.length-1} onClick={()=>openReading(n+1)}>{t('Next','Siguiente')+' →'}</button>
  </div>
  <p>{t('Reading order · Describe meaningful visuals. Save before changing slides.','Orden de lectura · Describe las imágenes importantes. Guarda antes de cambiar de diapositiva.')}</p>
  {s.tracks?.map((c,i)=>!clipCaptions(c.captions).length&&<strong key={i}>{t('Media without captions','Multimedia sin subtítulos')}</strong>)}
  {s.items.map((a,i)=>{
   const prefix=(i+1)+'. '
   if(a.hidden)return null
   if(a.kind==='text')return <p key={i}>{prefix+a.text.slice(0,100)}</p>
   return described[i]&&<label key={i}>{prefix+t('Alternative text','Texto alternativo')}
    <Drawing slide={{...s,items:[a]}} viewBox={boxOf(a)} style={{display:'block',width:'100%',height:72}}/>
    <input maxLength={500} placeholder={t('Description missing','Falta la descripción')} style={{width:'100%'}} value={texts[i]} onChange={e=>setTexts(texts.map((v,k)=>k===i?e.target.value:v))}/>
   </label>
  })}
  <button disabled={!described.some(Boolean)} onClick={save}>{t('Save descriptions','Guardar descripciones')}</button>
  <Cancel/>
 </>
}

/** A suggested wording. Suggestions travel in their own file and are never stored in a slide. */
interface Suggestion{n:number;i:number;before:string;after:string;note:string}
interface MergeRow extends Suggestion{match:boolean}
function readReview(data:{format?:unknown;changes?:Suggestion[]}):MergeRow[]{
 if(data?.format!=='show-review1'||!Array.isArray(data.changes)||!data.changes.length||data.changes.length>500)throw Error()
 const seen=new Set<string>()
 return data.changes.map(({n,i,before,after,note})=>{
  const key=n+'/'+i
  if(seen.has(key)||![n,i].every(v=>Number.isSafeInteger(v)&&v>=0&&v<10000)||![before,after,note].every(v=>typeof v==='string')||after.length>12000||note.length>1000)throw Error()
  seen.add(key)
  const a=deck.slides[n]?.items[i]
  return {n,i,before,after,note,match:a?.kind==='text'&&!a.hidden&&a.text===before}
 })
}
function TextReview(){
 const [entries]=useState(()=>deck.slides.flatMap((s,n)=>s.items.flatMap((a,i):[number,number,string][]=>a.kind==='text'&&!a.hidden?[[n,i,objectCaption(a,i)]]:[])))
 const [at,setAt]=useState(()=>Math.max(0,entries.findIndex(([n])=>n===editor.page))),[changes,setChanges]=useState(()=>new Map<number,Suggestion>()),alive=useAlive()
 async function load(file:File){
  try{
   if(file.size>2000000)throw Error()
   const rows=readReview(JSON.parse(await file.text()) as Parameters<typeof readReview>[0])
   if(alive.current)openSheet(t('Compare suggestions','Comparar sugerencias'),<MergeReview rows={rows}/>,'workbench')
  }catch{failure()}
 }
 const picker=<input type="file" accept=".pshowreview" aria-label={t('Open review','Abrir revisión')} onChange={e=>{const f=e.target.files?.[0];if(f)void load(f)}}/>
 if(!entries.length)return <Workbench>{picker}<p>{t('No visible text boxes.','No hay cuadros de texto visibles.')}</p></Workbench>
 const [n,i]=entries[at],s=deck.slides[n],before=s.items[i].text,saved=changes.get(at),after=saved?.after??before,note=saved?.note||''
 function write(patch:{after?:string;note?:string}){
  const next=new Map(changes),row={n,i,before,after,note,...patch}
  if(row.after===before&&!row.note.trim())next.delete(at)
  else next.set(at,row)
  setChanges(next)
 }
 function save(){
  const blob=new Blob([JSON.stringify({format:'show-review1',changes:[...changes.values()]})])
  if(blob.size>2000000||changes.size>500)return failure()
  download(blob,'pshowreview')
 }
 return <Workbench preview={<Drawing slide={{...s,items:s.items.map((a,j)=>j===i?{...a,text:after}:a)}}/>} actions={<button disabled={!changes.size||changes.size>500} onClick={save}>↓ .pshowreview</button>}>
  {picker}
  <BenchSelect title={t('Slide and text','Diapositiva y texto')} options={entries.map(([n,,label],k)=>[k,(n+1)+' / '+label])} value={at} onChange={v=>setAt(Number(v))}/>
  <textarea maxLength={12000} aria-label={t('Suggested wording','Texto sugerido')} value={after} onChange={e=>write({after:e.target.value})}/>
  <textarea maxLength={1000} placeholder={t('Comment','Comentario')} aria-label={t('Comment','Comentario')} value={note} onChange={e=>write({note:e.target.value})}/>
  <p>{t('Suggestions','Sugerencias')+' · '+changes.size+' / 500'}</p>
 </Workbench>
}
function MergeReview({rows}:{rows:MergeRow[]}){
 const [selected,setSelected]=useState<MergeRow[]>([]),[shown,setShown]=useState<number|null>(null)
 const text=(n:number,i:number)=>selected.find(r=>r.n===n&&r.i===i)?.after
 const save=()=>apply(()=>{for(const {n,i,after} of selected)deck.slides[n].items[i].text=after})
 const slide=shown===null?null:deck.slides[shown]
 return <Workbench preview={slide&&<Drawing slide={{...slide,items:slide.items.map((a,i)=>({...a,text:text(shown!,i)??a.text}))}}/>} actions={<button disabled={!selected.length} onClick={save}>{t('Apply selected','Aplicar selección')}</button>}>
  {rows.map((row,k)=>{
   const {n,match,before,after,note}=row
   return <div key={k} style={{display:'contents'}}>
    <label>{t('Slide ','Diapositiva ')+(n+1)}
     {!match&&<strong>{t(' · Original changed or missing',' · Original modificado o ausente')}</strong>}
     {match&&before!==after&&<input type="checkbox" checked={selected.includes(row)} onChange={e=>{setSelected(e.target.checked?[...selected,row]:selected.filter(r=>r!==row));setShown(n)}}/>}
    </label>
    <del style={{whiteSpace:'pre-wrap'}}>{before}</del>
    <p style={{whiteSpace:'pre-wrap'}}>{'→ '+after}</p>
    {note&&<strong>{note}</strong>}
    <hr/>
   </div>
  })}
 </Workbench>
}
