// Relative luminance for opaque solid fills. Unknown backgrounds need visual review.
import {context,loadImage} from './dom'
import {t} from './language'
import {fitSize} from './measure'
import {paintSurface} from './paint'
import type {Item,Slide} from './types'

export interface Issue{i:number;label:string;fix:(()=>unknown)|null|undefined}
type Place=(a:Item,x:number,y:number,w:number,h:number,align?:string)=>void

export function inkContrast(a:string,b:string){
 function lum(hex:string){
  const [r,g,b]=hex.slice(1).match(/../g)!.map(part=>{
   const v=parseInt(part,16)/255
   return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
  })
  return .2126*r+.7152*g+.0722*b
 }
 const x=lum(a)+.05,y=lum(b)+.05
 return Math.max(x,y)/Math.min(x,y)
}
export function readableInk(bg:string){return inkContrast(bg,'#ffffff')>=inkContrast(bg,'#000000')?'#ffffff':'#000000'}
export function solidBehind(s:Slide,i:number){
 const a=s.items[i]
 if(a.angle||a.gradient||(a.opacity??100)<100)return
 if(a.nodeFill)return a.nodeFill
 for(const b of s.items.slice(0,i).reverse()){
  if(b.hidden||b.x>=a.x+a.w||b.x+b.w<=a.x||b.y>=a.y+a.h||b.y+b.h<=a.y)continue
  if(b.kind==='rect'&&!b.angle&&!b.gradient&&!((b.opacity??100)<100)&&b.x<=a.x&&b.y<=a.y&&b.x+b.w>=a.x+a.w&&b.y+b.h>=a.y+a.h)return b.color
  return
 }
 if(!s.under?.length)return s.bg
}
export function slideReview(s:Slide){
 const issues:Issue[]=[]
 s.items.forEach((a,i)=>{
  if(a.hidden)return
  const report=(label:string,fix?:(()=>unknown)|null)=>issues.push({i,label,fix:a.locked?null:fix})
  if(a.x<0||a.y<0||a.x+a.w>1201||a.y+a.h>676)report(t('Beyond slide edge','Fuera del borde'))
  if(a.kind!=='text'||!a.text.trim())return
  const actual=fitSize(a.nodeFill?{...a,w:a.w*.88,h:a.h*.82}:a)
  if(actual<18)report(t('Small text','Texto pequeño')+' · '+actual.toFixed(1)+' px')
  if(actual<a.size*.88)report(t('Auto-shrunk','Reducido automáticamente')+' · '+a.size.toFixed(0)+' → '+actual.toFixed(0)+' px',actual>=1?()=>a.size=Math.floor(actual):null)
  const bg=solidBehind(s,i)
  if(!bg){report(t('Check contrast visually','Revisar contraste a simple vista'));return}
  const ratio=inkContrast(bg,a.color)
  if(ratio<(actual>=24||a.bold&&actual>=19?3:4.5))report(t('Low contrast','Contraste bajo')+' · '+ratio.toFixed(2)+':1',()=>a.color=readableInk(bg))
 })
 return issues
}
export function autoArrange(s:Slide,kind:string){
 const objects=s.items.filter(a=>!a.hidden&&!a.locked&&!a.group&&!a.nodeFill&&!a.angle&&!a.drive&&!a.drop&&!a.path&&!a.frames&&['image','text','art','model','chart','table'].includes(a.kind))
 if(!objects.length||objects.length>16)return false
 const place:Place=(a,x,y,w,h,align='left')=>{
  if(a.kind==='text')Object.assign(a,{x,y,w,h,align})
  else{
   const scale=Math.min(w/a.w,h/a.h)
   Object.assign(a,{x:x+(w-a.w*scale)/2,y:y+(h-a.h*scale)/2,w:a.w*scale,h:a.h*scale})
  }
 }
 const stack=(list:Item[],x:number,y:number,w:number,h:number,align:string)=>{
  const height=h/list.length
  list.forEach((a,i)=>place(a,x,y+i*height,w,height*.9,align))
 }
 if(kind==='grid'){
  const cols=Math.ceil(Math.sqrt(objects.length)),w=1104/cols,h=579/Math.ceil(objects.length/cols)
  objects.forEach((a,i)=>place(a,58+(i%cols)*w,55+Math.floor(i/cols)*h,w-20,h-16,'center'))
 }else{
  const text=objects.filter(a=>a.kind==='text'),pictures=objects.filter(a=>a.kind!=='text')
  if(!text.length||!pictures.length){
   stack(objects,80,65,1040,545,kind==='right'?'center':'left')
  }else{
   stack(text,kind==='right'?630:60,72,510,531,'left')
   stack(pictures,kind==='right'?45:615,42,540,591,'center')
  }
 }
 return true
}
export async function imageInks(source:string){
 const c=paintSurface(60,60,await loadImage(source)),data=context(c).getImageData(0,0,60,60).data
 const bins=new Map<number,number[]>()
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]<180)continue
  const key=(data[i]>>5)*64+(data[i+1]>>5)*8+(data[i+2]>>5)
  const bin=bins.get(key)||[0,0,0,0]
  for(let k=0;k<3;k++)bin[k]+=data[i+k]
  bin[3]++;bins.set(key,bin)
 }
 const picked:number[][]=[]
 for(const row of [...bins.values()].sort((a,b)=>b[3]-a[3])){
  const rgb=row.slice(0,3).map(c=>Math.round(c/row[3]))
  if(picked.every(prev=>Math.hypot(...prev.map((c,i)=>c-rgb[i]))>60))picked.push(rgb)
  if(picked.length===7)break
 }
 return picked.map(rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''))
}
// Flood from the border only. Preserve matching colours enclosed by the subject.
export function removeEdgeColour(ctx:CanvasRenderingContext2D,tolerance:number){
 const {width:w,height:h}=ctx.canvas
 const image=ctx.getImageData(0,0,w,h),d=image.data
 const corners=[0,w-1,w*(h-1),w*h-1].map(i=>d.slice(i*4,i*4+3))
 const diff=(p:Uint8ClampedArray,q:Uint8ClampedArray)=>Math.max(...[...p].map((v,i)=>Math.abs(v-q[i])))
 const score=(p:Uint8ClampedArray)=>corners.filter(q=>diff(p,q)<=tolerance).length
 const [r,g,b]=corners.sort((a,b)=>score(b)-score(a))[0]
 const stack=new Uint32Array(w*h)
 let n=0
 function push(i:number){
  const k=i*4
  if(!d[k+3]||Math.max(Math.abs(d[k]-r),Math.abs(d[k+1]-g),Math.abs(d[k+2]-b))>tolerance)return
  d[k+3]=0;stack[n++]=i
 }
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}
 for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(n){
  const i=stack[--n]
  if(i%w)push(i-1)
  if(i%w<w-1)push(i+1)
  if(i>=w)push(i-w)
  if(i<w*(h-1))push(i+w)
 }
 ctx.putImageData(image,0,0)
}
