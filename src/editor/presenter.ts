import {animateSlide,composed} from '../engine/compose'
import {stopCue} from '../engine/cues'
import {$,button,make} from '../engine/dom'
import {stopEvents} from '../engine/events'
import {atlasKey,closeAtlas} from '../engine/atlas'
import {t} from '../engine/language'
import {endLive,liveShortcut} from '../engine/live'
import {destination,scene} from '../engine/model'
import {begin,playCamera,trail,visit,wireVisibility} from '../engine/navigation'
import {stopPhysics} from '../engine/physics'
import {audience,deck,hooks,playing,setAudience,show} from '../engine/session'
import {advance,entrance} from '../engine/steps'
import {stopModels} from '../engine/turning'
import type {Slide} from '../engine/types'
import {choose} from './menu'
import {editor} from './store'

export function start(n:number){
 begin(n);show.showModal()
 document.documentElement.requestFullscreen?.().catch(()=>{})
}
export function endShow(){
 endLive();stopCue();stopPhysics();closeAtlas();stopEvents();stopModels();endPresenter()
 if(document.fullscreenElement)document.exitFullscreen()
}

let clockTimer:ReturnType<typeof setInterval>|undefined
/** Opens a window for the audience and a desk with the next slide, notes and a timer. */
export function startPresenter(){
 const win=window.open('','_blank','popup,width=1100,height=700')
 if(!win){
  choose(t('Allow a second window for the audience or present on this screen.','Permite una segunda ventana para el público o presenta en esta pantalla.'),[[t('Present','Presentar'),()=>start(editor.page)]])
  return
 }
 setAudience(win)
 const doc=win.document
 doc.title='Penko Show'
 doc.body.style.cssText='margin:0;background:#101010;display:grid;place-items:center;height:100vh;overflow:hidden'
 doc.onkeydown=e=>{
  if(liveShortcut(e)||atlasKey(e))return
  if(e.key.toLowerCase()==='f'){
   if(doc.fullscreenElement)doc.exitFullscreen()
   else doc.documentElement.requestFullscreen?.().catch(()=>{})
   return
  }
  if(['ArrowRight','ArrowLeft',' ','PageUp','PageDown'].includes(e.key)){
   e.preventDefault();advance(['ArrowLeft','PageUp'].includes(e.key)?-1:1)
  }
 }
 win.onpagehide=()=>{if(audience===win)show.close()}
 show.classList.add('presenter')
 const desk=make(show,'div');desk.id='desk'
 const clock=make(desk,'div');clock.className='row'
 const timer=make(clock,'strong','00:00')
 let started=Date.now(),elapsed=0
 function tick(){
  const seconds=Math.floor((elapsed+(started?Date.now()-started:0))/1000)
  timer.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
 }
 const pause=button(clock,t('Pause','Pausa'),()=>{
  if(started){elapsed+=Date.now()-started;started=0;pause.textContent=t('Resume','Reanudar')}
  else{started=Date.now();pause.textContent=t('Pause','Pausa')}
  tick()
 })
 button(clock,t('Reset','Reiniciar'),()=>{elapsed=0;if(started)started=Date.now();tick()})
 clockTimer=setInterval(tick,500)
 make(desk,'h3',t('Next slide','Siguiente diapositiva'))
 make(desk,'div').id='nextSlide'
 make(desk,'h3',t('Speaker notes','Notas del presentador'))
 make(desk,'div').id='speakerText'
 make(desk,'p',t('Move the audience window to your second display. Share only that window. Press F there for full screen.','Mueve la ventana del público a tu segunda pantalla. Comparte solo esa ventana. Pulsa F allí para ver a pantalla completa.'))
 begin(editor.page);show.showModal()
}
function syncAudience(fresh:boolean,prior?:Slide){
 if(!audience||audience.closed)return
 const s=deck.slides[playing],doc=audience.document
 if(fresh){
  const dest=destination(s,playing,trail),next=dest===null?undefined:deck.slides[dest]
  $('#nextSlide').replaceChildren(next?scene(composed(next)):dest===null?t('Waiting for a choice','Esperando una elección'):t('End','Fin'))
  $('#speakerText').textContent=s.notes||'—'
  // Only the slide artwork is copied to the audience document.
  const svg=doc.importNode($<SVGSVGElement>('#screen svg'),true)
  svg.style.width='min(100vw,177.77vh)'
  svg.style.cursor='pointer'
  svg.onclick=e=>{
   const target=s.items[Number((e.target as Element).closest<SVGElement>('[data-index]')?.dataset.index)]?.jump
   if(target!=null)visit(target)
   else advance(1)
  }
  for(const link of svg.querySelectorAll<SVGElement>('[role=link]')){
   link.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){
     e.preventDefault();e.stopPropagation()
     visit(s.items[Number(link.dataset.index)].jump!)
    }
   }
  }
  doc.body.replaceChildren(svg)
  animateSlide(svg,s,prior)
  playCamera(svg,s.camera)
 }
 const nodes=doc.querySelectorAll<SVGElement>('[data-index]')
 $('#screen').querySelectorAll('[data-index]').forEach((g,i)=>{
  const node=nodes[i]
  if(g.hasAttribute('visibility'))node.setAttribute('visibility','hidden')
  else if(fresh||node.hasAttribute('visibility'))entrance(node,s.items[i])
 })
 wireVisibility(doc.querySelector('svg')!)
}
function endPresenter(){
 clearInterval(clockTimer)
 const other=audience;setAudience(null)
 if(other&&!other.closed)other.close()
 document.querySelector('#desk')?.remove();show.classList.remove('presenter')
}
window.addEventListener('pagehide',endPresenter)
hooks.syncAudience=syncAudience
