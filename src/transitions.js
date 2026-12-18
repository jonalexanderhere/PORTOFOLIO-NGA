import './transitions.css'
import { sequence } from './sequence'
import { motion } from './tour'

// Pair opposing planes without moving the section anchors, sticky stage or 3D cameras.
const planes = {
  left: '.bio, .hall-head, .recognition, .certificates .side, .work-list .work:first-child, .project:first-child, .deck, footer .wrap',
  right: '.profile, [data-model=token], .shelf, .work-list .work:last-child, .project:last-child, .songs',
  center: '.highlights, .records details, .works .featured, .work-list .work:nth-child(2)',
}
const nativeTimeline =
  CSS.supports('animation-timeline: view()') &&
  CSS.supports('animation-range: entry-crossing 0% entry-crossing 42vh')

function unfold(el, direction = 1) {
  return sequence([
    [
      el,
      [
        {
          transform:
            'perspective(1100px) translateZ(-180px) rotateX(-16deg) rotateY(' + direction * 12 + 'deg)',
          opacity: 0.25,
        },
        { transform: 'perspective(1100px) translateZ(0) rotateX(0deg) rotateY(0deg)', opacity: 1 },
      ],
      0,
      650,
    ],
  ])
}

// Use a timed entrance when scroll timelines are unavailable.
const observer =
  !nativeTimeline &&
  'IntersectionObserver' in window &&
  new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || motion.matches) continue
        const fromTop = entry.boundingClientRect.top < 0
        unfold(entry.target, (entry.target.dataset.side === 'right' ? -1 : 1) * (fromTop ? -1 : 1))
      }
    },
    { threshold: 0.04 },
  )

for (const [side, selector] of Object.entries(planes)) {
  for (const el of document.querySelectorAll(selector)) {
    el.dataset.side = side
    el.classList.add('depth-panel')
    if (observer) observer.observe(el)
  }
}

// Native dialogs retain their focus trap and open/close immediately.
for (const dialog of document.querySelectorAll('dialog:not(#terminal)')) {
  let effects = []
  new MutationObserver(() => {
    effects.forEach((effect) => effect.cancel())
    effects = dialog.open ? unfold(dialog, dialog.id === 'viewer' ? -1 : 1) : []
  }).observe(dialog, { attributes: true, attributeFilter: ['open'] })
}
const player = document.querySelector('.video-box')
const tape = document.querySelector('[data-model=tape]')
new MutationObserver(() => {
  unfold(player.hidden ? tape : player, player.hidden ? -1 : 1)
}).observe(player, { attributes: true, attributeFilter: ['hidden'] })
