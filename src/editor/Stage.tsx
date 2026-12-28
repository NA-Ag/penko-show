import {useLayoutEffect,useRef,type PointerEvent} from 'react'
import {setAttributes,svgNS} from '../engine/dom'
import {t} from '../engine/language'
import {fitText} from '../engine/measure'
import {bounds,resizeFrom,resizeFromCorner} from '../engine/model'
import type {Item} from '../engine/types'
import {openData} from './dialogs/Data'
import {blocked,current,drawing,editor,item,moveSet,pick,preview,record,refresh,render,selection,set,usePreview} from './store'
import {useTyping} from './typing'
import {queueRecovery} from './recovery'
import {Drawing} from './ui'

interface Drag{id:number;x:number;y:number;list:Item[];originals:Item[];resize:boolean;grip:string;started:boolean}

/** The text of an object, written where it stands. */
function Writer({a}:{a:Item}){
 const ref=useRef<HTMLTextAreaElement>(null),typing=useTyping(value=>{a.text=value}),fit=fitText(a).size
 useLayoutEffect(()=>{ref.current!.focus({preventScroll:true});ref.current!.select()},[])
 return <textarea ref={ref} className="writer" aria-label={t('Text','Texto')} value={a.text} spellCheck {...typing} wrap={a.wrap?'soft':'off'}
  onBlur={()=>{typing.onBlur();set({writing:false})}} onPointerDown={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()}
  onKeyDown={e=>{
   e.stopPropagation()
   if(e.key==='Escape'||e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();e.currentTarget.blur()}
   const {selectionStart:at,value}=e.currentTarget,line=value.slice(value.lastIndexOf('\n',at-1)+1,at)
   // Lists go on by themselves, and an empty point ends them.
   if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&line.startsWith('• ')){
    e.preventDefault()
    const input=e.currentTarget
    if(line==='• ')input.setRangeText('',at-2,at,'end');else input.setRangeText('\n• ',at,input.selectionEnd,'end')
    typing.onChange({target:input})
   }
  }}
  style={{left:a.x/12+'%',top:a.y/6.75+'%',width:a.w/12+'%',height:a.h/6.75+'%',color:a.color,fontSize:'calc(var(--unit)*'+fit+')',fontFamily:'"'+(a.font||'Arial')+'",sans-serif',fontWeight:a.bold?'bold':'normal',fontStyle:a.italic?'italic':'normal',textDecoration:a.underline?'underline':'none',textAlign:(a.align||'left') as 'left',transform:a.angle?'rotate('+a.angle+'deg)':undefined}}/>
}

