import {useCallback,useEffect,useRef,useState} from 'react'
import {t} from '../../engine/language'
import {box,dataRows,editOrder} from '../../engine/model'
import {calcRows,guard,outlineSlides,writerHandout,writerOutline,type Section,type Sheet} from '../../engine/office'
import {deck} from '../../engine/session'
import type {Slide} from '../../engine/types'
import {Cancel,closeMenu,failure,openSheet} from '../menu'
import {download} from '../output'
import {apply,editor} from '../store'
import {BenchSelect,Check,Commit,Drawing,useAlive,Workbench} from '../ui'

export const openHandout=()=>openSheet(t('Writer handout','Material para Writer'),<Handout/>)
export const openOffice=()=>openSheet(t('From Writer or Calc','Desde Writer o Calc'),<OfficeImport/>,'workbench')

function Handout(){
 const [notes,setNotes]=useState(false),[busy,setBusy]=useState(false),alive=useAlive()
 async function save(){
  setBusy(true)
  try{
   const blob=await writerHandout(notes)
   if(alive.current){closeMenu();download(blob,'penko')}
  }catch{if(alive.current)failure()}
 }
 return <>
  <Check label={t('Include speaker notes','Incluir notas del presentador')} checked={notes} onChange={setNotes}/>
  <button disabled={busy} onClick={save}>{t('Download .penko','Descargar .penko')}</button>
  <Cancel/>
 </>
}
type Source={sections:Section[]}|{sheets:Sheet[]}|null
type Outcome=Slide[]|'problem'|null
async function readOffice(f:File):Promise<Source>{
 guard(f.size<16000000)
 if(/\.penko$/i.test(f.name))return {sections:await writerOutline(f)}
 const book=JSON.parse(await f.text()) as {format?:unknown;sheets:Sheet[]}
 guard(book.format==='calc1'&&book.sheets.length&&book.sheets.length<=200)
 return {sheets:book.sheets.map(({name,cells})=>{guard(typeof name==='string'&&Array.isArray(cells));return {name,cells}})}
}
function OfficeImport(){
 const [source,setSource]=useState<Source>(null),[slides,setSlides]=useState<Outcome>(null),[shown,setShown]=useState(0),serial=useRef(0),alive=useAlive()
 const show=useCallback((next:Outcome)=>{setSlides(next);setShown(0)},[])
 async function load(f:File){
  const id=++serial.current
  setSource(null);show(null)
  try{
   const next=await readOffice(f)
   if(id===serial.current&&alive.current)setSource(next)
  }catch{if(id===serial.current)show('problem')}
 }
 const list=Array.isArray(slides)?slides:null,full=!!list&&list.length+deck.slides.length>500
 const save=()=>apply(()=>{editOrder(deck.slides,()=>deck.slides.splice(editor.page+1,0,...list!));editor.page++;editor.index=-1;editor.picked=[]})
 const preview=list&&<>
  <Drawing slide={list[shown]}/>
  {list.length>1&&<BenchSelect title={t('Preview slide','Vista previa')} options={list.map((_,i)=>[i,String(i+1)])} value={shown} onChange={v=>setShown(Number(v))}/>}
 </>
 return <Workbench preview={preview} actions={<button disabled={!list||full} onClick={save}>{t('Add after this slide','Añadir después de esta diapositiva')}</button>}>
  <p>{t('Use .penko headings to create slides, or import a snapshot of a .pcalc range. Reopen the file to update values.','Crea diapositivas con títulos de .penko o importa valores de un rango .pcalc. Vuelve a abrir el archivo para actualizar los valores.')}</p>
  <input type="file" accept=".penko,.pcalc" aria-label={t('Office file','Archivo de Office')} onChange={e=>{const f=e.target.files?.[0];if(f)void load(f)}}/>
  <div>{source&&('sections' in source?<OutlineFields sections={source.sections} show={show}/>:<RangeFields sheets={source.sheets} show={show}/>)}</div>
  <p role="status">{slides==='problem'?t('Check the file, headings or range. Charts need numbers in column two.','Revisa el archivo, los títulos o el rango. Las gráficas necesitan números en la segunda columna.'):
   full?t('Limit of 500 slides.','Límite de 500 diapositivas.'):list?list.length+t(' slides',' diapositivas'):''}</p>
 </Workbench>
}
function OutlineFields({sections,show}:{sections:Section[];show:(next:Outcome)=>void}){
 const [dark,setDark]=useState(false)
 useEffect(()=>{try{show(outlineSlides(sections,dark))}catch{show('problem')}},[sections,dark,show])
 return <Check label={t('Dark slides','Diapositivas oscuras')} checked={dark} onChange={setDark}/>
}
function RangeFields({sheets,show}:{sheets:Sheet[];show:(next:Outcome)=>void}){
 const [tab,setTab]=useState(0),[range,setRange]=useState('A1:B4'),[kind,setKind]=useState<'table'|'chart'>('table'),[heading,setHeading]=useState(true),task=useRef(0),field=useRef<HTMLDivElement>(null)
 const refresh=useCallback(async(area:string)=>{
  const run=++task.current
  try{
   const rows=await calcRows(sheets,tab,area.trim().toUpperCase())
   if(run!==task.current)return
   const raw=(kind==='chart'&&heading?rows.slice(1):rows).map(r=>r.map(v=>v.replace(/[\t\n\r]/g,' ')).join('\t')).join('\n')
   dataRows(kind,raw)
   show([{bg:'#fffaf2',transition:'fade',notes:'',items:[box('text',65,42,1080,88,'#163438',sheets[tab].name,57,true),box(kind,64,155,1072,460,'#206373',raw)]}])
  }catch{if(run===task.current)show('problem')}
 },[sheets,tab,kind,heading,show])
 useEffect(()=>{void refresh(range);const tasks=task;return()=>{tasks.current++}},[refresh,range])
 return <div ref={field} style={{display:'contents'}}>
  <BenchSelect title={t('Worksheet','Hoja')} options={sheets.map((s,i)=>[i,s.name])} value={tab} onChange={v=>setTab(Number(v))}/>
  <label>{t('Range','Rango')}<Commit value={range} onCommit={setRange} onInput={()=>{task.current++;show(null)}}/></label>
  <BenchSelect title={t('Insert as','Insertar como')} options={[['table',t('Table','Tabla')],['chart',t('Chart','Gráfica')]]} value={kind} onChange={v=>setKind(v as typeof kind)}/>
  <Check label={t('First row is a heading','La primera fila es encabezado')} checked={heading} onChange={setHeading}/>
  <small>{t('2–12 rows, up to 7 columns. Charts use 2 columns. Verify formula results.','De 2 a 12 filas y hasta 7 columnas. Las gráficas usan 2 columnas. Verifica los resultados de las fórmulas.')}</small>
  <button onClick={()=>void refresh(range)}>{t('Refresh preview','Actualizar vista previa')}</button>
 </div>
}
