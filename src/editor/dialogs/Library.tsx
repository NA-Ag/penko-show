import {useEffect,useRef,useState} from 'react'
import {reducedMotion} from '../../engine/dom'
import {entry,readDeck,recover,store,type Row} from '../../engine/files'
import {es,t} from '../../engine/language'
import {layout,pack} from '../../engine/model'
import {deck} from '../../engine/session'
import {choose,closeMenu,failure,openSheet,sheetId} from '../menu'
import {save} from '../output'
import {start} from '../presenter'
import {recoveryId,startRecovery,stopRecovery,useRecovery} from '../recovery'
import {SavedFiles} from '../../saving/SavedFiles'
import {askDiscard,editor,replace,set,toggleStrip} from '../store'
import {useAlive} from '../ui'
import {isPrivate,openWorkspace} from '../workspace'
import {openLayouts} from './Gallery'

export function openStatistics(){
 const img=document.querySelector(editor.phone?'header img':'.brand img')
 if(img&&!reducedMotion())img.animate([{transform:'none'},{transform:'translateY(-8px) rotate(-12deg)'},{transform:'rotate(8deg)'},{transform:'none'}],600)
 const items=deck.slides.flatMap(s=>s.items),words=(str:string)=>str.match(/\S+/gu)?.length||0
 const lines:[string,number][]=[
  [t('Slides','Diapositivas'),deck.slides.length],
  [t('Objects','Objetos'),items.length],
  [t('Images','Imágenes'),items.filter(a=>a.kind==='image').length],
  [t('Words on slides','Palabras en diapositivas'),items.reduce((n,a)=>n+(a.kind==='text'?words(a.text):0),0)],
  [t('Words in notes','Palabras en notas'),deck.slides.reduce((n,s)=>n+words(s.notes),0)]
 ]
 choose(t('Presentation statistics','Estadísticas de presentación'),[
  [t('From beginning','Desde el inicio'),()=>start(0)],
  [t('Show or hide slides','Mostrar u ocultar diapositivas'),toggleStrip],
  [t('Save a copy','Guardar una copia'),save]
 ],<div>{lines.map(([label,count])=><div key={label} className="statLine">{label}<strong>{count}</strong></div>)}</div>)
}

export const openLibrary=(files:boolean)=>openSheet(files?t('Files','Archivos'):t('Library','Biblioteca'),<Library files={files}/>,'fileDrawer',files?'files':'library')
function Library({files}:{files:boolean}){
 const [password,setPassword]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[rows,setRows]=useState<Row[]>()
 const alive=useAlive(),field=useRef<HTMLInputElement>(null),close=useRef<HTMLButtonElement>(null),{active}=useRecovery()
 const error=()=>setStatus(t('Check browser storage, file and passphrase.','Revisa el almacenamiento del navegador, el archivo y la contraseña.'))
 const refresh=()=>{if(alive.current)openLibrary(files)}
 useEffect(()=>{
  close.current!.focus()
  store('getAll').then(list=>{if(alive.current)setRows(list.sort((a,b)=>b.created-a.created))},error)
 },[alive])
 async function saveVersion(){
  if(isPrivate()&&!password.trim())return setStatus(t('Enter a passphrase for a private version.','Escribe una contraseña para la versión privada.'))
  setBusy(true)
  try{
   const text=pack(deck)
   await store('put',await entry(password?'':deck.name,text,'show',password))
   if(text===pack(deck))set({dirty:false})
   refresh()
  }catch{error();setBusy(false)}
 }
 async function toggleRecovery(){
  if(active){stopRecovery();refresh();return}
  if(!password.trim())return setStatus(t('Enter a passphrase first.','Primero escribe una contraseña.'))
  setBusy(true);setPassword('')
  if(await startRecovery(password))refresh()
 }
 async function open(row:Row){
  try{
   const d=await readDeck(await recover(row,password))
   if(alive.current){closeMenu();replace(d,row.cipher?'protected':'file')}
  }catch{error();field.current?.focus()}
 }
 const go=(run:()=>void)=>()=>{closeMenu();run()}
 return <div>
  <button ref={close} aria-label={t('Close','Cerrar')} onClick={closeMenu}>×</button>
  {files&&<>
   <button onClick={go(()=>replace({format:'present1',name:t('Untitled','Sin título'),slides:[layout(3,t)]}))}>{t('New','Nuevo')}</button>
   <button onClick={go(()=>document.querySelector<HTMLInputElement>('#file')!.click())}>{t('Open','Abrir')}</button>
   <button onClick={go(openLayouts)}>{t('Templates','Plantillas')}</button>
   <button onClick={save}>{t('Save a copy','Guardar una copia')}</button>
   <button onClick={openStatistics}>{t('Presentation statistics','Estadísticas de presentación')}</button>
  </>}
  {files&&<SavedFiles locale={es?'es-MX':'en-US'} close={closeMenu} ask={askDiscard}/>}
  <button onClick={openWorkspace}>{t('Private workspace','Espacio privado')}</button>
  <h3>{t('Saved versions','Versiones guardadas')}</h3>
  <p>{t('Versions stay in this browser. Other users can read unprotected copies. A passphrase protects the deck, not downloads. Lost passphrases cannot be recovered. Delete versions below. Downloaded files remain.','Las versiones se guardan en este navegador. Otros usuarios pueden leer las copias sin protección. La contraseña protege la presentación, no las descargas. No es posible recuperar contraseñas perdidas. Elimina versiones aquí. Las descargas se conservan.')}</p>
  <input ref={field} type="password" autoComplete="off" aria-label={t('Optional passphrase','Contraseña opcional')} placeholder={t('Optional passphrase','Contraseña opcional')} value={password} onChange={e=>setPassword(e.target.value)}/>
  <p role="status">{status}</p>
  <button disabled={busy} onClick={saveVersion}>{t('Save version','Guardar versión')}</button>
  <button disabled={busy} onClick={toggleRecovery}>{active?t('Stop recovery','Detener recuperación'):t('Start encrypted recovery','Iniciar recuperación cifrada')}</button>
  {!active&&<small>{t('Recovery updates one protected copy as you edit, until you stop, switch decks or close Show.','La recuperación actualiza una copia protegida al editar hasta que la detengas, cambies de presentación o cierres Show.')}</small>}
  <div>
   {rows&&!rows.length&&<p>{t('No versions yet.','Aún no hay versiones.')}</p>}
   {rows?.map(row=><Version key={row.id} row={row} open={()=>open(row)} files={files}/>)}
  </div>
 </div>
}
function Version({row,open,files}:{row:Row;open:()=>void;files:boolean}){
 const label=row.recovery?t('Recovery copy','Copia de recuperación'):row.cipher?t('Protected version','Versión protegida'):row.name||t('Untitled','Sin título')
 const date=new Date(row.created).toLocaleString(es?'es-MX':'en-US')
 const remove=()=>choose(t('Delete this version?','¿Eliminar esta versión?')+' '+label+' · '+date,[[t('Delete','Eliminar'),async()=>{
  if(recoveryId()===row.id)stopRecovery()
  try{
   await store('delete',row.id)
   if(!sheetId())openLibrary(files)
  }catch{failure()}
 }]])
 return <div className="version">
  <strong>{label}</strong><small>{date}</small>
  <button onClick={open}>{t('Open copy','Abrir copia')}</button>
  <button onClick={remove}>{t('Delete','Eliminar')}</button>
 </div>
}
