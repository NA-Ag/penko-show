// Stable slide-local keys survive stacking changes. Never use display indices as saved targets.
import {audience} from './session'
import {actionTargets} from './model'
import {entrance} from './steps'
import type {Item,Slide} from './types'

export function keyFor(s:Pick<Slide,'items'>,o:Item):number{
 if(!o.layerKey){
  let n=1
  while(s.items.some(x=>x.layerKey===n))n++
  o.layerKey=n
 }
 return o.layerKey
}
export function copyActions(s:Pick<Slide,'items'>,copies:Item[]){
 const temp={items:[...s.items,...copies]},map=new Map<number,number>()
 for(const c of copies)if(c.layerKey){
  const old=c.layerKey;delete c.layerKey
  map.set(old,keyFor(temp,c))
 }
 for(const c of copies)if(c.incoming)c.incoming=c.incoming.map(e=>({...e,from:map.get(e.from)??e.from}))
 for(const c of copies)if(c.drop)c.drop.key=map.get(c.drop.key)??c.drop.key
 for(const c of copies)if(c.flow)c.flow.keys=c.flow.keys.map(k=>k==null?null:map.get(k)??null)
 for(const c of copies)if(c.trigger)c.trigger.keys=c.trigger.keys.map(k=>map.get(k)??k)
}
export function pruneActions<T extends Pick<Slide,'items'>>(s:T){
 const keys=new Set(s.items.map(o=>o.layerKey))
 for(const o of s.items)if(o.incoming)o.incoming=o.incoming.filter(e=>keys.has(e.from))
 for(const o of s.items)if(o.drop&&o.drop.key>0&&!keys.has(o.drop.key))o.drop={...o.drop,key:-1}
 for(const o of s.items)if(o.flow)o.flow={...o.flow,keys:o.flow.keys.map(k=>k!=null&&keys.has(k)?k:null)}
 for(const o of s.items)if(o.trigger){
  o.trigger.keys=o.trigger.keys.filter(k=>keys.has(k))
  if(!o.trigger.keys.length&&o.trigger.mode!=='reset')delete o.trigger
 }
 return s
}
export function bindActions(svg:SVGSVGElement,s:Slide){
 if(!s.items.some(o=>o.trigger))return
 const roots=[svg]
 if(audience&&!audience.closed)roots.push(audience.document.querySelector('svg')!)
 const {all,off,solo,wired}=actionTargets(s),initial=new Set(off)
 const nodes=roots.map(root=>Array.from(root.querySelectorAll<SVGElement>('[data-index]')))
 function paint(){
  s.items.forEach((a,i)=>{
   for(const list of nodes){
    const g=list[i]
    if(all.has(a.layerKey)&&!wired.has(a.layerKey)&&!a.hidden){
     const was=g.style.display==='none'
     g.style.display=off.has(a.layerKey)?'none':''
     if(was&&!off.has(a.layerKey)&&!g.hasAttribute('visibility'))entrance(g,a)
    }
    if(a.trigger&&['toggle','solo'].includes(a.trigger.mode)){
     const pressed=a.trigger.keys.every(k=>!off.has(k))
     g.setAttribute('aria-pressed',String(pressed))
     if(a.kind==='text')g.style.textDecoration=pressed?'underline':''
    }
   }
  })
 }
 s.items.forEach((a,i)=>{
  const r=a.trigger
  if(!r||a.hidden)return
  const activate=(e:Event)=>{
   e.preventDefault();e.stopPropagation()
   if(r.mode==='reset'){off.clear();for(const k of initial)off.add(k)}
   else{
    if(r.mode==='solo')for(const k of solo)off.add(k)
    const hide=r.mode==='hide'||r.mode==='toggle'&&r.keys.every(k=>!off.has(k))
    for(const k of r.keys)hide?off.add(k):off.delete(k)
   }
   paint()
  }
  for(const list of nodes){
   const g=list[i]
   g.setAttribute('tabindex','0');g.setAttribute('role','button')
   g.setAttribute('aria-label',r.name)
   g.style.cursor='pointer'
   g.onclick=activate
   g.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')activate(e)}
  }
 })
 paint()
}
