// Only supported local media bytes enter playback. No remote URL or markup is accepted.
import {$,button} from './dom'
import {t} from './language'
import {audience} from './session'
import type {Clip,Slide} from './types'

export function clipType(data:string){
 return /^data:((?:audio\/(?:webm|ogg|mp4|mpeg|wav|x-wav|aac)|video\/(?:webm|mp4|ogg)));base64,/.exec(data)?.[1]
}
export function clipBlob(data:string){
 const type=clipType(data)
 if(!type)throw Error()
 const bytes=atob(data.slice(data.indexOf(',')+1))
 const buf=new Uint8Array(bytes.length)
 for(let i=0;i<bytes.length;i++)buf[i]=bytes.charCodeAt(i)
 return new Blob([buf],{type})
}
export function clipValid(c:Clip){
 if(!c||!['voice','sound','video'].includes(c.role)||typeof c.data!=='string'||c.data.length>28000000||!clipType(c.data)?.startsWith(c.role==='video'?'video/':'audio/')||!/^[a-zA-Z0-9+/]+=*$/.test(c.data.slice(c.data.indexOf(',')+1)))return false
 return (['start','end','delay','fade','volume'] as const).every(k=>Number.isFinite(c[k])&&c[k]>=0&&c[k]<=86400)&&c.volume<=1&&(!c.end||c.end>c.start)&&['full','corner','right'].includes(c.position)&&typeof c.loop==='boolean'&&typeof c.captions==='string'&&c.captions.length<=30000
}
export function clipCaptions(text:string){
 return text.split(/\r?\n/).map((line):[number,number,string]|null=>{
  const m=line.match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s+(.+)$/)
  return m&&+m[2]>+m[1]?[+m[1],+m[2],m[3]]:null
 }).filter(v=>v!==null)
}
export function clipVolume(c:Clip,time:number,duration:number){
 const end=c.end?Math.min(c.end,duration):duration
 return c.volume*(c.fade?Math.max(0,Math.min(1,(time-c.start)/c.fade,(end-time)/c.fade)):1)
}
export let stopClips=()=>{}
export function playClips(s:Slide,bar:Element){
 stopClips()
 if(!s.tracks?.length)return
 const screen=$('#screen'),mirror=audience&&!audience.closed?audience.document:null
 const clean:(()=>void)[]=[]
 let stopped=false
 function overlay<K extends 'div'|'video'>(doc:Document,host:Element,tag:K,style:string):HTMLElementTagNameMap[K]{
  const n=doc.createElement(tag);n.style.cssText='position:absolute;pointer-events:none;'+style
  host.append(n);clean.push(()=>n.remove());return n
 }
 const hosts:HTMLElement[]=[screen]
 if(mirror){
  const frame=overlay(mirror,mirror.body,'div','width:min(100vw,177.77vh);aspect-ratio:16/9;inset:0;margin:auto')
  mirror.body.insertBefore(frame,mirror.body.querySelector('canvas'));hosts.push(frame)
 }
 interface Session{caption:string;restart():void;pause(on:boolean):void}
 const sessions:Session[]=[]
 const caption=hosts.map(host=>overlay(host.ownerDocument,host,'div','left:10%;width:80%;bottom:10%;text-align:center;z-index:1;font:600 clamp(14px,2vw,32px) system-ui;color:white;text-shadow:0 1px 4px black'))
 let paused=false
 const toggle=button(bar,'Ⅱ',()=>{
  paused=!paused
  for(const entry of sessions)entry.pause(paused)
  refresh()
 })
 const replay=button(bar,'↻',()=>{paused=false;sessions.forEach(o=>o.restart());refresh()})
 replay.ariaLabel=replay.title=t('Replay media','Repetir multimedia')
 function refresh(){
  toggle.textContent=paused?'▶':'Ⅱ'
  toggle.ariaLabel=toggle.title=paused?t('Play media','Reproducir multimedia'):t('Pause media','Pausar multimedia')
 }
 function subtitles(){
  const text=sessions.map(o=>o.caption).filter(Boolean).join(' · ')
  for(const el of caption)if(el.textContent!==text){el.textContent=text;el.style.background=text?'#111c':'transparent'}
 }
 for(const c of s.tracks){
  const url=URL.createObjectURL(clipBlob(c.data)),video=c.role==='video'
  const area=c.position==='full'?'inset:0;width:100%;height:100%;background:#101010':c.position==='right'?'right:2%;top:9%;width:48%;height:82%':'right:3%;bottom:13%;width:34%;height:38%'
  const film=video?overlay(document,screen,'video',area):null,player:HTMLMediaElement=film??new Audio()
  if(film)film.playsInline=true
  player.src=url;player.preload='auto';player.hidden=true
  const copy=video&&mirror?overlay(mirror,hosts[1],'video',area):null
  if(copy){copy.hidden=true;copy.muted=true;copy.src=url;copy.playsInline=true}
  const cues=clipCaptions(c.captions)
  let remaining=0,previous=0,started=false,done=false
  function play(){
   if(paused||stopped||done)return
   player.play().catch(()=>{if(stopped||paused||done)return;toggle.textContent='▶';toggle.title=t('Use Replay media to retry','Usa Repetir multimedia para reintentar');replay.style.color='#ffba87'})
   copy?.play().catch(()=>{})
  }
  function restart(){
   remaining=c.delay;previous=performance.now();started=done=false
   player.pause();player.hidden=true;player.volume=c.fade?0:c.volume
   if(copy){copy.pause();copy.hidden=true}
   entry.caption='';subtitles();tick()
  }
  function tick(){
   const now=performance.now(),delta=(now-previous)/1000;previous=now
   if(stopped||paused||done)return
   if(!started){
    remaining-=delta
    if(remaining>0)return
    started=true;player.currentTime=c.start;player.hidden=false
    if(copy){copy.currentTime=c.start;copy.hidden=false}
    play()
   }
   const time=player.currentTime
   if(player.ended||c.end&&time>=c.end){
    if(c.loop){player.currentTime=c.start;if(copy)copy.currentTime=c.start;play();return}
    done=true;player.pause();copy?.pause();entry.caption='';subtitles();return
   }
   if(copy&&Math.abs(copy.currentTime-time)>.25)copy.currentTime=time
   player.volume=clipVolume(c,time,Number.isFinite(player.duration)?player.duration:Infinity)
   entry.caption=cues.find(([start,end])=>time>=start&&time<end)?.[2]||'';subtitles()
  }
  const entry:Session={caption:'',restart,pause(on){previous=performance.now();if(on){player.pause();copy?.pause()}else if(started)play()}}
  sessions.push(entry)
  restart()
  const timer=setInterval(tick,60)
  clean.push(()=>{clearInterval(timer);for(const el of [player,copy])if(el){el.pause();el.removeAttribute('src');el.load()}URL.revokeObjectURL(url)})
 }
 refresh()
 stopClips=()=>{stopped=true;for(const fn of clean)fn();stopClips=()=>{}}
}
