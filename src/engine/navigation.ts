import {resetActivities} from './activities'
import {openAtlas} from './atlas'
import {reducedMotion,svgNS} from './dom'
import {resetSession} from './events'
import {actionTargets,cameraFrame,connectorParts,destination,vectorPoints} from './model'
import {present} from './playback'
import {deck,playing} from './session'
import {stepIndex} from './steps'
import type {Camera,Frame,Item,Slide} from './types'

export let trail:{slide:number;step:number}[]=[]
export function begin(n:number){resetSession();resetActivities();trail=[];present(n);if(n===0&&deck.openMap)openAtlas()}
export function visit(n:number){
 trail.push({slide:playing,step:stepIndex})
 if(trail.length>500)trail.shift()
 present(n)
}
export function previous(){
 const last=trail.pop()
 if(!last)return present(playing-1)
 present(last.slide,last.step)
}
export function follow(){
 const s=deck.slides[playing],target=destination(s,playing,trail)
 if(target===null){
  document.querySelector<SVGElement>('#screen [role=link]:not([visibility])')?.focus()
  return
 }
 if(s.next==='back'&&trail.length)return previous()
 visit(target)
}
export function playCamera(svg:SVGSVGElement,camera?:Camera){
 if(!camera)return
 let layer=svg.querySelector<SVGElement>('[data-camera]')
 if(!layer){
  layer=document.createElementNS(svgNS,'g')
  layer.setAttribute('data-camera','')
  layer.append(...svg.childNodes);svg.append(layer)
 }
 const frames=[camera.from,camera.to].map(f=>{
  const r=cameraFrame(f)
  return {transform:'translate('+(-r.x*r.zoom)+'px,'+(-r.y*r.zoom)+'px) scale('+r.zoom+')'}
 })
 layer.style.transformOrigin='0 0'
 layer.getAnimations().forEach(a=>a.cancel())
 if(reducedMotion()){layer.style.transform=frames[1].transform;return}
 layer.animate(frames,{duration:camera.ms,fill:'both',easing:'ease-in-out'})
}
export function frameTransform(a:Item,[,x,y,angle,scale]:Frame){
 return 'translate('+(a.x+x+a.w/2)+'px,'+(a.y+y+a.h/2)+'px) rotate('+angle+'deg) scale('+(scale/100)+') translate('+(-a.w/2)+'px,'+(-a.h/2)+'px)'
}
export function runPath(g:SVGElement,a:Item){
 if(a.frames){
  g.getAnimations().forEach(anim=>anim.cancel())
  const duration=a.frames.at(-1)![0]
  const frames=([[0,0,0,0,100],...a.frames] as Frame[]).map(p=>({offset:p[0]/duration,transform:frameTransform(a,p),easing:a.ease||'ease-in-out'}))
  if(reducedMotion())g.style.transform=frames.at(-1)!.transform
  else g.animate(frames,{duration,delay:a.delay||0,fill:'both'})
  return
 }
 if(!a.path)return
 g.getAnimations().forEach(anim=>anim.cancel())
 const frames=[[0,0],...a.path].map(([dx,dy])=>({transform:'translate('+(a.x+dx)+'px,'+(a.y+dy)+'px)'}))
 if(reducedMotion()){g.style.transform=frames.at(-1)!.transform;return}
 g.animate(frames,{duration:a.duration??1200,delay:a.delay||0,easing:a.ease||'ease-in-out',fill:'both'})
}

