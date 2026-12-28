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
  const check=await p.evaluate(async()=>{
   deck.slides[0].notes='Not in handout'
   const blob=await writerHandout(false)
   const file=new File([blob],'test.penko')
   const outline=await writerOutline(file)
   const read=await archive(new Uint8Array(await file.arrayBuffer()))
   const html=dec.decode(await read('content.html',false,true))
   return [outline.length,html.includes('Not in handout'),html.includes('media/slide-1.png')]
  })
  assert.deepEqual(check,[3,false,true])
  const data=await p.evaluate(async()=>calcRows([{name:'Budget',cells:[['A1','Month'],['B1','Amount'],['A2','May'],['B2','5'],['A3','June'],['B3','=B2*2']]}],0,'A1:B3'))
  assert.equal(data[2][1],'10')
  await click('Insert');await click('From Writer or Calc')
  await p.locator('#menu input[type=file]').setInputFiles({name:'Budget.pcalc',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'calc1',sheets:[{name:'Sales',cells:[['A1','Month'],['B1','Units'],['A2','June'],['B2','3'],['A3','July'],['B3','7'],['A4','August'],['B4','=B3+1']]}]}))})
  await p.getByLabel('Insert as',{exact:true}).selectOption('chart')
  await click('Add after this slide')
  assert.equal(await p.evaluate(()=>current().items[1].kind),'chart')
  const result=await p.evaluate(async()=>{
   const file=zip({
    'ppt/presentation.xml':'<p xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sldSz cx="1200" cy="675"/><sldId r:id="x"/></p>',
    'ppt/_rels/presentation.xml.rels':'<R><Relationship Id="x" Type="slide" Target="s.xml"/></R>',
    'ppt/_rels/s.xml.rels':'<R><Relationship Id="a" Type="chart" Target="c.xml"/></R>',
    'ppt/c.xml':'<barChart><barDir val="col"/><ser><cat><pt idx="0"><v>One</v></pt><pt idx="1"><v>Two</v></pt></cat><val><pt idx="0"><v>2</v></pt><pt idx="1"><v>4</v></pt></val></ser></barChart>',
    'ppt/s.xml':'<s xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><spTree><grpSp><grpSpPr><xfrm><off x="100" y="200"/><ext cx="200" cy="100"/><chOff x="0" y="0"/><chExt cx="100" cy="50"/></xfrm></grpSpPr><sp><spPr><xfrm><off x="10" y="10"/><ext cx="20" cy="20"/></xfrm><prstGeom prst="rect"/></spPr></sp></grpSp><graphicFrame><xfrm><off x="300" y="100"/><ext cx="300" cy="300"/></xfrm><chart r:id="a"/></graphicFrame><graphicFrame><xfrm><off x="300" y="100"/><ext cx="300" cy="300"/></xfrm><tbl><tr><tc><p><r><t>A</t></r></p></tc><tc><p><r><t>B</t></r></p></tc></tr><tr><tc><p><r><t>1</t></r></p></tc><tc><p><r><t>2</t></r></p></tc></tr></tbl></graphicFrame></spTree></s>'
   })
   const d=await importPowerPoint(new File([file],'Group.pptx'))
   return d.data.slides[0].items.map(o=>[o.kind,o.x,o.w])
  })
  assert.deepEqual(result,[['rect',120,40],['chart',300,300],['table',300,300]])
  assert.deepEqual(errors,[])
  console.log(engine.name(),'Office exchange passed')
 }finally{await browser.close()}
}
