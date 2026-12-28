import type {ReactNode} from 'react'
import {actionTargets,bounds,distribute,editOrder,revealOrder,typefaces,unitBoxes} from '../engine/model'
import {animateSlide} from '../engine/compose'
import {copyActions} from '../engine/actions'
import {coral,ink} from '../engine/colors'
import {t} from '../engine/language'
import {box,textInk} from '../engine/model'
import {deck} from '../engine/session'
import type {Item,Kind,Slide} from '../engine/types'
import {tabs} from './App'
import {useTyping} from './typing'
import {isAdjustable,openLesson} from './dialogs/Assets'
import {openAssets,openModel} from './dialogs/Assets'
import {openActions,insertPanels} from './dialogs/ClickActions'
import {openActivity} from './dialogs/Activity'
import {openAnimatePaint,openTiming} from './dialogs/Timing'
import {openAtlas} from './dialogs/Atlas'
import {openBulk} from './dialogs/Bulk'
import {openClips} from './dialogs/Clips'
import {openCoach} from './dialogs/Coach'
import {openCollections,openLayouts} from './dialogs/Gallery'
import {openConnectors,openDiagrams,openGraph} from './dialogs/Diagrams'
import {openCounter,openEvents,openOutput} from './dialogs/Events'
import {openData} from './dialogs/Data'
import {openKeyframes,openMotion,openPhysics} from './dialogs/Motion'
import {openMaster,openTheme,promote} from './dialogs/Design'
import {openMovement} from './dialogs/Movement'
import {openOffice} from './dialogs/Office'
import {openPaint} from './dialogs/Paint'
import {openPhoto,replacePhoto} from './dialogs/Photo'
import {openReading,openReview} from './dialogs/Review'
import {openReuse} from './dialogs/Reuse'
import {openScenario} from './dialogs/Scenario'
import {openShapes,openVector} from './dialogs/Vector'
import {duplicateSlide,newSlide,openReplace,openShortcuts,removeSlide} from './commands'
import {choose} from './menu'
import {kindName,layerName,slideTitle} from './names'
import {start,startPresenter} from './presenter'
import {openRecorder} from './Recorder'
import {add,blocked,change,current,editor,item,moveSet,openTab,pick,redo,refresh,remove,render,selection,set,toggleLayer,togglePanel,toggleStrip,undo,usePreview} from './store'
import {Commit,Pressed,Select} from './ui'

const Tool=({label,onClick,disabled}:{label:string;onClick:()=>unknown;disabled?:boolean})=><button disabled={disabled} onClick={()=>{onClick()}}>{label}</button>
const Row=({className='',children}:{className?:string;children:ReactNode})=><div className={('row '+className).trim()}>{children}</div>
/** A list whose choice changes the slide. */
const Choice=({onChoose,...props}:{label:string;options:[string|number,string,boolean?][];value:string|number;disabled?:boolean;onChoose:(value:string)=>void})=>
 <Select {...props} onChange={value=>change(()=>onChoose(value))}/>
const swatches=['#49222b','#9f3c2b','#db6131','#ffa35d','#fff5df','#ffffff','#327966','#3656a2']
const Palette=({value,onPick}:{value?:string;onPick:(color:string)=>void})=><Row className="palette">
 {swatches.map(color=><Pressed key={color} pressed={value===color} style={{background:color}} aria-label={color} title={color} onClick={()=>change(()=>onPick(color))}/>)}
</Row>
type Measured='angle'|'gradientAngle'|'stroke'|'opacity'
const Measure=({a,name,label,initial,min,max}:{a:Item;name:Measured;label:string;initial:number;min:number;max:number})=>
 <label>{label}<Commit type="number" min={min} max={max} step="any" value={a[name]??initial} onCommit={v=>change(()=>{a[name]=Number(v)})}/></label>

const shapes=():[Kind,string][]=>[['rect',t('Rectangle','Rectángulo')],['oval',t('Circle','Círculo')],['hill',t('Mountain','Montaña')]]
const chooseShape=()=>choose(t('Shapes','Formas'),shapes().map(([kind,label])=>[label,()=>add(box(kind,460,192,280,280,coral))]))
export const addText=()=>add(box('text',310,260,600,130,textInk(current().bg),t('Your text','Tu texto'),60,true),a=>{a.wrap=true})
export const openPhotoPicker=()=>document.querySelector<HTMLInputElement>('#photo')!.click()

