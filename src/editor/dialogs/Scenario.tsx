import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react'
import scenarioWorker from 'virtual:scenario-worker'
import {actionTargets,box,decorate} from '../../engine/model'
import {keyFor} from '../../engine/actions'
import {checkActivity} from '../../engine/activities'
import {flowRead,flowSource,type FlowPlan} from '../../engine/flow'
import {t} from '../../engine/language'
import {deck} from '../../engine/session'
import type {Artwork,Item,Point,Script} from '../../engine/types'
import type {ScenarioJob,ScenarioReply} from '../../player/scenario'
import {closeMenu,openSheet} from '../menu'
import {objectTitle} from '../names'
import {add,change,current,editor} from '../store'
import {AssetPanel,Drawing,Range} from '../ui'

export const openScenario=(original?:Item,visual=false)=>openSheet('Penko Script',<ScenarioEditor original={original} visual={visual}/>,'assets')

const color='#a93d24',newCard=()=>box('live',240,137.5,720,400,color)
const samples=():[name:string,title:string,source:string][]=>[
 [t('Ticket sales','Venta de entradas'),t('Revenue after discount','Ingresos con descuento'),
  'LET PRICE = 15\nIF A1 >= 10\n  SET B1 = A1 * PRICE * 0.9\n  SET C1 = "'+t('10% group discount','10% de descuento grupal')+'"\nELSE\n  SET B1 = A1 * PRICE\n  SET C1 = "'+t('Standard rate','Tarifa normal')+'"\nEND'],
 [t('Running total','Suma acumulada'),t('Sum from 1 to A1','Suma de 1 a A1'),
  'FOR I = 1 TO 20\n  SET D[I] = IF(I <= A1, I, 0)\nEND\nFORMULA B1 = SUM(D1:D20)\nSET C1 = "1 + 2 + … + " & A1\nIF A1 < 2\n  SET C1 = "—"\nEND'],
 [t('Cube','Cubo'),t('Surface area','Área de la superficie'),
  'DEF SURFACE(X) = 6 * X ^ 2\nCHECK A1 >= 0\nSET B1 = SURFACE(A1) & " cm²"\nSET C1 = "'+t('Edge length','Longitud de arista')+' = " & A1 & " cm"']
]
const template=():FlowPlan=>({rate:'15',op:'>=',limit:'10',
 yes:{result:'A1 * RATE * 0.9',caption:t('Group discount','Descuento grupal')},no:{result:'A1 * RATE',caption:t('Standard rate','Tarifa normal')}})
const arrangement:Point[]=[[12,120],[225,120],[450,10],[450,215]]
const wires=[[0,1,'#ce692e'],[1,2,'#168477'],[1,3,'#9d6bd5']] as const
/** Layers shown by the false and true branches, as item positions or an empty text. */
type Targets=[no:string,yes:string]

interface BoardProps{plan:FlowPlan;positions:Point[];setPositions:(positions:Point[])=>void;onPlan:(plan:FlowPlan)=>void
 targets:Targets;onTargets:(targets:Targets)=>void;layers:(branch:0|1)=>[number,string][];activeFlag?:number}
