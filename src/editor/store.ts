import {useSyncExternalStore} from 'react'
import {flushSync} from 'react-dom'
import {pruneActions} from '../engine/actions'
import {composed} from '../engine/compose'
import {setSpanish,es,t} from '../engine/language'
import {bounds,editOrder,layout,rotatedBox,snapAxis} from '../engine/model'
import {deck,setDeck} from '../engine/session'
import type {Deck,Item} from '../engine/types'
import {adopt,leave,replaceSafely,type Origin} from '../saving/autosave'
import {preference} from '../saving/preferences'
import {closeMenu,choose,failure} from './menu'
import {queueRecovery,stopRecovery} from './recovery'
import {endSession} from './workspace'

export type Tab='home'|'insert'|'layout'|'data'|'desktopRecord'|'review'|'view'
interface Snapshot{deck:Deck;page:number;index:number;picked:Item[]}
export type Guide=[x1:number,y1:number,x2:number,y2:number]
export interface Brush{type:string;values:Partial<Item>}

export const phoneWidth=matchMedia('(max-width:690px)')
/**
 * State of the open editor. The presentation is edited in place, so every change goes through
 * change() or record(), which keep the undo history, and render() or preview(), which redraw.
 */
export const editor={
 page:0,index:-1,picked:[] as Item[],
 past:[] as Snapshot[],future:[] as Snapshot[],dirty:false,
 tab:'home' as Tab,panel:innerWidth>980,strip:preference('strip',true),drawer:false,dark:preference('dark',false),phone:phoneWidth.matches,
 // Preferences of this session. They never enter a slide or its exports.
 snapping:preference('snapping',true),grid:preference('grid',0),rulers:preference('rulers',false),brush:null as Brush|null,theme:0,
 /** Alignment lines shown while dragging. */
 lines:[] as Guide[],
 dragging:false,
 /** The selected text is being written on the slide itself. */
 writing:false,
 /** The area drawn to select several objects. */
 marquee:null as {x:number;y:number;w:number;h:number}|null
}
let full=0,light=0
const listeners=new Set<()=>void>()
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}}
/** Re-renders after any change to the presentation or the editor. */
export const useEditor=()=>useSyncExternalStore(subscribe,()=>full)
/** Also re-renders while text is typed or objects are dragged. */
export const usePreview=()=>useSyncExternalStore(subscribe,()=>light)
const notify=()=>listeners.forEach(fn=>fn())
/** Redraws the open slide only. */
export function preview(){light++;notify()}
export function refresh(){full++;light++;notify()}
/** Redraws everything after checking the selection. */
export function render(){
 if(blocked(item()))editor.index=-1
 const a=item()
 if(a?.kind!=='text')editor.writing=false
 if(!a||!editor.picked.includes(a))editor.picked=[]
 document.documentElement.lang=es?'es':'en'
 refresh()
}
/** Draws now, for actions that continue on the updated page. */
export const renderNow=()=>flushSync(render)
export function set(patch:Partial<typeof editor>){Object.assign(editor,patch);refresh()}

export const current=()=>deck.slides[editor.page]
export const item=():Item|undefined=>current().items[editor.index]
export function blocked(a?:Item){
 return !!a&&!!(a.locked||a.hidden||a.group&&current().items.some(o=>o.group===a.group&&(o.locked||o.hidden)))
}

/** Undo steps as plain data. Selected objects are listed by position, because they are the same objects as in the slide. */
interface StoredStep{deck:Deck;page:number;index:number;picked:number[]}
const storedSteps=new WeakMap<Snapshot,StoredStep>()
export const steps={
 read(){
  const plain=(list:Snapshot[])=>list.map(state=>{
   let step=storedSteps.get(state)
   if(!step)storedSteps.set(state,step={...state,picked:state.picked.map(a=>state.deck.slides[state.page].items.indexOf(a))})
   return step
  })
  return [plain(editor.past),plain(editor.future)] as [StoredStep[],StoredStep[]]
 },
 write(past:StoredStep[],future:StoredStep[]){
  const live=(list:StoredStep[])=>list.map(step=>{
   const state={...step,picked:step.picked.map(i=>step.deck.slides[step.page].items[i]).filter(Boolean)}
   storedSteps.set(state,step);return state
  })
  editor.past=live(past);editor.future=live(future);render()
 }
}

const snap=():Snapshot=>structuredClone({deck,page:editor.page,index:editor.index,picked:editor.picked})
export function record(state=snap()){
 editor.past.push(state)
 if(editor.past.length>60)editor.past.shift()
 editor.future=[];editor.dirty=true;queueRecovery()
}
function restore(from:Snapshot[],to:Snapshot[]){
 const state=from.pop()
 if(!state)return
 to.push(snap())
 const {deck,...selection}=state
 setDeck(deck);Object.assign(editor,selection,{dirty:true})
 queueRecovery();render()
}
export const undo=()=>restore(editor.past,editor.future)
export const redo=()=>restore(editor.future,editor.past)
export function change(fn:()=>void){
 record();fn()
 const s=pruneActions(current())
 if(s.next==='choice'&&!s.items.some(o=>o.jump!=null))delete s.next
 render()
}