export function wireVisibility(svg:SVGSVGElement){
 const wires=svg.querySelectorAll<SVGElement>('[data-wire]')
 if(!wires.length)return
 const nodes=svg.querySelectorAll<SVGElement>('[data-index]')
 const visible=(node?:SVGElement)=>node&&!node.hasAttribute('visibility')&&node.style.display!=='none'
 for(const wire of wires)wire.style.display=wire.dataset.wire!.split(',').every(i=>visible(nodes[Number(i)]))?'':'none'
}
export function morphSlide(svg:SVGSVGElement,s:Slide,prior?:Slide){
 const duration=s.speed||500
 const off=prior?actionTargets(prior).off:new Set<number|undefined>()
 const pool=(prior?.items||[]).filter(a=>!a.hidden&&!off.has(a.layerKey))
 function same(a:Item,b:Item){
  if(a.kind!==b.kind)return false
  if(['text','image'].includes(a.kind))return a.text===b.text
  if(['art','model'].includes(a.kind))return a.asset===b.asset
  return a.color===b.color
 }
 for(const g of svg.querySelectorAll<SVGElement>('[data-index]')){
  const a=s.items[Number(g.dataset.index)]
  if(a.hidden||a.step||a.frames||a.path||a.drive||a.drop||a.effect&&a.effect!=='none'||a.delay)continue
  const k=pool.findIndex(b=>same(a,b))
  if(k===-1){g.animate([{opacity:0},{opacity:1}],{duration});continue}
  const b=pool.splice(k,1)[0]
  const start='translate('+b.x+'px,'+b.y+'px) scale('+b.w/a.w+','+b.h/a.h+')'
  g.animate([{transform:start},{transform:'translate('+a.x+'px,'+a.y+'px)'}],{duration,easing:'ease-in-out'})
 }
 const bg=svg.querySelector('rect')
 if(bg&&prior)bg.animate([{fill:prior.bg},{fill:s.bg}],{duration})
}

// Track the endpoint transforms relative to the slide, cancelling any shared camera.
// Only redraw while motion is active or an interactive layer changes.
export function followConnectors(svg:SVGSVGElement,s:Slide){
 const wires=[...svg.querySelectorAll<SVGGraphicsElement>('[data-wire]')]
 if(!wires.length)return
 const nodes=[...svg.querySelectorAll<SVGGraphicsElement>('[data-index]')]
 const ends=new Set(wires.flatMap(w=>w.dataset.wire!.split(',').map(Number)))
 let tick=0
 function queue(){if(!tick)tick=requestAnimationFrame(refresh)}
 function refresh(){
  tick=0
  if(!svg.isConnected||svg.closest('dialog:not([open])'))return
  wireVisibility(svg)
  const base=(wires[0].parentNode as SVGGraphicsElement).getScreenCTM()
  if(!base||!(base.a*base.d-base.b*base.c))return
  const inv=base.inverse(),items=s.items.slice()
  for(const i of ends){
   const n=nodes[i],m=(n?.firstElementChild?.firstElementChild as SVGGraphicsElement|null|undefined)?.getScreenCTM()
   if(!m)continue
   const matrix=inv.multiply(m),a=s.items[i]
   const w=Math.abs(matrix.a*a.w)+Math.abs(matrix.c*a.h)
   const h=Math.abs(matrix.b*a.w)+Math.abs(matrix.d*a.h)
   const x=matrix.e+(matrix.a*a.w+matrix.c*a.h-w)/2
   const y=matrix.f+(matrix.b*a.w+matrix.d*a.h-h)/2
   if(w&&h)items[i]={...a,x,y,w,h}
  }
  const parts=connectorParts({items},true)
  parts.forEach((part,i)=>{
   const wire=wires[i]
   if(!wire)return
   wire.setAttribute('transform','translate('+part.x+' '+part.y+')')
   const shape=wire.querySelector('polygon,polyline')!
   shape.setAttribute('points',vectorPoints(part).map(p=>p.join(',')).join(' '))
  })
  if(svg.getAnimations({subtree:true}).some(a=>a.playState==='running'||a.pending))queue()
 }
 const watcher=new MutationObserver(changes=>{
  if(changes.some(c=>!(c.target as Element).closest('[data-wire]')))queue()
 })
 watcher.observe(svg,{subtree:true,attributes:true,attributeFilter:['transform','style','visibility']})
 svg.addEventListener('transitionrun',queue)
 queue()
}