function FlowBoard({plan,positions,setPositions,onPlan,targets,onTargets,layers,activeFlag}:BoardProps){
 const nodes=useRef<(HTMLDivElement|null)[]>([]),lines=useRef<SVGSVGElement>(null),drag=useRef<Point|null>(null),[front,setFront]=useState(-1)
 // The wires follow the measured size of each node.
 useLayoutEffect(()=>{
  nodes.current.forEach((node,i)=>{
   if(!node)return
   node.style.left=Math.min(positions[i][0],706-node.offsetWidth)+'px'
   node.style.top=Math.min(positions[i][1],412-node.offsetHeight)+'px'
  })
  wires.forEach(([a,b],i)=>{
   const from=nodes.current[a]!,to=nodes.current[b]!,x=from.offsetLeft+from.offsetWidth,y=from.offsetTop+from.offsetHeight/2
   const u=to.offsetLeft,v=to.offsetTop+to.offsetHeight/2
   lines.current!.children[i].setAttribute('d','M'+x+' '+y+' C'+(x+30)+' '+y+' '+(u-30)+' '+v+' '+u+' '+v)
  })
 })
 function move(i:number,x:number,y:number){
  const {offsetWidth:w,offsetHeight:h}=nodes.current[i]!
  setPositions(positions.map((p,n)=>n===i?[Math.max(0,Math.min(706-w,x)),Math.max(0,Math.min(412-h,y))]:p))
 }
 function node(i:number,title:string,body:ReactNode,className?:string){
  const down=(e:PointerEvent<HTMLElement>)=>{
   const {offsetLeft,offsetTop}=nodes.current[i]!
   e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX-offsetLeft,e.clientY-offsetTop];setFront(i)
  }
  const key=(e:KeyboardEvent)=>{
   const d=({ArrowRight:[8,0],ArrowLeft:[-8,0],ArrowUp:[0,-8],ArrowDown:[0,8]} as Record<string,number[]|undefined>)[e.key],{offsetLeft,offsetTop}=nodes.current[i]!
   if(d){e.preventDefault();move(i,offsetLeft+d[0],offsetTop+d[1])}
  }
  const style:CSSProperties|undefined=front===i?{zIndex:1}:undefined
  return <div ref={el=>{nodes.current[i]=el}} className={className} style={style}>
   <strong tabIndex={0} onPointerDown={down} onKeyDown={key} onLostPointerCapture={()=>{drag.current=null}}
    onPointerMove={e=>{if(drag.current&&e.currentTarget.hasPointerCapture(e.pointerId))move(i,e.clientX-drag.current[0],e.clientY-drag.current[1])}}>{title}</strong>
   {body}
  </div>
 }
 const text=(label:string,value:string,write:(value:string)=>FlowPlan)=><label>{label}<input type="text" maxLength={240} value={value} onChange={e=>onPlan(write(e.target.value))}/></label>
 const branch=(b:0|1)=>{
  const key=b?'yes':'no',v=plan[key]
  return <>
   {text('B1',v.result,result=>({...plan,[key]:{...v,result}}))}
   {text('C1',v.caption,caption=>({...plan,[key]:{...v,caption}}))}
   <label>{t('Show','Mostrar')}<select value={targets[b]} onChange={e=>onTargets(b?[targets[0],e.target.value]:[e.target.value,targets[1]])}>
    <option value="">{t('No layer','Sin capa')}</option>
    {layers(b).map(([i,name])=><option key={i} value={i}>{name}</option>)}
   </select></label>
  </>
 }
 const active=(b:number)=>(b?'flowYes':'flowNo')+(activeFlag===b?' activeBranch':'')
 return <div className="flowBoard">
  <svg ref={lines}>{wires.map(([a,b,stroke])=><path key={a+'-'+b} stroke={stroke}/>)}</svg>
  {node(0,t('01   Input','01   Entrada'),<><small>{t('A1 · Slide control','A1 · Control de la diapositiva')}</small>{text('RATE',plan.rate,rate=>({...plan,rate}))}</>)}
  {node(1,t('02   Condition','02   Condición'),<>
   <label>A1<select value={plan.op} onChange={e=>onPlan({...plan,op:e.target.value})}>{['>=','>','=','<>','<','<='].map(op=><option key={op}>{op}</option>)}</select></label>
   {text(t('Limit','Límite'),plan.limit,limit=>({...plan,limit}))}
  </>)}
  {node(2,t('03   True','03   Verdadero'),branch(1),active(1))}
  {node(3,t('04   False','04   Falso'),branch(0),active(0))}
 </div>
}

