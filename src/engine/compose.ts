import {reducedMotion} from './dom'
import {coral,cream,ink} from './colors'
import {box,decorate,masterDefaults,textInk} from './model'
import {morphSlide} from './navigation'
import {deck} from './session'
import {templateCards,themed,themes} from './templates'
import type {Deck,Item,Next,Slide,Theme,Translate} from './types'

export function composed(s:Slide){
 return decorate(s,deck.master,deck.slides.indexOf(s),deck.theme)
}
export function recolor<T extends Pick<Slide,'items'>&{bg?:string}>(s:T,theme:Theme,previous?:Theme){
 const convert=(c:string)=>{
  const key=c.toLowerCase()
  for(const palette of [previous?.colors,...themes]){
   if(!palette)continue
   const i=palette.findIndex(v=>v.toLowerCase()===key)
   if(i>=0&&i<10)return theme.colors[i]
  }
  return c
 }
 if(s.bg)s.bg=convert(s.bg)
 for(const a of s.items){
  if(a.kind!=='image')a.color=convert(a.color)
  if(a.nodeFill)a.nodeFill=convert(a.nodeFill)
  if(a.gradient)a.gradient=convert(a.gradient)
  if(a.outline)a.outline=convert(a.outline)
  if(a.kind==='text')a.font=theme.font
 }
 return s
}
export function starterDecks(t:Translate):Deck[]{
 const card=templateCards(t)
 const series:[string,string,string,number[],number][]=[
  [t('Project proposal','Propuesta de proyecto'),t('From idea\nto launch','De la idea al\nlanzamiento'),t('A plan for the next 90 days','Un plan para los próximos 90 días'),[0,6,4,11,2],1],
  [t('Quarterly review','Informe trimestral'),t('Quarterly\nreview','Balance\ntrimestral'),t('Results, lessons and next steps','Resultados, lecciones y próximos pasos'),[0,10,7,4,2],2],
  [t('Geometry lesson','Lección de geometría'),t('Shapes all\naround us','Figuras a\nnuestro alrededor'),t('Count the sides. Find the pattern.','Cuenta los lados. Encuentra el patrón.'),[0,1,9,2],0]
 ]
 return series.map(([name,title,subtitle,ids,palette],k):Deck=>{
  const slides=ids.map(id=>themed(card[id][1],palette))
  const theme={colors:themes[palette].slice(0,10),font:'Arial'}
  const texts=(i:number)=>slides.at(i)!.items.filter(a=>a.kind==='text')
  const intro=texts(0)
  intro[0].text=name.toUpperCase();intro[1].text=title;intro[2].text=subtitle
  if(k===0){
   texts(-1)[0].text=t('What should we\ntest first?','¿Qué probamos\nprimero?')
   slides[1].notes=t('Describe the current obstacle and the proposed change.','Describe el obstáculo actual y el cambio propuesto.')
  }else if(k===1){
   const [dark,light,gold,mid,deep]=theme.colors
   slides[0].bg=light
   slides[0].items=[
    box('rect',0,0,36,675,dark),box('rect',745,0,455,675,dark),
    box('rect',805,417,80,179,deep),box('rect',929,302,80,294,mid),box('rect',1053,165,80,431,gold),
    box('text',100,83,560,52,deep,t('REPORT   /   Q1','INFORME   /   T1'),30,true),
    box('text',96,196,607,274,dark,title,106,true),
    box('text',100,533,590,88,deep,subtitle,34)
   ]
   const data=slides[3]
   data.items=[box('text',78,55,1020,92,theme.colors[0],t('Monthly results','Resultados mensuales'),66,true),
    box('chart',80,177,1040,354,theme.colors[7],t('January\t24\nFebruary\t37\nMarch\t48','Enero\t24\nFebrero\t37\nMarzo\t48')),
    box('text',80,555,1030,44,theme.colors[0],t('Sample data · Edit this chart to add your results.','Datos de ejemplo · Edita este gráfico para añadir tus resultados.'),22)]
   data.items[1].variant='columns'
   texts(-1)[0].text=t('Priorities for\nnext quarter','Prioridades del\npróximo trimestre')
  }else{
   slides[0].bg=cream
   slides[0].items=[
    box('rect',0,0,1200,24,ink),box('oval',836,86,274,274,coral),
    box('rect',717,272,230,230,'#aa4825'),box('rect',947,502,253,173,ink),
    box('oval',779,330,112,112,cream),box('oval',988,550,70,70,cream),
    box('text',72,114,605,60,'#aa4825',name.toUpperCase(),29,true),
    box('text',70,220,625,250,ink,title,94,true),
    box('text',72,512,613,74,ink,subtitle,35)
   ]
   const s=slides[1]
   s.items=[box('text',75,65,1050,92,ink,t('Count each straight side','Cuenta cada lado recto'),68,true)]
   for(let i=0;i<3;i++){
    const x=95+365*i
    s.items.push(box(i?'rect':'oval',x,235,242,i===2?154:242,[ink,'#aa4825','#327966'][i]))
    s.items.push({...box('text',x,506,260,74,ink,i?t('4 sides','4 lados'):t('0 sides','0 lados'),42,true),step:true,effect:'fade',align:'center'})
   }
   s.notes=t('Ask for predictions before revealing each answer.','Pide predicciones antes de revelar cada respuesta.')
   texts(-1)[0].text=t('Which shapes can\nyou find at home?','¿Qué figuras ves\nen tu casa?')
  }
  return {name,slides,format:'present1',theme,master:{...masterDefaults(),numbers:true,skipFirst:true}}
 }).concat(interactiveDecks(t))
}
export function animateSlide(svg:SVGSVGElement,s:Slide,previous:Slide|undefined=deck.slides[deck.slides.indexOf(s)-1]){
 if(reducedMotion()||s.transition==='none')return
 if(s.transition==='morph')return morphSlide(svg,s,previous)
 const start=({fade:{opacity:0},slide:{transform:'translateX(35%)',opacity:0},lift:{transform:'translateY(40%)',opacity:0},zoom:{transform:'scale(.68)',opacity:0},wipe:{clipPath:'inset(0 100% 0 0)'},split:{clipPath:'inset(0 49.99%)'}} as Record<string,Keyframe>)[s.transition]
 svg.animate([start,{opacity:1,transform:'none',clipPath:'inset(0)'}],{duration:s.speed||500,easing:'ease-out'})
}
export function interactiveDecks(t:Translate):Deck[]{
 const slide=(bg:string,items:Item[],next?:Next):Slide=>({bg,items,notes:'',transition:'fade',...(next==null?{}:{next})})
 const rect=(x:number,y:number,w:number,h:number,c:string)=>box('rect',x,y,w,h,c)
 const disk=(x:number,y:number,d:number,c:string)=>box('oval',x,y,d,d,c)
 const text=(x:number,y:number,w:number,h:number,c:string,label:string,size=44,bold=true)=>box('text',x,y,w,h,c,label,size,bold)
 function link(x:number,y:number,w:number,c:string,label:string,jump:number):Item[]{
  const group=jump+1
  return [{...rect(x,y,w,80,c),jump,group},{...text(x+12,y+20,w-24,48,textInk(c),label,32),align:'center',group,jump}]
 }
 const card=(name:string,slides:Slide[]):Deck=>({name,format:'present1',slides})
 const back=t('Back to menu','Volver al menú'),more=t('Continue','Continuar')
 const full={x:600,y:337.5,zoom:1}
 const calm='#0d3942',sea='#5ad3b2',snow='#effaf6',blue='#26469d',sky='#cbdffd',gold='#f8be43',night='#211d35',lav='#c4b6ff'
 const portfolio=card(t('Design portfolio','Portafolio de diseño'),[
  slide(night,[
   text(74,64,650,48,lav,t('SELECTED WORK   /   01–02','PROYECTOS   /   01–02'),25),
   text(66,170,685,260,cream,t('Design\nportfolio','Portafolio\nde diseño'),111),
   rect(800,0,400,675,lav),disk(670,110,414,coral),disk(778,218,198,night),
   ...link(70,505,288,lav,t('Identity','Identidad'),1),...link(378,505,288,cream,t('Editorial','Editorial'),2)
  ],'choice'),
  slide(cream,[rect(565,0,635,675,night),disk(668,117,440,lav),disk(756,205,264,night),rect(870,115,38,445,coral),
   text(66,97,470,114,night,t('Identity','Identidad'),84),text(69,266,435,161,night,t('A mark built from\na circle and a line.','Una marca hecha con\nun círculo y una línea.'),41,false),...link(68,514,380,night,back,0)],'back'),
  slide(lav,[rect(75,55,424,563,cream),rect(111,98,350,22,night),text(110,140,360,300,night,'Aa',231),rect(111,472,350,59,coral),
   text(593,91,560,130,night,'Editorial',88),text(596,267,532,155,night,t('A spacious grid for\nlong-form reading.','Una retícula amplia para\nlecturas extensas.'),39,false),...link(596,514,394,night,back,0)],'back')
 ])
 const launch=card(t('Product launch','Lanzamiento de producto'),[
  slide(calm,[text(66,74,680,60,sea,t('PRODUCT PREVIEW','AVANCE DE PRODUCTO'),29),text(61,185,625,211,snow,'Orbit',161),
   text(72,430,597,132,snow,t('One place for every\nproject milestone.','Un lugar para cada\nhito del proyecto.'),44,false),
   disk(715,106,450,sea),disk(761,152,358,calm),disk(839,230,202,snow),
   {...disk(887,65,90,gold),path:[[158,78],[220,225],[165,385],[0,450],[-165,385],[-220,225],[-158,78],[0,0]],duration:4500,ease:'linear'}]),
  slide(snow,[text(68,62,1020,114,calm,t('A shorter handoff','Una entrega más sencilla'),76),
   box('diagram',68,218,1060,264,calm,t('Plan\nAssign\nDeliver','Planear\nAsignar\nEntregar')),
   {...text(70,538,1040,58,calm,t('Every milestone has an owner and a date.','Cada hito tiene responsable y fecha.'),37),step:true,effect:'sweep'}]),
  slide(calm,[text(70,77,1060,122,snow,t('Try it with one team','Prueba con un equipo'),76),
   box('table',76,224,1050,310,'#215668',t('Week\tAction\tOwner\n01\tChoose a project\tLead\n02\tRun a pilot\tTeam\n03\tReview results\tLead','Semana\tAcción\tResponsable\n01\tElegir proyecto\tLíder\n02\tPrueba piloto\tEquipo\n03\tEvaluar resultados\tLíder'))])
 ])
 const training=card(t('Decision exercise','Ejercicio de decisiones'),[
  slide(blue,[rect(0,0,28,675,gold),text(80,65,1050,54,sky,t('TEAM TRAINING   /   01','CAPACITACIÓN   /   01'),29),
   text(77,163,1055,190,'#ffffff',t('The brief is unclear.\nWhat do you do first?','El encargo no está claro.\n¿Qué haces primero?'),78),
   ...link(80,464,490,gold,t('Ask for an example','Pedir un ejemplo'),1),...link(602,464,498,sky,t('Start building','Empezar a construir'),2)],'choice'),
  slide(snow,[disk(819,105,298,sea),text(70,111,730,191,calm,t('Agree on the\noutcome first.','Acuerden primero\nel resultado.'),76),
   text(72,348,1014,98,calm,t('An example gives everyone a shared reference.','Un ejemplo da al equipo una referencia común.'),38,false),...link(72,507,377,calm,more,3)],3),
  slide(cream,[rect(809,107,286,284,gold),text(70,111,720,191,ink,t('A fast start can\nmean rework.','La prisa puede\nduplicar el trabajo.'),72),
   text(72,348,1014,98,ink,t('Which assumption would you check first?','¿Qué supuesto verificarías primero?'),38,false),...link(72,507,377,ink,t('Try again','Intentar de nuevo'),0)],0),
  slide(night,[text(78,68,950,57,gold,t('DISCUSSION','DEBATE'),28),text(72,187,1070,270,cream,t('What does “finished”\nmean for your team?','¿Qué significa «terminado»\npara tu equipo?'),86),...link(78,519,425,lav,t('Restart exercise','Repetir ejercicio'),0)],'end')
 ])
 const journey=card(t('Field expedition','Expedición de campo'),[
  slide('#f3e9d2',[disk(799,38,296,coral),box('hill',360,133,1040,590,'#6d9b77'),box('hill',-160,385,1350,372,calm),
   text(73,61,730,58,calm,t('FIELD JOURNAL','DIARIO DE CAMPO'),28),text(66,145,671,200,calm,t('Ridge to river','De la cima al río'),90),
   text(70,541,900,80,snow,t('Follow the journey of a drop of water.','Sigue el viaje de una gota de agua.'),36)]),
  slide(snow,[box('hill',96,117,885,552,'#6d9b77'),box('hill',602,326,806,353,calm),
   text(56,43,900,88,calm,t('Rain on the ridge','Lluvia en la cima'),55),
   {...disk(471,100,52,blue),path:[[0,90],[90,123],[170,227],[251,334],[367,412]],duration:3600,ease:'ease-in-out'}]),
  slide(calm,[text(74,80,1040,99,sea,t('One river, many paths','Un río, muchos caminos'),72),
   text(75,246,1010,206,snow,t('Where does rainwater go\nin your neighborhood?','¿Adónde va la lluvia\nen tu vecindario?'),68,false),...link(77,521,406,sea,t('Replay the journey','Repetir el viaje'),1)],'end')
 ])
 journey.slides[0].camera={from:{x:533,y:280,zoom:1.35},to:full,ms:2600}
 journey.slides[1].camera={from:full,to:{x:848,y:535,zoom:1.65},ms:3900}
 const workshop=card(t('Strategy workshop','Taller de estrategia'),[
  slide(gold,[rect(0,0,384,675,night),text(38,121,301,337,gold,'01',234),text(456,133,680,251,night,t('Choose a\npriority','Elige una\nprioridad'),98),
   text(459,493,641,96,night,t('A 30-minute team workshop','Un taller de equipo de 30 minutos'),39,false)]),
  slide(night,[text(69,72,1080,105,cream,t('Three rounds','Tres rondas'),76),...[
   t('05 min   ·   Write ideas alone','05 min   ·   Anota tus ideas'),t('10 min   ·   Compare in pairs','10 min   ·   Compara en parejas'),t('15 min   ·   Decide together','15 min   ·   Decidan en grupo')
  ].map((v,i)=>({...text(73,220+110*i,1050,92,i===1?gold:cream,v,53),step:true,effect:'rise'}))]),
  slide(cream,[text(67,74,1065,120,night,t('Capture the decision','Registra la decisión'),73),box('table',70,245,1060,286,night,t('Priority\tFirst action\tOwner\tDue date\nExample\tTest idea\tAlex\tFriday','Prioridad\tPrimera acción\tResponsable\tFecha\nEjemplo\tProbar idea\tAlex\tViernes'))])
 ])
 return [portfolio,launch,training,journey,workshop]
}
