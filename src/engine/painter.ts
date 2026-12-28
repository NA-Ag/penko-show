import {t} from './language'
import {textInk} from './model'
import {floodPaint,paintBounds,paintComposite,paintCrop,paintSurface,type Bounds,type Surface} from './paint'
import type {PaintLayer} from './types'

export type PaintMode='move'|'number'|'focus'|'brush'|'marker'|'erase'|'fill'|'pick'|'line'|'arrow'|'rect'|'oval'
interface State{rows:Surface[];selected:number}
interface Stroke{id:number;start:[number,number];frame:HTMLCanvasElement;before:State;path:Path2D;number:number;ctx:CanvasRenderingContext2D;last:[number,number];tick:number}
interface Pan{id:number;scroll:[number,number]}
export interface Painting{image:HTMLCanvasElement;bounds:Bounds;paintLayers?:PaintLayer[]}

const read=(surface:HTMLCanvasElement)=>surface.getContext('2d',{willReadFrequently:true})!
const pixels=(surface:HTMLCanvasElement)=>read(surface).getImageData(0,0,surface.width,surface.height)

/** Layers, tools and history of one painting. The screen draws its state and listens for changes. */
export class Painter{
 mode:PaintMode='brush'
 color='#c34a2d'
 size=12
 opacity=100
 solid=false
 number=1
 panning=false
 message=''
 selected:number
 readonly maxLayers:number
 private previous:PaintMode='brush'
 private active:Stroke|Pan|null=null
 private history:State[]=[]
 private undone:State[]=[]
 private limit:number
 private canvas:HTMLCanvasElement|null=null
 private listeners=new Set<()=>void>()
 private version=0

 constructor(public rows:Surface[],readonly w:number,readonly h:number,private onPhoto:boolean){
  this.selected=Math.max(0,rows.findLastIndex(r=>!r.hidden&&!r.locked))
  this.maxLayers=Math.min(8,Math.floor(16000000/(w*h)))
  this.limit=Math.max(2,Math.min(32,Math.floor(48000000/(4*w*h))))
  this.message=this.hint()
 }
 subscribe=(fn:()=>void)=>{this.listeners.add(fn);return()=>{this.listeners.delete(fn)}}
 getVersion=()=>this.version
 private notify(){this.version++;this.listeners.forEach(fn=>fn())}
 update(){
  if(this.canvas)paintComposite(this.canvas,this.rows)
  this.notify()
 }
 attach(canvas:HTMLCanvasElement){this.canvas=canvas;this.update();return()=>{if(this.active&&'tick' in this.active)cancelAnimationFrame(this.active.tick);this.active=null;this.canvas=null}}
 get busy(){return !!this.active}
 get canUndo(){return !!this.history.length}
 get canRedo(){return !!this.undone.length}
 get layer(){return this.rows[this.selected]}
 set(patch:Partial<Pick<Painter,'color'|'size'|'opacity'|'solid'|'number'|'message'>>){Object.assign(this,patch);this.notify()}

 private hint(){
  const {mode}=this
  return mode==='pick'?t('Sample the painted pixels or image.','Toma el color de la pintura o de la imagen.'):
   mode==='move'?t('Drag the selected layer. Parts outside the canvas are cropped.','Arrastra la capa elegida. Se recortan las partes fuera del lienzo.'):
   mode==='focus'?t('Drag a window to dim its surroundings on a new layer.','Arrastra una ventana para oscurecer el entorno en una capa nueva.'):
   this.onPhoto?t('Paint above the photo or unlock the original to change it.','Pinta sobre la foto o desbloquea el original para modificarlo.'):
   t('Only your marks become a movable image. The slide stays separate.','Solo tus trazos forman una imagen móvil. La diapositiva queda separada.')
 }
 choose(mode:PaintMode){
  if(this.active)return
  if(mode==='pick'&&this.mode!=='pick')this.previous=this.mode
  this.panning=false;this.mode=mode;this.message=this.hint();this.notify()
 }
 pickColor(color:string){
  this.color=color
  if(this.mode==='erase'||this.mode==='pick')this.choose('brush')
  this.notify()
 }
 togglePan(){if(!this.active){this.panning=!this.panning;this.notify()}}

 private state=():State=>({rows:this.rows,selected:this.selected})
 private restore({rows,selected}:State){this.rows=rows;this.selected=selected}
 private remember(before:State){
  this.history.push(before)
  if(this.history.length>this.limit)this.history.shift()
  this.undone.length=0;this.update()
 }
 private step(from:State[],to:State[]){
  const state=!this.active&&from.pop()
  if(!state)return
  to.push(this.state());this.restore(state);this.update()
 }
 undo(){this.step(this.history,this.undone)}
 redo(){this.step(this.undone,this.history)}
 private edit(fn:()=>void){
  if(this.active)return
  const before=this.state()
  this.rows=this.rows.slice();fn();this.remember(before)
 }
 /** Copies the pixels of the chosen layer before they change, since the history shares them. */
 private beginPixels(){
  const surface=paintSurface(this.w,this.h,this.layer.surface)
  this.rows=this.rows.slice();this.rows[this.selected]={...this.layer,surface}
  return read(surface)
 }
 editable(){
  if(!this.layer.hidden&&!this.layer.locked)return true
  this.set({message:t('Select a visible, unlocked layer or add a layer.','Selecciona una capa visible y desbloqueada o añade otra.')})
  return false
 }

