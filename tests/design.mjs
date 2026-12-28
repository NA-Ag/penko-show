import {firefox,chromium} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
for(const engine of [chromium,firefox]){
 const browser=await engine.launch()
 try{
  const p=await browser.newPage({locale:'en-US',offline:true,acceptDownloads:true,viewport:{width:1366,height:768}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await p.goto(pathToFileURL('dist/Penko-Show.html').href)
  const click=name=>p.getByRole('button',{name,exact:true}).click()
  const download=async(label,extension)=>{
   const path='.checks/design-'+engine.name()+extension
   const file=p.waitForEvent('download')
   await click(label)
   await (await file).saveAs(path)
   return path
  }
  await click('Templates')
  await click('Full presentation templates')
  await p.screenshot({path:'.checks/starters-'+engine.name()+'.png'})
  await click('Quarterly review')
  assert.equal(await p.locator('#rail button[aria-label]').count(),5)
  await click('Layout')
  await click('Themes')
  await click('Lagoon')
  await p.selectOption('.design select','Georgia')
  const theme=await download('Save theme','.pshowtheme')
  await click('Sunset')
  await p.setInputFiles('.design input[type=file]',theme)
  await p.waitForFunction(()=>document.querySelector('.colors input').value==='#102e38')
  await click('Apply to all slides')
  assert.equal(await p.locator('#stage text').first().getAttribute('font-family'),'Georgia')
  await click('Slide master')
  await p.getByLabel('Footer',{exact:true}).fill('Studio')
  await p.getByLabel('Accent line').check()
  await click('Apply master')
  assert.equal(await p.locator('#stage [data-master]').count(),0)
  await click('Slide 2')
  assert.ok((await p.textContent('#stage')).includes('Studio'))
  await p.getByLabel('Transition',{exact:true}).selectOption('wipe')
  await click('Use on every slide')
  await click('Preview transition')
  await p.locator('#stage svg').evaluate(async svg=>Promise.all(svg.getAnimations().map(a=>a.finished)))
  await p.setInputFiles('#photo',{name:'art.png',mimeType:'image/png',buffer:await p.locator('#stage').screenshot()})
  await click('Crop and effects')
  await p.selectOption('.design select','1')
  await p.getByLabel('Oval mask').check()
  await p.getByLabel('Saturation').fill('0')
  await p.screenshot({path:'.checks/crop-'+engine.name()+'.png'})
  const pixels=await p.locator('.design canvas').evaluate(c=>{
   const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   const tones=new Set()
   let colored=0
   for(let i=0;i<data.length;i+=4)if(data[i+3]===255){
    tones.add(data[i])
    if(Math.abs(data[i]-data[i+1])>2||Math.abs(data[i]-data[i+2])>2)colored++
   }
   return [data[3],tones.size,colored]
  })
  assert.equal(pixels[0],0)
  assert.ok(pixels[1]>3)
  assert.equal(pixels[2],0)
  await click('Apply image edits')
  const image=p.locator('#stage image')
  assert.equal(await image.getAttribute('width'),await image.getAttribute('height'))
  await click('Move to master')
  await p.locator('#menu').getByText('Move to master',{exact:true}).click()
  await click('Slide 3')
  assert.equal(await p.locator('#stage [data-master] image').count(),1)
  await click('Save')
  const file=await download('Editable deck + notes · .pshow','.pshow')
  await click('File saved')
  await click('New')
  await p.setInputFiles('#file',file)
  await p.waitForSelector('#rail button:nth-child(5)')
  await click('Slide 4')
  assert.equal(await p.locator('#stage [data-master] image').count(),1)
  await click('Save')
  await download('PowerPoint · editable, no notes','.pptx')
  await click('Present')
  assert.ok((await p.textContent('#screen')).includes('Studio'))
  assert.deepEqual(errors,[])
  console.log(engine.name(),'design passed')
 }finally{await browser.close()}
}
