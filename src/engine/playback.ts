import {bindActions} from './actions'
import {bindActivities} from './activities'
import {closeAtlas,openAtlas} from './atlas'
import {playClips} from './clips'
import {animateSlide,composed} from './compose'
import {playCue,stopCue} from './cues'
import {$,button,make} from './dom'
import {bindEvents} from './events'
import {t} from './language'
import {liveBar} from './live'
import {scene} from './model'
import {followConnectors,playCamera,trail,wireVisibility} from './navigation'
import {stopPhysics} from './physics'
import {audience,deck,hooks,playing,setPlaying,show} from './session'
import {advance,entrance,nextStep,preparePlayback,stepIndex,steps} from './steps'
import {bindModels} from './turning'

export function present(n:number,restoreSteps=0){
 stopPhysics();closeAtlas()
 $('#screen').onclick=()=>advance(1)
 if(n<0)return
 if(n>=deck.slides.length){show.close();return}
 const prior=playing===n?deck.slides[n-1]:deck.slides[playing]
 setPlaying(n)
 const s=deck.slides[n],svg=scene(composed(s))
 animateSlide(svg,s,prior)
 $('#screen').replaceChildren(svg)
 preparePlayback(svg,s)
 while(stepIndex<Math.min(restoreSteps,steps.length)){
  for(const [node,a] of nextStep()){entrance(node,a);node.getAnimations({subtree:true}).forEach(animation=>animation.finish())}
 }
 playCamera(svg,s.camera)
 wireVisibility(svg);hooks.syncAudience(true,prior)
 bindModels(svg,s)
 bindActions(svg,s)
 const refreshEvents=bindEvents(svg,s)
 bindActivities(svg,s,refreshEvents)
 followConnectors(svg,s)
 if(audience&&!audience.closed)followConnectors(audience.document.querySelector("svg")!,s)
 const bar=$('#controls');bar.replaceChildren()
 stopCue()
 const cue=s.cue
 if(cue){
  const replay=button(bar,"♪",()=>playCue(cue))
  replay.ariaLabel=replay.title=t("Replay sound","Repetir sonido")
  if(navigator.userActivation?.isActive)playCue(cue)
 }
 button(bar,'←',()=>advance(-1),!n&&!steps.length&&!trail.length).ariaLabel=t('Previous','Anterior')
 make(bar,'span',(n+1)+' / '+deck.slides.length)
 button(bar,'→',()=>advance(1)).ariaLabel=t('Next','Siguiente')
 if(deck.slides.some(v=>v.pin))button(bar,t('Map','Mapa'),openAtlas)
 playClips(s,bar)
 liveBar(bar)
 const exitShow=button(bar,'✕',()=>show.close());exitShow.autofocus=true;exitShow.ariaLabel=t('Exit','Salir')
}
