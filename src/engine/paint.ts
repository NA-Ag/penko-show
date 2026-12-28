import {context,loadImage} from './dom'
import {t} from './language'
import type {Item,PaintLayer} from './types'

export type Surface=Omit<PaintLayer,'data'>&{surface:HTMLCanvasElement}
export type Bounds=[x:number,y:number,w:number,h:number]

export function floodPaint(frame:ImageData,x:number,y:number,hex:string,alpha:number){
 const {width:w,height:h,data}=frame
 const pixels=new Uint32Array(data.buffer),start=y*w+x,target=pixels[start]
 const ink=new Uint8Array([parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5),16),Math.round(alpha*255)])
 const color=new Uint32Array(ink.buffer)[0]
 if(target===color)return false
 const stack=new Uint32Array(w*h)
 let n=0
 function visit(i:number){if(pixels[i]===target){pixels[i]=color;stack[n++]=i}}
 visit(start)
 while(n){
  const p=stack[--n]
  if(p%w)visit(p-1)
  if(p%w<w-1)visit(p+1)
  if(p>=w)visit(p-w)
  if(p<w*(h-1))visit(p+w)
 }
 return true
}
export function paintBounds({width:w,height:h,data}:ImageData):Bounds|null{
 let l=w,r=-1,top=h,bottom=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]){
  l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);bottom=y
 }
 return r<0?null:[l,top,r-l+1,bottom-top+1]
}
// History shares untouched canvases. Pixel edits always start on a new surface.
export function paintSurface(w:number,h:number,source?:CanvasImageSource){
 const c=document.createElement('canvas');c.width=w;c.height=h
 if(source)context(c).drawImage(source,0,0,w,h)
 return c
}
export function paintComposite(target:HTMLCanvasElement,layers:Surface[]){
 const g=context(target)
 g.clearRect(0,0,target.width,target.height)
 for(const l of layers)if(!l.hidden){g.globalAlpha=l.alpha/100;g.drawImage(l.surface,0,0)}
 g.globalAlpha=1
}
export function paintCrop(source:HTMLCanvasElement,[x,y,w,h]:Bounds){
 const out=paintSurface(w,h)
 context(out).drawImage(source,x,y,w,h,0,0,w,h)
 return out
}
export async function paintStack(original:Item|undefined,image:CanvasImageSource|undefined,w:number,h:number){
 const blank=(name:string,base?:CanvasImageSource):Surface=>({name,locked:!!base,hidden:false,alpha:100,surface:paintSurface(w,h,base)})
 if(original?.paintLayers){
  const rows:Surface[]=[]
  for(const {data,...props} of original.paintLayers){
   const img=await loadImage(data)
   if(img.naturalWidth!==w||img.naturalHeight!==h)throw Error()
   rows.push({...props,surface:paintSurface(w,h,img)})
  }
  return rows
 }
 const first=blank(t('Marks','Trazos'))
 return original?[blank(t('Original','Original'),image),first]:[first]
}
