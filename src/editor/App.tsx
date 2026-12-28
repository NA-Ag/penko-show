import {Mascot} from './Mascot'
import {useEffect,useLayoutEffect,useRef,useSyncExternalStore,type RefObject} from 'react'
import icon from '../icon.svg?inline'
import {atlasKey} from '../engine/atlas'
import {composed} from '../engine/compose'
import {es,t} from '../engine/language'
import {liveShortcut} from '../engine/live'
import {layout} from '../engine/model'
import {deck,hooks,setShow,show} from '../engine/session'
import {advance} from '../engine/steps'
import {duplicate,Inspector} from './Inspector'
import {Recorder} from './Recorder'
import {Stage} from './Stage'
import {openLayouts} from './dialogs/Gallery'
import {openLibrary,openStatistics} from './dialogs/Library'
import {copy,drop,duplicateSlide,goTo,moveSlide,newSlide,openReplace,openShortcuts,paste,removeSlide,resizeText,restack,restyle,slideMenu} from './commands'
import {useTyping} from './typing'
import {openFile,placePhoto} from './dialogs/Open'
import {printed,usePaper} from './print'
import {Icon,type IconName} from './icons'
import {Menu,choose,useSheet} from './menu'
import {saveNative,save} from './output'
import {endShow,start} from './presenter'
import {safeToClose} from '../saving/autosave'
import {keepPreferences} from '../saving/preferences'
import {SaveNotice,SaveStatus} from '../saving/SavedFiles'
import {useRecovery} from './recovery'
import {change,current,editor,item,moveSet,openTab,phoneWidth,redo,remove,render,replace,selectAll,selection,set,toggleLanguage,togglePanel,toggleStrip,toggleTheme,undo,useEditor,usePreview,type Tab} from './store'
import {Drawing,slideClass,useSlide} from './ui'
import {isLocked,warn} from './workspace'

const usePhone=()=>useSyncExternalStore(fn=>{phoneWidth.addEventListener('change',fn);return()=>phoneWidth.removeEventListener('change',fn)},()=>phoneWidth.matches)
export const tabs=():[Tab,string][]=>[
 ['home',t('Home','Inicio')],['insert',t('Insert','Insertar')],['layout',t('Layout','Diseño')],
 ['data',t('Layers','Capas')],['desktopRecord',t('Animate','Animar')],['review',t('Review','Revisar')],['view',t('View','Vista')]
]

function NameField(){
 usePreview()
 const typing=useTyping(value=>{deck.name=value})
 return <input id="name" maxLength={120} aria-label={t('Presentation name','Nombre de presentación')} value={deck.name} {...typing}/>
}
function Notes(){
 usePreview()
 const typing=useTyping(value=>{current().notes=value}),label=t('Speaker notes…','Notas del presentador…')
 return <textarea id="notes" rows={1} placeholder={label} aria-label={label} value={current().notes} {...typing}/>
}
const Logo=({width}:{width?:number})=><img src={icon} width={width} alt=""/>

interface ToolProps{id:string;icon?:IconName;label:string;name?:string;action:()=>void;disabled?:boolean;className?:string;pressed?:boolean;expanded?:boolean;controls?:string}
const Tool=({id,icon,label,name,action,disabled,className,pressed,expanded,controls}:ToolProps)=>
 <button id={'tool-'+id} title={name??label} aria-label={name} className={className} disabled={disabled} aria-pressed={pressed} aria-expanded={expanded} aria-controls={controls} onClick={action}>
  <Icon name={icon??id as IconName}/>{label}
 </button>

function openSettings(){
 choose(t('Settings','Ajustes'),[
  [t('Language → Español','Idioma → English'),toggleLanguage],
  [editor.dark?t('Light mode','Modo claro'):t('Dark mode','Modo oscuro'),toggleTheme],
  [t('Show or hide slides','Mostrar u ocultar diapositivas'),toggleStrip],
  [t('Find and replace','Buscar y reemplazar'),openReplace],
  [t('Keyboard shortcuts','Atajos de teclado'),openShortcuts],
  [t('Versions and recovery','Versiones y recuperación'),()=>openLibrary(false)]
 ])
}
export const blank=()=>replace({format:'present1',name:t('Untitled','Sin título'),slides:[layout(3,t)]})

