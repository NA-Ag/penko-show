// Session state never becomes part of an editable slide or a static export.
import {activityValue,sessionState} from './events'
import {es,t} from './language'
import {box,scene,textInk} from './model'
import {physicsParts,playPhysics} from './physics'
import {audience} from './session'
import {entrance} from './steps'
import type {Activity,Item,Kind,LiveItem,Slide} from './types'

export let activityState=new WeakMap<Item,number>()
export function resetActivities(){activityState=new WeakMap()}
export function checkActivity(v:Activity){
 const text=(x:unknown)=>typeof x==='string'&&!!x.trim()&&x.length<=240
 if(!v||!text(v.title)||!['quiz','flip','lab','script','physics'].includes(v.type))throw Error()
 if(v.type==='physics'){
  if(!Number.isInteger(v.count)||v.count<1||v.count>12||![v.speed,v.gravity,v.bounce].every((x,i)=>Number.isFinite(x)&&x>=0&&x<=[500,1500,1][i]))throw Error()
  return
 }
 if(v.type==='script'){
  if(![v.start,v.step].every(x=>Number.isFinite(x)&&Math.abs(x)<=1000000)||!v.step)throw Error()
  if(v.source!==undefined&&(typeof v.source!=='string'||v.source.length>32767))throw Error()
  if(!Array.isArray(v.rows)||v.rows.length!==21||!v.rows.every(row=>Array.isArray(row)&&row.length===3&&row.every(x=>typeof x==='string'&&x.length<=240)&&row[1].trim()))throw Error()
  return
 }
 if(v.type==='lab'){
  if(![v.rate,v.base].every(x=>Number.isFinite(x)&&Math.abs(x)<=1e7))throw Error()
 }else if(!text(v.answer))throw Error()
 if(v.type==='quiz'&&(!Array.isArray(v.choices)||v.choices.length!==3||!v.choices.every(text)||new Set(v.choices.map(x=>x.trim().toLowerCase())).size!==3||![0,1,2].includes(v.correct)))throw Error()
}
export function activityParts(a:LiveItem){
 if(a.live.type==='physics')return physicsParts(a)
 const v=a.live,n=a.session??(['lab','script'].includes(v.type)?5:-1),list:Item[]=[]
 const {x,y,w,h,color}=a,fg='#182c40',pale='#eef2f5',white='#ffffff'
 function part(kind:Kind,l:number,top:number,width:number,height:number,c:string,value='',size=28,action?:number){
  const obj=box(kind,x+l*w/720,y+top*h/400,width*w/720,height*h/400,c,value,size*h/400,true)
  obj.align='center'
  if(action!=null)obj.action=action
  list.push(obj)
 }
 function label(top:number,height:number,value:string,size:number,c=fg){part('text',28,top,664,height,c,value,size)}
 function control(l:number,top:number,width:number,caption:string,key:number,bg:string){
  part('rect',l,top,width,64,bg,'',28,key)
  part('text',l+8,top+16,width-16,36,textInk(bg),caption,27,key)
 }
 part('rect',0,0,720,400,white)
 part('rect',0,0,720,10,color)
 label(35,65,v.title,38)
 if(v.type==='quiz'){
  v.choices.forEach((choice,i)=>control(24+228*i,140,216,choice,i,n===i?n===v.correct?'#156647':'#a73533':pale))
  label(247,40,n<0?t('Choose an answer','Elige una respuesta'):n===v.correct?t('Correct!','¡Correcto!'):t('Try again','Inténtalo de nuevo'),30)
  if(n===v.correct)label(306,72,v.answer,26)
 }else if(v.type==='flip'){
  label(143,120,n===0?v.answer:'?',n===0?36:78)
  control(155,300,410,n===0?t('Hide answer','Ocultar respuesta'):t('Reveal answer','Mostrar respuesta'),0,color)
 }else{
  if(v.type==='script'){
   const [input,result,caption]=v.rows[n]
   label(104,38,'A1 = '+input,26)
   label(148,64,result,54)
   label(214,35,caption,24)
  }else if(v.type==='lab'){
  const fmt=(value:number)=>value.toLocaleString(es?'es-MX':'en-US',{maximumFractionDigits:4})
  label(112,50,fmt(v.base)+' + ('+fmt(v.rate)+' × '+n+')',32)
  label(170,75,fmt(v.base+v.rate*n),62)
  }
  part('rect',44,260,632,10,pale)
  if(n)part('rect',44,260,632*n/20,10,color)
  control(44,300,130,'−',0,color)
  control(190,300,340,t('Reset','Restablecer'),1,pale)
  control(546,300,130,'+',2,color)
 }
 return list
}
export function bindActivities(svg:SVGSVGElement,s:Slide,refreshEvents:()=>void){
 s.items.forEach((a,i)=>{
  if(a.kind!=='live'||!a.live||a.hidden)return
  const item=a as LiveItem,flow=a.flow
  const groups=[svg.querySelector<SVGElement>('[data-index="'+i+'"]')]
  if(audience&&!audience.closed)groups.push(audience.document.querySelector<SVGElement>('[data-index="'+i+'"]'))
  if(a.live.type==='physics'){playPhysics(item,groups as SVGGraphicsElement[]);return}
  function update(target?:SVGElement,key?:number){
   const n=activityState.get(a)
   if(flow){
    const branch=flow.flags[n??5]
    for(const group of groups)if(group){
     const slide=group.ownerSVGElement!
     flow.keys.forEach((key,b)=>{
      if(key==null)return
      const idx=s.items.findIndex(o=>o.layerKey===key)
      if(idx<0||s.items[idx].hidden)return
      const el=slide.querySelector<SVGElement>('[data-index="'+idx+'"]')
      if(!el)return
      const was=el.style.display==='none'
      el.style.display=branch===b?'':'none'
      if(was&&branch===b)entrance(el,s.items[idx])
     })
    }
   }
   for(const group of groups){
    if(!group)continue
    if(n!=null){
     const copy=scene({bg:s.bg,items:[{...a,session:n}]}).querySelector('[data-index]')!
     group.replaceChildren(...copy.childNodes)
    }
    const buttons=new Map<number,SVGElement>()
    for(const el of group.querySelectorAll<SVGElement>('[data-action]')){
     const k=Number(el.dataset.action)
     if(!buttons.has(k)){buttons.set(k,el);continue}
     const b=buttons.get(k)!
     b.setAttribute('aria-label',el.textContent??'')
     // The transparent text overlay lets the single button receive all input.
     el.setAttribute('pointer-events','none')
     b.setAttribute('role','button');b.setAttribute('tabindex','0');b.style.cursor='pointer'
     const press=(e:Event)=>{
      e.stopPropagation()
      const count=n??5
      activityState.set(a,item.live.type==='quiz'?k:item.live.type==='flip'?n===0?-1:0:k===1?5:Math.max(0,Math.min(20,count+(k===0?-1:1))))
      if(a.outputVar){
       const value=activityValue(item,activityState.get(a)!)
       if(Number.isFinite(value)){
        sessionState.run({tests:[],updates:[[a.outputVar,'set',value]]})
        refreshEvents()
       }
      }
      update(group,k)
     }
     b.onclick=press
     b.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();press(e)}}
     if(group===target&&key===k)b.focus({preventScroll:true})
    }
   }
  }
  update()
 })
}
