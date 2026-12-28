import {useLayoutEffect,useRef,useState,type PointerEvent} from 'react'
import {ink} from '../../engine/colors'
import {animateSlide,composed} from '../../engine/compose'
import {t} from '../../engine/language'
import {actionTargets,box,revealOrder} from '../../engine/model'
import {followConnectors,wireVisibility} from '../../engine/navigation'
import {deck} from '../../engine/session'
import {entrance} from '../../engine/steps'
import type {Item,Slide} from '../../engine/types'
import {choose,failure,openSheet} from '../menu'
import {objectCaption} from '../names'
import {apply,change,current,editor} from '../store'
import {BenchSelect,Commit,Drawing,useDraft,Workbench} from '../ui'

export const openTiming=()=>openSheet(t('Animation timeline','Línea de animación'),<TimingStudio/>,'workbench')
const duration=(a:Item)=>a.frames?.at(-1)![0]??a.duration??(a.path?1200:a.effect==='trace'?900:450)

/** Plays the transition and the entrances that share a click with the chosen object. */
function playGroup(svg:SVGSVGElement,s:Slide,selected:number){
 animateSlide(svg,s,deck.slides[editor.page-1])
 const nodes=svg.querySelectorAll<SVGElement>('[data-index]'),groups=revealOrder(s.items),group=groups.find(row=>row.includes(selected))
 s.items.forEach((a,i)=>{
  if(a.hidden)return
  if(!a.step&&!group||group?.includes(i))entrance(nodes[i],a)
  else if(a.step&&(!group||groups.findIndex(row=>row.includes(i))>groups.indexOf(group)))nodes[i].setAttribute('visibility','hidden')
 })
 wireVisibility(svg);followConnectors(svg,s)
}
function TimingStudio(){
 const [original]=useState(current),[s,edit]=useDraft(()=>structuredClone(original)),[plays,setPlays]=useState(0)
 const [selected,setSelected]=useState(()=>editor.index>=0&&!s.items[editor.index].hidden?editor.index:s.items.findIndex(a=>!a.hidden))
 const svg=useRef<SVGSVGElement>(null),playing=useRef(false),a:Item|undefined=s.items[selected]
 const play=()=>{playing.current=true;setPlays(n=>n+1)}
 useLayoutEffect(()=>{if(plays){playGroup(svg.current!,s,selected);playing.current=false}
 // It plays only when asked, with the values of that moment.
 },[plays])
 const update=(fn:()=>void,preview=false)=>{edit(fn);if(preview)play()}
 function stagger(){
  const list=s.items.filter(o=>!o.hidden&&!o.step&&!o.frames&&!o.path)
  if(list.length)setSelected(s.items.indexOf(list[0]))
  update(()=>list.forEach((o,i)=>{
   o.delay=Math.min(250,Math.floor(5000/Math.max(1,list.length-1)))*i
   if(!o.effect||o.effect==='none')o.effect=o.kind==='vector'?'trace':'fade'
  }),true)
 }
 const transitions=[t('None','Ninguna'),t('Fade','Fundido'),t('Morph','Transformar'),t('Slide','Deslizar'),t('Lift','Elevar'),t('Wipe','Barrido'),'Zoom',t('Split','Dividir')]
 const effects:[string,string][]=[['none',t('None','Ninguno')],['fade',t('Fade','Fundido')],['rise',t('Rise','Subir')],['sweep',t('Sweep','Barrido')],['trace',t('Draw on','Trazar')],['zoom','Zoom'],['bounce',t('Bounce','Rebote')],['spin',t('Turn','Giro')]]
 const {under,over}=composed(original)
 return <Workbench preview={<Drawing svgRef={svg} slide={{...s,under,over}} selected={playing.current?-1:selected}/>} tracks={<Tracks s={s} selected={selected} select={setSelected} edit={edit}/>} actions={<>
  <button onClick={stagger}>{t('Stagger entrances','Escalonar entradas')}</button>
  <button onClick={play}>{t('Preview group','Ver grupo')}</button>
  <button onClick={()=>apply(()=>{Object.assign(original,s);editor.picked=[]})}>{t('Apply','Aplicar')}</button>
 </>}>
  <BenchSelect title={t('Transition','Transición')} value={s.transition} options={['none','fade','morph','slide','lift','wipe','zoom','split'].map((v,i)=>[v,transitions[i]])} onChange={v=>update(()=>{s.transition=v},true)}/>
  <BenchSelect title={t('Transition duration','Duración de transición')} value={s.speed||500} options={[250,500,1000].map(ms=>[ms,ms+' ms'])} onChange={v=>update(()=>{s.speed=Number(v)},true)}/>
  <p>{t('Drag a bar to set its delay. Each click starts a new clock. Morph matches unchanged text, pictures and shapes on the preceding slide.','Arrastra una barra para ajustar la espera. Cada clic reinicia el reloj. Transformar busca el mismo texto, imágenes y formas en la diapositiva anterior.')}</p>
  <div key={selected}>{a?<>
   <strong>{objectCaption(a,selected)}</strong>
   <BenchSelect title={t('Entrance','Entrada')} options={effects} value={a.effect||'none'} onChange={v=>update(()=>{a.effect=v},true)}/>
   <BenchSelect title={t('Start','Inicio')} disabled={actionTargets(s).all.has(a.layerKey)} value={a.step?'step':'auto'} options={[['auto',t('With slide','Con la diapositiva')],['step',t('On advance','Al avanzar')]]} onChange={v=>update(()=>{a.step=v==='step'})}/>
   <label>{t('Delay (ms)','Espera (ms)')}<Commit type="number" min={0} max={5000} value={a.delay??0} onCommit={v=>update(()=>{a.delay=Number(v)})}/></label>
   <label>{t('Duration (ms)','Duración (ms)')}<Commit type="number" min={0} max={5000} disabled={!!a.frames} value={a.duration??duration(a)} onCommit={v=>update(()=>{a.duration=Number(v)})}/></label>
  </>:<p>{t('Add a visible object to edit its timing.','Añade un objeto visible para editar sus tiempos.')}</p>}</div>
 </Workbench>
}
interface TracksProps{s:Slide;selected:number;select:(i:number)=>void;edit:(fn:()=>void)=>void}
function Tracks({s,selected,select,edit}:TracksProps){
 const groups=revealOrder(s.items),natural=Math.max(10000,...s.items.map(a=>duration(a)+(a.delay||0))),[held,setHeld]=useState<number|null>(null)
 // The scale stays fixed while a bar is dragged.
 const scale=held??natural
 const order=[s.items.flatMap((a,i)=>!a.hidden&&!a.step?[i]:[]),...groups]
 const swap=(k:number,dir:number)=>edit(()=>{
  const list=groups.slice(),[members]=list.splice(k-1,1)
  list.splice(k-1+dir,0,members)
  list.forEach((set,n)=>set.forEach(j=>{s.items[j].order=n}))
 })
 return <div className="tracks">{order.flatMap((members,k)=>members.length?[
  <strong key={'h'+k}>{(k?t('Click ','Clic ')+k:t('Slide start','Inicio de diapositiva'))+'   ·   0 – '+scale/1000+' s'}
   {k>0&&[-1,1].map(dir=><button key={dir} disabled={!groups[k-1+dir]} onClick={()=>swap(k,dir)}>{dir<0?'↑':'↓'}</button>)}</strong>,
  ...members.map(i=><Track key={i} a={s.items[i]} name={objectCaption(s.items[i],i)} active={selected===i} scale={scale} select={()=>select(i)} edit={edit} hold={on=>setHeld(on?scale:null)}/>)
 ]:[])}</div>
}
function Track({a,name,active,scale,select,edit,hold}:{a:Item;name:string;active:boolean;scale:number;select:()=>void;edit:(fn:()=>void)=>void;hold:(on:boolean)=>void}){
 const drag=useRef<{x:number;delay:number}|null>(null),delay=a.delay||0
 function move(e:PointerEvent<HTMLDivElement>){
  const from=drag.current
  if(from)edit(()=>{a.delay=Math.min(5000,Math.max(0,50*Math.round((from.delay+(e.clientX-from.x)*scale/e.currentTarget.clientWidth)/50)))})
 }
 return <div>
  <button className={active?'active':undefined} title={name} onClick={select}>{name}</button>
  <div onPointerDown={e=>{if(e.button===0){e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,delay};hold(true)}}} onPointerMove={move} onLostPointerCapture={()=>{drag.current=null;hold(false);select()}}>
   <span className={a.path||a.frames||a.effect&&a.effect!=='none'?undefined:'still'} style={{left:delay/scale*100+'%',width:duration(a)/scale*100+'%'}}/>
  </div>
  <small>{delay+' + '+duration(a)+' ms'}</small>
 </div>
}