function FileTools({picker,phone}:{picker:RefObject<HTMLInputElement|null>;phone:boolean}){
 useEditor()
 const ref=useRef<HTMLElement>(null),stage=useSlide(!phone||editor.drawer,ref),sheet=useSheet(),{active}=useRecovery()
 return <nav id="files" ref={ref} className={phone?slideClass(stage):undefined} aria-label={t('File','Archivo')} onClick={()=>set({drawer:false})}>
  <button className="brand" aria-label={t('Presentation statistics','Estadísticas de presentación')} onClick={openStatistics}><Mascot><Logo width={40}/></Mascot></button>
  <Tool id="files" label={t('Files','Archivos')} expanded={sheet?.drawer==='files'} action={()=>openLibrary(true)}/>
  <Tool id="new" label={t('New','Nuevo')} action={blank}/>
  <Tool id="open" label={t('Open','Abrir')} action={()=>picker.current!.click()}/>
  <Tool id="desktopSave" label={t('Save','Guardar')} action={save}/>
  <Tool id="templates" label={t('Templates','Plantillas')} action={openLayouts}/>
  <Tool id="library" label={t('Library','Biblioteca')} className={active?'recovering':undefined} expanded={sheet?.drawer==='library'} action={()=>openLibrary(false)}/>
  <Tool id="slideList" icon="data" label={t('Slides','Diapositivas')} pressed={editor.strip} action={toggleStrip}/>
  <hr/>
  <Tool id="undo" label={t('Undo','Deshacer')} disabled={!editor.past.length} action={undo}/>
  <Tool id="redo" label={t('Redo','Rehacer')} disabled={!editor.future.length} action={redo}/>
  <hr/>
  <Tool id="playSlides" icon="view" label={t('Present','Presentar')} action={()=>start(editor.page)}/>
  <Tool id="theme" label={editor.dark?t('Light mode','Modo claro'):t('Dark mode','Modo oscuro')} action={toggleTheme}/>
  <Tool id="settings" label={t('Settings','Ajustes')} action={openSettings}/>
 </nav>
}
function SlideTools(){
 useEditor()
 const {panel}=editor,label=panel?t('Collapse panel','Contraer panel'):t('Expand panel','Expandir panel')
 return <nav id="edit" aria-label={t('Slide tools','Herramientas de diapositiva')}>
  {tabs().map(([id,name])=><Tool key={id} id={id} label={name} expanded={editor.tab===id&&panel} controls="panel" action={()=>openTab(id)}/>)}
  <Tool id="collapse" label="" name={label} expanded={panel} action={()=>togglePanel(!panel)}/>
 </nav>
}
function SlideButton({n}:{n:number}){
 const ref=useRef<HTMLButtonElement>(null),active=n===editor.page
 useLayoutEffect(()=>{if(active)ref.current!.scrollIntoView({block:'nearest',inline:'nearest'})})
 return <button ref={ref} className={active?'active':undefined} aria-label={t('Slide ','Diapositiva ')+(n+1)} onClick={()=>goTo(n)} onContextMenu={e=>{e.preventDefault();slideMenu(n)}}
  draggable onDragStart={e=>{e.dataTransfer.setData('application/x-penko-slide',String(n));e.dataTransfer.effectAllowed='move'}} onDragOver={e=>{if(e.dataTransfer.types.includes('application/x-penko-slide'))e.preventDefault()}} onDrop={e=>{const from=e.dataTransfer.getData('application/x-penko-slide');if(from){e.preventDefault();moveSlide(Number(from),n)}}}>
  {n+1}{active?<OpenSlide/>:<Drawing slide={composed(deck.slides[n])}/>}
 </button>
}
function OpenSlide(){usePreview();return <Drawing slide={composed(current())}/>}
function SlideList(){
 useEditor()
 const ref=useRef<HTMLElement>(null),stage=useSlide(editor.strip,ref)
 return <aside id="rail" ref={ref} className={slideClass(stage)}>{stage!=='closed'&&deck.slides.map((_,n)=><SlideButton key={n} n={n}/>)}{stage!=='closed'&&<button className="newSlide" onClick={newSlide}>{'+ '+t('New slide','Nueva diapositiva')}</button>}</aside>
}
function Panel({phone}:{phone:boolean}){
 useEditor()
 const ref=useRef<HTMLElement>(null),stage=useSlide(editor.panel,ref)
 return <aside id="panel" ref={ref} className={slideClass(stage)} inert={!editor.panel}>
  <div className="panelBody">
   <div id="titleBox"><label htmlFor="name">{t('Presentation title','Título de presentación')}</label>{!phone&&<NameField/>}</div>
   <div id="props">{stage!=='closed'&&<Inspector/>}</div>
  </div>
 </aside>
}

