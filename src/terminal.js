import './terminal.css'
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
  const zoom = reel.classList.contains('motion') && scrollY < 4 && !motion.matches
  modal.classList.toggle('in-tube', zoom)
  camera(zoom)
}
function open() {
  if (modal.open) return
  const current = sections.findLastIndex((el) => el.getBoundingClientRect().top <= innerHeight * 0.36)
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
modal.querySelector('button').onclick = () => modal.close()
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
  const step = { ArrowUp: -2, ArrowDown: 2, ArrowLeft: -1, ArrowRight: 1 }[e.key]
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
    if (i === 1 && fromTube) {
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