export const askDiscard=(action:()=>void)=>{choose(t('Discard unsaved changes?','¿Descartar los cambios sin guardar?'),[[t('Replace presentation','Reemplazar presentación'),action]])}
export function replace(next:Deck,origin:Origin='template',page=0){
 const apply=()=>{
  endSession();leave();stopRecovery();setDeck(next)
  Object.assign(editor,{theme:next.theme?-1:0,page:next.slides[page]?page:0,index:-1,past:[],future:[],dirty:false})
  adopt(origin);render()
 }
 if(editor.dirty)replaceSafely(apply,()=>askDiscard(apply))
 else apply()
}
export function insert(s:Deck['slides'][number]){
 if(deck.slides.length>=500)return failure()
 change(()=>{editOrder(deck.slides,()=>deck.slides.splice(++editor.page,0,s));editor.index=-1})
}
/** Adds an object and opens its properties. */
export function add(a:Item,prepare?:(a:Item)=>void,write=true){
 if(current().items.length>=200)return failure()
 editor.tab='home';editor.panel=true
 flushSync(()=>change(()=>{prepare?.(a);editor.index=current().items.push(a)-1}))
 if(a.kind!=='text'||!write)return
 if(editor.phone)document.querySelector<HTMLTextAreaElement>('#props textarea')?.select();else set({writing:true})
}
export function remove(){
 if(item())change(()=>{const list=selection();current().items=current().items.filter(a=>!list.includes(a));editor.index=-1})
}
/** Shows or locks an object, along with the rest of its group. */
export function toggleLayer(o:Item,key:'hidden'|'locked'){
 change(()=>{
  const value=!o[key]
  for(const a of current().items)if(a===o||o.group&&o.group===a.group)a[key]=value
  editor.index=-1;editor.picked=[]
 })
}

// Selection belongs to the current slide. Only explicit groups are saved.
export function selection():Item[]{
 const a=item()
 if(!a)return []
 const pool=editor.picked.includes(a)?editor.picked:[a]
 const groups=new Set(pool.map(o=>o.group).filter(Boolean))
 return current().items.filter(o=>pool.includes(o)||groups.has(o.group))
}
export function pick(i:number,multi:boolean){
 const a=current().items[i]
 if(blocked(a))return
 if(!multi||!a){editor.picked=[];editor.index=i;return}
 const list=selection()
 editor.picked=list.includes(a)?list.filter(o=>o!==a&&(!a.group||a.group!==o.group)):[...list,a]
 editor.index=current().items.indexOf(editor.picked.at(-1)!)
}
export function selectAll(){
 editor.picked=current().items.filter(o=>!blocked(o))
 editor.index=current().items.indexOf(editor.picked[0]);editor.tab='home';render()
}
/** Moves objects together, keeping them on the slide. Returns the alignment lines they meet. */
export function moveSet(list:Item[],originals:Item[],dx:number,dy:number,snapWidth=0){
 const b=bounds(originals),rest=current().items.filter(o=>!list.includes(o)&&!o.hidden).map(rotatedBox)
 const lines:Guide[]=[],{grid}=editor
 if(snapWidth){
  const tolerance=5*1200/snapWidth
  const x=snapAxis(b.x+dx,b.w,1200,rest.map(o=>[o.x,o.w]),tolerance)
  const y=snapAxis(b.y+dy,b.h,675,rest.map(o=>[o.y,o.h]),tolerance)
  if(grid){
   for(const [start,axis] of [[b.x+dx,x],[b.y+dy,y]] as const)if(axis.guide==null){
    axis.guide=Math.round(start/grid)*grid;axis.offset=axis.guide-start
   }
  }
  dx+=x.offset;dy+=y.offset
  if(x.guide!=null)lines.push([x.guide,0,x.guide,675])
  if(y.guide!=null)lines.push([0,y.guide,1200,y.guide])
 }
 dx=Math.max(1-b.x-b.w,Math.min(1199-b.x,dx))
 dy=Math.max(1-b.y-b.h,Math.min(674-b.y,dy))
 list.forEach((o,i)=>{o.x=originals[i].x+dx;o.y=originals[i].y+dy})
 return lines
}

export const togglePanel=(open:boolean)=>set({panel:open})
export function openTab(key:Tab){
 set({panel:editor.tab!==key||!editor.panel,tab:key})
 const panel=document.querySelector('#panel')
 if(panel)panel.scrollTop=0
}
export const toggleStrip=()=>set({strip:!editor.strip})
export const toggleTheme=()=>set({dark:!editor.dark})
export function toggleLanguage(){setSpanish(!es);render()}
/** Closes the open dialog, then changes the presentation. */
export function apply(fn:()=>void){closeMenu();change(fn)}
export const drawing=()=>composed(current())

setDeck({format:'present1',name:t('Beyond the horizon','Más allá del horizonte'),slides:[0,1,2].map(n=>layout(n,t))})
