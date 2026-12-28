import {chromium,firefox} from '../../penko-writer/node_modules/playwright/index.mjs'
import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
for(const engine of [chromium,firefox]){
 const browser=await engine.launch()
 try{
 for(const app of process.argv.slice(2)){
 const p=await browser.newPage({viewport:{width:1366,height:768},locale:'en-US',serviceWorkers:'block'})
 const base=resolve('../penko-'+app+'/dist')
 await p.route('**/*',route=>{
  const u=new URL(route.request().url()),path=resolve(base,'.'+(u.pathname==='/'?'/index.html':u.pathname))
  return u.origin==='http://localhost'&&path.startsWith(base+'/')&&existsSync(path)?route.fulfill({path}):route.abort()
 })
 p.on('pageerror',e=>console.log(app,e.message.slice(0,140)))
 await p.goto('http://localhost/')
 await p.waitForTimeout(800)
 if(app==='writer'){
  const start=p.getByRole('button',{name:'Start locally'})
  if(await start.isVisible())await start.click()
 }
 for(const width of [1366,390]){
 await p.setViewportSize({width,height:width===390?844:768})
 await p.waitForTimeout(350)
 await p.screenshot({path:'.checks/'+app+engine.name()+width+'.png'})
 }
 await p.close()
 }
 }finally{await browser.close()}
}
