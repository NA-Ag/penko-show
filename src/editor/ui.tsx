import {useEffect,useLayoutEffect,useRef,useState,type ButtonHTMLAttributes,type InputHTMLAttributes,type ReactNode,type RefObject,type SVGAttributes} from 'react'
import {reducedMotion} from '../engine/dom'
import {scene} from '../engine/model'
import type {Artwork,Item} from '../engine/types'
import {Cancel} from './menu'

interface DrawingProps extends SVGAttributes<SVGSVGElement>{
 slide:Artwork;selected?:number;extras?:Item[]
 /** Adds marks to the finished drawing. */
 after?:(svg:SVGSVGElement)=>void
 svgRef?:RefObject<SVGSVGElement|null>
}
/**
 * A slide drawn by the shared engine. Each render makes a new element, so animations and
 * observers of the previous drawing end with it.
 */
export function Drawing({slide,selected=-1,extras,after,svgRef,...props}:DrawingProps){
 const own=useRef<SVGSVGElement>(null),ref=svgRef||own,drawn=useRef(0)
 useLayoutEffect(()=>{
  const svg=ref.current!
  svg.replaceChildren(...scene(slide,selected,extras).childNodes);after?.(svg)
 })
 return <svg key={++drawn.current} ref={ref} viewBox="0 0 1200 675" {...props}/>
}
/** Shows one object of a slide. */
export const boxOf=(a:Item)=>[a.x,a.y,a.w,a.h].join(' ')
/** Copies a finished canvas into the page. */
export function Picture({source,...props}:{source:()=>HTMLCanvasElement;className?:string;style?:React.CSSProperties;'aria-hidden'?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null)
 useLayoutEffect(()=>{
  const from=source(),to=ref.current!
  to.width=from.width;to.height=from.height;to.getContext('2d')!.drawImage(from,0,0)
 })
 return <canvas ref={ref} {...props}/>
}

type FieldProps=Omit<InputHTMLAttributes<HTMLInputElement>,'onChange'|'value'>
/** An input that applies its value when editing ends and returns to the stored value if it is not valid. */
export function Commit({value,onCommit,...props}:FieldProps&{value:string|number;onCommit:(value:string)=>void}){
 const ref=useRef<HTMLInputElement>(null),commit=useRef(onCommit)
 commit.current=onCommit
 useLayoutEffect(()=>{ref.current!.value=String(value)})
 useEffect(()=>{
  const input=ref.current!,stored=()=>{input.value=String(shown.current)}
  const change=()=>{if(input.value&&input.validity.valid)commit.current(input.value);else stored()}
  input.addEventListener('change',change)
  return()=>input.removeEventListener('change',change)
 },[])
 const shown=useRef(value);shown.current=value
 return <input ref={ref} defaultValue={value} {...props}/>
}
export function Select({label,options,value,onChange,...props}:{label?:string;options:[value:string|number,label:string,disabled?:boolean][];value:string|number;onChange:(value:string)=>void;disabled?:boolean;id?:string}){
 return <select aria-label={label} value={value} onChange={e=>onChange(e.target.value)} {...props}>
  {options.map(([key,name,disabled])=><option key={key} value={key} disabled={disabled}>{name}</option>)}
 </select>
}
/** A labelled list, as used in the wide editors. */
export function BenchSelect({title,...props}:{title:string}&Omit<Parameters<typeof Select>[0],'label'>){
 return <label>{title}<Select label={title} {...props}/></label>
}
export function Check({label,checked,onChange,...props}:FieldProps&{label:ReactNode;checked:boolean;onChange:(checked:boolean)=>void}){
 return <label>{label}<input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)} {...props}/></label>
}
export function Range({value,onChange,...props}:FieldProps&{value:number;onChange:(value:number)=>void}){
 return <input type="range" value={value} onChange={e=>onChange(Number(e.target.value))} {...props}/>
}
export function Color({value,onChange,...props}:FieldProps&{value:string;onChange:(value:string)=>void}){
 return <input type="color" value={value} onChange={e=>onChange(e.target.value)} {...props}/>
}
export function File({onFile,...props}:FieldProps&{onFile:(file:globalThis.File)=>unknown}){
 return <input type="file" onChange={e=>{const f=e.target.files?.[0];if(f)onFile(f)}} {...props}/>
}
export function Pressed({pressed,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{pressed:boolean}){
 return <button aria-pressed={pressed} {...props}/>
}

/** Layout of the asset dialogs: a panel followed by Cancel. */
export const AssetPanel=({className,children}:{className?:string;children:ReactNode})=><><div className={className}>{children}</div><Cancel/></>
/** Layout of the wide editors: preview, fields and a bar of actions. */
export function Workbench({preview,children,tracks,actions}:{preview?:ReactNode;children:ReactNode;tracks?:ReactNode;actions?:ReactNode}){
 return <>
  <div className="benchMain"><div className="benchPreview">{preview}</div><div className="benchFields">{children}</div></div>
  {tracks}
  <div className="benchBar"><Cancel/>{actions}</div>
 </>
}

export type Slide='open'|'opening'|'closing'|'closed'
const slideTime=300
/** Follows a panel while it slides. Its contents stay until it has finished closing. */
export function useSlide(open:boolean,ref:RefObject<HTMLElement|null>):Slide{
 const [stage,setStage]=useState<Slide>(open?'open':'closed')
 useLayoutEffect(()=>{
  if(open){setStage(now=>now==='closed'?'opening':'open');return}
  if(reducedMotion()){setStage('closed');return}
  setStage(now=>now==='closed'?now:'closing')
  const timer=setTimeout(()=>setStage('closed'),slideTime)
  return()=>clearTimeout(timer)
 },[open])
 useLayoutEffect(()=>{
  // Reading the size makes the browser start the transition from the closed state.
  if(stage==='opening'){void ref.current?.offsetWidth;setStage('open')}
 },[stage,ref])
 return stage
}
/** Class names for a sliding panel. */
export const slideClass=(stage:Slide)=>stage==='closed'?'closed':stage==='open'?undefined:'shut'
/** False once the component has closed, so late results are dropped. */
export function useAlive(){
 const alive=useRef(true)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 return alive
}
/** A value that is changed in place, with a function to draw it again. */
export function useDraft<T>(make:()=>T):[T,(edit?:(draft:T)=>void)=>void,(next:T)=>void]{
 const [state,setState]=useState(()=>({value:make()}))
 return [state.value,edit=>{edit?.(state.value);setState({value:state.value})},value=>setState({value})]
}

