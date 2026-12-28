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
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  page.on('pageerror',e=>console.error(e.message))
  await page.evaluate(()=>assetGallery(8))
  await page.locator('#menu').screenshot({path:'.checks/learn-'+engine.name()+'.png'})
  assert.equal(await page.locator('.artGrid canvas').count(),24)
  await page.evaluate(()=>{
   const sheet=make(document.body,'div')
   sheet.id='contact'
   sheet.style.cssText='background:#faf6ed;position:absolute;top:0;left:0;width:1000px;display:grid;grid-template-columns:repeat(8,1fr);z-index:9999'
   menu.close()
   drawingSets.forEach((group,i)=>group[2].forEach((_,id)=>{
    const c=drawResource(i,id,'#dc6339',false,i===2?400:180)
    c.style.width=i===2?'250px':'125px';if(i===2)c.style.gridColumn='span 2'
    sheet.append(c)
   }))
  })
  await page.locator('#contact').screenshot({path:'.checks/contact-'+engine.name()+'.png'})
  await page.evaluate(()=>{document.querySelector('#contact').remove();assetGallery(8)})
  await click('DNA helix')
  assert.equal(await page.evaluate(()=>item().kind),'image')
  await page.evaluate(()=>assetGallery(9))
  await click('Rosette')
  await page.evaluate(()=>assetGallery(10))
  await click('Tide')
  const first=await page.evaluate(()=>current().items[0].text.slice(-500))
  await page.evaluate(()=>assetGallery(10))
  await page.getByLabel('Dark palette').check()
  await click('Aurora')
  assert.ok(await page.evaluate(()=>{const a=parseDeck(pack(deck)).slides[0].items;return a[0].locked&&a[0].w===1200&&a.filter(o=>o.penkoBackdrop).length===1}))
  await page.keyboard.press('Control+z')
  assert.equal(await page.evaluate(()=>current().items[0].text.slice(-500)),first)
  await page.evaluate(()=>assetGallery(10))
  await click('Remove background')
  assert.ok(await page.evaluate(()=>!current().items.some(o=>o.penkoBackdrop)))
  for(const name of ['Fractions','Place value','Abacus']){
   await page.evaluate(()=>assetGallery(8))
   await click(name);await click('Edit diagram')
   const control=page.locator('#menu input[type=range]')
   await control.first().fill('7')
   if(name==='Fractions')await control.last().fill('4')
   await click('Apply')
   assert.equal(await page.evaluate(()=>parseDeck(pack(deck)).slides[0].items.at(-1).lessonDrawing.value),name==='Fractions'?4:7)
  }
  await page.evaluate(()=>{es=true;assetGallery(6)})
  await page.locator('#menu input[multiple]').setInputFiles('examples/Photography.penkoassets')
  await page.waitForFunction(()=>personalMedia.length===19)
  await page.locator('#menu input[type=search]').fill('watkins yosemite')
  assert.ok(await page.locator('.artGrid button').count()>2)
  await page.locator('#menu input[type=search]').fill('atómico')
  await click('Modelo atómico')
  assert.deepEqual(errors,[])
  console.log(engine.name(),'catalogue passed')
 }finally{await browser.close()}
}