function drawRulers(svg:SVGSVGElement){
 const {grid,rulers}=editor
 if(!grid&&!rulers)return
 const group=document.createElementNS(svgNS,'g')
 group.setAttribute('pointer-events','none');group.classList.add('guides');svg.append(group)
 function mark(tag:string,attrs:object,text=''){
  const el=document.createElementNS(svgNS,tag)
  setAttributes(el,attrs);el.textContent=text;group.append(el)
 }
 if(grid){
  let d=''
  for(let x=grid;x<1200;x+=grid)d+='M'+x+' 0v675'
  for(let y=grid;y<675;y+=grid)d+='M0 '+y+'h1200'
  mark('path',{d,stroke:'#828a91','stroke-width':1.2,opacity:.6})
 }
 if(rulers){
  mark('path',{d:'M0 675V0H1200',stroke:'#fffafa','stroke-width':47,fill:'none',opacity:.92})
  for(let v=25;v<1200;v+=25){
   const length=v%100?7:16
   mark('path',{d:'M'+v+' 0v'+length+(v<675?'M0 '+v+'h'+length:''),stroke:'#462c29','stroke-width':1.5})
   if(v%100===0){
    mark('text',{x:v+4,y:18,'font-size':16,fill:'#462c29'},String(v))
    if(v<675)mark('text',{transform:'translate(17 '+(v+4)+') rotate(90)','font-size':16,fill:'#462c29'},String(v))
   }
  }
 }
}
function finish(svg:SVGSVGElement){
 for(const g of svg.querySelectorAll<SVGElement>('[data-index]'))if(blocked(current().items[Number(g.dataset.index)]))g.setAttribute('data-fixed','')
 drawRulers(svg)
 for(const [x1,y1,x2,y2] of editor.lines){
  const line=document.createElementNS(svgNS,'line')
  setAttributes(line,{x1,y1,x2,y2,stroke:'#da2171','stroke-width':2,'pointer-events':'none'})
  svg.append(line)
 }
 if(editor.writing)svg.querySelector<SVGElement>('[data-index="'+editor.index+'"]')?.setAttribute('visibility','hidden')
 const m=editor.marquee
 if(m){
  const area=document.createElementNS(svgNS,'rect')
  setAttributes(area,{x:m.x,y:m.y,width:m.w,height:m.h,fill:'#f5681822',stroke:'#f56818','stroke-width':2,'pointer-events':'none'});svg.append(area)
 }
}
/** The open slide. Objects are selected, moved and resized here. */
export function Stage(){
 usePreview()
 const drag=useRef<Drag|null>(null),area=useRef<{id:number;x:number;y:number}|null>(null)
 // Each press redraws the slide, so the browser does not always see two presses as a double click.
 const press=useRef({time:0,x:0,y:0,index:-1,twice:false})
 function down(e:PointerEvent<HTMLDivElement>){
  if(drag.current||e.button!==0)return
  if(editor.writing){(document.activeElement as HTMLElement|null)?.blur()}
  const target=e.target as Element,grip=target.getAttribute('data-grip')||'',resize=target.hasAttribute('data-resize')||!!grip
  if(!resize){
   const i=Number(target.closest<SVGElement>('[data-index]')?.dataset.index??-1)
   if(e.shiftKey||!selection().includes(current().items[i]))pick(i,e.shiftKey)
   else editor.index=i
  }
  if(item()&&editor.tab!=='home'&&editor.tab!=='desktopRecord')editor.tab='home'
  refresh()
  if(!item()){
   const box=e.currentTarget.getBoundingClientRect(),scale=1200/box.width
   e.currentTarget.setPointerCapture(e.pointerId);editor.dragging=true
   area.current={id:e.pointerId,x:(e.clientX-box.left)*scale,y:(e.clientY-box.top)*scale};return
  }
  const last=press.current
  press.current={time:e.timeStamp,x:e.clientX,y:e.clientY,index:editor.index,twice:!resize&&!e.shiftKey&&last.index===editor.index&&e.timeStamp-last.time<450&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<6}
  e.currentTarget.setPointerCapture(e.pointerId);editor.dragging=true
  drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,list:selection(),originals:selection().map(a=>({...a})),resize,grip,started:false}
 }
 function move(e:PointerEvent<HTMLDivElement>){
  const from=area.current
  if(from){
   if(from.id!==e.pointerId)return
   const box=e.currentTarget.getBoundingClientRect(),scale=1200/box.width,x=(e.clientX-box.left)*scale,y=(e.clientY-box.top)*scale
   editor.marquee={x:Math.min(x,from.x),y:Math.min(y,from.y),w:Math.abs(x-from.x),h:Math.abs(y-from.y)};preview()
   return
  }
  const state=drag.current,a=item()
  if(!state||!a||state.id!==e.pointerId)return
  const width=e.currentTarget.clientWidth,scale=1200/width
  const dx=Math.round((e.clientX-state.x)*scale),dy=Math.round((e.clientY-state.y)*scale)
  if(!state.started){
   if(Math.abs(dx)+Math.abs(dy)<3)return
   record();state.started=true
  }
  editor.lines=[]
  if(state.grip==='turn'){
   const box=e.currentTarget.getBoundingClientRect(),o=state.originals[0]
   const angle=Math.atan2((e.clientY-box.top)*scale-o.y-o.h/2,(e.clientX-box.left)*scale-o.x-o.w/2)*180/Math.PI+(o.y>46?90:-90)
   // Near a multiple of 15 degrees it stays there, unless Alt is held.
   const near=Math.round(angle/15)*15,turn=!e.altKey&&Math.abs(angle-near)<4?near:Math.round(angle)
   a.angle=((turn+180)%360+360)%360-180
  }else if(state.grip)Object.assign(a,resizeFrom(state.originals[0],state.grip,dx,dy,e.shiftKey||a.kind==='image'&&state.grip.length===2&&!e.altKey))
  else if(state.resize)Object.assign(a,resizeFromCorner(state.originals[0],dx,dy,e.shiftKey))
  else editor.lines=moveSet(state.list,state.originals,dx,dy,editor.snapping&&!e.altKey?width:0)
  queueRecovery();preview()
 }
 function end(){
  if(area.current){
   const m=editor.marquee
   area.current=null;editor.marquee=null;editor.dragging=false
   if(m&&m.w+m.h>8){
    editor.picked=current().items.filter(o=>{const b=bounds([o]);return !blocked(o)&&b.x>=m.x&&b.y>=m.y&&b.x+b.w<=m.x+m.w&&b.y+b.h<=m.y+m.h})
    editor.index=current().items.indexOf(editor.picked[0]);if(editor.picked.length)editor.tab='home'
   }
   render();return
  }
  const started=drag.current?.started
  drag.current=null;editor.dragging=false;editor.lines=[]
  if(started)render()
  else if(press.current.twice){press.current.twice=false;open()}
 }
 function open(){
  const a=item()
  if(!a)return
  if(a.kind==='chart'||a.kind==='table'||a.kind==='diagram')return openData(a.kind,a)
  if(a.kind==='text')set({writing:true});else set({tab:'home',panel:true})
 }
 return <div id="stage" onPointerDown={down} onPointerMove={move} onLostPointerCapture={end}>
  <Drawing slide={drawing()} selected={editor.index} extras={selection().filter(a=>a!==item())} after={finish}/>
  {editor.writing&&item()?.kind==='text'&&<Writer key={editor.page+':'+editor.index} a={item()!}/>}
 </div>
}
