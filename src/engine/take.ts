import {captureArtwork} from './live'
import {paintSurface} from './paint'
import {takeFormat,voiceChain,type Voice,type VoiceSettings} from './recorder'

export interface TakeOptions{video:boolean;mic:boolean;format:string;height:number;voice:VoiceSettings}
export interface Recording{blob:Blob;video:boolean;partial:boolean}

/** True when this browser can record slides, the microphone or both. */
export function canRecord(video:boolean,mic:boolean){
 const format=takeFormat(video)
 return !format||video&&!HTMLCanvasElement.prototype.captureStream||mic&&(!navigator.mediaDevices?.getUserMedia||!window.AudioContext)?null:format
}
/** One recording, from the microphone permission to the finished file. */
export class Take{
 stopped=false
 pausedAt=0
 private failed=false
 private total=0
 private chunks:Blob[]=[]
 private stream=new MediaStream()
 private audio?:AudioContext
 private raw?:MediaStream
 private voice?:Voice
 private recorder?:MediaRecorder
 private surface?:HTMLCanvasElement
 private frame?:ReturnType<typeof setTimeout>
 private origin=0
 private paused=0
 constructor(private options:TakeOptions,private events:{finished(recording:Recording):void;released():void}){}

 /** Opens the microphone and prepares the file. Returns false when it was stopped meanwhile. */
 async prepare(){
  const {mic,video,height,format,voice}=this.options
  if(mic){
   this.audio=new AudioContext()
   const ready=this.audio.resume().catch(()=>{})
   const raw=this.raw=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true}})
   if(this.stopped){raw.getTracks().forEach(tr=>tr.stop());return false}
   await ready
   if(this.isStopped())return false
   if(this.audio.state!=='running')throw Error()
   this.voice=voiceChain(this.audio,raw,voice);this.stream.addTrack(this.voice.track)
   raw.getAudioTracks()[0].onended=()=>this.fail()
  }
  if(video){
   this.surface=paintSurface(height*16/9,height)
   this.stream.addTrack(this.surface.captureStream(20).getVideoTracks()[0])
  }
  const recorder=this.recorder=new MediaRecorder(this.stream,{mimeType:format,...(video?{videoBitsPerSecond:height>=1080?5000000:2500000}:{})})
  recorder.ondataavailable=e=>{
   if(e.data.size){this.chunks.push(e.data);this.total+=e.data.size}
   if(this.total>250000000)this.stop()
  }
  recorder.onerror=()=>this.fail()
  recorder.onstop=()=>{
   this.stop()
   this.events.finished({blob:new Blob(this.chunks,{type:this.chunks[0]?.type||recorder.mimeType||format}),video,partial:this.failed||this.total>250000000})
  }
  return true
 }
 private isStopped(){return this.stopped}
 start(slice?:number){
  this.origin=performance.now();this.recorder!.start(slice)
  if(this.surface)void this.paintFrame(this.surface)
 }
 private async paintFrame(surface:HTMLCanvasElement){
  if(this.stopped)return
  try{if(this.recorder!.state!=='paused')await captureArtwork(surface)}catch{this.fail();return}
  if(!this.isStopped())this.frame=setTimeout(()=>void this.paintFrame(surface),55)
 }
 togglePause(){
  const recorder=this.recorder!
  if(recorder.state==='recording'){
   this.pausedAt=performance.now();recorder.pause()
   this.raw?.getTracks().forEach(tr=>{tr.enabled=false})
  }else if(recorder.state==='paused'){
   this.paused+=performance.now()-this.pausedAt;this.pausedAt=0
   this.raw?.getTracks().forEach(tr=>{tr.enabled=true})
   recorder.resume()
  }
 }
 seconds=()=>Math.floor(((this.pausedAt||performance.now())-this.origin-this.paused)/1000)
 level=()=>this.voice&&!this.pausedAt?this.voice.level():0
 get mic(){return this.options.mic}
 private fail(){this.failed=true;this.stop()}
 stop(){
  if(this.stopped)return
  this.stopped=true
  if(this.recorder&&this.recorder.state!=='inactive')this.recorder.stop()
  clearTimeout(this.frame)
  this.raw?.getTracks().forEach(tr=>tr.stop());this.stream.getTracks().forEach(tr=>tr.stop())
  this.audio?.close().catch(()=>{})
  this.events.released()
 }
}
