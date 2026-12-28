import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {loadImage} from '../../engine/dom'
import {t} from '../../engine/language'
import {pack} from '../../engine/model'
import {paintSurface} from '../../engine/paint'
import {removeEdgeColour} from '../../engine/review'
import {deck} from '../../engine/session'
import type {Item} from '../../engine/types'
import {Cancel,failure,openSheet} from '../menu'
import {apply,current} from '../store'
import {Check,Range,Select} from '../ui'

export const openPhoto=(a:Item,replacement?:string)=>openSheet(t('Crop and effects','Recorte y efectos'),<PhotoEditor a={a} replacement={replacement}/>,'design')
export function replacePhoto(a:Item){
 const field=document.createElement('input')
 field.type='file';field.accept='image/jpeg,image/png,image/webp'
 field.onchange=()=>{
  const file=field.files?.[0]
  if(!file||!current().items.includes(a))return
  if(file.size>16000000||!field.accept.split(',').includes(file.type))return failure()
  openPhoto(a,URL.createObjectURL(file))
 }
 field.click()
}
const initial={zoom:100,left:50,top:50,light:100,contrast:100,saturation:100,tolerance:0,radius:0}
type Sliders=typeof initial
interface Edits extends Sliders{aspect:string;round:boolean}

function drawPhoto(canvas:HTMLCanvasElement,img:HTMLImageElement,limit:number,e:Edits){
 const w=img.naturalWidth,h=img.naturalHeight,ratio=e.aspect==='original'?w/h:Number(e.aspect)
 const sw=Math.min(w,h*ratio)*100/e.zoom,sh=sw/ratio,scale=Math.min(1,limit/Math.max(sw,sh)),x=(w-sw)*e.left/100,y=(h-sh)*e.top/100
 canvas.width=Math.max(1,Math.round(sw*scale));canvas.height=Math.max(1,Math.round(sh*scale))
 const ctx=canvas.getContext('2d')!,{width,height}=canvas
 let subject:HTMLCanvasElement|undefined
 if(e.tolerance){
  ctx.drawImage(img,x,y,sw,sh,0,0,width,height)
  removeEdgeColour(ctx,e.tolerance)
  subject=paintSurface(width,height,canvas)
  ctx.clearRect(0,0,width,height)
 }
 if(e.round){ctx.ellipse(width/2,height/2,width/2,height/2,0,0,Math.PI*2);ctx.clip()}
 else if(e.radius){ctx.roundRect(0,0,width,height,Math.min(width,height)*e.radius/100);ctx.clip()}
 ctx.filter='brightness('+e.light+'%) contrast('+e.contrast+'%) saturate('+e.saturation+'%)'
 if(subject)ctx.drawImage(subject,0,0)
 else ctx.drawImage(img,x,y,sw,sh,0,0,width,height)
}
function PhotoEditor({a,replacement}:{a:Item;replacement?:string}){
 const frame=String(a.w/a.h),start:Edits={...initial,aspect:replacement?frame:'original',round:false}
 const [img,setImg]=useState<HTMLImageElement>(),[edits,setEdits]=useState(start),preview=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  let open=true
  loadImage(replacement||a.text).then(image=>{if(open)setImg(image)},()=>{if(open)failure()}).finally(()=>{if(replacement)URL.revokeObjectURL(replacement)})
  return()=>{open=false}
 },[a,replacement])
 useLayoutEffect(()=>{if(img)drawPhoto(preview.current!,img,620,edits)},[img,edits])
 const warning=a.paintLayers&&<p>{t('Applying this edit replaces the paint layers with a single image.','Al aplicar este cambio se sustituyen las capas de pintura por una sola imagen.')}</p>
 if(!img)return <>{warning}<Cancel/></>
 const edit=(patch:Partial<Edits>)=>setEdits({...edits,...patch})
 const sliders:[keyof Sliders,string,number,number][]=[
  ['zoom',t('Zoom','Ampliación'),100,400],['left',t('Horizontal position','Posición horizontal'),0,100],['top',t('Vertical position','Posición vertical'),0,100],
  ['light',t('Brightness','Brillo'),20,180],['contrast',t('Contrast','Contraste'),20,180],['saturation',t('Saturation','Saturación'),0,200],
  ['tolerance',t('Remove solid background · tolerance (0 off)','Quitar fondo uniforme · tolerancia (0 desactiva)'),0,120],['radius',t('Rounded corners','Esquinas redondeadas'),0,50]
 ]
 const ratios:[string,string][]=[['original',t('Original ratio','Proporción original')],['1','1:1'],['1.7777777778','16:9'],['1.3333333333','4:3'],['0.75','3:4']]
 if(replacement)ratios.push([frame,t('Keep frame','Mantener marco')])
 function save(){
  const c=document.createElement('canvas');drawPhoto(c,img!,1920,edits)
  const text=c.toDataURL(),scale=Math.min(a.w/c.width,a.h/c.height),w=Math.max(1,c.width*scale),h=Math.max(1,c.height*scale)
  if(new Blob([pack(deck),text]).size>80000000)return failure()
  apply(()=>{
   delete a.lessonDrawing;delete a.paintLayers
   Object.assign(a,replacement?{text}:{text,x:a.x+(a.w-w)/2,y:a.y+(a.h-h)/2,w,h})
  })
 }
 return <>
  {warning}
  <canvas ref={preview}/>
  <Select label={t('Aspect ratio','Proporción')} disabled={!!replacement} options={ratios} value={edits.aspect} onChange={aspect=>edit({aspect})}/>
  {sliders.map(([key,label,min,max])=><label key={key}>{label}<Range min={min} max={max} value={edits[key]} onChange={v=>edit({[key]:v})}/></label>)}
  <Check label={t('Oval mask','Máscara ovalada')} checked={edits.round} onChange={round=>edit({round})}/>
  <button className="secondary" onClick={()=>setEdits(start)}>{t('Reset','Restablecer')}</button>
  <button onClick={save}>{t('Apply image edits','Aplicar cambios de imagen')}</button>
  <Cancel/>
 </>
}
