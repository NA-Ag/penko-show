import {$,reducedMotion} from './dom'
import {t} from './language'
import {revealOrder} from './model'
import {follow,previous,runPath,visit,wireVisibility} from './navigation'
import {hooks} from './session'
import type {Item,Slide} from './types'

/** What each advance reveals on the current slide. */
export let steps:[SVGElement,Item][][]=[],stepIndex=0
export function nextStep(){return steps[stepIndex++]}

export function entrance(g:SVGElement,a:Item){
 g.removeAttribute('visibility')
 runPath(g,a)
 if(reducedMotion())return
 if(a.effect==='trace'){
  const path=g.querySelector('polyline')
  const duration=a.duration??900,delay=a.delay||0
  if(path){
   path.setAttribute('pathLength','1')
   path.animate([{strokeDasharray:'1 1',strokeDashoffset:'1'},{strokeDasharray:'1 1',strokeDashoffset:'0'}],{duration,delay,fill:'backwards'})
  }else g.firstElementChild!.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],{duration,delay,fill:'backwards'})
  return
 }
 const targets=[...g.children] as SVGElement[]
 const effect=a.effect&&a.effect!=='none'
 if(!effect&&!a.delay)return
 for(const el of targets){
  el.style.transformBox='fill-box';el.style.transformOrigin='center'
  const transform=a.effect==='rise'?'translateY(45px)':a.effect==='zoom'?'scale(.75)':a.effect==='spin'?'rotate(-85deg) scale(.6)':a.effect==='sweep'?'translateX(-120px)':a.effect==='bounce'?'translateY(-75px)':'none'
  el.getAnimations().forEach(anim=>anim.cancel())
  const frames:Keyframe[]=[{opacity:0,transform},{opacity:1,transform:'none'}]
  if(a.effect==='bounce')frames.splice(1,0,{opacity:1,transform:'translateY(0)',offset:.55},{opacity:1,transform:'translateY(-22px)',offset:.74})
  el.animate(frames,{duration:effect?(a.duration??450):0,delay:a.delay||0,fill:'backwards',easing:'ease-out'})
 }
}
export function preparePlayback(svg:SVGSVGElement,s:Slide){
 steps=[];stepIndex=0
 const nodes=svg.querySelectorAll<SVGElement>('[data-index]')
 steps=revealOrder(s.items).map(unit=>unit.map(i=>[nodes[i],s.items[i]]))
 nodes.forEach(g=>{
  const a=s.items[Number(g.dataset.index)]
  if(a.hidden)return
  const jump=a.jump
  if(jump!=null){
   g.setAttribute('role','link');g.setAttribute('tabindex','0')
   g.setAttribute('aria-label',t('Go to slide ','Ir a diapositiva ')+(jump+1))
   g.style.cursor='pointer'
   g.onclick=e=>{e.stopPropagation();visit(jump)}
   g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();visit(jump)}}
  }
  if(!a.step){entrance(g,a);return}
  g.setAttribute('visibility','hidden')
 })
}
export function advance(d:number){
 if(d>0&&stepIndex<steps.length){for(const [g,a] of steps[stepIndex++])entrance(g,a)}
 else if(d<0&&stepIndex){for(const [g] of steps[--stepIndex])g.setAttribute('visibility','hidden')}
 else return d<0?previous():follow()
 wireVisibility($<SVGSVGElement>('#screen svg'));hooks.syncAudience(false)
}
