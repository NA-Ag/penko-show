import {firefox,chromium} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
for(const engine of [chromium,firefox]){
 const browser=await engine.launch()
 try{
  const p=await browser.newPage({locale:'en-US',offline:true,viewport:{width:1366,height:768}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await p.goto(pathToFileURL('dist/Penko-Show.html').href)
  const click=name=>p.getByRole('button',{name,exact:true}).click()
  const field=async(label,v)=>{
   const input=p.getByLabel(label,{exact:true})
   await input.fill(String(v));await input.press('Enter');await input.blur()
  }
  await click('New')
  await click('Shape');await click('Rectangle')
  await field('X',125);await field('Y',180)
  await field('Height',140);await field('Rotation °',30)
  await click('Flip X');await click('Gradient');await click('Soft shadow')
  await field('Outline width',4)
  await click('Copy style')
  await click('Copy')
  await field('X',620)
  await click('Solid fill')
  await click('Paste style')
  assert.equal(await p.locator('#stage linearGradient').count(),2)
  await click('Lock layer')
  await click('Layers')
  assert.ok(await p.getByLabel('Select layer 2').isDisabled())
  await click('Unlock 2')
  await click('Hide 2')
  assert.equal(await p.locator('#stage linearGradient').count(),1)
  await click('View')
  await click('Show rulers')
  await p.getByLabel('Grid spacing').selectOption('50')
  assert.ok(await p.locator('#stage .guides path').count()>2)
  await p.screenshot({path:'.checks/precision-'+engine.name()+'.png'})
  const save=async(label,ext)=>{
   await click('Save')
   const d=p.waitForEvent('download')
   await click(label)
   const path='.checks/precision-'+engine.name()+ext
   await (await d).saveAs(path)
   return path
  }
  const path=await save('Editable deck + notes · .pshow','.pshow')
  const items=JSON.parse(readFileSync(path)).slides[0].items
  assert.equal(items[0].angle,30);assert.ok(items[1].hidden)
  await click('File saved')
  const ppt=await save('PowerPoint · editable, no notes','.pptx')
  await p.setInputFiles('#file',ppt)
  await click('Open copy')
  await p.waitForSelector('#stage linearGradient',{state:'attached'})
  assert.equal(await p.locator('#stage [data-index]').count(),1)
  await click('Layers')
  await p.locator('.layerLine button').last().click()
  assert.equal(await p.getByLabel('Rotation °').inputValue(),'30')
  assert.equal(await p.getByRole('button',{name:'Flip X'}).getAttribute('aria-pressed'),'true')
  assert.deepEqual(errors,[])
  console.log(engine.name(),'precision passed')
 }finally{await browser.close()}
}
