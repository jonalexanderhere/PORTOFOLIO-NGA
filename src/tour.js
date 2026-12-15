const system = matchMedia('(prefers-reduced-motion: reduce)')
export const motion = new EventTarget()
const control = document.querySelector('#tour')
function setMotion(active) {
  motion.matches = !active
  document.documentElement.classList.toggle('touring', active)
  control.setAttribute('aria-pressed', String(active))
  control.title = active ? 'Hentikan rotasi otomatis' : 'Aktifkan rotasi otomatis'
  control.setAttribute('aria-label', control.title)
  motion.dispatchEvent(new Event('change'))
}
setMotion(!system.matches)
system.addEventListener('change', () => setMotion(!system.matches))
control.onclick = () => setMotion(motion.matches)

// Hold the front view between smooth full revolutions.
export function orbit(seconds, period = 8, hold = 2.4) {
  const t = Math.min(1, Math.max(0, ((seconds % period) - hold) / (period - hold)))
  return Math.PI * (1 - Math.cos(t * Math.PI))
}
