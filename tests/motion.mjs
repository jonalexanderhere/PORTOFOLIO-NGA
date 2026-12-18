import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
 const page = await browser.newPage({viewport:{width:1040,height:720}})
 await page.goto('http://127.0.0.1:5173/')
 await page.waitForSelector('.exhibit canvas')
 const exhibits=await page.locator('.exhibit').all()
 assert.equal(exhibits.length,11)
 for(const node of exhibits){
   const name=await node.getAttribute('data-model')
   await node.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
   await page.waitForFunction(el=>el.matches('.live'),await node.elementHandle())
   await page.waitForTimeout(1250)
   const different=await node.evaluate(async el=>{
     const canvas=el.querySelector('canvas')
     const before=canvas.toDataURL()
     await new Promise(ok=>setTimeout(ok,750))
     return canvas.toDataURL()!==before
   })
   assert.ok(!different,name+' moved without input')
   console.log('Stable:',name)
 }
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.waitForTimeout(700)
 const last=exhibits.at(-1)
 const before=await last.evaluate(el=>el.querySelector('canvas').toDataURL())
 await page.waitForTimeout(500)
 assert.ok(await last.evaluate((el,data)=>el.querySelector('canvas').toDataURL()===data,before))
 console.log('Reduced motion OK')
}finally{await browser.close()}
