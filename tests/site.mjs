import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { createHash } from 'node:crypto'

const app = await preview({ preview: { port: 4175, host: '127.0.0.1', open: false } })
const url = app.resolvedUrls.local[0]
const errors = []
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const configure = (page) => {
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  page.setDefaultTimeout(15000)
}
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
  configure(page)
  await page.goto(url)
  await page.waitForSelector('.stage.ready')
  await page.evaluate(() => document.fonts.ready)
  const stage = page.locator('.stage')
  await page.screenshot({ path: '.test/desktop.png' })
  const area = await stage.boundingBox()
  await stage.click({ position: { x: area.width * 0.49, y: area.height * 0.7 } })
  assert.match(await page.textContent('#now'), /Globe/)
  await stage.press('Enter')
  assert.match(await page.textContent('#now'), /Halo/)
  await stage.press('Space')
  assert.match(await page.textContent('#now'), /Tengkorak/)
  const box = await stage.boundingBox()
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.39, box.y + box.height * 0.55, { steps: 3 })
  await page.mouse.up()
  await page.waitForSelector('.stage.turned')
  assert.match(await page.textContent('#view'), /Atur ulang/)
  await page.waitForTimeout(900)
  await page.screenshot({ path: '.test/turned.png' })
  await page.click('#view')
  await page.waitForSelector('.stage.turned', { state: 'detached' })
  await page.click('#sound')
  assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'true')
  await page.click('#sound')
  assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'false')
  console.log('OK: model, drag, reset, keyboard and sound toggle')

  await page.click('nav a[href="#tentang"]')
  await page.locator('.portrait').evaluate((img) => img.decode())
  await page.screenshot({ path: '.test/about.png' })
  assert.match(await page.textContent('.bio'), /PhoenixCySec/)
  assert.equal(await page.textContent('.statement'), 'Cyber Enthusiast.')
  await page.locator('#rekam-jejak').scrollIntoViewIfNeeded()
  assert.equal(await page.locator('.recognition li').count(), 11)
  assert.match(await page.locator('.recognition').innerText(), /Motorola/i)
  assert.match(await page.locator('.recognition').innerText(), /TU Delft/)
  assert.match(await page.locator('.recognition').innerText(), /Maryland/)
  assert.match(await page.locator('.recognition').innerText(), /NTSB/)
  assert.equal(await page.locator('.highlights strong').count(), 3)
  assert.equal(await page.locator('.sequence.motion').count(), 0)
  for (const details of await page.locator('.records details').all()) {
    const summary = details.locator('summary')
    await summary.click()
    assert.equal(await details.evaluate((d) => d.open), true)
    assert.equal(
      await details.locator('dt,li').count(),
      Number(await details.locator('.count').textContent()),
    )
    await summary.click()
  }
  await page.locator('.records summary').nth(1).click()
  await page.locator('#rekam-jejak').evaluate((el) => el.scrollIntoView())
  await page.screenshot({ path: '.test/records.png' })
  await page.click('nav [data-archive]')
  assert.equal(await page.locator('.archive-grid button').count(), 25)
  await page.fill('#find-doc', 'NASA 2026')
  assert.equal(await page.locator('.archive-grid button').count(), 1)
  await page.fill('#find-doc', 'xxxxx')
  assert.ok(await page.locator('.archive-grid [role=status]').isVisible())
  await page.fill('#find-doc', '')
  await page.locator('.archive-grid img').evaluateAll((list) =>
    Promise.all(
      list.map((el) => {
        el.loading = 'eager'
        return el.decode()
      }),
    ),
  )
  for (const [i, n] of [
    [1, 15],
    [2, 4],
    [3, 6],
    [0, 25],
  ]) {
    await page.locator('.archive-filters button').nth(i).click()
    assert.equal(await page.locator('.archive-grid button').count(), n)
  }
  await page.locator('.archive-grid button').first().click()
  assert.equal(await page.locator('#file-title').textContent(), 'NASA')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#file-title').textContent(), 'LappungCTF Vol. 2')
  await page.click('.image-zoom')
  assert.ok(await page.locator('.paper.zoomed').isVisible())
  await page.keyboard.press('ArrowLeft')
  assert.ok((await page.locator('.paper.zoomed').count()) === 0)
  assert.equal(await page.locator('[download],a[href$=".pdf"]').count(), 0)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.locator('.picks button').nth(2).click()
  assert.equal(await page.locator('#file-title').textContent(), 'LKS Provinsi Lampung')
  await page.click('#viewer .close-archive')
  await page.locator('.shelf-tabs button').nth(2).click()
  await page.click('.shelf-foot .next')
  assert.equal(await page.locator('.picks strong').first().textContent(), 'CCPP')
  await page.click('.shelf-foot .prev')
  assert.equal(await page.locator('.picks strong').first().textContent(), 'CTIGA')
  await page.locator('.shelf-tabs button').first().click()
  await page.locator('#sertifikat').evaluate((e) => e.scrollIntoView())
  await page.screenshot({ path: '.test/shelf.png' })
  console.log('OK: 25 local previews, filters, zoom, navigation, featured certificates')
  await page.click('nav a[href="#proyek"]')
  const outbound = await page
    .locator('a[href][target="_blank"]')
    .evaluateAll((links) => links.map((a) => a.href))
  assert.deepEqual(outbound, [
    'https://hunters-bice.vercel.app/',
    'https://netvoraacademy.vercel.app/',
    'https://www.celahlab.my.id/',
    'https://coffe-skill.vercel.app/',
    'https://lrclib.net/',
    'https://www.linkedin.com/in/ghifari-azhar/',
    'https://github.com/jonalexanderhere',
    'https://www.instagram.com/jonobaek',
  ])
  await page.locator('.work img').evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())))
  await page.screenshot({ path: '.test/works.png' })
  console.log('OK: photo, records, 4 projects and 3 social profiles')
  await page.click('[data-project=url]')
  await page.click('#url button')
  assert.match(await page.textContent('#url-result'), /contoh\.id/)
  await page.fill('#address', 'bukan alamat')
  await page.click('#url button')
  assert.match(await page.textContent('#url-result'), /URL lengkap/)
  await page.keyboard.press('Escape')
  await page.click('[data-project=file]')
  await page.click('#file button')
  assert.match(await page.textContent('#file-result'), /Pilih berkas/)
  const data = Buffer.from('Naura Ghifari Azhar')
  const hash = createHash('sha256').update(data).digest('hex')
  await page.setInputFiles('#upload', { name: 'test.txt', mimeType: 'text/plain', buffer: data })
  await page.fill('#digest', hash.toUpperCase())
  await page.click('#file button')
  await page.getByText(/Cocok dengan nilai/).waitFor()
  assert.ok((await page.textContent('#file-result')).includes(hash))
  await page.screenshot({ path: '.test/demo.png' })
  await page.fill('#digest', '0'.repeat(64))
  await page.click('#file button')
  await page.getByText(/Berbeda dari nilai/).waitFor()
  await page.click('#exit')
  assert.equal(await page.getAttribute('#email', 'href'), 'mailto:fahriazhar148@gmail.com')
  await page.click('#copy')
  await page.waitForFunction(() => document.querySelector('#copy-result').textContent.length > 0)
  assert.ok((await page.textContent('#copy-result')).length > 0)
  await page.click('.credit a')
  console.log('OK: URL parser, SHA-256 matches and mismatches, dialogs, contact')
  await page.close()

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'no-preference',
  })
  configure(mobile)
  await mobile.goto(url)
  await mobile.waitForSelector('.stage.ready')
  await mobile.waitForTimeout(1700)
  await mobile.screenshot({ path: '.test/mobile.png', scale: 'css' })
  const touchArea = await mobile.locator('.stage').boundingBox()
  await mobile.tap('.stage', { position: { x: touchArea.width * 0.5, y: touchArea.height * 0.7 } })
  assert.match(await mobile.textContent('#now'), /Globe/)
  await mobile.tap('.menu')
  await mobile.tap('nav a[href="#rekam-jejak"]')
  await mobile.locator('.records summary').nth(2).tap()
  assert.ok(await mobile.locator('.appreciation').isVisible())
  await mobile.screenshot({ path: '.test/mobile-records.png', scale: 'css' })
  await mobile.locator('.records summary').nth(2).tap()
  await mobile.tap('.shelf [data-archive]')
  await mobile.locator('.archive-filters button').nth(2).tap()
  await mobile.locator('.archive-grid button').first().tap()
  await mobile.tap('#viewer .next')
  assert.equal(await mobile.locator('#file-title').textContent(), 'CRTOM')
  await mobile.waitForTimeout(550)
  await mobile.screenshot({ path: '.test/mobile-viewer.png', scale: 'css' })
  await mobile.tap('#viewer .close-archive')
  await mobile.tap('#library .close-archive')
  await mobile.locator('#proyek').scrollIntoViewIfNeeded()
  await mobile.locator('.work img').evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())))
  await mobile.screenshot({ path: '.test/mobile-projects.png', scale: 'css' })
  await mobile.locator('nav').waitFor({ state: 'hidden' })
  await mobile.tap('[data-project=url]')
  await mobile.tap('#url button')
  await mobile.getByText(/contoh\.id/).waitFor()
  await mobile.screenshot({ path: '.test/mobile-url.png', scale: 'css' })
  await mobile.tap('#exit')
  console.log('OK: touch, mobile menu, project')
  await mobile.close()

  const fallback = await browser.newPage({
    viewport: { width: 1024, height: 768 },
    reducedMotion: 'reduce',
  })
  configure(fallback)
  await fallback.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind === 'webgl2') return null
      return context.call(this, kind, ...args)
    }
  })
  await fallback.goto(url)
  await fallback.waitForSelector('.stage.static')
  await fallback.waitForSelector('.poster')
  assert.equal(await fallback.locator('.exhibit.live .poster').count(), 11)
  assert.ok(await fallback.locator('#view').isHidden())
  await fallback.screenshot({ path: '.test/static.png' })
  await fallback.locator('details').evaluateAll((items) => items.forEach((item) => (item.open = true)))
  for (const [width, height] of [
    [320, 568],
    [360, 800],
    [375, 667],
    [390, 844],
    [412, 915],
    [480, 812],
    [680, 900],
    [701, 960],
    [720, 1024],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1400],
  ]) {
    await fallback.setViewportSize({ width, height })
    const { scroll, heading, canvas } = await fallback.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      heading: document.querySelector('h1 span:last-child').getBoundingClientRect().toJSON(),
      canvas: document.querySelector('.stage').getBoundingClientRect().toJSON(),
    }))
    assert.ok(scroll <= width, 'Horizontal overflow at ' + width)
    if (width > 700) {
      const navigation = await fallback.locator('nav').boundingBox()
      const contact = await fallback.locator('header .pill').boundingBox()
      assert.ok(navigation.x + navigation.width < contact.x, 'Nav overlaps contact at ' + width)
    }
    assert.ok(heading.right <= canvas.left + 5 || heading.bottom <= canvas.top, 'Overlap at ' + width)
  }
  console.log('OK: no WebGL, 15 screen sizes')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await app.close()
}
