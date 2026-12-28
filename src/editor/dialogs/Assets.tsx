import {useLayoutEffect,useReducer,useRef,useState,type ReactNode} from 'react'
import {artImage,artList,assetTitle} from '../../engine/art'
import {ink} from '../../engine/colors'
import {playCue,showCues,stopCue} from '../../engine/cues'
import {drawingSets,drawResource} from '../../engine/drawings'
import {t} from '../../engine/language'
import {box,pack} from '../../engine/model'
import {modelImage,modelObject,parseOBJ,solids} from '../../engine/models'
import {deck} from '../../engine/session'
import {turnControls} from '../../engine/turning'
import type {Drawing,Item,ModelItem} from '../../engine/types'
import {fold,personalMedia,pictureName,pictureSets,readMediaFiles,type LibraryPicture} from '../media'
import {choose,closeMenu,failure,openSheet} from '../menu'
import {saveAs} from '../output'
import {add,apply,change,current,editor} from '../store'
import {AssetPanel,Check,Commit,Picture,Range,useAlive} from '../ui'
import {warn} from '../workspace'

export const openAssets=(category:number)=>openSheet(t('Asset library','Biblioteca de recursos'),<Gallery first={category}/>,'assets')
export const openModel=(source:Item)=>openSheet(assetTitle(source)+' · 3D',<ModelEditor source={source as ModelItem}/>,'assets')
const openPicture=(row:LibraryPicture,category:number)=>openSheet(pictureName(row),<PicturePreview row={row} category={category}/>,'assets')

const people=['pen','prof','love','grad','scarf','king']
const sections=[artList.filter(r=>r[3]),artList.filter(r=>!r[3]&&!people.includes(r[0])),artList.filter(r=>people.includes(r[0]))]
// Categories: 0-2 art, 3 models, 4 photos, 5 museum, 6 imported pictures, 7 sounds, 8 and up drawings.
const categoryNames=()=>[t('Icons','Iconos'),t('Illustrations','Ilustraciones'),'Penko','3D',t('Photos','Fotos'),t('Museum','Museo'),t('My pictures · session','Mis imágenes · sesión'),t('Sounds','Sonidos'),...drawingSets.map(r=>t(r[0],r[1]))]

