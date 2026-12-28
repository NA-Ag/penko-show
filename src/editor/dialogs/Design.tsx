import {useRef,useState} from 'react'
import {collections} from '../../engine/collections'
import {recolor} from '../../engine/compose'
import {t} from '../../engine/language'
import {decorate,masterDefaults,typefaces,validateTheme} from '../../engine/model'
import {deck} from '../../engine/session'
import {themes} from '../../engine/templates'
import type {Item,Theme} from '../../engine/types'
import {Cancel,choose,failure,openSheet} from '../menu'
import {kindName} from '../names'
import {download} from '../output'
import {apply,change,current,editor,selection} from '../store'
import {Check,Color,Drawing,Select,useDraft} from '../ui'
import {Swatches,themeNames} from './Gallery'

export const openTheme=(preset?:Theme)=>openSheet(t('Themes','Temas'),<ThemeEditor preset={preset}/>,'design')
export const openMaster=()=>openSheet(t('Slide master','Patrón de diapositivas'),<MasterEditor/>,'design')

function ThemeEditor({preset}:{preset?:Theme}){
 const [draft,setDraft]=useState<Theme>(()=>validateTheme(preset||deck.theme||{colors:themes[0],font:'Arial'})),[error,setError]=useState(''),file=useRef<HTMLInputElement>(null)
 const [palettes]=useState(()=>collections(t))
 const master=deck.master&&recolor(structuredClone(deck.master),draft,deck.theme)
 async function load(f:File){
  try{
   if(f.size>4096)throw Error()
   setDraft(validateTheme(JSON.parse(await f.text()) as Theme));setError('')
  }catch{setError(t('Invalid theme file.','Archivo de tema no válido.'))}
  if(file.current)file.current.value=''
 }
 const save=()=>apply(()=>{
  for(const s of deck.slides)recolor(s,draft,deck.theme)
  if(deck.master)recolor(deck.master,draft,deck.theme)
  deck.theme=validateTheme(draft);editor.theme=-1
 })
 return <>
  <div><Drawing slide={decorate(recolor(structuredClone(current()),draft,deck.theme),master,editor.page,draft)}/></div>
  <div className="themeBar">{themeNames().map((name,i)=><button key={i} style={{borderLeft:'6px solid '+themes[i][0]}} onClick={()=>setDraft({...draft,colors:themes[i].slice(0,10)})}>{name}</button>)}</div>
  <div className="colors">{draft.colors.map((color,i)=>{
   const label=t('Color ','Color ')+(i+1)
   return <Color key={i} title={label} aria-label={label} value={color} onChange={v=>setDraft({...draft,colors:draft.colors.map((c,n)=>n===i?v:c)})}/>
  })}</div>
  <Select label={t('Theme font','Fuente del tema')} options={typefaces.map(f=>[f,f])} value={draft.font} onChange={font=>setDraft({...draft,font})}/>
  <div className="paletteGrid">{palettes.map(c=><button key={c.name} onClick={()=>setDraft({colors:c.theme.colors.slice(),font:c.theme.font})}>{c.name}<Swatches colors={c.theme.colors}/></button>)}</div>
  <p>{t('Updates template colors and text fonts throughout this presentation.','Actualiza los colores de plantilla y las fuentes en toda la presentación.')}</p>
  <button onClick={save}>{t('Apply to all slides','Aplicar a todas las diapositivas')}</button>
  <div className="row">
   <button onClick={()=>download(new Blob([JSON.stringify(draft)]),'pshowtheme')}>{t('Save theme','Guardar tema')}</button>
   <button onClick={()=>file.current!.click()}>{t('Open theme','Abrir tema')}</button>
  </div>
  <input ref={file} type="file" accept=".pshowtheme" hidden onChange={e=>{const f=e.target.files?.[0];if(f)void load(f)}}/>
  <small role="alert">{error}</small>
  <Cancel/>
 </>
}
function MasterEditor(){
 const [draft,edit]=useDraft(()=>structuredClone(deck.master||masterDefaults()))
 return <>
  <div><Drawing slide={decorate(current(),draft,editor.page,deck.theme)}/></div>
  <label>{t('Footer','Pie de página')}<input maxLength={100} value={draft.footer} onChange={e=>edit(m=>{m.footer=e.target.value})}/></label>
  {([['rule',t('Accent line','Línea de color')],['numbers',t('Slide numbers','Números de diapositiva')],['skipFirst',t('Skip first slide','Omitir primera diapositiva')]] as const).map(([key,label])=>
   <Check key={key} label={label} checked={draft[key]} onChange={v=>edit(m=>{m[key]=v})}/>)}
  <p>{t('Select artwork on a slide and choose “Move to master” to repeat it behind each slide.','Selecciona objetos y elige «Mover al patrón» para repetirlos detrás de cada diapositiva.')}</p>
  <div>{draft.items.map((a,i)=><button key={i} className="secondary" onClick={()=>edit(m=>{m.items.splice(i,1)})}>
   {t('Remove layer ','Quitar capa ')+(i+1)+' · '+(a.kind==='text'?a.text.slice(0,28):kindName(a.kind)||t('Artwork','Ilustración'))}
  </button>)}</div>
  <button onClick={()=>apply(()=>{deck.master=draft})}>{t('Apply master','Aplicar patrón')}</button>
  <Cancel/>
 </>
}
/** Moves the selection to the master. Its links and animations are left out. */
export function promote(){
 const list=selection()
 if((deck.master?.items.length||0)+list.length>32)return failure()
 choose(t('Repeat selected artwork behind all slides? Links and animations stay on individual slides only.','¿Repetir los objetos detrás de todas las diapositivas? Los enlaces y las animaciones no se incluyen en el patrón.'),[
  [t('Move to master','Mover al patrón'),()=>change(()=>{
   const m=deck.master??=masterDefaults(),active:(keyof Item)[]=['drive','drop','outputVar','outputInput','rule','dynamic','flow','trigger','layerKey','step','group','jump','order','delay','duration','effect','frames','path','ease']
   for(const o of list){
    const art={...o}
    for(const key of active)delete art[key]
    m.items.push(art)
   }
   current().items=current().items.filter(o=>!list.includes(o));editor.index=-1
  })]
 ])
}
