// Original drawings. Rasterise only the chosen design for portable slide files.
import {context} from './dom'
import type {Point} from './types'

export const drawingSets:[en:string,es:string,names:[string,string][]][]=[
 ['Education','Educación',[
 ['Atomic model','Modelo atómico'],['DNA helix','Hélice de ADN'],['Water molecule','Molécula de agua'],['Plant cell','Célula vegetal'],['Ringed planet','Planeta con anillos'],['Lunar phases','Fases lunares'],['Layers of Earth','Capas de la Tierra'],['Solar eclipse','Eclipse solar'],
 ['Right triangle','Triángulo rectángulo'],['Number line','Recta numérica'],['Fractions','Fracciones'],['Venn diagram','Diagrama de Venn'],['Sine wave','Onda sinusoidal'],['Coordinate plane','Plano cartesiano'],['Unit circle','Circunferencia unitaria'],['Place value','Valor posicional'],
 ['Abacus','Ábaco'],['Open circuit','Circuito abierto'],['Magnet','Imán'],['Pendulum','Péndulo'],['Convex lens','Lente convexa'],['Test tubes','Tubos de ensayo'],['Bar graph','Gráfica de barras'],['Binary tree','Árbol binario']]],
 ['Decorations','Adornos',[
 ['Rosette','Roseta'],['Sun rays','Rayos de sol'],['Scallop seal','Sello ondulado'],['Compass star','Estrella polar'],['Pinwheel','Molinillo'],['Flower','Flor'],['Fan','Abanico'],['Orbit rings','Anillos orbitales'],
 ['Corner flourish','Esquina floral'],['Ribbon','Cinta'],['Double arch','Arco doble'],['Sparkles','Destellos'],['Woven tile','Mosaico tejido'],['Confetti','Confeti'],['Dotted spiral','Espiral de puntos'],['Laurel wreath','Corona de laurel']]],
 ['Backgrounds','Fondos',[
 ['Tide','Marea'],['Dune','Duna'],['Sunrise','Amanecer'],['Summit mist','Niebla de montaña'],['Blueprint','Plano técnico'],['Dot paper','Papel punteado'],['Window light','Luz de ventana'],['Aurora','Aurora'],
 ['Halftone fade','Trama degradada'],['Vintage stripes','Franjas retro'],['Corner arcs','Arcos de esquina'],['Folded paper','Papel plegado'],['Art deco','Art déco'],['Botanical border','Borde botánico'],['Constellations','Constelaciones'],['Woven linen','Lino tejido']]]
]
export function drawResource(group:number,id:number,tint:string,dark:boolean,width:number,value?:number,parts?:number){
 const canvas=document.createElement('canvas'),g=context(canvas)
 const wide=group===2,W=wide?640:360,H=360
 canvas.width=width;canvas.height=Math.round(width*H/W)
 g.scale(width/W,width/W);g.lineCap=g.lineJoin='round'
 const a=tint,b=dark?'#fbf2df':'#15364b',c='#65c3ab',d='#f6bc55',paper=dark?'#112539':'#fff9ee'
 const tau=Math.PI*2,{sin,cos}=Math
 const times=<T,>(n:number,f:(i:number)=>T)=>Array.from({length:n},(_,i)=>f(i))
 const fill=(color:string)=>{g.fillStyle=color;g.fill()}
 const rect=(x:number,y:number,w:number,h:number,col:string|CanvasGradient)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 const ellipse=(x:number,y:number,r:number,h:number,col:string,rot=0,stroke=0)=>{
  g.beginPath();g.ellipse(x,y,r,h,rot,0,tau)
  if(stroke){g.strokeStyle=col;g.lineWidth=stroke;g.stroke()}else fill(col)
 }
 const dot=(x:number,y:number,r:number,col:string)=>ellipse(x,y,r,r,col)
 const path=(pts:Point[],col:string,line=0)=>{
  g.beginPath();for(const [x,y] of pts)g.lineTo(x,y)
  if(line){g.strokeStyle=col;g.lineWidth=line;g.stroke()}else fill(col)
 }
 const line=(x:number,y:number,X:number,Y:number,col=b,size=5)=>path([[x,y],[X,Y]],col,size)
 const polar=(r:number,t:number,x=180,y=180):Point=>[x+r*cos(t),y+r*sin(t)]
 const wheel=<T,>(n:number,f:(t:number,i:number)=>T)=>times(n,i=>f(i*tau/n,i))
 const star=(x:number,y:number,r:number,n:number,col:string)=>path(wheel(n*2,(t,i)=>polar(i%2?r*.29:r,t,x,y)),col)
 const label=(s:string|number,x:number,y:number)=>{g.font='bold 22px Arial';g.textAlign='center';g.fillStyle=b;g.fillText(String(s),x,y)}
 const axes=()=>{line(20,180,340,180);line(180,20,180,340)}
 const orbit=(r:number,col:string,w=4)=>ellipse(180,180,r,r,col,0,w)
 if(group===0)switch(id){
 case 0:wheel(3,t=>{ellipse(180,180,150,54,b,t,5);dot(...polar(150,t),13,c)});dot(180,180,30,a);break
 case 1:{
  const strand=(k:number)=>times(161,(i):Point=>[180+k*82*sin(i*tau/100),20+i*2])
  const u=strand(1),v=strand(-1)
  for(let i=4;i<161;i+=8)path([u[i],v[i]],i%16===4?c:d,6)
  path(u,a,12);path(v,b,12);break}
 case 2:for(const x of [58,302]){line(x,238,180,145,b,24);dot(x,238,43,c);label('H',x,245)}dot(180,145,81,a);dot(180,145,21,paper);label('O',180,153);break
 case 3:rect(35,49,290,262,b);rect(44,58,272,244,c);ellipse(200,180,90,80,paper);dot(97,188,42,a);dot(97,188,17,d);times(4,i=>{for(const y of [84,276])ellipse(86+63*i,y,23,10,b,.28)});break
 case 4:dot(180,180,103,a);ellipse(180,180,166,40,d,-.38,14);dot(291,46,17,c);break
 case 5:times(8,i=>{
  const x=57+i%4*82,y=i<4?110:250
  dot(x,y,37,'#182c47')
  g.beginPath()
  const k=cos(i*tau/8),side=i<=4?1:-1
  g.arc(x,y,36,-tau/4,tau/4,side<0)
  g.ellipse(x,y,36*Math.abs(k),36,0,tau/4,-tau/4,side*k>0)
  fill(d);ellipse(x,y,37,37,a,0,2)
 });break
 case 6:[b,c,a,d].forEach((v,i)=>dot(180,180,[150,136,78,42][i],v));break
 case 7:dot(180,180,135,d);dot(180,180,125,a);dot(165,180,124,'#132738');break
 case 8:path([[40,300],[40,68],[319,300],[40,300]],a,9);path([[40,264],[76,264],[76,300]],b,5);label('a',20,190);label('b',180,328);label('c',193,158);break
 case 9:line(20,180,340,180);times(7,i=>{const x=30+i*50;line(x,163,x,197,i===3?a:b);label(i-3,x,231)});dot(180,180,11,a);break
 case 10:{const n=parts??8;times(n,i=>{g.beginPath();g.moveTo(180,180);g.arc(180,180,144,i*tau/n+.018,(i+1)*tau/n-.018);fill(i<(value??3)?a:c)});break}
 case 11:g.globalAlpha=.75;dot(122,180,106,a);dot(238,180,106,c);break
 case 12:line(20,180,340,180);path(times(321,i=>[20+i,180-98*sin(i*tau/160)]),a,9);break
 case 13:times(11,i=>{const v=30+i*30;line(30,v,330,v,c,1);line(v,30,v,330,c,1)});axes();dot(270,120,10,a);break
 case 14:axes();orbit(139,a,6);path([[180,180],[278,82],[278,180]],c,6);dot(278,82,10,a);break
 case 15:times(10,i=>times(10,j=>rect(31+i*30,31+j*30,27,27,j*10+i<(value??25)?a:c)));break
 case 16:times(5,i=>{line(35,54+i*62,325,54+i*62);times(5,j=>{const on=i*5+j<(value??10);dot(60+34*j+(on?0:104),54+i*62,16,on?a:c)})});for(const x of [35,325])rect(x-7,25,14,310,b);break
 case 17:path([[142,80],[57,80],[57,280],[160,280]],b,6);path([[218,80],[303,80],[303,280],[200,280]],b,6);line(160,241,160,319,a,8);line(200,260,200,300,a,8);line(142,80,205,34,a,8);for(const x of [142,218])dot(x,80,10,c);break
 case 18:g.beginPath();g.arc(180,176,96,0,Math.PI);g.lineWidth=67;g.strokeStyle=a;g.stroke();for(const x of [84,276]){rect(x-33,62,66,114,a);rect(x-33,42,66,61,b)}break
 case 19:line(70,48,290,48,b,12);line(180,48,180,296,c,3);line(180,48,291,270);dot(291,270,31,a);dot(180,48,11,d);break
 case 20:ellipse(180,180,35,142,c);times(3,i=>path([[22,80+i*100],[180,80+i*100],[281,180],[340,238-i*58]],a,5));break
 case 21:times(3,i=>{const x=75+i*105,y=100+i*49;line(x,66,x,276,b,70);line(x,63,x,276,paper,60);line(x,y,x,276,[a,c,d][i],50);line(x-40,48,x+40,48,b,9)});break
 case 22:[95,162,118,246].forEach((h,i)=>rect(41+i*75,307-h,53,h,i===3?a:c));line(25,307,335,307);break
 case 23:times(3,k=>times(2**k,i=>{const x=(i+.5)*360/2**k,y=51+125*k;if(k<2)for(const sign of [-1,1])line(x,y,x+sign*90/2**k,y+125,b,5);dot(x,y,28,[a,d,c][k])}));break
 }
 if(group===1)switch(id){
 case 0:wheel(18,t=>ellipse(...polar(69,t),83,23,a,t,3));dot(180,180,23,d);break
 case 1:wheel(30,(t,i)=>path([polar(70,t),polar(i%2?120:154,t)],a,7));dot(180,180,51,d);break
 case 2:wheel(17,t=>dot(...polar(128,t),25,a));dot(180,180,129,a);orbit(107,paper,4);break
 case 3:star(180,180,154,8,a);star(180,180,115,4,d);dot(180,180,19,b);break
 case 4:wheel(12,(t,i)=>path([[180,180],polar(154,t),polar(132,t+.47)],i%2?a:c));break
 case 5:wheel(8,t=>ellipse(...polar(82,t),75,31,a,t));dot(180,180,41,d);break
 case 6:times(21,i=>path([[180,275],polar(236,-Math.PI*.72-i*.078,180,275)],i%2?c:a,9));break
 case 7:wheel(5,t=>ellipse(180,180,157,86,a,t,5));break
 case 8:for(const flip of [0,1])times(7,i=>{const x=62+i*38,y=292-i*6;ellipse(flip?360-y:x,flip?360-x:y,39,12,a,-.78)});break
 case 9:path([[10,125],[350,125],[310,180],[350,235],[10,235],[50,180]],a);rect(66,107,228,113,b);rect(66,99,228,108,c);break
 case 10:times(5,i=>{g.beginPath();g.arc(180,185,145-i*25,Math.PI,tau);g.strokeStyle=i%2?d:a;g.lineWidth=17;g.stroke();for(const sign of [-1,1])line(180+sign*(145-i*25),185,180+sign*(145-i*25),314,i%2?d:a,17)});break
 case 11:star(130,213,118,4,a);star(250,92,71,4,d);star(288,267,43,4,c);break
 case 12:times(6,i=>times(6,j=>{const x=34+i*49,y=34+j*49;line(x,y+(i+j)%2*43,x+43,y+43-(i+j)%2*43,i%2?a:c,12)}));break
 case 13:times(48,i=>ellipse(30+i*173%300,30+i*i*71%300,13,5,[a,c,d][i%3],i));break
 case 14:times(125,i=>dot(...polar(i*1.19,i*.31),2+i*.045,a));break
 case 15:for(const side of [-1,1])times(11,i=>{const t=1.42-i*.237;ellipse(180+side*127*cos(t),180+130*sin(t),32,11,a,side*(t+.93))});break
 }
 if(wide){
  rect(0,0,W,H,paper)
  switch(id){
  case 0:case 1:case 2:case 3:
   if(id===2)dot(481,204,77,d)
   times(5,i=>{
    const y=218+i*31
    g.globalAlpha=.32+i*.13
    const pts=times(129,(j):Point=>[j*5,y+(id===3?Math.abs(j%34-17)*4-37:36*sin(j*.049+i*.7+id)+11*cos(j*.094+i))])
    path([[0,H],...pts,[W,H]],id===1?[d,a,d,a,b][i]:[c,a,c,b,b][i])
   });break
  case 4:case 5:g.globalAlpha=.4
   times(33,i=>{
    if(id===4){line(i*20,0,i*20,360,a,i%5?.55:1.4);if(i<19)line(0,i*20,640,i*20,a,i%5?.55:1.4)}
    else times(19,j=>dot(i*20,j*20,1.45,a))
   });break
  case 6:g.globalAlpha=.18;times(12,i=>{const x=i*67;path([[x,0],[x+34,0],[x-130,360],[x-164,360]],a)});break
  case 7:for(const [x,y,col] of [[620,0,a],[450,385,c],[0,420,d]] as [number,number,string][]){
   const grad=g.createRadialGradient(x,y,0,x,y,324);grad.addColorStop(0,col);grad.addColorStop(1,col+'00');rect(0,0,W,H,grad)
  }break
  case 8:times(26,i=>times(25,j=>dot(640-i*15,j*15,7*(1-i/26)**2,a)));break
  case 9:times(6,i=>{g.beginPath();g.moveTo(0,308+i*13);g.bezierCurveTo(500,308+i*13,400,-80,665,74+i*13);g.strokeStyle=[a,d,c,b,a,d][i];g.lineWidth=12;g.stroke()});break
  case 10:for(const [x,y] of [[0,0],[640,360]])times(17,i=>ellipse(x,y,14+i*12,14+i*12,a,0,3));break
  case 11:path([[420,0],[640,0],[640,360]],a);path([[280,360],[640,360],[640,145]],c);path([[555,195],[640,145],[640,360]],b);break
  case 12:times(8,i=>{const s=i*5;path([[0,135+s],[98+s,37],[542-s,37],[640,135+s]],a,1.3);path([[0,225-s],[98+s,323],[542-s,323],[640,225-s]],a,1.3)});break
  case 13:for(const x of [0,640])times(13,i=>ellipse(x,i*30,115,17,i%2?a:c,x?1:-1));break
  case 14:times(7,i=>{const p=times(6,(j):Point=>[458+cos(j+i)*163,(i*81+j*127)%360]);g.globalAlpha=.32;path(p,a,1);g.globalAlpha=1;for(const pt of p)dot(...pt,3,a)});break
  case 15:g.globalAlpha=.13;times(214,i=>{line(i*3,0,i*3,360,a,.8);if(i<120)line(0,i*3,640,i*3,b,.6)});break
  }
 }
 return canvas
}
