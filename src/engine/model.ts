import {activityParts,checkActivity} from './activities'
import {artImage,artList} from './art'
import {clipValid} from './clips'
import {coral,cream,ink} from './colors'
import {showCues} from './cues'
import {setAttributes,svgNS} from './dom'
import {fitSize,fitText} from './measure'
import {checkModel,modelImage} from './models'
import type {Artwork,Box,CameraFrame,DataKind,Deck,Frame,Item,Kind,LiveItem,Master,ModelItem,Point,Rule,Slide,Theme,Translate} from './types'

export const box=(kind:Kind,x:number,y:number,w:number,h:number,color:string,text='',size=44,bold=false):Item=>({kind,x,y,w,h,color,text,size,bold})
export function textInk(bg:string){
 const [r,g,b]=bg.slice(1).match(/../g)!.map(hex=>parseInt(hex,16))
 return .299*r+.587*g+.114*b<145?cream:ink
}
export function layout(type:number,t:Translate):Slide{
 const title=(s:string,c=ink)=>box('text',76,88,1050,120,c,s,76,true)
 const slide:Slide={bg:cream,notes:'',transition:'fade',items:[]}
 if(type===0){
  slide.bg=ink
  slide.items=[box('oval',790,94,292,292,coral),box('hill',466,225,950,450,'#db6131'),box('hill',-180,391,1130,310,'#9f3c2b'),box('hill',572,412,880,290,'#642438'),
   box('text',78,81,600,50,coral,t('FIELD NOTES   /   01','CUADERNO   /   01'),24,true),
   box('text',74,176,680,245,cream,t('Beyond the\nhorizon','Más allá del\nhorizonte'),98,true),
   box('text',80,445,615,65,'#ffdbc0',t('A journey into the unknown','Un viaje hacia lo desconocido'),32)]
 }else if(type===1){
  slide.items=[title(t('The route','La ruta'))]
  ;[t('Explore','Explorar'),t('Discover','Descubrir'),t('Share','Compartir')].forEach((s,i)=>{
   const x=76+i*360
   slide.items.push(box('rect',x,272,323,249,[ink,'#aa4825','#ac462d'][i]),box('text',x+25,302,200,50,cream,'0'+(i+1),28),box('text',x+25,426,285,80,cream,s,47,true))
  })
 }else if(type===2){
  slide.bg='#813325'
  slide.items=[box('oval',940,-180,436,436,coral),box('text',80,145,1010,340,cream,t('Where will we\ngo next?','¿A dónde iremos\nahora?'),94,true),box('rect',86,532,176,10,coral)]
 }
 return slide
}
export function pack(deck:Deck){
 const assets:string[]=[],lookup=new Map<string,number>()
 function asset(data:string){
  if(!lookup.has(data)){lookup.set(data,assets.length);assets.push(data)}
  return lookup.get(data)!
 }
 const encode=<T extends {items:Item[]}>(s:T)=>({...s,items:s.items.map(a=>{
  if(a.kind!=='image')return a
  // Files hold each picture once and refer to it by position.
  return {...a,text:asset(a.text),...(a.paintLayers?{paintLayers:a.paintLayers.map(l=>({...l,data:asset(l.data)}))}:{})}
 })})
 const slides=deck.slides.map(encode)
 const master=deck.master?encode(deck.master):undefined
 return JSON.stringify({...deck,slides,master,assets})
}
export const parseDeck=(str:string):Deck=>{
 const d=JSON.parse(str) as Deck&{assets?:string[]},color=(c:unknown)=>typeof c==='string'&&/^#[\da-f]{6}$/i.test(c)
 if(d.format!=='present1'||typeof d.name!=='string'||!Array.isArray(d.slides)||!d.slides.length||d.slides.length>500)throw Error()
 if(d.openMap!==undefined&&typeof d.openMap!=='boolean')throw Error()
 if(d.theme)validateTheme(d.theme)
 if(d.master){
  const m=d.master
  if(!Array.isArray(m.items)||m.items.length>32||typeof m.footer!=='string'||m.footer.length>100||!(['numbers','rule','skipFirst'] as const).every(k=>typeof m[k]==='boolean'))throw Error()
 }
 for(const s of [...d.slides,...(d.master?[{bg:ink,notes:'',transition:'none',items:d.master.items}]:[])] as Slide[]){
  if(s.cue!==undefined&&!showCues.some(r=>r[0]===s.cue))throw Error()
  if(s.tracks!==undefined&&(!Array.isArray(s.tracks)||s.tracks.length>3||!s.tracks.every(clipValid)||new Set(s.tracks.map(c=>c.role)).size!==s.tracks.length))throw Error()
  if(s.pin!==undefined){
   const p=s.pin
   if(!p||typeof p.title!=='string'||!p.title.trim()||p.title.length>70||![p.x,p.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=1e6))throw Error()
  }
  delete s.under;delete s.over
  if(s.next!=null&&!['choice','end','back'].includes(s.next as string)&&(!Number.isInteger(s.next)||!d.slides[s.next as number]))throw Error()
  if(s.camera){
   const {from,to,ms}=s.camera
   if(!Number.isInteger(ms)||ms<250||ms>30000||![from,to].every(f=>f&&[f.x,f.y,f.zoom].every(Number.isFinite)&&f.x>=0&&f.x<=1200&&f.y>=0&&f.y<=675&&f.zoom>=1&&f.zoom<=4))throw Error()
  }
  if(s.hideMaster!=null&&typeof s.hideMaster!=='boolean'||s.speed!=null&&(!Number.isInteger(s.speed)||s.speed<100||s.speed>3000))throw Error()
  if(!color(s.bg)||typeof s.notes!=='string'||!['slide','fade','none','wipe','zoom','lift','split','morph'].includes(s.transition)||!Array.isArray(s.items)||s.items.length>200)throw Error()
  const ids=new Set<number|undefined>()
  for(const {layerKey:k} of s.items)if(k!==undefined){
   if(!Number.isSafeInteger(k)||k<1||ids.has(k))throw Error()
   ids.add(k)
  }
  const controlled=new Set<number>()
  for(const a of s.items){
   if(a.alt!==undefined&&(typeof a.alt!=='string'||a.alt.length>500))throw Error()
   if(a.nodeFill!==undefined&&(a.kind!=='text'||!color(a.nodeFill)))throw Error()
   if(a.incoming!==undefined&&(!Array.isArray(a.incoming)||a.incoming.length>16||a.incoming.some(e=>!e||!ids.has(e.from)||e.from===a.layerKey||!['elbow','straight'].includes(e.route)||typeof e.arrow!=='boolean'||!color(e.color))))throw Error()
   if(a.drop!==undefined){
    const p=a.drop
    if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||![-1,0].includes(p.key)&&(!ids.has(p.key)||a.layerKey===p.key)||a.drive||a.jump!=null||a.trigger||['model','live'].includes(a.kind))throw Error()
   }
   if(a.drive!==undefined){
    if(!a.drive||!Object.keys(a.drive).length)throw Error()
    for(const [k,v] of Object.entries(a.drive))if(!['x','y','angle','scale'].includes(k)||!Array.isArray(v)||v.length!==2||typeof v[0]!=='string'||!/^[A-Z]{1,24}$/.test(v[0])||!Number.isFinite(v[1])||Math.abs(v[1])>5000)throw Error()
   }
   if(a.outputVar!==undefined&&(a.kind!=='live'||typeof a.outputVar!=='string'||!/^[A-Z]{1,24}$/.test(a.outputVar)||typeof a.outputInput!=='boolean'))throw Error()
   if(a.rule!==undefined&&(!validRule(a.rule)||['model','live'].includes(a.kind)))throw Error()
   if(a.dynamic!==undefined&&(typeof a.dynamic!=='boolean'||a.kind!=='text'))throw Error()
   if(a.flow!==undefined){
    const f=a.flow
    if(a.kind!=='live'||a.live?.type!=='script'||!f||!Array.isArray(f.keys)||f.keys.length!==2||!Array.isArray(f.flags)||f.flags.length!==21||!f.flags.every(n=>n===0||n===1))throw Error()
    if(f.positions!==undefined&&(!Array.isArray(f.positions)||f.positions.length!==4||!f.positions.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=900))))throw Error()
    for(const k of f.keys)if(k!==null){
     if(!ids.has(k)||controlled.has(k)||k===a.layerKey)throw Error()
     controlled.add(k)
    }
   }
   if(a.trigger!==undefined){
    const r=a.trigger
    if(!r||!['show','hide','toggle','solo','reset'].includes(r.mode)||typeof r.name!=='string'||!r.name.trim()||r.name.length>80||typeof r.conceal!=='boolean'||!Array.isArray(r.keys)||r.keys.length>200||new Set(r.keys).size!==r.keys.length||(r.mode==='reset')!==(r.keys.length===0)||r.keys.some(k=>!ids.has(k)||k===a.layerKey)||a.jump!=null||['model','live'].includes(a.kind))throw Error()
   }
   for(const key of ['locked','hidden','flipX','flipY','shadow'] as const)if(a[key]!=null&&typeof a[key]!=='boolean')throw Error()
   for(const [key,min,max] of [['angle',-360,360],['opacity',0,100],['stroke',0,40],['gradientAngle',0,360]] as const){
    const n=a[key]
    if(n!=null&&(!Number.isFinite(n)||n<min||n>max))throw Error()
   }
   for(const key of ['gradient','outline'] as const)if(a[key]!=null&&!color(a[key]))throw Error()
   if(a.kind==='vector'&&(typeof a.closed!=='boolean'||!Array.isArray(a.vertices)||a.vertices.length<(a.closed?3:2)||a.vertices.length>512||!a.vertices.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1000))))throw Error()
   if(a.frames!==undefined&&(a.path!=null||!validFrames(a.frames)))throw Error()
   if(a.path!=null&&(!Array.isArray(a.path)||!a.path.length||a.path.length>16||!a.path.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=12000))))throw Error()
   if(a.ease!=null&&!['linear','ease-in','ease-out','ease-in-out'].includes(a.ease))throw Error()
   if(a.order!=null&&(!Number.isInteger(a.order)||a.order<0||a.order>200))throw Error()
   for(const k of ['duration','delay'] as const){
    const n=a[k]
    if(n!=null&&(!Number.isInteger(n)||n<0||n>5000))throw Error()
   }
   if(isData(a.kind)){
    if(a.variant!=null&&!['columns','bars','horizontal','vertical'].includes(a.variant))throw Error()
    dataRows(a.kind,a.text)
   }
   if(a.font!=null&&!typefaces.includes(a.font)||a.align!=null&&!['left','center','right'].includes(a.align)||a.effect!=null&&!['none','fade','rise','zoom','spin','bounce','sweep','trace'].includes(a.effect))throw Error()
   if(a.jump!=null&&(!Number.isInteger(a.jump)||!d.slides[a.jump])||a.group!=null&&(!Number.isSafeInteger(a.group)||a.group<1))throw Error()
   for(const flag of ['italic','underline','step','wrap'] as const)if(a[flag]!=null&&typeof a[flag]!=='boolean')throw Error()
   if(a.paintLayers!==undefined){
    if(a.kind!=='image'||!Array.isArray(a.paintLayers)||!a.paintLayers.length||a.paintLayers.length>8)throw Error()
    for(const l of a.paintLayers){
     if(Number.isInteger(l.data)&&Array.isArray(d.assets))l.data=d.assets[Number(l.data)]
     if(typeof l.name!=='string'||l.name.length>48||typeof l.hidden!=='boolean'||typeof l.locked!=='boolean'||!Number.isInteger(l.alpha)||l.alpha<1||l.alpha>100||typeof l.data!=='string'||!/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(l.data))throw Error()
    }
   }
   if(a.kind==='image'&&Number.isInteger(a.text)&&Array.isArray(d.assets))a.text=d.assets[Number(a.text)]
   if(!['rect','oval','hill','text','image','vector','model','art','live',...dataKinds].includes(a.kind)||!color(a.color)||typeof a.text!=='string'||typeof a.bold!=='boolean'||![a.x,a.y,a.w,a.h,a.size].every(n=>Number.isFinite(n)&&Math.abs(n)<=5000)||Math.min(a.w,a.h,a.size)<1)throw Error()
   if(a.kind==='live'){delete a.session;checkActivity(a.live!)}
   if(a.kind==='model')checkModel(a as ModelItem)
   if(a.kind==='art'&&!artList.some(r=>r[0]===a.asset))throw Error()
   if(a.kind==='image'&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(a.text))throw Error()
  }
 }
 return {format:d.format,name:d.name,slides:d.slides,...(d.openMap!==undefined?{openMap:d.openMap}:{}),...(d.master?{master:d.master}:{}),...(d.theme?{theme:d.theme}:{})}
}
export function actionTargets(s:Pick<Slide,'items'>){
 const all=new Set<number|undefined>(),off=new Set<number|undefined>(),solo=new Set<number|undefined>(),wired=new Set<number|undefined>()
 for(const a of s.items)if(a.flow&&!a.hidden){
  const {keys,flags}=a.flow
  keys.forEach((key,i)=>{
   if(key==null)return
   all.add(key);wired.add(key)
   if(flags[5]!==i)off.add(key)
  })
 }
 for(const {trigger:r,hidden} of s.items){
  if(!r||hidden)continue
  for(const k of r.keys){
   all.add(k)
   if(r.mode==='solo')solo.add(k)
   if(r.conceal)off.add(k)
  }
 }
 return {all,off,solo,wired}
}
export function scene(s:Artwork,selected=-1,extras:Item[]=[]){
 const root=document.createElementNS(svgNS,'svg')
 root.setAttribute('viewBox','0 0 1200 675')
 function add(tag:string,attrs:object,parent:Element=root){
  const n=document.createElementNS(svgNS,tag) as SVGElement
  setAttributes(n,attrs)
  parent.append(n);return n
 }
 add('rect',{width:1200,height:675,fill:s.bg})
 const {off,solo}=actionTargets(s)
 const active=s.items[selected]
 if(active){
  const panel=s.items.find(o=>o.trigger?.mode==='solo'&&o.trigger.keys.includes(active.layerKey!))
  if(panel){
   for(const k of solo)off.add(k)
   for(const k of panel.trigger!.keys)off.delete(k)
  }
  off.delete(active.layerKey)
 }
 const under=[...s.under||[],...connectorParts(s,true)],over=s.over||[]
 ;[...under,...s.items,...over].forEach((obj,pos)=>{
  const i=pos-under.length
  const group=add('g',{...(i>=0&&i<s.items.length?{'data-index':i}:{'pointer-events':'none','data-master':''}),transform:'translate('+obj.x+' '+obj.y+')'})
  if(obj.wire){
   group.setAttribute('data-wire',obj.wire.join(','))
   if(obj.wire.some(k=>off.has(s.items[k]?.layerKey)))group.style.display='none'
  }
  if(i>=0&&off.has(obj.layerKey))group.style.display='none'
  if(obj.hidden){group.setAttribute('display','none');return}
  if(obj.alt){group.setAttribute('role','img');group.setAttribute('aria-label',obj.alt)}
  const wrapper=add('g',{transform:drawTransform(obj),opacity:(obj.opacity??100)/100},add('g',{},group))
  if(obj.shadow)wrapper.style.filter='drop-shadow(4px 8px 7px #15081b55)'
  for(const style of primitives(counterStart(obj))){
   const {kind,x,y,w,h,color,text,size,bold}=style
   const g=add('g',{fill:color,transform:'translate('+(x-obj.x)+' '+(y-obj.y)+')'},wrapper)
  if(style.action!=null)g.setAttribute('data-action',String(style.action))
  if(style.gradient){
   const id='showGradient'+(++gradientSerial)
   const gradient=add('linearGradient',{id,gradientTransform:'rotate('+(style.gradientAngle??45)+' .5 .5)'},add('defs',{},g))
   add('stop',{offset:0,'stop-color':color},gradient)
   add('stop',{offset:1,'stop-color':style.gradient},gradient)
   g.setAttribute('fill','url(#'+id+')')
  }
  if(style.stroke){
   g.setAttribute('stroke',style.outline||ink);g.setAttribute('stroke-width',String(style.stroke))
  }
  if(kind==='vector'){
   const attrs={points:vectorPoints(style).map(p=>p.join(',')).join(' '),'stroke-linejoin':'round','stroke-linecap':'round'}
   if(!style.closed)Object.assign(attrs,{fill:'none',stroke:color,'stroke-width':style.stroke||4})
   add(style.closed?'polygon':'polyline',attrs,g)
  }
  if(kind==='oval')add('ellipse',{cx:w/2,cy:h/2,rx:w/2,ry:h/2},g)
  if(kind==='hill')add('path',{d:'M0 '+h+' Q'+w*.3+' '+h*.42+' '+w*.48+' '+h*.14+' T'+w+' '+h+'Z'},g)
  if(kind==='rect')add('rect',{width:w,height:h},g)
  if(kind==='model')add('image',{href:modelImage(style as ModelItem),width:w,height:h,'data-model':i},g)
  if(kind==='art')add('image',{href:artImage(style),width:w,height:h},g)
  if(kind==='image')add('image',{href:text,width:w,height:h},g)
  if(kind==='text'){
   const {lines,size:fit}=fitText(style)
   add('rect',{width:w,height:h,fill:'transparent'},g)
   const labels=lines.map(line=>{
    const n=add('text',{'font-family':style.font||'Arial','font-style':style.italic?'italic':'normal','text-decoration':style.underline?'underline':'none','text-anchor':style.align==='center'?'middle':style.align==='right'?'end':'start',x:style.align==='center'?w/2:style.align==='right'?w:0,'font-size':size,'font-weight':bold?700:400,'white-space':'pre'},g)
    n.textContent=line;return n
   })
   labels.forEach((n,j)=>{n.setAttribute('font-size',String(fit));n.setAttribute('y',String(fit*(.91+j*1.14)))})
  }
  }
 })
 const turn=(o:Item)=>'rotate('+(o.angle||0)+' '+(o.x+o.w/2)+' '+(o.y+o.h/2)+')'
 for(const item of extras)add('rect',{transform:turn(item),x:item.x,y:item.y,width:item.w,height:item.h,fill:'none',stroke:'#f56818','stroke-dasharray':'8 4','stroke-width':3,'pointer-events':'none'})
 const a=s.items[selected]
 if(a){
  add('rect',{transform:turn(a),x:a.x,y:a.y,width:a.w,height:a.h,fill:'none',stroke:'#f56818','stroke-width':3,'pointer-events':'none'})
  if(!extras.length){
   const {x,y,w,h}=a,cx=x+w/2,cy=y+h/2,top=y>46
   const grip=(name:string,gx:number,gy:number,cursor:string)=>add('rect',{transform:turn(a),x:gx-7,y:gy-7,width:14,height:14,rx:3,fill:'white',stroke:'#f56818','stroke-width':3,'data-grip':name,cursor})
   if(!['model','live'].includes(a.kind)){
    const ry=top?y-34:y+h+34
    add('line',{transform:turn(a),x1:cx,y1:top?y:y+h,x2:cx,y2:ry,stroke:'#f56818','stroke-width':3})
    add('circle',{transform:turn(a),cx,cy:ry,r:10,fill:'white',stroke:'#f56818','stroke-width':3,'data-grip':'turn',cursor:'grab'})
   }
   if(w>40){grip('n',cx,y,'ns-resize');grip('s',cx,y+h,'ns-resize')}
   if(h>40){grip('w',x,cy,'ew-resize');grip('e',x+w,cy,'ew-resize')}
   if(w>40&&h>40){grip('nw',x,y,'nwse-resize');grip('ne',x+w,y,'nesw-resize');grip('sw',x,y+h,'nesw-resize')}
   add('rect',{transform:turn(a),x:x+w-16,y:y+h-16,width:24,height:24,fill:'#f56818',stroke:'white','data-resize':'',cursor:'nwse-resize'})
  }
 }
 return root
}

