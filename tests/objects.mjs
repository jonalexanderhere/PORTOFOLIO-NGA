import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1310, height: 822 } })
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 360))
  })
  page.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  await page.goto(process.argv[2] || 'http://127.0.0.1:5173/')
  await page.waitForSelector('.stage.ready')
  await page.waitForSelector('.exhibit canvas')
  for (const size of ['desktop', 'mobile']) {
    if (size === 'mobile') await page.setViewportSize({ width: 390, height: 844 })
    for (const id of ['tentang', 'rekam-jejak', 'sertifikat', 'proyek', 'alat', 'playlist', 'kontak']) {
      const section = page.locator('#' + id)
      await section.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
      for (const el of await section.locator('.exhibit').all()) {
        await el.locator('canvas').waitFor({ timeout: 6000 })
        if (!(await el.evaluate((e) => e.classList.contains('live'))))
          await el.evaluate((e) => e.scrollIntoView({ behavior: 'instant', block: 'center' }))
        await el.evaluate((e) =>
          e.classList.contains('live')
            ? true
            : new Promise((ok, fail) => {
                const interval = setInterval(() => {
                  if (e.classList.contains('live')) {
                    clearInterval(interval)
                    ok(true)
                  }
                }, 120)
                setTimeout(() => {
                  clearInterval(interval)
                  fail(Error('Model missing ' + e.dataset.model))
                }, 12000)
              }),
        )
      }
      await section.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }))
      await page.waitForTimeout(1150)
      await page.screenshot({ path: '.test/' + size + id + '.png' })
      if (id === 'sertifikat') {
        await page.locator('[data-model=folder]').click()
        assert.equal(await page.locator('#library[open] .archive-grid button').count(), 25)
        await page.keyboard.press('Escape')
      }
      if (id === 'rekam-jejak') {
        const medal = page.locator('[data-model=token]')
        const still = await medal.evaluate((e) => e.firstElementChild.toDataURL())
        await medal.press('Enter')
        await page.waitForFunction(
          (old) => document.querySelector('[data-model=token] canvas').toDataURL() !== old,
          still,
          { timeout: 3500 },
        )
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      console.log('OK', size, id)
    }
  }
  assert.equal(await page.locator('.exhibit.live').count(), 11)
  assert.equal(
    await page.getAttribute('[data-model=send]', 'href'),
    await page.getAttribute('#email', 'href'),
  )
  const cap = page.locator('[data-model=send] canvas')
  const before = await cap.evaluate((c) => c.toDataURL())
  await page.locator('.email a').hover()
  await page.waitForTimeout(750)
  assert.ok(await cap.evaluate((c, old) => c.toDataURL() === old, before))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