function Gallery({first}:{first:number}){
 const [category,setCategory]=useState(first),[search,setSearch]=useState(''),[error,setError]=useState(''),[tint,setTint]=useState('#d65730'),[dark,setDark]=useState(false)
 const [,redraw]=useReducer((n:number)=>n+1,0),alive=useAlive()
 const q=fold(search.trim()),match=(str:string)=>q.split(/\s+/).every(term=>fold(str).includes(term)),here=(i:number)=>!!q||category===i
 async function importModel(f:File){
  try{
   if(f.size>2000000)throw Error()
   const obj=modelObject('obj',parseOBJ(await f.text()))
   if(alive.current){closeMenu();add(obj)}
  }catch{setError(t('Check the OBJ vertices, faces and file limits.','Revisa los vértices, las caras y los límites del archivo OBJ.'))}
 }
 const show=(i:number)=>{setSearch('');setCategory(i);setError('')}
 const placed=(a:Item)=>()=>{closeMenu();add(a)}
 const tiles:ReactNode[]=[]
 sections.forEach((rows,i)=>{
  if(here(i))for(const [id,en,es] of rows)if(!q||match(en+' '+es)){
   const a={...box('art',450,187.5,300,300,tint),asset:id}
   tiles.push(<button key={'art-'+id} onClick={placed(a)}><img alt="" src={artImage(a,160)}/>{t(en,es)}</button>)
  }
 })
 if(here(3))for(const [id,en,es] of solids)if(!q||match(en+' '+es)){
  const a={...modelObject(id),color:tint}
  tiles.push(<button key={'solid-'+id} onClick={placed(a)}><img alt="" src={modelImage(a,160)}/>{t(en,es)}</button>)
 }
 pictureSets().forEach((rows,j)=>{
  if(here(j+4))rows.forEach((row,i)=>{
   if(!q||match([row.en,row.es,row.tags,row.artist,row.date].join(' ')))tiles.push(<button key={'picture-'+j+'-'+i} onClick={()=>openPicture(row,j+4)}><img alt="" src={row.data}/>{pictureName(row)}</button>)
  })
 })
 if(here(7))for(const row of showCues)if(!q||match(row.slice(0,3).join(' ')+' sound sonido'))tiles.push(<Sound key={'cue-'+row[0]} id={row[0]} name={t(row[1],row[2])}/>)
 drawingSets.forEach(([en,es,rows],group)=>{
  if(here(group+8))rows.forEach(([title,titulo],id)=>{
   if(!q||match([en,es,title,titulo].join(' ')))tiles.push(<button key={'drawing-'+group+'-'+id} onClick={()=>insertDrawing(group,id,tint,dark)}>
    <Picture aria-hidden source={()=>drawResource(group,id,tint,dark,group===2?520:260)}/>{t(title,titulo)}
   </button>)
  })
 })
 if(!tiles.length&&(q||category!==6))tiles.push(<p key="none">{t('No matches','Sin resultados')}</p>)
 const placeholder=t('Search all assets','Buscar en todos los recursos'),drawings=category>=8
 const grid=['artGrid',!q&&(category===8||category===9)?'compactArt':'',q||category>=4?'mediaGrid':''].filter(Boolean).join(' ')
 return <AssetPanel>
  <div className="artTabs">{categoryNames().map((name,i)=><button key={i} aria-pressed={!q&&category===i} onClick={()=>show(i)}>{name}</button>)}</div>
  <input type="search" placeholder={placeholder} aria-label={placeholder} value={search} onChange={e=>{setSearch(e.target.value);setError('')}}/>
  <label hidden={category!==3||!!q}>{t('Import OBJ · Geometry only · 2 MB, 6,000 vertices, 8,000 triangles','Importar OBJ · Solo geometría · 2 MB, 6000 vértices, 8000 triángulos')}
   <input type="file" accept=".obj" onChange={e=>{const f=e.target.files?.[0];if(f)void importModel(f);e.target.value=''}}/></label>
  <small role="alert">{error}</small>
  <div className={!q&&drawings?'resourceOptions':undefined}>{!q&&<>
   {category===6&&<ImportedTools setError={setError} refresh={redraw}/>}
   {category===7&&<p>{t('Preview a sound or assign one per slide. Show and HTML playback only.','Escucha un sonido o asigna uno por diapositiva. Solo en Show y HTML.')}</p>}
   {(category===4||category===5)&&<p>The Metropolitan Museum of Art   /   CC0</p>}
   {(category<4||drawings)&&<label>{t('Colour','Color')}<Commit type="color" value={tint} onCommit={setTint}/></label>}
   {category===10&&<RemoveBackdrop/>}
   {drawings&&<Check label={t('Dark palette','Paleta oscura')} checked={dark} onChange={setDark}/>}
   {category===10&&<p>{t('Select a background to set or replace the locked bottom layer. Unlock it in Layers to edit or remove it.','Elige un fondo para crear o sustituir la capa inferior bloqueada. Desbloquéala en Capas para editarla o quitarla.')}</p>}
  </>}</div>
  <div className={grid}>{tiles}</div>
 </AssetPanel>
}
const backdrop=()=>current().items.find(o=>o.kind==='image'&&o.penkoBackdrop===true&&o.locked)
function RemoveBackdrop(){
 const back=backdrop()
 return back&&<button onClick={()=>apply(()=>{current().items=current().items.filter(o=>o!==back);editor.index=-1;editor.picked=[]})}>{t('Remove background','Quitar fondo')}</button>
}
function ImportedTools({setError,refresh}:{setError:(error:string)=>void;refresh:()=>void}){
 const [busy,setBusy]=useState(false),alive=useAlive()
 async function load(input:HTMLInputElement){
  setBusy(true)
  try{
   const rows=await readMediaFiles([...input.files||[]])
   if(alive.current){personalMedia.push(...rows);setError('');refresh()}
  }catch{setError(t('Check the files. Up to 100 images, 16 MB each, 40 MB encoded in total.','Revisa los archivos. Hasta 100 imágenes de 16 MB cada una, 40 MB codificados en total.'))}
  finally{input.value='';setBusy(false)}
 }
 const save=()=>warn(()=>saveAs(new Blob([JSON.stringify({format:'penko-images-1',images:personalMedia.map(({en,data})=>({name:en,data}))})],{type:'application/json'}),'Penko.penkoassets'))
 const clear=()=>choose(t('Remove all imported pictures from the library?','¿Quitar todas las imágenes importadas de la biblioteca?'),[[t('Remove pictures','Quitar imágenes'),()=>{personalMedia.length=0;openAssets(6)}]])
 return <div>
  <label>{t('Add pictures or open a .penkoassets pack','Añadir imágenes o abrir un paquete .penkoassets')}
   <input type="file" multiple disabled={busy} accept="image/png,image/webp,image/jpeg,.penkoassets" onChange={e=>void load(e.currentTarget)}/></label>
  {personalMedia.length>0&&<>
   <button onClick={save}>{t('Save image pack','Guardar paquete de imágenes')}</button>
   <button onClick={clear}>{t('Clear library','Vaciar biblioteca')}</button>
  </>}
 </div>
}
function Sound({id,name}:{id:string;name:string}){
 const active=current().cue===id
 return <div className="cueTile">
  <button onClick={()=>void playCue(id)}>{'▷ '+name}</button>
  <button aria-pressed={active} onClick={()=>{stopCue();apply(()=>{if(active)delete current().cue;else current().cue=id})}}>{active?t('Remove','Quitar'):t('Use on slide','Usar en diapositiva')}</button>
 </div>
}
function PicturePreview({row,category}:{row:LibraryPicture;category:number}){
 const img=useRef<HTMLImageElement>(null)
 function insert(){
  const {naturalWidth,naturalHeight}=img.current!
  if(!naturalWidth||new Blob([pack(deck),row.data]).size>76000000)return failure()
  const scale=Math.min(810/naturalWidth,470/naturalHeight),w=naturalWidth*scale,h=naturalHeight*scale
  closeMenu();add(box('image',(1200-w)/2,(675-h)/2,w,h,ink,row.data))
 }
 return <AssetPanel>
  <img ref={img} className="mediaHero" src={row.data} alt={pictureName(row)}/>
  <p>{row.artist?row.artist+' · '+row.date+' · The Metropolitan Museum of Art · CC0 · #'+row.id:row.en}</p>
  <button onClick={insert}>{t('Insert image','Insertar imagen')}</button>
  {category===6&&<button onClick={()=>{personalMedia.splice(personalMedia.indexOf(row),1);openAssets(6)}}>{t('Remove from library','Quitar de la biblioteca')}</button>}
  <button onClick={()=>openAssets(category)}>{t('Back to library','Volver a la biblioteca')}</button>
 </AssetPanel>
}
function ModelEditor({source}:{source:ModelItem}){
 const [a,setA]=useState(()=>({...source})),img=useRef<HTMLImageElement>(null),live=useRef(a)
 live.current=a
 // Dragging the picture changes a copy, then draws it again.
 useLayoutEffect(()=>{
  const copy=new Proxy(a,{get:(_,key)=>Reflect.get(live.current,key) as unknown,set:(_,key,value)=>{live.current={...live.current,[key]:value as unknown};return true}})
  turnControls(img.current!,copy,()=>setA(live.current))
 // The controls are added once and read the latest values.
 },[])
 return <AssetPanel>
  <img ref={img} className="turnPreview" alt={assetTitle(a)} src={modelImage(a,320,false)}/>
  <p>{t('Drag to rotate or use the arrow keys. You can also rotate during a presentation.','Arrastra para girar o usa las flechas. También puedes girar al presentar.')}</p>
  {(['yaw','pitch'] as const).map(key=><label key={key}>{key==='yaw'?t('Turn','Giro'):t('Tilt','Inclinación')}<Range min={-180} max={180} value={a[key]} onChange={v=>setA({...a,[key]:v})}/><output>{a[key]+'°'}</output></label>)}
  <Check label={t('Spin during presentation','Girar durante la presentación')} checked={a.spin} onChange={spin=>setA({...a,spin})}/>
  <button onClick={()=>apply(()=>Object.assign(source,{pitch:a.pitch,yaw:a.yaw,spin:a.spin}))}>{t('Apply','Aplicar')}</button>
 </AssetPanel>
}