export const typefaces=['Arial','Georgia','Verdana','Courier New','Trebuchet MS','Times New Roman']
export function bounds(source:Box[]){
 const items=source.map(rotatedBox)
 const x=Math.min(...items.map(a=>a.x)),y=Math.min(...items.map(a=>a.y))
 return {x,y,w:Math.max(...items.map(a=>a.x+a.w))-x,h:Math.max(...items.map(a=>a.y+a.h))-y}
}
export function snapAxis(start:number,length:number,limit:number,others:Point[],tolerance:number){
 const targets=[0,limit/2,limit]
 for(const [origin,size] of others)targets.push(origin,origin+size/2,origin+size)
 let offset=0,guide:number|null=null,dist=tolerance
 for(const p of [start,start+length/2,start+length])for(const target of targets){
  if(Math.abs(target-p)<dist){offset=target-p;dist=Math.abs(offset);guide=target}
 }
 return {offset,guide}
}
export function editOrder(slides:Slide[],edit:()=>void){
 const before=slides.slice()
 edit()
 // Duplicating a slide or a data batch must not stack its destination over the original.
 const occupied=new Set(before.filter(s=>s.pin).map(s=>[s.pin!.x,s.pin!.y].join(',')))
 for(const s of slides)if(s.pin&&!before.includes(s)){
  const pin={...s.pin},step=pin.x>0?-280:280
  while(occupied.has([pin.x,pin.y].join(',')))pin.x+=step
  occupied.add([pin.x,pin.y].join(','));s.pin=pin
 }
 const positions=new Map(slides.map((s,i)=>[s,i]))
 for(const s of slides){
  if(typeof s.next==='number'){
   const target=positions.get(before[s.next])
   if(target==null)delete s.next
   else s.next=target
  }
  for(const a of s.items)if(a.jump!=null){
  const target=positions.get(before[a.jump])
  if(target==null)delete a.jump
  else a.jump=target
  }
  if(s.next==='choice'&&!s.items.some(o=>!o.hidden&&o.jump!=null))delete s.next
 }
}

