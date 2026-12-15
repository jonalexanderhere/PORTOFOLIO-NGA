import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const errors = []
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 800 } })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (e) => errors.push(e.message))
    if (width === 390)
      await page.addInitScript(() => {
        Element.prototype.requestFullscreen = () => Promise.reject(new Error('Not available'))
      })
    await page.goto('http://127.0.0.1:5173/')
    await page.waitForSelector('.stage.ready')
    await page.evaluate(() => document.querySelector('#skip-boot').click())
    await page.click('.bottom .full-toggle')
    await page.waitForSelector('#deskbar')
    if (width === 1280)
      await page.waitForFunction(() => document.fullscreenElement === document.documentElement)
    await page.waitForTimeout(900)
    await page.screenshot({ path: '.test/full' + width + '.png' })
    await page.click('#deskbar .os-launch')
    await page.waitForTimeout(850)
    await page.screenshot({ path: '.test/osfull' + width + '.png' })
    assert.equal(await page.locator('#terminal a:visible').count(), 8)
    assert.ok(await page.locator('#terminal').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    await page.keyboard.press('4')
    await page.waitForFunction(
      () =>
        location.hash === '#proyek' && document.querySelector('#proyek').getBoundingClientRect().top < 64,
    )
    await page.waitForTimeout(400)
    await page.click('#desk-next')
    await page.waitForFunction(() => location.hash === '#alat')
    await page.waitForTimeout(1100)
    assert.ok(await page.locator('#deskbar').isVisible())
    await page.click('#deskbar .full-toggle')
    await page.waitForSelector('#deskbar', { state: 'hidden' })
    assert.ok(await page.evaluate(() => !document.fullscreenElement))
    await page.click('.os-jump')
    await page.click('#terminal .full-toggle')
    await page.waitForSelector('html.full-mode')
    await page.keyboard.press('0')
    await page.waitForFunction(() => window.scrollY === 0)
    await page.keyboard.press('f')
    await page.waitForSelector('#deskbar', { state: 'hidden' })
    console.log('OK fullscreen', width)
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
