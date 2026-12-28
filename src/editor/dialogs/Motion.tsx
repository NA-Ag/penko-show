import {useEffect,useLayoutEffect,useRef,useState,type MouseEvent} from 'react'
import {ink} from '../../engine/colors'
import {composed} from '../../engine/compose'
import {setAttributes,svgNS} from '../../engine/dom'
import {t} from '../../engine/language'
import {box,cameraFrame,validFrames} from '../../engine/model'
import {frameTransform,playCamera,runPath} from '../../engine/navigation'
import {playPhysics,stopPhysics} from '../../engine/physics'
import type {Camera,Frame,Item,LiveItem,Physics,Point} from '../../engine/types'
import {Cancel,closeMenu,openSheet} from '../menu'
import {add,apply,change,current,item,selection} from '../store'
import {AssetPanel,Drawing,Range,Select,useDraft} from '../ui'

export const openMotion=(camera:boolean)=>openSheet(camera?t('Camera movement','Movimiento de cámara'):t('Motion path','Trayectoria'),camera?<CameraEditor/>:<PathEditor/>,'motion')
export const openPhysics=(original?:Item)=>openSheet(t('Physics lab','Laboratorio de física'),<PhysicsEditor original={original}/>,'assets')
export const openKeyframes=(a:Item)=>openSheet(t('Keyframes','Fotogramas clave'),<KeyframeEditor a={a}/>,'assets')

function mark(svg:SVGSVGElement,tag:string,attrs:object){
 const el=document.createElementNS(svgNS,tag)
 setAttributes(el,attrs);svg.append(el)
}
/** The position of a click on the slide, limited to its area. */
function clicked(e:MouseEvent,svg:SVGSVGElement):Point{
 const r=svg.getBoundingClientRect()
 return [Math.max(0,Math.min(1200,Math.round((e.clientX-r.left)*1200/r.width))),Math.max(0,Math.min(675,Math.round((e.clientY-r.top)*675/r.height)))]
}
/** Reads a duration field, showing the browser message when it is not valid. */
const readTime=(input:HTMLInputElement)=>input.value&&input.reportValidity()?Number(input.value):null

