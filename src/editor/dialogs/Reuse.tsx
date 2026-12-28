import {useRef,useState} from 'react'
import {readDeck} from '../../engine/files'
import {t} from '../../engine/language'
import {componentSet,reusableItems} from '../../engine/reuse'
import {deck} from '../../engine/session'
import type {Item} from '../../engine/types'
import {openSheet} from '../menu'
import {objectTitle} from '../names'
import {apply,blocked,current,editor} from '../store'
import {AssetPanel,Drawing,Select,useAlive} from '../ui'

export const openReuse=()=>openSheet(t('Reuse objects','Reutilizar objetos'),<ReuseEditor/>,'assets')
function ReuseEditor(){
 const [source,setSource]=useState<typeof deck|null>(deck),[slide,setSlide]=useState(editor.page),[seeds,setSeeds]=useState<Item[]>([]),[error,setError]=useState('')
 const request=useRef(0),alive=useAlive(),board=source?.slides[slide],selected=board?componentSet(board,seeds):[],fits=selected.length+current().items.length<=200
 async function load(f:File){
  const token=++request.current
  setSource(null);setError('')
  try{
   if(f.size>80000000)throw Error()
   const data=await readDeck(await f.text())
   if(token===request.current&&alive.current){setSource(data);setSlide(0);setSeeds([])}
  }catch{if(token===request.current)setError(t('Choose a valid .pshow file.','Elige un archivo .pshow válido.'))}
 }
 function save(){
  const copies=reusableItems(current(),selected)
  editor.tab='home'
  apply(()=>{
   current().items.push(...copies);editor.picked=copies.filter(o=>!blocked(o))
   editor.index=current().items.indexOf(editor.picked[0])
  })
 }
 return <AssetPanel>
  <p>{t('Choose a slide here or open another Show file. Connected objects on that slide are included. Slide links are removed. Variables with matching names share values.','Elige una diapositiva o abre otro archivo de Show. Se incluyen los objetos conectados de esa diapositiva. Se quitan los enlaces entre diapositivas. Las variables del mismo nombre comparten valores.')}</p>
  <input type="file" accept=".pshow,.ppresent" onChange={e=>{const f=e.target.files?.[0];if(f)void load(f);e.target.value=''}}/>
  <label>{t('Source slide','Diapositiva de origen')}<Select disabled={!source} value={slide} onChange={v=>{setSlide(Number(v));setSeeds([])}}
   options={(source||deck).slides.map((s,i)=>[i,(i+1)+' · '+(s.items.find(a=>a.kind==='text'&&!a.hidden)?.text||(source||deck).name).slice(0,48)])}/></label>
  <div className="bulkPreview">{board&&<Drawing slide={{...board,items:selected.length?selected:board.items}}/>}</div>
  <div className="actionList">{board?.items.map((a,i)=>{
   if(a.hidden)return null
   const checked=seeds.includes(a),linked=!checked&&selected.includes(a)
   return <label key={i}>
    <input type="checkbox" ref={el=>{if(el)el.indeterminate=linked}} checked={checked} onChange={e=>setSeeds(e.target.checked?[...seeds,a]:seeds.filter(o=>o!==a))}/>
    <span>{(i+1)+' · '+(a.kind==='text'?a.text:a.drop?.name||a.rule?.name||objectTitle(a)).slice(0,50)}</span>
   </label>
  })}</div>
  <p role="status">{error||(!board?'':fits?t('Objects selected · ','Objetos seleccionados · ')+selected.length:t('This would exceed 200 objects per slide.','Se superarían los 200 objetos por diapositiva.'))}</p>
  <button disabled={!board||!fits||!selected.length} onClick={save}>{t('Insert selection','Insertar selección')}</button>
 </AssetPanel>
}
