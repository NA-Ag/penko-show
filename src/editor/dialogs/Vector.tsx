import {useRef,useState,type PointerEvent} from 'react'
import {composed} from '../../engine/compose'
import {setAttributes,svgNS} from '../../engine/dom'
import {t} from '../../engine/language'
import {vectorBox,vectorPoints} from '../../engine/model'
import {deck} from '../../engine/session'
import type {Item,Point} from '../../engine/types'
import {Cancel,closeMenu,openSheet} from '../menu'
import {add,change,current} from '../store'
import {AssetPanel,Check,Drawing} from '../ui'

export const openShapes=()=>openSheet(t('Vector shapes','Formas vectoriales'),<Shapes/>)
export const openVector=(original?:Item)=>openSheet(original?t('Edit points','Editar puntos'):t('Draw','Dibujar'),<VectorEditor original={original}/>,'drawing')
const accent=()=>deck.theme?.colors[3]||'#c4542b'
const radial=(n:number,inner=1,angle=-Math.PI/2)=>Array.from({length:n},(_,i):Point=>{
 const theta=angle+2*Math.PI*i/n,r=i%2?inner:1
 return [500+Math.cos(theta)*r*500,500+Math.sin(theta)*r*500]
})
const figures=():[string,Point[]][]=>[
 [t('Triangle','Triángulo'),radial(3)],[t('Diamond','Rombo'),radial(4)],
 [t('Hexagon','Hexágono'),radial(6,1,0)],[t('Pentagon','Pentágono'),radial(5)],
 [t('Star','Estrella'),radial(10,.46)],[t('Spark','Destello'),radial(8,.28)],
 [t('Badge','Insignia'),radial(28,.85)],[t('Octagon','Octágono'),radial(8,1,Math.PI/8)],
 [t('Arrow','Flecha'),[[0,300],[580,300],[580,0],[1000,500],[580,1000],[580,700],[0,700]]],
 [t('Chevron','Chevrón'),[[0,0],[580,0],[1000,500],[580,1000],[0,1000],[420,500]]],
 [t('Callout','Llamada'),[[0,0],[1000,0],[1000,750],[420,750],[120,1000],[190,750],[0,750]]],
 [t('Ribbon','Cinta'),[[0,0],[1000,0],[795,500],[1000,1000],[0,1000],[205,500]]],
 [t('Check','Marca'),[[0,500],[150,350],[408,610],[855,0],[1000,140],[420,1000]]],
 [t('Lightning','Rayo'),[[420,0],[918,0],[560,380],[910,380],[100,1000],[365,580],[50,580]]],
 [t('Cross','Cruz'),[[350,0],[650,0],[650,350],[1000,350],[1000,650],[650,650],[650,1000],[350,1000],[350,650],[0,650],[0,350],[350,350]]],
 [t('Heart','Corazón'),Array.from({length:64},(_,i):Point=>{
  const u=i*Math.PI/32
  return [500+480*Math.sin(u)**3,420-28*(13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u))]
 })]
]
const Shapes=()=><AssetPanel className="shapeGrid">{figures().map(([name,points])=>{
 const a={...vectorBox(points,true,accent(),0),x:450,y:210,w:300,h:255}
 return <button key={name} onClick={()=>{closeMenu();add(a)}}><Drawing slide={{bg:'#fff5df',items:[a]}} viewBox="410 164 380 347" aria-hidden="true"/>{name}</button>
})}</AssetPanel>

function VectorEditor({original}:{original?:Item}){
 const source=current(),background=composed(source),art=original?{...background,items:source.items.filter(o=>o!==original)}:background
 const color=original?.color||accent()
 const [points,setPoints]=useState<Point[]>(()=>original?vectorPoints(original).map(([x,y])=>[original.x+x,original.y+y]):[]),[closed,setClosed]=useState(!!original?.closed)
 const pad=useRef<HTMLDivElement>(null),active=useRef<{id:number;i:number}|null>(null),latest=useRef(points)
 const ok=points.length>=(closed?3:2)
 const update=(next:Point[])=>{latest.current=next;setPoints(next)}
 function position(e:{clientX:number;clientY:number}):Point{
  const r=pad.current!.firstElementChild!.getBoundingClientRect()
  return [Math.max(0,Math.min(1200,Math.round(1200*(e.clientX-r.left)/r.width))),Math.max(0,Math.min(675,Math.round(675*(e.clientY-r.top)/r.height)))]
 }
 function down(e:PointerEvent<HTMLDivElement>){
  if(active.current||e.button!==0)return
  const i=(e.target as SVGElement).dataset.point
  if(i==null&&latest.current.length>=512)return
  active.current={id:e.pointerId,i:i==null?-1:Number(i)}
  e.currentTarget.setPointerCapture(e.pointerId)
  if(i==null)update([...latest.current,position(e)])
 }
 function move(e:PointerEvent){
  const drag=active.current,list=latest.current
  if(drag?.id!==e.pointerId)return
  const [x,y]=position(e),end=list.at(-1)
  if(drag.i>=0)update(list.map((p,i)=>i===drag.i?[x,y]:p))
  else if(end&&list.length<512&&Math.hypot(x-end[0],y-end[1])>=8)update([...list,[x,y]])
 }
 function save(){
  const next=vectorBox(points,closed,color,closed?(original?.closed?original.stroke!:0):original?.stroke||5)
  closeMenu()
  if(original)change(()=>Object.assign(original,next))
  else add(next)
 }
 const items=points.length>1?[...art.items,vectorBox(points,ok&&closed,color,closed&&ok?0:5)]:art.items
 function handles(svg:SVGSVGElement){
  points.forEach(([cx,cy],i)=>{
   const node=document.createElementNS(svgNS,'circle')
   setAttributes(node,{cx,cy,r:points.length>80?4:8,fill:'#fff',stroke:'#ac3410','stroke-width':3,'data-point':i});svg.append(node)
  })
 }
 return <>
  <p>{t('Drag to draw or click to add corners. Drag a point to move it. Double-click a point to remove it.','Arrastra para dibujar o pulsa para añadir vértices. Arrastra un punto para moverlo. Haz doble clic para eliminarlo.')}</p>
  <div className="drawPad" ref={pad} onPointerDown={down} onPointerMove={move} onLostPointerCapture={()=>{active.current=null}}
   onDoubleClick={e=>{const [x,y]=position(e),i=points.findIndex(([u,v])=>Math.hypot(x-u,y-v)<12);if(i>=0)update(points.filter((_,n)=>n!==i))}}>
   <Drawing slide={{...art,items}} after={handles}/>
  </div>
  <div className="row">
   <Check label={t('Fill shape','Rellenar forma')} checked={closed} onChange={setClosed}/>
   <button disabled={!points.length} onClick={()=>update(points.slice(0,-1))}>{t('Undo point','Quitar punto')}</button>
  </div>
  <small>{points.length+' / 512'}</small>
  <button disabled={!ok} onClick={save}>{t('Apply drawing','Aplicar dibujo')}</button>
  <Cancel/>
 </>
}
