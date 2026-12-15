import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 1520, height: 960 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('.stage.ready')
  await page.waitForSelector('.exhibit canvas', { state: 'attached' })
  await mkdir('src/posters', { recursive: true })
  for (const el of await page.locator('.exhibit').all()) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(await el.getAttribute('data-model'))) continue
    await el.evaluate((e) => e.scrollIntoView({ behavior: 'instant', block: 'center' }))
    await el.locator('canvas').waitFor({ state: 'visible' })
    await page.waitForFunction((node) => node.matches('.live'), await el.elementHandle())
    const { key, src } = await el.evaluate((e) => ({
      key:
        e.dataset.model === 'laptop' && e.closest('a').matches(':last-child') ? 'laptop2' : e.dataset.model,
      src: e.querySelector('canvas').toDataURL('image/webp', 0.91),
    }))
    if (src.length < 2000) throw Error('Blank ' + key)
    await writeFile('src/posters/' + key + '.webp', Buffer.from(src.split(',')[1], 'base64'))
    console.log(key, src.length)
  }
} finally {
  await browser.close()
}
