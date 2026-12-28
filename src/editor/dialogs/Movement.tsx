import {useState} from 'react'
import {keyFor} from '../../engine/actions'
import {assetTitle} from '../../engine/art'
import {t} from '../../engine/language'
import {deck} from '../../engine/session'
import type {Drive,DriveKey,Item} from '../../engine/types'
import {openSheet} from '../menu'
import {objectTitle} from '../names'
import {apply,current} from '../store'
import {AssetPanel,Select} from '../ui'

export const openMovement=(a:Item)=>openSheet(t('Interactive movement','Movimiento interactivo'),<MovementEditor a={a}/>,'assets')
const axes=():[DriveKey,string][]=>[['x','Horizontal'],['y','Vertical'],['angle',t('Rotation (°)','Giro (°)')],['scale',t('Scale (%)','Escala (%)')]]
function variables(){
 const names=new Set<string>()
 for(const slide of deck.slides)for(const o of slide.items){
  if(o.outputVar)names.add(o.outputVar)
  for(const row of o.rule?.updates||[])names.add(row[0])
 }
 return [...names]
}
function pieceName(a:Item){
 if(a.kind==='image'&&!a.drop)return t('Picture','Imagen')
 return a.drop?.name||a.rule?.name||(a.kind==='art'?assetTitle(a):a.text?.slice(0,80))||t('Piece','Pieza')
}
function MovementEditor({a}:{a:Item}){
 const s=current(),canDrag=!a.trigger&&a.jump==null&&!['model','live'].includes(a.kind)
 const targets=s.items.flatMap((o,i):[number,string][]=>o===a||o.hidden&&o.layerKey!==a.drop?.key?[]:[[i,(i+1)+' · '+(o.kind==='text'?o.text:objectTitle(o)).slice(0,45)]])
 const [mode,setMode]=useState(a.drive||!canDrag?'drive':'drag'),[name,setName]=useState(()=>pieceName(a))
 const [dest,setDest]=useState(()=>{
  if(a.drop?.key===-1)return 'missing'
  const i=a.drop?.key?s.items.findIndex(o=>o.layerKey===a.drop!.key):-1
  return i<0?'':String(i)
 })
 const [fields,setFields]=useState(()=>axes().map(([key]):[DriveKey,string,string]=>[key,a.drive?.[key]?.[0]||'',String(a.drive?.[key]?.[1]??1)]))
 const drag=mode==='drag',pairs=fields.filter(([,v])=>v.trim()).map(([k,v,f]):[DriveKey,[string,number]]=>[k,[v.trim().toUpperCase(),f===''?NaN:Number(f)]])
 const bad=drag?!name.trim()||dest==='missing':!pairs.length||pairs.some(([,[v,n]])=>!/^[A-Z]{1,24}$/.test(v)||!Number.isFinite(n)||Math.abs(n)>5000)
 const save=()=>apply(()=>{
  delete a.drive;delete a.drop
  if(drag)a.drop={name:name.trim(),key:dest===''?0:keyFor(s,s.items[Number(dest)])}
  else a.drive=Object.fromEntries(pairs) as Drive
 })
 const write=(i:number,part:1|2,value:string)=>setFields(fields.map((row,n)=>n===i?part===1?[row[0],value,row[2]]:[row[0],row[1],value]:row))
 const modes:[string,string][]=[['drive',t('Follow variables','Seguir variables')]]
 if(canDrag)modes.unshift(['drag',t('Drag and drop','Arrastrar y soltar')])
 return <AssetPanel>
  <label>{t('During playback','Durante la presentación')}<Select options={modes} value={mode} onChange={setMode}/></label>
  <div hidden={!drag}>
   <label>{t('Piece name','Nombre de la pieza')}<input type="text" maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
   <label>{t('Drop target','Destino')}<Select value={dest} onChange={setDest} options={[['',t('Anywhere on the slide','Cualquier lugar de la diapositiva')],...(a.drop?.key===-1?[['missing',t('Missing target · select another','Falta el destino · elige otro')] as [string,string]]:[]),...targets]}/></label>
   <p>{t('Drop the center of the piece inside its target. A miss returns it to its last position. Add Event logic to reward a successful drop.','Suelta el centro de la pieza dentro de su destino. Si fallas, vuelve a su última posición. Añade Lógica de eventos para premiar los aciertos.')}</p>
   <p>{t('Keyboard: arrows move, Shift moves faster, Enter drops and Home cancels.','Teclado: las flechas mueven, Mayús acelera, Intro suelta e Inicio cancela.')}</p>
  </div>
  <div hidden={drag}>
   <p>{t('Each value multiplies a variable. For example, a scale of 20 adds 20% per point. Leave unused variables blank.','Cada valor multiplica una variable. Por ejemplo, una escala de 20 aumenta el tamaño un 20 % por punto. Deja en blanco las variables que no uses.')}</p>
   <datalist id="driveNames">{variables().map(key=><option key={key} value={key}>{key}</option>)}</datalist>
   {axes().map(([key,label],i)=><label key={key}>{label}
    <input type="text" maxLength={24} placeholder={t('Variable','Variable')} list="driveNames" aria-label={label+' · '+t('Variable','Variable')} value={fields[i][1]} onChange={e=>write(i,1,e.target.value)}/>
    <input type="number" step="any" min={-5000} max={5000} aria-label={label+' · '+t('Factor','Factor')} value={fields[i][2]} onChange={e=>write(i,2,e.target.value)}/>
   </label>)}
  </div>
  <small>{bad&&!drag?t('Use variable names of 1–24 letters and factors between −5000 and 5000.','Usa nombres de 1 a 24 letras y factores entre −5000 y 5000.'):''}</small>
  <button disabled={bad} onClick={save}>{t('Apply','Aplicar')}</button>
  {(a.drop||a.drive)&&<button onClick={()=>apply(()=>{delete a.drive;delete a.drop})}>{t('Remove movement','Quitar movimiento')}</button>}
 </AssetPanel>
}