function InsertTools(){
 const all=editor.tab==='insert'
 return <>
  {all&&<Tool label={t('From Writer or Calc','Desde Writer o Calc')} onClick={openOffice}/>}
  <Tool label={t('Slide media','Multimedia de diapositiva')} onClick={()=>openClips()}/>
  {all&&<>
   <Tool label={t('Connected diagrams','Diagramas conectados')} onClick={openDiagrams}/>
   <Tool label={t('Connect objects','Conectar objetos')} onClick={openConnectors}/>
   <Tool label={t('Function plot','Gráfica de función')} onClick={openGraph}/>
  </>}
  <Tool label={t('Paint','Pintar')} onClick={()=>openPaint()}/>
  <Tool label={t('Asset library','Biblioteca de recursos')} onClick={()=>openAssets(0)}/>
  {all&&<>
   <Tool label={t('Event logic','Lógica de eventos')} onClick={()=>openEvents()}/>
   <Tool label={t('Live counter','Contador dinámico')} onClick={()=>openCounter()}/>
   <Tool label={t('Visual programming','Programación visual')} onClick={()=>openScenario(undefined,true)}/>
   <Tool label="Penko Script" onClick={()=>openScenario()}/>
   <Tool label={t('Slides from data','Diapositivas desde datos')} onClick={openBulk}/>
   <Tool label={t('Reuse objects','Reutilizar objetos')} onClick={openReuse}/>
   <Tool label={t('Slide map','Mapa de diapositivas')} onClick={openAtlas}/>
   <Tool label={t('Interactive panels','Paneles interactivos')} onClick={insertPanels}/>
   <Tool label={t('Physics lab','Laboratorio de física')} onClick={()=>openPhysics()}/>
   <Tool label={t('Live activities','Actividades interactivas')} onClick={()=>openActivity()}/>
   <Tool label={t('3D objects','Objetos 3D')} onClick={()=>openAssets(3)}/>
   <Tool label={t('Draw','Dibujar')} onClick={()=>openVector()}/>
   <Tool label={t('Vector shapes','Formas vectoriales')} onClick={openShapes}/>
   {(['table','chart','diagram'] as const).map(kind=><Tool key={kind} label={kindName(kind)!} onClick={()=>openData(kind)}/>)}
  </>}
  <Tool label={t('Add slide','Añadir diapositiva')} onClick={openLayouts}/>
  <Tool label={t('Text','Texto')} onClick={addText}/>
  <Tool label={t('Image','Imagen')} onClick={openPhotoPicker}/>
  <Tool label={t('Shape','Forma')} onClick={chooseShape}/>
 </>
}

