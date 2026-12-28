// Only slide artwork and the live canvas are eligible for an exported frame.
import {activeAtlas} from './atlas'
import {stopClips} from './clips'
import {$,button,context,make} from './dom'
import {t} from './language'
import {audience,deck,hooks,playing,show} from './session'
import type {Point} from './types'

type Tool='pass'|'laser'|'spot'|'lens'|'pen'|'highlight'|'erase'
interface Stroke{tool:Tool|'clear';id:number;pts:Point[];width:number;color:string}
interface Sheet{lines:Stroke[];redo:Stroke[];style:number}
interface LiveDesk{mount(b:HTMLButtonElement):void;toggle(what:string):void;fold():void;close():void}

export let liveDesk:LiveDesk|null=null
export function endLive(){
 stopClips()
 liveDesk?.close();liveDesk=null
 hooks.finishTake()
}
export function liveShortcut(e:KeyboardEvent){
 if(activeAtlas||e.metaKey||e.ctrlKey||e.altKey||(e.target as Element).closest?.('input,select,textarea'))return false
 const key=e.key.toLowerCase()
 if(key==='b'||key==='w'){
  e.preventDefault()
  if(!e.repeat)liveDesk?.toggle(key==='b'?'black':'board')
  return true
 }
 return false
}
export function liveBar(bar:Element){
 const trigger=button(bar,t('Live tools','En vivo'),()=>liveDesk!.toggle('tools'))
 if(!liveDesk)liveDesk=makeLiveDesk()
 liveDesk.mount(trigger)
}
export function liveSave(blob:Blob,ext:string){
 hooks.output(()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=(deck.name.trim()||'Show')+'-'+(playing+1)+'.'+ext
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 })
}
export function makeLiveDesk():LiveDesk{
 const sessions=new Map<number,{slide:Sheet;board:Sheet}>(),panel=make(show,'div')
 panel.className='livePanel';panel.hidden=true
 const toolbar=make(panel,'div');toolbar.className='liveRow'
 let canvas!:HTMLCanvasElement,mirror:HTMLCanvasElement|null=null,trigger!:HTMLButtonElement,board=false,black=false
 let active:Stroke|null=null,marker:Point|null=null,tool:Tool='pass',sheet!:Sheet,slides!:{slide:Sheet;board:Sheet},lens:HTMLCanvasElement|null=null
 const ink=document.createElement('canvas')
 ink.width=1440;ink.height=810
 const pen=context(ink)
 const tools:[Tool,string][]=[
  ['pass',t('Interact','Interactuar')],['laser',t('Laser','Láser')],['spot',t('Spotlight','Foco')],['lens',t('Magnifier','Lupa')],
  ['pen',t('Pen','Pluma')],['highlight',t('Highlighter','Resaltador')],['erase',t('Eraser','Borrador')]
 ]
 const buttons=tools.map(([key,name])=>button(toolbar,name,()=>select(key)))
 const row=make(panel,'div');row.className='liveRow'
 const color=make(row,'input');color.type='color';color.value='#ef4636';color.ariaLabel=t('Ink colour','Color de tinta')
 const width=make(row,'input');width.type='range';width.min='2';width.max='24';width.value='6';width.ariaLabel=t('Ink width','Grosor de tinta')
 const undo=button(row,t('Undo','Deshacer'),()=>{if(!active&&sheet.lines.length){sheet.redo.push(sheet.lines.pop()!);draw()}})
 const redo=button(row,t('Redo','Rehacer'),()=>{if(!active&&sheet.redo.length){sheet.lines.push(sheet.redo.pop()!);draw()}})
 button(row,t('Clear','Limpiar'),()=>{if(!active&&sheet.lines.length){sheet.lines.push({tool:'clear',id:0,pts:[],width:0,color:''});sheet.redo=[];draw()}})
 const white=button(row,t('Whiteboard','Pizarra'),()=>toggle('board'))
 const grid=make(row,'select');grid.ariaLabel=t('Board style','Estilo de pizarra')
 for(const name of [t('Plain','Lisa'),t('Grid','Cuadrícula'),t('Ruled','Rayada'),t('Chalkboard','Pizarra verde')])make(grid,'option',name)
 grid.onchange=()=>{sheet.style=grid.selectedIndex;draw()}
 const blackout=button(row,t('Blackout','Pantalla negra'),()=>toggle('black'))
 const save=button(row,'PNG',async()=>{
  save.disabled=true
  try{
   const out=document.createElement('canvas');out.width=1920;out.height=1080
   await captureArtwork(out)
   out.toBlob(b=>{if(b)liveSave(b,'png')})
  }catch{info.textContent=t('Could not capture this slide.','No se pudo capturar esta diapositiva.')}
  finally{save.disabled=false}
 })
 save.title=save.ariaLabel=t('Save annotated PNG','Guardar PNG con anotaciones')
 if(hooks.recordingStudio)button(row,t('Record','Grabar'),hooks.recordingStudio)
 button(row,t('Close tools','Cerrar herramientas'),()=>toggle('tools'))
 const info=make(panel,'small',t('Ink lasts until you exit. Save a PNG to keep it. W · whiteboard   B · blackout','La tinta dura hasta que salgas. Guarda un PNG para conservarla. W · pizarra   B · pantalla negra'))
 function select(key:Tool){
  tool=key;marker=null;active=null;lens=null
  if(key==='lens'&&!board){
   const frame=document.createElement('canvas');frame.width=1920;frame.height=1080
   const pad=canvas
   captureArtwork(frame,false).then(()=>{
    if(canvas===pad&&tool==='lens'){lens=frame;draw(true)}
   }).catch(()=>{if(canvas===pad)select('pass')})
  }
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(tools[i][0]===key)))
  canvas.style.pointerEvents=black||board||tool!=='pass'?'auto':'none'
  canvas.style.cursor=tool==='laser'?'none':tool==='pass'?'default':'crosshair'
  white.setAttribute('aria-pressed',String(board))
  blackout.setAttribute('aria-pressed',String(black))
  grid.hidden=!board;grid.selectedIndex=sheet.style
  trigger.setAttribute('aria-expanded',String(!panel.hidden))
  draw()
 }
 function toggle(what:string){
  if(what==='tools'){
   panel.hidden=!panel.hidden
   if(panel.hidden){black=false;board=false;sheet=slides.slide}
   select('pass');return
  }
  if(what==='black'){black=!black;select(tool);return}
  black=false;board=!board;panel.hidden=false
  sheet=board?slides.board:slides.slide;select(board?'pen':'pass')
 }
 function paintLine(line:Stroke){
  if(line.tool==='clear'){pen.clearRect(0,0,1440,810);return}
  pen.save()
  pen.strokeStyle=line.color;pen.lineWidth=line.width
  pen.lineCap=pen.lineJoin='round'
  if(line.tool==='erase'){pen.globalCompositeOperation='destination-out';pen.lineWidth*=4}
  if(line.tool==='highlight'){pen.globalAlpha=.38;pen.lineWidth*=4}
  pen.beginPath()
  const [x,y]=line.pts[0];pen.moveTo(x,y);pen.lineTo(x+.01,y)
  for(const p of line.pts)pen.lineTo(...p)
  pen.stroke();pen.restore()
 }
 function draw(pointerOnly=false){
  const ctx=context(canvas)
  ctx.clearRect(0,0,1440,810)
  if(!pointerOnly){
   pen.clearRect(0,0,1440,810)
   for(const line of sheet.lines)paintLine(line)
   if(active)paintLine(active)
   undo.disabled=!sheet.lines.length;redo.disabled=!sheet.redo.length
  }
  if(black){ctx.fillStyle='#000';ctx.fillRect(0,0,1440,810)}
  else{
   if(board){
    ctx.fillStyle=sheet.style===3?'#153c37':'#fffef9';ctx.fillRect(0,0,1440,810)
    if(sheet.style===1||sheet.style===2){
     ctx.fillStyle='#cedae4'
     for(let i=0;i<1440;i+=45){ctx.fillRect(0,i,1440,1);if(sheet.style===1)ctx.fillRect(i,0,1,810)}
    }
   }
   ctx.drawImage(ink,0,0)
   if(marker){
    const [x,y]=marker
    if(tool==='lens'){
     if(lens||board){
      ctx.save()
      ctx.beginPath();ctx.arc(x,y,133,0,Math.PI*2);ctx.clip()
      ctx.translate(x,y);ctx.scale(2,2);ctx.translate(-x,-y)
      ctx.drawImage(board?canvas:lens!,0,0,1440,810)
      if(!board)ctx.drawImage(ink,0,0)
      ctx.restore()
      ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.stroke()
     }
    }else if(tool==='spot'){
     const shade=ctx.createRadialGradient(x,y,120,x,y,160)
     shade.addColorStop(0,'#0000');shade.addColorStop(1,'#090d19b8')
     ctx.fillStyle=shade;ctx.fillRect(0,0,1440,810)
    }else{
     ctx.save();ctx.shadowBlur=15;ctx.shadowColor=color.value
     ctx.fillStyle=color.value;ctx.beginPath();ctx.arc(x,y,12,0,2*Math.PI);ctx.fill()
     ctx.fillStyle='white';ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.fill();ctx.restore()
    }
   }
  }
  if(mirror){const g=context(mirror);g.clearRect(0,0,1440,810);g.drawImage(canvas,0,0)}
 }
 function mount(b:HTMLButtonElement){
  trigger=b;active=marker=null;board=false
  const blank=():Sheet=>({lines:[],redo:[],style:0})
  if(!sessions.has(playing))sessions.set(playing,{slide:blank(),board:blank()})
  slides=sessions.get(playing)!;sheet=slides.slide
  canvas=make($('#screen'),'canvas');canvas.className='liveInk'
  canvas.width=1440;canvas.height=810
  mirror=null
  if(audience&&!audience.closed){
   mirror=audience.document.createElement('canvas');mirror.width=1440;mirror.height=810
   mirror.style.cssText='position:absolute;inset:0;margin:auto;width:min(100vw,177.77vh);pointer-events:none'
   audience.document.body.append(mirror)
  }
  const point=(e:PointerEvent):Point=>{
   const r=canvas.getBoundingClientRect()
   return [1440*(e.clientX-r.left)/r.width,810*(e.clientY-r.top)/r.height]
  }
  canvas.onclick=e=>e.stopPropagation()
  canvas.onpointerdown=e=>{
   if(black||active||e.button!==0||tool==='pass')return
   e.preventDefault();canvas.setPointerCapture(e.pointerId)
   if(['laser','spot','lens'].includes(tool)){marker=point(e);draw(true);return}
   active={id:e.pointerId,pts:[point(e)],tool,width:+width.value,color:color.value};draw()
  }
  canvas.onpointermove=e=>{
   if(black)return
   if(['laser','spot','lens'].includes(tool)){marker=point(e);draw(true)}
   if(active?.id===e.pointerId){active.pts.push(point(e));draw()}
  }
  canvas.onpointerup=e=>{
   if(active?.id!==e.pointerId)return
   active.pts.push(point(e));sheet.lines.push(active);sheet.redo=[];active=null;draw()
  }
  canvas.onpointerleave=()=>{if(marker){marker=null;draw(true)}}
  canvas.onpointercancel=canvas.onlostpointercapture=(e:PointerEvent)=>{if(active?.id===e.pointerId){active=null;draw()}}
  select(tool)
 }
 return {mount,toggle,fold(){panel.hidden=true;trigger.setAttribute('aria-expanded','false');select('pass')},close(){panel.remove();canvas?.remove();mirror?.remove();sessions.clear()}}
}

