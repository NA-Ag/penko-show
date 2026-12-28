import type {Item} from './types'

type Text=Pick<Item,'bold'|'size'|'w'|'h'|'text'|'font'|'italic'|'wrap'>
let measurement:CanvasRenderingContext2D|undefined
function measure({bold,size,font='Arial',italic}:Text){
 const ctx=measurement??=document.createElement('canvas').getContext('2d')!
 ctx.font=(italic?'italic ':'')+(bold?'bold ':'')+size+'px "'+font+'", sans-serif'
 return (s:string)=>ctx.measureText(s).width
}
/** Breaks lines at spaces so that they fit the width, at a size measured in units of the original one. */
function broken(text:string,width:number,measured:(s:string)=>number){
 return text.split('\n').flatMap(line=>{
  if(measured(line)<=width)return [line]
  const out:string[]=[]
  let row=''
  for(const word of line.split(' ')){
   const next=row?row+' '+word:word
   if(row&&measured(next)>width){out.push(row);row=word}else row=next
  }
  return [...out,row]
 })
}
/** The lines of a text object and the largest size, up to the requested one, at which they fit its box. */
export function fitText(a:Text):{lines:string[];size:number}{
 const measured=measure(a),{size,w,h}=a
 const fit=(lines:string[])=>Math.min(size,h/(lines.length*1.14),size*w/lines.reduce((m,l)=>Math.max(m,measured(l)),1))
 if(!a.wrap){const lines=a.text.split('\n');return {lines,size:fit(lines)}}
 let best={lines:a.text.split('\n'),size:0}
 for(let scale=1;scale>=.1;scale*=.94){
  const lines=broken(a.text,w/scale,measured),used=Math.min(size*scale,fit(lines))
  if(used>best.size)best={lines,size:used}
  if(used>=size*scale*.999)break
 }
 return best
}
export const fitSize=(a:Text)=>fitText(a).size
