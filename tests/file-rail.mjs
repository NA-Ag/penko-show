import {pathToFileURL} from 'node:url'
import {chromium,firefox} from '../../penko-writer/node_modules/playwright/index.mjs'
import assert from 'node:assert/strict'
for(const engine of [chromium,firefox]){
 const browser=await engine.launch()
 try{
  const page=await browser.newPage({offline:true,locale:'en-US',viewport:{width:1366,height:800}})
  page.setDefaultTimeout(4500)
  await page.goto(pathToFileURL('dist/Penko-Show.html').href)
  await page.hover('#tool-new')
  assert.equal(await page.locator('#tool-new').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(243, 244, 246)')
  for(const id of ['#tool-files','#tool-library']){
   await page.click(id)
   await page.waitForSelector(id+'[aria-expanded=true]')
   assert.equal(await page.locator('#files [aria-expanded=true]').count(),1)
   assert.match(await page.locator(id).evaluate(n=>getComputedStyle(n).boxShadow),/-4px/)
   await page.keyboard.press('Escape')
   await page.waitForSelector(id+'[aria-expanded=false]')
  }
  console.log(engine.name(),'file rail passed')
 }finally{await browser.close()}
}