interface Result{draft:Script;flags:number[]|null}
function ScenarioEditor({original,visual:startVisual}:{original?:Item;visual:boolean}){
 const s=current(),saved=original?.flow,prior=original?.live?.type==='script'?original.live:undefined
 const [visual,setVisual]=useState(startVisual)
 const [title,setTitle]=useState(()=>prior?.title??samples()[0][1])
 const [start,setStart]=useState(String(prior?.start??0)),[step,setStep]=useState(String(prior?.step??1))
 const [source,setSource]=useState(()=>startVisual&&!original?flowSource(template()):prior?.source??samples()[0][2])
 const [positions,setPositions]=useState<Point[]>(()=>structuredClone(saved?.positions||arrangement))
 const mine=(o:Item)=>!!o.layerKey&&!!saved?.keys.includes(o.layerKey)
 const [targets,setTargets]=useState<Targets>(()=>[0,1].map(b=>{
  const i=s.items.findIndex(o=>mine(o)&&saved!.keys[b]===o.layerKey)
  return i<0?'':String(i)
 }) as Targets)
 const [result,setResult]=useState<Result|null>(null),[at,setAt]=useState(5),[status,setStatus]=useState(''),[running,setRunning]=useState(false)
 const code=useRef<HTMLTextAreaElement>(null),form=useRef<HTMLDivElement>(null),stopWorker=useRef<()=>void>(undefined)
 useEffect(()=>()=>stopWorker.current?.(),[])
 const plan=visual?flowRead(source):null,editing=!!plan
 function stop(){stopWorker.current?.();stopWorker.current=undefined;setRunning(false)}
 function invalidate(){stop();setResult(null);setStatus('')}
 const typed=(write:(value:string)=>void)=>(e:{target:{value:string}})=>{write(e.target.value);invalidate()}
 const reserved=actionTargets(s).all
 const layers=()=>s.items.flatMap((o,i):[number,string][]=>{
  if(o===original||o.jump!=null||o.step||o.flow||o.hidden&&!mine(o)||reserved.has(o.layerKey)&&!mine(o))return []
  const label=o.trigger?t('Button · ','Botón · ')+o.trigger.name:o.kind==='text'?o.text:objectTitle(o)
  return [[i,(i+1)+' · '+label.slice(0,42)]]
 })
 function sample(value:string){
  if(!value)return
  invalidate()
  const [,name,body]=samples()[Number(value)]
  setTitle(name);setSource(body);setStart('0');setStep('1')
 }
 function run(){
  invalidate()
  const fields=[...form.current!.querySelectorAll<HTMLInputElement>('[type=number]')],[from,by]=fields.map(el=>el.valueAsNumber)
  if(!title.trim()||!Number.isFinite(from)||!by||fields.some(el=>!el.validity.valid)){
   setStatus(t('Enter a title and a nonzero step. Use up to four decimal places and values within ±1,000,000.','Escribe un título y un paso distinto de cero. Usa hasta cuatro decimales y valores entre −1 000 000 y 1 000 000.'));return
  }
  const failed=()=>{stop();setStatus(t('Preview stopped. Simplify your calculations and try again.','Vista previa detenida. Simplifica los cálculos e inténtalo de nuevo.'))}
  try{
   const url=URL.createObjectURL(new Blob([scenarioWorker],{type:'text/javascript'})),worker=new Worker(url),timer=setTimeout(failed,3500)
   stopWorker.current=()=>{clearTimeout(timer);worker.terminate();URL.revokeObjectURL(url)}
   setRunning(true)
   worker.onerror=failed
   worker.onmessage=({data}:MessageEvent<ScenarioReply>)=>{stop();finish(data,from,by)}
   const job:ScenarioJob={source,start:from,step:by}
   worker.postMessage(job)
  }catch{failed()}
 }
 function finish(data:ScenarioReply,from:number,by:number){
  if(!data.rows){
   const hint=data.code==='#INPUT!'?t('Keep A1 unchanged.','No cambies A1.'):data.code==='#OUTPUT!'?t('Write a result to B1.','Escribe un resultado en B1.'):data.code
   setStatus('A1 = '+data.input+' · '+(data.line?t('Line ','Línea ')+data.line+' · ':'')+hint)
   if(data.line){
    const lines=source.split('\n'),offset=lines.slice(0,data.line-1).reduce((n,row)=>n+row.length+1,0)
    code.current!.focus();code.current!.setSelectionRange(offset,offset+lines[data.line-1].length)
   }
   return
  }
  if(original?.outputVar&&!original.outputInput&&data.rows.some(row=>!Number.isFinite(Number(row[1])))){
   setStatus(t('B1 is connected to a variable. Use numeric results or disconnect it first.','B1 está conectado a una variable. Usa resultados numéricos o desconéctalo primero.'));return
  }
  const values=data.flags||[],flags=values.every((n):n is number=>n===0||n===1)?values:null
  if((targets[0]||targets[1])&&(!flags||targets[0]===targets[1])){
   setStatus(t('Choose distinct layers and set D1 to 1 or 0 on every path.','Elige capas distintas y asigna 1 o 0 a D1 en cada ruta.'));return
  }
  const draft:Script={type:'script',title:title.trim(),source,start:from,step:by,rows:data.rows}
  try{checkActivity(draft)}catch{return setStatus(t('Preview stopped. Simplify your calculations and try again.','Vista previa detenida. Simplifica los cálculos e inténtalo de nuevo.'))}
  setResult({draft,flags});setAt(5)
  setStatus(t('21 results ready. Move the slider to preview each one.','21 resultados listos. Mueve el control para ver cada uno.'))
 }
 function save(a:Item){
  if(!result?.flags){delete a.flow;return}
  a.flow={keys:targets.map(v=>v===''?null:keyFor(s,s.items[Number(v)])),flags:result.flags,positions}
 }
 function apply(){
  if(!result)return
  const {draft}=result
  closeMenu()
  if(original)change(()=>{original.live=draft;save(original)})
  else add({...newCard(),live:draft},save)
 }
 /** The whole slide when the program shows layers, or the activity alone. */
 function shown({draft,flags}:Result):{slide:Artwork;viewBox?:string}{
  if(!flags||targets.every(v=>v===''))return {slide:{bg:'#ffffff',items:[{...box('live',0,0,720,400,original?.color||color),live:draft,session:at}]},viewBox:'0 0 720 400'}
  const copy=structuredClone(s),card=original?copy.items[s.items.indexOf(original)]:newCard()
  card.live=draft;card.session=at
  if(!original)copy.items.push(card)
  card.flow={keys:targets.map(v=>v===''?null:keyFor(copy,copy.items[Number(v)])),flags:Array<number>(21).fill(flags[at])}
  return {slide:decorate(copy,deck.master,editor.page,deck.theme)}
 }
 return <AssetPanel className="scenario">
  <p>{t('Use Calc syntax. A1 is the input. Write the result to B1 and an optional caption to C1. Each of the 21 positions starts with a fresh sheet.','Usa la sintaxis de Calc. A1 es la entrada. Escribe el resultado en B1 y una leyenda opcional en C1. Cada una de las 21 posiciones empieza con una hoja nueva.')}</p>
  <select aria-label={t('Examples','Ejemplos')} value="" onChange={e=>sample(e.target.value)}>
   <option value="">{t('Load example…','Cargar ejemplo…')}</option>
   {samples().map(([name],i)=><option key={i} value={i}>{name}</option>)}
  </select>
  <div className="scenarioFields" ref={form}>
   <label>{t('Title','Título')}<input type="text" maxLength={240} value={title} onChange={typed(setTitle)}/></label>
   {([[t('Start','Inicio'),start,setStart],[t('Step','Paso'),step,setStep]] as const).map(([label,value,write])=>
    <label key={label}>{label}<input type="number" min={-1000000} max={1000000} step="0.0001" value={value} onChange={typed(write)}/></label>)}
  </div>
  <div className="artTabs">
   <button onClick={()=>setVisual(!visual)}>{visual?t('Edit code','Editar código'):t('Visual programming','Programación visual')}</button>
   <button hidden={!editing} onClick={()=>setPositions(structuredClone(arrangement))}>{t('Arrange nodes','Ordenar nodos')}</button>
   <button hidden={!visual||editing} onClick={()=>{setSource(flowSource(template()));invalidate()}}>{t('Replace with IF template','Sustituir por plantilla IF')}</button>
  </div>
  <div className="flowWrap" hidden={!visual}>
   <p>{editing?t('Drag node headers or use arrow keys. B1 is the result, C1 the caption. Choose a slide layer for each branch.','Arrastra los títulos o usa las flechas. B1 es el resultado y C1 la leyenda. Elige una capa para cada rama.'):t('Custom code stays intact. Use the IF template to edit visually. D1 selects the active branch (1 or 0).','Tu código se conserva. Usa la plantilla IF para editar visualmente. D1 elige la rama activa (1 o 0).')}</p>
   <div className="flowScroll" hidden={!editing}>{plan&&<FlowBoard plan={plan} positions={positions} setPositions={setPositions} layers={layers} targets={targets} activeFlag={result?.flags?.[at]}
    onPlan={next=>{setSource(flowSource(next));invalidate()}} onTargets={next=>{setTargets(next);invalidate()}}/>}</div>
  </div>
  <textarea ref={code} hidden={editing} aria-label="Penko Script" spellCheck={false} maxLength={32767} value={source} onChange={typed(setSource)}/>
  <div className="artTabs">
   <button disabled={running} onClick={run}>{t('Preview','Vista previa')}</button>
   <button disabled={!result} onClick={apply}>{t('Apply','Aplicar')}</button>
  </div>
  <p role="status">{status}</p>
  <div>{result&&<><Range min={0} max={20} value={at} aria-label="A1" onChange={setAt}/><div className="livePreview"><Drawing {...shown(result)}/></div></>}</div>
  <details>
   <summary>{t('Calc compatibility','Compatibilidad con Calc')}</summary>
   <p>{t('Try LET, SET, FORMULA, IF, FOR, DEF and CHECK. Keep A1 unchanged. Use other cells for intermediate values. Only B1 and C1 are displayed. Tables, chart layouts and cell styles are not carried over. To try the same code in Calc, set A1 first.','Prueba LET, SET, FORMULA, IF, FOR, DEF y CHECK. No cambies A1. Usa otras celdas para cálculos intermedios. Solo se muestran B1 y C1. Las tablas, diseños de gráficos y estilos de celda no se transfieren. Para probar el código en Calc, asigna primero un valor a A1.')}</p>
  </details>
 </AssetPanel>
}
