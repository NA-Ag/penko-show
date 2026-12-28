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
  await click('Insert');await click('Function plot')
  for(const kind of ['line','sine','cosine','quadratic']){
   await p.getByLabel('Function',{exact:true}).selectOption(kind)
   await p.getByLabel('a',{exact:true}).fill('0.8')
   assert.ok(await p.locator('.benchPreview polyline').count()>=27)
  }
  await p.locator('#menu').screenshot({path:'.checks/function-'+engine.name()+'.png'})
  await click('Insert as new slide')
  assert.ok(await p.evaluate(()=>parseDeck(pack(deck)).slides[1].items.at(-1).effect==='trace'))
  await p.evaluate(()=>{
   const a=box('image',200,100,500,500,ink,photoAssets[0])
   a.paintLayers=photoAssets.slice(0,3).map((data,i)=>({name:'Paint '+i,locked:false,hidden:i===1,alpha:90,data}))
   add(a)
  })
  await click('Animate');await click('Animate paint layers');await click('Play in sequence')
  assert.deepEqual(await p.evaluate(()=>current().items.slice(-3).map(o=>[o.hidden,o.delay||0])),[[false,0],[true,0],[false,550]])
  for(const lang of ['en','es']){
   const file=await p.evaluate(lang=>{
    es=lang==='es'
    const title=(x,y,w,h,str,size)=>box('text',x,y,w,h,'#fff5db',str,size,true)
    const cover={bg:'#153742',transition:'fade',notes:'',items:[
     title(58,62,900,46,t('FIELD NOTES   /   01','CUADERNO   /   01'),23),
     title(55,208,614,251,t('Where does\nrain go?','¿Adónde va\nla lluvia?'),98),
     box('image',693,112,451,451,ink,photoAssets[2]),
     {...vectorBox([[62,476],[211,465],[325,464],[407,468],[520,482]],false,'#eaa94d',7),effect:'trace',duration:1250}
    ]}
    const next=structuredClone(cover);next.transition='morph';next.speed=1000
    Object.assign(next.items[2],{x:0,y:0,w:675,h:675})
    Object.assign(next.items[1],{x:728,y:153,w:427,h:200,size:67})
    Object.assign(next.items[0],{x:732,y:62,w:436})
    next.items[3]=title(733,410,405,169,t('Follow the water from\na mountain stream\nback to the clouds.','Sigue el agua desde\nun arroyo de montaña\nhasta las nubes.'),32)
    const cycle=diagramPlan('cycle',t('Evaporation\nCondensation\nPrecipitation\nCollection','Evaporación\nCondensación\nPrecipitación\nAcumulación'),'#157167',true)
    const map=diagramPlan('map',t('Water\nRivers\nLakes\nGlaciers\nClouds\nOceans','Agua\nRíos\nLagos\nGlaciares\nNubes\nOcéanos'),'#157167',false)
    map.items[0].path=[[60,0],[0,0]];map.items[0].duration=1400
    const curve=curveSlide('sine',2,1,0,'#157167')
    const name=t('The journey of water','El viaje del agua')
    curve.items.push(box('text',58,50,420,49,ink,t('A model of a wave','Un modelo de onda'),34,true))
    deck=parseDeck(pack({name,format:'present1',slides:[cover,next,cycle,map,curve]}))
    page=0;index=-1;render()
    return pack(deck)
   },lang)
   const {writeFileSync}=await import('node:fs')
   const name='examples/Water-'+lang
   if(engine===chromium)writeFileSync(name+'.pshow',file)
   const saved=p.waitForEvent('download')
   await p.evaluate(()=>exportPlayer())
   const path=engine===chromium?name+'.html':'.checks/water-'+lang+'.html'
   await (await saved).saveAs(path)
   const v=await browser.newPage({offline:true})
   v.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
   await v.goto(pathToFileURL(path).href)
   await v.evaluate(()=>advance(1))
   assert.ok(await v.evaluate(()=>document.querySelector('#screen [data-index="2"]').getAnimations().length>0))
   await v.evaluate(()=>advance(1))
   assert.equal(await v.locator('#screen [data-wire]:visible').count(),0)
   await v.evaluate(()=>advance(1))
   assert.equal(await v.locator('#screen [data-wire]:visible').count(),2)
   await v.evaluate(()=>present(3))
   const moved=await v.evaluate(async()=>{
    const g=document.querySelector('#screen [data-wire]')
    const before=g.getAttribute('transform')+g.querySelector('polyline').getAttribute('points')
    await new Promise(r=>setTimeout(r,400))
    return before!==g.getAttribute('transform')+g.querySelector('polyline').getAttribute('points')
   })
   assert.ok(moved)
   await v.close()
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),'showcase passed')
 }finally{await browser.close()}
}
