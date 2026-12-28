import {box} from './model'
import {modelObject} from './models'
import type {Deck,Item,Next,RuleRow,Slide,Translate} from './types'

export function bounceLab(t:Translate):Deck{
 const title=t('Bounce lab','Laboratorio de rebotes'),bg='#fff3df',fg='#12344c'
 function trial(name:string,gravity:number,bounce:number):Slide{
  return {bg,transition:'none',notes:'',items:[
   {...box('text',68,26,625,72,fg,title,46,true),frames:[[480,35,0,-2,103],[930,0,0,0,100]]},
   {...box('text',670,40,455,54,fg,'g = '+gravity+'    /    e = '+bounce,28,true),align:'right'},
   {...box('live',90,105,1020,550,'#f97e52'),live:{type:'physics',title:name,speed:155,bounce,gravity,count:6}}
  ]}
 }
 return {format:'present1',name:title,slides:[
  trial(t('No gravity · Can a collision change direction?','Sin gravedad · ¿Puede un choque cambiar la dirección?'),0,1),
  trial(t('Gravity · Which ball hits the floor first?','Gravedad · ¿Qué bola toca primero el suelo?'),450,.85),
  trial(t('Less bounce · Where does the energy go?','Menos rebote · ¿Adónde va la energía?'),450,.38)
 ]}
}
export function launchLab(t:Translate):Deck{
 const night='#122a40',gold='#ffc371',white='#fff6df',mint='#76dfcf'
 const text=(x:number,y:number,w:number,h:number,c:string,v:string,size:number)=>box('text',x,y,w,h,c,v,size,true)
 const label=(n:number)=>text(68,45,605,42,gold,t('ORBITAL LAB','LABORATORIO ORBITAL')+'   /   0'+n,24)
 const score=()=>({...text(698,45,434,42,mint,t('Fuel [[FUEL]]   ·   Score [[SCORE]]','Combustible [[FUEL]]   ·   Puntos [[SCORE]]'),24),dynamic:true,align:'right'})
 const rule=(name:string,updates:RuleRow[],tests:RuleRow[]=[],once=false)=>({name,updates,tests,any:false,once})
 const card=(x:number,title:string,ok:boolean)=>{
  const updates:RuleRow[]=ok?[['FUEL','add',1],['SCORE','add',10]]:[['SCORE','subtract',3]]
  return {...text(x,309,255,90,white,title,52),align:'center',rule:rule(title,updates,[],true)}
 }
 const slide=(n:number,items:Item[],next:Next='choice'):Slide=>({bg:night,transition:'fade',notes:'',next,items:[label(n),score(),...items]})
 const go=(name:string,jump:number,tests:RuleRow[],updates:RuleRow[]=[])=>({...text(68,535,660,80,gold,name+'   →',40),rule:rule(name,updates,tests),jump})
 const launch=t('Start countdown','Iniciar cuenta regresiva')
 return {name:t('Launch lab','Misión espacial'),format:'present1',slides:[
  slide(1,[
   text(66,117,1060,95,white,t('Find two ways to make 12','Encuentra dos formas de obtener 12'),64),
   text(70,213,1060,62,mint,t('Each correct choice adds one fuel cell. You need two.','Cada acierto añade una celda de combustible. Necesitas dos.'),30),
   ...[68,464,860].flatMap((x,i)=>[box('rect',x,278,255,145,'#204660'),card(x,['3 × 4','7 + 4','18 − 6'][i],i!==1)]),
   text(68,452,1030,60,white,t('Correct +10   /   Incorrect −3   /   One attempt per card','Acierto +10   /   Error −3   /   Un intento por tarjeta'),25),
   go(t('Open launch pad','Abrir plataforma'),1,[['FUEL','>=',2]])
  ]),
  slide(2,[
   text(68,123,620,108,white,t('Ready for liftoff','Todo listo para despegar'),62),
   {...text(68,241,572,105,mint,'T − [[TIME]]',83),dynamic:true},
   {...text(68,394,605,80,white,launch,37),rule:rule(launch,[['READY','set',1],['BONUS','set',5],['TIME','timer',3]],[],true)},
   {...modelObject('rocket'),x:700,y:120,w:430,h:460,pitch:7,spin:true},
   go(t('Launch','Despegar'),2,[['READY','=',1],['TIME','=',0]],[['SCORE','add','BONUS'],['BONUS','set',0]])
  ]),
  slide(3,[
   text(68,154,615,99,white,t('In orbit!','¡En órbita!'),76),
   {...text(68,285,600,106,gold,t('Score  [[SCORE]] / 25','Puntos  [[SCORE]] / 25'),56),dynamic:true},
   text(68,433,560,115,mint,t('3 × 4 = 12\n18 − 6 = 12','3 × 4 = 12\n18 − 6 = 12'),37),
   {...box('art',679,127,440,440,'#e56e47'),asset:'night'}
  ],'end')
 ]}
}
export function gardenLab(t:Translate):Deck{
 const bg='#fff4de',deep='#173849',green='#166656',orange='#b84b24'
 const text=(x:number,y:number,w:number,h:number,c:string,str:string,size:number)=>box('text',x,y,w,h,c,str,size,true)
 const art=(asset:string,x:number,y:number,d:number,color:string):Item=>({...box('art',x,y,d,d,color),asset})
 const piece=(asset:string,x:number,y:number,c:string,key:number,name:string):Item=>({...art(asset,x,y,110,c),drop:{key,name},rule:{name,tests:[],any:false,once:true,updates:[['GROW','add',1]]}})
 const circle=(x:number,y:number,key:number)=>({...box('oval',x,y,150,150,'#d4e8d3'),layerKey:key,group:key})
 const next=t('Visit the garden','Visita el jardín')
 const first:Slide={bg,transition:'none',notes:'',next:'choice',items:[
  text(64,45,740,46,green,t('PENKO   /   GARDEN LAB','PENKO   /   JARDÍN'),28),
  {...text(882,44,270,50,orange,t('Growth [[GROW]] / 2','Crecimiento [[GROW]] / 2'),27),dynamic:true},
  text(60,102,1080,82,deep,t('Help the seedling grow','Ayuda a crecer al brote'),64),
  text(65,193,1070,50,green,t('Drag each picture to its circle, or use the arrow keys and Enter.','Lleva las imágenes a sus círculos con el ratón, el dedo o las flechas e Intro.'),28),
  circle(470,260,1),circle(470,436,2),
  {...text(649,312,200,60,deep,t('Sunlight','Luz solar'),34),group:1},
  {...text(649,490,200,60,deep,t('Water','Agua'),34),group:2},
  {...art('plant',908,358,140,orange),drive:{scale:['GROW',42],y:['GROW',-18],angle:['GROW',-4]}},
  piece('sea',145,280,'#2581a4',2,t('Water token','Ficha de agua')),
  piece('sun',145,456,orange,1,t('Sun token','Ficha de sol')),
  {...text(853,554,316,64,green,next+' →',29),jump:1,rule:{name:next,tests:[['GROW','>=',2]],updates:[],any:false,once:false}}
 ]}
 const second:Slide={bg:deep,transition:'fade',notes:'',items:[
  text(74,94,600,86,'#ffca74',t('Look at it grow!','¡Mira cómo crece!'),62),
  text(78,238,545,180,bg,t('A plant uses sunlight, water\nand carbon dioxide to make\nits own food.','La planta usa luz solar, agua\ny dióxido de carbono para\nproducir su alimento.'),36),
  art('sun',936,56,135,'#ffcb69'),art('plant',661,167,418,'#ff984c'),
  {...text(78,509,520,73,'#91dec4',t('Return to the lab','Volver al jardín')+' →',34),jump:0}
 ]}
 return {format:'present1',name:t('Garden lab','Jardín interactivo'),slides:[first,second]}
}
export function atlasExample(t:Translate):Deck{
 const titles=[t('Mountain trail','Ruta de montaña'),t('Ocean currents','Corrientes marinas'),t('Night sky','Cielo nocturno'),t('Forest floor','Suelo del bosque')]
 const lines=[t('Look for the ridge.\nWhere would rain flow?','Busca la cresta.\n¿Por dónde bajaría la lluvia?'),t('Follow the waves.\nWhat moves the water?','Sigue las olas.\n¿Qué mueve el agua?'),t('Watch the stars.\nWhich ones seem to move?','Observa las estrellas.\n¿Cuáles parecen moverse?'),t('Find a seedling.\nWhat helps it grow?','Busca un brote.\n¿Qué le ayuda a crecer?')]
 return {name:t('Nature atlas','Atlas natural'),format:'present1',openMap:true,slides:titles.map((title,i)=>{
  const bg=['#ffe5c5','#c9efe8','#22213d','#e0edc9'][i],fg=i===2?'#fff5de':'#17354b'
  return {pin:{title,x:i%2*295+(i>1?46:0),y:Math.floor(i/2)*212},bg,notes:'',transition:'fade',items:[
   box('text',74,76,620,56,fg,'0'+(i+1)+'   /   '+t('FIELD NOTES','NOTAS DE CAMPO'),30,true),
   box('text',70,182,633,100,fg,title,72,true),
   box('text',75,330,635,142,fg,lines[i],41),
   box('text',75,556,593,63,fg,t('M   ·   Explore the map','M   ·   Explora el mapa'),29,true),
   {...box('art',708,113,432,432,['#db6434','#1c92b0','#cc6748','#e9813a'][i]),asset:['peaks','sea','night','plant'][i]}
  ]}
 })}
}
export function actionExample(t:Translate):Slide{
 const s:Slide={bg:'#122f41',transition:'fade',notes:'',items:[]}
 const text=(x:number,y:number,w:number,h:number,c:string,value:string,size:number)=>box('text',x,y,w,h,c,value,size,true)
 s.items.push(text(70,58,1050,60,'#f3b069',t('FIELD GUIDE   /   01','GUÍA DE CAMPO   /   01'),24),
  text(70,132,1050,100,'#ffffff',t('Explore the landscape','Explora el paisaje'),66))
 const labels=[t('Mountains','Montañas'),t('Ocean','Océano'),t('Orbit','Órbita')]
 const notes=[t('Follow the ridge.','Sigue la cresta.'),t('Trace the waves.','Sigue las olas.'),t('Look beyond Earth.','Mira más allá de la Tierra.')]
 labels.forEach((name,i)=>{
  const y=280+i*94
  const control={mode:'solo',keys:[2*i+1,2*i+2],conceal:i!==0,name}
  s.items.push({...text(76,y,380,70,'#ffce91','0'+(i+1)+'   /   '+name,42),trigger:control},
   {...box('art',625,208,320,320,'#e97646'),asset:['peaks','sea','night'][i],layerKey:2*i+1},
   {...text(495,545,580,70,'#ffffff',notes[i],36),align:'center',layerKey:2*i+2})
 })
 return s
}
