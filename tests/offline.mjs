import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const context = await browser.newContext({ offline: true, viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const errors = []
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 200))
  })
  await page.goto(new URL('../Portofolio-Naura.html', import.meta.url).href)
  await page.waitForSelector('.stage.ready', { timeout: 10000 })
  await page.waitForTimeout(2100)
  await page.screenshot({ path: '.test/offline.png' })
  await page.locator('.stage').press('Enter')
  assert.ok((await page.textContent('#now')).includes('Globe'))
  await page.click('nav [data-archive]')
  await page.locator('img[src]').evaluateAll((pictures) =>
    Promise.all(
      pictures.map((picture) => {
        picture.loading = 'eager'
        return picture.decode()
      }),
    ),
  )
  assert.equal(await page.locator('img[src^="data:"]').count(), 33)
  await page.keyboard.press('Escape')
  for (const el of await page.locator('.exhibit').all()) {
    await el.evaluate((node) => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await page.waitForFunction((node) => node.matches('.live'), await el.elementHandle(), { timeout: 12000 })
  }
  assert.equal(await page.locator('.exhibit.live canvas:not(.poster)').count(), 10)
  assert.deepEqual(errors, [])
  console.log('OK: standalone, offline, interactive')
} finally {
  await browser.close()
}
