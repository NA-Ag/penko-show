import {useState} from 'react'
import {t} from '../engine/language'
import {box,editOrder,layout,pack,parseDeck,textInk} from '../engine/model'
import {reusableItems} from '../engine/reuse'
import {deck} from '../engine/session'
import type {Item,Slide} from '../engine/types'
import {openFile,placePhoto} from './dialogs/Open'
import {choose,closeMenu,failure,openSheet} from './menu'
import {add,change,current,editor,insert,item,record,render,selection} from './store'

const type='application/x-penko-show'
interface Copied{items?:Item[];slide?:Slide}

// Slides
export function newSlide(){
 // A new slide follows the colours of the one before it.
 const {bg}=current(),next=layout(3,t)
 for(const a of next.items)if(a.kind==='text'){a.color=textInk(bg);a.wrap=true}
 insert({...next,bg,transition:current().transition})
}
export function duplicateSlide(n=editor.page){
 editor.page=n;insert(structuredClone(deck.slides[n]))
}
export function removeSlide(n=editor.page){
 if(deck.slides.length===1)return
 change(()=>{editOrder(deck.slides,()=>deck.slides.splice(n,1));editor.page=Math.max(0,Math.min(n<editor.page?editor.page-1:editor.page,deck.slides.length-1));editor.index=-1})
}
export function moveSlide(from:number,to:number){
 if(from===to||!deck.slides[from]||!deck.slides[to])return
 const open=current()
 change(()=>{editOrder(deck.slides,()=>deck.slides.splice(to,0,...deck.slides.splice(from,1)));editor.page=deck.slides.indexOf(open);editor.index=-1})
}
export function goTo(n:number){
 if(!deck.slides[n])return
 Object.assign(editor,{page:n,index:-1});render()
}
export function slideMenu(n:number){
 goTo(n)
 choose(t('Slide ','Diapositiva ')+(n+1),[
  [t('New slide','Nueva diapositiva'),newSlide],[t('Duplicate slide','Duplicar diapositiva'),()=>duplicateSlide(n)],
  ...(n?[[t('Move earlier','Mover antes'),()=>moveSlide(n,n-1)] as [string,()=>void]]:[]),
  ...(deck.slides[n+1]?[[t('Move later','Mover después'),()=>moveSlide(n,n+1)] as [string,()=>void]]:[]),
  ...(deck.slides.length>1?[[t('Delete slide','Eliminar diapositiva'),()=>removeSlide(n)] as [string,()=>void]]:[])
 ])
}

// Copy and paste. Copies also work between two Show tabs.
/** The last copy, for browsers that keep only the text. */
let last={text:'',json:''}
const plain=(items:Item[])=>items.filter(a=>a.kind==='text').map(a=>a.text).join('\n\n')
export function copy(e:ClipboardEvent,cut:boolean){
 const list=selection(),content:Copied=list.length?{items:list}:{slide:current()}
 e.preventDefault()
 last={text:plain(list.length?list:current().items)||t('Copied from Penko Show','Copiado de Penko Show'),json:JSON.stringify(content)}
 e.clipboardData!.setData(type,last.json)
 e.clipboardData!.setData('text/plain',last.text)
 if(!cut)return
 if(!list.length)return removeSlide()
 change(()=>{current().items=current().items.filter(a=>!list.includes(a));editor.index=-1})
}
/** Checks copied content as if it came from a file, because any page can write to the clipboard. */
function checked({items,slide}:Copied):Slide{
 const one:Slide=slide??{bg:current().bg,notes:'',transition:'none',items:items!}
 delete one.next
 for(const a of one.items)delete a.jump
 return parseDeck(pack({format:'present1',name:'copy',slides:[one]})).slides[0]
}
function pasteItems(items:Item[]){
 const s=current()
 if(s.items.length+items.length>200)return failure()
 const copies=reusableItems(s,items)
 // A copy that would cover its original is moved a little.
 while(copies.some(a=>s.items.some(b=>a.kind===b.kind&&Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1&&a.w===b.w)))for(const a of copies){a.x+=20;a.y+=20}
 editor.tab='home'
 change(()=>{s.items.push(...copies);editor.picked=copies;editor.index=s.items.indexOf(copies[0])})
}
export function pasteText(text:string){
 const value=text.replace(/\r\n?/g,'\n').trim().slice(0,5000)
 if(!value)return
 const lines=value.split('\n').length+Math.floor(value.length/60),size=lines>8?24:lines>3?32:40
 add(box('text',150,Math.max(60,337-lines*size*.6),900,Math.min(560,Math.max(70,lines*size*1.25)),textInk(current().bg),value,size),a=>{a.wrap=true},false)
}
export function paste(e:ClipboardEvent){
 const data=e.clipboardData!,image=[...data.files].find(f=>f.type.startsWith('image/')),text=data.getData('text/plain').replace(/\r\n/g,'\n'),own=data.getData(type)||(!image&&last.json&&text===last.text?last.json:'')
 if(!own&&!image&&!text.trim())return
 e.preventDefault()
 if(own){
  try{
   const content=JSON.parse(own) as Copied,slide=checked(content)
   if(content.slide)insert(slide);else pasteItems(slide.items)
  }catch{failure()}
 }else if(image)void placePhoto(image)
 else pasteText(text)
}
export function drop(e:DragEvent){
 const file=e.dataTransfer?.files[0]
 if(!file)return
 e.preventDefault()
 if(file.type.startsWith('image/'))void placePhoto(file);else openFile(file)
}

