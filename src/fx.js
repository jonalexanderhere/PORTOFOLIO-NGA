import { sequence } from './sequence'
import './fx.css'
import { motion } from './tour'

// Short, pooled-by-lifetime pixel trails on physical interactions.
let last = 0
function spark(event) {
  if (
    motion.matches ||
    event.button !== 0 ||
    performance.now() - last < 170 ||
    !event.target.closest('.exhibit,.stage,.pill,.circle,#tour,#sound,.menu')
  )
    return
  last = performance.now()
  const root = event.target.closest('dialog') || document.body
  const count = event.pointerType === 'touch' ? 6 : 10
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i')
    bit.className = 'phosphor'
    bit.setAttribute('aria-hidden', 'true')
    const angle = ((i + Math.random() * 0.4) * 2 * Math.PI) / count
    const distance = 24 + Math.random() * 45
    bit.style.left = event.clientX + 'px'
    bit.style.top = event.clientY + 'px'
    root.append(bit)
    const x = distance * Math.cos(angle),
      y = distance * Math.sin(angle)
    const [anim] = sequence([
      [
        bit,
        [
          { transform: 'scale(.6)', opacity: 1 },
          {
            transform: 'translate(' + x * 0.68 + 'px,' + y * 0.68 + 'px) rotate(45deg)',
            opacity: 0.96,
            offset: 0.4,
          },
          { transform: 'translate(' + x + 'px,' + (y + 12) + 'px) rotate(120deg) scale(.2)', opacity: 0 },
        ],
        0,
        350 + Math.random() * 230,
        'ease-out',
      ],
    ])
    anim.oncancel = () => bit.remove()
    anim.onfinish = () => bit.remove()
  }
}
document.addEventListener('pointerdown', spark, { passive: true })
