// A continuous field of projected signal lines moves in depth with the page.
const surface = document.querySelector('#waves')
const pen = surface.getContext('2d')
const bar = document.querySelector('#reading')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let W,
  H,
  ratio,
  frame,
  last = 0,
  offset = 0,
  goal = 0,
  x = 0,
  y = 0,
  mx = 0,
  my = 0
function size() {
  W = innerWidth
  H = innerHeight
  ratio = Math.min(devicePixelRatio, W < 760 ? 1 : 1.5, 1840 / W)
  surface.width = W * ratio
  surface.height = H * ratio
  pen.setTransform(ratio, 0, 0, ratio, 0, 0)
  scroll()
}
function scroll() {
  const range = document.documentElement.scrollHeight - H
  const progress = Math.min(1, Math.max(0, scrollY / Math.max(1, range)))
  goal = scrollY / H
  bar.style.transform = 'scaleX(' + progress + ')'
  wake()
}
function wake() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(draw)
}
function draw(now) {
  frame = 0
  if (document.hidden) return
  if (!reduced.matches && now - last < (W < 760 ? 64 : 40)) {
    wake()
    return
  }
  last = now
  offset += (goal - offset) * 0.18
  x += (mx - x) * 0.06
  y += (my - y) * 0.06
  const t = reduced.matches ? 0 : now * 0.00032 + offset * 0.67
  const pan = reduced.matches ? 0 : x * 0.061
  const rise = reduced.matches ? 0 : y * 0.077
  pen.clearRect(0, 0, W, H)
  const small = W < 700
  const cols = small ? 36 : 84
  const rows = small ? 19 : 35
  const fade = Math.min(1, Math.max(0, 1 - goal * 0.81))
  pen.globalAlpha = 0.26 + 0.74 * fade
  const grd = pen.createLinearGradient(0, 0, W, 0)
  grd.addColorStop(0, '#9b756533')
  grd.addColorStop(0.24, '#b48d7808')
  grd.addColorStop(0.41, '#ba92751a')
  grd.addColorStop(0.62, '#ff651d52')
  grd.addColorStop(0.83, '#bb683b45')
  grd.addColorStop(1, '#ff60256b')
  pen.strokeStyle = grd
  pen.lineWidth = 0.76
  const phase = Math.sin(t * 0.79) * 0.73
  for (let i = 0; i < rows; i++) {
    const v = i / (rows - 1)
    pen.beginPath()
    for (let j = 0; j <= cols; j++) {
      const u = j / cols
      const z = 1.2 + 0.36 * Math.sin(v * 2.83 + u * 4.6 + t * 0.6)
      const theta = u * 6.6 + phase + v * 1.15 + pan * 4
      const peak = Math.sin(theta + v * 0.68) * 0.19 + Math.cos(u * 4.43 + v * 3 + t * 0.8) * 0.08
      const base = 0.58 + 0.12 * Math.cos(u * 4.31 + t * 0.43) + rise
      const py = base + ((0.53 - v) * 0.41) / z + peak + (small ? 0.12 : 0)
      const px = u + 0.071 * Math.sin(Math.PI * u) * Math.sin(theta)
      pen.lineTo(px * W, py * H)
    }
    pen.stroke()
  }
  pen.globalAlpha = 1
  const pitch = small ? 46 : 68
  for (let j = 0; j < W / pitch + 1; j++) {
    for (let i = -1; i < H / pitch + 2; i++) {
      const a = j * pitch + pitch * 0.45,
        b = i * pitch + pitch * 0.37 - (reduced.matches ? 0 : (offset * 42) % pitch)
      pen.fillStyle = 'rgba(86,66,50,' + (0.12 + 0.055 * Math.sin(t + j * 1.4 + i * 0.5)) + ')'
      pen.fillRect(a, b, 1.3, 1.3)
      if ((j * 19 + i * 7) % 31 === 0) {
        pen.fillStyle = '#de653964'
        pen.fillRect(a - 3, b, 7, 1)
        pen.fillRect(a, b - 3, 1, 7)
      }
    }
  }
  if (!reduced.matches && !document.querySelector('dialog[open]')) wake()
}
window.addEventListener(
  'pointermove',
  (e) => {
    mx = e.clientX / W - 0.5
    my = e.clientY / H - 0.5
  },
  { passive: true },
)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) wake()
})
document.addEventListener('close', wake, true)
window.addEventListener('resize', size)
window.addEventListener('scroll', scroll, { passive: true })
reduced.addEventListener('change', size)
new ResizeObserver(scroll).observe(document.body)
size()
