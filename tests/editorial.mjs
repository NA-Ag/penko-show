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
    div.style.cssText='position:fixed;inset:0 auto auto 0;width:1800px;background:#ddd;display:grid;grid-template-columns:repeat(6,1fr);gap:4px;z-index:9999'
    for(const c of editorial(t))for(const s of collectionDeck(c).slides){
     const svg=scene(s);svg.style.overflow='hidden';div.append(svg)
    }
    return div
   })
   await p.setViewportSize({width:1840,height:1060})
   await sheet.asElement().screenshot({path:'.checks/editorial.png'})
   await sheet.evaluate(el=>el.remove())
   await p.setViewportSize({width:1366,height:768})
  }
  await click('Templates')
  await click('Browse all  →')
  await click('Drift · Field journal')
  await click('Start with all 6 slides')
  if(await p.getByRole('button',{name:'Replace presentation'}).isVisible())await click('Replace presentation')
  await p.evaluate(()=>{index=0;render()})
  const chooser=p.waitForEvent('filechooser')
  await click('Replace photo')
  await (await chooser).setFiles('src/photos/photo-4.jpg')
  await click('Apply image edits')
  assert.ok(await p.evaluate(()=>current().items[0].text.startsWith('data:image/png')&&current().items[0].w===675))
  await p.keyboard.press('Control+z')
  assert.ok(await p.evaluate(()=>current().items[0].text===photoAssets[0]))
  if(engine===chromium){
   for(const lang of ['en','es']){
    const data=await p.evaluate(lang=>{
     es=lang==='es'
     const slides=editorial(t).flatMap((c,i)=>{
      const d=collectionDeck(c)
      d.slides[0].pin={title:c.name,x:(i%4)*285,y:Math.floor(i/4)*215}
      return d.slides
     })
     deck=parseDeck(pack({name:t('Design collections','Colecciones de diseño'),format:'present1',slides,openMap:true}))
     return pack(deck)
    },lang)
    const {writeFileSync}=await import('node:fs')
    const name='examples/Editorial-'+lang
    writeFileSync(name+'.pshow',data)
    const file=p.waitForEvent('download')
    await p.evaluate(()=>exportPlayer())
    await (await file).saveAs(name+'.html')
    const v=await browser.newPage({offline:true})
    v.setDefaultTimeout(4500)
    await v.goto(pathToFileURL(name+'.html').href)
    assert.equal(await v.locator('[data-pin]').count(),3)
    await v.locator('[data-pin="12"]').click()
    await v.locator('#screen').getByText('Cala').waitFor()
    await v.close()
   }
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),'editorial passed')
 }finally{await browser.close()}
}
