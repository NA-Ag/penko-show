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
  await click('New')
  for(const kind of ['Chart','Table','Diagram']){
   await click('Insert');await click(kind)
   if(kind==='Chart'){
    await p.fill('.studio textarea','North\tbad\nSouth\t20')
    assert.ok(await p.isDisabled('.studio button:has-text("Insert on slide")'))
    await p.fill('.studio textarea','North\t-10\nSouth\t20')
    await p.selectOption('.studio select','columns')
   }
   if(kind==='Chart')await p.screenshot({path:'.checks/chart-'+engine.name()+'.png'})
   await click('Insert on slide')
   await click('Edit data')
   await click('Apply changes')
   await click('Animate or link')
   await p.getByLabel('Effect',{exact:true}).selectOption('fade')
   await p.getByLabel('Start',{exact:true}).selectOption('step')
   await p.getByLabel('Duration (ms)').fill('200')
   await p.getByLabel('Duration (ms)').press('Tab')
  }
  await click('Earlier 3')
  await click('Earlier 2')
  await p.fill('#notes','Secret speaker text')
  await click('Save')
  const file=p.waitForEvent('download')
  await click('Editable deck + notes · .pshow')
  const path='.checks/'+engine.name()+'-data.pshow'
  await (await file).saveAs(path);await click('File saved');await click('New')
  await p.setInputFiles('#file',path)
  await p.waitForSelector('#stage [data-index="2"]')
  assert.ok((await p.textContent('#stage')).includes('North'))
  await click('Save')
  const ppt=p.waitForEvent('download')
  await click('PowerPoint · editable, no notes')
  await (await ppt).saveAs('.checks/'+engine.name()+'-data.pptx')
  await click('View')
  const popup=p.waitForEvent('popup')
  await click('Presenter view')
  const screen=await popup
  await screen.waitForSelector('[data-index="2"]',{state:'attached'})
  assert.equal(await p.innerText('#speakerText'),'Secret speaker text')
  assert.ok(!(await screen.content()).includes('Secret speaker text'))
  const visible=async()=>screen.locator('[data-index]:not([visibility])').evaluateAll(nodes=>nodes.map(n=>n.dataset.index))
  assert.deepEqual(await visible(),[])
  await p.keyboard.press('ArrowRight')
  assert.deepEqual(await visible(),['2'])
  await screen.keyboard.press('ArrowRight')
  assert.deepEqual(await visible(),['0','2'])
  await p.screenshot({path:'.checks/desk-'+engine.name()+'.png'})
  await click('Pause');await click('Reset');await click('Resume')
  await click('Exit')
  await screen.waitForEvent('close',{timeout:2000}).catch(()=>{})
  assert.ok(screen.isClosed())
  assert.deepEqual(errors,[])
  console.log(engine.name(),'data, timeline and presenter passed')
 }finally{await browser.close()}
}
