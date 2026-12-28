// Each photograph is a normal embedded image. Only used images travel with a deck.
import {box} from './model'
import {photoAssets} from './pictures'
import type {Item,Slide,Theme,Translate} from './types'

export interface Edition{name:string;tag:string;theme:Theme;title:string;steps:string[]}
export interface Editorial extends Edition{sub:string;stat:string;detail:string;pair:string[];quote:string;end:string;photos:string[]}

export function editorial(t:Translate):Editorial[]{
 return [
 ['Drift','Georgia','102d30 f5f0dd ffa653 94c6ba 43857f 102329 cce1dd 984418 245e56 355059',
 t('Field journal','Diario de viaje'),t('Yosemite  /  California','Yosemite  /  California'),
 t('Three days north','Tres días al norte'),t('Pitch camp|Walk the valley floor|Follow the falls','Montar el campamento|Pasear por el valle|Seguir las cascadas'),
 t('Granite','Granito'),t('The falls draw a thin line of silver\ndown the valley wall.','La cascada traza un hilo de plata\nen la pared del valle.'),
 t('Stillness|Motion','Quietud|Movimiento'),t('What did you hear before\nyou saw the waterfall?','¿Qué oíste antes de\nver la cascada?'),t('Until dawn','Hasta el alba')],
 ['Tierra','Arial','792f1c fff1dc ffb579 f69763 9c6441 582417 f8d3ba 833b12 613923 6e4936',
 t('Architecture','Arquitectura'),t('Paris  /  Giza','París  /  Guiza'),
 t('A walk through','Un recorrido'),t('The tower window|The river bridges|The great pyramid','La ventana de la torre|Los puentes del río|La gran pirámide'),
 t('River light','Luz del río'),t('Bridges and rooftops trace\nthe curve of the Seine.','Puentes y tejados siguen\nla curva del Sena.'),
 t('Shade|Sun','Sombra|Sol'),t('Where would you pause\nin the midday heat?','¿Dónde descansarías\nal mediodía?'),t('Open air','Aire libre')],
 ['Cala','Times New Roman','530e20 fdeedd f1b3a9 ce8680 a34855 340d16 f9d4ce 7d3742 602633 522e37',
 t('Painting studio','Taller de pintura'),t('Studio series  /  Vol. 01','Serie de taller  /  Vol. 01'),
 t('Making a picture','Crear un cuadro'),t('Sketch the flowers|Shape the curve|Lay the colour','Dibujar las flores|Trazar la curva|Aplicar el color'),
 t('The curl','El trazo'),t('A single stroke curls upward. Its edge\nbecomes the rim of a cloud.','Una pincelada se curva hacia arriba. Su borde\nse convierte en el contorno de una nube.'),
 t('Still life|Portrait','Naturaleza|Retrato'),t('Can a brush hold\nthe shape of the wind?','¿Puede un pincel guardar\nla forma del viento?'),t('In bloom','En flor')]
 ].map(([name,font,palette,tag,sub,title,steps,stat,detail,pair,quote,end],i)=>({
  name,tag,sub,title,steps:steps.split('|'),stat,detail,pair:pair.split('|'),quote,end,
  photos:photoAssets.slice(i*3,i*3+3),theme:{font,colors:palette.split(' ').map(s=>'#'+s)}
 }))
}
export function editorialPage(c:Editorial,n:number){
 const [ink,paper,accent]=c.theme.colors
 const s:Slide={bg:paper,items:[],notes:'',transition:'fade'}
 const put=(o:Item)=>s.items.push(o)
 const rect=(x:number,y:number,w:number,h:number,color:string)=>put(box('rect',x,y,w,h,color))
 const photo=(i:number,x:number,y:number,w:number)=>put(box('image',x,y,w,w,'#ffffff',c.photos[i]))
 const type=(x:number,y:number,w:number,h:number,str:string,size:number,color=ink,align='left',font=c.theme.font,italic=false)=>
  put({...box('text',x,y,w,h,color,str,size,font==='Arial'&&size>44),font,align,italic})
 const label=(x:number,y:number,w:number,str:string,color=ink,align='left')=>type(x,y,w,35,str.toUpperCase(),20,color,align,'Courier New')
 const folio=(color=ink)=>{label(45,27,480,c.name+'    /    '+c.tag,color);label(1005,27,150,'0'+(n+1)+'   /   06',color,'right')}
 if(n===0){
  if(c.name==='Drift'){
   s.bg=ink;photo(0,525,0,675)
   label(48,38,440,c.tag,accent)
   type(34,169,465,254,c.name,213,paper,'left',c.theme.font,true)
   rect(52,557,419,2,accent);label(50,580,440,c.sub,paper)
  }else if(c.name==='Tierra'){
   photo(0,0,0,675);rect(675,0,525,675,ink)
   label(710,40,455,c.sub,paper);type(704,358,464,173,c.name,156,paper)
   rect(712,548,445,7,accent);label(710,578,448,c.tag,paper)
  }else{
   photo(1,0,0,296);photo(0,565,33,609)
   type(48,287,492,262,c.name,245)
   label(64,581,468,c.sub);label(315,40,236,c.tag)
  }
 }else if(c.name==='Tierra'&&n===1){
  folio();type(45,65,1110,119,c.title,93)
  c.steps.forEach((str,i)=>{
   const x=50+i*377
   photo(i,x,206,346)
   rect(x,552,346,66,ink);label(x+13,566,320,'0'+(i+1)+' / '+str,paper)
  })
 }else if(c.name==='Tierra'&&n===2){
  s.bg=accent;photo(1,525,0,675)
  rect(0,0,525,218,ink);label(42,32,425,c.name+'   /   03',paper)
  type(40,77,446,120,c.stat,77,paper)
  for(let i=0;i<12;i++)rect(46+i*37,247,10,133,ink)
  type(42,441,443,128,c.detail,29,ink,'left','Arial')
 }else if(c.name==='Tierra'&&n===4){
  s.bg=ink;photo(2,0,0,675)
  label(716,38,450,c.sub,paper)
  type(710,138,451,265,c.quote.replace(' pause','\npause').replace(' descansarías','\ndescansarías'),68,paper)
  for(let i=0;i<6;i++)rect(713+i*75,604-i*25,75,71+i*25,accent)
 }else if(c.name==='Tierra'&&n===5){
  s.bg=ink;photo(0,0,0,442);photo(1,442,0,233);photo(2,442,233,233)
  rect(0,442,442,24,accent)
  type(39,478,1100,169,c.end,133,paper)
  label(709,38,442,c.sub,paper,'right')
  for(let i=0;i<5;i++)rect(714+i*93,125,47,341,accent)
 }else if(c.name==='Cala'&&n===1){
  photo(1,0,0,337);photo(2,0,337,338)
  label(399,48,741,c.sub,ink,'center')
  type(383,105,777,148,c.title,94,ink,'center',c.theme.font,true)
  c.steps.forEach((str,i)=>{
   const y=280+107*i
   rect(449,y,644,1,ink)
   type(449,y+10,644,75,['I','II','III'][i]+'   /   '+str,43,ink,'center')
  })
 }else if(c.name==='Cala'&&n===2){
  s.bg=ink;photo(1,616,45,584)
  label(44,50,469,c.sub,accent)
  type(41,200,548,170,c.stat,131,paper,'left',c.theme.font,true)
  type(49,406,520,100,c.detail,31,paper)
  rect(48,598,496,1,accent)
 }else if(c.name==='Cala'&&n===3){
  folio();photo(0,45,94,520);photo(2,727,94,370)
  type(609,493,546,103,c.pair[1],60,ink,'center',c.theme.font,true)
  rect(45,532,339,82,ink);type(54,534,321,73,c.pair[0],42,paper,'center')
 }else if(c.name==='Cala'&&n===4){
  folio();photo(1,0,375,300);photo(2,900,375,300)
  type(153,120,894,243,c.quote,82,ink,'center',c.theme.font,true)
  label(324,502,552,c.sub,ink,'center')
 }else if(c.name==='Cala'&&n===5){
  s.bg=ink;photo(2,525,0,675)
  label(44,44,429,c.sub,accent)
  type(39,140,450,334,c.end.replace(' ','\n'),140,paper,'left',c.theme.font,true)
  label(45,583,433,c.name+'   /   '+c.tag,paper)
 }else if(n===1){
  folio();photo(2,673,104,520)
  type(43,111,595,115,c.title,79)
  c.steps.forEach((str,i)=>{
   const y=292+i*109
   rect(49,y,562,2,ink);label(48,y+30,68,'0'+(i+1))
   type(145,y+16,470,65,str,37)
  })
 }else if(n===2){
  s.bg=ink;photo(1,0,0,675)
  label(711,37,433,c.name+'    /    03',accent)
  type(708,285,451,124,c.stat,84,paper)
  type(712,430,445,104,c.detail,26,paper,'left','Arial')
  rect(712,605,425,3,accent)
 }else if(n===3){
  folio();rect(49,77,1102,2,ink)
  ;[0,2].forEach((v,i)=>{
   const x=50+i*560
   photo(v,x,110,454);rect(x+454,110,69,454,i?ink:accent)
   type(x,574,517,74,c.pair[i],46)
  })
 }else if(n===4){
  s.bg=ink;folio(paper)
  photo(2,772,145,392);photo(1,692,424,199)
  type(41,111,222,143,'“',163,accent,'left','Georgia')
  type(45,238,688,208,c.quote,64,paper,'left',c.theme.font,true)
  label(49,581,582,c.sub,accent)
 }else{
  ;[1,0,2].forEach((v,i)=>photo(v,400*i,0,400))
  type(38,427,759,184,c.end,121)
  label(818,531,332,c.sub,ink,'right');rect(50,626,1100,3,ink)
 }
 return s
}
