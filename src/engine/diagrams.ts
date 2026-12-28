import {t} from './language'
import {box,vectorBox} from './model'
import {readableInk} from './review'
import type {Item,Point,Slide} from './types'

export type Curve='line'|'quadratic'|'sine'|'cosine'

export function diagramPlan(kind:string,text:string,accent:string,reveal:boolean):Slide|undefined{
 const lines=text.split('\n').filter(v=>v.trim())
 if(lines.length<2||lines.length>16||lines.some(l=>l.length>90))return
 const s:Slide={items:[],bg:'#f6f4ee',notes:'',transition:'fade'}
 const n=lines.length,org=kind==='org',radial=kind==='map'||kind==='cycle'
 if(radial&&n>11)return
 const levels:number[]=[],parent:number[]=[],stack:number[]=[]
 lines.forEach((line,i)=>{
  const depth=org?Math.floor(line.match(/^\s*/)![0].replaceAll('\t','  ').length/2):0
  levels.push(depth);parent.push(depth?stack[depth-1]:-1)
  stack.length=depth;stack[depth]=i
 })
 if(org&&lines.some(l=>l.match(/^\s*/)![0].replaceAll('\t','  ').length%2))return
 if(org&&levels.some((l,i)=>l>4||i>0&&(!l||l>levels[i-1]+1)||!i&&l))return
 const max=Math.max(...levels)
 const columns=Math.min(4,n),count=Math.ceil(n/columns)
 const branches=lines.map((_,i)=>parent.flatMap((p,j)=>p===i?[j]:[]))
 const slots:number[]=[]
 let cursor=0
 function layoutBranch(i:number):number{
  const kids=branches[i]
  if(!kids.length)return slots[i]=cursor+++.5
  const xs=kids.map(layoutBranch)
  return slots[i]=(xs[0]+xs.at(-1)!)/2
 }
 if(org)layoutBranch(0)
 if(org&&cursor>8)return
 lines.forEach((l,i)=>{
  let x:number,y:number,w:number,h:number,prev=i-1
  if(org){
   x=52+1096*slots[i]/cursor;y=92+490*levels[i]/max
   w=Math.min(283,1040/cursor);h=Math.min(90,345/max);prev=parent[i]
  }else if(radial){
   const middle=kind==='map'&&!i
   const theta=(kind==='map'?(i-1)/(n-1):i/n)*2*Math.PI-Math.PI/2
   x=600+(middle?0:436*Math.cos(theta));y=337.5+(middle?0:242*Math.sin(theta))
   w=middle?270:n>7?168:215;h=middle?104:n>7?67:82
   prev=kind==='map'?(middle?-1:0):(i+n-1)%n
  }else{
   const row=Math.floor(i/columns),col=i%columns
   x=55+1090*((row%2?columns-col-1:col)+.5)/columns
   y=337.5+(row-(count-1)/2)*Math.min(182,540/count)
   w=Math.min(334,905/columns);h=Math.min(119,376/count)
  }
  const fill=i===0?'#172e40':i%2?accent:'#d6e7e4'
  const content=kind==='dates'?l.trim().replace(/\s*[|\t]\s*/,'\n'):l.trim()
  const a:Item={...box('text',x-w/2,y-h/2,w,h,readableInk(fill),content,31,true),align:'center',nodeFill:fill,layerKey:i+1}
  if(prev>=0)a.incoming=[{from:prev+1,arrow:!org&&kind!=='map',color:'#48606a',route:org?'elbow':'straight'}]
  if(reveal&&i)Object.assign(a,{step:true,order:i,effect:'rise'})
  s.items.push(a)
 })
 return s
}
export function curveSlide(kind:Curve,a:number,b:number,c:number,accent:string){
 const s:Slide={items:[],bg:'#fffaf0',notes:'',transition:'fade'}
 const funcs:Record<Curve,(x:number)=>number>={
  line:x=>a*x+b,
  quadratic:x=>a*x*x+b*x+c,
  sine:x=>a*Math.sin(b*x)+c,
  cosine:x=>a*Math.cos(b*x)+c
 }
 const formula={line:'ax + b',quadratic:'ax² + bx + c',sine:'a sin(bx) + c',cosine:'a cos(bx) + c'}
 const ink='#132f40'
 const put=(...args:Parameters<typeof box>)=>s.items.push(box(...args))
 const line=(p:Point,q:Point,col:string,stroke:number)=>s.items.push(vectorBox([p,q],false,col,stroke))
 put('text',53,108,370,115,ink,'y = '+formula[kind],56,true)
 put('text',58,264,358,220,ink,'a = '+a+'\nb = '+b+(kind==='line'?'':'\nc = '+c),41)
 if(['sine','cosine'].includes(kind))put('text',58,565,320,40,ink,t('x in radians','x en radianes'),23)
 const X=(x:number)=>830+46*x,Y=(y:number)=>337-46*y
 for(let i=-6;i<=6;i++){
  line([X(i),Y(6)],[X(i),Y(-6)],i?'#ccd4d3':ink,i?1:2)
  line([X(-6),Y(i)],[X(6),Y(i)],i?'#ccd4d3':ink,i?1:2)
  if(i%2===0&&i){
   put('text',X(i)-12,347,36,25,ink,String(i),17)
   put('text',795,Y(i)-9,30,25,ink,String(i),17)
  }
 }
 put('text',1120,315,40,45,ink,'x',24,true)
 put('text',821,16,38,38,ink,'y',24,true)
 // Clip each sampled segment at the bounds, without joining separate branches.
 let segment:Point[]=[]
 function finish(){
  if(segment.length>1)s.items.push({...vectorBox(segment,false,accent,5),duration:1700,effect:'trace'})
  segment=[]
 }
 for(let i=0;i<480;i++){
  const x=i/40-6,u=(i+1)/40-6,y=funcs[kind](x),v=funcs[kind](u)
  if(Math.min(y,v)>6||Math.max(y,v)<-6){finish();continue}
  const point=(x:number,y:number,u:number,v:number):Point=>{
   const bound=Math.min(6,Math.max(-6,y))
   return [X(y===bound?x:x+(u-x)*(bound-y)/(v-y)),Y(bound)]
  }
  if(!segment.length)segment.push(point(x,y,u,v))
  segment.push(point(u,v,x,y))
  if(Math.abs(v)>6)finish()
 }
 finish()
 return s
}
