import {firefox,chromium} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
for(const engine of [chromium,firefox]){
 const browser=await engine.launch()
 try{
  const p=await browser.newPage({locale:'en-US',offline:true,viewport:{width:1366,height:768}})
  p.setDefaultTimeout(6000)
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await p.goto(pathToFileURL('dist/Penko-Show.html').href)
  const click=name=>p.getByRole('button',{name,exact:true}).click()
  // Synthetic mono signal only. Never call a real capture device.
  await p.evaluate(()=>{
   window.sources=[]
   Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async opts=>{
    if(opts.video||window.denyMic)throw Error()
    const ctx=new AudioContext(),dest=ctx.createMediaStreamDestination()
    const gen=ctx.createOscillator(),gain=ctx.createGain();gain.gain.value=.2
    gen.frequency.value=250;gen.connect(gain);gain.connect(dest);gen.start()
    sources.push({ctx,stream:dest.stream})
    return dest.stream
   }}})
  })
  await click('View');await click('Recording studio')
  await p.locator('#recordStudio').screenshot({path:'.checks/recorder-'+engine.name()+'.png'})
  await click('Start recording')
  await p.waitForSelector('.takeBar')
  await p.waitForTimeout(900)
  await click('Pause recording');await click('Resume recording')
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(1000)
  assert.equal(await p.evaluate(()=>sources.length),0)
  async function finish(kind){
   await click('Stop recording')
   await p.waitForSelector('#recordStudio '+kind)
   const player=p.locator('#recordStudio '+kind)
   await player.evaluate(el=>el.play())
   if(kind==='video')assert.equal(await player.evaluate(v=>v.videoWidth),1280)
   const out=p.waitForEvent('download')
   await p.locator('#recordStudio button').first().click()
   const file=await out
   const path='.checks/'+kind+'-'+engine.name()+'-'+file.suggestedFilename()
   await file.saveAs(path)
   assert.ok((await import('node:fs')).statSync(path).size>1000)
   if(kind==='audio'){
    await click('Attach to starting slide');await click('Apply')
    assert.equal(await p.evaluate(()=>current().tracks[0].role),'voice')
   }else await p.locator('#recordStudio button').last().click()
   await p.waitForSelector('#recordStudio',{state:'detached'})
  }
  await finish('video')
  await click('Live tools');await click('Record')
  await p.getByLabel('Voice',{exact:true}).selectOption('robot')
  await p.evaluate(()=>window.denyMic=true)
  await click('Test voice · 5 s')
  await p.getByText(/Recording could not start/).waitFor()
  await p.evaluate(()=>window.denyMic=false)
  await click('Test voice · 5 s')
  await p.waitForSelector('#recordStudio audio:not([hidden])',{timeout:9000})
  await p.locator('#recordStudio audio').evaluate(a=>a.play())
  await p.getByLabel('Record',{exact:true}).selectOption('both')
  await p.getByLabel('Voice',{exact:true}).selectOption('hall')
  await click('Start recording')
  await p.waitForSelector('.takeBar');await p.waitForTimeout(1300)
  await finish('video')
  await click('Live tools');await click('Record')
  await p.getByLabel('Record',{exact:true}).selectOption('voice')
  await p.getByLabel('Voice',{exact:true}).selectOption('radio')
  await click('Start recording')
  await p.waitForSelector('.takeBar');await p.waitForTimeout(900)
  await finish('audio')
  assert.ok(await p.evaluate(()=>sources.length===3&&sources.every(o=>o.stream.getTracks().every(t=>t.readyState==='ended'))))
  const levels=await p.evaluate(async()=>{
   const ctx=new AudioContext(),dest=ctx.createMediaStreamDestination(),osc=ctx.createOscillator()
   osc.connect(dest);osc.start();await ctx.resume()
   const graphs=['natural','clear','warm','radio','hall','robot'].map(preset=>voiceChain(ctx,dest.stream,{preset,amount:90,volume:80,echo:20}))
   await new Promise(r=>setTimeout(r,450))
   const levels=graphs.map(g=>g.level())
   graphs.forEach(g=>g.track.stop());osc.stop();await ctx.close()
   return levels
  })
  assert.ok(levels.every(x=>x>0),String(levels))
  assert.deepEqual(errors,[])
  console.log(engine.name(),'recorder passed')
 }finally{await browser.close()}
}
