// Each collection has ten theme roles, original geometry and a bilingual sample narrative.
import {briefPage,briefs,type Brief} from './briefs'
import {editorial,editorialPage,type Editorial,type Edition} from './editorial'
import {box,vectorBox} from './model'
import type {Deck,Item,Point,Slide,Translate} from './types'

export interface Collection extends Edition{id:number;question:string;stat:string;detail:string;pair:string[];quote:string;end:string}
export type Design=Collection|Brief|Editorial

export function collections(t:Translate):Collection[]{
 const serif='Georgia',sans='Arial'
 return [
 ['Signal',sans,'101318 f3f4eb d1fc42 73cfa1 429989 1d4444 e0ecc4 454f12 376b52 2e3a41',
 t('Sonic lab','Laboratorio sonoro'),t('Sound in\nmotion','Sonido en\nmovimiento'),t('What shapes a sound?','¿Qué da forma al sonido?'),
 t('Record|Find a steady rhythm.|Layer|Add a second texture.|Listen|Leave room for silence.','Graba|Busca un ritmo constante.|Combina|Añade otra textura.|Escucha|Deja espacio al silencio.'),
 t('4 bars','4 compases'),t('Build a loop that feels complete.','Crea un ciclo que suene completo.'),t('One voice|A chorus','Una voz|Un coro'),t('What changes when\nthe rhythm stops?','¿Qué cambia cuando\nel ritmo se detiene?'),t('Press play','Dale al play')],
 ['Portico',serif,'40231e fff1d9 f6be7a d7794c a6432d 612a24 f9d1aa 8c402b 783024 4b2825',
 t('Architecture','Arquitectura'),t('Casa Sol','Casa Sol'),t('A house built around shade','Una casa en torno a la sombra'),
 t('Courtyard|Frame the open sky.|Arcade|Shelter the walkway.|Studio|Invite the morning light.','Patio|Enmarca el cielo.|Pórtico|Protege el paseo.|Taller|Recibe la luz de la mañana.'),
 t('12 m²','12 m²'),t('A quiet courtyard at the heart of the house.','Un patio tranquilo en el corazón de la casa.'),t('Morning light|Evening shade','Luz matinal|Sombra al atardecer'),t('Where would you sit\non a warm afternoon?','¿Dónde te sentarías\nen una tarde cálida?'),t('Come inside','Adelante')],
 ['Citron',serif,'123f31 fff2dc ffcc39 90bc6a 37734e 102d25 f3d5ba 295d43 28614a 1b493f',
 t('Botanical journal','Diario botánico'),t('The citrus\ngarden','El jardín\nde cítricos'),t('From blossom to fruit','De la flor al fruto'),
 t('Blossom|Sketch the petals.|Leaf|Trace the veins.|Fruit|Compare the aromas.','Flor|Dibuja los pétalos.|Hoja|Sigue las venas.|Fruto|Compara los aromas.'),
 t('7 days','7 días'),t('Observe the same branch for one week.','Observa la misma rama durante una semana.'),t('Lemon|Orange','Limón|Naranja'),t('What can a single\nleaf tell us?','¿Qué nos cuenta\nuna sola hoja?'),t('Take a closer look','Mira de cerca')],
 ['Offset',sans,'142ba0 fff5dc ffbbce f85a38 344ce8 182171 f4d873 173085 283cb5 233281',
 t('Design studio','Estudio de diseño'),t('Shape\nstudies','Estudio\nde formas'),t('A visual alphabet','Un alfabeto visual'),
 t('Repeat|Start with one shape.|Rotate|Turn it a quarter turn.|Rebuild|Make a new pattern.','Repite|Elige una figura.|Gira|Dale un cuarto de vuelta.|Recrea|Crea un patrón nuevo.'),
 '90°',t('Turn the tile and repeat the sequence.','Gira la pieza y repite la secuencia.'),t('Symmetry|Contrast','Simetría|Contraste'),t('How many patterns\nfit in a square?','¿Cuántos patrones\ncaben en un cuadrado?'),t('Your turn','Tu turno')],
 ['Horizon',serif,'182343 fff3d7 ffd16a ef835c b84a61 492e56 ffceaa 914055 79405b 303556',
 t('Travel notes','Notas de viaje'),t('Beyond the ridge','Tras la montaña'),t('A journey into the valley','Un viaje al valle'),
 t('Dawn|Walk the eastern ridge.|Noon|Rest beside the lake.|Dusk|Return through the pines.','Alba|Recorre la cresta oriental.|Mediodía|Descansa junto al lago.|Ocaso|Vuelve entre los pinos.'),
 '8 km',t('A circular route with three viewpoints.','Una ruta circular con tres miradores.'),t('The ascent|The descent','El ascenso|El descenso'),t('Where does the last\nlight fall?','¿Dónde cae la\núltima luz?'),t('See you out there','Nos vemos en el camino')],
 ['Sprout',sans,'2b244f fff8e7 ffd255 ff805e 7061bd 422d6e c7edcf 483276 523172 35255d',
 t('Classroom','Aula'),t('Small\nwonders','Pequeñas\nmaravillas'),t('An afternoon of discovery','Una tarde de descubrimientos'),
 t('Look|Find something round.|Listen|Name a nearby sound.|Draw|Show us what you found.','Mira|Busca algo redondo.|Escucha|Nombra un sonido cercano.|Dibuja|Enséñanos lo que viste.'),
 t('5 min','5 min'),t('Draw your discovery without lifting your pencil.','Dibuja tu hallazgo sin levantar el lápiz.'),t('Up close|Far away','De cerca|De lejos'),t('What surprised\nyou today?','¿Qué te sorprendió\nhoy?'),t('Show and tell','Comparte tu dibujo')],
 ['Prism',sans,'151334 f5f3ff b9a7ff 9267ff 5231b6 261851 cde6ff 482b95 433685 302c5e',
 t('Business report','Informe empresarial'),t('Year in\nreview','Resumen\nanual'),t('The year in three decisions','Tres decisiones del año'),
 t('Simplify|Shorten the first step.|Test|Run a small pilot.|Expand|Bring in the next team.','Simplificar|Acortar el primer paso.|Probar|Hacer una prueba piloto.|Ampliar|Sumar al siguiente equipo.'),
 '32%',t('Sample reduction in onboarding time.','Ejemplo de reducción del tiempo de incorporación.'),t('First quarter|Fourth quarter','Primer trimestre|Cuarto trimestre'),t('What should we\nmeasure next?','¿Qué conviene\nmedir ahora?'),t('Next steps','Próximos pasos')],
 ['Folio',serif,'1d1d1b f4f1e9 e1dacf b4b3ae 767572 363632 e8e4d9 434340 5c5a50 292925',
 t('Portfolio','Portafolio'),t('Form & light','Forma y luz'),t('Studies in negative space','Estudios del espacio negativo'),
 t('Line|Define an edge.|Plane|Divide the surface.|Volume|Let the shadow lead.','Línea|Define un borde.|Plano|Divide la superficie.|Volumen|Sigue la sombra.'),
 '01—12',t('Twelve compositions in black and white.','Doce composiciones en blanco y negro.'),t('Structure|Shadow','Estructura|Sombra'),t('What remains when\nwe remove color?','¿Qué queda al\nquitar el color?'),t('Selected works','Obras escogidas')]
 ].map(([name,font,palette,tag,title,question,steps,stat,detail,pair,quote,end],id)=>({
  id,name,tag,title,question,steps:steps.split('|'),stat,detail,pair:pair.split('|'),quote,end,
  theme:{font,colors:palette.split(' ').map(c=>'#'+c)}
 }))
}
export function collectionPage(design:Design,n:number){
 if('brief' in design)return briefPage(design,n)
 if('photos' in design)return editorialPage(design,n)
 const c=design
 const [ink,paper,accent,warm,mid,dark,soft,strong]=c.theme.colors
 const s:Slide={bg:paper,items:[],notes:'',transition:'fade'}
 const put=(a:Item)=>{s.items.push(a);return a}
 function rect(x:number,y:number,w:number,h:number,color:string){return put(box('rect',x,y,w,h,color))}
 function disk(x:number,y:number,r:number,color:string,ry=r){return put(box('oval',x-r,y-ry,r*2,ry*2,color))}
 function poly(points:Point[],color:string,width=0){return put(vectorBox(points,!width,color,width))}
 function type(x:number,y:number,w:number,h:number,str:string,size:number,color=ink,font=c.theme.font,bold=font==='Arial',align='left'){
  return put({...box('text',x,y,w,h,color,str,size,bold),font,align})
 }
 const tag=(x:number,y:number,w:number,str:string,color=ink)=>type(x,y,w,39,str.toUpperCase(),23,color,'Courier New',true)
 const line=(x:number,y:number,w:number,col:string)=>rect(x,y,w,2,col)
 const range=<T,>(n:number,fn:(i:number)=>T)=>Array.from({length:n},(_,i)=>fn(i))
 const tau=2*Math.PI
 function star(x:number,y:number,r:number,col:string,count=12,k=.62){
  poly(range(count*2,(i):Point=>[x+Math.cos(i*tau/(count*2))*r*(i%2?k:1),y+Math.sin(i*tau/(count*2))*r*(i%2?k:1)]),col)
 }
 function motif(x:number,y:number,r:number){
  if(c.id===0){
   range(34,i=>{
    const f=i/33,a=f*2.25-.95
    poly(range(81,(j):Point=>{
     const u=Math.cos(tau*j/80)*r*.84,v=Math.sin(tau*j/80)*r*.34
     return [x+Math.cos(a)*u-Math.sin(a)*v+r*.34*(f-.5),y+Math.sin(a)*u+Math.cos(a)*v+r*.51*(f-.5)]
    }),i<12?mid:i<23?warm:accent,Math.max(1,r*.007))
   })
  }else if(c.id===1){
   for(let i=0;i<5;i++){
    const w=r*(1-i*.16)
    const col=[dark,mid,warm,accent,paper][i]
    disk(x,y,w,col);rect(x-w,y-1,2*w,r+1,col)
   }
   poly([[x-r,y+r],[x+r,y+.5*r],[x+r,y+r]],strong)
  }else if(c.id===2){
   const leaf=(px:number,py:number,l:number,a:number,col:string)=>{
    const p=(u:number,v:number):Point=>[x+r*(px+l*(u*Math.cos(a)-v*Math.sin(a))),y+r*(py+l*(u*Math.sin(a)+v*Math.cos(a)))]
    poly(range(32,i=>{const u=i<16?i/16:(32-i)/16;return p(u,(i<16?1:-1)*.23*Math.sin(u*Math.PI))}),col)
    poly([p(0,0),p(.83,0)],soft,1.5)
   }
   poly([[x-r*.45,y+r],[x-.1*r,y+.15*r],[x+.16*r,y-.3*r],[x+.66*r,y-.94*r]],warm,5)
   ;[[-.26,.53,.83,-2.5],[.17,-.3,.69,-2.85],[.16,-.31,.91,.1],[.36,-.54,.7,-1.93],[-.17,.4,1,-.44],[-.4,.89,.65,-2.1],[-.29,.61,.8,.31],[.45,-.67,.62,-.32]].forEach(([px,py,l,a],i)=>leaf(px,py,l,a,i%2?warm:mid))
   for(const [u,v,a] of [[-.31,-.29,31],[.4,.21,-24]]){
    const fruit=disk(x+r*u,y+r*v,r*.27,accent,r*.36);fruit.angle=a
    disk(x+r*(u-.12),y+r*(v-.13),r*.027,paper)
    disk(x+r*(u-.08),y+r*(v-.19),r*.013,paper)
   }
  }else if(c.id===3){
   for(let i=0;i<4;i++){
    const u=x+(i%2-.5)*r,v=y+(Math.floor(i/2)-.5)*r
    const bg=[accent,ink,warm,soft][i],fg=[ink,soft,paper,ink][i]
    rect(u-r/2,v-r/2,r,r,bg)
    if(i===0)star(u,v,r*.47,fg,12,.45)
    if(i===1)for(let j=0;j<8;j++)disk(u+Math.cos(j*tau/8)*r*.235,v+Math.sin(j*tau/8)*r*.235,r*.195,fg)
    if(i===2)for(let j=0;j<6;j++)rect(u-r*.4+j*r*.146,v-r*.39,r*.077,r*.78,fg).angle=10
    if(i===3)for(let j=0;j<6;j++)disk(u,v,r*(.45-j*.068),j%2?bg:fg)
   }
  }else if(c.id===4){
   disk(x,y,r,accent)
   for(let i=0;i<4;i++){
    const path=range(17,(j):Point=>[x-r+j*r/8,y+r*(.14+i*.19+.17*Math.sin(j*.65+i*1.5))])
    poly([...path,[x+r,y+r],[x-r,y+r]],[warm,mid,dark,ink][i])
   }
  }else if(c.id===5){
   disk(x,y,r*.94,soft)
   for(let i=0;i<11;i++)disk(x+Math.cos(i*tau/11)*r*.64,y+Math.sin(i*tau/11)*r*.64,r*.3,warm)
   disk(x,y,r*.58,accent)
   for(const sign of [-1,1]){
    disk(x+sign*r*.17,y-r*.07,r*.047,ink,r*.09)
    disk(x+sign*r*.32,y+r*.12,r*.085,warm,r*.046)
   }
   poly(range(17,(j):Point=>[x+r*(j-8)/48,y+r*(.15+.11*Math.sin(j*Math.PI/16))]),ink,Math.max(3,r*.025))
   star(x-r*.85,y-r*.74,r*.2,mid,4,.25);star(x+r*.83,y+r*.72,r*.17,mid,4,.25)
  }else if(c.id===6){
   for(let i=0;i<6;i++){
    const v=y+r*(.45-i*.23),u=x+r*Math.sin(i*.6)*.19,w=r*.83,h=r*.32
    const top:Point[]=[[u-w,v],[u,v-h],[u+w,v],[u,v+h]]
    poly([top[0],top[3],[u,v+h+r*.13],[u-w,v+r*.13]],mid).gradient=warm
    poly([top[3],top[2],[u+w,v+r*.13],[u,v+h+r*.13]],warm).gradient=dark
    const face=poly(top,soft);face.gradient=i===5?accent:warm;face.gradientAngle=38
   }
  }else{
   for(let i=0;i<26;i++){
    const a=i*.041,w=r*(1-i*.025),h=w*.91
    poly([[-w,-h],[w,-h],[w,h],[-w,h],[-w,-h]].map(([u,v]):Point=>[x+u*Math.cos(a)-v*Math.sin(a),y+v*Math.cos(a)+u*Math.sin(a)]),ink,Math.max(1,r*.009))
   }
  }
 }
 const {id,title,tag:category,steps}=c
 const sans='Arial',mono='Courier New',serif=c.theme.font==='Georgia'
 const issue=String(n+1).padStart(2,'0')+' / 06'
 const darkCover=[0,2,6].includes(id)
 if(n===0){
  if(id===0){
   s.bg=ink;motif(890,336,288)
   tag(68,59,500,'[ 01 ]   /   '+category,accent)
   type(57,170,540,300,title.toUpperCase(),125,paper)
   for(let i=0;i<24;i++)rect(66+i*9,550,4,34+20*Math.sin(i*.8),accent)
   tag(320,566,350,'48 KHZ   /   STEREO',accent)
  }else if(id===1){
   s.bg=accent
   rect(648,0,552,675,warm);motif(924,399,276)
   disk(1094,91,45,paper)
   tag(65,64,550,category);line(64,112,515,ink)
   type(51,226,552,179,title,146)
   type(63,431,520,94,c.question,36,ink,'Georgia')
   tag(65,573,500,'01     —     12 M²')
  }else if(id===2){
   s.bg=ink
   rect(35,35,1130,605,warm);rect(37,37,1126,601,ink)
   tag(89,86,620,category,accent)
   type(79,186,600,293,title,120,paper).italic=true
   type(91,538,625,58,c.question,35,soft)
   motif(877,326,250)
  }else if(id===3){
   s.bg=paper;motif(875,337,284)
   tag(51,55,510,category);rect(52,116,100,12,ink)
   type(41,193,517,295,title,130,ink)
   tag(53,574,495,'A  /  B  /  C  /  D')
  }else if(id===4){
   s.bg=soft
   const sky=rect(0,0,1200,675,soft);sky.gradient=warm;sky.gradientAngle=90
   disk(600,389,185,accent)
   for(let i=0;i<5;i++){
    const ridge=range(49,(j):Point=>[j*25,364+59*i+44*Math.sin(j*.19+i*2)+22*Math.sin(j*.38+i)+8*Math.sin(j*1.6)])
    poly([...ridge,[1200,675],[0,675]],[warm,mid,dark,strong,ink][i])
   }
   type(80,59,1040,52,category.toUpperCase(),26,ink,mono,true,'center')
   type(50,125,1100,150,title,124,ink,'Georgia',false,'center')
   type(65,591,1070,50,c.question,32,paper,'Georgia',true,'center')
  }else if(id===5){
   s.bg=soft
   motif(894,335,266)
   type(72,87,450,65,category,33,ink).angle=-5
   type(57,185,560,275,title,122)
   star(125,546,49,mid,5,.49)
   type(199,523,460,65,c.question,32,ink)
  }else if(id===6){
   s.bg=ink
   const glow=rect(0,0,1200,675,ink);glow.gradient=dark;glow.gradientAngle=22
   tag(74,61,620,category,soft);line(71,115,1057,warm)
   type(63,180,623,301,title,132,paper)
   rect(74,551,18,18,accent);tag(108,548,580,'Q1    Q2    Q3    Q4',accent)
   motif(888,390,278)
  }else{
   s.bg=paper;motif(897,330,248)
   line(52,46,1090,ink);line(52,612,1090,ink)
   tag(55,70,478,category)
   type(45,244,540,167,title,117,ink).italic=true
   tag(56,548,500,'NO. 01   —   12')
  }
 }else if(n===1&&[0,3,5,7].includes(id)){
  s.bg=id===0?ink:paper
  const fg=id===0?paper:ink
  tag(63,44,760,category,fg);tag(1020,44,134,issue,fg)
  type(54,104,1090,117,c.question,84,fg)
  for(let i=0;i<3;i++){
   const x=60+367*i
   const color=[accent,id===3?soft:warm,id===5?soft:accent][i]
   if(id===5){
    disk(x+164,365,144,color)
    type(x+45,300,230,148,String(i+1),115,ink,sans,true,'center')
   }else if(id===3){
    rect(x,248,333,230,color)
    if(!i)for(let j=0;j<4;j++)disk(x+65+68*j,363,31,ink)
    if(i===1)for(let j=0;j<8;j++)rect(x+153,273,27,180,ink).angle=j*22.5
    if(i===2)star(x+166,360,101,ink,8,.51)
   }else if(id===0){
    for(let j=0;j<28;j++){
     const h=8+170*Math.abs(Math.sin(j*.21+i)*Math.cos(j*.38+i))
     rect(x+j*12,356-h/2,6,h,color)
    }
   }else{
    line(x,236,323,fg)
    for(let j=0;j<12;j++)rect(x+47+j*19,266,5+i*4,180,fg).angle=i*14
   }
   type(x,496,328,68,steps[i*2],44,fg,c.theme.font,true,'center')
   type(x,567,328,61,steps[i*2+1],26,fg,sans,false,'center')
  }
 }else if(n===2&&[1,2,4,6].includes(id)){
  s.bg=id===6?dark:paper
  const fg=id===6?paper:ink
  tag(69,64,500,category,fg);tag(1014,64,125,issue,fg)
  line(68,112,1060,fg)
  type(56,205,510,186,c.stat,154,fg)
  type(69,416,475,148,c.detail.replace(/(.{15,26}) /,'$1\n'),30,fg,sans,false)
  if(id===1){
   const x=643,y=157
   rect(x,y,440,438,ink);rect(x+6,y+6,428,426,paper)
   for(let i=0;i<9;i++)for(let j=0;j<9;j++)rect(x+20+50*i,y+20+50*j,2,2,mid)
   rect(x+90,y+75,260,288,accent)
   for(let j=0;j<3;j++)rect(x+90,y+147+72*j,260,2,paper)
   for(let j=0;j<2;j++)rect(x+176+87*j,y+75,2,288,paper)
   tag(x+194,y+22,100,'3 m')
   tag(x+18,y+195,72,'4 m')
  }else if(id===2){
   for(let i=0;i<7;i++){
    const x=861+171*Math.sin(i*tau/7),y=363-171*Math.cos(i*tau/7)
    disk(x,y,56,i===6?accent:ink)
    type(x-35,y-24,70,57,String(i+1),41,i===6?ink:paper,sans,true,'center')
   }
   motif(850,358,78)
  }else if(id===4){
   const knots:Point[]=[[623,473],[681,261],[868,190],[1048,302],[1084,488],[838,555],[623,473]]
   poly(knots,soft,30);poly(knots,mid,5)
   for(const [i,[x,y]] of knots.filter((_,j)=>j%2===0&&j<6).entries()){
    disk(x,y,38,ink);type(x-29,y-18,58,45,'0'+(i+1),29,accent,mono,true,'center')
   }
   star(837,376,84,mid,4,.24);disk(837,376,21,ink)
  }else{
   rect(585,166,550,398,paper)
   put({...box('chart',610,181,500,344,mid,'Q1\t100\nQ2\t86\nQ3\t75\nQ4\t68'),variant:'columns'})
  }
 }else if(n===3&&[0,2,4,6,7].includes(id)){
  s.bg=id===2?paper:ink
  const fg=id===2?ink:paper
  tag(62,51,750,category,fg);tag(1022,51,122,issue,fg)
  line(60,102,1080,fg)
  for(let i=0;i<2;i++){
   const x=319+i*562
   if(id===0){
    for(let j=0;j<(i?7:1);j++)poly(range(121,(k):Point=>[x-230+k*460/120,321+121*Math.sin(k*.12+.45*j)*Math.sin(k*Math.PI/120)]),j%2?warm:accent,i?3:6)
   }else if(id===2){
    const fruit=i?'#e8732d':accent
    disk(x,322,162,fruit);disk(x,322,144,paper)
    for(let j=0;j<9;j++)poly([[x,322],...range(13,(k):Point=>{
     const a=(j+(k/12)*.92)*tau/9
     return [x+127*Math.cos(a),322+127*Math.sin(a)]
    })],fruit)
    disk(x,322,12,paper)
   }else if(id===4){
    poly([[x-225,460],[x-16,171],[x+208,460]],i?mid:warm)
    poly([[x-16,171],[x+208,460],[x+54,460]],dark)
    poly([[x-16,171],[x+52,258],[x-7,235],[x-69,243]],paper)
    disk(x+(i?159:-152),i?297:182,51,accent)
   }else if(id===6){
    tag(x-172,141,195,i?'Q4':'Q1',accent)
    type(x-210,223,420,188,i?'68':'100',152,paper,sans,true,'center')
    rect(x-173,435,346,22,mid);rect(x-173,435,i?235:346,22,soft)
   }else{
    rect(x-179,146,358,345,paper)
    for(let j=0;j<14;j++)rect(x-153+j*22,175,7,288,ink).angle=i?22:0
   }
   type(x-254,525,508,98,c.pair[i],56,fg,c.theme.font,!serif,'center')
  }
 }else if(n===4&&[0,3,5,6].includes(id)){
  s.bg=id===5?soft:id===3?ink:dark
  const fg=id===5?ink:paper
  tag(68,58,760,category,fg)
  type(69,207,670,289,c.quote,83,fg)
  if(id===0||id===6)motif(991,350,181)
  if(id===5)motif(970,325,182)
  if(id===3)star(970,330,187,accent,14,.55)
  tag(68,573,380,issue,fg)
 }else if(n===5&&[1,4,7].includes(id)){
  s.bg=id===1?soft:paper
  if(id===1)motif(894,372,303)
  else if(id===7)motif(890,333,246)
  else{
   disk(915,288,200,accent)
   for(let i=0;i<3;i++){
    const col=[warm,mid,ink][i]
    poly([[0,578+i*42],[367,498+i*65],[725,557+i*54],[1200,300+i*90],[1200,675],[0,675]],col)
   }
  }
  tag(72,75,552,category)
  type(61,232,id===1?525:606,169,c.end,94,ink).italic=true
  tag(73,428,416,issue)
 }else if(n===1){
  const left=id%2===0
  s.bg=paper
  const x=left?60:555
  rect(left?718:0,0,482,675,darkCover?ink:soft)
  motif(left?958:241,330,193)
  tag(x,48,580,category+'    /    '+issue,strong)
  type(x,103,608,100,c.question,59,ink)
  for(let i=0;i<3;i++){
   const y=234+128*i
   line(x,y,570,mid)
   type(x,y+25,89,65,'0'+(i+1),36,strong,mono,true)
   type(x+99,y+16,460,53,steps[2*i],43,ink)
   type(x+100,y+73,466,48,steps[2*i+1],28,ink,sans,false)
  }
 }else if(n===2){
  s.bg=ink
  tag(70,51,560,category,paper);tag(1015,51,132,issue,paper)
  line(70,105,1060,accent)
  type(50,168,1100,270,c.stat,233,accent,c.theme.font,!serif,'center')
  type(84,474,1032,100,c.detail,43,paper,sans,false,'center')
  for(let i=0;i<32;i++)rect(72+i*34,597,8,20,i%4?warm:accent)
 }else if(n===3){
  const halves=[ink,id===5?soft:accent]
  for(let i=0;i<2;i++){
   const x=i*600
   rect(x,0,600,675,halves[i])
   tag(x+51,48,425,i?'B   /   02':'A   /   01',i?ink:paper)
   const obj=s.items.length
   motif(x+300,295,154)
   if(i)for(const a of s.items.slice(obj)){
    if(a.color===halves[i])a.color=paper
    a.x=2*(x+300)-a.x-a.w;a.flipX=true
   }
   type(x+32,523,536,100,c.pair[i],60,i?ink:paper,c.theme.font,!serif,'center')
  }
 }else if(n===4){
  s.bg=id===3?soft:paper
  rect(0,0,27,675,mid)
  tag(90,62,795,category+'    /    '+issue,strong)
  type(80,132,140,186,'“',181,mid,'Georgia',true)
  type(202,205,923,273,c.quote,94,ink).italic=serif
  line(90,578,1025,ink)
 }else{
  s.bg=darkCover?ink:paper
  const fg=darkCover?paper:ink
  motif(600,198,135)
  type(65,382,1070,128,c.end,103,fg,c.theme.font,!serif,'center')
  type(80,559,1040,48,category.toUpperCase()+'   /   '+issue,25,fg,mono,true,'center')
 }
 // Keep each layered illustration together for easy repositioning.
 let group=0,run:Item[]=[]
 function finish(){
  if(run.length>=4){group++;for(const a of run)a.group=group}
  run=[]
 }
 for(const a of s.items){
  if(a.kind==='text'||a.kind==='chart'||a.w>=1100||a.h>=675)finish()
  else run.push(a)
 }
 finish()
 return s
}
export function collectionDeck(c:Design):Deck{
 return {format:'present1',name:c.name,theme:structuredClone(c.theme),slides:Array.from({length:6},(_,i)=>collectionPage(c,i))}
}


