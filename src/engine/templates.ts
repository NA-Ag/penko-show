import {coral,cream,ink} from './colors'
import {box,layout} from './model'
import type {Item,Slide,Translate} from './types'

export type Card=[name:string,slide:Slide]

export function templateCards(t:Translate){
 const cards=[t('Cover','Portada'),t('Three columns','Tres columnas'),t('Closing','Cierre'),t('Blank','En blanco')].map((name,i):Card=>[name,layout(i,t)])
 function card(name:string,bg:string){
  const slide:Slide={bg,items:[],transition:'fade',notes:''}
  cards.push([name,slide])
  return (...args:Parameters<typeof box>):Item=>{const a=box(...args);slide.items.push(a);return a}
 }
 const rust='#aa4825'
 let put=card(t('Timeline','Cronología'),cream)
 put('text',72,68,1020,100,ink,t('From idea to launch','De la idea al lanzamiento'),72,true)
 put('rect',100,300,998,5,rust)
 ;[t('Research','Investigar'),t('Prototype','Prototipar'),t('Test','Probar'),t('Launch','Lanzar')].forEach((label,i)=>{
  const x=88+i*269
  put('oval',x,274,58,58,rust)
  put('text',x,374,240,55,rust,'0'+(i+1),28,true)
  put('text',x,436,242,88,ink,label,41,true)
 })
 put=card(t('Quote','Cita'),ink)
 put('text',70,38,270,240,coral,'“',220,true).font='Georgia'
 Object.assign(put('text',120,215,973,246,cream,t('A better question can change\nthe direction of a project.','Una buena pregunta puede\ncambiar el rumbo de un proyecto.'),67),{font:'Georgia',italic:true})
 put('rect',125,542,65,5,coral)
 put('text',216,518,850,62,cream,t('Field journal','Diario de campo'),33)
 put=card(t('Comparison','Comparación'),ink)
 put('rect',600,0,600,675,cream)
 ;[t('Before','Antes'),t('After','Después')].forEach((label,i)=>{
  const x=64+i*600,c=i?ink:cream
  put('text',x,90,475,125,c,label,82,true)
  put('rect',x,250,115,8,i?rust:coral)
  put('text',x,345,488,210,c,i?t('One shared plan\nClear priorities\nTime to reflect','Un plan común\nPrioridades claras\nTiempo para pensar'):t('Scattered ideas\nCompeting goals\nLittle time to plan','Ideas dispersas\nMetas en conflicto\nPoco tiempo para planear'),40)
 })
 put=card(t('Key figure','Cifra clave'),cream)
 put('oval',-70,25,650,650,rust)
 put('text',50,222,455,235,cream,'75%',197,true)
 put('text',638,170,486,194,ink,t('Three out\nof four','Tres de\ncada cuatro'),77,true)
 put('text',642,413,485,105,rust,t('Replace this example with\nyour own data and source.','Sustituye el ejemplo por\ntus datos y la fuente.'),30)
 put=card(t('Section divider','Separador'),rust)
 put('text',66,68,690,95,cream,t('CHAPTER','CAPÍTULO'),36,true)
 put('text',63,350,710,220,cream,t('A new\nperspective','Otra forma\nde ver'),90,true)
 put('text',709,100,460,460,coral,'02',390,true)
 put=card(t('Question and reveal','Pregunta y respuesta'),cream)
 put('text',80,60,1030,80,rust,t('QUICK QUIZ','PREGUNTA RÁPIDA'),33,true)
 put('text',80,181,1020,158,ink,t('How many sides does\na hexagon have?','¿Cuántos lados tiene\nun hexágono?'),70,true)
 const answer=[put('rect',82,413,1030,162,ink),put('text',122,450,961,95,cream,t('Six sides','Seis lados'),64,true)]
 for(const a of answer)Object.assign(a,{step:true,effect:'rise',group:1})
 put=card(t('Agenda','Programa'),ink)
 put('text',68,78,442,120,cream,t('Today','Hoy'),94,true)
 put('oval',70,411,166,166,coral)
 ;[t('Opening question','Pregunta inicial'),t('What we found','Hallazgos'),t('Discussion','Debate'),t('Next steps','Próximos pasos')].forEach((label,i)=>{
  put('rect',490,91+i*128,628,2,coral)
  put('text',493,126+i*128,78,66,coral,'0'+(i+1),31,true)
  put('text',587,118+i*128,530,77,cream,label,46)
 })
 put=card(t('Two voices','Dos voces'),cream)
 put('text',75,62,1030,106,ink,t('Meet the team','Conoce al equipo'),76,true)
 ;[t('Research','Investigación'),t('Design','Diseño')].forEach((role,i)=>{
  const x=78+i*545,c=i?rust:ink
  put('rect',x,222,496,363,c)
  put('oval',x+38,262,124,124,coral)
  put('text',x+39,417,410,75,cream,i?'Sam':'Alex',55,true)
  put('text',x+39,500,410,52,cream,role,32)
 })
 return cards
}
/** Template colours: sunset, lagoon, twilight and monochrome. */
export const themes=[
 [ink,cream,coral,'#db6131','#9f3c2b','#642438','#ffdbc0','#aa4825','#ac462d','#813325'],
 ['#102e38','#ecfaf4','#80ebcc','#367c80','#215668','#0e2435','#c3e4df','#28646b','#17645d','#225861','#17645d'],
 ['#291e45','#fcf3ff','#ffc982','#915eb8','#58418b','#311c52','#ead8ff','#5a3a8b','#853c73','#4a335e','#763765'],
 ['#252525','#ffffff','#dddddd','#989898','#636363','#222222','#ededed','#404040','#575757','#262626','#555555']
]
export function themed(slide:Slide,n:number){
 const s=structuredClone(slide)
 if(n===0)return s
 const source=themes[0]
 const map=(c:string)=>themes[n][source.indexOf(c)]||c
 s.bg=map(s.bg)
 for(const a of s.items)a.color=map(a.color)
 return s
}
