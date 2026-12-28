import {useState} from 'react'
import {keyFor} from '../../engine/actions'
import {composed} from '../../engine/compose'
import {curveSlide,diagramPlan,type Curve} from '../../engine/diagrams'
import {t} from '../../engine/language'
import {readableInk} from '../../engine/review'
import {closeMenu,openSheet} from '../menu'
import {objectCaption} from '../names'
import {apply,current,editor,insert,selection} from '../store'
import {BenchSelect,Check,Color,Drawing,Range,useDraft,Workbench} from '../ui'

export const openDiagrams=()=>openSheet(t('Connected diagrams','Diagramas conectados'),<DiagramStudio/>,'workbench')
export const openConnectors=()=>openSheet(t('Connect objects','Conectar objetos'),<ConnectorStudio/>,'workbench')
export const openGraph=()=>openSheet(t('Function plot','Gráfica de función'),<GraphStudio/>,'workbench')

const diagrams=():[string,string,string][]=>[
 ['process',t('Flowchart','Diagrama de flujo'),t('Discover\nSketch\nPrototype\nTest\nRevise\nPublish','Investigar\nBocetar\nCrear prototipo\nProbar\nRevisar\nPublicar')],
 ['org',t('Organisation chart','Organigrama'),t('School\n  Teaching\n    Science\n    Languages\n  Operations\n    Library\n    Technology','Escuela\n  Docencia\n    Ciencias\n    Idiomas\n  Operaciones\n    Biblioteca\n    Tecnología')],
 ['map',t('Mind map','Mapa mental'),t('Ocean\nCoasts\nCoral\nCurrents\nClimate\nWildlife','Océano\nCostas\nCoral\nCorrientes\nClima\nFauna')],
 ['cycle',t('Cycle diagram','Diagrama cíclico'),t('Evaporation\nCondensation\nPrecipitation\nCollection','Evaporación\nCondensación\nPrecipitación\nAcumulación')],
 ['dates',t('Timeline','Línea de tiempo'),t('April | Research\nMay | Design\nJune | Testing\nJuly | Launch','Abril | Investigación\nMayo | Diseño\nJunio | Pruebas\nJulio | Lanzamiento')]
]
function DiagramStudio(){
 const [examples]=useState(diagrams),[kind,setKind]=useState(examples[0][0]),[text,setText]=useState(examples[0][2]),[color,setColor]=useState('#b74726'),[reveal,setReveal]=useState(false)
 const example=(id:string)=>examples.find(([key])=>key===id)![2],draft=diagramPlan(kind,text,color,reveal)
 function choose(next:string){
  // Labels written by the user stay when the type changes.
  if(!text||text===example(kind))setText(example(next))
  setKind(next)
 }
 return <Workbench preview={draft&&<Drawing slide={draft}/>} actions={<button disabled={!draft} onClick={()=>{closeMenu();insert(draft!)}}>{t('Insert as new slide','Insertar como diapositiva nueva')}</button>}>
  <BenchSelect title={t('Diagram type','Tipo de diagrama')} options={examples.map(([key,name])=>[key,name])} value={kind} onChange={choose}/>
  <p>{kind==='org'?t('One root. Indent each level by two spaces. Up to five levels and eight leaves.','Una raíz. Dos espacios por nivel. Hasta cinco niveles y ocho hojas.'):kind==='dates'?t('One date | event per line, up to 16.','Una fecha | evento por línea, hasta 16.'):t('One label per line. Maximum 11 for circular layouts, otherwise 16.','Una etiqueta por línea. Máximo 11 en diseños circulares y 16 en los demás.')}</p>
  <textarea rows={8} aria-label={t('Diagram labels','Etiquetas del diagrama')} value={text} onChange={e=>setText(e.target.value)}/>
  <label>{t('Accent','Acento')}<Color value={color} onChange={setColor}/></label>
  <Check label={t('Reveal one at a time','Mostrar uno por uno')} checked={reveal} onChange={setReveal}/>
  <small role="status">{draft?'':t('Check the number of labels, length and indentation.','Revisa la cantidad de etiquetas, la longitud y la sangría.')}</small>
  <button onClick={()=>setText(example(kind))}>{t('Use example','Usar ejemplo')}</button>
 </Workbench>
}
function ConnectorStudio(){
 const [s,edit]=useDraft(()=>structuredClone(current()))
 const options=s.items.flatMap((a,i):[number,string][]=>a.hidden?[]:[[i,objectCaption(a,i)]]),chosen=selection().map(a=>current().items.indexOf(a))
 const [from,setFrom]=useState(()=>chosen[0]??options[0]?.[0]??0),[to,setTo]=useState(()=>chosen[1]??options.find(([i])=>i!==from)?.[0]??0)
 const [route,setRoute]=useState('straight'),[arrow,setArrow]=useState(true),[color,setColor]=useState(()=>readableInk(s.bg))
 if(options.length<2)return <Workbench><p>{t('Add two visible objects first.','Primero añade dos objetos visibles.')}</p></Workbench>
 const a=s.items[from],b=s.items[to],known=b.incoming?.some(e=>e.from===a.layerKey)
 const connect=()=>edit(()=>{
  const edges=b.incoming??=[],old=edges.find(e=>e.from===a.layerKey),edge={from:keyFor(s,a),route,arrow,color}
  if(old)Object.assign(old,edge)
  else edges.push(edge)
 })
 return <Workbench preview={<Drawing slide={{...s,under:composed(current()).under}}/>} actions={<button onClick={()=>apply(()=>{current().items=s.items;editor.picked=[]})}>{t('Apply','Aplicar')}</button>}>
  <BenchSelect title={t('From','Desde')} options={options} value={from} onChange={v=>setFrom(Number(v))}/>
  <BenchSelect title={t('To','Hasta')} options={options} value={to} onChange={v=>setTo(Number(v))}/>
  <BenchSelect title={t('Route','Ruta')} options={[['straight',t('Straight','Recta')],['elbow',t('Elbow','Codo')]]} value={route} onChange={setRoute}/>
  <Check label={t('Arrowhead','Punta de flecha')} checked={arrow} onChange={setArrow}/>
  <label>{t('Colour','Color')}<Color value={color} onChange={setColor}/></label>
  <button disabled={a===b||(b.incoming?.length||0)>=16&&!known} onClick={connect}>{t('Connect or update','Conectar o actualizar')}</button>
  <div>{s.items.flatMap((o,i)=>(o.incoming||[]).map((edge,j)=><button key={i+'-'+j} onClick={()=>edit(()=>{o.incoming!.splice(j,1)})}>
   {t('Remove ','Quitar ')+(s.items.findIndex(v=>v.layerKey===edge.from)+1)+' → '+(i+1)}</button>))}</div>
 </Workbench>
}
const curves:Record<Curve,number[]>={line:[1,1,0],quadratic:[.5,0,-3],sine:[3,1,0],cosine:[3,1,0]}
function GraphStudio(){
 const [kind,setKind]=useState<Curve>('line'),[values,setValues]=useState(curves.line),[accent,setAccent]=useState('#b74126'),draft=curveSlide(kind,values[0],values[1],values[2],accent)
 return <Workbench preview={<Drawing slide={draft}/>} actions={<button onClick={()=>{closeMenu();insert(draft)}}>{t('Insert as new slide','Insertar como diapositiva nueva')}</button>}>
  <BenchSelect title={t('Function','Función')} value={kind} onChange={v=>{setKind(v as Curve);setValues(curves[v as Curve])}}
   options={[['line',t('Linear','Lineal')],['quadratic',t('Quadratic','Cuadrática')],['sine',t('Sine','Seno')],['cosine',t('Cosine','Coseno')]]}/>
  {['a','b','c'].map((name,i)=><label key={name}>{name}<Range min={-6} max={6} step={.1} aria-label={name} disabled={i===2&&kind==='line'} value={values[i]} onChange={v=>setValues(values.map((old,n)=>n===i?v:old))}/><output>{values[i]}</output></label>)}
  <label>{t('Line colour','Color de línea')}<Color value={accent} onChange={setAccent}/></label>
  <p>{t('Both axes run from −6 to 6. Insert a new slide with editable axes, labels and curve.','Ambos ejes van de −6 a 6. Inserta una diapositiva nueva con ejes, etiquetas y curva editables.')}</p>
 </Workbench>
}
