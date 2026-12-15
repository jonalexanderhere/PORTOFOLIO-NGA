import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1160, height: 740 } })
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 500))
  })
  page.on('pageerror', (e) => console.log(e.message))
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await page.waitForSelector('.sequence.motion .stage.ready', { timeout: 12000 })
  const observe = async (device, steps) => {
    console.log(device, await page.locator('.stage canvas').boundingBox())
    for (const n of steps) {
      await page.evaluate((value) => {
        const el = document.querySelector('.sequence')
        window.scrollTo({
          top: ((el.offsetHeight - document.querySelector('.pin').offsetHeight) * value) / 100,
          behavior: 'instant',
        })
      }, n)
      await page.waitForFunction(
        (value) =>
          Math.abs(
            parseFloat(document.querySelector('.sequence').style.getPropertyValue('--pct') || 0) -
              value / 100,
          ) < 0.002,
        n,
        { timeout: 18000 },
      )
      await page.screenshot({ path: '.test/' + device + n + '.png' })
      console.log('ok', device, n)
    }
  }
  await observe('shot', [0, 26, 38, 51, 71, 96])
  await page.click('.chapter button')
  assert.ok(await page.locator('#library').isVisible())
  await page.waitForTimeout(550)
  await page.screenshot({ path: '.test/archive.png' })
  await page.click('.archive-grid button:first-child')
  await page.waitForTimeout(550)
  await page.screenshot({ path: '.test/letter.png' })
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.evaluate(() => document.querySelector('#kontak').scrollIntoView({ behavior: 'instant' }))
  await page.waitForTimeout(250)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForSelector('.home:not([inert])')
  await page.locator('.home a.scroll').press('Enter')
  await page.waitForFunction(
    () => document.activeElement === document.querySelector('.chapter button'),
    null,
    {
      timeout: 9000,
    },
  )
  console.log('OK: reverse scroll and automatic sequence via Enter')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForSelector('.home:not([inert])')
  await page.setViewportSize({ width: 390, height: 844 })
  await observe('phone', [0, 32, 70, 96])
} finally {
  await browser.close()
}
