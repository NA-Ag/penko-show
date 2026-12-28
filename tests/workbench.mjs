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
  const modalClick=name=>p.locator('#menu').getByRole('button',{name,exact:true}).click()
  await click('Insert');await click('Connected diagrams')
  for(const type of ['map','cycle','dates','process','org']){
   await p.getByLabel('Diagram type').selectOption(type)
   assert.ok(await p.locator('.benchPreview [data-wire]').count()>0)
  }
  await p.getByLabel('Reveal one at a time').check()
  await p.locator('#menu').screenshot({path:'.checks/graph-'+engine.name()+'.png'})
  await modalClick('Insert as new slide')
  assert.equal(await p.evaluate(()=>parseDeck(pack(deck)).slides[1].items.length),7)
  await p.evaluate(()=>{begin(1);show.showModal()})
  assert.equal(await p.locator('#screen [data-wire]:visible').count(),0)
  await p.evaluate(()=>advance(1))
  assert.equal(await p.locator('#screen [data-wire]:visible').count(),1)
  await p.evaluate(()=>show.close())
  await p.evaluate(()=>{tab='insert';render()})
  await click('Connect objects')
  await p.getByLabel('From',{exact:true}).selectOption('2')
  await p.getByLabel('To',{exact:true}).selectOption('5')
  await modalClick('Connect or update');await modalClick('Apply')
  assert.equal(await p.evaluate(()=>current().items[5].incoming.length),2)
  assert.ok(await p.evaluate(()=>{
   const s=structuredClone(current())
   const before=JSON.stringify(connectorParts(s));s.items[0].x+=90
   if(before===JSON.stringify(connectorParts(s)))return false
   s.items.shift();pruneActions(s)
   return !s.items[0].incoming.length
  }))
  assert.ok(await p.evaluate(async()=>{const s=flattened(composed(current()));return s.items.filter(a=>a.kind==='vector').length===8&&(await powerpoint([s],true)).size>1000}))
  await click('Animate');await click('Animation timeline')
  await p.getByLabel('Transition',{exact:true}).selectOption('morph')
  await p.getByLabel('Entrance',{exact:true}).selectOption('trace')
  await p.getByLabel('Delay (ms)',{exact:true}).fill('240')
  await p.getByLabel('Delay (ms)',{exact:true}).press('Tab')
  await modalClick('Preview group')
  await p.locator('#menu').screenshot({path:'.checks/tracks-'+engine.name()+'.png'})
  await modalClick('Apply')
  assert.deepEqual(await p.evaluate(()=>{const s=parseDeck(pack(deck)).slides[1];return [s.transition,s.items[0].effect,s.items[0].delay]}),['morph','trace',240])
  assert.ok(await p.evaluate(()=>{
   const a=structuredClone(current()),b=structuredClone(a)
   b.items[0].x-=150;delete b.items[0].effect;delete b.items[0].delay
   const svg=scene(b);document.body.append(svg);animateSlide(svg,b,a)
   const active=svg.querySelector('[data-index]').getAnimations().length;svg.remove();return active
  }))
  await p.evaluate(()=>{
   const s=current();s.items=[box('text',30,60,450,80,'#fafafa','Polar light',52),box('image',590,25,580,580,ink,photoAssets[0])]
   s.bg='#ffffff';index=-1;tab='layout';render()
  })
  await click('Design assistant')
  await p.locator('.inkChoice').first().waitFor()
  await modalClick('Improve contrast')
  await modalClick('Text right')
  await p.locator('#menu').screenshot({path:'.checks/coach-'+engine.name()+'.png'})
  await modalClick('Apply')
  assert.ok(await p.evaluate(()=>current().items[0].x===630&&current().items[0].color==='#000000'))
  assert.ok(await p.evaluate(()=>{
   const c=paintSurface(12,12),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,12,12)
   g.fillStyle='#000';g.fillRect(2,2,8,8);g.fillStyle='#fff';g.fillRect(4,4,4,4)
   removeEdgeColour(g,10);return !g.getImageData(0,0,1,1).data[3]&&g.getImageData(5,5,1,1).data[3]===255
  }))
  await p.setViewportSize({width:390,height:844})
  for(const fn of ['diagramStudio','timingStudio','designCoach']){
   await p.evaluate(fn=>{es=true;window[fn]()},fn)
   assert.ok(await p.locator('#menu').evaluate(m=>m.scrollWidth<=m.clientWidth),fn)
   await p.keyboard.press('Escape')
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),'workbench passed')
 }finally{await browser.close()}
}
