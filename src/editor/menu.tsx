import {useLayoutEffect,useRef,useSyncExternalStore,type ReactNode,type RefObject} from 'react'
import {t} from '../engine/language'

type Kind=''|'fileDrawer'|'gallery'|'studio'|'design'|'motion'|'drawing'|'painting'|'workbench'|'assets'|'gallery editions'
export type Choice=[label:string,action:()=>unknown]
interface Sheet{id:number;title:string;kind:Kind;drawer?:'files'|'library';body:ReactNode}

let sheet:Sheet|null=null,serial=0
const listeners=new Set<()=>void>()
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}}
function show(next:Sheet|null){sheet=next;listeners.forEach(fn=>fn())}
export const useSheet=()=>useSyncExternalStore(subscribe,()=>sheet)
/** Identifies the open dialog, so late results of a closed one are dropped. */
export const sheetId=()=>sheet?.id
const element=()=>document.querySelector<HTMLDialogElement>('#menu')

/** Opens a dialog, or replaces the one that is open. */
export function openSheet(title:string,body:ReactNode,kind:Kind='',drawer?:'files'|'library'){
 show({id:++serial,title,body,kind,drawer});return serial
}
export function closeMenu(){
 show(null);element()?.close()
}
export const choose=(title:string,choices:Choice[],before?:ReactNode,after?:ReactNode)=>
 openSheet(title,<>{before}<Choices choices={choices}/>{after}</>)
export function failure(){
 choose(t('Could not complete. Check the file and its size.','No se pudo completar. Revisa el archivo y su tamaño.'),[])
}

export const Cancel=()=><button onClick={closeMenu}>{t('Cancel','Cancelar')}</button>
function Choices({choices}:{choices:Choice[]}){
 return <>
  {choices.map(([label,action])=><button key={label} onClick={()=>{closeMenu();action()}}>{label}</button>)}
  <Cancel/>
 </>
}
/** Shows the dialog. It comes before the contents, so they can measure themselves as they appear. */
function Opener({dialog}:{dialog:RefObject<HTMLDialogElement|null>}){
 useLayoutEffect(()=>{
  const element=dialog.current!
  if(!element.open)element.showModal()
  element.scrollTop=0
 },[dialog])
 return null
}
/** The dialog shared by every tool. Its contents are removed when it closes. */
export function Menu(){
 const open=useSheet(),ref=useRef<HTMLDialogElement>(null)
 useLayoutEffect(()=>{if(!open&&ref.current!.open)ref.current!.close()},[open])
 return <dialog ref={ref} id="menu" className={open?.kind} data-drawer={open?.drawer} aria-labelledby="menuTitle"
  onClose={e=>{if(e.target===ref.current&&!ref.current.open)show(null)}}
  onClick={e=>{
   if(e.target!==ref.current||!open?.drawer)return
   const r=ref.current.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right)closeMenu()
  }}>
  {open&&<Opener key={open.id} dialog={ref}/>}
  <h2 id="menuTitle">{open?.title}</h2>
  <div key={open?.id}>{open?.body}</div>
 </dialog>
}
