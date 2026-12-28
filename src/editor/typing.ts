import {useRef} from 'react'
import {queueRecovery} from './recovery'
import {preview,record,refresh} from './store'

/** Text that belongs to the presentation. One undo step covers each visit to the field. */
export function useTyping(write:(value:string)=>void){
 const fresh=useRef(true)
 return {
  onChange(e:{target:{value:string}}){
   if(fresh.current){record();fresh.current=false;refresh()}
   write(e.target.value);queueRecovery();preview()
  },
  onBlur(){fresh.current=true}
 }
}
