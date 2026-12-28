import player,{hash} from 'virtual:player'
import {pruneActions} from '../engine/actions'
import {composed} from '../engine/compose'
import {es,t} from '../engine/language'
import {flattened,pack,parseDeck} from '../engine/model'
import {png} from '../engine/png'
import {powerpoint} from '../engine/powerpoint'
import {deck} from '../engine/session'
import type {Deck,Item,Master,Slide} from '../engine/types'
import {openSave} from './dialogs/Save'
import {choose,closeMenu,failure,sheetId} from './menu'
import {current,editor,set} from './store'
import {isPrivate,warn} from './workspace'

export function saveAs(blob:Blob,name:string){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const named=(blob:Blob,ext:string)=>saveAs(blob,(deck.name.trim()||'Penko')+'.'+ext)
export const download=(blob:Blob,ext:string)=>warn(()=>named(blob,ext))

function write(){
 const file=new Blob([pack(deck)])
 if(file.size>80000000)return failure()
 named(file,'pshow')
 const version=editor.past.at(-1)
 choose(t('Did your editable file finish downloading?','¿Terminó la descarga del archivo editable?'),[[t('File saved','Archivo guardado'),()=>{if(version===editor.past.at(-1))set({dirty:false})}]])
}
/** Downloads the editable presentation. */
export const saveNative=()=>isPrivate()?warn(write):write()
export const save=()=>openSave()

export async function exportSlides(all:boolean,editable=false,withNotes=false){
 try{
  if(all&&!editable&&deck.slides.length>100)throw Error()
  const slides=structuredClone((all?deck.slides:[current()]).map(s=>flattened(composed(s))))
  choose(t('Preparing export…','Preparando exportación…'),[])
  const id=sheetId()
  const blob=all?await powerpoint(slides,editable,withNotes):await png(slides[0])
  if(id===sheetId()){closeMenu();download(blob,all?'pptx':'png')}
 }catch{failure()}
}

export type PlayerLanguage='en'|'es'|'fr'|'pt'|'de'|'it'
/** Keeps only what the audience can see: no notes, hidden objects, program sources or paint layers. */
function visible<T extends Slide|Master>(s:T):T{
 const items=s.items.filter(o=>!o.hidden).map((o):Item=>{
  const {paintLayers:_,...copy}=o
  if(copy.live?.type==='script')copy.live={...copy.live,source:undefined}
  else if(copy.trigger)copy.trigger={...copy.trigger}
  return copy
 })
 return pruneActions({...s,notes:'',items})
}
export function exportPlayer(language:PlayerLanguage=es?'es':'en'){
 try{
  const copy:Deck={openMap:deck.openMap,format:deck.format,name:deck.name,slides:deck.slides.map(visible),theme:deck.theme}
  if(deck.master)copy.master=visible(deck.master)
  const data=pack(copy).replaceAll('<','\\u003c')
  parseDeck(data)
  const head=document.head.cloneNode(true) as HTMLHeadElement
  head.querySelectorAll('script').forEach(node=>node.remove())
  // The saved page runs the player and nothing else.
  const policy=head.querySelector<HTMLMetaElement>('meta[http-equiv="Content-Security-Policy"]')
  if(policy)policy.content=policy.content.replace(/script-src [^;]*/,'script-src '+hash)
  const html=['<!doctype html><html lang="',language,'">',head.outerHTML,
   '<body style="display:grid;grid-template-columns:1fr;grid-template-rows:1fr;place-items:center"><div id="restart"></div>',
   '<dialog id="show"><div id="screen"></div><div id="controls"></div></dialog>',
   '<script id="slides" type="application/json">',data,'</scr'+'ipt><script>',player,'</scr'+'ipt></body></html>']
  download(new Blob(html,{type:'text/html;charset=utf-8'}),'html')
 }catch{failure()}
}
