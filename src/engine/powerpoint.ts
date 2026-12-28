import {artImage} from './art'
import {context,loadImage} from './dom'
import {fitSize} from './measure'
import {primitives} from './model'
import {modelImage} from './models'
import {png} from './png'
import type {Box,Item,ModelItem,Slide} from './types'
import {zip} from './zip'

type Link=[type:string,target:string]
type Paint=Partial<Pick<Item,'color'|'opacity'|'gradient'|'gradientAngle'>>

export async function powerpoint(slides:Slide[],editable=false,withNotes=false){
 const base='http://schemas.openxmlformats.org/',office=base+'officeDocument/2006/relationships'
 const ns='xmlns:p="'+base+'presentationml/2006/main" xmlns:r="'+office+'" xmlns:a="'+base+'drawingml/2006/main"'
 const rel=(list:Link[])=>'<Relationships xmlns="'+base+'package/2006/relationships">'+list.map(([type,target],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+office+'/'+type+'" Target="'+target+'"/>').join('')+'</Relationships>'
 const parts:Record<string,string|Uint8Array<ArrayBuffer>>={'_rels/.rels':rel([['officeDocument','ppt/presentation.xml']])}
 const size='cx="12192000" cy="6858000"'
 let types='<Types xmlns="'+base+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/>'
 function part(path:string,type:string,xml:string){
  parts['ppt/'+path+'.xml']=xml
  types+='<Override PartName="/ppt/'+path+'.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.'+type+'+xml"/>'
 }
 const tree='<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'
 const refs:Link[]=[['slideMaster','slideMasters/slideMaster1.xml']]
 const colors='<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
 const empty='<p:cSld>'+tree+'</p:spTree></p:cSld>'
 part('slideMasters/slideMaster1','slideMaster',`<p:sldMaster ${ns}>${empty}${colors}<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`)
 part('slideLayouts/slideLayout1','slideLayout',`<p:sldLayout ${ns} type="blank" preserve="1">${empty}</p:sldLayout>`)
 parts['ppt/slideMasters/_rels/slideMaster1.xml.rels']=rel([['slideLayout','../slideLayouts/slideLayout1.xml'],['theme','../theme/theme1.xml']])
 parts['ppt/slideLayouts/_rels/slideLayout1.xml.rels']=rel([['slideMaster','../slideMasters/slideMaster1.xml']])
 parts['ppt/theme/theme1.xml']=showTheme(ns)
 types+='<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'
 let masters='<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>'
 if(editable&&withNotes&&slides.some(s=>s.notes)){
  refs.push(['notesMaster','notesMasters/notesMaster1.xml'])
  masters+='<p:notesMasterIdLst><p:notesMasterId r:id="rId2"/></p:notesMasterIdLst>'
  part('notesMasters/notesMaster1','notesMaster',`<p:notesMaster ${ns}><p:cSld>${tree}${noteShape('')}</p:spTree></p:cSld>${colors}</p:notesMaster>`)
  parts['ppt/notesMasters/_rels/notesMaster1.xml.rels']=rel([['theme','../theme/theme1.xml']])
 }
 const images=new Map<string,string>()
 let ids=''
 for(const [i,s] of slides.entries()){
  const n=i+1,links:Link[]=[['slideLayout','../slideLayouts/slideLayout1.xml']]
  refs.push(['slide','slides/slide'+n+'.xml'])
  ids+=`<p:sldId id="${256+i}" r:id="rId${refs.length}"/>`
  let shapes=''
  const items=editable?s.items.filter(o=>!o.hidden).flatMap(primitives):[{kind:'image',x:0,y:0,w:1200,h:675,color:'',text:'',size:0,bold:false} as Item]
  for(const [j,source] of items.entries()){
   const a:Item=['art','model'].includes(source.kind)?{...source,kind:'image',text:source.kind==='model'?modelImage(source as ModelItem,720):artImage(source,720)}:source
   if(a.kind!=='image'){shapes+=drawing(a,j+2);continue}
   let media=images.get(a.text)
   if(!media){
    const image=editable?await pictureData(a.text):{bytes:new Uint8Array(await (await png(s)).arrayBuffer()),ext:'png'}
    media=(editable?images.size+1:n)+'.'+image.ext
    parts['ppt/media/'+media]=image.bytes
    if(editable)images.set(a.text,media)
   }
   links.push(['image','../media/'+media])
   shapes+=`<p:pic><p:nvPicPr><p:cNvPr id="${j+2}" name="Penko ${j+2}"${pptDescription(a)}/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId${links.length}"><a:alphaModFix amt="${Math.round((a.opacity??100)*1000)}"/></a:blip><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${placement(a)}${preset('rect')}${borderXML(a)}</p:spPr></p:pic>`
  }
  if(editable&&withNotes&&s.notes){
   links.push(['notesSlide','../notesSlides/notesSlide'+n+'.xml'])
   part('notesSlides/notesSlide'+n,'notesSlide',`<p:notes ${ns}><p:cSld>${tree}${noteShape(s.notes)}</p:spTree></p:cSld></p:notes>`)
   parts[`ppt/notesSlides/_rels/notesSlide${n}.xml.rels`]=rel([['notesMaster','../notesMasters/notesMaster1.xml'],['slide','../slides/slide'+n+'.xml']])
  }
  parts[`ppt/slides/_rels/slide${n}.xml.rels`]=rel(links)
  const bg=editable?`<p:bg><p:bgPr>${solid(s.bg)}</p:bgPr></p:bg>`:''
  const effect=({morph:'<p:fade/>',slide:'<p:push dir="l"/>',fade:'<p:fade/>',wipe:'<p:wipe dir="r"/>',zoom:'<p:zoom dir="in"/>',lift:'<p:push dir="u"/>',split:'<p:split orient="vert" dir="out"/>'} as Partial<Record<string,string>>)[s.transition]
  const speed=s.speed===1000?'slow':s.speed===500?'med':'fast'
  const transition=effect?`<p:transition spd="${speed}">${effect}</p:transition>`:''
  part('slides/slide'+n,'slide',`<p:sld ${ns}><p:cSld>${bg}${tree}${shapes}</p:spTree></p:cSld>${transition}</p:sld>`)
 }
 parts['ppt/_rels/presentation.xml.rels']=rel(refs)
 part('presentation','presentation.main',`<p:presentation ${ns}>${masters}<p:sldIdLst>${ids}</p:sldIdLst><p:sldSz ${size}/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`)
 parts['[Content_Types].xml']=types+'</Types>'
 return zip(parts)
}
export function showTheme(ns:string){
 const palette=['242020','FFFFFF','49222B','FFF5DF','BB431E','DB6131','FFA35D','327966','3656A2','642438','3656A2','642438']
 const colors=['dk1','lt1','dk2','lt2','accent1','accent2','accent3','accent4','accent5','accent6','hlink','folHlink'].map((k,i)=>`<a:${k}><a:srgbClr val="${palette[i]}"/></a:${k}>`).join('')
 const fonts=['majorFont','minorFont'].map(k=>`<a:${k}><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:${k}>`).join('')
 const fill='<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'
 const lines=[6350,12700,19050].map(w=>`<a:ln w="${w}">${fill}</a:ln>`).join('')
 return `<a:theme ${ns} name="Penko Show"><a:themeElements><a:clrScheme name="Show">${colors}</a:clrScheme><a:fontScheme name="Show">${fonts}</a:fontScheme><a:fmtScheme name="Show"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${lines}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`
}
export const solid=(color:string)=>`<a:solidFill><a:srgbClr val="${color.slice(1).toUpperCase()}"/></a:solidFill>`
export const preset=(kind:string)=>`<a:prstGeom prst="${kind}"><a:avLst/></a:prstGeom>`
// 1200 Show units across a 13 1/3 inch widescreen canvas.
export const emu=(n:number)=>Math.round(n*10160)
export const placement=(a:Box&Partial<Item>)=>`<a:xfrm rot="${Math.round(((a.angle||0)+360)%360*60000)}" flipH="${a.flipX?1:0}" flipV="${a.flipY?1:0}"><a:off x="${emu(a.x)}" y="${emu(a.y)}"/><a:ext cx="${emu(a.w)}" cy="${emu(a.h)}"/></a:xfrm>`
export const pptDescription=(a:Item)=>a.alt?' descr="'+xmlText(a.alt).replaceAll('"','&quot;')+'"':''
export const xmlText=(text:string)=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function paragraphs(text:string,size:number,color:string,bold:boolean,style:Partial<Item>={}){
 const sz=Math.max(100,Math.min(400000,Math.round(size*80)))
 return text.split(/\r\n?|\n/).map(line=>`<a:p><a:pPr algn="${style.align==='center'?'ctr':style.align==='right'?'r':'l'}"><a:lnSpc><a:spcPts val="${Math.min(158400,Math.round(sz*1.14))}"/></a:lnSpc><a:buNone/></a:pPr><a:r><a:rPr sz="${sz}" b="${bold?1:0}" i="${style.italic?1:0}" u="${style.underline?'sng':'none'}">${paintXML({color,opacity:style.opacity})}<a:latin typeface="${style.font||'Arial'}"/></a:rPr><a:t xml:space="preserve">${xmlText(line)}</a:t></a:r><a:endParaRPr sz="${sz}"/></a:p>`).join('')
}
export function noteShape(text:string){
 return `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Notes"/><p:cNvSpPr/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr>${placement({x:45,y:465,w:585,h:390})}${preset('rect')}</p:spPr><p:txBody><a:bodyPr/><a:lstStyle/>${paragraphs(text,15,'#222222',false)}</p:txBody></p:sp>`
}
export function paintXML(o:Paint&{color:string}){
 const alpha='<a:alpha val="'+Math.round((o.opacity??100)*1000)+'"/>'
 const color=(c:string)=>'<a:srgbClr val="'+c.slice(1).toUpperCase()+'">'+alpha+'</a:srgbClr>'
 if(!o.gradient)return '<a:solidFill>'+color(o.color)+'</a:solidFill>'
 return '<a:gradFill><a:gsLst><a:gs pos="0">'+color(o.color)+'</a:gs><a:gs pos="100000">'+color(o.gradient)+'</a:gs></a:gsLst><a:lin ang="'+Math.round((o.gradientAngle??45)%360*60000)+'" scaled="1"/></a:gradFill>'
}
export function borderXML(o:Partial<Item>){
 const line=o.stroke?'<a:ln w="'+emu(o.stroke)+'">'+solid(o.outline||'#49222b')+'</a:ln>':'<a:ln><a:noFill/></a:ln>'
 return line+(o.shadow?'<a:effectLst><a:outerShdw blurRad="71120" dist="90873" dir="3806097"><a:srgbClr val="15081B"><a:alpha val="33000"/></a:srgbClr></a:outerShdw></a:effectLst>':'')
}
export function drawing(a:Item,id:number){
 const text=a.kind==='text',open=a.kind==='vector'&&!a.closed
 if(open)a={...a,outline:a.color,stroke:a.stroke||4}
 const geometry=a.kind==='vector'?vectorXML(a):a.kind==='hill'?'<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/><a:pathLst><a:path w="100" h="100"><a:moveTo><a:pt x="0" y="100"/></a:moveTo><a:quadBezTo><a:pt x="30" y="42"/><a:pt x="48" y="14"/></a:quadBezTo><a:quadBezTo><a:pt x="66" y="-14"/><a:pt x="100" y="100"/></a:quadBezTo><a:close/></a:path></a:pathLst></a:custGeom>':preset(a.kind==='oval'?'ellipse':'rect')
 const body=text?`<p:txBody><a:bodyPr wrap="${a.wrap?'square':'none'}" anchor="t" lIns="0" tIns="0" rIns="0" bIns="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>${paragraphs(a.text,fitSize(a),a.color,a.bold,a)}</p:txBody>`:''
 return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${a.kind} ${id}"${pptDescription(a)}/><p:cNvSpPr txBox="${text?1:0}"/><p:nvPr/></p:nvSpPr><p:spPr>${placement(a)}${geometry}${text||open?'<a:noFill/>':paintXML(a)}${borderXML(a)}</p:spPr>${body}</p:sp>`
}
export async function pictureData(url:string){
 if(url.startsWith('data:image/webp;')){
  const im=await loadImage(url)
  const canvas=document.createElement('canvas')
  canvas.width=im.naturalWidth;canvas.height=im.naturalHeight
  context(canvas).drawImage(im,0,0)
  url=canvas.toDataURL()
 }
 return {bytes:Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0)),ext:url.startsWith('data:image/jpeg;')?'jpg':'png'}
}
export function vectorXML(a:Item){
 const points=a.vertices!.map(([x,y],i)=>{
  const tag=i?'lnTo':'moveTo'
  return '<a:'+tag+'><a:pt x="'+Math.round(x)+'" y="'+Math.round(y)+'"/></a:'+tag+'>'
 }).join('')
 return '<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/><a:pathLst><a:path w="1000" h="1000" fill="'+(a.closed?'norm':'none')+'">'+points+(a.closed?'<a:close/>':'')+'</a:path></a:pathLst></a:custGeom>'
}
