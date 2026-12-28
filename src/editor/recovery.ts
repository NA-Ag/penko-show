import {useSyncExternalStore} from 'react'
import {entry,store} from '../engine/files'
import {t} from '../engine/language'
import {pack} from '../engine/model'
import {deck} from '../engine/session'
import {seal,touch} from '../saving/autosave'
import {choose,sheetId} from './menu'
import {save} from './output'

/** Encrypted copy of the open presentation, updated while it is edited. */
interface Recovery{id:string;serial:number;password:string;timer?:ReturnType<typeof setTimeout>}
interface State{active:string|null;alert:string}
let recovery:Recovery|null=null,state:State={active:null,alert:''}
const listeners=new Set<()=>void>()
function update(next:State){state=next;listeners.forEach(fn=>fn())}
export const useRecovery=()=>useSyncExternalStore(fn=>{listeners.add(fn);return()=>{listeners.delete(fn)}},()=>state)
export const recoveryId=()=>recovery?.id

export function stopRecovery(){
 if(recovery){clearTimeout(recovery.timer);recovery.password='';recovery=null}
 update({active:null,alert:''})
}
export function queueRecovery(){
 touch()
 const running=recovery
 if(!running)return
 clearTimeout(running.timer)
 const serial=++running.serial
 running.timer=setTimeout(()=>write(running,serial),1200)
}
async function write(running:Recovery,serial:number){
 try{
  const row=await entry('',pack(deck),'show',running.password)
  if(recovery!==running||serial!==running.serial)return false
  await store('put',{...row,id:running.id,recovery:true})
  return recovery===running
 }catch{
  if(running===recovery&&serial===running.serial){
   stopRecovery()
   const alert=t('Recovery stopped. Save a copy.','Recuperación detenida. Guarda una copia.')
   update({active:null,alert})
   if(sheetId())choose(alert,[[t('Save a copy','Guardar una copia'),save]])
  }
  return false
 }
}
/** Starts recovery and reports whether the first copy was stored. */
export async function startRecovery(password:string){
 const running=recovery={id:crypto.randomUUID(),serial:0,password}
 if(!await write(running,0))return false
 // The presentation now has a protected copy, so the readable one goes.
 seal();update({active:running.id,alert:''});return true
}
