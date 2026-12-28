import {useRef,useState,type KeyboardEvent} from 'react'
import {briefs} from '../../engine/briefs'
import {collectionDeck,collectionPage,collections,collectionVariants,type Design} from '../../engine/collections'
import {recolor,starterDecks} from '../../engine/compose'
import {editorial} from '../../engine/editorial'
import {atlasExample,bounceLab,gardenLab,launchLab} from '../../engine/labs'
import {t} from '../../engine/language'
import {deck} from '../../engine/session'
import {templateCards,themed,themes} from '../../engine/templates'
import type {Slide} from '../../engine/types'
import {Cancel,closeMenu,openSheet} from '../menu'
import {editor,insert,replace,togglePanel} from '../store'
import {Drawing} from '../ui'
import {openTheme} from './Design'

export const themeNames=()=>[t('Sunset','Atardecer'),t('Lagoon','Laguna'),t('Twilight','Crepúsculo'),t('Monochrome','Monocromo')]
export function openLayouts(){
 if(!deck.theme&&editor.theme<0)editor.theme=0
 openSheet(t('Templates','Plantillas'),<Layouts/>,'gallery')
}
const openStarters=()=>openSheet(t('Start a presentation','Crear presentación'),<Starters/>,'gallery')
export const openCollections=()=>openSheet(t('Design collections','Colecciones de diseño'),<Collections/>,'gallery editions')
const openCollection=(c:Design)=>openSheet(c.name+'   /   '+c.tag,<CollectionPreview c={c}/>,'gallery editions')
function place(s:Slide){
 closeMenu();insert(s)
 if(editor.phone)togglePanel(false)
}

function Layouts(){
 const [theme,setTheme]=useState(editor.theme),[cards]=useState(()=>templateCards(t))
 const choose=(n:number)=>{editor.theme=n;setTheme(n)}
 return <>
  <CollectionStrip/>
  <div className="editionHead layoutHead"><strong>{t('Slide layouts','Diseños de diapositiva')}</strong><button onClick={openStarters}>{t('Full presentation templates','Plantillas de presentaciones completas')}</button></div>
  <div className="themeBar">
   {themeNames().map((label,i)=><button key={i} data-theme={i} aria-pressed={theme===i} style={{borderLeft:'6px solid '+themes[i][0]}} onClick={()=>choose(i)}>{label}</button>)}
   {deck.theme&&<button data-theme={-1} aria-pressed={theme===-1} onClick={()=>choose(-1)}>{t('Deck theme','Tema actual')}</button>}
  </div>
  <div className="galleryGrid">{cards.map(([name,source])=>{
   const s=theme<0&&deck.theme?recolor(structuredClone(source),deck.theme):themed(source,theme)
   return <button key={name} aria-label={name} onClick={()=>place(s)}><Drawing slide={s} aria-hidden="true"/>{name}</button>
  })}</div>
  <Cancel/>
 </>
}
function Starters(){
 const [decks]=useState(()=>[...starterDecks(t),launchLab(t),gardenLab(t),atlasExample(t),bounceLab(t)])
 return <>
  <CollectionStrip/>
  <div className="galleryGrid">{decks.map(d=><button key={d.name} aria-label={d.name} onClick={()=>{closeMenu();replace(d)}}><Drawing slide={d.slides[0]} aria-hidden="true"/>{d.name}</button>)}</div>
  <Cancel/>
 </>
}

const Tile=({c}:{c:Design})=><button aria-label={c.name+' · '+c.tag} onClick={()=>openCollection(c)}>
 <Drawing slide={collectionPage(c,0)} aria-hidden="true"/><span><b>{c.name}</b><small>{c.tag}</small></span>
</button>
const Tiles=({list}:{list:Design[]})=>list.map(c=><Tile key={c.name} c={c}/>)
function CollectionStrip(){
 const [list]=useState(()=>{const all=collections(t);return [...editorial(t),...briefs(t),...[0,1,4,3,2,5,6,7].map(id=>all[id])]})
 return <>
  <div className="editionHead"><strong>{t('Design collections','Colecciones de diseño')}</strong><button onClick={openCollections}>{t('Browse all','Ver todas')+'  →'}</button></div>
  <div className="editionStrip"><Tiles list={list}/></div>
 </>
}
function Collections(){
 const [photos]=useState(()=>editorial(t)),[list]=useState(()=>[...briefs(t),...collections(t)])
 return <>
  <div className="editionGrid photoGrid"><Tiles list={photos}/></div>
  <div className="editionGrid"><Tiles list={list}/></div>
  <Cancel/>
 </>
}
export const Swatches=({colors}:{colors:string[]})=><span className="inkSet">{colors.slice(0,5).map((color,i)=><span key={i} style={{background:color}}/>)}</span>
function CollectionPreview({c}:{c:Design}){
 const [variants]=useState(()=>collectionVariants(c,t)),[variant,setVariant]=useState(0),[active,setActive]=useState(0),[d,setDeck]=useState(()=>collectionDeck(c)),rail=useRef<HTMLDivElement>(null)
 const names=[t('Cover','Portada'),t('Overview','Resumen'),t('Highlight','Dato destacado'),t('Comparison','Comparación'),t('Question','Pregunta'),t('Closing','Cierre')]
 function turn(e:KeyboardEvent,i:number){
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
  e.preventDefault()
  const next=(i+(e.key==='ArrowLeft'?5:1))%6
  setActive(next);(rail.current!.children[next] as HTMLElement).focus()
 }
 return <>
  <div className="editionHead">
   <button onClick={openCollections}>{'←  '+t('All designs','Todos los diseños')}</button>
   <div className="editionVariants">{variants.map(([title,colors],i)=><button key={i} aria-pressed={i===variant} onClick={()=>{setVariant(i);setDeck(collectionDeck({...c,theme:{...c.theme,colors}}))}}>{title}<Swatches colors={colors}/></button>)}</div>
  </div>
  <div className="editionView"><Drawing slide={d.slides[active]} aria-label={names[active]}/></div>
  <div className="editionRail" ref={rail}>{d.slides.map((slide,i)=><button key={i} title={names[i]} aria-label={names[i]} aria-pressed={i===active} onClick={()=>setActive(i)} onKeyDown={e=>turn(e,i)}><Drawing slide={slide} aria-hidden="true"/></button>)}</div>
  <div className="editionButtons">
   <Cancel/>
   <button onClick={()=>openTheme(d.theme)}>{t('Try theme','Probar tema')}</button>
   <button onClick={()=>place(d.slides[active])}>{t('Add selected slide','Añadir diapositiva elegida')}</button>
   <button className="editionPrimary" onClick={()=>{closeMenu();replace(d)}}>{t('Start with all 6 slides','Empezar con las 6 diapositivas')}</button>
  </div>
 </>
}
