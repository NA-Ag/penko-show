// Original artwork in a 24-unit coordinate system. Only catalogue IDs enter the file.
import {context} from './dom'
import {t} from './language'
import {mascotPixels} from './mascot'
import {solids} from './models'
import type {Item} from './types'

export const artList:[id:string,en:string,es:string,path?:string][]=[
 ['sun','Sun','Sol','M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1'],
 ['bulb','Idea','Idea','M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4M12 17v-6l-2-2m2 2 2-2'],
 ['leaf','Leaf','Hoja','M5 18Q0 5 21 3Q21 23 5 18ZM3 21l12-12M10 14v-4'],
 ['heart','Heart','Corazón','M12 21L4 13C-2 6 7 0 12 7C17 0 26 6 20 13Z'],
 ['target','Goal','Meta','M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l9-9m-4 0v4h4'],
 ['clock','Time','Tiempo','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2'],
 ['trend','Growth','Crecimiento','M2 19l7-8 4 4 9-11m-7 0h7v7'],
 ['speech','Discussion','Diálogo','M3 4h18v13H9l-6 5ZM7 9h10M7 13h6'],
 ['book','Book','Libro','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'],
 ['screen','Desktop','Escritorio','M2 4h20v13H2ZM12 17v4m-5 0h10'],
 ['secure','Shield','Escudo','M12 2l9 4q0 12-9 16Q3 18 3 6ZM8 12l3 3 5-6'],
 ['mail','Mail','Correo','M2 5h20v14H2ZM2 5l10 9L22 5'],
 ['map','Location','Ubicación','M12 22Q4 14 4 10a8 8 0 0 1 16 0q0 4-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
 ['team','Team','Equipo','M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21a7 7 0 0 1 14 0M17 5q6 3 0 7m1 3q4 2 4 6'],
 ['code','Code','Código','M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18'],
 ['globe','World','Mundo','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3 12 12 22Q21 12 12 2'],
 ['award','Award','Premio','M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 14l-2 8 7-3 7 3-2-8'],
 ['lab','Experiment','Experimento','M8 2h8M9 2v8L3 21h18l-6-11V2M7 14h10'],
 ['plane','Paper plane','Avión de papel','M2 10l20-8-7 20-5-8ZM10 14L22 2'],
 ['music','Music','Música','M9 17V5l12-3v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
 ['calendar','Calendar','Calendario','M3 5h18v16H3ZM3 10h18M7 2v6m10-6v6M7 15l3 3 6-5'],
 ['sales','Sales','Ventas','M3 3v18h18M7 17v-4m6 4V9m6 8V5'],
 ['filter','Filter','Filtro','M2 4h20l-8 9v6l-4 2v-8Z'],
 ['shop','Shop','Tienda','M3 11v10h18V11M2 11l3-8h14l3 8Q19 15 15 11Q12 15 9 11Q5 15 2 11ZM9 21v-5h6v5'],
 ['briefcase','Briefcase','Maletín','M2 7h20v13H2ZM8 7V3h8v4M2 11q10 6 20 0M12 13v3'],
 ['route','Route','Ruta','M3 20h14a4 4 0 0 0 0-8H7a4 4 0 0 1 0-8h13m-3-2 3 2-3 3'],
 ['waveform','Waveform','Onda sonora','M2 10v4m4-8v12m4-16v20m4-15v10m4-13v16m4-10v4'],
 ['camera','Camera','Cámara','M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
 ['battery','Battery','Batería','M2 6h17v12H2ZM22 10v4M6 10v4m4-4v4'],
 ['home','Home','Casa','M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9'],
 ['flag','Milestone','Hito','M5 22V3q4-2 8 0t8 0v10q-4 2-8 0t-8 0'],
 ['compass','Compass','Brújula','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7Z'],
 ['peaks','Summit','Cumbre'],['sea','Ocean','Océano'],['night','Orbit','Órbita'],['plant','Seedling','Brote'],
 ['burst','Starburst','Destello'],['dots','Halftone','Semitono'],['rainbow','Arch','Arco'],['flow','Process','Proceso'],['cycle','Cycle','Ciclo'],['network','Network','Red'],
 ['pen','Penko','Penko'],['prof','Professor','Profesor'],['love','With love','Con cariño'],['grad','Graduate','Graduado'],['scarf','Winter','Invierno'],['king','Royal','Realeza']
]
export const artCache=new Map<string,string>()
export function artImage(a:Pick<Item,'asset'|'color'>,size=480){
 const id=a.asset!,key=[id,a.color,size].join('/')
 if(artCache.has(key))return artCache.get(key)!
 const c=document.createElement('canvas');c.width=c.height=size
 const ctx=context(c),main=a.color,deep='#183950',gold='#ffbc59',mint='#64cebc'
 ctx.scale(size/24,size/24);ctx.lineCap=ctx.lineJoin='round'
 const paint=(path:string,color=main,width=0)=>{
  const p=new Path2D(path)
  if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(p)}
  else{ctx.fillStyle=color;ctx.fill(p)}
 }
 const dot=(x:number,y:number,r:number,color=main)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
 const line=artList.find(r=>r[0]===id)![3]
 if(line)paint(line,main,1.65)
 else if(['pen','prof','love','grad','scarf','king'].includes(id)){
  for(const [x,y,w,h,col] of mascotPixels){ctx.fillStyle=col;ctx.fillRect(x+4,y+5,w,h)}
  if(id==='prof')paint('M7 9h4v3H7ZM13 9h4v3h-4ZM11 10h2',deep,.8)
  if(id==='love')paint('M17 20L13 16Q11 12 17 14Q23 12 21 16Z')
  if(id==='grad'){paint('M8 5h8v3H8Z',deep);paint('M3 4L12 1L21 4L12 7Z');paint('M20 4v5',gold,.7)}
  if(id==='scarf')paint('M6 13h12v2h-2v4h-3v-4H6Z')
  if(id==='king'){paint('M7 7L6 2L10 5L12 1L14 5L18 2L17 7Z',gold);dot(12,5,1)}
 }else if(id==='peaks'||id==='sea'){
  dot(12,12,10,'#ffe4bb');dot(15,8,3,gold)
  ctx.clip(new Path2D('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0'))
  if(id==='peaks'){paint('M0 19L9 6L16 16L24 11V24H0Z');paint('M6 10L9 6L12 10L9 9Z','#fff');paint('M3 24L16 11L24 19V24Z',deep)}
  else{paint('M0 11Q6 9 12 12T24 12V24H0Z',mint);paint('M0 15Q6 18 12 15T24 15V24H0Z');paint('M0 16Q6 15 12 18T24 18V24H0Z',deep)}
 }else if(id==='night'){dot(12,12,9,deep);dot(12,12,5);paint('M5 12C-11 31 35-3 19 10',gold,1);dot(7,7,.6,'white')}
 else if(id==='plant'){paint('M12 16V8',deep,1);paint('M12 11Q3 11 3 3Q12 3 12 11Z',mint);paint('M12 13Q12 4 21 4Q21 13 12 13Z',deep);paint('M6 15H18L16 22H8Z')}
 else if(id==='dots'){for(let x=3;x<23;x+=3)for(let y=3;y<23;y+=3)dot(x,y,(x+y)/30)}
 else if(id==='rainbow'){for(let i=0;i<4;i++)paint('M'+(2+i*2)+' 18v-5a'+(10-i*2)+' '+(10-i*2)+' 0 0 1 '+(20-i*4)+' 0v5',[deep,main,gold,mint][i],2)}
 else if(id==='flow'){for(const col of [deep,main,gold]){paint('M1 8h5l3 4-3 4H1l3-4Z',col);ctx.translate(7,0)}}
 else{
  ctx.translate(12,12)
  const n=id==='burst'?16:id==='network'?6:3
  for(let i=0;i<n;i++){
   if(id==='burst')paint('M0 0L-1.4-11H1.4Z')
   if(id==='network'){paint('M0 0V-9',deep,.7);dot(0,-9,2,i%2?main:mint)}
   if(id==='cycle')paint('M0-9A9 9 0 0 1 9 0H11L7 4L3 0H5A5 5 0 0 0 0-5Z',[main,deep,mint][i])
   ctx.rotate(Math.PI*2/n)
  }
  if(id==='network')dot(0,0,4,gold)
 }
 if(artCache.size>=96)artCache.delete(artCache.keys().next().value!)
 const url=c.toDataURL();artCache.set(key,url);return url
}
export function assetTitle(a:Pick<Item,'kind'|'asset'>){
 const row=(a.kind==='model'?solids:artList).find(r=>r[0]===a.asset)
 return row?t(row[1],row[2]):'OBJ'
}
