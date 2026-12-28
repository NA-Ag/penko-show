import {useEffect,useLayoutEffect,useReducer,useRef,useState,useSyncExternalStore,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {readClip} from '../engine/clip-files'
import {t} from '../engine/language'
import {liveDesk,liveSave} from '../engine/live'
import {begin} from '../engine/navigation'
import type {VoiceSettings} from '../engine/recorder'
import {deck,hooks,playing,show} from '../engine/session'
import {canRecord,Take,type Recording} from '../engine/take'
import type {Slide} from '../engine/types'
import {openClips} from './dialogs/Clips'
import {current,editor,renderNow} from './store'
import {BenchSelect,Range} from './ui'
import {isLocked} from './workspace'

interface Result extends Recording{target?:Slide}
interface View{setup:{narrate:boolean;target:Slide}|null;take:Take|null;result:Result|null}
let view:View={setup:null,take:null,result:null}
let voiceSettings:VoiceSettings={preset:'natural',amount:85,volume:100,echo:0}
const listeners=new Set<()=>void>()
function update(patch:Partial<View>){view={...view,...patch};listeners.forEach(fn=>fn())}
const useView=()=>useSyncExternalStore(fn=>{listeners.add(fn);return()=>{listeners.delete(fn)}},()=>view)

export function openRecorder(narrate=false){
 if(view.take||view.setup||view.result)return
 update({setup:{narrate,target:show.open?deck.slides[playing]:current()}})
}
const closeSetup=()=>update({setup:null})
hooks.recordingStudio=()=>openRecorder()
hooks.finishTake=()=>view.take?.stop()
/** A finished recording waits for the password if the workspace was locked meanwhile. */
function showResult(result:Result){
 if(isLocked())document.addEventListener('penko-private-unlock',()=>showResult(result),{once:true})
 else update({result})
}
window.addEventListener('pagehide',()=>{hooks.finishTake();update({setup:null,result:null})})
document.addEventListener('penko-private-lock',()=>{hooks.finishTake();closeSetup()})

export function Recorder(){
 const {setup,take,result}=useView()
 return <>
  {setup&&<Setup narrate={setup.narrate} target={setup.target}/>}
  {take&&createPortal(<TakeBar take={take}/>,show)}
  {result&&<Finished {...result}/>}
 </>
}
function StudioDialog({onClose,keep,children}:{onClose:()=>void;keep?:boolean;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useLayoutEffect(()=>{ref.current!.showModal()},[])
 return <dialog id="recordStudio" ref={ref} onKeyDown={e=>e.stopPropagation()} onCancel={e=>{if(keep&&e.target===ref.current)e.preventDefault()}} onClose={e=>{if(e.target===ref.current)onClose()}}>{children}</dialog>
}
function Setup({narrate,target}:{narrate:boolean;target:Slide}){
 const [mode,setMode]=useState(narrate?'voice':'video'),[height,setHeight]=useState('720'),[voice,setVoice]=useState(voiceSettings)
 const available='MediaRecorder' in window,[status,setStatus]=useState(available?'':t('Recording is unavailable in this browser.','Este navegador no permite grabar.'))
 const [busy,setBusy]=useState(false),[testing,setTesting]=useState<Take|null>(null),[sample,setSample]=useState(''),pending=useRef<Take>(null),player=useRef<HTMLAudioElement>(null),open=useRef(true)
 useEffect(()=>{open.current=true;return()=>{open.current=false;pending.current?.stop()}},[])
 useEffect(()=>()=>{if(sample)URL.revokeObjectURL(sample)},[sample])
 async function start(trial:boolean){
  if(pending.current||view.take)return
  player.current!.pause();setSample('')
  const video=!trial&&mode!=='voice',mic=trial||mode!=='video',format=canRecord(video,mic)
  if(!format)return setStatus(t('This mode is unavailable here. Try a different mode or browser.','Este modo no está disponible. Prueba otro modo o navegador.'))
  voiceSettings=voice
  setBusy(true)
  setStatus(mic?t('Waiting for the microphone…','Esperando el micrófono…'):t('Preparing…','Preparando…'))
  const take=new Take({video,mic,format,height:Number(height),voice},{
   finished(recording){
    if(trial)heard(recording)
    else showResult({...recording,target})
   },
   released(){
    if(pending.current===take)pending.current=null
    if(view.take===take)update({take:null})
    if(open.current)setTesting(null)
   }
  })
  pending.current=take
  try{
   if(!await take.prepare())return
   if(trial){
    setStatus(t('Speak now · 5 seconds','Habla ahora · 5 segundos'))
    setTesting(take);take.start();setTimeout(()=>take.stop(),5000)
    return
   }
   pending.current=null
   update({setup:null,take})
   if(!show.open){begin(editor.page);show.showModal()}
   else if(!show.querySelector<HTMLElement>('.livePanel')?.hidden)liveDesk?.fold()
   take.start(1000)
  }catch{
   take.stop()
   if(open.current){
    setBusy(false)
    setStatus(t('Recording could not start. Check microphone permission and browser support.','No se pudo iniciar la grabación. Revisa el permiso del micrófono y la compatibilidad del navegador.'))
   }else if(!trial)showResult({blob:new Blob(),video,partial:true})
  }
 }
 function heard({blob,partial}:Recording){
  if(!open.current)return
  setBusy(false)
  if(!blob.size||partial)return setStatus(t('No sample captured. Try again.','No se obtuvo una muestra. Vuelve a intentarlo.'))
  setSample(URL.createObjectURL(blob));setStatus(t('Listen to your sample before recording.','Escucha tu muestra antes de grabar.'))
 }
 const sliders=[['amount',t('Effect strength','Intensidad del efecto'),100],['echo',t('Echo','Eco'),100],['volume',t('Volume','Volumen'),180]] as const
 return <StudioDialog onClose={closeSetup}><div>
  <h2>{t('Recording studio','Estudio de grabación')}</h2>
  <BenchSelect title={t('Record','Grabar')} disabled={busy} value={mode} onChange={setMode} options={[['video',t('Slides only','Solo diapositivas')],['both',t('Slides and narration','Diapositivas y narración')],['voice',t('Narration only','Solo narración')]]}/>
  <BenchSelect title={t('Resolution','Resolución')} disabled={busy||mode==='voice'} value={height} onChange={setHeight} options={[['720','1280 × 720'],['1080','1920 × 1080'],['540','960 × 540']]}/>
  <BenchSelect title={t('Voice','Voz')} disabled={busy} value={voice.preset} onChange={preset=>setVoice({...voice,preset})} options={[['natural',t('Natural','Natural')],['warm',t('Warm','Cálida')],['clear',t('Clear','Clara')],['radio','Radio'],['robot','Robot'],['hall',t('Auditorium','Auditorio')]]}/>
  {sliders.map(([key,name,max])=><label key={key}>{name}<Range max={max} disabled={busy} value={voice[key]} aria-label={name} onChange={v=>setVoice({...voice,[key]:v})}/><output>{voice[key]+'%'}</output></label>)}
  <p>{t('Video captures slides and live ink, excluding notes, controls, desktop and app sounds. Voice tests and narration use the microphone. Recordings stay in memory until you download or dismiss them.','El vídeo graba las diapositivas y los trazos en vivo. Excluye las notas, los controles, el escritorio y los sonidos de la aplicación. Las pruebas de voz y la narración usan el micrófono. Las grabaciones permanecen en memoria hasta que las descargues o las cierres.')}</p>
  <small role="status">{status}</small>
  <audio ref={player} controls hidden={!sample} src={sample||undefined}/>
  {testing?<Level take={testing} label={t('Microphone level','Nivel de micrófono')}/>:null}
  <div className="benchBar">
   <button disabled={busy||!available} onClick={()=>void start(true)}>{t('Test voice · 5 s','Probar voz · 5 s')}</button>
   <button disabled={busy||!available} onClick={()=>void start(false)}>{t('Start recording','Iniciar grabación')}</button>
   <button onClick={closeSetup}>{t('Cancel','Cancelar')}</button>
  </div>
 </div></StudioDialog>
}
function Level({take,label}:{take:Take;label:string}){
 const [,redraw]=useReducer((n:number)=>n+1,0)
 useEffect(()=>{const timer=setInterval(redraw,70);return()=>clearInterval(timer)},[])
 return <meter min={0} max={1} value={take.level()} aria-label={label}/>
}
/** Controls of a running recording. They sit over the slide and are not recorded. */
function TakeBar({take}:{take:Take}){
 const [,redraw]=useReducer((n:number)=>n+1,0)
 useEffect(()=>{const timer=setInterval(redraw,100);return()=>clearInterval(timer)},[])
 const seconds=Math.max(0,take.seconds()),two=(n:number)=>String(n).padStart(2,'0')
 return <div className="takeBar">
  <strong>{(take.pausedAt?'Ⅱ ':'● ')+two(Math.floor(seconds/60))+':'+two(seconds%60)}</strong>
  <meter hidden={!take.mic} value={take.level()} aria-label={t('Microphone level','Nivel de micrófono')}/>
  <button onClick={()=>{take.togglePause();redraw()}}>{take.pausedAt?t('Resume recording','Reanudar grabación'):t('Pause recording','Pausar grabación')}</button>
  <button onClick={()=>take.stop()}>{t('Stop recording','Detener grabación')}</button>
 </div>
}
const extension=(type:string,video:boolean)=>type.includes('mp4')?video?'mp4':'m4a':type.includes('ogg')?'ogg':'webm'
function Finished({blob,video,partial,target}:Result){
 const [url]=useState(()=>blob.size?URL.createObjectURL(blob):''),[busy,setBusy]=useState(false),ext=extension(blob.type,video),open=useRef(true),Media=video?'video':'audio'
 const close=()=>update({result:null})
 useEffect(()=>{open.current=true;return()=>{open.current=false;if(url)URL.revokeObjectURL(url)}},[url])
 async function attach(slide:Slide){
  setBusy(true)
  try{
   const clip=await readClip(blob,'voice')
   if(!open.current)return
   close()
   if(show.open)show.close()
   editor.page=deck.slides.indexOf(slide);editor.index=-1;renderNow();openClips(slide,clip)
  }catch{setBusy(false)}
 }
 return <StudioDialog keep={!!blob.size} onClose={close}>
  <h2>{t('Recording','Grabación')}</h2>
  {url?<>
   {partial&&<p>{t('Recording stopped early. Check the available portion.','La grabación terminó antes de tiempo. Revisa la parte disponible.')}</p>}
   <Media controls src={url}/>
   <button onClick={()=>liveSave(blob,ext)}>{t('Download recording','Descargar grabación')+' · '+ext.toUpperCase()}</button>
   {!video&&blob.size<=20000000&&target&&deck.slides.includes(target)&&<button disabled={busy} onClick={()=>void attach(target)}>{t('Attach to starting slide','Adjuntar a la diapositiva inicial')}</button>}
   <small>{t('Download before closing. Closing discards this recording.','Descarga antes de cerrar. Al cerrar se descarta la grabación.')}</small>
  </>:<p>{t('No recording was captured.','No se obtuvo ninguna grabación.')}</p>}
  <button onClick={close}>{t('Close','Cerrar')}</button>
 </StudioDialog>
}
