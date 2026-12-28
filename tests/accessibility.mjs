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
  await p.evaluate(()=>{current().items=[box('rect',10,10,60,60,'#223344'),box('text',100,100,300,70,'#000000','Hello')];current().items[0].alt='Test';render()})
  await click('Review')
  await click('Accessibility')
  await p.locator('#menu input').fill('Green "box" & label')
  await click('Save descriptions')
  await click('Cancel')
  assert.equal(await p.evaluate(async()=>{
   const blob=await powerpoint([current()],true)
   return (await importPowerPoint(new File([blob],'alt.pptx'))).data.slides[0].items[0].alt
  }),'Green "box" & label')
  await click('Review files')
  await p.getByLabel('Suggested wording').fill('Revised')
  await p.getByLabel('Comment',{exact:true}).fill('Check this wording')
  const review=p.waitForEvent('download')
  await click('↓ .pshowreview')
  const path='.checks/review-'+engine.name()+'.pshowreview'
  await (await review).saveAs(path)
  const openReview=async()=>{
   await p.getByLabel('Open review').setInputFiles(path)
   await p.getByText('Check this wording').waitFor()
  }
  await openReview()
  await p.locator('#menu input[type=checkbox]').check()
  await click('Apply selected')
  assert.equal(await p.evaluate(()=>current().items[1].text),'Revised')
  await click('Review files')
  await openReview()
  assert.equal(await p.locator('#menu input[type=checkbox]').count(),0)
  await click('Cancel')
  await p.keyboard.press('Control+z')
  await click('Save')
  await p.selectOption('#htmlLanguage','pt')
  const save=p.waitForEvent('download')
  await click('Interactive web page · no notes · .html')
  const file='.checks/control-'+engine.name()+'.html'
  await (await save).saveAs(file)
  const player=await browser.newPage({offline:true})
  await player.goto(pathToFileURL(file).href)
  assert.equal(await player.locator('html').getAttribute('lang'),'pt')
  assert.equal(await player.locator('#restart').textContent(),'Repetir')
  assert.ok((await player.locator('#slides').textContent()).includes('Hello'))
  if(engine===chromium){
   await p.evaluate(()=>{
    const grid=document.createElement('div')
    document.body.replaceChildren(grid)
    grid.style.cssText='position:fixed;inset:0;display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:6px;background:#ddd;height:max-content'
    for(const c of briefs(t))for(const s of collectionDeck(c).slides){
     const svg=scene(s);svg.style.cssText='width:100%;height:auto';grid.append(svg)
    }
   })
   await p.locator('body>div').screenshot({path:'.checks/briefs.png'})
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),'accessibility passed')
 }finally{await browser.close()}
}
