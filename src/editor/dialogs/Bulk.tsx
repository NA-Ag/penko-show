import {useMemo,useState} from 'react'
import {fillSlide,slideRows} from '../../engine/bulk'
import {t} from '../../engine/language'
import {decorate,editOrder} from '../../engine/model'
import {deck} from '../../engine/session'
import type {Slide} from '../../engine/types'
import {openSheet} from '../menu'
import {apply,current,editor} from '../store'
import {AssetPanel,Drawing,Range,Select} from '../ui'

export const openBulk=()=>openSheet(t('Slides from data','Diapositivas desde datos'),<BulkSlides/>,'assets')
type Data=ReturnType<typeof slideRows>
function problem(e:unknown){
 const hints:Partial<Record<string,string>>={
  limit:t('Use up to 1 MB, 100 columns and 500 slides total. Large artwork may require smaller batches.','Usa hasta 1 MB, 100 columnas y 500 diapositivas en total. Las imágenes grandes pueden requerir lotes menores.'),
  empty:t('Match at least one text box to a column.','Asocia al menos un cuadro de texto a una columna.'),
  field:t('A placeholder does not match a column name.','Un marcador no coincide con ningún encabezado.')
 }
 return e instanceof Error&&hints[e.message]||t('Check unique headers, quotes, row lengths and valid activity answers.','Revisa encabezados únicos, comillas, longitud de filas y respuestas válidas.')
}
function generate(base:Slide,data:Data,fields:Map<number,number>){
 if(deck.slides.length+data.rows.length-1>500||JSON.stringify(base).length*data.rows.length>32000000)throw Error('limit')
 let bytes=0
 return data.rows.map(row=>{
  const slide=fillSlide(base,data.headers,row,fields)
  bytes+=JSON.stringify(slide).length
  if(bytes>32000000)throw Error('limit')
  return slide
 })
}
function BulkSlides(){
 const [base]=useState(current),[raw,setRaw]=useState(''),[fields,setFields]=useState(()=>new Map<number,number>()),[row,setRow]=useState(1),[fileError,setFileError]=useState('')
 const {data,batch,error}=useMemo(()=>{
  let data:Data|undefined,batch:Slide[]|undefined,error=''
  if(raw.trim())try{data=slideRows(raw);batch=generate(base,data,fields)}catch(e){error=problem(e)}
  return {data,batch,error}
 },[raw,fields,base])
 function read(text:string){setRaw(text);setFields(new Map());setRow(1);setFileError('')}
 async function load(f:File){
  try{
   if(f.size>1000000)throw Error('limit')
   read(await f.text())
  }catch(e){setFileError(problem(e))}
 }
 function match(i:number,value:string){
  const next=new Map(fields)
  if(value==='')next.delete(i)
  else next.set(i,Number(value))
  setFields(next);setRow(1)
 }
 const save=()=>apply(()=>{
  // The first row keeps the original slide, so links to it still work.
  const [first,...rest]=batch!
  Object.assign(base,first)
  editOrder(deck.slides,()=>deck.slides.splice(editor.page+1,0,...rest))
  editor.index=-1;editor.picked=[]
 })
 const shown=fileError?undefined:batch
 return <AssetPanel className="bulkSlides">
  <p>{t('Paste a table from Calc with column names, or open CSV or TSV. Match text boxes below or put {{City}} in slide text, quiz questions, choices or answers.','Pega una tabla de Calc con encabezados o abre un CSV o TSV. Asocia cuadros de texto o escribe {{Ciudad}} en textos, preguntas, opciones o respuestas.')}</p>
  <input type="file" accept=".csv,.tsv,.txt" onChange={e=>{const f=e.target.files?.[0];if(f)void load(f)}}/>
  <textarea rows={5} aria-label={t('Table data','Datos de la tabla')} placeholder={t('City,Country\nOaxaca,Mexico\nLima,Peru','Ciudad,País\nOaxaca,México\nLima,Perú')} value={raw} onChange={e=>read(e.target.value)}/>
  <div>{data&&base.items.map((a,i)=>a.kind==='text'&&!a.hidden&&<label key={i}>{(i+1)+' · '+a.text.slice(0,45)}
   <Select value={fields.get(i)??''} onChange={v=>match(i,v)} options={[['',t('Keep text or placeholders','Conservar texto o marcadores')],...data.headers.map((name,j):[number,string]=>[j,name])]}/></label>)}</div>
  <p role="status">{fileError||error||(shown?t('Preview ','Vista previa ')+row+' / '+shown.length+t(' · Undo reverses the whole batch.',' · Deshacer revierte todo el lote.'):'')}</p>
  <Range min={1} max={shown?.length||1} hidden={!shown||shown.length===1} aria-label={t('Preview row','Fila de vista previa')} value={row} onChange={setRow}/>
  <div className="bulkPreview">{shown&&<Drawing slide={decorate(shown[row-1],deck.master,editor.page+row-1,deck.theme)}/>}</div>
  <button disabled={!shown} onClick={save}>{t('Replace this slide with generated slides','Sustituir esta diapositiva por las generadas')}</button>
 </AssetPanel>
}
