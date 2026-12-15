import { sequence } from './sequence'
import './kinetic.css'

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const titles = document.querySelectorAll(
  '.bio .statement, .section .display, .work-title h3, .project-info strong, footer p',
)
const running = new WeakMap()
function stop(title) {
  running.get(title)?.forEach((effect) => effect.cancel())
  running.delete(title)
}

// Animate the type on entry, then restore the original text nodes and font kerning.
function enter(title) {
  if (reduce.matches || running.has(title)) return
  const original = [...title.childNodes]
  const words = title.textContent.split(/(\s+)/)
  const letters = []
  const parts = words.map((word) => {
    if (!word.trim()) return document.createTextNode(word)
    const line = document.createElement('i')
    line.className = 'type-word'
    for (const char of word) {
      const glyph = document.createElement('i')
      glyph.textContent = char
      if (char === '.') glyph.className = 'period'
      line.append(glyph)
      letters.push(glyph)
    }
    return line
  })
  title.replaceChildren(...parts)
  const effects = sequence(
    letters.map((glyph, n) => [
      glyph,
      [
        { opacity: 0, transform: 'perspective(400px) translateY(102%) rotateX(-65deg) skewX(-8deg)' },
        { opacity: 1, offset: 0.58 },
        { opacity: 1, transform: 'perspective(400px) translateY(0) rotateX(0) skewX(0)' },
      ],
      n * 24,
      725,
      'cubic-bezier(.16,.84,.23,1)',
    ]),
  )
  running.set(title, effects)
  Promise.allSettled(effects.map((effect) => effect.finished)).then(() => {
    title.replaceChildren(...original)
    running.delete(title)
  })
}
if ('IntersectionObserver' in window && Element.prototype.animate) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        if (!isIntersecting) stop(target)
        else if (intersectionRatio >= 0.16) enter(target)
      }
    },
    { threshold: 0.16 },
  )
  titles.forEach((title) => observer.observe(title))
  reduce.addEventListener('change', () => titles.forEach(stop))
}
