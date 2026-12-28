import {reducedMotion} from './dom'
import {t} from './language'
import {modelImage} from './models'
import {audience,show} from './session'
import type {ModelItem,Slide} from './types'

let spinFrame=0

export function turnControls(el:HTMLElement|SVGElement,a:ModelItem,update:()=>void){
 el.style.touchAction='none';el.style.cursor='grab';el.setAttribute('tabindex','0')
 el.setAttribute('aria-label',t('Rotate with drag or arrow keys','Gira arrastrando o con las flechas'))
 let hold:[number,number,number,number]|null=null,moved=false
 function turn(x:number,y:number){
  a.yaw=(Math.round(x)%360+540)%360-180
  a.pitch=(Math.round(y)%360+540)%360-180
  update()
 }
 el.onpointerdown=(e:PointerEvent)=>{
  if(e.button!==0)return
  moved=false;hold=[e.clientX,e.clientY,a.yaw,a.pitch];el.setPointerCapture(e.pointerId)
 }
 el.onpointermove=(e:PointerEvent)=>{
  if(!hold||!el.hasPointerCapture(e.pointerId))return
  const [x,y,yaw,pitch]=hold
  if(Math.abs(e.clientX-x)+Math.abs(e.clientY-y)>2){
   moved=true;turn(yaw+(e.clientX-x)*.75,pitch+(e.clientY-y)*.75)
  }
 }
 el.onlostpointercapture=()=>{hold=null}
 el.ondragstart=()=>false
 el.onclick=(e:MouseEvent)=>{if(moved||a.jump==null)e.stopPropagation()}
 el.onkeydown=(e:KeyboardEvent)=>{
  const dir=({ArrowUp:[0,-5],ArrowDown:[0,5],ArrowLeft:[-5,0],ArrowRight:[5,0]} as Partial<Record<string,number[]>>)[e.key]
  if(dir){e.preventDefault();e.stopPropagation();turn(a.yaw+dir[0],a.pitch+dir[1])}
 }
}
export function stopModels(){cancelAnimationFrame(spinFrame)}
export function bindModels(svg:SVGSVGElement,s:Slide){
 stopModels()
 const rotating:{a:ModelItem;draw(size:number):void;node:SVGElement}[]=[]
 for(const node of svg.querySelectorAll<SVGElement>('[data-model]')){
  const idx=node.dataset.model,source=s.items[Number(idx)] as ModelItem
  if(!source)continue
  const a={...source},nodes=[node]
  if(audience&&!audience.closed){
   const copy=audience.document.querySelector<SVGElement>('[data-model="'+idx+'"]')
   if(copy)nodes.push(copy)
  }
  function draw(size:number){
   const url=modelImage(a,size,false)
   for(const n of nodes)n.setAttribute('href',url)
  }
  for(const n of nodes)turnControls(n,a,()=>{a.spin=false;draw(420)})
  if(a.spin&&!reducedMotion())rotating.push({a,draw,node})
 }
 let last=0
 function tick(now:number){
  if(!svg.isConnected||!show.open)return
  if(now-last>=50){
   const delta=last?Math.min(now-last,100):0;last=now
   for(const {a,draw,node} of rotating)if(a.spin&&node.closest<SVGElement>('[data-index]')!.style.visibility!=='hidden'){
    a.yaw=(a.yaw+delta*.03)%360;draw(256)
   }
  }
  if(rotating.some(r=>r.a.spin))spinFrame=requestAnimationFrame(tick)
 }
 if(rotating.length)spinFrame=requestAnimationFrame(tick)
}