// Freeze computed animation styles before rasterising. Never capture the browser or desktop.
export async function captureArtwork(target:HTMLCanvasElement,includeInk=true){
 const map=show.querySelector('.atlasPane svg')
 const svg=map||document.querySelector('#screen svg')
 if(!svg)return
 const clone=svg.cloneNode(true) as SVGElement
 clone.setAttribute('width',String(target.width));clone.setAttribute('height',String(target.height))
 const originals=[svg,...svg.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll<SVGElement>('*')]
 const animated=new Set(svg.getAnimations({subtree:true}).map(a=>(a.effect as KeyframeEffect|null)?.target))
 for(let i=0;i<originals.length;i++)if(animated.has(originals[i])){
  const style=getComputedStyle(originals[i])
  for(const k of ['opacity','transform','transformOrigin','transformBox','clipPath','strokeDasharray','strokeDashoffset','fill'] as const)copies[i].style[k]=style[k]
 }
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}))
 try{
  const image=new Image();image.src=url;await image.decode()
  if(!svg.isConnected)return
  const ctx=context(target)
  ctx.fillStyle='#111';ctx.fillRect(0,0,target.width,target.height)
  ctx.drawImage(image,0,0,target.width,target.height)
  const video=document.querySelector<HTMLVideoElement>('#screen video')
  if(!map&&video&&!video.hidden&&video.readyState>=2){
   const r=video.getBoundingClientRect(),b=$('#screen').getBoundingClientRect()
   const scale=target.width/b.width,k=Math.min(r.width/video.videoWidth,r.height/video.videoHeight)*scale
   const w=video.videoWidth*k,h=video.videoHeight*k
   const x=(r.left-b.left)*scale,y=(r.top-b.top)*scale
   if(r.width>=b.width-1)ctx.fillRect(0,0,target.width,target.height)
   ctx.drawImage(video,x+(r.width*scale-w)/2,y+(r.height*scale-h)/2,w,h)
  }
  const overlay=document.querySelector<HTMLCanvasElement>('#screen .liveInk')
  if(includeInk&&!map&&overlay)ctx.drawImage(overlay,0,0,target.width,target.height)
 }finally{URL.revokeObjectURL(url)}
}