// Data objects keep source rows in .pshow. Rendering and editable PPTX use the same drawing primitives.
export const dataKinds:DataKind[]=['table','chart','diagram']
export const isData=(kind:Kind):kind is DataKind=>(dataKinds as Kind[]).includes(kind)
export function dataRows(kind:DataKind,text:string){
 if(!text.trim()||text.length>12000)throw Error()
 const lines=text.replace(/\r\n?/g,'\n').replace(/\n+$/,'').split('\n')
 const sep=text.includes('\t')?'\t':text.includes(';')?';':','
 const rows=lines.map(line=>kind==='diagram'?[line.trim()]:line.split(sep).map(v=>v.trim()))
 if(rows.length<2||rows.length>(kind==='diagram'?6:12)||rows.some(r=>r.length>7||r.length!==rows[0].length||!r.some(Boolean)))throw Error()
 if(kind==='chart'){
  if(rows[0].length!==2)throw Error()
  for(const [label,value] of rows){
   if(!label||!/^[-+]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(value)||Math.abs(Number(value.replace(',','.')))>1e12)throw Error()
  }
 }
 return rows
}
export function primitives(a:Item):Item[]{
 if(a.nodeFill&&a.kind==='text'){
  const label:Item={...a,w:a.w*.88,h:a.h*.82,x:a.x+a.w*.06}
  delete label.nodeFill
  const size=typeof document==='undefined'?a.size:fitSize(label)
  label.size=size;label.y=a.y+(a.h-size*1.14*a.text.split('\n').length)/2
  return [box('rect',a.x,a.y,a.w,a.h,a.nodeFill),label]
 }
 if(a.kind==='live')return activityParts(a as LiveItem)
 if(!isData(a.kind))return [a]
 const rows=dataRows(a.kind,a.text),n=rows.length,c=a.color,items:Item[]=[]
 const put=(kind:Kind,x:number,y:number,w:number,h:number,color:string,text='',size=32,bold=false,align='center')=>{
  const o=box(kind,a.x+x*a.w,a.y+y*a.h,w*a.w,h*a.h,color,text,size*a.h/400,bold)
  o.align=align;items.push(o);return o
 }
 put('rect',0,0,1,1,'#ffffff')
 if(a.kind==='table'){
  const m=rows[0].length
  rows.forEach((r,i)=>{
   put('rect',0,i/n,1,1/n,i?i%2?'#f3f1ee':'#ffffff':c)
   r.forEach((v,j)=>put('text',(j+.06)/m,(i+.23)/n,.88/m,.62/n,i?'#282322':textInk(c),v,Math.min(38,190/n),!i,j?'center':'left'))
  })
 }else if(a.kind==='chart'){
  const nums=rows.map(r=>Number(r[1].replace(',','.'))),lo=Math.min(0,...nums),hi=Math.max(0,...nums),span=hi-lo||1
  const columns=a.variant==='columns'
  const zero=columns?.8-.62*(-lo/span):.24+.59*(-lo/span)
  rows.forEach(([label,value],i)=>{
   const f=nums[i]/span
   if(columns){
    const x=.04+i*.92/n,w=.92/n,y=zero-.62*f
    if(f)put('rect',x+w*.18,Math.min(zero,y),w*.64,Math.abs(f)*.62,c)
    put('text',x,f<0?y+.008:y-.091,w,.08,ink,value,28,true)
    put('text',x,.9,w,.08,ink,label,25)
   }else{
    const h=.9/n,y=.05+i*h
    if(f)put('rect',zero+Math.min(0,f)*.59,y+.2*h,Math.abs(f)*.59,.6*h,c)
    put('text',.015,y+.26*h,.2,.55*h,ink,label,30,false,'right')
    put('text',.85,y+.26*h,.135,.55*h,ink,value,30,true,'left')
   }
  })
  if(columns)put('rect',.04,zero,.92,.004,'#615859')
  else put('rect',zero,.05,.002,.9,'#615859')
 }else{
  const vertical=a.variant==='vertical'
  rows.forEach(([label],i)=>{
   if(vertical){
    const y=.03+.94*i/n
    put('rect',.08,y,.84,.71/n,c)
    put('text',.12,y+.12/n,.76,.5/n,textInk(c),label,34,true)
    if(i<n-1)put('text',.45,y+.71/n,.1,.23/n,ink,'↓',36,true)
   }else{
    const x=(i+.04)/n
    put('rect',x,.23,.79/n,.54,c)
    put('text',x+.04/n,.44,.71/n,.22,textInk(c),label,38,true)
    if(i<n-1)put('text',x+.79/n,.43,.21/n,.2,ink,'→',65,true)
   }
  })
 }
 return items
}
export function revealOrder(items:Item[]){
 const grouped=new Map<number|Item,{order:number;members:number[]}>()
 items.forEach((a,i)=>{
  if(!a.step||a.hidden)return
  const key=a.group||a
  if(!grouped.has(key))grouped.set(key,{order:a.order??i,members:[]})
  grouped.get(key)!.members.push(i)
 })
 return [...grouped.values()].sort((a,b)=>a.order-b.order).map(unit=>unit.members)
}