function shortcuts(e:KeyboardEvent){
 const target=e.target as Element
 if(isLocked()||document.querySelector('#menu[open]')||editor.dragging)return
 if(show.open){
  if(target.closest('input,select,textarea')||target.closest('button')&&e.key===' ')return
  if(liveShortcut(e)||atlasKey(e))return
  if(['ArrowRight','ArrowLeft',' ','PageUp','PageDown'].includes(e.key)){
   e.preventDefault();advance(['ArrowLeft','PageUp'].includes(e.key)?-1:1)
  }
  return
 }
 const key=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey,run=(fn:()=>unknown)=>{e.preventDefault();fn()}
 if(mod&&key==='s')return run(saveNative)
 if(e.key==='F5'&&!mod)return run(()=>start(e.shiftKey?editor.page:0))
 if(mod&&key==='h')return run(openReplace)
 if(mod&&(key==='/'||e.code==='Slash'))return run(openShortcuts)
 if(target.matches('input,textarea,select'))return
 const rail=target.closest('#rail'),n=editor.page
 if(mod){
  if(key==='z')return run(e.shiftKey?redo:undo)
  if(key==='y')return run(redo)
  if(key==='a')return run(selectAll)
  if(key==='m')return run(newSlide)
  if(key==='d')return run(()=>item()?change(()=>duplicate(current(),selection())):duplicateSlide())
  if(key==='b'||key==='i'||key==='u')return run(()=>restyle(key==='b'?'bold':key==='i'?'italic':'underline'))
  if(e.shiftKey&&(e.key==='>'||e.code==='Period'))return run(()=>resizeText(1.1))
  if(e.shiftKey&&(e.key==='<'||e.code==='Comma'))return run(()=>resizeText(1/1.1))
  if(key===']'||key==='[')return run(()=>restack(key===']'?1:-1))
  if(key==='g'&&selection().length>1)return run(()=>{
   set({tab:'home',panel:true})
   setTimeout(()=>document.querySelector<HTMLButtonElement>('#props [data-group]')?.click())
  })
  return
 }
 if(key==='delete'||key==='backspace')return run(()=>item()?remove():rail&&removeSlide())
 if(key==='escape'){editor.index=-1;render()}
 if((key==='enter'||key==='f2')&&item()?.kind==='text'&&!target.closest('button'))return run(()=>set({writing:true}))
 if(key==='pageup'||key==='pagedown')return run(()=>goTo(n+(key==='pagedown'?1:-1)))
 if(key==='home'||key==='end')return run(()=>goTo(key==='home'?0:deck.slides.length-1))
 if(!key.startsWith('arrow'))return
 const x=Number(key==='arrowright')-Number(key==='arrowleft'),y=Number(key==='arrowdown')-Number(key==='arrowup')
 if(!item())return run(()=>goTo(n+(x||y)))
 const d=e.shiftKey?10:1,list=selection()
 run(()=>change(()=>{moveSet(list,list,d*x,d*y)}))
}
/** Whether the clipboard belongs to the slide and not to a field that is being written. */
const onSlide=(e:Event)=>!show.open&&!isLocked()&&!document.querySelector('dialog[open]')&&!(e.target as Element).closest?.('input,textarea,select')&&!editor.writing
const copying=(e:ClipboardEvent)=>{if(onSlide(e)&&!String(getSelection()))copy(e,e.type==='cut')}
const pasting=(e:ClipboardEvent)=>{if(onSlide(e))paste(e)}
const over=(e:DragEvent)=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()}
const dropping=(e:DragEvent)=>{if(e.dataTransfer?.types.includes('Files')){if(document.querySelector('dialog[open]')||show.open)e.preventDefault();else drop(e)}}

