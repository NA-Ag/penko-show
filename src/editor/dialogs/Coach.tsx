import {useEffect,useState} from 'react'
import {t} from '../../engine/language'
import {decorate} from '../../engine/model'
import {autoArrange,imageInks,inkContrast,readableInk,slideReview,solidBehind} from '../../engine/review'
import {deck} from '../../engine/session'
import {openSheet} from '../menu'
import {objectCaption} from '../names'
import {apply,current,editor} from '../store'
import {BenchSelect,Drawing,useDraft,Workbench} from '../ui'

export const openCoach=()=>openSheet(t('Design assistant','Asistente de diseño'),<Coach/>,'workbench')
function Coach(){
 const [origin]=useState(current),[draft,edit,setDraft]=useDraft(()=>structuredClone(origin)),[selected,setSelected]=useState(-1),[refused,setRefused]=useState(false)
 const photos=draft.items.flatMap((a,i):[number,string][]=>!a.hidden&&a.kind==='image'?[[i,objectCaption(a,i)]]:[])
 const slide=decorate(draft,deck.master,editor.page,deck.theme),issues=slideReview(slide)
 const update=(fn?:()=>void)=>{setSelected(-1);setRefused(false);edit(fn)}
 function arrange(kind:string){if(autoArrange(draft,kind))update();else setRefused(true)}
 const contrast=()=>update(()=>draft.items.forEach((a,i)=>{
  if(a.kind!=='text'||a.hidden||a.locked)return
  const bg=solidBehind(slide,i)
  if(bg&&inkContrast(a.color,bg)<4.5)a.color=readableInk(bg)
 }))
 const fonts=()=>update(()=>{
  const font=deck.theme?.font||draft.items.find(a=>a.kind==='text'&&a.font)?.font||'Arial'
  for(const a of draft.items)if(a.kind==='text'&&!a.locked&&!a.hidden)a.font=font
 })
 const preview=<>
  <div><Drawing slide={slide} selected={selected}/></div>
  <p>{refused?t('Choose a slide with 1–16 unlocked, ungrouped text or media objects.','Elige una diapositiva con 1–16 textos o recursos desbloqueados y sin agrupar.'):
   t('Current slide · ','Diapositiva actual · ')+issues.length+t(' checks to review. Only solid backgrounds are measured.',' puntos para revisar. Solo se miden fondos sólidos.')}</p>
 </>
 return <Workbench preview={preview} actions={<>
  <button onClick={()=>{update();setDraft(structuredClone(origin))}}>{t('Reset','Restablecer')}</button>
  <button onClick={()=>apply(()=>{deck.slides[editor.page]=draft;editor.picked=[]})}>{t('Apply','Aplicar')}</button>
 </>}>
  <strong>{t('Try a layout','Probar una distribución')}</strong>
  <div className="benchBar">{[['left',t('Text left','Texto a la izquierda')],['right',t('Text right','Texto a la derecha')],['grid',t('Grid','Cuadrícula')]].map(([id,name])=><button key={id} onClick={()=>arrange(id)}>{name}</button>)}</div>
  <div className="benchBar">
   <button onClick={contrast}>{t('Improve contrast','Mejorar contraste')}</button>
   <button onClick={fonts}>{t('Unify fonts','Unificar fuentes')}</button>
  </div>
  <div>{photos.length>0&&<PhotoColors photos={photos} source={i=>draft.items[i].text} pick={color=>update(()=>{draft.bg=color})}/>}</div>
  <div className="benchIssues">{issues.map(({i,label,fix},n)=>{
   const text=objectCaption(draft.items[i],i)+' — '+label
   return <div key={n}><button title={text} onClick={()=>setSelected(i)}>{text}</button>{fix&&<button onClick={()=>update(()=>{fix()})}>{t('Fix','Corregir')}</button>}</div>
  })}</div>
 </Workbench>
}
function PhotoColors({photos,source,pick}:{photos:[number,string][];source:(i:number)=>string;pick:(color:string)=>void}){
 const [photo,setPhoto]=useState(photos[0][0]),[colors,setColors]=useState<string[]|null>([]),data=source(photo)
 useEffect(()=>{
  let open=true
  setColors([])
  imageInks(data).then(list=>{if(open)setColors(list)},()=>{if(open)setColors(null)})
  return()=>{open=false}
 },[data])
 return <>
  <BenchSelect title={t('Colours from photo','Colores de la foto')} options={photos} value={photo} onChange={v=>setPhoto(Number(v))}/>
  <div className="benchBar">
   {colors?.map(color=><button key={color} className="inkChoice" style={{background:color}} title={t('Background ','Fondo ')+color} aria-label={t('Background ','Fondo ')+color} onClick={()=>pick(color)}/>)}
   {!colors&&<small>{t('Picture unavailable','Imagen no disponible')}</small>}
  </div>
 </>
}
