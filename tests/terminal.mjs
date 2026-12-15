import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(22000)
  await p.goto('http://127.0.0.1:5173/')
  await p.waitForSelector('.stage.ready')
  await p.evaluate(() => document.querySelector('#skip-boot').click())
  for (const width of [1152, 390]) {
    await p.setViewportSize({ width, height: width > 700 ? 768 : 844 })
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await p.waitForSelector('.home:not([inert])')
    await p.waitForTimeout(800)
    await p.screenshot({ path: '.test/start' + width + '.png' })
    if (width > 700) await p.mouse.click(775, 290)
    else await p.locator('.home .os-launch').click()
    await p.waitForTimeout(1600)
    await p.screenshot({ path: '.test/os' + width + '.png' })
    assert.ok(await p.locator('#terminal.in-tube').isVisible())
    assert.equal(await p.locator('#terminal a').count(), 8)
    await p.locator('#terminal a[href="#tentang"]').click()
    await p.waitForFunction(
      () =>
        location.hash === '#tentang' &&
        Math.abs(document.querySelector('#tentang').getBoundingClientRect().top) < 3,
    )
    await p.waitForSelector('.pass.live')
    await p.waitForTimeout(1000)
    await p.screenshot({ path: '.test/id' + width + '.png' })
    await p.locator('.os-jump').click()
    await p.keyboard.press('5')
    await p.waitForFunction(
      () =>
        location.hash === '#alat' &&
        Math.abs(document.querySelector('#alat').getBoundingClientRect().top) < 3,
    )
    console.log('OK', width)
  }
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.waitForTimeout(400)
  for (const [i, hash] of [
    'beranda',
    'tentang',
    'rekam-jejak',
    'sertifikat',
    'proyek',
    'alat',
    'playlist',
    'kontak',
  ].entries()) {
    await p.locator('.os-launch:visible').last().click()
    await p.keyboard.press(String(i))
    await p.waitForFunction((id) => location.hash === '#' + id && document.activeElement.id === id, hash)
    await p.waitForTimeout(120)
  }
  console.log('OK: 8 keyboard destinations')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
