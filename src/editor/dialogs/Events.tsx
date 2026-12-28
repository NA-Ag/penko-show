import {useId,useState} from 'react'
import {box,textInk,validRule} from '../../engine/model'
import {sessionValues} from '../../engine/events'
import {t} from '../../engine/language'
import {deck} from '../../engine/session'
import type {Item,Rule,RuleRow} from '../../engine/types'
import {closeMenu,openSheet} from '../menu'
import {add,apply,change,current} from '../store'
import {AssetPanel,Check,Select,useDraft} from '../ui'

export const openEvents=(original?:Item)=>openSheet(t('Event logic','Lógica de eventos'),<EventEditor original={original}/>,'assets')
export const openCounter=(original?:Item)=>openSheet(t('Live counter','Contador dinámico'),<CounterEditor original={original}/>,'assets')
export const openOutput=(a:Item)=>openSheet(t('Connect variable','Conectar variable'),<OutputEditor a={a}/>,'assets')

function firstRule(original?:Item):Rule{
 if(original?.rule)return structuredClone(original.rule)
 return {name:original?original.trigger?.name||original.text.trim().slice(0,80)||t('Action','Acción'):t('Collect a star','Recoger una estrella'),once:true,any:false,tests:[],updates:[['STARS','add',1]]}
}
const operand=(value:string)=>{
 const str=value.trim().toUpperCase()
 return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(str)?Number(str):str
}
/** Variables already used in the presentation. */
function knownNames(){
 const known=new Set(['STARS','SCORE','KEYS','TIME'])
 for(const slide of deck.slides)for(const a of slide.items){
  if(a.outputVar)known.add(a.outputVar)
  for(const [key,,v] of [...a.rule?.tests||[],...a.rule?.updates||[]]){
   known.add(key)
   if(typeof v==='string')known.add(v)
  }
 }
 return [...known]
}
function RowEditor({row,i,test,list,redraw,remove}:{row:RuleRow;i:number;test:boolean;list:string;redraw:()=>void;remove:()=>void}){
 const [key,setKey]=useState(row[0]),[value,setValue]=useState(String(row[2])),n=i+1
 const ops:[string,string][]=test?['=','<>','<','<=','>','>='].map(v=>[v,v]):[['add',t('Add','Sumar')],['subtract',t('Subtract','Restar')],['set',t('Set','Asignar')],['timer',t('Countdown','Cuenta regresiva')]]
 return <div className="eventLine">
  <input type="text" maxLength={24} list={list} aria-label={t('Variable ','Variable ')+n} value={key} onChange={e=>{setKey(e.target.value);row[0]=e.target.value.trim().toUpperCase();redraw()}}/>
  <Select label={t('Operation ','Operación ')+n} options={ops} value={row[1]} onChange={v=>{row[1]=v;redraw()}}/>
  <input type="text" list={list} aria-label={t('Value ','Valor ')+n} value={value} onChange={e=>{setValue(e.target.value);row[2]=operand(e.target.value);redraw()}}/>
  <button aria-label={t('Remove row ','Quitar fila ')+n} onClick={remove}>×</button>
 </div>
}
const keys=new WeakMap<RuleRow,number>()
let serial=0
/** A stable key for a row, so removing one keeps the text of the others. */
function keyOf(row:RuleRow){
 if(!keys.has(row))keys.set(row,++serial)
 return keys.get(row)
}
function EventEditor({original}:{original?:Item}){
 const [rule,edit]=useDraft(()=>firstRule(original)),[name,setName]=useState(rule.name),[known]=useState(knownNames),valid=validRule(rule)
 function save(){
  closeMenu()
  if(original)change(()=>{original.rule=rule})
  else add({...box('text',365,270,470,96,textInk(current().bg),rule.name,46,true),rule})
 }
 return <AssetPanel className="eventEditor">
  <p>{t('Click or press Enter. Conditions are checked first, then changes run in order before any linked action. Values start at zero and last until replay.','Haz clic o pulsa Intro. Primero se comprueban las condiciones y luego se aplican los cambios en orden antes de la acción vinculada. Los valores empiezan en cero y duran hasta reiniciar.')}</p>
  <label>{t('Button name','Nombre del botón')}<input type="text" maxLength={80} value={name} onChange={e=>{setName(e.target.value);edit(r=>{r.name=e.target.value.trim()})}}/></label>
  <Check label={t('Only once per presentation','Solo una vez por presentación')} checked={rule.once} onChange={once=>edit(r=>{r.once=once})}/>
  <datalist id="eventNames">{known.map(key=><option key={key} value={key}>{key}</option>)}</datalist>
  <div>{[true,false].map(test=>{
   const list=test?rule.tests:rule.updates
   return <div key={String(test)} className="eventCard">
    <strong>{test?t('01   Conditions','01   Condiciones'):t('02   Changes','02   Cambios')}</strong>
    {test&&list.length>1&&<Select label={t('Match','Coincidencia')} value={Number(rule.any)} options={[[0,t('All conditions','Todas las condiciones')],[1,t('Any condition','Cualquier condición')]]} onChange={v=>edit(r=>{r.any=v==='1'})}/>}
    {list.map((row,i)=><RowEditor key={keyOf(row)} row={row} i={i} test={test} list="eventNames" redraw={()=>edit()} remove={()=>edit(()=>{list.splice(i,1)})}/>)}
    <button disabled={list.length>=8} onClick={()=>edit(()=>{list.push(test?['STARS','>=',1]:['SCORE','add',1])})}>{test?t('Add condition','Añadir condición'):t('Add change','Añadir cambio')}</button>
   </div>
  })}</div>
  <p>{t('Use A–Z for names. The last field accepts a number or another variable. Countdowns use seconds (up to 24 hours). Insert a live counter to display a value.','Usa A–Z para los nombres. El último campo admite un número u otra variable. La cuenta regresiva usa segundos (hasta 24 horas). Inserta un contador dinámico para mostrar un valor.')}</p>
  <small role="status">{valid?'':t('Add a condition or change. Use a button name and variable names of 1–24 letters.','Añade una condición o cambio. Escribe un nombre de botón y variables de 1 a 24 letras.')}</small>
  <button disabled={!valid} onClick={save}>{t('Apply','Aplicar')}</button>
  {original?.rule&&<button onClick={()=>apply(()=>{delete original.rule})}>{t('Remove logic','Quitar lógica')}</button>}
 </AssetPanel>
}
function CounterEditor({original}:{original?:Item}){
 const [text,setText]=useState(original?.text||t('Stars  [[STARS]]','Estrellas  [[STARS]]')),example=sessionValues().format(text),plain=example===text
 function save(){
  closeMenu()
  if(original)change(()=>Object.assign(original,{text,dynamic:true}))
  else add({...box('text',60,60,560,72,textInk(current().bg),text,38,true),dynamic:true})
 }
 return <AssetPanel>
  <p>{t('Wrap variable names in double brackets. Use several values in one text box.','Encierra cada variable entre corchetes dobles. Puedes usar varios valores en un cuadro.')}</p>
  <textarea rows={4} aria-label={t('Counter text','Texto del contador')} value={text} onChange={e=>setText(e.target.value)}/>
  <p>{plain?t('Example · Keys [[KEYS]]','Ejemplo · Llaves [[KEYS]]'):example}</p>
  <button disabled={plain} onClick={save}>{t('Apply','Aplicar')}</button>
  {original?.dynamic&&<button onClick={()=>apply(()=>{delete original.dynamic})}>{t('Use plain text','Usar texto normal')}</button>}
 </AssetPanel>
}
function OutputEditor({a}:{a:Item}){
 const v=a.live!,calculated=v.type==='lab'||v.type==='script'&&v.rows.every(row=>Number.isFinite(Number(row[1])))
 const [key,setKey]=useState(a.outputVar||'RESULT'),[source,setSource]=useState(a.outputInput||!calculated?'input':'result')
 const name=key.trim().toUpperCase(),valid=/^[A-Z]{1,24}$/.test(name),hasSource=v.type==='script'||v.type==='lab',id=useId()
 const options:[string,string][]=[['input',t('Input · A1','Entrada · A1')]]
 if(calculated)options.unshift(['result',t('Calculated result · B1','Resultado calculado · B1')])
 return <AssetPanel>
  <label htmlFor={id}>{t('Variable','Variable')}<input id={id} type="text" maxLength={24} value={key} onChange={e=>setKey(e.target.value)}/></label>
  {hasSource&&<Select label={t('Source','Origen')} options={options} value={source} onChange={setSource}/>}
  <p>{v.type==='quiz'?t('Each answer sets 1 for correct or 0 for incorrect.','Cada respuesta asigna 1 si es correcta o 0 si es incorrecta.'):v.type==='flip'?t('Revealing sets 1. Hiding sets 0.','Mostrar asigna 1. Ocultar asigna 0.'):t('The value updates when the viewer uses the controls. Only numeric results can be connected.','El valor cambia al usar los controles. Solo se pueden conectar resultados numéricos.')}</p>
  <p>{valid?t('Live counter','Contador dinámico')+' · [['+name+']]':t('Use 1–24 letters A–Z.','Usa de 1 a 24 letras A–Z.')}</p>
  <button disabled={!valid} onClick={()=>apply(()=>{a.outputVar=name;a.outputInput=hasSource&&source==='input'})}>{t('Apply','Aplicar')}</button>
  {a.outputVar&&<button onClick={()=>apply(()=>{delete a.outputVar;delete a.outputInput})}>{t('Disconnect','Desconectar')}</button>}
 </AssetPanel>
}
