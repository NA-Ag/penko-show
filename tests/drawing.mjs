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
  await click('Insert')
  await click('Vector shapes')
  assert.equal(await p.locator('.shapeGrid button').count(),16)
  await p.screenshot({path:'.checks/shapes-'+engine.name()+'.png'})
  await click('Star')
  await click('Edit points')
  const pt=await p.locator('.drawPad [data-point]').first().boundingBox()
  await p.mouse.move(pt.x+pt.width/2,pt.y+pt.height/2)
  await p.mouse.down()
  await p.mouse.move(pt.x+20,pt.y-45,{steps:6})
  await p.mouse.up()
  await click('Apply drawing')
  assert.equal(await p.locator('#stage polygon').count(),1)
  await click('Insert')
  await click('Draw')
  const pad=await p.locator('.drawPad').boundingBox()
  await p.mouse.move(pad.x+60,pad.y+60)
  await p.mouse.down()
  await p.mouse.move(pad.x+90,pad.y+200,{steps:12})
  await p.mouse.move(pad.x+200,pad.y+50,{steps:12})
  await p.mouse.up()
  assert.ok(await p.locator('.drawPad [data-point]').count()>10)
  await click('Apply drawing')
  await click('Save')
  const file=p.waitForEvent('download')
  await click('PowerPoint · editable, no notes')
  const path='.checks/drawing-'+engine.name()+'.pptx'
  await (await file).saveAs(path)
  await p.setInputFiles('#file',path)
  await click('Open copy')
  assert.equal(await p.locator('#stage polygon').count(),1)
  assert.equal(await p.locator('#stage polyline').count(),1)
  assert.deepEqual(errors,[])
  console.log(engine.name(),'drawing passed')
 }finally{await browser.close()}
}