export function validateTheme(theme:Theme):Theme{
 if(!theme||!Array.isArray(theme.colors)||theme.colors.length!==10||theme.colors.some(c=>typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))||!typefaces.includes(theme.font))throw Error()
 return {colors:theme.colors.slice(),font:theme.font}
}
export function masterDefaults():Master{
 return {items:[],footer:'',rule:false,numbers:false,skipFirst:false}
}
export function decorate(s:Slide,m:Master|null|undefined,n:number,theme?:Theme):Slide{
 if(!m||s.hideMaster||n===0&&m.skipFirst)return s
 const over:Item[]=[],fg=textInk(s.bg),accent=theme?.colors[2]||coral
 if(m.rule)over.push(box('rect',40,619,1120,3,accent))
 if(m.footer)over.push({...box('text',42,633,1020,30,fg,m.footer,20),font:theme?.font||'Arial'})
 if(m.numbers)over.push({...box('text',1075,633,82,30,fg,String(n+1),20,true),align:'right'})
 return {...s,under:m.items,over}
}
export function counterStart(a:Item):Item{
 return a.dynamic?{...a,text:a.text.replace(/\[\[[A-Z]{1,24}\]\]/gi,'0')}:a
}
export function flattened(s:Slide):Slide{
 const {off}=actionTargets(s)
 return {...s,items:[...s.under||[],...connectorParts(s),...s.items,...s.over||[]].filter(a=>!a.hidden&&!off.has(a.layerKey)).map(a=>{const o=counterStart(a);if(!o.incoming)return o;const copy={...o};delete copy.incoming;return copy}),under:[],over:[]}
}

