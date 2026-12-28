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
  const original=await p.evaluate(()=>{current().items[0].jump=1;return pack(deck)})
  await click('Insert');await click('Slides from data')
  const input=p.locator('.bulkSlides input[type=file]')
  await input.setInputFiles({name:'sample.csv',mimeType:'text/csv',buffer:Buffer.from('City;Country\nOaxaca;Mexico\nLima;Peru')})
  await p.locator('.bulkSlides select').first().selectOption('0')
  await p.locator('.bulkPreview').getByText('Oaxaca',{exact:true}).waitFor()
  await p.getByLabel('Preview row').press('End')
  await p.locator('.bulkPreview').getByText('Lima',{exact:true}).waitFor()
  await click('Replace this slide with generated slides')
  assert.deepEqual(await p.evaluate(()=>parseDeck(pack(deck)).slides.slice(0,2).map(s=>[s.items.find(o=>o.kind==='text').text,s.items[0].jump])),[['Oaxaca',2],['Lima',2]])
  await p.keyboard.press('Control+z')
  assert.equal(await p.evaluate(()=>pack(deck)),original)
  assert.deepEqual(errors,[])
  console.log(engine.name(),'bulk slides passed')
 }finally{await browser.close()}
}
