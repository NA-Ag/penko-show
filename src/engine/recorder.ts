export interface VoiceSettings{preset:string;amount:number;volume:number;echo:number}
export interface Voice{track:MediaStreamTrack;level():number}

export function voiceChain(context:AudioContext,stream:MediaStream,settings:VoiceSettings):Voice{
 const input=context.createMediaStreamSource(stream)
 const output=context.createMediaStreamDestination()
 const gain=(level:number)=>{const n=context.createGain();n.gain.value=level;return n}
 const mix=gain(1),amount=settings.amount/100
 let tail:AudioNode=input
 function filter(type:BiquadFilterType,hz:number,db=0){
  const f=context.createBiquadFilter()
  f.type=type;f.frequency.value=hz;f.gain.value=db;f.Q.value=.7
  tail.connect(f);tail=f
 }
 const dry=gain(1-amount),wet=gain(amount)
 input.connect(dry);dry.connect(mix)
 switch(settings.preset){
 case 'warm':filter('lowshelf',320,6);filter('highshelf',4300,-4);break
 case 'clear':filter('highpass',95);filter('peaking',2800,5);break
 case 'radio':filter('highpass',440);filter('lowpass',2950);filter('peaking',1350,6);break
 case 'robot':{
  const carrier=context.createOscillator(),mod=gain(.12),depth=gain(.88)
  carrier.frequency.value=63;carrier.type='sine'
  carrier.connect(depth);depth.connect(mod.gain);carrier.start()
  tail.connect(mod);tail=mod;break
 }
 case 'hall':filter('highpass',100);filter('highshelf',4800,-3);break
 }
 tail.connect(wet);wet.connect(mix)
 const volume=gain(settings.volume/100)
 mix.connect(volume)
 const echo=settings.echo/100
 const taps=settings.preset==='hall'?[[.047,.31*amount],[.089,.26*amount],[.139,.18*amount],[.219,.13*amount],[.327,.09*amount]]:[]
 if(echo)taps.push([.23,.6*echo],[.46,.25*echo])
 for(const [time,level] of taps){
  const delay=context.createDelay(1),send=gain(level)
  delay.delayTime.value=time;mix.connect(delay);delay.connect(send);send.connect(volume)
 }
 const limiter=context.createDynamicsCompressor()
 limiter.threshold.value=-10;limiter.ratio.value=8;limiter.knee.value=7
 const meter=context.createAnalyser();meter.fftSize=512
 volume.connect(limiter);limiter.connect(meter);meter.connect(output)
 const samples=new Float32Array(meter.fftSize)
 return {track:output.stream.getAudioTracks()[0],level(){
  meter.getFloatTimeDomainData(samples)
  let peak=0
  for(const sample of samples)peak=Math.max(peak,Math.abs(sample))
  return peak
 }}
}
export function takeFormat(video:boolean){
 const options=video?['video/webm','video/webm;codecs=vp8,opus','video/mp4']:['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4']
 return options.find(m=>MediaRecorder.isTypeSupported(m))
}
