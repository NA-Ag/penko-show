import {useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore,type ReactNode} from 'react'
import {ink} from '../../engine/colors'
import {composed} from '../../engine/compose'
import {t} from '../../engine/language'
import {loadImage} from '../../engine/dom'
import {box,pack} from '../../engine/model'
import {paintStack,paintSurface,type Surface} from '../../engine/paint'
import {Painter,type PaintMode} from '../../engine/painter'
import {deck} from '../../engine/session'
import type {Item} from '../../engine/types'
import {personalMedia} from '../media'
import {Cancel,closeMenu,failure,openSheet} from '../menu'
import {download} from '../output'
import {add,change,current,editor} from '../store'
import {Color,Drawing,Picture,Range,useAlive} from '../ui'

export function openPaint(original?:Item){
 if(!original&&current().items.length>=200)return failure()
 openSheet(original?t('Paint on image','Pintar sobre imagen'):t('Paint','Pintar'),<PaintStudio original={original}/>,'painting')
}
/** Loads the picture and its layers before the studio opens. */
function PaintStudio({original}:{original?:Item}){
 const [painter,setPainter]=useState<Painter>(),alive=useAlive()
 useEffect(()=>{
  async function load(){
   try{
    let w=1600,h=900,image:HTMLImageElement|undefined
    if(original){
     image=await loadImage(original.text)
     const factor=Math.min(1,1920/Math.max(image.naturalWidth,image.naturalHeight))
     w=Math.max(1,Math.round(image.naturalWidth*factor));h=Math.max(1,Math.round(image.naturalHeight*factor))
    }
    const rows=await paintStack(original,image,w,h)
    if(alive.current)setPainter(new Painter(rows,w,h,!!original))
   }catch{if(alive.current)failure()}
  }
  void load()
 },[original,alive])
 return painter?<Studio painter={painter} original={original}/>:<><div className="paintRoot"/><Cancel/></>
}

