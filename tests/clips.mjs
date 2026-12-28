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
  await click('Insert');await click('Slide media')
  await p.locator('#menu input[type=file]').setInputFiles('.checks/audio-'+engine.name()+'-Beyond the horizon-2.webm')
  await p.getByLabel('Captions',{exact:true}).fill('0-2 Hello')
  await p.getByLabel('Fade in/out (s)').fill('0.2')
  await p.getByLabel('Track',{exact:true}).selectOption('video')
  await p.locator('#menu input[type=file]').setInputFiles('.checks/video-'+engine.name()+'-Beyond the horizon-2.webm')
  await p.locator('#menu video').waitFor()
  await p.locator('#menu').screenshot({path:'.checks/clips-'+engine.name()+'.png'})
  await p.locator('#menu').getByRole('button',{name:'Apply'}).click()
  assert.equal(await p.evaluate(()=>parseDeck(pack(deck)).slides[0].tracks.length),2)
  assert.ok(await p.evaluate(()=>{const copy=structuredClone(deck);copy.slides[0].tracks[0].data='https://example.invalid/foo';try{parseDeck(pack(copy));return false}catch{return true}}))
  const file=p.waitForEvent('download')
  await p.evaluate(()=>exportPlayer())
  const path='.checks/clips-'+engine.name()+'.html'
  await (await file).saveAs(path)
  await p.goto(pathToFileURL(path).href)
  await p.waitForSelector('#screen video')
  await click('Replay media')
  await p.waitForFunction(()=>document.querySelector('#screen video').currentTime>0)
  await click('Pause media');await click('Play media')
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.locator('#screen video').count(),0)
  assert.deepEqual(errors,[])
  console.log(engine.name(),'clips passed')
 }finally{await browser.close()}
}