export function App(){
 useEditor()
 const small=usePhone(),{alert}=useRecovery(),paper=usePaper()
 const picker=useRef<HTMLInputElement>(null),photo=useRef<HTMLInputElement>(null),screen=useRef<HTMLDialogElement>(null)
 const {page,strip,panel,drawer,dark}=editor
 useLayoutEffect(()=>{setShow(screen.current!);hooks.output=warn},[])
 useLayoutEffect(()=>{if(editor.phone!==small)set({phone:small,panel:innerWidth>980,drawer:false})},[small])
 useEffect(()=>keepPreferences({dark,strip,snapping:editor.snapping,grid:editor.grid,rulers:editor.rulers,spanish:es}))
 useLayoutEffect(()=>{document.documentElement.classList.toggle('dark',dark)},[dark])
 useLayoutEffect(()=>{
  const {classList}=document.body
  classList.toggle('stripHidden',!strip);classList.toggle('hide',!panel);classList.toggle('drawer',drawer)
 },[strip,panel,drawer])
 useEffect(()=>{
  const leave=(e:BeforeUnloadEvent)=>{if(editor.dirty&&!safeToClose()){e.preventDefault();e.returnValue=true}}
  const outside=(e:PointerEvent)=>{if(editor.drawer&&!(e.target as Element).closest('#files,#drawer'))set({drawer:false})}
  window.addEventListener('keydown',shortcuts)
  document.addEventListener('copy',copying);document.addEventListener('cut',copying);document.addEventListener('paste',pasting)
  window.addEventListener('dragover',over);window.addEventListener('drop',dropping)
  window.addEventListener('beforeunload',leave)
  window.addEventListener('afterprint',printed)
  document.addEventListener('pointerdown',outside)
  return()=>{
   window.removeEventListener('keydown',shortcuts)
   document.removeEventListener('copy',copying);document.removeEventListener('cut',copying);document.removeEventListener('paste',pasting)
   window.removeEventListener('dragover',over);window.removeEventListener('drop',dropping)
   window.removeEventListener('beforeunload',leave)
   window.removeEventListener('afterprint',printed)
   document.removeEventListener('pointerdown',outside)
  }
 },[])
 const chosen=(open:(file:File)=>unknown)=>(e:React.ChangeEvent<HTMLInputElement>)=>{
  const f=e.target.files?.[0];e.target.value=''
  if(f)open(f)
 }
 return <>
  <header>
   <button id="drawer" aria-label={t('File tools','Archivo')} onClick={()=>set({drawer:!drawer})}>☰</button>
   <button id="mascot" aria-label={t('Presentation statistics','Estadísticas de presentación')} onClick={openStatistics}><Mascot><Logo width={40}/></Mascot></button>
   {small&&<NameField/>}
   <button id="lang" onClick={toggleLanguage}>{es?'EN':'ES'}</button>
   <button id="save" onClick={save}>{t('Save','Guardar')}</button>
   <button id="play" onClick={()=>start(editor.page)}>{'▶ '+t('Present','Presentar')}</button>
  </header>
  <FileTools picker={picker} phone={small}/>
  <SlideTools/>
  <main><SlideList/><section><Stage/></section></main>
  <Panel phone={small}/>
  <footer>
   <span role="alert" id="recoveryAlert" hidden={!alert}>{alert}</span>
   <output>{t('Slide ','Diapositiva ')+(page+1)+' / '+deck.slides.length}</output><SaveStatus dirty={editor.dirty}/>
   <Notes/>
  </footer>
  <Menu/><SaveNotice/>
  <dialog id="show" ref={screen} onClose={e=>{if(e.target===screen.current)endShow()}}><div id="screen"/><div id="controls"/></dialog>
  <Recorder/>
  <input ref={picker} hidden type="file" id="file" accept=".pshow,.ppresent,.pptx" onChange={chosen(openFile)}/>
  <input ref={photo} hidden type="file" id="photo" accept="image/png,image/jpeg,image/webp" onChange={chosen(placePhoto)}/>
  <div id="paper">{paper?.map((slide,i)=><Drawing key={i} slide={slide}/>)}</div>
 </>
}
