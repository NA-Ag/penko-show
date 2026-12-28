// Original six-page decks. Keep data and artwork editable as ordinary Show objects.
import type {Edition} from './editorial'
import {diagramPlan} from './diagrams'
import {t} from './language'
import {box,vectorBox} from './model'
import type {Item,Point,Slide,Translate} from './types'

export interface Brief extends Edition{brief:number;question:string;chart:string;advice:string;prompt:string;end:string;icons:string[]}

export function briefs(t:Translate):Brief[]{
 return [
 ['Pulse','Arial','132339 f6f6e9 ffc248 75dcc4 36758a 132339 d6ecec 0d635c 99460e 1e5369',
 t('Product update','Informe de producto'),t('From trial\nto habit','De la prueba\nal hábito'),t('Where do people stop?','¿Dónde se detienen los usuarios?'),
 t('Open|Try|Return','Abrir|Probar|Volver'),t('Weekly visits','Visitas por semana'),t('Offer a shorter first task.','Ofrece una primera tarea más breve.'),t('Which step would you remove?','¿Qué paso quitarías?'),t('Run a two-week trial','Hacer una prueba de dos semanas'),'trend','target','team'],
 ['Prisma','Trebuchet MS','32244a fff9eb ffab70 c0afff bf6559 362047 efe3fd 7449a8 a74429 602e5f',
 t('Science lesson','Clase de ciencias'),t('Light in\nmotion','La luz en\nmovimiento'),t('How does a shadow change?','¿Cómo cambia una sombra?'),
 t('Predict|Measure|Compare','Predecir|Medir|Comparar'),t('Shadow length (cm)','Longitud de la sombra (cm)'),t('Keep the object in the same spot.','Mantén el objeto en el mismo lugar.'),t('When was the shadow shortest?','¿Cuándo fue más corta la sombra?'),t('Repeat on a cloudy day','Repite en un día nublado'),'sun','bulb','lab'],
 ['Delta','Georgia','0f3734 f8f4e5 f4cc61 7cd3b2 4e7562 123a2d dceadb 216348 943e1f 235e61',
 t('Field research','Estudio de campo'),t('Life at the\nwater’s edge','Vida en\nla orilla'),t('Where do birds gather?','¿Dónde se reúnen las aves?'),
 t('Map|Observe|Count','Ubicar|Observar|Contar'),t('Birds by site','Aves por sitio'),t('Count at the same time each day.','Cuenta a la misma hora cada día.'),t('What could explain the difference?','¿Qué explicaría la diferencia?'),t('Return at low tide','Volver con la marea baja'),'map','leaf','sea'],
 ['Plaza','Verdana','512137 fff2d7 f9cb48 f4a1ae a64e3b 512137 f7d5ba 983a39 a93b31 6a2134',
 t('Community plan','Plan comunitario'),t('A library\nfor everyone','Biblioteca\npara todos'),t('Who needs a reading space?','¿Quién necesita un espacio para leer?'),
 t('Listen|Collect|Share','Escuchar|Reunir|Compartir'),t('Books donated','Libros donados'),t('Choose books with local families.','Elige libros con las familias.'),t('Where should we open first?','¿Dónde abrimos primero?'),t('Host a reading circle','Organizar un círculo de lectura'),'book','speech','heart']
 ].map(([name,font,colors,tag,title,question,steps,chart,advice,prompt,end,...icons],brief)=>({
  name,brief,tag,title,question,chart,advice,prompt,end,icons,steps:steps.split('|'),theme:{font,colors:colors.split(' ').map(v=>'#'+v)}
 }))
}
export function briefPage(c:Brief,n:number){
 const [ink,paper,gold,mint,,,pale,deep]=c.theme.colors
 const s:Slide={items:[],notes:'',transition:'fade',bg:n===0||n===4?ink:paper}
 const put=(a:Item)=>{s.items.push(a);return a}
 const rect=(x:number,y:number,w:number,h:number,color:string)=>put(box('rect',x,y,w,h,color))
 const disc=(x:number,y:number,r:number,color:string)=>put(box('oval',x-r,y-r,r*2,r*2,color))
 const text=(x:number,y:number,w:number,h:number,value:string,size:number,color=ink,align='left')=>put({...box('text',x,y,w,h,color,value,size,c.theme.font!=='Georgia'),font:c.theme.font,align})
 const badge=(x:number,y:number,w:number,value:string,color:string)=>put({...box('text',x,y,w,38,color,value.toUpperCase(),23,true),font:'Courier New'})
 const art=(i:number,x:number,y:number,size:number,color:string)=>put({...box('art',x,y,size,size,color),asset:c.icons[i]})
 const id=c.brief
 if(!n){
  if(id===0){
   for(let i=0;i<6;i++)rect(640+i*97,562-i*102,77,113+i*102,[deep,mint,gold][i%3])
   disc(818,147,79,gold)
  }else if(id===1){
   for(let i=0;i<22;i++){
    const angle=i*Math.PI/11
    put(vectorBox([[888+Math.cos(angle)*140,330+Math.sin(angle)*140],[888+Math.cos(angle)*292,330+Math.sin(angle)*292]],false,i%2?mint:gold,15))
   }
   disc(888,330,108,gold)
  }else if(id===2){
   disc(913,245,163,gold)
   for(let i=0;i<9;i++)put(vectorBox(Array.from({length:75},(_,j):Point=>[600+j*9,354+40*i+29*Math.sin(j*.13+i*.21)]),false,i%2?mint:deep,25))
  }else{
   for(let i=0;i<3;i++){const x=656+i*172,h=[475,569,375][i];rect(x,675-h,146,h,[mint,gold,paper][i]);rect(x+14,699-h,118,10,ink);disc(x+73,578,39,ink)}
  }
  badge(55,48,570,c.tag,mint)
  text(52,163,551,325,c.title,111,paper)
  badge(56,583,466,c.name+'    /    01',gold)
 }else if(n===1){
  text(58,49,1084,117,c.question,70)
  c.steps.forEach((v,i)=>{
   const x=60+i*367
   rect(x,213,340,393,[pale,mint,gold][i])
   art(i,x+24,250,115,ink)
   badge(x+28,426,230,'0'+(i+1)+'  /',ink)
   text(x+25,494,289,81,v,46)
  })
 }else if(n===2){
  const labels=[['W1','W2','W3','W4'],['09:00','12:00','15:00','17:00'],['A','B','C','D'],['I','II','III','IV']][id]
  const values=[[23,39,48,68],[45,14,35,57],[19,38,24,16],[42,66,58,96]][id]
  const raw=labels.map((v,i)=>v+'\t'+values[i]).join('\n')
  badge(60,52,650,t('Example data','Datos de ejemplo'),deep)
  text(56,145,427,200,c.chart,64)
  rect(61,390,95,8,deep)
  text(60,426,402,159,c.advice,33)
  put({...box('chart',513,72,633,531,deep,raw),variant:id%2?'bars':'columns'})
 }else if(n===3){
  text(62,65,1090,121,c.advice,65)
  const plan=diagramPlan('process',c.steps.join('\n'),deep,true)!
  for(const a of plan.items){a.y+=72;put(a)}
 }else if(n===4){
  badge(60,52,700,c.tag,gold)
  disc(988,346,155,mint);art(1,895,253,186,ink)
  text(54,169,740,342,c.prompt,81,paper)
  rect(62,565,180,10,gold)
 }else{
  rect(0,0,367,675,deep);disc(184,337,140,gold);art(0,116,269,136,ink)
  badge(421,64,633,c.name+'    /    06',deep)
  text(413,183,714,333,c.end,85)
  rect(421,558,710,4,deep)
 }
 return s
}
