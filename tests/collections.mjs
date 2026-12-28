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
  if(engine===chromium){
   const sheet=await p.evaluateHandle(()=>{
    const div=make(document.body,'div')
    div.style.cssText='position:fixed;inset:0 auto auto 0;width:1200px;background:#ddd;display:grid;grid-template-columns:repeat(6,1fr);gap:4px;z-index:9999'
    for(const c of collections(t))for(const s of collectionDeck(c).slides){
     const svg=scene(s);svg.style.overflow='hidden';div.append(svg)
    }
    return div
   })
   await p.setViewportSize({width:1366,height:1060})
   await sheet.asElement().screenshot({path:'.checks/pages.png'})
   await sheet.evaluate(el=>el.remove())
   await p.setViewportSize({width:1366,height:768})
  }
  await click('Templates')
  await p.screenshot({path:'.checks/choices-'+engine.name()+'.png'})
  await click('Browse all  →')
  await p.locator('#menu').screenshot({path:'.checks/designs-'+engine.name()+'.png'})
  assert.equal(await p.locator('.editionGrid button').count(),15)
  await click('Portico · Architecture')
  await click('Riviera')
  await p.locator('#menu').screenshot({path:'.checks/palette-'+engine.name()+'.png'})
  await click('Comparison')
  await click('Add selected slide')
  assert.equal(await p.locator('#rail button[aria-label]').count(),4)
  assert.equal(await p.evaluate(()=>current().items[0].color),'#112c48')
  await p.keyboard.press('Control+z')
  await click('Layout');await click('Design collections')
  await click('Signal · Sonic lab')
  await click('Start with all 6 slides')
  if(await p.getByRole('button',{name:'Replace presentation'}).isVisible())await click('Replace presentation')
  await p.waitForFunction(()=>document.querySelectorAll('#rail button[aria-label]').length===6)
  if(!await p.getByRole('button',{name:'Themes',exact:true}).isVisible())await click('Layout')
  await click('Themes')
  await click('Citron')
  await click('Apply to all slides')
  assert.equal(await p.evaluate(()=>deck.theme.font),'Georgia')
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(()=>{es=true;render();collectionGallery()})
  await p.locator('#menu').screenshot({path:'.checks/editions-phone-'+engine.name()+'.png'})
  assert.equal(await p.locator('#menu').evaluate(el=>el.scrollWidth<=el.clientWidth),true)
  await click('Citron · Diario botánico')
  await click('Añadir diapositiva elegida')
  assert.equal(await p.evaluate(()=>deck.slides.length),7)
  if(engine===chromium){
   for(const lang of ['en','es']){
    const data=await p.evaluate(lang=>{
     es=lang==='es'
     const slides=collections(t).flatMap((c,i)=>{
      const d=collectionDeck(c)
      d.slides[0].pin={title:c.name,x:(i%4)*285,y:Math.floor(i/4)*215}
      return d.slides
     })
     deck=parseDeck(pack({name:t('Design collections','Colecciones de diseño'),format:'present1',slides,openMap:true}))
     return pack(deck)
    },lang)
    const {writeFileSync}=await import('node:fs')
    const name='examples/Design-collections-'+lang
    writeFileSync(name+'.pshow',data)
    const file=p.waitForEvent('download')
    await p.evaluate(()=>exportPlayer())
    await (await file).saveAs(name+'.html')
    const v=await browser.newPage({offline:true})
    v.setDefaultTimeout(4500)
    await v.goto(pathToFileURL(name+'.html').href)
    assert.equal(await v.locator('[data-pin]').count(),8)
    await v.locator('[data-pin="36"]').click()
    await v.locator('#screen').getByText(lang==='es'?'Resumen':'Year in').waitFor()
    await v.close()
   }
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),'collections passed')
 }finally{await browser.close()}
}
