import './demos'
import './archive'
import './effects.css'
import './reveal'
import './objects.css'
import './experience.css'
import './music'
import './waves'
import './kinetic'
import './fx'
import './edition.css'
import './transitions'
import './terminal'
import { play } from './audio'

const $ = (selector) => document.querySelector(selector)
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})
const tick = () => {
  $('#wib').textContent = clock.format(new Date())
}
tick()
setInterval(tick, 1000)
$('#year').textContent = new Date().getFullYear()
const stage = $('.stage')
function fallback(error) {
  console.warn('Ilustrasi statis', error)
  import('./posters').then(({ showPosters }) => showPosters())
  document.querySelector('#tour').hidden = true
}
import('./studio/studio')
  .then(({ mountStudio }) => {
    const app = mountStudio(stage, (name) => {
      $('#now').textContent = name
      play()
    })
    import('./studio/exhibits').then(({ mountExhibits }) => mountExhibits()).catch(fallback)
    const hint = $('#view')
    function updateHint() {
      const away = stage.classList.contains('turned')
      const text = away
        ? 'Atur ulang posisi'
        : (stage.matches(':hover') && matchMedia('(hover:hover)').matches) || hint.matches(':hover')
          ? 'Ganti layar'
          : 'Seret untuk memutar'
      hint.querySelector('span').textContent = text
      hint.setAttribute(
        'aria-label',
        away ? 'Kembalikan sudut pandang komputer' : 'Ganti tampilan layar komputer',
      )
    }
    for (const element of [stage, hint]) {
      element.addEventListener('pointerenter', updateHint)
      element.addEventListener('pointerleave', updateHint)
    }
    new MutationObserver(updateHint).observe(stage, { attributes: true, attributeFilter: ['class'] })
    updateHint()
    hint.addEventListener('click', () => (stage.classList.contains('turned') ? app.center() : app.change()))
  })
  .catch((error) => {
    fallback(error)
    stage.setAttribute('role', 'img')
    stage.classList.add('static')
    stage.removeAttribute('tabindex')
    stage.setAttribute('aria-label', 'Komputer retro Naura')
    $('#view').hidden = true
  })
const menu = $('.menu'),
  nav = $('nav')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open', open)
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')))
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) toggleMenu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false)
    menu.focus()
  }
})
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('header')) toggleMenu(false)
})

const result = $('#copy-result')
let clearResult
$('#copy').addEventListener('click', async () => {
  clearTimeout(clearResult)
  try {
    await navigator.clipboard.writeText($('#email').textContent.trim())
    result.textContent = 'Email tersalin'
  } catch {
    const range = document.createRange()
    range.selectNodeContents($('#email'))
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    result.textContent = 'Pilih Salin di perangkat Anda'
  }
  clearResult = setTimeout(() => {
    result.textContent = ''
  }, 3300)
})
