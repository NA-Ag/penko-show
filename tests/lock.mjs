import {chromium,firefox} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const password='correct horse battery'
for(const engine of [chromium,firefox]){
 const browser=await engine.launch()
 try{
  const p=await browser.newPage({locale:'en-US',offline:true,viewport:{width:1366,height:768}}),errors=[]
  p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL('dist/Penko-Show.html').href)
  const click=name=>p.getByRole('button',{name,exact:true}).click()
  await p.evaluate(()=>{current().notes='Secret note';render()})
  await p.click('#tool-library');await click('Private workspace');await click('Start private workspace')
  await p.getByLabel('Workspace password').fill(password);await p.getByLabel('Repeat password').fill(password)
  await click('Encrypt this document');await p.locator('.privatePanel').waitFor({state:'detached'})
  const locked=async()=>{
   assert.ok(await p.locator('.privatePanel.curtain[open]').isVisible())
   assert.ok(await p.evaluate(()=>document.querySelector('.privatePanel').matches(':modal')))
   assert.equal(await p.locator('#stage,#rail,#notes,#menu,#show,#paper').count(),0)
   assert.ok(!(await p.evaluate(()=>document.body.textContent+Array.from(document.querySelectorAll('textarea,input'),el=>el.value))).includes('Secret note'))
  }
  // Lock from the editor, with a dialog open and while presenting.
  for(const before of [()=>{},()=>designCoach(),()=>start(0)]){
   await p.evaluate(before)
   await p.evaluate(()=>document.querySelector('.privateBadge').click())
   await p.getByText('Recovery saved').waitFor()
   const state=await p.evaluate(()=>pack(deck))
   for(let i=0;i<12;i++){await p.keyboard.press('Escape');await locked()}
   await p.evaluate(()=>document.querySelector('.privatePanel').close());await p.waitForTimeout(60);await locked()
   // Shortcuts do not reach the hidden presentation.
   await p.evaluate(()=>document.activeElement.blur())
   for(const key of ['Control+z','Control+a','Delete','ArrowRight','Control+s'])await p.keyboard.press(key)
   await locked()
   await p.getByLabel('Workspace password').fill('wrong password');await click('Unlock workspace')
   await p.getByRole('alert').waitFor();await locked()
   assert.equal(await p.evaluate(()=>pack(deck)),state)
   await p.getByLabel('Workspace password').fill(password);await click('Unlock workspace')
   await p.locator('#stage svg').waitFor()
   assert.equal(await p.inputValue('#notes'),'Secret note')
   assert.equal(await p.locator('dialog[open]').count(),0)
  }
  await click('Text');await p.fill('#props textarea','After unlocking')
  assert.equal(await p.evaluate(()=>item().text),'After unlocking')
  assert.deepEqual(errors,[])
  console.log(engine.name(),'lock passed')
 }finally{await browser.close()}
}
