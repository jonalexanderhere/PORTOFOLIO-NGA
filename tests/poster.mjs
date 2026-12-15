// Render a transparent poster from the same geometry for devices without WebGL2.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1428, height: 1129 }, reducedMotion: 'reduce' })
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('.stage.ready')
  const data = await page.evaluate(async () => {
    const { mountStudio } = await import('/src/studio/studio.js')
    const target = document.createElement('div')
    Object.assign(target.style, { width: '1428px', height: '1129px' })
    const canvas = document.createElement('canvas')
    target.append(canvas)
    document.body.append(target)
    mountStudio(target, () => {})
    return canvas.toDataURL('image/webp', 0.94)
  })
  await writeFile('public/naura-crt.webp', Buffer.from(data.split(',')[1], 'base64'))
} finally {
  await browser.close()
}
