import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--disable-webgl'] })
const ids = ['8yoaQTyzHrU', 'V6cQ4LyvOgg', 'tGv7CUutzqU', 'XMXVE_56mkg', 'aSPGUd44Tc8', '04qNuHxVTFo']
try {
  const page = await browser.newPage({ viewport: { width: 1260, height: 796 }, reducedMotion: 'reduce' })
  page.on('pageerror', (e) => console.log('Error', e.message.slice(0, 150)))
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('.stage.static')
  await page.locator('nav a[href="#playlist"]').click()
  await page.locator('[data-model=tape].live').waitFor()
  assert.equal(await page.locator('iframe').count(), 0)
  assert.equal(await page.locator('#tracks button').count(), 6)
  await page.locator('[data-model=tape]').click()
  const src = async () => new URL(await page.getAttribute('#screen iframe', 'src'))
  assert.equal((await src()).pathname, '/embed/' + ids[0])
  await page.waitForTimeout(4500)
  console.log('Player status', await page.locator('.music-status').innerText())
  assert.equal(await page.locator('#tracks [aria-pressed=true] strong').innerText(), 'Negoro Angin')
  await page.screenshot({ path: '.test/music-player.png' })
  await page.locator('#previous').click()
  assert.equal((await src()).pathname, '/embed/' + ids[5])
  await page.locator('#next-track').click()
  assert.equal((await src()).pathname, '/embed/' + ids[0])
  await page.setViewportSize({ width: 360, height: 780 })
  for (const [i, id] of ids.entries()) {
    await page.locator('#tracks button').nth(i).click()
    assert.equal((await src()).pathname, '/embed/' + id)
    assert.equal(await page.locator('#youtube').getAttribute('href'), 'https://www.youtube.com/watch?v=' + id)
    assert.equal(await page.locator('#tracks [aria-pressed=true]').count(), 1)
  }
  await page.locator('#stop-music').click()
  assert.equal(await page.locator('iframe').count(), 0)
  await page.locator('[data-model=tape]').waitFor()
  console.log('OK: YouTube playlist order, six selections, next, previous, close')
} finally {
  await browser.close()
}
