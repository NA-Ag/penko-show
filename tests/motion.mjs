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
  const open=async name=>{
   await click('Templates')
   await click('Full presentation templates')
   await click(name)
  }
  const start=async()=>{
   await click('View')
   const popup=p.waitForEvent('popup')
   await click('Presenter view')
   return await popup
  }
  const pos=async text=>assert.equal(await p.innerText('#controls span'),text)
  const saveExample=async name=>{
   if(engine!==chromium)return
   await click('Save')
   const file=p.waitForEvent('download')
   await click('Editable deck + notes · .pshow')
   await (await file).saveAs('examples/'+name+'.pshow')
   await click('File saved')
  }
  await open('Decision exercise')
  await saveExample('Decision-exercise')
  const audience=await start()
  await p.keyboard.press('ArrowRight')
  await pos('1 / 4')
  await audience.getByText('Start building').click()
  await pos('3 / 4')
  await p.keyboard.press('ArrowLeft')
  await pos('1 / 4')
  await p.locator('#screen').getByText('Ask for an example').click()
  await pos('2 / 4')
  await audience.keyboard.press('ArrowRight')
  await pos('4 / 4')
  await p.keyboard.press('ArrowLeft')
  await pos('2 / 4')
  await click('Exit')
  await open('Field expedition')
  await saveExample('Field-expedition')
  await click('Slide 2')
  await click('Layers')
  await p.locator('.layerLine button').last().click()
  await click('Animate or link')
  await click('Motion path')
  await p.locator('.motionStage').click({position:{x:310,y:220}})
  assert.equal(await p.locator('.motionStage circle').count(),7)
  await p.screenshot({path:'.checks/path-'+engine.name()+'.png'})
  await p.locator('.motion').getByText('Apply',{exact:true}).click()
  await click('Camera movement')
  await p.locator('.motionStage').click({position:{x:360,y:210}})
  await p.locator('.motion').getByText('Apply',{exact:true}).click()
  await click('Save')
  const file=p.waitForEvent('download')
  await click('Editable deck + notes · .pshow')
  const path='.checks/motion-'+engine.name()+'.pshow'
  await (await file).saveAs(path)
  await click('File saved')
  await click('New')
  await p.setInputFiles('#file',path)
  await click('Slide 2')
  const second=await start()
  for(const [tab,root] of [[p,'#screen '],[second,'']]){
   await tab.waitForSelector(root+'[data-camera]')
   assert.ok(await tab.locator(root+'[data-camera]').evaluate(g=>g.getAnimations().length>0))
   assert.ok(await tab.locator(root+'[data-index]').last().evaluate(g=>g.getAnimations().length>0))
  }
  await click('Exit')
  await p.emulateMedia({reducedMotion:'reduce'})
  await click('Present')
  assert.equal(await p.locator('#screen [data-camera]').evaluate(g=>g.getAnimations({subtree:true}).length),0)
  assert.deepEqual(errors,[])
  console.log(engine.name(),'branching, path, camera, reduced motion passed')
 }finally{await browser.close()}
}
