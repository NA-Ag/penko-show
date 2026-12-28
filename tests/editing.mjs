import {chromium,firefox} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('.checks',{recursive:true})
// Everyday work with the keyboard, the clipboard and the mouse on the slide.
const only=process.argv[2]
for(const engine of [chromium,firefox]){
 if(only&&engine.name()!==only)continue
 const b=await engine.launch(),p=await b.newPage({locale:'en-US',viewport:{width:1366,height:820}}),errors=[]
 try{
  p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept())
  await p.goto(pathToFileURL('dist/Penko-Show.html').href)
  await p.click('#tool-new');if(await p.locator('dialog[open]').count())await p.locator('#menu button').first().click()
  const press=k=>p.keyboard.press(k),slides=()=>p.locator('#rail button[aria-label]').count(),items=()=>p.locator('#stage [data-index]').count()
  const stage=await p.locator('#stage').boundingBox(),at=(x,y)=>[stage.x+x*stage.width/1200,stage.y+y*stage.height/675]
  const drag=async(from,to,key)=>{await p.mouse.move(...at(...from));await p.mouse.down();if(key)await p.keyboard.down(key);await p.mouse.move(...at(...to),{steps:6});await p.mouse.up();if(key)await p.keyboard.up(key)}
  const is=async(read,value,name)=>{for(let i=0;i<30&&await read()!==value;i++)await p.waitForTimeout(50);assert.equal(await read(),value,name)}
  await p.mouse.click(...at(1190,670));await press('Escape')

  await press('Control+m');await is(slides,2,'new slide');await press('Control+d');await is(slides,3,'duplicate slide')
  await press('Control+a');await press('Delete');await is(items,0,'delete all')
  await p.click('#tool-insert');await p.getByRole('button',{name:'Text',exact:true}).click();await is(items,1,'text')
  // Writing on the slide itself, with a list that goes on by itself.
  await p.waitForSelector('#stage .writer');await press('Escape')
  await p.mouse.dblclick(...at(400,300));await p.waitForSelector('#stage .writer')
  await p.keyboard.type('• One');await press('Enter');await p.keyboard.type('Two');await press('Escape')
  const text=()=>p.locator('#stage [data-index="0"]').evaluate(g=>[...g.querySelectorAll('text')].map(t=>t.textContent).join('|'))
  await is(text,'• One|• Two','written on the slide')
  await press('Control+b');assert.equal(await p.locator('#stage [data-index="0"] text').first().getAttribute('font-weight'),'400','bold off')

  await press('Control+c');await press('Control+v');await is(items,2,'paste object')
  await press('Control+z');await is(items,1,'undo paste')
  await press('Control+a');await press('Control+x');await is(items,0,'cut')
  await press('Control+v');await is(items,1,'pasted from cut')
  await press('PageUp');await press('PageDown')
  // A long paragraph breaks into lines at a readable size.
  await p.evaluate(()=>{const a=document.createElement('textarea');a.id='clip';a.value='The quick brown fox jumps over the lazy dog and keeps running until the evening comes. '.repeat(3);document.body.append(a);a.focus();a.select()})
  await press('Control+c');await p.evaluate(()=>{document.querySelector('#clip').remove();document.activeElement.blur()});await press('Control+v');await is(items,2,'paste text')
  const lines=await p.locator('#stage [data-index="1"] text').evaluateAll(list=>[list.length,Number(list[0].getAttribute('font-size'))])
  assert.ok(lines[0]>=3&&lines[1]>=20,'wrapped '+lines)
  await press('Control+h');await p.locator('#menu input').first().fill('QUICK');await p.locator('#menu input').nth(1).fill('slow');await p.getByRole('button',{name:'Replace all'}).click();await p.getByText('Replaced · 3').waitFor();await p.locator('#menu').getByRole('button',{name:'Close'}).click()
  // A picture from another app.
  await p.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=60;c.height=40;c.getContext('2d').fillRect(0,0,60,40)
   const blob=await new Promise(r=>c.toBlob(r)),d=new DataTransfer();d.items.add(new File([blob],'a.png',{type:'image/png'}))
   window.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}))
  });await is(items,3,'dropped picture')

  // Handles, turning and choosing several objects.
  await press('Control+a');await press('Delete');await p.click('#tool-insert');await p.getByRole('button',{name:'Shape',exact:true}).click();await p.locator('#menu button').first().click();await is(items,1,'shape')
  const box=()=>p.locator('.dimensions input').evaluateAll(list=>list.map(i=>Number(i.value)))
  const [x,y,w,h]=await box()
  await drag([x,y+h/2],[x-60,y+h/2]);const wide=await box();assert.ok(Math.abs(wide[2]-w-60)<3&&Math.abs(wide[0]+wide[2]-x-w)<1,'left side '+wide)
  await p.mouse.move(...at(wide[0]+wide[2]/2,wide[1]-34));await p.mouse.down();await p.mouse.move(...at(wide[0]+wide[2]+300,wide[1]+wide[3]/2),{steps:6});await p.mouse.up()
  assert.match(await p.locator('#stage [data-index="0"]>g>g').getAttribute('transform'),/rotate\(90\)/)
  await press('Control+z');await press('Control+d');await is(items,2,'duplicate')
  await press('Escape');await drag([3,3],[1197,672]);await p.getByText('2 objects').waitFor()
  await press('Escape')

  await p.locator('#rail button[aria-label]').first().click();const before=await slides()
  await p.locator('#rail button[aria-label]').first().click({button:'right'});await p.locator('#menu').getByRole('button',{name:'Delete slide'}).click();await is(slides,before-1,'menu delete')
  await press('Control+/');await p.locator('.shortcutList').waitFor();await press('Escape')
  await press('F5');await p.waitForSelector('#show[open]');await press('Escape')
  await p.screenshot({path:'.checks/editing-'+engine.name()+'.png'})
  assert.deepEqual(errors,[]);console.log('ok',engine.name())
 }finally{await b.close()}
}
