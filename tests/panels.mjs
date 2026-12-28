import {chromium,firefox} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
for(const engine of [chromium,firefox]){
 const browser=await engine.launch()
 try{
  // Reads the size, place and contents of a panel in every frame after an action.
  const sample=(p,action,panel)=>p.evaluate(([action,panel])=>new Promise(resolve=>{
   const rows=[],start=performance.now(),el=document.querySelector(panel)
   document.querySelector(action).click()
   const step=()=>{
    const r=el.getBoundingClientRect()
    rows.push({x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),o:Number(getComputedStyle(el).opacity),children:el.querySelectorAll('button').length,shown:getComputedStyle(el).display!=='none'})
    if(performance.now()-start<520)requestAnimationFrame(step);else resolve(rows)
   }
   requestAnimationFrame(step)
  }),[action,panel])
  for(const [width,height,panel,close,open] of [
   [1366,768,'#panel','#tool-collapse','#tool-collapse'],[1366,768,'#rail','#tool-slideList','#tool-slideList'],
   [900,700,'#panel','#tool-home','#tool-home'],[390,780,'#panel','#tool-home','#tool-home'],[390,780,'#files','#drawer','#drawer']
  ]){
   const p=await browser.newPage({locale:'en-US',viewport:{width,height}})
   await p.goto(pathToFileURL('dist/Penko-Show.html').href)
   if(!await p.locator(panel).isVisible()){await p.click(open);await p.waitForTimeout(450)}
   const name=engine.name()+' '+width+' '+panel
   const closing=await sample(p,close,panel),opening=await sample(p,open,panel)
   for(const rows of [closing,opening]){
    const between=rows.filter(r=>r.o>.05&&r.o<.95)
    assert.ok(between.length>=4,name+' '+JSON.stringify(rows))
    assert.ok(between.every(r=>r.children>0&&r.shown),name+' keeps its contents')
   }
   assert.equal(closing.at(-1).shown,false,name);assert.equal(opening.at(-1).o,1,name);assert.ok(opening.at(-1).shown,name)
   await p.close()
  }
  const p=await browser.newPage({locale:'en-US',reducedMotion:'reduce',viewport:{width:1366,height:768}})
  await p.goto(pathToFileURL('dist/Penko-Show.html').href)
  await p.click('#tool-collapse');assert.equal(await p.locator('#panel').boundingBox(),null)
  await p.click('#tool-library');assert.equal(await p.evaluate(()=>document.getAnimations().length),0)
  await p.keyboard.press('Escape');await p.click('#tool-insert');await p.getByRole('button',{name:'Visual programming',exact:true}).click()
  assert.ok(await p.locator('.flowBoard path').evaluateAll(list=>list.length===3&&list.every(el=>el.getTotalLength()>20)),'wires join the nodes')
  console.log(engine.name(),'panels passed')
 }finally{await browser.close()}
}