function ReviewTools(){
 usePreview()
 const s=current()
 const edit=()=>{if(editor.phone)togglePanel(false);document.querySelector<HTMLElement>('#notes')!.focus()}
 return <>
  <Tool label={t('Accessibility','Accesibilidad')} onClick={()=>openReading(editor.page)}/>
  <Tool label={t('Review files','Archivos de revisión')} onClick={openReview}/>
  <Tool label={t('Edit speaker notes','Editar notas')} onClick={edit}/>
  <p>{s.notes||t('No notes on this slide.','Esta diapositiva no tiene notas.')}</p>
  <h3>{t('Slide text','Texto de la diapositiva')}</h3>
  {s.items.map((o,i)=>o.kind==='text'&&<p key={i}>{o.text}</p>)}
 </>
}
function ViewTools(){
 const {rulers,snapping}=editor
 return <>
  <Tool label={t('Recording studio','Estudio de grabación')} onClick={()=>openRecorder()}/>
  <Tool label={t('Slide map','Mapa de diapositivas')} onClick={openAtlas}/>
  <Tool label={t('Presenter view','Vista del presentador')} onClick={startPresenter}/>
  <Tool label={t('Find and replace','Buscar y reemplazar')} onClick={openReplace}/>
  <Tool label={t('Keyboard shortcuts','Atajos de teclado')} onClick={openShortcuts}/>
  <h3>{t('Grid and rulers','Cuadrícula y reglas')}</h3>
  <Select label={t('Grid spacing','Espaciado de cuadrícula')} value={editor.grid} options={[0,10,25,50,100].map(n=>[n,n?String(n):t('Grid off','Sin cuadrícula')])} onChange={v=>set({grid:Number(v)})}/>
  <Tool label={rulers?t('Hide rulers','Ocultar reglas'):t('Show rulers','Mostrar reglas')} onClick={()=>set({rulers:!rulers})}/>
  <p>{t('Hold Alt while dragging to bypass snapping. Hold Shift when resizing to keep proportions.','Mantén Alt al arrastrar para omitir el ajuste. Usa Mayús al cambiar el tamaño para conservar la proporción.')}</p>
  <Tool label={snapping?t('Disable snapping','Desactivar ajuste'):t('Enable snapping','Activar ajuste')} onClick={()=>set({snapping:!snapping})}/>
  <Tool label={t('From beginning','Desde el inicio')} onClick={()=>start(0)}/>
  <Tool label={t('From current slide','Desde la diapositiva actual')} onClick={()=>start(editor.page)}/>
  <Tool label={t('Show or hide slides','Mostrar u ocultar diapositivas')} onClick={toggleStrip}/>
 </>
}
function DesignTools(){
 return <>
  <Tool label={t('Design assistant','Asistente de diseño')} onClick={openCoach}/>
  <h3>{t('Presentation design','Diseño de presentación')}</h3>
  <Tool label={t('Design collections','Colecciones de diseño')} onClick={openCollections}/>
  <Tool label={t('Themes','Temas')} onClick={()=>openTheme()}/>
  <Tool label={t('Slide master','Patrón de diapositivas')} onClick={openMaster}/>
  {deck.master&&<Tool label={current().hideMaster?t('Show master','Mostrar patrón'):t('Hide master here','Ocultar patrón aquí')} onClick={()=>change(()=>{current().hideMaster=!current().hideMaster})}/>}
 </>
}

function Layers(){
 const list=selection()
 return <>
  <p>{t('Tick several objects or Shift-click them on the slide.','Marca varios objetos o usa Mayús y clic en la diapositiva.')}</p>
  <Tool label={t('Edit selection','Editar selección')} disabled={!item()} onClick={()=>{editor.tab='home';render()}}/>
  {current().items.map((o,i)=>{
   const name=layerName(o),off=blocked(o)
   const actions=([['hidden',t('Hide','Ocultar'),t('Show','Mostrar')],['locked',t('Lock','Bloquear'),t('Unlock','Desbloquear')]] as const)
   return <div key={i} className="layerLine">
    <input type="checkbox" checked={list.includes(o)} disabled={off} aria-label={t('Select layer ','Seleccionar capa ')+(i+1)} onChange={()=>{pick(i,true);refresh()}}/>
    <div className="layerActions">{actions.map(([key,hide,show])=>{
     const label=o[key]?show:hide
     return <Pressed key={key} pressed={!!o[key]} aria-label={label+' '+(i+1)} title={label+' '+(i+1)} onClick={()=>toggleLayer(o,key)}>{label}</Pressed>
    })}</div>
    <button className={i===editor.index?'active':undefined} disabled={off} title={name} style={{width:'100%',textAlign:'left',overflow:'hidden',textOverflow:'ellipsis'}}
     onClick={()=>{pick(i,false);editor.tab='home';render()}}>{(i+1)+'   '+name}</button>
   </div>
  })}
 </>
}

