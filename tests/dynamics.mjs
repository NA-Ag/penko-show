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
  await p.evaluate(()=>{deck={format:'present1',name:'Bounce lab',slides:[layout(3,t)]};index=-1;page=0;render()})
  await click('Insert');await click('Physics lab')
  const play=(page,name)=>page.getByRole('button',{name,exact:true})
  await play(p.locator('#menu'),'Play').click()
  await click('Pause')
  await click('Apply')
  await p.evaluate(()=>{
   Object.assign(item(),{x:90,y:105,w:1020,h:550})
   add({...box('text',85,22,780,72,'#17384a','Bounce lab',48,true)})
  })
  await click('Animate or link');await click('Keyframes')
  await p.getByLabel('Turn (°)',{exact:true}).fill('4')
  await click('Add keyframe')
  await p.getByLabel('Turn (°)',{exact:true}).fill('0')
  await p.getByLabel('X',{exact:true}).fill('65')
  await click('Apply')
  assert.equal(await p.evaluate(()=>parseDeck(pack(deck)).slides[0].items[1].frames.length),2)
  await p.evaluate(()=>{deck=parseDeck(pack(bounceLab(t)));index=-1;render()})
  const {writeFileSync}=await import('node:fs')
  if(engine===chromium)writeFileSync('examples/Bounce-lab.pshow',await p.evaluate(()=>pack(parseDeck(pack(deck)))))
  const file=p.waitForEvent('download')
  await p.evaluate(()=>exportPlayer())
  const path=engine===chromium?'examples/Bounce-lab.html':'.checks/dynamics-firefox.html'
  await (await file).saveAs(path)
  const v=await browser.newPage({offline:true})
  v.setDefaultTimeout(4500)
  v.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await v.goto(pathToFileURL(path).href)
  assert.equal(await v.locator('[data-index="0"]').evaluate(g=>g.getAnimations()[0].effect.getKeyframes().length),3)
  const first=v.locator('[data-action="0"]')
  const pos=await first.getAttribute('transform')
  await play(v,'Play').click()
  await v.waitForFunction(p=>document.querySelector('[data-action="0"]').getAttribute('transform')!==p,pos)
  await play(v,'Pause').click()
  await play(v,'Reset').click()
  await play(v,'Throw ball 1').press('Enter')
  await play(v,'Pause').click()
  await v.locator('#screen svg').screenshot({path:'.checks/dynamics-'+engine.name()+'.png'})
  assert.deepEqual(errors,[])
  console.log(engine.name(),'dynamics passed')
 }finally{await browser.close()}
}