/** Splits a painting into one image per layer, so each can appear on its own. */
export function openAnimatePaint(a:Item){
 const s=current(),layers=a.paintLayers
 if(!layers||s.items.length+layers.length-1>200)return failure()
 const split=(click:boolean)=>()=>change(()=>{
  let n=0
  const parts=layers.map(l=>{
   const o:Item={...box('image',a.x,a.y,a.w,a.h,ink,l.data),opacity:Math.round((a.opacity??100)*l.alpha/100),hidden:l.hidden}
   if(a.angle!=null)o.angle=a.angle
   if(a.flipX!=null)o.flipX=a.flipX
   if(a.flipY!=null)o.flipY=a.flipY
   if(!l.hidden){
    if(n)Object.assign(o,{step:click,delay:click?0:n*550,duration:500,effect:'trace'})
    n++
   }
   return o
  })
  editor.index=s.items.indexOf(a);s.items.splice(editor.index,1,...parts)
  editor.picked=[];editor.tab='desktopRecord'
 })
 choose(t('Animate paint layers','Animar capas de pintura'),[[t('Reveal on clicks','Mostrar con clics'),split(true)],[t('Play in sequence','Reproducir en secuencia'),split(false)]],
  <p>{t('Convert this painting to separate slide images. Hidden layers stay hidden. Undo restores the layered painting.','Convierte esta pintura en imágenes separadas. Las capas ocultas seguirán ocultas. Deshacer recupera la pintura con capas.')}</p>)
}