// Fractions, ten-frames and place values keep their settings, so they can be adjusted later.
const lessons=[10,15,16]
const most=({id,parts}:Drawing)=>id===10?parts:id===15?100:25
function insertDrawing(group:number,id:number,tint:string,dark:boolean){
 const wide=group===2,data=drawResource(group,id,tint,dark,wide?1920:1080).toDataURL()
 if(new Blob([pack(deck),data]).size>76000000)return failure()
 closeMenu()
 if(!wide){
  const image=box('image',400,137.5,400,400,ink,data)
  if(group===0&&lessons.includes(id))image.lessonDrawing={id,tint,dark,value:id===10?3:id===15?25:10,parts:8}
  return add(image)
 }
 const s=current(),old=backdrop()
 if(!old&&s.items.length>=200)return failure()
 change(()=>{
  if(old){old.text=data;delete old.paintLayers}
  else s.items.unshift({...box('image',0,0,1200,675,ink,data),locked:true,penkoBackdrop:true})
  editor.index=-1;editor.picked=[]
 })
}
export function isAdjustable(a:Item){
 const v=a.lessonDrawing
 return !!v&&lessons.includes(v.id)&&Number.isInteger(v.parts)&&v.parts>=2&&v.parts<=24&&Number.isInteger(v.value)&&v.value>=0&&v.value<=most(v)&&
  typeof v.dark==='boolean'&&typeof v.tint==='string'&&/^#[a-f0-9]{6}$/i.test(v.tint)
}
export function openLesson(a:Item){
 const name=drawingSets[0][2][a.lessonDrawing!.id]
 openSheet(t(name[0],name[1]),<LessonEditor a={a}/>,'assets')
}
function LessonEditor({a}:{a:Item}){
 const [v,setV]=useState<Drawing>(()=>({...a.lessonDrawing!})),fraction=v.id===10
 const slider=(key:'value'|'parts',name:string,min:number,max:number)=><label>{name}
  <Range min={min} max={max} value={v[key]} aria-label={name} onChange={n=>{const next={...v,[key]:n};setV({...next,value:Math.min(next.value,most(next))})}}/><output>{v[key]}</output></label>
 function save(){
  const data=drawResource(0,v.id,v.tint,v.dark,1080,v.value,v.parts).toDataURL()
  if(new Blob([pack(deck),data]).size>76000000)return failure()
  apply(()=>{a.lessonDrawing=v;a.text=data})
 }
 return <AssetPanel>
  <div><Picture className="lessonPreview" style={{background:v.dark?'#112539':'#fff9ee'}} source={()=>drawResource(0,v.id,v.tint,v.dark,420,v.value,v.parts)}/></div>
  {slider('value',fraction?t('Numerator','Numerador'):t('Count','Cantidad'),0,most(v))}
  {fraction&&slider('parts',t('Denominator','Denominador'),2,24)}
  <label>{t('Colour','Color')}<input type="color" value={v.tint} onChange={e=>setV({...v,tint:e.target.value})}/></label>
  <button onClick={save}>{t('Apply','Aplicar')}</button>
 </AssetPanel>
}
