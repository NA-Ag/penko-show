import {useState} from 'react'
import {keyFor} from '../../engine/actions'
import {t} from '../../engine/language'
import {actionExample} from '../../engine/labs'
import {actionTargets} from '../../engine/model'
import type {Item} from '../../engine/types'
import {openSheet} from '../menu'
import {objectTitle} from '../names'
import {apply,current,editor,insert} from '../store'
import {AssetPanel,boxOf,Check,Drawing,Select} from '../ui'

export const openActions=(a:Item)=>openSheet(t('Click actions','Acciones al pulsar'),<ActionEditor a={a}/>,'assets')
export const insertPanels=()=>insert(actionExample(t))
function ActionEditor({a}:{a:Item}){
 const s=current(),old=a.trigger,{wired}=actionTargets(s)
 const available=s.items.map((o,i)=>[o,i] as const).filter(([o])=>!(o===a||o.hidden||o.flow||wired.has(o.layerKey)||o.trigger||o.jump!=null||o.step))
 const [name,setName]=useState(old?.name||(a.kind==='text'?a.text.replaceAll('\n',' ').slice(0,80):t('Button ','Botón ')+(editor.index+1)))
 const [mode,setMode]=useState(old?.mode||'toggle'),[conceal,setConceal]=useState(old?.conceal??true)
 const [selected,setSelected]=useState(()=>available.map(([o])=>o).filter(o=>o.layerKey!=null&&old?.keys.includes(o.layerKey)))
 const reset=mode==='reset'
 const save=()=>apply(()=>{a.trigger={mode,name:name.trim(),keys:reset?[]:selected.map(o=>keyFor(s,o)),conceal:!reset&&conceal}})
 return <AssetPanel className="actionEditor">
  <label>{t('Button name','Nombre del botón')}<input type="text" maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
  <label>{t('Action','Acción')}<Select value={mode} onChange={v=>{setMode(v);setConceal(['show','toggle'].includes(v))}} options={[
   ['toggle',t('Toggle layers','Alternar capas')],['show',t('Show layers','Mostrar capas')],['hide',t('Hide layers','Ocultar capas')],
   ['solo',t('Switch panels','Cambiar panel')],['reset',t('Reset layers','Restablecer capas')]]}/></label>
  <p>{reset?t('Restore the starting layers on this slide.','Recupera las capas iniciales de esta diapositiva.'):mode==='solo'?t('Show these layers and hide the targets of other panel buttons.','Muestra estas capas y oculta las de los demás botones de panel.'):t('Select one or more layers to control.','Elige una o varias capas para controlar.')}</p>
  {!reset&&<>
   <Check label={t('Start selected layers hidden','Ocultar al inicio las capas elegidas')} checked={conceal} onChange={setConceal}/>
   <div className="actionList">{available.map(([o,i])=><label key={i}>
    <input type="checkbox" checked={selected.includes(o)} onChange={e=>setSelected(e.target.checked?[...selected,o]:selected.filter(v=>v!==o))}/>
    <Drawing slide={{items:[o],bg:s.bg}} viewBox={boxOf(o)} aria-hidden="true"/>
    <span>{(i+1)+' · '+(o.kind==='text'?o.text:objectTitle(o)).slice(0,55)}</span>
   </label>)}</div>
  </>}
  <small>{t('Targets must be visible in the editor, with no slide link, click action or advance step. Layers reset when you re-enter this slide.','Elige capas visibles en el editor sin enlaces, acciones ni pasos de avance. Las capas se restablecen al volver a esta diapositiva.')}</small>
  <button disabled={!name.trim()||!reset&&!selected.length} onClick={save}>{t('Apply','Aplicar')}</button>
  {old&&<button onClick={()=>apply(()=>{delete a.trigger})}>{t('Remove action','Quitar acción')}</button>}
 </AssetPanel>
}