function TransitionFields({s}:{s:Slide}){
 const names=[t('None','Ninguna'),t('Fade','Fundido'),t('Slide','Deslizar'),t('Wipe','Barrido'),t('Zoom','Ampliar'),t('Lift','Elevar'),t('Split','Dividir'),t('Morph','Transformar')]
 return <>
  <Choice label={t('Transition','Transición')} options={['none','fade','slide','wipe','zoom','lift','split','morph'].map((key,i)=>[key,names[i]])} value={s.transition} onChoose={v=>{s.transition=v}}/>
  <Choice label={t('Speed','Velocidad')} options={[[250,t('Fast','Rápida')],[500,t('Normal','Normal')],[1000,t('Slow','Lenta')]]} value={s.speed||500} onChoose={v=>{s.speed=Number(v)}}/>
  <Tool label={t('Preview transition','Ver transición')} onClick={()=>animateSlide(document.querySelector<SVGSVGElement>('#stage svg')!,s)}/>
  <Tool label={t('Use on every slide','Usar en todas')} onClick={()=>change(()=>deck.slides.forEach(slide=>{slide.transition=s.transition;slide.speed=s.speed||500}))}/>
 </>
}
function SlideFields(){
 const s=current(),{page}=editor
 const shift=(d:number)=>change(()=>{editOrder(deck.slides,()=>{deck.slides.splice(page,1);editor.page+=d;deck.slides.splice(editor.page,0,s)})})
 return <>
  <Tool label={t('New slide','Nueva diapositiva')} onClick={newSlide}/>
  <Tool label={t('Duplicate slide','Duplicar diapositiva')} onClick={()=>duplicateSlide()}/>
  <Tool label={t('Delete slide','Eliminar diapositiva')} disabled={deck.slides.length===1} onClick={()=>removeSlide()}/>
  <label>{t('Background','Fondo')}<Commit type="color" value={s.bg} onCommit={v=>change(()=>{s.bg=v})}/></label>
  <Palette value={s.bg} onPick={color=>{s.bg=color}}/>
  <h3>{t('Transition','Transición')}</h3>
  <TransitionFields s={s}/>
  <h3>{t('Move slide','Mover diapositiva')}</h3>
  <Row>{[-1,1].map(d=><Tool key={d} label={d<0?t('Earlier','Antes'):t('Later','Después')} disabled={!deck.slides[page+d]} onClick={()=>shift(d)}/>)}</Row>
 </>
}

