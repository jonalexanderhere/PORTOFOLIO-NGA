import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-webgl'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('.stage.static')
  await page.evaluate(() => document.querySelector('#skip-boot').click())
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    for (const selector of [
      '.profile',
      '.recognition',
      '.shelf',
      '.featured',
      '.project',
      '.songs',
      'footer .wrap',
    ]) {
      const pane = page.locator(selector).first()
      const samples = await pane.evaluate(async (el) => {
        const move = async (percent) => {
          let top = 0
          for (let ref = el; ref; ref = ref.offsetParent) top += ref.offsetTop
          scrollTo({ top: top - innerHeight * percent, behavior: 'instant' })
          await new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))),
          )
          const t = getComputedStyle(el).transform
          return [
            t.startsWith('matrix3d'),
            document.documentElement.scrollWidth <= innerWidth,
            scrollY,
            t === 'none',
          ]
        }
        return [await move(0.83), await move(0.24), await move(0.83)]
      })
      console.log(width, selector, JSON.stringify(samples))
      assert.ok(samples.every((s) => s[1]))
      assert.ok(samples[0][0] && samples[2][0])
      assert.ok(samples[1][3])
    }
  }
  await page.evaluate(() => document.querySelector('nav [data-archive]').click())
  assert.ok(
    await page
      .locator('#library')
      .evaluate((el) =>
        el.getAnimations().some((a) => a.effect.getKeyframes()[0].transform?.includes('perspective')),
      ),
  )
  await page.keyboard.press('Escape')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.ok(
    await page.evaluate(() =>
      [...document.querySelectorAll('.depth-panel')].every(
        (el) => getComputedStyle(el).transform === 'none',
      ),
    ),
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
