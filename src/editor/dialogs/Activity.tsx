import {useState} from 'react'
import {checkActivity} from '../../engine/activities'
import {t} from '../../engine/language'
import {box} from '../../engine/model'
import type {Flip,Item,Lab,Quiz} from '../../engine/types'
import {closeMenu,openSheet} from '../menu'
import {add,change} from '../store'
import {AssetPanel,Drawing,Select} from '../ui'

export const openActivity=(original?:Item)=>openSheet(t('Live activities','Actividades interactivas'),<ActivityEditor original={original}/>,'assets')
interface Drafts{quiz:Quiz;flip:Flip;lab:Lab}
const color='#a93d24'
function firstDrafts(original?:Item):Drafts{
 const drafts:Drafts={
  quiz:{type:'quiz',title:t('Which number is prime?','¿Qué número es primo?'),choices:['9','11','15'],correct:1,answer:t('Only 1 and 11 divide 11 exactly.','Solo 1 y 11 dividen a 11 exactamente.')},
  flip:{type:'flip',title:t('What is the capital of Peru?','¿Cuál es la capital de Perú?'),answer:'Lima'},
  lab:{type:'lab',title:t('Total cost for up to 20 tickets','Costo total de hasta 20 entradas'),base:10,rate:15}
 }
 const live=structuredClone(original?.live)
 return live&&live.type in drafts?{...drafts,[live.type]:live}:drafts
}
const Text=({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void})=>
 <label>{label}<input type="text" maxLength={240} value={value} onChange={e=>onChange(e.target.value)}/></label>
/** Keeps what was typed, so an unfinished number is not rewritten. */
function Amount({label,value,onChange}:{label:string;value:number;onChange:(value:number)=>void}){
 const [text,setText]=useState(String(value))
 return <label>{label}<input type="number" value={text} onChange={e=>{setText(e.target.value);onChange(e.target.valueAsNumber)}}/></label>
}
function ActivityEditor({original}:{original?:Item}){
 const [drafts,setDrafts]=useState(()=>firstDrafts(original)),[type,setType]=useState<keyof Drafts>(()=>original?.live&&original.live.type in drafts?original.live.type as keyof Drafts:'quiz')
 const {quiz,lab}=drafts,live=drafts[type],edit=(patch:Partial<Quiz>|Partial<Flip>|Partial<Lab>)=>setDrafts({...drafts,[type]:{...live,...patch}})
 let valid=true
 try{checkActivity(live)}catch{valid=false}
 function save(){
  closeMenu()
  if(original)change(()=>{
   if(original.live!.type!==live.type){delete original.outputVar;delete original.outputInput}
   original.live=live
  })
  else add({...box('live',240,137.5,720,400,color),live})
 }
 return <AssetPanel>
  <Select label={t('Activity','Actividad')} value={type} onChange={v=>setType(v as keyof Drafts)} options={[['quiz',t('Quick quiz','Cuestionario')],['flip',t('Reveal card','Tarjeta de repaso')],['lab',t('What-if calculator','Simulador')]]}/>
  <div key={type}>
   <Text label={t('Prompt','Enunciado')} value={live.title} onChange={title=>edit({title})}/>
   {type==='quiz'&&<>
    {quiz.choices.map((choice,i)=><Text key={i} label={t('Choice ','Opción ')+(i+1)} value={choice} onChange={v=>edit({choices:quiz.choices.map((c,n)=>n===i?v:c)})}/>)}
    <label>{t('Correct choice','Opción correcta')}<Select value={quiz.correct} options={[0,1,2].map(i=>[i,String(i+1)])} onChange={v=>edit({correct:Number(v)})}/></label>
   </>}
   {live.type==='lab'?<>
    <Amount label={t('Starting amount','Cantidad inicial')} value={lab.base} onChange={base=>edit({base})}/>
    <Amount label={t('Per unit','Por unidad')} value={lab.rate} onChange={rate=>edit({rate})}/>
   </>:<Text label={type==='quiz'?t('Explanation','Explicación'):t('Answer','Respuesta')} value={live.answer} onChange={answer=>edit({answer})}/>}
  </div>
  <div className="livePreview">{valid&&<Drawing viewBox="0 0 720 400" slide={{bg:'#fff',items:[{...box('live',0,0,720,400,original?.color||color),live}]}}/>}</div>
  <p role="alert">{valid?'':t('Complete all fields. Use distinct choices and numbers up to 10 million.','Completa los campos. Usa opciones distintas y números de hasta 10 millones.')}</p>
  <button disabled={!valid} onClick={save}>{t('Apply','Aplicar')}</button>
  <p>{t('Try it in Present mode. HTML keeps the controls working. PowerPoint and PDF show the starting view.','Pruébalo al presentar. HTML conserva los controles. PowerPoint y PDF muestran la vista inicial.')}</p>
 </AssetPanel>
}
