import {firefox,chromium} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
for(const engine of [chromium,firefox]){
 const browser=await engine.launch()
 try{
  const page=await browser.newPage({locale:'en-US',offline:true})
  page.setDefaultTimeout(6000)
  await page.goto(pathToFileURL('dist/Penko-Show.html').href)
  for(const suffix of ['-notes','-resaved','-public','']){
   await page.setInputFiles('#file','.checks/'+engine.name()+suffix+'.pptx')
   await page.waitForSelector('#menu p')
   console.log(engine.name(),suffix,await page.innerText('#menu p'))
   await page.getByText('Open copy',{exact:true}).click()
   await page.waitForSelector('#menu',{state:'hidden'})
   assert.equal(await page.locator('#rail button[aria-label]').count(),3)
   assert.equal(await page.locator('#stage image').count(),1)
   assert.equal(await page.inputValue('#notes'),['-notes','-resaved'].includes(suffix)?'Speaker only & <test>\nSegunda línea':'')
   if(suffix){
    assert.equal(await page.locator('#stage path').count(),3)
    assert.ok((await page.locator('#stage text').allTextContents()).includes(suffix==='-resaved'?'Edited in Impress':'Local test'))
   }else assert.equal(await page.locator('#stage text').count(),0)
  }
  await page.fill('#notes','Still here')
  await page.setInputFiles('#file',{name:'broken.pptx',mimeType:'application/zip',buffer:Buffer.from('broken')})
  await page.waitForSelector('#menuTitle:has-text("Could not complete")')
  assert.equal(await page.inputValue('#notes'),'Still here')
 }finally{await browser.close()}
}
