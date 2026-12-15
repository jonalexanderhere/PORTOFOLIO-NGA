import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  })
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('.stage.ready')
  await page.waitForTimeout(2300)
  console.log(
    await page.evaluate(async () => {
      const c = document.querySelector('.stage canvas')
      const times = []
      let prev = performance.now()
      for (let i = 0; i < 35; i++) {
        await new Promise(requestAnimationFrame)
        const next = performance.now()
        times.push(next - prev)
        prev = next
        scrollTo({ top: 10 + i * 33, behavior: 'instant' })
      }
      times.sort((a, b) => a - b)
      return { width: c.width, height: c.height, median: Math.round(times[17]), p90: Math.round(times[31]) }
    }),
  )
} finally {
  await b.close()
}