 select(i:number){if(!this.active){this.selected=i;this.update()}}
 patch(props:Partial<Surface>,i=this.selected){this.edit(()=>{this.rows[i]={...this.rows[i],...props}})}
 previewAlpha(alpha:number){if(this.canvas)paintComposite(this.canvas,this.rows.map((l,i)=>i===this.selected?{...l,alpha}:l))}
 insert(copy:boolean){
  if(this.rows.length>=this.maxLayers)return
  this.edit(()=>{
   const next:Surface=copy?{...this.layer,hidden:false,locked:false,name:(this.layer.name+' +').slice(0,48)}:
    {name:t('Layer ','Capa ')+(this.rows.length+1),hidden:false,locked:false,alpha:100,surface:paintSurface(this.w,this.h)}
   this.rows.splice(++this.selected,0,next)
  })
 }
 move(step:number){this.edit(()=>{const [r]=this.rows.splice(this.selected,1);this.selected+=step;this.rows.splice(this.selected,0,r)})}
 merge(){
  this.edit(()=>{
   const surface=paintSurface(this.w,this.h),{selected,rows}=this
   paintComposite(surface,rows.slice(selected-1,selected+1))
   rows.splice(selected-1,2,{...rows[selected-1],alpha:100,surface});this.selected--
  })
 }
 remove(){this.edit(()=>{this.rows.splice(this.selected,1);this.selected=Math.max(0,this.selected-1)})}
 resize(factor:number){
  if(this.active||!this.editable())return
  const {w,h}=this,old=this.layer.surface,area=paintBounds(pixels(old))
  if(!area)return
  const [x,y,width,height]=area,scale=Math.min(factor,w/width,h/height)
  const dx=Math.max(1,Math.round(width*scale)),dy=Math.max(1,Math.round(height*scale))
  const left=Math.min(w-dx,Math.max(0,Math.round(x+(width-dx)/2)))
  const top=Math.min(h-dy,Math.max(0,Math.round(y+(height-dy)/2)))
  const surface=paintSurface(w,h)
  surface.getContext('2d')!.drawImage(old,x,y,width,height,left,top,dx,dy)
  this.edit(()=>{this.rows[this.selected]={...this.layer,surface}})
 }
 clear(){
  if(this.active||!this.editable())return
  const before=this.state()
  this.beginPixels().clearRect(0,0,this.w,this.h);this.remember(before)
 }
 /** Adds a picture as a new layer, ready to be moved. */
 place(img:HTMLImageElement){
  const {w,h}=this,surface=paintSurface(w,h),ratio=.4*Math.min(w/img.naturalWidth,h/img.naturalHeight)
  const dx=ratio*img.naturalWidth,dy=ratio*img.naturalHeight
  surface.getContext('2d')!.drawImage(img,(w-dx)/2,(h-dy)/2,dx,dy)
  this.edit(()=>{
   this.rows.push({surface,name:t('Sticker ','Pegatina ')+(this.rows.length+1),hidden:false,locked:false,alpha:100})
   this.selected=this.rows.length-1
  })
  this.choose('move')
 }
 /** The chosen layer without its transparent edges, or null when it is empty. */
 trimmedLayer(){
  const surface=paintSurface(this.w,this.h);paintComposite(surface,[this.layer])
  const area=paintBounds(pixels(surface))
  return area&&paintCrop(surface,area)
 }
 output(includeLayers:boolean):Painting|null{
  const {w,h,rows}=this,flat=paintSurface(w,h);paintComposite(flat,rows)
  let bounds=paintBounds(pixels(flat))
  if(!bounds){
   this.set({message:t('The canvas is empty. Draw something first.','El lienzo está vacío. Dibuja algo primero.')});return null
  }
  if(this.onPhoto)bounds=[0,0,w,h]
  else if(includeLayers){
   // Keep the pixels of hidden layers outside the visible drawing.
   for(const l of rows)if(l.hidden){
    const area=paintBounds(pixels(l.surface))
    if(!area)continue
    const [a,b,c,d]=area,[x,y,width,height]:Bounds=bounds,left=Math.min(a,x),top=Math.min(b,y)
    bounds=[left,top,Math.max(a+c,x+width)-left,Math.max(b+d,y+height)-top]
   }
  }
  const area=bounds
  const paintLayers=includeLayers?rows.map(({surface,...props})=>({...props,data:paintCrop(surface,area).toDataURL()})):undefined
  return {image:paintCrop(flat,area),bounds:area,paintLayers}
 }

