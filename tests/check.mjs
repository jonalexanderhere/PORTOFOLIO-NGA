import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  page.on('console', (m) => console.log(m.type(), m.text().slice(0, 750)))
  page.on('pageerror', (e) => console.log(e))
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
  await page
    .locator('.stage.ready')
    .waitFor({ timeout: 8000 })
    .catch(() => {})
  for (const [width, height] of [
    [768, 1024],
    [375, 667],
    [1366, 768],
    [1024, 600],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(1200)
    console.log(
      width,
      await page
        .locator('.stage canvas')
        .evaluate((c) => [c.width, c.height, c.getBoundingClientRect().toJSON()]),
    )
    await page.screenshot({ path: '.test/' + width + '.png', fullPage: false })
  }
} finally {
  await browser.close()
}
