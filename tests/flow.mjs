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
  const {Grid}=await import('../../penko-calc/src/engine.js')
  const {run}=await import('../../penko-calc/src/language.js')
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  page.on('pageerror',e=>console.log(e.message))
  await page.evaluate(()=>{
   deck={format:'present1',name:'Ticket lab',slides:[{...layout(3,t),bg:'#132f41',items:[
    box('text',55,65,1060,84,'#fff5df','How many tickets?',62,true),
    {...box('text',68,270,405,100,'#ffc886','Group price',52,true),trigger:{mode:'toggle',name:'Explain discount',keys:[10],conceal:true}},
    box('text',68,270,405,100,'#78dec9','Standard price',52,true),
    {...box('text',68,435,405,120,'#fff5df','10 tickets × 20 = 200\nSave 20 at 10 tickets.',28),layerKey:10},
    box('text',68,370,405,50,'#fff5df','Try 10, then tap Group price.',24)
   ]}]}
   render()
  })
  await click('Insert');await click('Visual programming')
  await page.locator('.flowYes select').selectOption('1')
  await page.locator('.flowNo select').selectOption('2')
  await page.locator('.flowBoard strong').first().press('ArrowRight')
  await page.locator('.flowBoard input').first().fill('20')
  await click('Edit code')
  assert.match(await page.locator('.scenario textarea').inputValue(),/LET RATE = 20/)
  await page.locator('#menu').getByRole('button',{name:'Visual programming'}).click()
  await page.locator('.flowBoard').screenshot({path:'.checks/flow-'+engine.name()+'.png'})
  await click('Preview')
  await page.getByText(/21 results ready/).waitFor()
  await click('Apply')
  const data=await page.evaluate(()=>{
   Object.assign(item(),{x:505,y:200,w:630,h:350})
   deck=parseDeck(pack(deck))
   render()
   return pack(deck)
  })
  const {writeFileSync}=await import('node:fs')
  if(engine===chromium)writeFileSync('examples/Ticket-lab.pshow',data)
  assert.equal(JSON.parse(data).slides[0].items.at(-1).flow.positions[0][0],20)
  const download=page.waitForEvent('download')
  await page.evaluate(()=>exportPlayer())
  const path=engine===chromium?'examples/Ticket-lab.html':'.checks/ticket-firefox.html'
  await (await download).saveAs(path)
  const viewer=await browser.newPage({offline:true})
  viewer.setDefaultTimeout(4000)
  await viewer.goto(pathToFileURL(path).href)
  await viewer.getByText('Standard price',{exact:true}).waitFor()
  await viewer.getByText('Group price',{exact:true}).waitFor({state:'hidden'})
  for(let i=0;i<5;i++)await viewer.getByRole('button',{name:'+',exact:true}).click()
  await viewer.getByText('180',{exact:true}).waitFor()
  await viewer.getByText('Group price',{exact:true}).waitFor()
  await viewer.getByText('Standard price',{exact:true}).waitFor({state:'hidden'})
  await viewer.getByRole('button',{name:'Explain discount'}).click()
  await viewer.getByText('Save 20 at 10 tickets.').waitFor()
  await viewer.getByRole('button',{name:'Explain discount'}).click()
  await viewer.getByText('Save 20 at 10 tickets.').waitFor({state:'hidden'})
  await viewer.getByRole('button',{name:'Reset',exact:true}).click()
  await viewer.getByText('Standard price',{exact:true}).waitFor()
  assert.deepEqual(errors,[])
  console.log(engine.name(),'visual programming passed')
 }finally{await browser.close()}
}
