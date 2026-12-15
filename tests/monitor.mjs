import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--disable-webgl', '--mute-audio'] })
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('https://www.youtube.com/**', (r) => r.fulfill({ body: '' }))
  await p.route('https://lrclib.net/**', (r) =>
    r.fulfill({
      json: [{ trackName: 'About You', duration: 326, syncedLyrics: '[00:00.00]Test A\n[00:02.00]Test B' }],
    }),
  )
  await p.goto('http://127.0.0.1:5173/#playlist')
  await p.evaluate(() => {
    window.YT = {
      Player: class {
        constructor(frame, { events }) {
          window.mediaState = (data) => events.onStateChange({ data, target: this })
          window.pos = 0
          setTimeout(() => window.mediaState(1), 30)
        }
        getCurrentTime() {
          return window.pos
        }
        getVideoUrl() {
          return 'https://www.youtube.com/watch?v=tGv7CUutzqU'
        }
        getDuration() {
          return 326
        }
      },
    }
    navigator.mediaDevices.getDisplayMedia = async () => {
      const c = new AudioContext()
      const output = c.createMediaStreamDestination()
      const wave = c.createOscillator()
      wave.connect(output)
      wave.start()
      const v = document.createElement('canvas').captureStream().getVideoTracks()[0]
      v.getSettings = () => ({ displaySurface: 'browser' })
      window.signalTrack = output.stream.getAudioTracks()[0]
      return new MediaStream([v, window.signalTrack])
    }
  })
  await p.locator('#tracks button').nth(2).click()
  await p.getByText('Test A', { exact: true }).waitFor()
  await p.evaluate(() => (window.pos = 3))
  await p.locator('#lyrics strong').getByText('Test B').waitFor()
  await p.click('#listen')
  await p.waitForFunction(() => document.querySelector('#mode').textContent.includes('FFT'))
  await p.waitForTimeout(600)
  assert.ok(
    await p.evaluate(() =>
      document
        .querySelector('#spectrum')
        .getContext('2d')
        .getImageData(510, 0, 1, 80)
        .data.some((v, i) => i % 4 !== 3 && v > 90),
    ),
  )
  await p.evaluate(() => window.mediaState(2))
  await p.setInputFiles('#lrc', {
    name: 'test.lrc',
    mimeType: 'text/plain',
    buffer: Buffer.from('[00:00.00]Demo'),
  })
  await p.locator('#lyrics strong').getByText('Demo').waitFor()
  await p.click('#stop-music')
  assert.equal(await p.evaluate(() => window.signalTrack.readyState), 'ended')
  assert.deepEqual(errors, [])
  console.log('OK: simulated player, synced lyrics, LRC, FFT with test tone and teardown')
} finally {
  await b.close()
}