function TextField({a}:{a:Item}){
 usePreview()
 return <textarea rows={4} aria-label={t('Text','Texto')} value={a.text} {...useTyping(value=>{a.text=value})}/>
}
const bulleted=(text:string)=>text.split('\n').some(l=>l.trim())&&text.split('\n').every(l=>!l.trim()||l.startsWith('• '))
export const bullets=(text:string)=>{const on=!bulleted(text);return text.split('\n').map(l=>!l.trim()?l:on?(l.startsWith('• ')?l:'• '+l):l.slice(2)).join('\n')}
function Typography({a}:{a:Item}){
 return <>
  <Choice label={t('Font family','Tipografía')} options={typefaces.map(v=>[v,v])} value={a.font||'Arial'} onChoose={v=>{a.font=v}}/>
  <Row>{([['bold',t('Bold','Negrita')],['italic',t('Italic','Cursiva')],['underline',t('Underline','Subrayado')]] as const).map(([key,label])=>
   <Pressed key={key} className={a[key]?'active':undefined} pressed={!!a[key]} onClick={()=>change(()=>{a[key]=!a[key]})}>{label}</Pressed>)}</Row>
  <Row>{[['left',t('Left','Izquierda')],['center',t('Center','Centro')],['right',t('Right','Derecha')]].map(([value,label])=>
   <Pressed key={value} pressed={(a.align||'left')===value} onClick={()=>change(()=>{a.align=value})}>{label}</Pressed>)}</Row>
  <Row><Pressed pressed={!!a.wrap} className={a.wrap?'active':undefined} onClick={()=>change(()=>{a.wrap=!a.wrap})}>{t('Wrap text','Ajustar texto')}</Pressed>
   <Pressed pressed={bulleted(a.text)} onClick={()=>change(()=>{a.text=bullets(a.text)})}>{t('Bullets','Viñetas')}</Pressed></Row>
 </>
}
const isData=(a:Item)=>a.kind==='chart'||a.kind==='table'||a.kind==='diagram'
function Geometry({a}:{a:Item}){
 const lines=[[['x','X'],['y','Y']],[['w',t('Width','Ancho')],['h',t('Height','Alto')]]] as const
 return <>
  <h3>{t('Position and size','Posición y tamaño')}</h3>
  {lines.map((fields,i)=><Row key={i} className="dimensions">{fields.map(([key,label])=>
   <label key={key}>{label}<Commit type="number" step="any" min={i?1:-5000} max={5000} value={Number(a[key].toFixed(2))} onCommit={v=>change(()=>{a[key]=Number(v)})}/></label>)}</Row>)}
  {!isData(a)&&<>
   <Measure a={a} name="angle" label={t('Rotation °','Rotación °')} initial={0} min={-360} max={360}/>
   <Row>{([['flipX',t('Flip X','Voltear X')],['flipY',t('Flip Y','Voltear Y')]] as const).map(([key,label])=>
    <Pressed key={key} pressed={!!a[key]} onClick={()=>change(()=>{a[key]=!a[key]})}>{label}</Pressed>)}</Row>
  </>}
  <Tool label={t('Lock layer','Bloquear capa')} onClick={()=>toggleLayer(a,'locked')}/>
 </>
}
function Appearance({a}:{a:Item}){
 const shape=['rect','oval','hill'].includes(a.kind)||a.kind==='vector'&&!!a.closed,type=shape?'shape':a.kind,{brush}=editor
 const keys:(keyof Item)[]=['color','shadow','opacity']
 if(shape)keys.push('gradient','gradientAngle','stroke','outline')
 if(a.kind==='text')keys.push('font','bold','size','italic','underline','align')
 return <>
  <h3>{t('Appearance','Apariencia')}</h3>
  {shape&&<>
   <Row>
    <Tool label={a.gradient?t('Solid fill','Relleno sólido'):t('Gradient','Degradado')} onClick={()=>change(()=>{if(a.gradient)delete a.gradient;else a.gradient=a.color===ink?coral:ink})}/>
    {a.gradient&&<Commit type="color" aria-label={t('End color','Color final')} value={a.gradient} onCommit={v=>change(()=>{a.gradient=v})}/>}
   </Row>
   {a.gradient&&<Measure a={a} name="gradientAngle" label={t('Gradient °','Degradado °')} initial={45} min={0} max={360}/>}
   <Measure a={a} name="stroke" label={t('Outline width','Grosor de borde')} initial={0} min={0} max={40}/>
   {!!a.stroke&&<label>{t('Outline color','Color del borde')}<Commit type="color" value={a.outline||ink} onCommit={v=>change(()=>{a.outline=v})}/></label>}
  </>}
  {a.kind==='vector'&&!a.closed&&<Measure a={a} name="stroke" label={t('Line width','Grosor de línea')} initial={4} min={1} max={40}/>}
  <Measure a={a} name="opacity" label={t('Opacity %','Opacidad %')} initial={100} min={0} max={100}/>
  <Pressed pressed={!!a.shadow} onClick={()=>change(()=>{a.shadow=!a.shadow})}>{t('Soft shadow','Sombra suave')}</Pressed>
  <Row>
   <Tool label={t('Copy style','Copiar estilo')} onClick={()=>set({brush:{type,values:Object.fromEntries(keys.map(k=>[k,a[k]]))}})}/>
   <Tool label={t('Paste style','Pegar estilo')} disabled={brush?.type!==type} onClick={()=>change(()=>Object.assign(a,brush!.values))}/>
  </Row>
 </>
}
function ObjectFields({a}:{a:Item}){
 const s=current(),{live}=a,plain=!['model','live'].includes(a.kind)
 return <>
  {plain&&<Tool label={t('Event logic','Lógica de eventos')} onClick={()=>openEvents(a)}/>}
  {live&&live.type!=='physics'&&<Tool label={t('Connect variable','Conectar variable')} onClick={()=>openOutput(a)}/>}
  {a.kind==='text'&&<Tool label={t('Live counter','Contador dinámico')} onClick={()=>openCounter(a)}/>}
  <Tool label={t('Interactive movement','Movimiento interactivo')} onClick={()=>openMovement(a)}/>
  {canTrigger(a,s)&&<Tool label={t('Click actions','Acciones al pulsar')} onClick={()=>openActions(a)}/>}
  {live?.type==='script'&&<><Tool label={t('Visual programming','Programación visual')} onClick={()=>openScenario(a,true)}/><Tool label="Penko Script" onClick={()=>openScenario(a)}/></>}
  {live?.type==='physics'&&<Tool label={t('Physics lab','Laboratorio de física')} onClick={()=>openPhysics(a)}/>}
  {live&&live.type!=='script'&&live.type!=='physics'&&<Tool label={t('Edit activity','Editar actividad')} onClick={()=>openActivity(a)}/>}
  {a.kind==='model'&&<Tool label={t('3D settings','Ajustes 3D')} onClick={()=>openModel(a)}/>}
  {a.kind==='vector'&&<Tool label={t('Edit points','Editar puntos')} onClick={()=>openVector(a)}/>}
  {a.nodeFill&&<label>{t('Node colour','Color del nodo')}<Commit type="color" value={a.nodeFill} onCommit={v=>change(()=>{a.nodeFill=v})}/></label>}
  {a.kind==='image'&&<>
   {isAdjustable(a)&&<Tool label={t('Edit diagram','Editar diagrama')} onClick={()=>openLesson(a)}/>}
   <Tool label={t('Paint on image','Pintar sobre imagen')} onClick={()=>openPaint(a)}/>
   <Tool label={t('Replace photo','Sustituir foto')} onClick={()=>replacePhoto(a)}/>
   <Tool label={t('Crop and effects','Recorte y efectos')} onClick={()=>openPhoto(a)}/>
  </>}
  {(a.kind==='chart'||a.kind==='table'||a.kind==='diagram')&&<EditData a={a} kind={a.kind}/>}
  {a.kind==='text'&&<>
   <TextField a={a}/>
   <label>{t('Font size','Tamaño de letra')}<Commit type="number" min={1} max={5000} value={a.size} onCommit={v=>change(()=>{a.size=Number(v)})}/></label>
   <Typography a={a}/>
  </>}
  {a.kind!=='image'&&<>
   <label>{t('Color','Color')}<Commit type="color" value={a.color} onCommit={v=>change(()=>{a.color=v})}/></label>
   <Palette value={a.color} onPick={color=>{a.color=color}}/>
  </>}
  <Geometry a={a}/>
  <Appearance a={a}/>
 </>
}
const EditData=({a,kind}:{a:Item;kind:'chart'|'table'|'diagram'})=><Tool label={t('Edit data','Editar datos')} onClick={()=>openData(kind,a)}/>
const canTrigger=(a:Item,s:Slide)=>!a.drop&&!['model','live'].includes(a.kind)&&a.jump==null&&(!!a.trigger||!actionTargets(s).all.has(a.layerKey))