// Text and order
export function restyle(key:'bold'|'italic'|'underline'){
 const list=selection().filter(a=>a.kind==='text')
 if(list.length)change(()=>{const on=!list.every(a=>a[key]);for(const a of list)a[key]=on})
}
export function resizeText(factor:number){
 const list=selection().filter(a=>a.kind==='text')
 if(list.length)change(()=>{for(const a of list)a.size=Math.max(6,Math.min(400,Math.round(a.size*factor)))})
}
/** Moves the selection one place up or down among the objects. */
export function restack(step:1|-1){
 const s=current(),list=selection(),a=item()
 if(!a)return
 change(()=>{
  const items=s.items.slice()
  for(const o of step>0?list.slice().reverse():list){
   const i=items.indexOf(o),next=items[i+step]
   if(next&&!list.includes(next)){items[i]=next;items[i+step]=o}
  }
  s.items=items;editor.index=items.indexOf(a)
 })
}

function Replace(){
 const [find,setFind]=useState(''),[next,setNext]=useState(''),[done,setDone]=useState('')
 const wanted=find.toLowerCase(),count=(s:string)=>wanted?s.toLowerCase().split(wanted).length-1:0
 const places=deck.slides.flatMap((s,n)=>{const total=s.items.reduce((m,a)=>m+(a.kind==='text'&&!a.locked?count(a.text):0),0);return total?[[n,total] as const]:[]}),total=places.reduce((m,p)=>m+p[1],0)
 function swap(){
  record()
  for(const s of deck.slides)for(const a of s.items)if(a.kind==='text'&&!a.locked&&count(a.text)){
   let out='',at=0
   for(;;){const i=a.text.toLowerCase().indexOf(wanted,at);if(i<0)break;out+=a.text.slice(at,i)+next;at=i+find.length}
   a.text=(out+a.text.slice(at)).slice(0,20000)
  }
  render();setDone(t('Replaced · ','Reemplazado · ')+total)
 }
 return <>
  <label>{t('Find','Buscar')}<input autoFocus value={find} onChange={e=>{setFind(e.target.value);setDone('')}}/></label>
  <label>{t('Replace with','Reemplazar por')}<input value={next} onChange={e=>setNext(e.target.value)}/></label>
  <p role="status">{done||(find?t('Matches · ','Coincidencias · ')+total:'')}</p>
  <div className="actionList">{!done&&places.map(([n,total])=><button key={n} onClick={()=>{closeMenu();goTo(n)}}>{t('Slide ','Diapositiva ')+(n+1)+' · '+total}</button>)}</div>
  <button disabled={!total||!!done} onClick={swap}>{t('Replace all','Reemplazar todo')}</button>
  <button onClick={closeMenu}>{t('Close','Cerrar')}</button>
 </>
}
export const openReplace=()=>openSheet(t('Find and replace','Buscar y reemplazar'),<Replace/>)

export const shortcutList=():[string,string][]=>[
 ['Ctrl+M',t('New slide','Nueva diapositiva')],['Ctrl+D',t('Duplicate the selection, or the slide','Duplicar la selección o la diapositiva')],
 ['Ctrl+C · X · V',t('Copy, cut and paste objects, slides, text or pictures','Copiar, cortar y pegar objetos, diapositivas, texto o imágenes')],
 ['Ctrl+Z · Ctrl+Y',t('Undo, redo','Deshacer, rehacer')],['Ctrl+A',t('Select every object','Seleccionar todos los objetos')],['Ctrl+G',t('Group or ungroup','Agrupar o desagrupar')],
 ['Ctrl+B · I · U',t('Bold, italic, underline','Negrita, cursiva, subrayado')],['Ctrl+Shift+> · <',t('Larger or smaller text','Texto más grande o más pequeño')],
 ['Ctrl+] · [',t('Bring forward, send backward','Traer adelante, enviar atrás')],['Enter',t('Write in the selected text','Escribir en el texto seleccionado')],
 [t('Arrows','Flechas'),t('Move the selection. With nothing selected, change slide','Mover la selección. Sin selección, cambiar de diapositiva')],
 ['F5 · Shift+F5',t('Present from the beginning, or from this slide','Presentar desde el inicio o desde esta diapositiva')],['Ctrl+H',t('Find and replace','Buscar y reemplazar')],['Ctrl+S',t('Save a copy','Guardar una copia')],['Ctrl+/',t('This list','Esta lista')]
]
export const openShortcuts=()=>openSheet(t('Keyboard shortcuts','Atajos de teclado'),<>
 <dl className="shortcutList">{shortcutList().map(([keys,what])=><div key={keys}><dt><kbd>{keys}</kbd></dt><dd>{what}</dd></div>)}</dl>
 <button onClick={closeMenu}>{t('Close','Cerrar')}</button>
</>)
