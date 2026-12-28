import {readClip} from './clip-files'
import {readDeck} from './files'
import {t} from './language'
import {coral,ink} from './colors'
import {box,dataRows,pack,textInk,typefaces,vectorBox} from './model'
import type {Clip,Item,Point,Slide} from './types'
import {crc,dec,view} from './zip'

type Node=Document|Element|null|undefined
interface Link{path:string;type:string|undefined}
type Links=Map<string|null|undefined,Link>
interface Part{xml?:Document|null;rels?:Links}
interface Reader{
 (name:string,optional:boolean,binary:true):Promise<Uint8Array<ArrayBuffer>|null>
 (name:string,optional?:boolean):Promise<Document|null>
}

export const guard:(ok:unknown)=>asserts ok=ok=>{if(!ok)throw Error()}
export async function archive(b:Uint8Array):Promise<Reader>{
 const v=view(b),u=(i:number)=>v.getUint16(i,true),l=(i:number)=>v.getUint32(i,true)
 let end=b.length-22
 while(end>=0&&l(end)!==0x06054b50)end--
 guard(end>=0&&u(end+10)<4000)
 let p=l(end+16),left=96*1024*1024
 const map=new Map<string,{start:number;len:number;size:number;method:number;check:number}>()
 for(let n=0;n<u(end+10);n++){
  guard(l(p)===0x02014b50&&!(u(p+8)&1))
  const name=dec.decode(b.slice(p+46,p+46+u(p+28))),off=l(p+42)
  const start=off+30+u(off+26)+u(off+28)
  guard(!map.has(name)&&start+l(p+20)<=b.length&&l(off)===0x04034b50)
  map.set(name,{start,len:l(p+20),size:l(p+24),method:u(p+10),check:l(p+16)})
  p+=46+u(p+28)+u(p+30)+u(p+32)
 }
 return (async(name:string,optional=false,binary=false)=>{
  if(optional&&!map.has(name))return null
  const item=map.get(name);guard(item&&[0,8].includes(item.method)&&(left-=item.size)>=0)
  guard(item.len<=96000000&&((item.method===0&&item.len===item.size)||typeof DecompressionStream==="function"))
  let data=b.slice(item.start,item.start+item.len)
  if(item.method===8){
   const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
   data=new Uint8Array(item.size)
   let i=0
   while(true){
    const {value,done}=await reader.read();if(done)break
    if(i+value.length>data.length){await reader.cancel();guard(false)}
    data.set(value,i);i+=value.length
   }
   guard(i===item.size)
  }
  guard(data.length===item.size&&crc(data)===item.check)
  if(binary)return data
  const xml=dec.decode(data);guard(!/<!DOCTYPE|<!ENTITY/i.test(xml))
  const doc=new DOMParser().parseFromString(xml,'application/xml')
  guard(!doc.querySelector('parsererror'));return doc
 }) as Reader
}
export async function importPowerPoint(file:File){
 const read=await archive(new Uint8Array(await file.arrayBuffer()))
 const all=(node:Node,tag:string)=>node?[...node.getElementsByTagNameNS('*',tag)]:[]
 const get=(node:Node,tag:string)=>node?.getElementsByTagNameNS('*',tag)[0]
 const attr=(node:Element|null|undefined,key:string)=>node?.getAttribute(key)
 const ref=(node:Element|null|undefined,key:string)=>node?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships',key)
 let theme:Partial<Record<string,string>>={}
 const rgb=(node:Node,fallback:string)=>{
  const value=attr(get(node,'srgbClr'),'val')
  const key=attr(get(node,'schemeClr'),'val')
  return value&&/^[a-f0-9]{6}$/i.test(value)?'#'+value:key&&theme[({bg1:'lt1',bg2:'lt2',tx1:'dk1',tx2:'dk2'} as Partial<Record<string,string>>)[key]||key]||fallback
 }
 const text=(node:Node)=>all(node,'p').map(p=>[...p.children].map(run=>run.localName==='br'?'\n':get(run,'t')?.textContent||'').join('')).join('\n')
 async function relationships(path:string):Promise<Links>{
  const pos=path.lastIndexOf('/')+1,dir=path.slice(0,pos)
  const doc=await read(dir+'_rels/'+path.slice(pos)+'.rels',true)
  const links:Links=new Map()
  for(const r of all(doc,'Relationship')){
   if(attr(r,'TargetMode')==='External')continue
   const target=attr(r,'Target')
   if(!target||/[:\\?#]/.test(target)||target.startsWith('//'))continue
   const parts:string[]=target.startsWith('/')?[]:dir.split('/').filter(Boolean)
   for(const name of target.split('/')){
    if(name==='..')parts.pop()
    else if(name&&name!=='.')parts.push(name)
   }
   links.set(attr(r,'Id'),{path:parts.join('/'),type:attr(r,'Type')?.split('/').pop()})
  }
  return links
 }
 const deckPath='ppt/presentation.xml',doc=await read(deckPath)
 const links=await relationships(deckPath),size=get(doc,'sldSz')
 const sx=1200/Number(attr(size,'cx')),sy=675/Number(attr(size,'cy'))
 guard(sx>0&&sy>0&&isFinite(sx+sy))
 const ids=all(doc,'sldId')
 guard(ids.length&&ids.length<=500)
 const slides:Slide[]=[],assets=new Map<string,string>(),used=new Set<string>()
 const parts=new Map<string,Part>()
 async function related(rels:Links,type:string):Promise<Part>{
  const r=[...rels.values()].find(r=>r.type===type)
  if(!r)return {}
  if(!parts.has(r.path))parts.set(r.path,{xml:await read(r.path,true),rels:await relationships(r.path)})
  return parts.get(r.path)!
 }
 function placeholder(shape:Node,doc:Node){
  const ph=get(shape,'ph')
  if(!ph||!doc)return
  const candidates=all(doc,'sp').filter(o=>get(o,'ph'))
  const byIndex=candidates.find(o=>(attr(get(o,'ph'),'idx')||'0')===(attr(ph,'idx')||'0'))
  return byIndex||candidates.find(o=>attr(get(o,'ph'),'type')===attr(ph,'type'))
 }
 function grouped(tree:Element,chain:Element[]=[],group=0){
  guard(chain.length<=20)
  for(const o of tree.children){
   if(['nvGrpSpPr','grpSpPr','extLst'].includes(o.localName))continue
   if(o.localName==='grpSp'){
    const xf=get([...o.children].find(v=>v.localName==='grpSpPr'),'xfrm')
    grouped(o,xf?[xf,...chain]:chain,group||++groupId)
   }else shapes.push({shape:o,chain,group})
   guard(shapes.length<=5000)
  }
 }
 let shapes:{shape:Element;chain:Element[];group:number}[]=[],groupId=0,skipped=0,approximated=0
 const clean=(v:string)=>v.replace(/[\t\r\n]+/g,' ').trim()
 const chartCache=new Map<string,Document|null>()
 async function frame(shape:Element,rels:Links,x:number,y:number,w:number,h:number):Promise<Item|undefined>{
  const tbl=get(shape,'tbl')
  if(tbl){
   const rows=all(tbl,'tr').map(row=>all(row,'tc').map(cell=>clean(text(get(cell,'txBody')||cell))))
   if(rows.length<2||rows.length>12||rows[0].length>7)return
   const raw=rows.map(r=>r.join('\t')).join('\n')
   try{dataRows('table',raw)}catch{return}
   return box('table',x,y,w,h,'#206373',raw)
  }
  const chart=rels.get(ref(get(shape,'chart'),'id'))
  if(chart?.type==='chart'){
   if(!chartCache.has(chart.path))chartCache.set(chart.path,await read(chart.path,true))
   const xml=chartCache.get(chart.path),series=all(xml,'ser')
   if(!series.length)return
   const pts=(node:Node)=>new Map(all(node,'pt').map(p=>[attr(p,'idx'),clean(get(p,'v')?.textContent||'')]))
   const labels=pts(get(series[0],'cat')),values=series.map(r=>pts(get(r,'val')))
   const rows=[...values[0].keys()].map(k=>[labels.get(k)||String(Number(k)+1),...values.map(v=>v.get(k)??'')])
   if(!rows.length)return
   const asBars=series.length===1&&!!get(xml,'barChart')
   if(!asBars)rows.unshift([t('Category','Categoría'),...series.map((r,i)=>clean(get(get(r,'tx'),'v')?.textContent||t('Series ','Serie ')+(i+1)))])
   const raw=rows.map(r=>r.join('\t')).join('\n'),kind=asBars?'chart':'table'
   try{dataRows(kind,raw)}catch{return}
   const a=box(kind,x,y,w,h,'#206373',raw)
   if(asBars)a.variant=attr(get(xml,'barDir'),'val')==='bar'?'bars':'columns'
   return a
  }
  const diagram=rels.get(ref(get(shape,'relIds'),'dm'))
  if(diagram?.type==='diagramData'){
   const xml=await read(diagram.path,true)
   const lines=all(xml,'pt').map(p=>clean(text(p))).filter(Boolean)
   if(lines.length)return box('text',x,y,w,h,ink,lines.join('\n'),32)
  }
 }

 for(const id of ids){
  const link=links.get(ref(id,'id'))
  guard(link?.type==='slide'&&!used.has(link.path))
  used.add(link.path)
  const slide=await read(link.path),rels=await relationships(link.path)
  const tree=get(slide,'spTree')
  guard(tree&&tree.children.length<5000)
  const layout=await related(rels,'slideLayout'),master=await related(layout.rels||new Map(),'slideMaster')
  const scheme=await related(master.rels||new Map(),'theme')
  theme=Object.create(null)
  for(const entry of get(scheme.xml,'clrScheme')?.children||[]){
   const value=attr(get(entry,'srgbClr'),'val')||attr(get(entry,'sysClr'),'lastClr')
   if(value&&/^[a-f0-9]{6}$/i.test(value))theme[entry.localName]='#'+value
  }
  const bg=rgb(get(slide,'bg')||get(layout.xml,'bg')||get(master.xml,'bg'),'#ffffff'),items:Item[]=[]
  const tracks:Clip[]=[]
  const effects=new Map<string,{effect:string;duration:number}>()
  for(const anim of all(slide,'animEffect')){
   const target=attr(get(anim,'spTgt'),'spid')
   if(!target||attr(anim,'transition')==='out')continue
   const filter=attr(anim,'filter')||''
   effects.set(target,{effect:filter.includes('wipe')?'trace':'fade',duration:Math.min(5000,Math.max(1,Math.round(Number(attr(get(anim,'cTn'),'dur')??NaN)||450)))})
  }
  shapes=[];groupId=0;grouped(tree)
  for(const {shape,chain,group} of shapes){
   const kind=shape.localName
   if(!['sp','pic','graphicFrame','cxnSp'].includes(kind)||items.length>=200){skipped++;continue}
   const parent=placeholder(shape,layout.xml),base=placeholder(parent||shape,master.xml)
   const style=get(shape,'spPr'),xf=(kind==='graphicFrame'?get(shape,'xfrm'):get(style,'xfrm'))||get(parent,'xfrm')||get(base,'xfrm'),pos=get(xf,'off'),ext=get(xf,'ext')
   const effect=effects.get(attr(get(shape,'cNvPr'),'id')??'')
   if(effect)approximated++
   let rotation=0,flipX=false,flipY=false
   const body=get(shape,'txBody'),str=text(body)
   function transformed(o:Item,paint?:Element){
    const desc=attr(get(shape,'cNvPr'),'descr');if(desc)o.alt=desc.slice(0,500)
    if(group)o.group=group
    if(effect)Object.assign(o,effect)
    const angle=rotation+Number(attr(xf,'rot'))/60000
    if(angle)o.angle=angle%360
    if(flipX!==['1','true'].includes(attr(xf,'flipH')??''))o.flipX=true
    if(flipY!==['1','true'].includes(attr(xf,'flipV')??''))o.flipY=true
    if(get(style,'outerShdw'))o.shadow=true
    const opacity=attr(get(paint,'alpha'),'val')??attr(get(paint,'alphaModFix'),'amt')
    if(opacity!=null)o.opacity=Math.min(100,Math.max(0,Number(opacity)/1000))
    const line=get(style,'ln'),width=Number(attr(line,'w'))*sx
    if(width>0&&!get(line,'noFill')&&o.kind!=='text'){
     o.stroke=Math.min(40,width);o.outline=rgb(line,ink)
    }
    if(paint?.localName==='gradFill'){
     o.gradient=rgb(all(paint,'gs').at(-1),o.color)
     o.gradientAngle=Number(attr(get(paint,'lin'),'ang'))/60000%360
    }
    return o
   }
   let x=Number(attr(pos,'x')),y=Number(attr(pos,'y')),w=Number(attr(ext,'cx')),h=Number(attr(ext,'cy'))
   for(const g of chain){
    const off=get(g,'off'),out=get(g,'ext'),origin=get(g,'chOff'),space=get(g,'chExt')
    const W=Number(attr(out,'cx')),H=Number(attr(out,'cy'))
    const rx=W/Number(attr(space,'cx'))||1,ry=H/Number(attr(space,'cy'))||1
    const fx=['true','1'].includes(attr(g,'flipH')??''),fy=['true','1'].includes(attr(g,'flipV')??'')
    const deg=Number(attr(g,'rot'))/60000,rad=deg*Math.PI/180
    const dx=((x+w/2-(Number(attr(origin,'x'))||0))*rx-W/2)*(fx?-1:1)
    const dy=((y+h/2-(Number(attr(origin,'y'))||0))*ry-H/2)*(fy?-1:1)
    w*=rx;h*=ry
    x=Number(attr(off,'x'))+(W-w)/2+dx*Math.cos(rad)-dy*Math.sin(rad)
    y=Number(attr(off,'y'))+(H-h)/2+dx*Math.sin(rad)+dy*Math.cos(rad)
    rotation+=deg;flipX=fx!==flipX;flipY=fy!==flipY
   }
   x=Math.round(x*sx);y=Math.round(y*sy);w=Math.max(1,Math.round(w*sx));h=Math.max(1,Math.round(h*sy))
   if(![x,y,w,h].every(v=>Number.isFinite(v)&&Math.abs(v)<=5000)){skipped++;continue}
   if(kind==='graphicFrame'){
    const a=await frame(shape,rels,x,y,w,h)
    if(a){items.push(transformed(a));approximated++}else skipped++
    continue
   }
   if(kind==='cxnSp'){
    items.push(transformed(vectorBox([[x,y],[x+w,y+h]],false,rgb(get(style,'ln'),ink),3)));approximated++;continue
   }
   if(!pos||!ext){
    if(!str){skipped++;continue}
    // Place text from master-dependent placeholders in reading order.
    x=70;y=60+(items.length%5)*116;w=1060;h=106
   }
   if(kind==='pic'){
    const media=get(shape,'videoFile')||get(shape,'audioFile')||get(shape,'media')
    if(media){
     const rel=rels.get(ref(media,'link')||ref(media,'embed'))
     const mime=({mp4:'video/mp4',webm:'video/webm',mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4',ogg:'audio/ogg'} as Partial<Record<string,string>>)[rel?.path.split('.').at(-1)!.toLowerCase()??'']
     const role=typeof mime==='string'&&mime.startsWith('video/')?'video':'voice'
     if(rel&&typeof mime==='string'&&!tracks.some(o=>o.role===role)){
      const bytes=await read(rel.path,true,true)
      if(bytes?.length&&bytes.length<=20000000){
       const c=await readClip(new Blob([bytes],{type:mime}),role)
       if(role==='video')c.position=w>800?'full':'corner'
       tracks.push(c);approximated++
      }else skipped++
     }else skipped++
    }
    const image=rels.get(ref(get(shape,'blip'),'embed'))
    if(image?.type!=='image'||!/\.(jpe?g|png|webp)$/i.test(image.path)){skipped++;continue}
    if(!assets.has(image.path)){
     const data=await read(image.path,false,true)
     guard(data)
     const type=/\.png$/i.test(image.path)?'png':/\.webp$/i.test(image.path)?'webp':'jpeg'
     let bytes=''
     for(let k=0;k<data.length;k+=16384)bytes+=String.fromCharCode(...data.subarray(k,k+16384))
     assets.set(image.path,'data:image/'+type+';base64,'+btoa(bytes))
    }
    items.push(transformed(box('image',x,y,w,h,ink,assets.get(image.path)!),get(shape,'blip')))
    continue
   }
   const path=get(get(style,'custGeom'),'path')
   if(path&&/^vector [0-9]+$/.test(attr(get(shape,'cNvPr'),'name')??'')){
    const closed=!!get(path,'close')
    const vertices=all(path,'pt').map((pt):Point=>[Number(attr(pt,'x'))*1000/Number(attr(path,'w')),Number(attr(pt,'y'))*1000/Number(attr(path,'h'))])
    const paint=closed?(get(style,'gradFill')||get(style,'solidFill')):get(style,'ln')
    const v:Item={...box('vector',x,y,w,h,rgb(paint,ink)),closed,vertices}
    items.push(transformed(v,paint))
    continue
   }
   const preset=attr(get(style,'prstGeom'),'prst')
   const hill=get(style,'custGeom')&&/^hill \d+$/.test(attr(get(shape,'cNvPr'),'name')??'')
   const fill=[...style?.children??[]].find(el=>['solidFill','gradFill'].includes(el.localName))
   if((!str||fill)&&!get(style,'noFill')?.parentNode?.isSameNode(style??null)){
    if(hill||['rect','ellipse','roundRect'].includes(preset??'')){
     items.push(transformed(box(hill?'hill':preset==='ellipse'?'oval':'rect',x,y,w,h,rgb(fill,coral)),fill))
    }else skipped++
   }
   if(str&&items.length>=200){skipped++;continue}
   if(str){
    const run=get(body,'rPr')||get(body,'defRPr')||get(parent,'defRPr')||get(base,'defRPr')
    const font=Math.max(1,Math.min(5000,Number(attr(run,'sz'))/80||36))
    const label=box('text',x,y,w,h,rgb(run,textInk(rgb(fill,bg))),str,font,['1','true'].includes(attr(run,'b')??''))
    const face=attr(get(run,'latin'),'typeface'),alignment=attr(get(body,'pPr'),'algn')
    if(face&&typefaces.includes(face))label.font=face
    if(attr(get(body,'bodyPr'),'wrap')!=='none')label.wrap=true
    label.italic=['1','true'].includes(attr(run,'i')??'')
    label.underline=attr(run,'u')==='sng'
    label.align=alignment==='ctr'?'center':alignment==='r'?'right':'left'
    items.push(transformed(label,run))
   }
  }
  let notes=''
  const note=[...rels.values()].find(r=>r.type==='notesSlide')
  if(note){
   const page=await read(note.path)
   notes=all(page,'sp').filter(s=>attr(get(s,'ph'),'type')==='body').map(s=>text(get(s,'txBody'))).join('\n')
  }
  const transition=get(slide,'transition')
  slides.push({items,bg,notes,...(tracks.length?{tracks}:{}),transition:get(transition,'fade')?'fade':get(transition,'push')?(attr(get(transition,'push'),'dir')==='u'?'lift':'slide'):get(transition,'wipe')?'wipe':get(transition,'split')?'split':get(transition,'zoom')?'zoom':'none',speed:attr(transition,'spd')==='slow'?1000:attr(transition,'spd')==='med'?500:250})
 }
 const packed=pack({format:'present1',name:file.name.replace(/\.pptx$/i,''),slides})
 guard(new Blob([packed]).size<=80000000)
 return {data:await readDeck(packed),skipped,approximated}
}
