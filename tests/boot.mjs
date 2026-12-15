import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-webgl'] })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const url = process.argv[2] || 'http://127.0.0.1:5173/'
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  assert.ok(await page.locator('#boot').isVisible())
  await page.waitForFunction(
    () => parseInt(document.querySelector('#boot output').textContent) > 10,
    null,
    { timeout: 3600 },
  )
  await page.screenshot({ path: '.test/boot.png' })
  await page.locator('#boot').waitFor({ state: 'hidden', timeout: 3200 })
  await page.locator('#tentang').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.waitForTimeout(1300)
  await page.screenshot({ path: '.test/edu.png' })
  assert.deepEqual(await page.locator('.affiliations dd').allTextContents(), [
    'PhoenixCySec',
    'Inspira Tech',
    'Lampung CySec',
  ])
  assert.match(await page.locator('.education').textContent(), /Universitas Teknokrat Indonesia/)
  await page
    .locator('.education')
    .evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
  await page.waitForTimeout(800)
  await page.screenshot({ path: '.test/education.png' })
  await page.goto(url + '?skip=1')
  await page.tap('#skip-boot')
  assert.ok(await page.locator('#boot').isHidden())
  await page.goto(url + '?deep=1#tentang')
  assert.ok(await page.locator('#boot').isHidden())
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(url)
  assert.ok(await page.locator('#boot').isHidden())
  console.log('OK boot, skip, anchors, reduced motion, education')
} finally {
  await browser.close()
}