function align(list:Item[],together:boolean,key:'x'|'y',dim:'w'|'h',limit:number,ratio:number){
 const b=bounds(list)
 if(list.length===1||together){
  const delta=(limit-b[dim])*ratio-b[key]
  for(const o of list)o[key]+=delta
  return
 }
 const units=new Map<number|Item,Item[]>()
 for(const o of list){const id=o.group||o;units.set(id,[...units.get(id)||[],o])}
 for(const unit of units.values()){
  const r=bounds(unit),delta=b[key]-r[key]+(b[dim]-r[dim])*ratio
  for(const o of unit)o[key]+=delta
 }
}
export function duplicate(s:Slide,list:Item[]){
 const groups=new Map<number,number>(),copies=structuredClone(list)
 let id=0
 for(const o of copies)if(o.group){
  if(!groups.has(o.group)){do{id++}while(s.items.some(v=>v.group===id));groups.set(o.group,id)}
  o.group=groups.get(o.group)
 }
 copyActions(s,copies)
 moveSet(copies,list,20,20)
 editor.index=s.items.length;s.items.push(...copies);editor.picked=copies
}
function Arrange(){
 const list=selection(),s=current(),a=item()!
 const together=!!a.group&&list.every(o=>o.group===a.group),several=list.length>1
 const group=()=>change(()=>{
  if(together)for(const o of list)delete o.group
  else{
   let id=1
   while(s.items.some(o=>o.group===id))id++
   for(const o of list)o.group=id
  }
  editor.picked=[]
 })
 const restack=(front:boolean)=>change(()=>{
  const rest=s.items.filter(o=>!list.includes(o))
  s.items=front?[...rest,...list]:[...list,...rest];editor.index=s.items.indexOf(a)
 })
 const directions=[
  ['x','w',1200,[t('Left','Izquierda'),t('Center','Centro'),t('Right','Derecha')]],
  ['y','h',675,[t('Top','Arriba'),t('Middle','Medio'),t('Bottom','Abajo')]]
 ] as const
 return <>
  {several&&<>
   <h3>{list.length+t(' objects',' objetos')}</h3>
   <button data-group="" onClick={group}>{together?t('Ungroup','Desagrupar'):t('Group','Agrupar')}</button>
  </>}
  <h3>{several&&!together?t('Align selection','Alinear selección'):t('Align to slide','Alinear a la diapositiva')}</h3>
  {directions.map(([key,dim,limit,labels])=><Row key={key}>{labels.map((label,i)=>
   <Tool key={i} label={label} onClick={()=>change(()=>align(list,together,key,dim,limit,i/2))}/>)}</Row>)}
  {unitBoxes(list).length>=3&&<>
   <h3>{t('Equal spacing','Espaciado uniforme')}</h3>
   <Row><Tool label="Horizontal" onClick={()=>change(()=>distribute(list,'x'))}/><Tool label="Vertical" onClick={()=>change(()=>distribute(list,'y'))}/></Row>
  </>}
  <Row><Tool label={t('Back','Al fondo')} onClick={()=>restack(false)}/><Tool label={t('Front','Al frente')} onClick={()=>restack(true)}/></Row>
  <Row>
   <Tool label={t('Copy','Copiar')} disabled={list.length+s.items.length>200} onClick={()=>change(()=>duplicate(s,list))}/>
   <Tool label={t('Delete','Eliminar')} onClick={remove}/>
  </Row>
 </>
}
function Home(){
 const a=item()
 return <>
  <Row className="history">
   <Tool label={t('Undo','Deshacer')} disabled={!editor.past.length} onClick={undo}/>
   <Tool label={t('Redo','Rehacer')} disabled={!editor.future.length} onClick={redo}/>
  </Row>
  {!a&&<><h3>{t('Insert','Insertar')}</h3><InsertTools/></>}
  <h3>{a?t('Object','Objeto'):t('Slide design','Diseño de diapositiva')}</h3>
  {a?<>
   {selection().length===1&&<ObjectFields a={a}/>}
   <Arrange/>
   <Tool label={t('Move to master','Mover al patrón')} onClick={promote}/>
   <Tool label={t('Animate or link','Animar o enlazar')} onClick={()=>openTab('desktopRecord')}/>
   <Tool label={t('Done','Listo')} onClick={()=>{editor.index=-1;render();if(editor.phone)togglePanel(false)}}/>
  </>:<SlideFields/>}
 </>
}

