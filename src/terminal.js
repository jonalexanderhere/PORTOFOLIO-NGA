import './terminal.css'
import './fullscreen.css'
import { motion } from './tour'
import { sequence } from './sequence'
import { play } from './audio'

const modal = document.querySelector('#terminal')
const home = document.querySelector('.home')
const reel = document.querySelector('.sequence')
const jump = document.querySelector('.os-jump')
const choices = Array.from(modal.querySelectorAll('a'))
const sections = choices.map((a) => document.getElementById(a.hash.slice(1)))
const prompt = modal.querySelector('.os-line span')
const camera = (on) => modal.dispatchEvent(new CustomEvent('camera', { detail: on }))

// Keep the menu usable on short screens, in reduced motion and without WebGL.
function align() {
  const zoom =
    !document.documentElement.classList.contains('full-mode') &&
    reel.classList.contains('motion') &&
    scrollY < 4 &&
    !motion.matches
  modal.classList.toggle('in-tube', zoom)
  camera(zoom)
}
function open() {
  if (modal.open) return
  const current = currentIndex()
  choices.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
  modal.showModal()
  align()
  const delay = modal.classList.contains('in-tube') ? 280 : 0
  sequence([
    [
      modal,
      [
        { opacity: 0, transform: 'perspective(800px) translateZ(-110px) scaleY(.02)' },
        { opacity: 1, transform: 'perspective(800px) translateZ(0) scaleY(1)' },
      ],
      delay,
      320,
    ],
    ...choices.map((el, i) => [
      el,
      [
        { opacity: 0, translate: '0 7px' },
        { opacity: 1, translate: '0 0' },
      ],
      delay + 100 + i * 32,
      240,
    ]),
  ])
  choices[Math.max(0, current)].focus({ preventScroll: true })
  play('switch')
}
for (const button of document.querySelectorAll('.os-launch')) button.onclick = open
modal.querySelector('#os-close').onclick = () => modal.close()
modal.addEventListener('close', () => {
  if (!modal.open) camera(false)
})
modal.addEventListener('click', (event) => {
  if (event.target !== modal) return
  const r = modal.getBoundingClientRect()
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    modal.close()
})
window.addEventListener('resize', () => {
  if (modal.open) align()
})
motion.addEventListener('change', () => {
  if (modal.open) align()
})
modal.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (/^[0-7]$/.test(e.key)) {
    e.preventDefault()
    choices[Number(e.key)].click()
    return
  }
  const columns = document.documentElement.classList.contains('full-mode') && innerWidth > 760 ? 4 : 2
  const step = { ArrowUp: -columns, ArrowDown: columns, ArrowLeft: -1, ArrowRight: 1 }[e.key]
  if (step) {
    e.preventDefault()
    choices[
      (Math.max(0, choices.indexOf(document.activeElement)) + step + choices.length) % choices.length
    ].focus()
  }
})
for (const [i, link] of choices.entries()) {
  const describe = () => {
    prompt.textContent = 'buka ' + link.hash.slice(1) + '.exe'
  }
  link.onfocus = link.onpointerenter = describe
  link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const fromTube = modal.classList.contains('in-tube')
    modal.close()
    camera(false)
    if (i === 1 && (fromTube || (reel.classList.contains('motion') && scrollY < 4))) {
      home.querySelector('.scroll').click()
      return
    }
    const section = sections[i]
    if (location.hash !== link.hash) history.pushState(null, '', link.hash)
    section.tabIndex = -1
    section.focus({ preventScroll: true })
    section.scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth' })
  })
}
new IntersectionObserver(
  ([entry]) => {
    jump.hidden = entry.isIntersecting || entry.boundingClientRect.top >= 0
  },
  { rootMargin: '-12px 0px 0px' },
).observe(reel)

const root = document.documentElement
const bar = document.querySelector('#deskbar')
const title = document.querySelector('#desk-section')
const toggles = document.querySelectorAll('.full-toggle')
const nativeElement = () => document.fullscreenElement || document.webkitFullscreenElement
let native = false
let tick = 0

