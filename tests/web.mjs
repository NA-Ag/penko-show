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
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  page.on('pageerror',e=>console.error(e.message))
  for(const type of ['quiz','flip','lab']){
   await click('Insert');await click('Live activities')
   await page.getByLabel('Activity',{exact:true}).selectOption(type)
   await click('Apply')
   await page.evaluate(()=>{
    current().items=[item()];current().notes='PRIVATE_NOTE'
    current().items.push({...box('text',0,0,100,100,ink,'HIDDEN_OBJECT'),hidden:true})
    if(item()?.kind==='live')checkActivity(item().live)
    if(current().items[0].live.type!=='lab')insert(layout(3,t))
   })
  }
  await page.evaluate(()=>{
   current().items[0].live.title='</script><script>window.injected=true</script>'
   deck.slides=deck.slides.slice(0,3)
   deck.slides.push({...layout(3,t),items:[modelObject('cube')]})
   deck=parseDeck(pack(deck))
  })
  const pending=page.waitForEvent('download')
  await click('Save')
  await click('Interactive web page · no notes · .html')
  const file='.checks/player-'+engine.name()+'.html'
  await (await pending).saveAs(file)
  const {readFileSync}=await import('node:fs')
  assert.doesNotMatch(readFileSync(file,'utf8'),/PRIVATE_NOTE|HIDDEN_OBJECT|indexedDB\.open/)
  const viewer=await browser.newPage({offline:true})
  viewer.setDefaultTimeout(4000)
  viewer.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  viewer.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await viewer.goto(pathToFileURL(file).href)
  const hit=name=>viewer.getByRole('button',{name,exact:true}).click()
  await hit('9');await viewer.getByText('Try again').waitFor()
  await hit('11');await viewer.getByText('Correct!').waitFor()
  await hit('Next');await hit('Reveal answer');await viewer.getByText('Lima').waitFor()
  await hit('Next');await hit('+');await viewer.getByText('100',{exact:true}).waitFor()
  assert.equal(await viewer.evaluate(()=>window.injected),undefined)
  await hit('Previous');await viewer.getByText('Lima').waitFor()
  await hit('Next');await hit('Next')
  await viewer.locator('[data-model]').press('ArrowRight')
  await hit('Next');await hit('Play again')
  await viewer.getByText('Choose an answer').waitFor()
  await page.evaluate(data=>{deck=parseDeck(data);page=0;render()},readFileSync('examples/Cube-lab.pshow','utf8'))
  const demo=page.waitForEvent('download')
  await page.evaluate(()=>exportPlayer())
  const path=engine.name()==='chromium'?'examples/Cube-lab.html':'.checks/cube-firefox.html'
  await (await demo).saveAs(path)
  await viewer.goto(pathToFileURL(path).href)
  await viewer.locator('#screen svg').screenshot({path:'.checks/lab-'+engine.name()+'.png',animations:'disabled'})
  await hit('6')
  await viewer.getByText('Correct!').waitFor()
  assert.deepEqual(errors,[])
  console.log(engine.name(),'web player passed')
 }finally{await browser.close()}
}