function Timeline(){
 const {items}=current(),units=revealOrder(items)
 const swap=(from:number,to:number)=>change(()=>{
  const copy=units.slice(),[unit]=copy.splice(from,1);copy.splice(to,0,unit)
  copy.forEach((set,n)=>set.forEach(j=>{items[j].order=n}))
 })
 return <>
  <h3>{t('Click timeline','Secuencia de clics')}</h3>
  {!units.length&&<p>{t('Choose “On advance” to add a step.','Elige «Al avanzar» para añadir un paso.')}</p>}
  {units.map((indices,i)=>{
   const a=items[indices[0]],name=indices.length>1?indices.length+t(' objects',' objetos'):a.kind==='text'?a.text:kindName(a.kind)||t('Layer ','Capa ')+(indices[0]+1)
   return <div key={i} className="timelineRow">
    <button className={indices.includes(editor.index)?'active':undefined} title={name} onClick={()=>{pick(indices[0],false);refresh()}}>{(i+1)+' · '+name}</button>
    {[-1,1].map(d=><button key={d} disabled={!units[i+d]} aria-label={(d<0?t('Earlier','Antes'):t('Later','Después'))+' '+(i+1)} onClick={()=>swap(i,i+d)}>{d<0?'↑':'↓'}</button>)}
   </div>
  })}
 </>
}
function PlaybackFields(){
 const s=current()
 const after:[string|number,string,boolean?][]=[['',t('Next slide','Siguiente diapositiva')],['choice',t('Wait for a choice','Esperar una elección'),!s.items.some(o=>o.jump!=null)],['back',t('Return to previous','Volver a la anterior')],['end',t('End presentation','Finalizar presentación')],
  ...deck.slides.map((v,i):[number,string]=>[i,(i+1)+' · '+slideTitle(v.items,34)])]
 return <>
  <Tool label={t('Animation timeline','Línea de animación')} onClick={openTiming}/>
  <h3>{t('Slide playback','Reproducción')}</h3>
  <Tool label={t('Camera movement','Movimiento de cámara')} onClick={()=>openMotion(true)}/>
  <Choice label={t('After last step','Tras el último paso')} options={after} value={s.next??''} onChoose={v=>{
   if(v==='')delete s.next
   else s.next=v==='choice'||v==='back'||v==='end'?v:Number(v)
  }}/>
  {s.next==='choice'&&<small>{t('Select a linked object to continue.','Elige un objeto enlazado para continuar.')}</small>}
 </>
}
function Effects(){
 const s=current(),list=selection(),a=item(),targets=actionTargets(s).all
 const each=<K extends keyof Item>(key:K,value:Item[K])=>list.forEach(o=>{o[key]=value})
 const previewSlide=<Tool label={t('Preview slide','Ver diapositiva')} onClick={()=>start(editor.page)}/>
 if(!a)return <>
  <PlaybackFields/><Timeline/>
  <p>{t('Choose an object on the slide or in Layers.','Elige un objeto en la diapositiva o en Capas.')}</p>
  {previewSlide}
 </>
 const controlled=list.some(o=>targets.has(o.layerKey))
 const separable=(a.paintLayers?.length||0)>1&&!a.layerKey&&!a.group&&!a.trigger&&!a.drop&&!a.frames&&!a.drive&&!a.path&&a.jump==null
 const effects:[string,string][]=[['none',t('None','Ninguno')],['fade',t('Fade','Fundido')],['rise',t('Rise','Subir')],['zoom',t('Zoom','Ampliar')],['spin',t('Turn','Giro')],['bounce',t('Bounce','Rebote')],['sweep',t('Sweep','Barrido')],['trace',t('Draw on','Trazar')]]
 const timing=([['duration',t('Duration (ms)','Duración (ms)'),450],['delay',t('Delay (ms)','Espera (ms)'),0]] as const)
 const jump=(v:string)=>{for(const o of list)if(v==='')delete o.jump;else{o.jump=Number(v);delete o.trigger}}
 return <>
  <PlaybackFields/>
  {separable&&<Tool label={t('Animate paint layers','Animar capas de pintura')} onClick={()=>openAnimatePaint(a)}/>}
  <h3>{t('Entrance','Entrada')}</h3>
  <Choice label={t('Effect','Efecto')} options={effects} value={a.effect||'none'} onChoose={v=>each('effect',v)}/>
  <Choice label={t('Start','Inicio')} options={[['auto',t('With slide','Con la diapositiva')],['step',t('On advance','Al avanzar'),controlled]]} value={a.step?'step':'auto'} onChoose={v=>each('step',v==='step')}/>
  {controlled&&<small>{t('This layer is controlled by a click action.','Una acción al pulsar controla esta capa.')}</small>}
  {list.length===1&&<Tool label={t('Keyframes','Fotogramas clave')} onClick={()=>openKeyframes(a)}/>}
  <Tool label={t('Motion path','Trayectoria')} onClick={()=>openMotion(false)}/>
  {timing.map(([key,label,initial])=><label key={key}>{label}<Commit type="number" min={0} max={5000} step={1} value={a[key]??initial} onCommit={v=>change(()=>each(key,Number(v)))}/></label>)}
  <Timeline/>
  <h3>{t('On click','Al pulsar')}</h3>
  {list.length===1&&canTrigger(a,s)&&<Tool label={t('Click actions','Acciones al pulsar')} onClick={()=>openActions(a)}/>}
  <Choice label={t('Go to slide','Ir a diapositiva')} disabled={controlled||list.some(o=>o.trigger||o.drop)} value={a.jump??''} onChoose={jump}
   options={[['',t('Advance normally','Avanzar normalmente')],...deck.slides.map((v,i):[number,string]=>[i,(i+1)+' · '+slideTitle(v.items,35)])]}/>
  <p>{t('Use the arrows to change reveal order. Group them to reveal them together. PowerPoint exports show all objects without these actions.','Usa las flechas para cambiar el orden de aparición. Agrúpalos para mostrarlos juntos. PowerPoint muestra todos los objetos sin estas acciones.')}</p>
  {previewSlide}
 </>
}

/** The properties panel for the chosen tab. */
export function Inspector(){
 const {tab}=editor,title=tabs().find(([id])=>id===tab)![1]
 return <>
  <h3>{title}<button aria-label={t('Close','Cerrar')} onClick={()=>togglePanel(false)}>×</button></h3>
  {tab==='insert'?<InsertTools/>:tab==='review'?<ReviewTools/>:tab==='desktopRecord'?<Effects/>:tab==='view'?<ViewTools/>:tab==='data'?<Layers/>:
   tab==='home'?<Home key={editor.page+'/'+editor.index}/>:<><DesignTools/><SlideFields/></>}
 </>
}
