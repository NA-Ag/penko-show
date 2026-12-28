// Asks for reduced motion in suites that measure panels and colours right after a click.
import {chromium,firefox} from '../../penko-writer/node_modules/playwright/index.mjs'
for(const engine of [chromium,firefox]){
 const launch=engine.launch.bind(engine)
 engine.launch=async options=>{
  const browser=await launch(options),newPage=browser.newPage.bind(browser)
  browser.newPage=settings=>newPage({...settings,reducedMotion:'reduce'})
  return browser
 }
}
