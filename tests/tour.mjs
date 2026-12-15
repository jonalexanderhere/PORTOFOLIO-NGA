import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 768 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('.stage.ready')
  await page.locator('#boot').waitFor({ state: 'hidden' })
  await page.waitForTimeout(600)
  await page.screenshot({ path: '.test/hero-fx.png' })
  const stage = page.locator('.stage')
  await stage.press('ArrowRight')
  assert.ok(await stage.evaluate((el) => el.classList.contains('turned')))
  await page.click('#tour')
  assert.ok(!(await stage.evaluate((el) => el.classList.contains('turned'))))
  await page.click('#sound')
  await page.locator('#tentang').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.waitForSelector('.pass.live')
  await page.waitForTimeout(4100)
  await page.screenshot({ path: '.test/pass-turn.png' })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: '.test/phone-fx.png' })
  assert.deepEqual(errors, [])
  console.log('OK: manual rotation, reset, mobile and desktop')
} finally {
  await browser.close()
}