function CameraEditor(){
 const s=current(),[active,setActive]=useState<'from'|'to'>('to')
 const [draft,setDraft]=useState<Camera>(()=>structuredClone(s.camera||{from:{x:600,y:337.5,zoom:1},to:{x:600,y:337.5,zoom:1.6},ms:2400}))
 const svg=useRef<SVGSVGElement>(null),time=useRef<HTMLInputElement>(null)
 const edit=(patch:Partial<Camera['from']>)=>setDraft({...draft,[active]:{...draft[active],...patch}})
 function marks(root:SVGSVGElement){
  for(const key of ['from','to'] as const){
   const r=cameraFrame(draft[key])
   mark(root,'rect',{'data-mark':'',x:r.x,y:r.y,width:r.w,height:r.h,fill:'none',stroke:key==='from'?'#15b4de':'#ff762f','stroke-width':active===key?9:4,'stroke-dasharray':active===key?'':'10 8'})
  }
 }
 function play(){
  const ms=readTime(time.current!)
  if(ms===null)return
  svg.current!.querySelectorAll('[data-mark]').forEach(el=>el.remove())
  playCamera(svg.current!,{...draft,ms})
 }
 function save(){
  const ms=readTime(time.current!)
  if(ms!==null)apply(()=>{s.camera={...draft,ms}})
 }
 return <>
  <p>{t('Pick a frame, then click the slide to set its center.','Elige un encuadre y pulsa la diapositiva para fijar su centro.')}</p>
  <div className="motionStage" onClick={e=>{const [x,y]=clicked(e,svg.current!);edit({x,y})}}><Drawing svgRef={svg} slide={composed(s)} after={marks}/></div>
  <div className="row">{(['from','to'] as const).map(key=><button key={key} className={active===key?'active':undefined} onClick={()=>setActive(key)}>{key==='from'?t('Start frame','Encuadre inicial'):t('End frame','Encuadre final')}</button>)}</div>
  <label>{t('Duration (ms)','Duración (ms)')}<input ref={time} type="number" min={250} max={30000} defaultValue={draft.ms}/></label>
  <label>{t('Zoom','Ampliación')}<Range min={1} max={4} step={.1} value={draft[active].zoom} onChange={zoom=>edit({zoom})}/></label>
  <div className="row">
   <button onClick={play}>{t('Preview','Vista previa')}</button>
   <button onClick={()=>apply(()=>{delete s.camera})}>{t('Remove','Quitar')}</button>
   <button onClick={save}>{t('Apply','Aplicar')}</button>
  </div>
  <Cancel/>
 </>
}
function PathEditor(){
 const s=current(),a=item()!,list=selection(),origin:Point=[a.x+a.w/2,a.y+a.h/2]
 const [points,setPoints]=useState<Point[]>(()=>structuredClone(a.path||[])),[ease,setEase]=useState(a.ease||'ease-in-out')
 const svg=useRef<SVGSVGElement>(null),time=useRef<HTMLInputElement>(null)
 function marks(root:SVGSVGElement){
  const path=[origin,...points.map(([x,y])=>[x+origin[0],y+origin[1]])]
  mark(root,'polyline',{'data-mark':'',points:path.map(p=>p.join(',')).join(' '),stroke:'#e74d22','stroke-width':5,fill:'none','stroke-dasharray':'10 6'})
  for(const [cx,cy] of path)mark(root,'circle',{'data-mark':'',cx,cy,r:11,stroke:'white','stroke-width':3,fill:'#e74d22'})
 }
 function movement(){
  const duration=points.length?readTime(time.current!):null
  return duration===null?null:{path:structuredClone(points),duration,ease}
 }
 function play(){
  const move=movement()
  if(!move)return
  svg.current!.querySelectorAll('[data-mark]').forEach(el=>el.remove())
  for(const o of list)runPath(svg.current!.querySelector<SVGElement>('[data-index="'+s.items.indexOf(o)+'"]')!,{...o,...move,frames:undefined,delay:0})
 }
 function save(){
  const move=movement()
  if(move)apply(()=>{for(const o of list){delete o.frames;Object.assign(o,move)}})
 }
 return <>
  <p>{t('Click the slide to add up to 16 stops. The object starts at its current position.','Pulsa la diapositiva para añadir hasta 16 puntos. El objeto parte de su posición actual.')}</p>
  {list.some(o=>o.frames)&&<p>{t('Applying a motion path replaces the selected keyframes.','Aplicar una trayectoria sustituye los fotogramas clave seleccionados.')}</p>}
  <div className="motionStage" onClick={e=>{const [x,y]=clicked(e,svg.current!);setPoints(points.length<16?[...points,[x-origin[0],y-origin[1]]]:[...points])}}><Drawing svgRef={svg} slide={composed(s)} after={marks}/></div>
  <div className="row">
   <button onClick={()=>setPoints(points.slice(0,-1))}>{t('Undo point','Quitar punto')}</button>
   <Select label={t('Easing','Aceleración')} value={ease} onChange={setEase} options={[['ease-in-out',t('Smooth','Suave')],['linear',t('Constant','Constante')],['ease-in',t('Accelerate','Acelerar')],['ease-out',t('Decelerate','Desacelerar')]]}/>
  </div>
  <label>{t('Duration (ms)','Duración (ms)')}<input ref={time} type="number" min={250} max={5000} defaultValue={Math.max(250,a.duration??1200)}/></label>
  <div className="row">
   <button onClick={play}>{t('Preview','Vista previa')}</button>
   <button onClick={()=>apply(()=>{for(const o of list){delete o.path;delete o.ease}})}>{t('Remove','Quitar')}</button>
   <button disabled={!points.length} onClick={save}>{t('Apply','Aplicar')}</button>
  </div>
  <Cancel/>
 </>
}
function KeyframeEditor({a}:{a:Item}){
 const s=current(),i=s.items.indexOf(a),[points,edit]=useDraft<Frame[]>(()=>structuredClone(a.frames||[[1000,0,0,0,100]])),[at,setAt]=useState(0)
 const [texts,setTexts]=useState(()=>points[0].map(String)),svg=useRef<SVGSVGElement>(null),valid=validFrames(points)
 const layer=(root:SVGSVGElement)=>root.querySelector<SVGElement>('[data-index="'+i+'"]')!
 const select=(n:number)=>{setAt(n);setTexts(points[n].map(String))}
 const fields:[string,number,number][]=[[t('Time (ms)','Tiempo (ms)'),1,30000],['X',-5000,5000],['Y',-5000,5000],[t('Turn (°)','Giro (°)'),-3600,3600],[t('Scale (%)','Escala (%)'),5,800]]
 // An invalid time keeps the last correct drawing on screen.
 const shown=useRef(points[at])
 if(valid)shown.current=points[at]
 function append(){
  const [ms,...rest]=points.at(-1)!
  edit(list=>{list.push([Math.min(30000,ms+1000),...rest])});select(points.length-1)
 }
 function position(e:MouseEvent){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
  edit(list=>{list[at][1]=Math.round(p.x-a.x-a.w/2);list[at][2]=Math.round(p.y-a.y-a.h/2)});select(at)
 }
 return <AssetPanel>
  <div className="motionStage" onClick={position}><Drawing svgRef={svg} slide={composed(s)} after={root=>{layer(root).style.transform=frameTransform(a,shown.current)}}/></div>
  <div className="artTabs">{points.map((_,n)=><button key={n} className={n===at?'active':undefined} onClick={()=>select(n)}>{n+1}</button>)}</div>
  <div className="frameFields">{fields.map(([label,min,max],n)=><label key={n}>{label}<input type="number" min={min} max={max} step={1} value={texts[n]}
   onChange={e=>{const {value,valueAsNumber}=e.target;setTexts(texts.map((v,k)=>k===n?value:v));edit(list=>{list[at][n]=valueAsNumber})}}/></label>)}</div>
  <div className="artTabs">
   <button disabled={!valid||points.length>=16||points.at(-1)![0]>=30000} onClick={append}>{t('Add keyframe','Añadir fotograma')}</button>
   <button disabled={points.length===1} onClick={()=>{edit(list=>{list.splice(at,1)});select(Math.max(0,at-1))}}>{t('Delete keyframe','Quitar fotograma')}</button>
   <button disabled={!valid} onClick={()=>{const g=layer(svg.current!);g.style.transform='';runPath(g,{...a,frames:points,delay:0})}}>{t('Preview','Vista previa')}</button>
  </div>
  <p>{valid?t('Click the slide to position this frame. X and Y are offsets from the original. Applying replaces any motion path.','Pulsa la diapositiva para ubicar este fotograma. X e Y son desplazamientos desde el origen. Aplicar sustituye la trayectoria anterior.'):t('Use increasing whole times up to 30,000 ms and valid whole values.','Usa tiempos enteros crecientes de hasta 30 000 ms y valores enteros válidos.')}</p>
  <button disabled={!valid} onClick={()=>apply(()=>{delete a.path;a.frames=points})}>{t('Apply','Aplicar')}</button>
  {a.frames&&<button onClick={()=>apply(()=>{delete a.frames})}>{t('Remove timeline','Quitar secuencia')}</button>}
 </AssetPanel>
}
function PhysicsEditor({original}:{original?:Item}){
 const [live,setLive]=useState<Physics>(()=>original?.live?.type==='physics'?structuredClone(original.live):{type:'physics',title:t('Gravity and collisions','Gravedad y colisiones'),speed:150,bounce:.85,gravity:360,count:6})
 const [name,setName]=useState(live.title),svg=useRef<SVGSVGElement>(null)
 const sample:LiveItem={...box('live',0,0,720,400,original?.color||'#f97e52'),live}
 // The simulation starts again with each new setting.
 const run=useRef(sample);run.current=sample
 useLayoutEffect(()=>{stopPhysics();playPhysics(run.current,[svg.current!.querySelector<SVGGraphicsElement>('[data-index]')!])},[live])
 useEffect(()=>stopPhysics,[])
 const fields:['count'|'speed'|'gravity'|'bounce',string,number,number,number][]=[['count',t('Balls','Bolas'),1,12,1],['speed',t('Initial speed','Velocidad inicial'),0,500,5],['gravity',t('Gravity','Gravedad'),0,1500,10],['bounce',t('Restitution','Restitución'),0,1,.01]]
 function save(){
  closeMenu()
  if(original)change(()=>{original.live=live})
  else add({...box('live',168,97.5,864,480,'#f97e52'),live})
 }
 return <AssetPanel>
  <label>{t('Title','Título')}<input type="text" maxLength={100} value={name} onChange={e=>{setName(e.target.value);setLive({...live,title:e.target.value.trim()})}}/></label>
  <div className="bulkPreview"><Drawing svgRef={svg} slide={{bg:ink,items:[sample]}} viewBox="0 0 720 400"/></div>
  {fields.map(([key,label,min,max,step])=><label key={key}>{label}<Range min={min} max={max} step={step} value={live[key]} onChange={v=>setLive({...live,[key]:v})}/><output>{live[key]}</output></label>)}
  <p>{t('Gravity uses slide units per second squared. Restitution 1 preserves normal impact speed. Press Enter on a ball to launch it.','La gravedad usa unidades por segundo al cuadrado. La restitución 1 conserva la velocidad normal al impacto. Pulsa Intro sobre una bola para lanzarla.')}</p>
  <button disabled={!live.title} onClick={save}>{t('Apply','Aplicar')}</button>
 </AssetPanel>
}
