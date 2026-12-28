// A fixed-step simulation in a 720 x 400 space. Equal density gives mass proportional to area.
import {activeAtlas} from './atlas'
import {localPoint} from './dom'
import {t} from './language'
import {box} from './model'
import type {Item,Kind,LiveItem,Physics} from './types'

interface Ball{x:number;y:number;r:number;vx:number;vy:number;held?:boolean}
interface Grab{node:SVGElement;id:number;time:number;vx:number;vy:number}

export function initialBalls(v:Physics):Ball[]{
 return Array.from({length:v.count},(_,i)=>({
  x:72+i%6*115,y:108+Math.floor(i/6)*104,r:[29,37,24][i%3],
  vx:(i%2?-1:1)*v.speed*(1+i%3*.16),vy:i%2?45:-35
 }))
}
export function physicsStep(balls:Ball[],v:Pick<Physics,'bounce'|'gravity'>,dt:number){
 function walls(b:Ball){
  const floor=315-b.r
  if(b.y>floor){b.y=floor;b.vy=-Math.abs(b.vy)*v.bounce;if(Math.abs(b.vy)<v.gravity*dt)b.vy=0}
  if(b.y<54+b.r){b.y=54+b.r;b.vy=Math.abs(b.vy)*v.bounce}
  if(b.x<12+b.r){b.x=12+b.r;b.vx=Math.abs(b.vx)*v.bounce}
  if(b.x>708-b.r){b.x=708-b.r;b.vx=-Math.abs(b.vx)*v.bounce}
 }
 for(const b of balls)if(!b.held){
  b.vy+=v.gravity*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;walls(b)
 }
 for(let pass=0;pass<3;pass++){
  for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
   const a=balls[i],b=balls[j],dx=b.x-a.x,dy=b.y-a.y
   const d=Math.hypot(dx,dy),penetration=a.r+b.r-d
   if(penetration<=0)continue
   const x=d?dx/d:1,y=d?dy/d:0
   const ma=a.held?0:1/(a.r*a.r),mb=b.held?0:1/(b.r*b.r)
   if(!ma&&!mb)continue
   const share=ma/(ma+mb),other=1-share
   a.x-=x*penetration*share;a.y-=y*penetration*share
   b.x+=x*penetration*other;b.y+=y*penetration*other
   const speed=(b.vx-a.vx)*x+(b.vy-a.vy)*y
   if(speed<0){
    const impulse=-(1+v.bounce)*speed
    a.vx-=x*impulse*share;a.vy-=y*impulse*share
    b.vx+=x*impulse*other;b.vy+=y*impulse*other
   }
  }
  for(const b of balls)walls(b)
 }
}
export function physicsParts(a:LiveItem){
 const v=a.live as Physics,parts:Item[]=[]
 function part(kind:Kind,x:number,y:number,w:number,h:number,color:string,txt='',action?:number){
  const p=box(kind,a.x+x*a.w/720,a.y+y*a.h/400,w*a.w/720,h*a.h/400,color,txt,23*a.h/400,true)
  p.align='center'
  if(action!==undefined)p.action=action
  parts.push(p)
 }
 part('rect',0,0,720,400,'#152d43')
 part('text',15,12,690,34,'#fff3de',v.title)
 part('rect',12,54,696,261,'#0b1d2d')
 initialBalls(v).forEach((b,i)=>part('oval',b.x-b.r,b.y-b.r,b.r*2,b.r*2,[a.color,'#67d5c2','#ffc35f','#a7a2fa'][i%4],'',i))
 for(const [i,label] of [t('Play','Iniciar'),t('Reset','Restablecer')].entries()){
  part('rect',20+i*169,329,154,54,'#284861','',20+i)
  part('text',26+i*169,342,142,34,'#ffffff',label,20+i)
 }
 part('text',375,343,320,35,'#9ce6da',t('Drag and throw','Arrastra y lanza'))
 return parts
}
export const physicsStops=new Set<()=>void>()
export function stopPhysics(){for(const stop of physicsStops)stop();physicsStops.clear()}
export function playPhysics(a:LiveItem,groups:SVGGraphicsElement[]){
 const v=a.live as Physics
 let balls=initialBalls(v),running=false,last=0,frame=0,acc=0,grab:Grab|null=null
 const sets=groups.map(g=>Array.from(g.querySelectorAll<SVGGraphicsElement>('[data-action]')))
 function draw(){
  for(const nodes of sets)balls.forEach((b,i)=>{
   nodes[i].setAttribute('transform','translate('+((b.x-b.r)*a.w/720)+' '+((b.y-b.r)*a.h/400)+')')
  })
 }
 function tick(now:number){
  if(!running||!groups[0].isConnected)return
  if(last&&!activeAtlas&&groups[0].style.display!=='none'&&!groups[0].hasAttribute('visibility')){
   acc+=Math.min(.06,(now-last)/1000)
   while(acc>=1/120){physicsStep(balls,v,1/120);acc-=1/120}
   draw()
  }
  last=now;frame=requestAnimationFrame(tick)
 }
 function play(on:boolean){
  running=on;cancelAnimationFrame(frame);last=0
  const label=running?t('Pause','Pausar'):t('Play','Iniciar')
  for(const nodes of sets){
   nodes[v.count].setAttribute('aria-label',label)
   nodes[v.count+1].querySelector('text')!.textContent=label
  }
  if(on)frame=requestAnimationFrame(tick)
 }
 for(const [k,nodes] of sets.entries()){
  const g=groups[k]
  g.ownerSVGElement!.style.touchAction='none'
  g.onclick=e=>e.stopPropagation()
  nodes.forEach((node,i)=>{
   const ball=i<v.count
   if(!ball&&(i-v.count)%2){node.style.pointerEvents='none';return}
   node.style.cursor=ball?'grab':'pointer'
   node.setAttribute('tabindex','0');node.setAttribute('role','button')
   node.setAttribute('aria-label',ball?t('Throw ball ','Lanzar bola ')+(i+1):nodes[i+1].textContent??'')
   const action=()=>{
    if(ball){balls[i].vy=-450;balls[i].vx=i%2?-220:220;play(true)}
    else if(i===v.count)play(!running)
    else{grab=null;balls=initialBalls(v);acc=0;play(false);draw()}
   }
   node.onkeydown=e=>{
    if(['Enter',' '].includes(e.key)){e.stopPropagation();e.preventDefault();if(!e.repeat)action()}
   }
   if(!ball){node.onclick=e=>{e.stopPropagation();action()};return}
   node.onpointerdown=e=>{
    if(grab||e.button!==0)return
    e.preventDefault();node.setPointerCapture(e.pointerId)
    grab={node,id:e.pointerId,time:e.timeStamp,vx:0,vy:0}
    Object.assign(balls[i],{held:true,vx:0,vy:0})
   }
   node.onpointermove=e=>{
    if(grab?.node!==node||grab.id!==e.pointerId)return
    const p=localPoint(node.parentNode as SVGGraphicsElement,e.clientX,e.clientY)
    const b=balls[i],x=Math.max(12+b.r,Math.min(708-b.r,p.x*720/a.w)),y=Math.max(54+b.r,Math.min(315-b.r,p.y*400/a.h))
    const speed=1000/Math.max(10,e.timeStamp-grab.time)
    const clamp=(u:number)=>Math.max(-900,Math.min(900,u*speed))
    grab.vx=clamp(x-b.x);grab.vy=clamp(y-b.y);grab.time=e.timeStamp
    b.x=x;b.y=y;draw()
   }
   node.onpointerup=node.onlostpointercapture=node.onpointercancel=(e:PointerEvent)=>{
    if(grab?.node!==node||grab.id!==e.pointerId)return
    const toss=e.type==='pointerup'&&e.timeStamp-grab.time<120
    Object.assign(balls[i],{held:false,vx:toss?grab.vx:0,vy:toss?grab.vy:0})
    grab=null;if(e.type==='pointerup')play(true)
   }
  })
 }
 physicsStops.add(()=>{running=false;cancelAnimationFrame(frame)})
}
