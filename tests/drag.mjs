import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1090,height:780}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('popup',p=>{errors.push('Unintended navigation');p.close()})
 await page.goto('http://127.0.0.1:5173/')
 await page.waitForSelector('.exhibit canvas')
 await page.locator('#tentang').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
 await page.waitForSelector('.statement .type-word',{state:'attached',timeout:4000})
 await page.waitForTimeout(300)
 await page.screenshot({path:'.test/letters.png'})
 await page.waitForSelector('.statement .type-word',{state:'detached'})
 for(const node of await page.locator('.exhibit').all()){
   const name=await node.getAttribute('data-model')
   await node.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
   await page.waitForFunction(el=>el.matches('.live'),await node.elementHandle())
   await page.waitForTimeout(550)
   const {x,y,width,height}=await node.boundingBox()
   const cx=x+width*.38,cy=y+height*.5
   await page.mouse.move(cx,cy)
   await page.mouse.down()
   await page.mouse.move(cx+width*.25,cy+8,{steps:3})
   assert.ok(await node.evaluate(el=>el.matches('.turning')),name)
   await page.mouse.up()
   await page.waitForTimeout(140)
   assert.ok(!await node.evaluate(el=>el.matches('.turning')),name)
   assert.equal(await page.locator('dialog[open],#screen iframe').count(),0)
   console.log('Drag OK',name)
 }
 await page.setViewportSize({width:360,height:780})
 await page.locator('#tentang').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
 await page.waitForTimeout(1400)
 await page.screenshot({path:'.test/kinetic-mobile.png'})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360)
 assert.deepEqual(errors,[])
} finally{await browser.close()}
