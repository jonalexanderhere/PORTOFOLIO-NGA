import { motion } from './tour'

// Each clip shares the document clock. The delay is absolute within its sequence.
const active = new Set()
export function sequence(clips) {
  if (motion.matches || !Element.prototype.animate) return []
  return clips.map(
    ([
      element,
      frames,
      start = 0,
      duration = 600,
      easing = 'cubic-bezier(.18,.8,.22,1)',
      fill = 'backwards',
    ]) => {
      const effect = element.animate(frames, { delay: start, duration, easing, fill })
      active.add(effect)
      effect.finished.then(
        () => active.delete(effect),
        () => active.delete(effect),
      )
      return effect
    },
  )
}
motion.addEventListener('change', () => {
  if (motion.matches) for (const effect of active) effect.cancel()
})

// Normalized scroll cues can be scrubbed in either direction without scheduling timers.
export function scrub(progress, tracks) {
  const result = {}
  const sample = (a, b) => {
    const t = Math.max(0, Math.min(1, (progress - a) / (b - a)))
    return t * t * t * (t * (t * 6 - 15) + 10)
  }
  for (const [key, [a, b, c, d]] of Object.entries(tracks))
    result[key] = sample(a, b) * (c === undefined ? 1 : 1 - sample(c, d))
  return result
}
export const lift = [
  { opacity: 0, translate: '0 22px' },
  { opacity: 1, translate: '0 0' },
]
export function cascade(elements, interval = 55, offset = 0) {
  return sequence(Array.from(elements, (el, i) => [el, lift, offset + i * interval, 640]))
}
const intro = document.querySelector('#boot')
if (!intro.hidden) {
  const bar = intro.querySelector('.boot-meter i')
  const meter = intro.querySelector('output')
  const effects = sequence([
    [
      intro.querySelector('.boot-sweep'),
      [{ transform: 'translateY(-80%)' }, { transform: 'translateY(80%)' }],
      0,
      1900,
      'linear',
    ],
    [
      intro.querySelector('.boot-monitor'),
      [
        { opacity: 0, transform: 'scale(.02,.005)' },
        { opacity: 1, transform: 'scale(1,.01)', offset: 0.32 },
        { transform: 'none' },
      ],
      0,
      370,
    ],
    ...Array.from(intro.querySelectorAll('p'), (el, i) => [
      el,
      [{ opacity: 0 }, { opacity: 1 }],
      330 + i * 205,
      65,
      'steps(1)',
    ]),
    [bar, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 380, 1260, 'steps(32)'],
    [intro.querySelector('.boot-command'), [{ opacity: 0 }, { opacity: 1 }], 1650, 40],
    [
      intro,
      [
        { opacity: 1, transform: 'none' },
        { opacity: 1, transform: 'scaleY(.009)', offset: 0.7 },
        { opacity: 0, transform: 'scale(.04,.004)' },
      ],
      1900,
      350,
      'ease-in',
      'both',
    ],
    ...Array.from(document.querySelectorAll('header,.role,h1 span,.location,.bottom'), (el, i) => [
      el,
      el.matches('h1 span')
        ? [
            {
              opacity: 0,
              transform: 'perspective(950px) translateZ(-125px) rotateX(-48deg) rotateY(12deg)',
            },
            { opacity: 1, transform: 'perspective(950px) translateZ(0) rotateX(0deg) rotateY(0deg)' },
          ]
        : lift,
      2130 + i * 58,
      580,
    ]),
  ])
  const exit = effects.find((effect) => effect.effect.target === intro)
  let frame
  function progress() {
    if (intro.hidden) return
    const t = exit?.currentTime || 0
    meter.textContent =
      String(Math.min(100, Math.max(0, Math.floor((t - 380) / 12.6)))).padStart(3, '0') + '%'
    frame = requestAnimationFrame(progress)
  }
  progress()
  function skip() {
    cancelAnimationFrame(frame)
    for (const effect of effects) effect.cancel()
    intro.hidden = true
  }
  intro.addEventListener('skip', skip, { once: true })
  if (exit)
    exit.finished.then(() => {
      intro.hidden = true
      cancelAnimationFrame(frame)
      intro.removeEventListener('skip', skip)
      exit.cancel()
    }, skip)
  else skip()
}
