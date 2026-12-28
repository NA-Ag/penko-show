// Short, original interface effects, synthesized locally on user interaction.
type Cue=[id:string,en:string,es:string,start:number,end:number,length:number,kind:OscillatorType|'noise']
export const showCues:Cue[]=[
 ['pop','Bubble','Burbuja',320,850,.12,'sine'],
 ['tap','Key tap','Tecla',380,78,.065,'triangle'],
 ['bell','Glass ping','Cristal',1140,1140,.64,'sine'],
 ['spring','Spring','Resorte',95,560,.29,'triangle'],
 ['drop','Water drop','Gota de agua',1300,380,.18,'sine'],
 ['sweep','Soft sweep','Barrido suave',140,1250,.42,'noise'],
 ['page','Page turn','Pasar página',3200,470,.22,'noise'],
 ['drum','Drum','Tambor',148,43,.38,'sine']
]
export let cueContext:AudioContext|undefined,cueNode:GainNode|null=null
export function stopCue(){if(cueNode){cueNode.disconnect();cueNode=null}}
export async function playCue(id:string){
 stopCue()
 const row=showCues.find(r=>r[0]===id)
 if(!row||!window.AudioContext)return
 try{
  const ctx=cueContext??=new AudioContext()
  if(ctx.state!=='running')await ctx.resume()
  const [,,,start,end,length,kind]=row
  const gain=ctx.createGain(),now=ctx.currentTime
  let source:AudioBufferSourceNode|OscillatorNode,pitch:BiquadFilterNode|OscillatorNode
  const noise=kind==='noise'
  if(kind==='noise'){
   source=ctx.createBufferSource();pitch=ctx.createBiquadFilter()
   const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate)
   const data=buf.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   source.buffer=buf;pitch.type='bandpass';source.connect(pitch)
  }else{source=pitch=ctx.createOscillator();source.type=kind}
  pitch.frequency.setValueAtTime(start,now)
  pitch.frequency.exponentialRampToValueAtTime(end,now+length)
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(noise ? .38 : .13,now+(noise?length*.38:.005))
  gain.gain.exponentialRampToValueAtTime(.0001,now+length)
  pitch.connect(gain);gain.connect(ctx.destination);cueNode=gain
  source.start();source.stop(now+length)
 }catch{/* Silent playback remains available. */}
}
