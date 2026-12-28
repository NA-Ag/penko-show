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
  await click('Insert');await click('Interactive panels')
  await p.evaluate(()=>{
   deck={name:'Field guide',format:'present1',slides:[current()]}
   deck=parseDeck(pack(deck));page=0;index=-1;render()
  })
  const {writeFileSync}=await import('node:fs')
  if(engine===chromium)writeFileSync('examples/Field-guide.pshow',await p.evaluate(()=>pack(deck)))
  const path=engine===chromium?'examples/Field-guide.html':'.checks/guide-firefox.html'
  const download=p.waitForEvent('download')
  await p.evaluate(()=>exportPlayer())
  await (await download).saveAs(path)
  const viewer=await browser.newPage({offline:true})
  viewer.setDefaultTimeout(5000)
  const hit=(page,name)=>page.getByRole('button',{name,exact:true})
  await viewer.goto(pathToFileURL(path).href)
  await hit(viewer,'Ocean').click()
  await viewer.getByText('Trace the waves.').waitFor()
  await viewer.getByText('Follow the ridge.').waitFor({state:'hidden'})
  await viewer.locator('#screen svg').screenshot({path:'.checks/panels-'+engine.name()+'.png',animations:'disabled'})
  await hit(viewer,'Orbit').press('Enter')
  await viewer.getByText('Look beyond Earth.').waitFor()
  await click('View')
  const popup=p.waitForEvent('popup')
  await click('Presenter view')
  const audience=await popup
  await hit(audience,'Ocean').click()
  await p.locator('#screen').getByText('Trace the waves.').waitFor()
  await click('Orbit')
  await audience.getByText('Look beyond Earth.').waitFor()
  await click('Exit')
  await p.evaluate(()=>{index=2;tab='home';render()})
  await click('Click actions')
  await p.locator('.actionEditor select').selectOption('toggle')
  await click('Apply')
  assert.equal(await p.evaluate(()=>item().trigger.mode),'toggle')
  await p.evaluate(()=>{begin(0);show.showModal()})
  await click('Mountains')
  await p.locator('#screen').getByText('Follow the ridge.').waitFor()
  await click('Mountains')
  await p.locator('#screen').getByText('Follow the ridge.').waitFor({state:'hidden'})
  await p.evaluate(()=>{
   const items=current().items
   items[2].trigger.mode='show'
   items[5].trigger={name:'Hide',keys:[1,2],mode:'hide',conceal:false}
   items[8].trigger={name:'Reset',keys:[],mode:'reset',conceal:false}
   present(0)
  })
  const ridge=p.locator('#screen').getByText('Follow the ridge.')
  await click('Mountains');await ridge.waitFor()
  await click('Hide');await ridge.waitFor({state:'hidden'})
  await click('Mountains');await click('Reset');await ridge.waitFor({state:'hidden'})
  assert.deepEqual(errors,[])
  console.log(engine.name(),'actions passed')
 }finally{await browser.close()}
}
