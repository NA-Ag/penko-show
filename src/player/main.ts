import {atlasKey,closeAtlas} from '../engine/atlas'
import {stopCue} from '../engine/cues'
import {$,button} from '../engine/dom'
import {stopEvents} from '../engine/events'
import {setSpanish,setWords,t} from '../engine/language'
import {endLive,liveShortcut} from '../engine/live'
import {parseDeck} from '../engine/model'
import {begin} from '../engine/navigation'
import {stopPhysics} from '../engine/physics'
import {deck,setDeck,setShow,show} from '../engine/session'
import {advance} from '../engine/steps'
import {stopModels} from '../engine/turning'
import {playerWords} from './words'

const language=document.documentElement.lang
setSpanish(language==='es');setWords(playerWords(language))
setShow($<HTMLDialogElement>('#show'));setDeck(parseDeck($('#slides').textContent!))
document.title=deck.name
const restart=button($('#restart'),t('Play again','Volver a presentar'),play)
function play(){begin(0);show.showModal()}
show.onclose=()=>{endLive();stopCue();stopPhysics();closeAtlas();stopEvents();stopModels();restart.focus()}
window.onkeydown=e=>{
 const target=e.target as Element
 if(target.closest('input,select,textarea'))return
 if(show.open&&(liveShortcut(e)||atlasKey(e)))return
 if(!show.open||target.closest('button')&&e.key===' ')return
 if(['ArrowRight','ArrowLeft',' ','PageUp','PageDown'].includes(e.key)){
  e.preventDefault();advance(['ArrowLeft','PageUp'].includes(e.key)?-1:1)
 }
 if(e.key.toLowerCase()==='f'){
  if(document.fullscreenElement)document.exitFullscreen()
  else document.documentElement.requestFullscreen?.().catch(()=>{})
 }
}
play()