// Alternate inks follow the same dark, paper, highlight and supporting roles.
export function collectionVariants(c:Design,t:Translate):[string,string[]][]{
 if('brief' in c)return [0,1,2].map((i):[string,string[]]=>{const v=briefs(t)[(c.brief+i)%4];return [v.name,v.theme.colors]})
 if('photos' in c)return editorial(t).map((v):[string,string[]]=>[v.name,v.theme.colors]).sort(([a],[b])=>Number(b===c.name)-Number(a===c.name))
 const alternates=[
  [[t('Plasma','Plasma'),'180d27 fef3ff ff82c8 c771ff 9363f2 311945 f4daff 8d205e 65338f 452265'],[t('Ice','Hielo'),'041d30 f3fbff 82eeff 78baff 3883d2 0b3252 e0f6ff 07598e 275a7b 1c4162']],
  [[t('Riviera','Riviera'),'112c48 fcf7e1 bbdedb 669dbc 345d87 10283d d6e8df 224972 274866 1e4059'],[t('Rose','Rosa'),'502031 fff3e6 fbc5bc e27885 b34965 701e3b ffdfd1 833452 8c3845 59243a']],
  [[t('Olive','Oliva'),'2d351c fdf1cd eab159 97a361 747830 1e2818 f1dda4 55592d 4f5a33 384227'],[t('Orchard','Huerto'),'352044 fff5e1 f8aa84 ba8dc0 8a689f 2d143d fce2d7 694157 634776 4a305d']],
  [[t('Poster','Cartel'),'1b352f fff6db ffa778 f45646 326354 142722 d4ed72 295646 205548 1e493f'],[t('Pop','Pop'),'441a75 fff2f8 9beddc f95f80 7948ae 311654 ffc74a 723383 523179 3d2364']],
  [[t('Glacier','Glaciar'),'102f4e f3fdff ffe292 60bfc3 4289ad 235476 c7eeed 1b4067 284e67 172a40'],[t('Dusk','Anochecer'),'251539 fff3e5 ffcc89 d681ae 945389 572e70 fcc8c4 47255e 6d3a72 36163e']],
  [[t('Peach','Durazno'),'382740 fff8df ffdc57 f280ae 524dc0 56305d ffd8bb 6b2b4c 4a3455 2f1f4a'],[t('Sky','Cielo'),'212f57 fffae0 ffde6a 70cfaf 7857be 284d6c cbe6ff 234177 464293 172e62']],
  [[t('Jade','Jade'),'062c32 f1fffa 76e9c1 30ad91 157675 0a4147 cffaf2 0f6556 225f5b 174648'],[t('Ember','Brasa'),'321324 fff6ed ffba7b ea7266 ac4257 531e35 ffe0c1 76273a 7e444d 552e35']],
  [[t('Blueprint','Cianotipo'),'0b3161 f3f7ff c1dfff 9abde0 5287b6 153758 dbe9ff 285080 29588f 2b4065'],[t('Sepia','Sepia'),'432f20 fbf0db ebc9a2 c8a77f 997355 533720 f5e4c3 725237 655141 523921']]
 ]
 return [[t('Original','Original'),c.theme.colors],...alternates[c.id].map(([name,s]):[string,string[]]=>[name,s.split(' ').map(v=>'#'+v)])]
}
