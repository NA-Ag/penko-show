import './settings'
import {createRoot} from 'react-dom/client'
import {App,blank} from './editor/App'
import {PrivateBadge,PrivatePanel} from './editor/PrivatePanel'
import {editor,replace,steps} from './editor/store'
import {hideWhileLocked,watchWorkspace} from './editor/workspace'
import {es,t} from './engine/language'
import {pack,parseDeck} from './engine/model'
import {deck} from './engine/session'
import {keepOffline} from './offline'
import {start} from './saving/autosave'
import {Recovery} from './saving/Recovery'
import './style.css'

document.documentElement.lang=es?'es':'en'
async function open(){
 const root=document.getElementById('root')!
 // The lock screen lives outside the editor, which leaves the page while the workspace is locked.
 const guard=document.createElement('div')
 guard.id='guard';document.body.append(guard)
 hideWhileLocked(root);watchWorkspace()
 const openLast=await start({
  t,name:()=>deck.name,blank,busy:()=>editor.dragging,steps,
  pack:()=>({body:JSON.stringify([editor.page,pack(deck)])}),
  open:body=>{
   const [page,data]=JSON.parse(body) as [number,string]
   editor.dirty=false;replace(parseDeck(data),'file',page)
  }
 })
 await openLast()
 createRoot(root).render(<Recovery><App/></Recovery>)
 createRoot(guard).render(<><PrivatePanel/><PrivateBadge/></>)
 // The browser tests read the open presentation. The published file does not contain this module.
 if(import.meta.env.MODE==='test')void import('../tests/expose')
}
void open()
keepOffline()
