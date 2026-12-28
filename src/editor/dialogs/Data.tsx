import {useEffect,useRef,useState} from 'react'
import {box,scene} from '../../engine/model'
import {t} from '../../engine/language'
import type {DataKind,Item} from '../../engine/types'
import {Cancel,closeMenu,openSheet} from '../menu'
import {kindName} from '../names'
import {add,change,current} from '../store'
import {boxOf,Color,Drawing,Select} from '../ui'

export const openData=(kind:DataKind,original?:Item)=>openSheet(kindName(kind)!,<DataEditor kind={kind} original={original}/>,'studio')
const example=(kind:DataKind)=>({
 chart:t('Spring\t28\nSummer\t45\nAutumn\t34\nWinter\t16','Primavera\t28\nVerano\t45\nOtoño\t34\nInvierno\t16'),
 table:t('Project\tOwner\tStatus\nResearch\tAlex\tDone\nDesign\tSam\tIn progress\nTesting\tLee\tNext','Proyecto\tResponsable\tEstado\nAnálisis\tAlex\tListo\nDiseño\tSam\tEn curso\nPruebas\tLee\tPendiente'),
 diagram:t('Plan\nBuild\nTest\nLaunch','Planear\nCrear\nProbar\nLanzar')
})[kind]
function DataEditor({kind,original}:{kind:DataKind;original?:Item}){
 const [draft,setDraft]=useState<Item>(()=>original?{...original}:box(kind,120,137,960,400,'#b74126',example(kind)))
 const input=useRef<HTMLTextAreaElement>(null),{bg}=current(),slide={bg,items:[draft]}
 useEffect(()=>input.current!.select(),[])
 const edit=(patch:Partial<Item>)=>setDraft({...draft,...patch})
 let valid=true
 try{scene(slide)}catch{valid=false}
 const help=kind==='diagram'?t('One step per line, 2–6 steps.','Un paso por línea, de 2 a 6 pasos.'):kind==='chart'?
  t('Paste two columns from Calc without headers. Use 2–12 rows of labels and numbers.','Pega dos columnas de Calc sin encabezados. Usa de 2 a 12 filas con etiquetas y números.'):
  t('Paste 2–12 rows from Calc, up to 7 columns. First row is the header.','Pega de 2 a 12 filas de Calc, hasta 7 columnas. La primera fila es el encabezado.')
 const layouts:[string,string][]=kind==='chart'?[['bars',t('Bars','Barras')],['columns',t('Columns','Columnas')]]:[['horizontal',t('Horizontal','Horizontal')],['vertical',t('Vertical','Vertical')]]
 function save(){
  closeMenu()
  if(original)change(()=>Object.assign(original,draft))
  else add(draft)
 }
 return <>
  <div className="visualPreview">{valid&&<Drawing slide={slide} viewBox={boxOf(draft)}/>}</div>
  <p>{help}</p>
  {kind!=='diagram'&&<small>{t('Separate columns with tabs, commas or semicolons.','Separa las columnas con tabulaciones, comas o punto y coma.')}</small>}
  <textarea ref={input} rows={5} aria-label={t('Source data','Datos de origen')} value={draft.text} onChange={e=>edit({text:e.target.value})}/>
  <div className="row">
   {kind!=='table'&&<Select label={t('Layout','Diseño')} options={layouts} value={draft.variant||layouts[0][0]} onChange={variant=>edit({variant})}/>}
   <Color aria-label={t('Color','Color')} value={draft.color} onChange={color=>edit({color})}/>
  </div>
  <p role="status">{valid?'':t('Check row lengths, values and limits.','Revisa la longitud de las filas, los valores y los límites.')}</p>
  <button disabled={!valid} onClick={save}>{original?t('Apply changes','Aplicar cambios'):t('Insert on slide','Insertar en diapositiva')}</button>
  <Cancel/>
 </>
}
