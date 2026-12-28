// Keep movement outside the animated object so paths and entrance effects still work.
import {localPoint,reducedMotion,svgNS} from './dom'
import {sessionState} from './events'
import {t} from './language'
import type {Drive,DriveKey,Item,Slide} from './types'

export function movementLayer(g:SVGElement){
 const wrap=document.createElementNS(svgNS,'g')
 g.before(wrap);wrap.append(g)
 return wrap
}
export function motionValues(drive:Drive,get:(name:string)=>number){
 const value=(k:DriveKey,limit:number)=>{
  const [key,factor]=drive[k]||['',0]
  return Math.max(-limit,Math.min(limit,get(key)*factor))
 }
 return [value('x',2400),value('y',1350),value('angle',36000),Math.max(.05,1+value('scale',900)/100)]
}
export function driveMotion(a:Item,nodes:SVGElement[]){
 const boxes=nodes.map(movementLayer)
 for(const g of boxes){
  g.style.transformOrigin=(a.x+a.w/2)+'px '+(a.y+a.h/2)+'px'
  if(!reducedMotion())g.style.transition='transform 280ms ease-out'
 }
 let last:string|undefined
 return ()=>{
  const [x,y,r,z]=motionValues(a.drive!,sessionState.get)
  const transform='translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+z+')'
  if(transform!==last)for(const g of boxes)g.style.transform=transform
  last=transform
 }
}
export function insideZone(o:Item,x:number,y:number){
 if(x<0||y<0||x>o.w||y>o.h)return false
 return o.kind!=='oval'||(2*x/o.w-1)**2+(2*y/o.h-1)**2<=1
}
export function bindPiece(a:Item,nodes:SVGGraphicsElement[],s:Slide,paint:()=>void){
 const saved=sessionState.positions
 const boxes=nodes.map(movementLayer),home=()=>saved.get(a)||[0,0],drop=a.drop!
 const target=s.items.find(o=>o.layerKey===drop.key)!
 let [dx,dy]=home(),drag:{g:SVGElement;id:number;x:number;y:number}|null=null
 const available=()=>drop.key!==-1&&(!a.rule||sessionState.allowed(a.rule))
 function move(x:number,y:number){
  dx=Math.max(-a.x,Math.min(1200-a.w-a.x,x))
  dy=Math.max(-a.y,Math.min(675-a.h-a.y,y))
  for(const box of boxes)box.setAttribute('transform','translate('+dx+' '+dy+')')
 }
 function refresh(){
  const ok=available()
  for(const g of nodes){
   g.style.cursor=ok?'grab':'not-allowed'
   g.setAttribute('aria-disabled',String(!ok))
   g.style.opacity=ok||saved.has(a)?'':'0.5'
  }
 }
 function finish(box:SVGGElement){
  if(!available())return move(...home())
  if(drop.key){
   const dest=box.ownerSVGElement!.querySelector<SVGElement>('[data-index="'+s.items.indexOf(target)+'"]')
   const frame=dest?.firstElementChild?.firstElementChild as SVGGraphicsElement|null|undefined
   if(!dest||!frame||target.hidden||dest.style.display==='none'||dest.hasAttribute('visibility'))return move(...home())
   const center=new DOMPoint(a.x+a.w/2+dx,a.y+a.h/2+dy).matrixTransform((box.parentNode as SVGGraphicsElement).getScreenCTM()!)
   const p=localPoint(frame,center.x,center.y)
   if(!insideZone(target,p.x,p.y))return move(...home())
   const snap=new DOMPoint(target.w/2,target.h/2).matrixTransform(frame.getScreenCTM()!)
   const pos=localPoint(box.parentNode as SVGGraphicsElement,snap.x,snap.y)
   move(pos.x-a.x-a.w/2,pos.y-a.y-a.h/2)
  }
  if(a.rule&&!sessionState.run(a.rule))return move(...home())
  saved.set(a,[dx,dy]);paint()
 }
 nodes.forEach((g,i)=>{
  const box=boxes[i]
  g.ownerSVGElement!.style.touchAction='none'
  const hit=document.createElementNS(svgNS,'rect')
  hit.setAttribute('width',String(a.w));hit.setAttribute('height',String(a.h));hit.setAttribute('fill','transparent')
  g.firstElementChild!.firstElementChild!.prepend(hit)
  g.setAttribute('tabindex','0');g.setAttribute('role','button')
  g.setAttribute('aria-label',drop.name+t(' · Arrow keys to move, Enter to drop, Home to cancel',' · Flechas para mover, Intro para soltar, Inicio para cancelar'))
  g.style.touchAction='none';g.style.userSelect='none'
  g.onclick=e=>{e.preventDefault();e.stopPropagation()}
  g.ondragstart=()=>false
  g.onpointerdown=e=>{
   if(e.button!==0||drag||!available())return
   e.preventDefault();g.focus({preventScroll:true})
   const p=localPoint(box.parentNode as SVGGraphicsElement,e.clientX,e.clientY)
   drag={g,id:e.pointerId,x:p.x-dx,y:p.y-dy}
   g.setPointerCapture(e.pointerId)
  }
  function moving(e:PointerEvent){
   if(drag?.g!==g||drag.id!==e.pointerId)return false
   const p=localPoint(box.parentNode as SVGGraphicsElement,e.clientX,e.clientY)
   move(p.x-drag.x,p.y-drag.y)
   return true
  }
  g.onpointermove=moving
  g.onpointerup=e=>{if(moving(e)){drag=null;finish(box)}}
  g.onlostpointercapture=g.onpointercancel=e=>{
   if(drag?.g===g&&drag.id===e.pointerId){drag=null;move(...home())}
  }
  g.onkeydown=e=>{
   const d=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]} as Partial<Record<string,number[]>>)[e.key]
   if(!d&&!['Home','Enter',' '].includes(e.key))return
   e.preventDefault();e.stopPropagation()
   if(!available()||drag)return
   const step=e.shiftKey?50:e.altKey?1:10
   if(d)move(dx+d[0]*step,dy+d[1]*step)
   else if(e.key==='Home')move(...home())
   else if(!e.repeat)finish(box)
  }
 })
 move(dx,dy)
 return refresh
}