const modes=():[PaintMode,string,string][]=>[
 ['move',t('Move layer','Mover capa'),'M3 12h18M12 3v18M3 12l3-3m-3 3 3 3M21 12l-3-3m3 3-3 3M12 3 9 6m3-3 3 3M12 21l-3-3m3 3 3-3'],
 ['number',t('Steps','Pasos'),'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 10l2-2v8m-2 0h4'],
 ['focus',t('Spotlight','Foco'),'M2 4h20v16H2ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
 ['brush',t('Brush','Pincel'),'M4 17 16 5q4-4 4 0L9 19 3 21Z'],
 ['marker',t('Highlighter','Resaltador'),'M3 21h10M6 16l9-12 6 5-10 10Z'],
 ['erase',t('Eraser','Borrador'),'M9 20 3 14 14 3l7 7-10 10Zm-2-10 7 7M9 20h12'],
 ['fill',t('Fill','Rellenar'),'M3 13 12 4l9 9-9 9ZM3 13h18M6 2l8 8'],
 ['pick',t('Eyedropper','Cuentagotas'),'M4 16 17 3l4 4L8 20l-5 1ZM12 6l6 6'],
 ['line',t('Line','Línea'),'M3 21 21 3'],
 ['arrow',t('Arrow','Flecha'),'M3 21 20 4M9 4h11v11'],
 ['rect',t('Rectangle','Rectángulo'),'M3 5h18v14H3Z'],
 ['oval',t('Oval','Óvalo'),'M21 12a9 7 0 1 1-18 0 9 7 0 1 1 18 0']
]
const Slider=({name,max,value,onChange}:{name:string;max:number;value:number;onChange:(value:number)=>void})=>
 <label>{name}<Range min={1} max={max} value={value} aria-label={name} onChange={onChange}/><output>{value+(max===100?'%':' px')}</output></label>

function thumbnail({surface}:Surface){
 const c=paintSurface(64,44),scale=Math.min(64/surface.width,44/surface.height),w=surface.width*scale,h=surface.height*scale
 c.getContext('2d')!.drawImage(surface,(64-w)/2,(44-h)/2,w,h);return c
}
function Layers({painter}:{painter:Painter}){
 const {rows,selected,maxLayers,layer}=painter,below=rows[selected-1],full=rows.length>=maxLayers
 const [name,setName]=useState(layer.name),[alpha,setAlpha]=useState(layer.alpha),slider=useRef<HTMLInputElement>(null)
 useLayoutEffect(()=>{setName(layer.name);setAlpha(layer.alpha)},[layer])
 useEffect(()=>{
  // The native change event comes once, when the slider is released.
  const el=slider.current!,save=()=>painter.patch({alpha:Number(el.value)})
  el.addEventListener('change',save);return()=>el.removeEventListener('change',save)
 },[painter])
 const saveName=()=>{
  const next=name.trim()||layer.name
  if(next===layer.name)setName(next)
  else painter.patch({name:next})
 }
 const Tool=({label,title,off,run}:{label:string;title?:string;off?:boolean;run:()=>void})=><button title={title} aria-label={title} disabled={off} onClick={run}>{label}</button>
 return <div className="paintLayers">
  <div className="paintBar"><strong>{t('Layers','Capas')}</strong><button disabled={full} onClick={()=>painter.insert(false)}>{t('+ Layer','+ Capa')}</button></div>
  <div className="paintList">{rows.map((row,i)=><div key={i}>
   <button aria-pressed={i===selected} onClick={()=>painter.select(i)}><Picture source={()=>thumbnail(row)}/>{row.name}</button>
   {([['hidden',t('Hide','Ocultar'),t('Show','Mostrar'),row.hidden?'○':'●'],['locked',t('Lock','Bloquear'),t('Unlock','Desbloquear'),row.locked?'🔒':'🔓']] as const).map(([key,off,on,symbol])=>{
    const label=(row[key]?on:off)+' '+row.name
    return <button key={key} title={label} aria-label={label} onClick={()=>painter.patch({[key]:!row[key]},i)}>{symbol}</button>
   })}
  </div>).reverse()}</div>
  <input maxLength={48} aria-label={t('Layer name','Nombre de capa')} value={name} onChange={e=>setName(e.target.value)} onBlur={saveName} onKeyDown={e=>{if(e.key==='Enter')saveName()}}/>
  <label>{t('Layer opacity','Opacidad de capa')}<input ref={slider} type="range" min={1} max={100} value={alpha} onChange={e=>{const v=Number(e.target.value);setAlpha(v);painter.previewAlpha(v)}}/><output>{alpha+'%'}</output></label>
  <div className="paintBar">
   {Tool({label:'↑',title:t('Raise layer','Subir capa'),off:selected===rows.length-1,run:()=>painter.move(1)})}
   {Tool({label:'↓',title:t('Lower layer','Bajar capa'),off:!selected,run:()=>painter.move(-1)})}
   {Tool({label:'−',title:t('Shrink layer','Reducir capa'),off:layer.locked||layer.hidden,run:()=>painter.resize(.8)})}
   {Tool({label:'+',title:t('Enlarge layer','Ampliar capa'),off:layer.locked||layer.hidden,run:()=>painter.resize(1.25)})}
   {Tool({label:t('Duplicate','Duplicar'),off:full,run:()=>painter.insert(true)})}
   {Tool({label:t('Merge down','Combinar abajo'),off:!below||layer.hidden||layer.locked||below.locked||below.hidden,run:()=>painter.merge()})}
   {Tool({label:t('Delete layer','Eliminar capa'),off:layer.locked||rows.length===1,run:()=>painter.remove()})}
  </div>
 </div>
}
function Stickers({painter}:{painter:Painter}){
 const [open,setOpen]=useState(false),[feedback,setFeedback]=useState(''),alive=useAlive()
 const full=()=>painter.rows.length>=painter.maxLayers
 async function place(data:string){
  if(painter.busy)return
  if(full())return setFeedback(t('Merge two layers first.','Combina dos capas primero.'))
  let img:HTMLImageElement
  try{img=await loadImage(data)}catch{return}
  if(!alive.current||painter.busy||full())return
  painter.place(img);setOpen(false)
 }
 function keep(){
  if(painter.busy||!painter.editable())return
  const picture=painter.trimmedLayer()
  if(!picture)return setFeedback(t('This layer is empty.','Esta capa está vacía.'))
  const data=picture.toDataURL(),{name}=painter.layer
  if(personalMedia.length>=100||personalMedia.reduce((n,r)=>n+r.data.length,data.length)>40000000)return setFeedback(t('My pictures is full.','Mis imágenes está llena.'))
  personalMedia.push({data,en:name,es:name})
  setFeedback(t('Added to My pictures · session. Choose a picture to add it as a new layer.','Se añadió a Mis imágenes · sesión. Elige una imagen para añadirla como capa nueva.'))
 }
 return <details open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>{t('Stickers · My pictures','Pegatinas · Mis imágenes')}</summary>
  <div className="paintBar">
   <button onClick={keep}>{t('Save selected layer','Guardar capa elegida')}</button>
   <small>{t('Trim transparent edges and reuse on another slide.','Recorta los bordes transparentes y reutiliza la capa en otra diapositiva.')}</small>
  </div>
  <div className="paintStamps">{open&&personalMedia.map((row,i)=><button key={i} title={row.en} onClick={()=>place(row.data)}><img src={row.data} alt={row.en}/></button>)}</div>
  <small role="status">{feedback}</small>
 </details>
}
const Toggle=({label,checked,onChange,hidden}:{label:ReactNode;checked:boolean;onChange:(checked:boolean)=>void;hidden?:boolean})=>
 <label hidden={hidden}>{label}<input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/></label>

function Studio({painter,original}:{painter:Painter;original?:Item}){
 useSyncExternalStore(painter.subscribe,painter.getVersion)
 const root=useRef<HTMLDivElement>(null),board=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null)
 const [zoom,setZoom]=useState(1),[under,setUnder]=useState(true),[keep,setKeep]=useState(true)
 const {mode,w,h,panning}=painter
 useLayoutEffect(()=>painter.attach(canvas.current!),[painter])
 useLayoutEffect(()=>{root.current!.focus({preventScroll:true})},[])
 const colors=[...new Set([...(deck.theme?.colors.slice(0,3)||[]),'#202734','#ffffff','#c34a2d','#ffca49','#28856f','#3464c7','#8848bd'])]
 function apply(){
  if(painter.busy)return
  const out=painter.output(keep)
  if(!out)return
  const data=out.image.toDataURL(),[x,y,width,height]=out.bounds
  const a=original?{...original,text:data}:box('image',x*.75,y*.75,Math.max(1,width*.75),Math.max(1,height*.75),ink,data)
  delete a.lessonDrawing
  if(keep)a.paintLayers=out.paintLayers
  else delete a.paintLayers
  const items=current().items.slice()
  if(original)items[items.indexOf(original)]=a
  else items.push(a)
  const slides=deck.slides.slice();slides[editor.page]={...current(),items}
  if(new Blob([pack({...deck,slides})]).size>76000000)return painter.set({message:t('Too large. Save a PNG instead.','Demasiado grande. Guarda un PNG.')})
  closeMenu()
  if(original)change(()=>{current().items=items;editor.picked=[]})
  else add(a)
 }
 const png=()=>{if(!painter.busy)painter.output(false)?.image.toBlob(blob=>{if(blob)download(blob,'png')})}
 return <><div className="paintRoot" ref={root} tabIndex={-1} onKeyDown={e=>{
   if((e.target as Element).matches('input[type=text],input:not([type]),input[type=number]'))return
   const key=e.key.toLowerCase()
   if(!(e.ctrlKey||e.metaKey)||key!=='y'&&key!=='z')return
   e.preventDefault()
   if(e.shiftKey||key==='y')painter.redo()
   else painter.undo()
  }}>
  <div className="paintBar">{modes().map(([key,name,path])=><button key={key} aria-pressed={mode===key} onClick={()=>painter.choose(key)}>
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} stroke="currentColor" strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round"/></svg>{name}
  </button>)}</div>
  <div className="paintBar">
   <Color value={painter.color} aria-label={t('Colour','Color')} onChange={color=>painter.set({color})}/>
   {colors.map(hex=><button key={hex} className="paintChip" style={{background:hex}} title={hex} aria-label={hex} onClick={()=>painter.pickColor(hex)}/>)}
   <label>{t('Width','Grosor')}<Range min={1} max={120} value={painter.size} disabled={['pick','fill','move','focus'].includes(mode)} aria-label={t('Width','Grosor')} onChange={size=>painter.set({size})}/><output>{painter.size+' px'}</output></label>
   <Slider name={t('Opacity','Opacidad')} max={100} value={painter.opacity} onChange={opacity=>painter.set({opacity})}/>
   <Toggle label={t('Solid','Sólido')} hidden={mode!=='rect'&&mode!=='oval'} checked={painter.solid} onChange={solid=>painter.set({solid})}/>
   <label hidden={mode!=='number'}>{t('Next number','Siguiente número')}<input type="number" min={1} max={99} value={painter.number||''} onChange={e=>painter.set({number:Number(e.target.value)})}/></label>
  </div>
  <div className="paintWork">
   <div className="paintBoard" ref={board}>
    <div className="paintPaper" style={{aspectRatio:w+'/'+h,width:zoom===1?'min(100%, '+48*w/h+'dvh)':'min('+zoom*100+'%, '+zoom*48*w/h+'dvh)'}}>
     {!original&&<Drawing slide={composed(current())} aria-hidden="true" style={{display:under?undefined:'none'}}/>}
     <canvas ref={canvas} width={w} height={h} style={{cursor:panning?'grab':'crosshair'}}
      onPointerDown={e=>{if(!painter.busy&&e.button===0)root.current!.focus({preventScroll:true});painter.down(e.nativeEvent,board.current!)}}
      onPointerMove={e=>painter.pointerMove(e.nativeEvent,board.current!)} onPointerUp={e=>painter.up(e.nativeEvent)}
      onPointerCancel={e=>painter.cancel(e.nativeEvent)} onLostPointerCapture={e=>painter.cancel(e.nativeEvent)}/>
    </div>
   </div>
   <Layers painter={painter}/>
  </div>
  <div className="paintBar">
   <button disabled={!painter.canUndo} onClick={()=>painter.undo()}>{t('Undo','Deshacer')}</button>
   <button disabled={!painter.canRedo} onClick={()=>painter.redo()}>{t('Redo','Rehacer')}</button>
   <button onClick={()=>painter.clear()}>{t('Clear','Limpiar')}</button>
   {!original&&<Toggle label={t('Show slide','Ver diapositiva')} checked={under} onChange={setUnder}/>}
   <select aria-label={t('Zoom','Ampliación')} value={zoom} onChange={e=>setZoom(Number(e.target.value))}>{[1,2,3,4].map(n=><option key={n} value={n}>{n===1?t('Fit','Ajustar'):n+'×'}</option>)}</select>
   <button aria-pressed={panning} onClick={()=>painter.togglePan()}>{t('Pan','Desplazar')}</button>
  </div>
  <small role="status">{painter.message}</small>
  <Stickers painter={painter}/>
  <div className="paintBar paintActions">
   <Toggle label={t('Keep layers in .pshow','Conservar capas en .pshow')} checked={keep} onChange={setKeep}/>
   <button onClick={png}>{t('Save PNG','Guardar PNG')}</button>
   <Cancel/>
   <button className="paintApply" disabled={!painter.canUndo} onClick={apply}>{original?t('Apply','Aplicar'):t('Insert painting','Insertar pintura')}</button>
  </div>
 </div></>
}