export function cameraFrame({x,y,zoom}:CameraFrame){
 const w=1200/zoom,h=675/zoom
 return {x:Math.max(0,Math.min(1200-w,x-w/2)),y:Math.max(0,Math.min(675-h,y-h/2)),w,h,zoom}
}
export function destination(s:Slide,n:number,history:{slide:number}[]){
 if(s.next==='end')return Infinity
 if(s.next==='back')return history.at(-1)?.slide??0
 if(s.next==='choice'&&s.items.some(o=>!o.hidden&&o.jump!=null))return null
 return typeof s.next==='number'?s.next:n+1
}

export function rotatedBox(a:Box&{angle?:number}):Box{
 if(!a.angle)return a
 const rad=a.angle*Math.PI/180,cos=Math.abs(Math.cos(rad)),sin=Math.abs(Math.sin(rad))
 const w=cos*a.w+sin*a.h,h=sin*a.w+cos*a.h
 return {x:a.x+(a.w-w)/2,y:a.y+(a.h-h)/2,w,h}
}
export function unitBoxes(list:Item[]){
 const units=new Map<number|Item,Item[]>()
 for(const a of list){
  const key=a.group||a
  if(!units.has(key))units.set(key,[])
  units.get(key)!.push(a)
 }
 return [...units.values()].map(members=>({members,...bounds(members)}))
}
export function distribute(list:Item[],key:'x'|'y'){
 const dim=key==='x'?'w':'h'
 const units=unitBoxes(list).sort((a,b)=>a[key]-b[key])
 if(units.length<3)return
 const first=units[0],last=units.at(-1)!
 const gap=(last[key]+last[dim]-first[key]-units.reduce((n,u)=>n+u[dim],0))/(units.length-1)
 let pos=first[key]+first[dim]+gap
 for(const u of units.slice(1,-1)){
  for(const a of u.members)a[key]+=pos-u[key]
  pos+=u[dim]+gap
 }
}
export function resizeFromCorner(a:Item,dx:number,dy:number,proportional:boolean){
 const angle=(a.angle||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
 let w=Math.max(1,Math.min(5000,a.w+c*dx+s*dy)),h=Math.max(1,Math.min(5000,a.h-s*dx+c*dy))
 if(proportional){
  const factor=Math.max(1/Math.min(a.w,a.h),Math.min(5000/Math.max(a.w,a.h),Math.abs(w/a.w-1)>Math.abs(h/a.h-1)?w/a.w:h/a.h))
  w=a.w*factor;h=a.h*factor
 }
 const x=a.x+((w-a.w)*(c-1)-(h-a.h)*s)/2,y=a.y+((w-a.w)*s+(h-a.h)*(c-1))/2
 return {x,y,w,h}
}
/** Resizes from any side or corner, keeping the opposite one where it is. */
export function resizeFrom(a:Item,grip:string,dx:number,dy:number,proportional:boolean){
 const angle=(a.angle||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
 const sx=grip.includes('e')?1:grip.includes('w')?-1:0,sy=grip.includes('s')?1:grip.includes('n')?-1:0
 const size=(v:number)=>Math.max(1,Math.min(5000,v))
 let w=size(a.w+sx*(c*dx+s*dy)),h=size(a.h+sy*(c*dy-s*dx))
 if(proportional&&sx&&sy){const f=Math.abs(w/a.w-1)>Math.abs(h/a.h-1)?w/a.w:h/a.h;w=size(a.w*f);h=size(a.h*f)}
 const ux=sx*(w-a.w)/2,uy=sy*(h-a.h)/2
 return {x:a.x+a.w/2+c*ux-s*uy-w/2,y:a.y+a.h/2+s*ux+c*uy-h/2,w,h}
}
export function drawTransform(a:Item){
 return 'translate('+a.w/2+' '+a.h/2+') rotate('+(a.angle||0)+') scale('+(a.flipX?-1:1)+' '+(a.flipY?-1:1)+') translate('+(-a.w/2)+' '+(-a.h/2)+')'
}
export let gradientSerial=0

// Store paths in a 1000-unit square so that resizing does not discard points.
export function vectorBox(points:Point[],closed:boolean,color:string,width:number):Item{
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 const x=Math.min(...xs),y=Math.min(...ys)
 const w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y)
 return {...box('vector',x,y,w,h,color),closed,stroke:width,
  vertices:points.map(([u,v]):Point=>[Math.round(1000*(u-x)/w),Math.round(1000*(v-y)/h)])}
}
export function vectorPoints(a:Item):Point[]{
 return a.vertices!.map(([x,y])=>[x*a.w/1000,y*a.h/1000])
}

export function validRule(r:Rule){
 const name=(x:unknown)=>typeof x==='string'&&/^[A-Z]{1,24}$/.test(x)
 const rows=(arr:Rule['tests'],ops:string[])=>Array.isArray(arr)&&arr.length<=8&&arr.every(row=>Array.isArray(row)&&row.length===3&&name(row[0])&&ops.includes(row[1])&&(name(row[2])||Number.isFinite(row[2])&&Math.abs(Number(row[2]))<=1e9))
 return !!r&&typeof r.name==='string'&&r.name.trim().length>0&&r.name.length<=80&&typeof r.once==='boolean'&&typeof r.any==='boolean'&&rows(r.tests,['=','<>','<','>','<=','>='])&&rows(r.updates,['set','add','subtract','timer'])&&r.tests.length+r.updates.length>0
}
export function validFrames(frames:Frame[]){
 const limits=[[1,30000],[-5000,5000],[-5000,5000],[-3600,3600],[5,800]]
 return Array.isArray(frames)&&frames.length>0&&frames.length<=16&&frames.every((p,i)=>Array.isArray(p)&&p.length===5&&p.every((v,k)=>Number.isInteger(v)&&v>=limits[k][0]&&v<=limits[k][1])&&(!i||p[0]>frames[i-1][0]))
}

// Connections use slide-local layer keys. Resolve geometry again on every redraw.
export function connectorParts(s:Pick<Slide,'items'>,all=false):Item[]{
 const off=all?new Set():actionTargets(s).off
 const linked=new Map(s.items.filter(a=>a.layerKey&&!a.hidden&&!off.has(a.layerKey)).map(a=>[a.layerKey,a]))
 const parts:Item[]=[]
 for(const target of s.items){
  if(!target.incoming||target.hidden||off.has(target.layerKey))continue
  for(const edge of target.incoming){
   const source=linked.get(edge.from)
   if(!source)continue
   const x=source.x+source.w/2,y=source.y+source.h/2,u=target.x+target.w/2,v=target.y+target.h/2
   const dx=u-x,dy=v-y
   const overlap=!dx&&!dy
   function port(a:Item,x:number,y:number,sign:number):Point{
    const scale=Math.min(a.w/2/Math.abs(dx),a.h/2/Math.abs(dy))
    return [x+sign*dx*scale,y+sign*dy*scale]
   }
   let points:Point[]=overlap?[[x,y],[x,y]]:[port(source,x,y,1),port(target,u,v,-1)]
   if(edge.route==='elbow'){
    if(Math.abs(dy)>=(source.h+target.h)/2+12){
     const dir=Math.sign(dy),a=y+source.h/2*dir,b=v-target.h/2*dir,m=(a+b)/2
     points=[[x,a],[x,m],[u,m],[u,b]]
    }else if(Math.abs(dx)>(source.w+target.w)/2){
     const dir=Math.sign(dx),a=x+source.w/2*dir,b=u-target.w/2*dir,m=(a+b)/2
     points=[[a,y],[m,y],[m,v],[b,v]]
    }
   }
   const push=(pts:Point[],closed:boolean)=>parts.push({...vectorBox(pts,closed,edge.color,closed?0:4),wire:[s.items.indexOf(source),s.items.indexOf(target)]})
   push(points,false)
   if(edge.arrow){
    const [a,b]=points.at(-1)!,[c,d]=points.at(-2)!,angle=Math.atan2(d-b,c-a)
    const wing=(t:number):Point=>[a+15*Math.cos(angle+t),b+15*Math.sin(angle+t)]
    push(overlap?[[a,b],[a,b],[a,b]]:[[a,b],wing(-.45),wing(.45)],true)
   }
  }
 }
 return parts
}
