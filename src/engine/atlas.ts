// World coordinates are independent of screen pixels. Mount only nearby slide artwork.
import {composed} from './compose'
import {button,make,reducedMotion,setAttributes,svgNS} from './dom'
import {t} from './language'
import {scene} from './model'
import {visit} from './navigation'
import {audience,deck,playing,show} from './session'
import type {Pin,Point} from './types'

export interface View{x:number;y:number;w:number}
export type Pins=(Pin|null|undefined)[]
export interface AtlasCanvas{
 paint(next?:View,silent?:boolean):void;fit():void;fly(i:number,done?:()=>void):void;zoom(factor:number,p?:{x:number;y:number}):void
 stop():void;sync(fn:(view:View)=>void):void;select(i:number):void;center():View
}
interface PinCard{node:SVGGElement;label:SVGTextElement;art:SVGGElement}

export let activeAtlas:{close():void}|null=null
export function closeAtlas(){
 activeAtlas?.close()
 activeAtlas=null
}
export function atlasKey(e:KeyboardEvent){
 if(e.altKey||e.ctrlKey||e.metaKey)return false
 if(e.key.toLowerCase()==='m'&&deck.slides.some(s=>s.pin)){
  e.preventDefault()
  if(!e.repeat)activeAtlas?closeAtlas():openAtlas()
  return true
 }
 if(!activeAtlas)return false
 if(e.key==='Escape'){e.preventDefault();closeAtlas()}
 return true
}
export function atlasCanvas(host:Element,pins:Pins,edit:boolean,choose:(i:number)=>void):AtlasCanvas{
 const svg=document.createElementNS(svgNS,'svg')
 host.append(svg);svg.setAttribute('class','atlasCanvas');svg.setAttribute('tabindex','0')
 svg.setAttribute('aria-label',t('Slide map. Use arrows to pan and + or − to zoom.','Mapa de diapositivas. Usa las flechas para mover y + o − para ampliar.'))
 let mirror:((view:View)=>void)|undefined
 const cards=new Map<number,PinCard>(),hands=new Map<number,Point>()
 interface Grab{i:number;start:DOMPoint;px:number;py:number;x:number;y:number;moved:boolean}
 let view:View={x:0,y:0,w:1200},grab:Grab|null=null,animation=0,selected=-1
 function paint(next:View=view,silent=false){
  view=next
  const {x,y,w}=view,h=w*9/16
  svg.setAttribute('viewBox',[x-w/2,y-h/2,w,h].join(' '))
  const alive=new Set<number>()
  pins.forEach((p,i)=>{
   if(!p||Math.abs(p.x-x)>w/2+145||Math.abs(p.y-y)>h/2+104)return
   alive.add(i)
   let card=cards.get(i)
   if(!card){
    const node=document.createElementNS(svgNS,'g');node.dataset.pin=String(i)
    node.setAttribute('role','button');node.setAttribute('tabindex','0')
    function mark<K extends keyof SVGElementTagNameMap>(tag:K,attrs:object):SVGElementTagNameMap[K]{
     const n=document.createElementNS(svgNS,tag)
     setAttributes(n,attrs)
     node.append(n);return n
    }
    mark('rect',{x:-124,y:-72,width:248,height:170,rx:7,fill:'#263e52',stroke:'#546d7c','stroke-width':2})
    const body=mark('g',{'pointer-events':'none'})
    const label=mark('text',{x:-113,y:88,fill:'#fff6e4','font-size':13,'font-family':'system-ui','font-weight':600})
    node.onkeydown=e=>{
     if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();choose(i);return}
     if(edit&&e.key.startsWith('Arrow')){
      e.preventDefault();e.stopPropagation()
      move(i,p.x+(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*10,p.y+(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*10)
     }
    }
    card={node,label,art:body};cards.set(i,card);svg.append(node)
   }
   if(card.art.firstChild&&(w>=4200)!==(card.art.firstElementChild?.localName==='rect'))card.art.replaceChildren()
   if(w<4200&&!card.art.firstChild){
    const slide=composed(deck.slides[i])
    const thumb=scene({...slide,items:slide.items.map(o=>o.step?{...o,hidden:true}:o)})
    setAttributes(thumb,{x:-120,y:-68,width:240,height:135,overflow:'hidden','aria-hidden':true})
    thumb.querySelectorAll('[data-index]').forEach(node=>node.removeAttribute('data-index'))
    thumb.style.width="240px";thumb.style.height="135px";card.art.append(thumb)
   }else if(w>=4200&&!card.art.firstChild){
    const rect=document.createElementNS(svgNS,'rect')
    setAttributes(rect,{x:-120,y:-68,width:240,height:135,fill:deck.slides[i].bg})
    card.art.append(rect)
   }
   card.node.setAttribute('transform','translate('+p.x+' '+p.y+')')
   card.node.setAttribute('aria-label',(i+1)+' · '+p.title)
   card.node.classList.toggle('currentPin',selected===i)
   card.label.textContent=(i+1)+'   '+(p.title.length>24?p.title.slice(0,23)+'…':p.title)
   if(card.label.getComputedTextLength()>225)card.label.setAttribute('textLength','225')
   else card.label.removeAttribute('textLength')
  })
  for(const [i,card] of cards)if(!alive.has(i)){card.node.remove();cards.delete(i)}
  if(!silent)mirror?.(view)
 }
 function move(i:number,x:number,y:number){
  const clamp=(v:number)=>Math.max(-1e6,Math.min(1e6,Math.round(v)))
  Object.assign(pins[i]!,{x:clamp(x),y:clamp(y)});paint()
 }
 function fit(){
  stop()
  const list=pins.filter(p=>!!p)
  if(!list.length)return paint({x:0,y:0,w:1200})
  const xs=list.map(p=>p.x),ys=list.map(p=>p.y)
  const l=Math.min(...xs),r=Math.max(...xs),top=Math.min(...ys),b=Math.max(...ys)
  paint({x:(l+r)/2,y:(top+b)/2+13,w:Math.max(450,r-l+330,(b-top+236)*16/9)})
 }
 function stop(){cancelAnimationFrame(animation)}
 function fly(i:number,done?:()=>void){
  stop()
  const p=pins[i]!,from=view,to={x:p.x,y:p.y,w:done?240:560}
  const start=performance.now()
  function tick(now:number){
   const k=reducedMotion()?1:Math.min(1,(now-start)/460)
   const f=k*k*(3-2*k)
   paint({x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f,w:from.w+(to.w-from.w)*f})
   if(k<1)animation=requestAnimationFrame(tick)
   else done?.()
  }
  animation=requestAnimationFrame(tick)
 }
 function point(e:MouseEvent){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM()!.inverse())}
 function zoom(factor:number,p:{x:number;y:number}=view){
  stop()
  const w=Math.min(4e6,Math.max(100,view.w*factor))
  paint({x:p.x+(view.x-p.x)*w/view.w,y:p.y+(view.y-p.y)*w/view.w,w})
 }
 svg.onwheel=e=>{e.preventDefault();zoom(Math.exp(Math.max(-.4,Math.min(.4,e.deltaY*.002))),point(e))}
 svg.onpointerdown=e=>{
  if(e.button!==0)return
  stop()
  const i=Number((e.target as Element).closest<SVGElement>('[data-pin]')?.dataset.pin)
  const p=point(e)
  hands.set(e.pointerId,[e.clientX,e.clientY])
  svg.setPointerCapture(e.pointerId)
  grab={i,start:p,px:pins[i]?.x??0,py:pins[i]?.y??0,x:e.clientX,y:e.clientY,moved:hands.size>1}
 }
 function distance(){
  const [a,b]=hands.values()
  return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))
 }
 svg.onpointermove=e=>{
  if(!grab||!hands.has(e.pointerId))return
  const before=hands.size===2?distance():0
  hands.set(e.pointerId,[e.clientX,e.clientY])
  if(before){zoom(before/distance());return}
  if(Math.hypot(e.clientX-grab.x,e.clientY-grab.y)>4)grab.moved=true
  if(!grab.moved)return
  const p=point(e),dx=p.x-grab.start.x,dy=p.y-grab.start.y
  if(edit&&pins[grab.i])move(grab.i,grab.px+dx,grab.py+dy)
  else paint({...view,x:view.x-dx,y:view.y-dy})
 }
 svg.onpointercancel=svg.onpointerup=(e:PointerEvent)=>{
  hands.delete(e.pointerId)
  if(grab&&!grab.moved&&pins[grab.i]&&e.type==='pointerup')choose(grab.i)
  grab=null
 }
 svg.onkeydown=e=>{
  const d=({ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]} as Partial<Record<string,Point>>)[e.key]
  if(d){stop();paint({...view,x:view.x+d[0]*view.w/10,y:view.y+d[1]*view.w/10})}
  else if(e.key==='+'||e.key==='=')zoom(.75)
  else if(e.key==='-')zoom(1.333)
  else if(e.key==='Home')fit()
  else return
  e.preventDefault();e.stopPropagation()
 }
 fit()
 return {paint,fit,fly,zoom,stop,sync(fn){mirror=fn},select(i){selected=i;paint()},center(){return {...view}}}
}
export function openAtlas(){
 if(activeAtlas)return
 const pins=deck.slides.map(s=>s.pin)
 if(!pins.some(Boolean))return
 const panels:{pane:HTMLElement;canvas:AtlasCanvas;picker:HTMLSelectElement}[]=[],focus=document.activeElement as HTMLElement|null
 function navigate(i:number){
  panels[0].canvas.fly(i,()=>{
   closeAtlas()
   if(i!==playing)visit(i)
  })
 }
 function mount(host:Element){
  const pane=make(host,'div');pane.className='atlasPane'
  const bar=make(pane,'div');bar.className='atlasBar'
  const picker=make(bar,'select');picker.ariaLabel=t('Destination','Destino')
  make(picker,'option',t('Choose a slide','Elige una diapositiva')).value=''
  pins.forEach((p,i)=>{if(p)make(picker,'option',(i+1)+' · '+p.title).value=String(i)})
  picker.onchange=()=>{if(picker.value!=='')navigate(+picker.value);picker.value=''}
  const canvas=atlasCanvas(pane,pins,false,navigate)
  canvas.select(playing)
  button(bar,'−',()=>canvas.zoom(1.4)).ariaLabel=t('Zoom out','Alejar')
  button(bar,'+',()=>canvas.zoom(.7)).ariaLabel=t('Zoom in','Acercar')
  button(bar,t('Fit','Ajustar'),canvas.fit)
  button(bar,'✕',closeAtlas).ariaLabel=t('Close map','Cerrar mapa')
  pane.onkeydown=e=>{if(e.key==='Escape'||e.key.toLowerCase()==='m'){e.preventDefault();if(!e.repeat)closeAtlas()}e.stopPropagation()}
  panels.push({pane,canvas,picker})
 }
 mount(show)
 if(audience&&!audience.closed){
  const doc=audience.document
  if(!doc.getElementById('atlasStyle')){
   const style=doc.createElement('style');style.id='atlasStyle'
   style.textContent=[...document.querySelectorAll('style')].map(s=>s.textContent??'').find(s=>s.includes('/* Atlas */'))?.split('/* Atlas */').pop()??''
   doc.head.append(style)
  }
  mount(doc.body)
  panels.forEach(({canvas},i)=>canvas.sync(view=>panels[1-i].canvas.paint(view,true)))
 }
 const hidden=([...show.children] as HTMLElement[]).filter(n=>!n.classList.contains('atlasPane'))
 hidden.forEach(n=>n.inert=true)
 activeAtlas={close(){
  for(const {pane,canvas} of panels){canvas.stop();pane.remove()}
  hidden.forEach(n=>n.inert=false)
  focus?.focus()
 }}
 panels[0].picker.focus()
}
