import {runnerImport} from 'vite'
import {firefox,chromium} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
for(const engine of [chromium,firefox]){
 const browser=await engine.launch()
 try{
  const page=await browser.newPage({locale:'en-US',offline:true,acceptDownloads:true})
  page.setDefaultTimeout(7000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL('dist/Penko-Show.html').href)
  assert.deepEqual(errors,[])
  const {Grid}=(await runnerImport('../penko-calc/src/core/engine.ts')).module
  const {run}=(await runnerImport('../penko-calc/src/core/language.ts')).module
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  await click('Insert');await click('Penko Script')
  const code=page.locator('.scenario textarea')
  const status=page.locator('.scenario [role=status]')
  const preview=async()=>{
   await click('Preview')
   await status.filter({hasText:/./}).waitFor()
   return status.innerText()
  }
  await code.fill('SET B1 = 10\nCHECK A1 < 7')
  assert.match(await preview(),/A1 = 7 .*Line 2 .*#CHECK!/)
  assert.ok(await page.getByRole('button',{name:'Apply',exact:true}).isDisabled())
  for(const id of [1,2,0]){
   await page.getByLabel('Examples',{exact:true}).selectOption(String(id))
   assert.match(await preview(),/21 results/)
  }
  await code.fill('// PRIVATE_SOURCE\n'+await code.inputValue())
  assert.ok(await page.getByRole('button',{name:'Apply',exact:true}).isDisabled())
  assert.match(await preview(),/21 results/)
  await page.locator('#menu').screenshot({path:'.checks/scenario-'+engine.name()+'.png'})
  await click('Apply')
  const live=await page.evaluate(()=>parseDeck(pack(deck)).slides[0].items.at(-1).live)
  for(const [input,result,caption] of live.rows){
   const {results}=run(live.source,new Grid([['A1',input]]))
   assert.equal(result,String(results.get('B1')))
   assert.equal(caption,results.get('C1'))
  }
  await page.evaluate(()=>{deck.slides=[{...layout(3,t),items:[item()]}]})
  const pending=page.waitForEvent('download')
  await page.evaluate(()=>exportPlayer())
  const file='.checks/scenario-'+engine.name()+'.html'
  await (await pending).saveAs(file)
  const {readFileSync}=await import('node:fs')
  assert.doesNotMatch(readFileSync(file,'utf8'),/PRIVATE_SOURCE|scenarioWorker/)
  const viewer=await browser.newPage({offline:true})
  viewer.setDefaultTimeout(4000)
  await viewer.goto(pathToFileURL(file).href)
  for(let i=0;i<5;i++)await viewer.getByRole('button',{name:'+',exact:true}).click()
  await viewer.getByText('135',{exact:true}).waitFor()
  await viewer.getByText('10% group discount').waitFor()
  assert.deepEqual(errors,[])
  console.log(engine.name(),'Calc parity and standalone player passed')
 }finally{await browser.close()}
}
