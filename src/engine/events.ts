// Only the current playback owns these values. Never mutate a deck while presenting.
import {fitText} from './measure'
import {bindPiece,driveMotion} from './movement'
import {audience} from './session'
import type {Item,LiveItem,Point,Rule,RuleRow,Slide} from './types'

export function sessionValues(){
 const values=new Map<string,number>(),clocks=new Map<string,number>(),used=new WeakSet<object>()
 function get(name:string):number{
  if(clocks.has(name)){
   const seconds=Math.max(0,Math.ceil((clocks.get(name)!-performance.now())/1000))
   if(!seconds){clocks.delete(name);values.set(name,0)}
   return seconds
  }
  return values.get(name)??0
 }
 const read=(x:number|string)=>typeof x==='number'?x:get(x)
 function allowed(rule:Pick<Rule,'tests'>&Partial<Rule>){
  if(rule.once&&used.has(rule))return false
  const test=([name,op,value]:RuleRow)=>{
   const a=get(name),b=read(value)
   return ({'=':a===b,'<>':a!==b,'<':a<b,'>':a>b,'<=':a<=b,'>=':a>=b} as Record<string,boolean>)[op]
  }
  return !rule.tests.length||(rule.any?rule.tests.some(test):rule.tests.every(test))
 }
 function run(rule:Pick<Rule,'tests'|'updates'>&Partial<Rule>){
  if(!allowed(rule))return false
  for(const [name,op,value] of rule.updates){
   const v=read(value),before=get(name)
   clocks.delete(name)
   if(op==='timer')clocks.set(name,performance.now()+1000*Math.max(0,Math.min(86400,Math.round(v))))
   else{
    const result=op==='add'?before+v:op==='subtract'?before-v:v
    values.set(name,Math.min(1e9,Math.max(-1e9,Math.round(result*1e6)/1e6)))
   }
  }
  used.add(rule)
  return true
 }
 function format(text:string){return text.replace(/\[\[([A-Z]{1,24})\]\]/gi,(_,k:string)=>String(get(k.toUpperCase())))}
 return {get,allowed,run,format,clocks,positions:new WeakMap<Item,Point>()}
}
export let sessionState=sessionValues()
export function resetSession(){sessionState=sessionValues()}
export let eventClock:ReturnType<typeof setInterval>|undefined
export function stopEvents(){clearInterval(eventClock);eventClock=undefined}
export function bindEvents(svg:SVGSVGElement,s:Slide){
 stopEvents()
 const roots=[svg]
 if(audience&&!audience.closed)roots.push(audience.document.querySelector('svg')!)
 const refresh:(()=>void)[]=[]
 function paint(){
  for(const name of sessionState.clocks.keys())sessionState.get(name)
  for(const fn of refresh)fn()
  if(!sessionState.clocks.size)stopEvents()
  else if(!eventClock)eventClock=setInterval(paint,200)
 }
 s.items.forEach((a,i)=>{
  if(a.hidden||!a.rule&&!a.dynamic&&!a.drop&&!a.drive)return
  const nodes=roots.map(root=>root.querySelector<SVGGraphicsElement>('[data-index="'+i+'"]')!)
  if(a.dynamic){
   let previous:string|undefined
   refresh.push(()=>{
    const text=sessionState.format(a.text)
    if(text===previous)return
    previous=text
    const {lines,size:fit}=fitText({...a,text})
    for(const g of nodes)g.querySelectorAll('text').forEach((el,j)=>{
     el.textContent=lines[j]??'';el.setAttribute('font-size',String(fit));el.setAttribute('y',String(fit*(.91+j*1.14)))
    })
   })
  }
  if(a.drive)refresh.push(driveMotion(a,nodes))
  if(a.drop){refresh.push(bindPiece(a,nodes,s,paint));return}
  if(!a.rule)return
  const rule=a.rule,linked=a.jump!=null||a.trigger
  const activate=(e:KeyboardEvent|MouseEvent)=>{
   if('key' in e&&!['Enter',' '].includes(e.key))return
   const ok=!('repeat' in e&&e.repeat)&&sessionState.run(rule)
   if(!ok||!linked){e.preventDefault();e.stopImmediatePropagation()}
   if(ok)paint()
  }
  for(const g of nodes){
   if(!linked){g.setAttribute('role','button');g.setAttribute('tabindex','0')}
   g.setAttribute('aria-label',rule.name);g.style.cursor='pointer'
   g.addEventListener('click',activate,true)
   g.addEventListener('keydown',activate,true)
  }
  let previous:boolean|undefined
  refresh.push(()=>{
   const enabled=sessionState.allowed(rule)
   if(enabled===previous)return
   previous=enabled
   for(const g of nodes){
    g.setAttribute('aria-disabled',String(!enabled))
    g.style.opacity=enabled?'':'0.48'
    g.style.cursor=enabled?'pointer':'not-allowed'
   }
  })
 })
 paint()
 return paint
}
export function activityValue(a:LiveItem,n:number){
 const v=a.live
 if(v.type==='quiz')return Number(n===v.correct)
 if(v.type==='flip')return Number(n===0)
 if(v.type==='lab')return a.outputInput?n:v.base+v.rate*n
 if(v.type!=='script')return NaN
 return Number(v.rows[n][a.outputInput?0:1])
}
