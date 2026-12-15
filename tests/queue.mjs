// Exercise YouTube's end-of-track callback without relying on a live video stream.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({channel:'chrome', args:['--disable-webgl']})
try {
  const page = await browser.newPage({reducedMotion:'reduce'})
  await page.route('https://www.youtube.com/embed/**', r=>r.fulfill({contentType:'text/html',body:'<html></html>'}))
  await page.route('https://www.youtube.com/iframe_api', r=>r.fulfill({contentType:'application/javascript',body:`
    window.YT = { Player: class {
      constructor(frame, {events}) {
        window.finishTrack = () => events.onStateChange({data:0,target:this})
        this.loadVideoById = id => window.loadedId = id
      }
      destroy() {}
    }}
    window.onYouTubeIframeAPIReady()
  `}))
  await page.goto('http://127.0.0.1:5173/')
  await page.locator('#tracks button').first().click()
  await page.waitForFunction(()=>window.finishTrack)
  for(const id of ['V6cQ4LyvOgg','tGv7CUutzqU','XMXVE_56mkg','aSPGUd44Tc8','04qNuHxVTFo','8yoaQTyzHrU']){
    const result=await page.evaluate(()=>{window.finishTrack();return window.loadedId})
    assert.equal(result,id)
    assert.equal(await page.locator('#youtube').getAttribute('href'),'https://www.youtube.com/watch?v='+id)
  }
  console.log('OK: simulated track-end events advance all six songs and wrap')
} finally {await browser.close()}