 private point(e:PointerEvent):[number,number]{
  const {w,h}=this,r=this.canvas!.getBoundingClientRect()
  return [Math.max(0,Math.min(w-1,Math.floor((e.clientX-r.left)*w/r.width))),Math.max(0,Math.min(h-1,Math.floor((e.clientY-r.top)*h/r.height)))]
 }
 private paint(stroke:Stroke,x:number,y:number){
  const {ctx,frame,start:[sx,sy],path,number}=stroke,{mode,w,h,color}=this
  ctx.clearRect(0,0,w,h)
  if(mode==='move')ctx.drawImage(frame,x-sx,y-sy)
  else{
   ctx.drawImage(frame,0,0);ctx.save()
   ctx.fillStyle=ctx.strokeStyle=color
   ctx.globalAlpha=this.opacity/100*(mode==='marker'?.32:1)
   ctx.lineWidth=this.size*(mode==='marker'?3:1)
   ctx.lineJoin=ctx.lineCap='round'
   if(mode==='erase')ctx.globalCompositeOperation='destination-out'
   ctx.beginPath()
   if(mode==='focus'){
    ctx.globalAlpha*=.62;ctx.fillStyle='#0c1420';ctx.fillRect(0,0,w,h)
    ctx.clearRect(sx,sy,x-sx,y-sy)
   }else if(mode==='number'){
    const r=Math.max(14,this.size*2)
    ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
    ctx.fillStyle=textInk(color);ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='bold '+r+'px Arial';ctx.fillText(String(number),x,y+1)
   }else if(mode==='rect'||mode==='oval'){
    if(mode==='rect')ctx.rect(sx,sy,x-sx,y-sy)
    else ctx.ellipse((sx+x)/2,(sy+y)/2,Math.abs(x-sx)/2,Math.abs(y-sy)/2,0,0,2*Math.PI)
    if(this.solid)ctx.fill()
    else ctx.stroke()
   }else if(mode==='line'||mode==='arrow'){
    ctx.moveTo(sx,sy);ctx.lineTo(x,y)
    if(mode==='arrow'){
     const angle=Math.atan2(y-sy,x-sx),len=Math.min(Math.hypot(y-sy,x-sx)*.45,ctx.lineWidth*3+14)
     for(const side of [-.54,.54]){ctx.moveTo(x,y);ctx.lineTo(x-len*Math.cos(angle+side),y-len*Math.sin(angle+side))}
    }
    ctx.stroke()
   }else{path.lineTo(x,y);ctx.stroke(path)}
   ctx.restore()
  }
  if(this.canvas)paintComposite(this.canvas,this.rows)
 }
 down(e:PointerEvent,board:Element){
  const canvas=this.canvas
  if(!canvas||this.active||e.button!==0)return
  e.preventDefault()
  if(this.panning){
   canvas.setPointerCapture(e.pointerId)
   this.active={id:e.pointerId,scroll:[e.clientX+board.scrollLeft,e.clientY+board.scrollTop]};return
  }
  const [x,y]=this.point(e),{mode,w,h}=this
  if(mode==='pick'){
   const px=canvas.getContext('2d')!.getImageData(x,y,1,1).data
   if(px[3]){this.color='#'+Array.from(px.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('');this.choose(this.previous)}
   return
  }
  if(mode!=='focus'&&!this.editable())return
  if(mode==='focus'&&this.rows.length>=this.maxLayers)return this.set({message:t('Merge two layers first.','Combina dos capas primero.')})
  const before=this.state()
  if(mode==='focus'){
   this.rows=[...this.rows,{name:t('Spotlight','Foco'),hidden:false,alpha:100,locked:false,surface:paintSurface(w,h)}]
   this.selected=this.rows.length-1
  }
  const frame=this.layer.surface,ctx=this.beginPixels()
  if(mode==='fill'){
   const image=ctx.getImageData(0,0,w,h)
   if(floodPaint(image,x,y,this.color,this.opacity/100)){ctx.putImageData(image,0,0);this.remember(before)}
   else this.rows=before.rows
   return
  }
  canvas.setPointerCapture(e.pointerId)
  const stroke:Stroke={id:e.pointerId,start:[x,y],frame,before,path:new Path2D(),number:Math.min(99,Math.max(1,Math.round(this.number)||1)),ctx,last:[x,y],tick:0}
  this.active=stroke
  stroke.path.moveTo(x,y);this.paint(stroke,x+.01,y)
 }
 pointerMove(e:PointerEvent,board:Element){
  const active=this.active
  if(active?.id!==e.pointerId)return
  if('scroll' in active){board.scrollTo(active.scroll[0]-e.clientX,active.scroll[1]-e.clientY);return}
  // Keep every freehand sample, but repaint once per display frame.
  active.last=this.point(e);active.path.lineTo(...active.last)
  if(!active.tick)active.tick=requestAnimationFrame(()=>{active.tick=0;this.paint(active,...active.last)})
 }
 up(e:PointerEvent){
  const active=this.active
  if(active?.id!==e.pointerId)return
  if('scroll' in active){this.active=null;return}
  cancelAnimationFrame(active.tick);this.paint(active,...this.point(e))
  if(this.mode==='number')this.number=Math.min(99,active.number+1)
  this.active=null;this.remember(active.before)
 }
 cancel(e:PointerEvent){
  const active=this.active
  if(active?.id!==e.pointerId)return
  this.active=null
  if('scroll' in active)return
  cancelAnimationFrame(active.tick);this.restore(active.before);this.update()
 }
}