function currentIndex() {
  if (scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 2) return sections.length - 1
  return Math.max(
    0,
    sections.findLastIndex((el) => el.getBoundingClientRect().top <= innerHeight * 0.36),
  )
}
function updateTitle() {
  tick = 0
  const link = choices[currentIndex()]
  const name = link.querySelector('small').textContent + ' / ' + link.lastChild.textContent
  if (title.textContent !== name) title.textContent = name
}
function mark() {
  if (!bar.hidden && !tick) tick = requestAnimationFrame(updateTitle)
}
function full(active) {
  root.classList.toggle('full-mode', active)
  bar.hidden = !active
  for (const toggle of toggles) {
    const text = active ? 'Keluar layar penuh' : 'Layar penuh'
    toggle.setAttribute('aria-pressed', String(active))
    toggle.setAttribute('aria-label', text)
    toggle.title = text + ' (F)'
    toggle.querySelector('span').textContent = text
    toggle.querySelector('use').setAttribute('href', active ? '#shrink' : '#expand')
  }
  if (modal.open) align()
  mark()
}
function onFullscreenChange() {
  const el = nativeElement()
  if (el === root) {
    native = true
    full(true)
  } else if (!el && native) {
    native = false
    full(false)
  }
}
async function toggleFullscreen() {
  if (root.classList.contains('full-mode')) {
    if (nativeElement() === root) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen
      try {
        await exit.call(document)
      } catch {
        if (nativeElement() === root) return
      }
    }
    full(false)
    return
  }
  full(true)
  const request = root.requestFullscreen || root.webkitRequestFullscreen
  if (request && !nativeElement()) {
    try {
      await request.call(root)
      onFullscreenChange()
    } catch {
      // Keep the viewport layout when a browser or an embed blocks native fullscreen.
      native = false
    }
  }
}
for (const toggle of toggles) toggle.onclick = toggleFullscreen
for (const event of ['fullscreenchange', 'webkitfullscreenchange'])
  document.addEventListener(event, onFullscreenChange)
window.addEventListener('scroll', mark, { passive: true })
window.addEventListener('resize', mark)
document.addEventListener('keydown', (e) => {
  if (
    e.repeat ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.target.closest('input,textarea,select,[contenteditable],dialog[open]:not(#terminal)')
  )
    return
  if (e.key.toLowerCase() === 'f') {
    e.preventDefault()
    toggleFullscreen()
  } else if (e.key === 'Escape' && !native && !bar.hidden && !document.querySelector('dialog[open]'))
    full(false)
})
for (const [selector, step] of [
  ['#desk-prev', -1],
  ['#desk-next', 1],
]) {
  document.querySelector(selector).onclick = () =>
    choices[(currentIndex() + step + choices.length) % choices.length].click()
}

// Small line drawings echo the corresponding physical objects in the portfolio.
const icons = [
  'M3 2h18v15H3z M6 5h12v8H6z M8 20h8 M5 22h14 M7 15h3',
  'M4 5h16v17H4z M10 2h4v5h-4z M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M6 20c0-6 12-6 12 0',
  'M5 2h14l-4 8H9z M10 2l2 6 2-6 M5.5 16a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0 M9 16l2 2 4-4',
  'M2 20V4h8l2 3h9v3 M2 20l3-10h18l-3 10z',
  'M2 4h20v16H2z M2 8h20 M5 6h2 M9 6h1 M9 12l-3 2 3 2 M15 12l3 2-3 2 M13 11l-2 6',
  'M5 5h14v14H5z M9 9h6v6H9z M9 1v4m6-4v4M9 19v4m6-4v4M1 9h4m-4 6h4m14-6h4m-4 6h4',
  'M2 5h20v14H2z M5 19l2-4h10l2 4 M6 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M14 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M8 13h8',
  'M2 5h20v14H2z M2 5l10 9L22 5 M2 19l7-8m6 0 7 8',
]
choices.forEach((link, i) => {
  link
    .querySelector('small')
    .insertAdjacentHTML(
      'afterend',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[i] + '"/></svg>',
    )
})
