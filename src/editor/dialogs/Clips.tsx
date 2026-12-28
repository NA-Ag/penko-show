import {useEffect,useRef,useState} from 'react'
import {clipBlob,clipCaptions,clipValid,clipVolume} from '../../engine/clips'
import {readClip} from '../../engine/clip-files'
import {t} from '../../engine/language'
import {pack} from '../../engine/model'
import {deck} from '../../engine/session'
import type {Clip,Slide} from '../../engine/types'
import {closeMenu,openSheet} from '../menu'
import {openRecorder} from '../Recorder'
import {apply,current} from '../store'
import {BenchSelect,Check,useAlive,useDraft,Workbench} from '../ui'

export const openClips=(slide:Slide=current(),initial?:Clip)=>openSheet(t('Slide media','Multimedia de diapositiva'),<ClipEditor slide={slide} initial={initial}/>,'workbench')
const roles=():[string,string][]=>[['voice',t('Narration','Narración')],['sound',t('Background audio','Audio de fondo')],['video',t('Video','Vídeo')]]
function firstClips(slide:Slide,initial?:Clip){
 const clips=structuredClone(slide.tracks||[])
 return initial?withClip(clips,initial):clips
}
const withClip=(clips:Clip[],c:Clip)=>clips.some(v=>v.role===c.role)?clips.map(v=>v.role===c.role?c:v):[...clips,c]

function ClipEditor({slide,initial}:{slide:Slide;initial?:Clip}){
 const [clips,edit,setClips]=useDraft(()=>firstClips(slide,initial)),[role,setRole]=useState(initial?.role||clips[0]?.role||'voice'),[message,setMessage]=useState(''),alive=useAlive()
 const c=clips.find(v=>v.role===role),names=roles()
 const tracks=clips.map(v=>names.find(([key])=>key===v.role)![1]).join(' · ')
 async function load(file:File){
  try{
   const clip=await readClip(file,role)
   if(alive.current){setClips(withClip(clips,clip));setMessage('')}
  }catch{setMessage(t('Unsupported file or larger than 20 MB.','Archivo incompatible o mayor de 20 MB.'))}
 }
 function save(){
  if(!clips.every(v=>clipValid(v)&&clipCaptions(v.captions).length===v.captions.split('\n').filter(line=>line.trim()).length))return setMessage(t('Check times and caption lines.','Revisa los tiempos y las líneas de subtítulos.'))
  const slides=deck.slides.map(v=>v===slide?{...slide,tracks:clips}:v)
  if(new Blob([pack({...deck,slides})]).size>79000000)return setMessage(t('Deck exceeds 79 MB.','La presentación supera 79 MB.'))
  apply(()=>{if(clips.length)slide.tracks=clips;else delete slide.tracks})
 }
 const preview=c?<Player key={c.data} c={c} unplayable={()=>setMessage(t('This browser cannot play this file.','Este navegador no puede reproducir el archivo.'))}/>:<>
  <p>{t('Choose a local file to add a track.','Elige un archivo local para añadir una pista.')}</p>
  {role==='voice'&&<button onClick={()=>{closeMenu();openRecorder(true)}}>{t('Record narration','Grabar narración')}</button>}
 </>
 return <Workbench preview={preview} actions={<button onClick={save}>{t('Apply','Aplicar')}</button>}>
  <BenchSelect title={t('Track','Pista')} options={names} value={role} onChange={v=>{setRole(v);setMessage('')}}/>
  <input type="file" aria-label={t('Local clip','Archivo multimedia local')} accept={role==='video'?'video/webm,video/mp4,video/ogg':'audio/webm,audio/mpeg,audio/ogg,audio/mp4,audio/wav,audio/aac,.webm,.m4a'}
   onChange={e=>{const f=e.target.files?.[0];if(f)void load(f);e.target.value=''}}/>
  <div key={c?.data}>{c&&<ClipFields c={c} edit={fn=>edit(()=>fn(c))} remove={()=>{setClips(clips.filter(v=>v!==c));setMessage('')}}/>}</div>
  <small role="status">{message||tracks}</small>
  <p>{t('20 MB per clip. Trimming changes playback only. Show and HTML files include the full recording, even trimmed sections. Static exports and PowerPoint omit these tracks.','20 MB por archivo. El recorte solo cambia la reproducción. Show y HTML incluyen la grabación completa, incluso las partes recortadas. Las exportaciones estáticas y PowerPoint omiten estas pistas.')}</p>
 </Workbench>
}
function ClipFields({c,edit,remove}:{c:Clip;edit:(fn:(c:Clip)=>void)=>void;remove:()=>void}){
 const fields=[['start',t('Start (s)','Inicio (s)')],['end',t('End (s) · 0 = full','Fin (s) · 0 = completo')],['delay',t('Delay (s)','Espera (s)')],['fade',t('Fade in/out (s)','Fundido de entrada y salida (s)')],['volume',t('Volume (%)','Volumen (%)')]] as const
 return <>
  {fields.map(([key,label])=>{
   const unit=key==='volume'?100:1
   return <label key={key}>{label}<input type="number" min={0} step="any" max={key==='volume'?100:86400} defaultValue={c[key]*unit} onChange={e=>edit(v=>{v[key]=e.target.valueAsNumber/unit})}/></label>
  })}
  <Check label={t('Loop','Repetir')} checked={c.loop} onChange={loop=>edit(v=>{v.loop=loop})}/>
  {c.role==='video'&&<BenchSelect title={t('Placement','Posición')} value={c.position} onChange={position=>edit(v=>{v.position=position})}
   options={[['corner',t('Corner','Esquina')],['right',t('Right half','Mitad derecha')],['full',t('Full slide','Diapositiva completa')]]}/>}
  <small>{t('Captions · one per line, seconds from the original start','Subtítulos · uno por línea, segundos desde el inicio original')}</small>
  <textarea maxLength={30000} aria-label={t('Captions','Subtítulos')} placeholder={t('0-3 Welcome','0-3 Bienvenidos')} value={c.captions} onChange={e=>edit(v=>{v.captions=e.target.value})}/>
  <button onClick={remove}>{t('Remove track','Quitar pista')}</button>
 </>
}
function Player({c,unplayable}:{c:Clip;unplayable:()=>void}){
 const player=useRef<HTMLVideoElement&HTMLAudioElement>(null),[caption,setCaption]=useState(''),Media=c.role==='video'?'video':'audio'
 function follow(){
  const el=player.current
  if(!el||![c.start,c.end,c.volume,c.fade].every(Number.isFinite)||c.volume>1||c.volume<0)return
  setCaption(clipCaptions(c.captions).find(([a,b])=>el.currentTime>=a&&el.currentTime<b)?.[2]||'')
  el.volume=clipVolume(c,el.currentTime,Number.isFinite(el.duration)?el.duration:Infinity)
  if(c.end&&el.currentTime>=c.end&&!el.paused)el.pause()
 }
 const latest=useRef(follow);latest.current=follow
 useEffect(()=>{
  const el=player.current!,url=URL.createObjectURL(clipBlob(c.data)),timer=setInterval(()=>latest.current(),80)
  el.src=url
  return()=>{clearInterval(timer);el.pause();URL.revokeObjectURL(url)}
 },[c.data])
 function play(){
  if(!clipValid(c))return
  player.current!.currentTime=c.start;player.current!.play().catch(()=>{});follow()
 }
 return <>
  <Media ref={player} controls onError={unplayable}/>
  <p>{caption}</p>
  <button onClick={play}>{t('Preview trim','Probar recorte')}</button>
 </>
}
