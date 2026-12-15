let context,
  enabled = false
const sound = document.querySelector('#sound')
let noise

function sweep(start, end, duration, volume) {
  const t = context.currentTime
  if (!noise) {
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  const signal = context.createBufferSource()
  signal.buffer = noise
  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 1.8
  filter.frequency.setValueAtTime(start, t)
  filter.frequency.exponentialRampToValueAtTime(end, t + duration)
  const gain = context.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + duration * 0.22)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  signal.connect(filter).connect(gain).connect(context.destination)
  signal.start(t)
  signal.stop(t + duration)
}

function tone(freq, duration, delay, volume, wave = 'sine') {
  const t = context.currentTime + delay
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = wave
  oscillator.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start(t)
  oscillator.stop(t + duration + 0.02)
}
export function play(type = 'switch') {
  if (!enabled) return
  if (type === 'turn') {
    sweep(420, 2650, 0.43, 0.16)
    tone(165, 0.19, 0, 0.036, 'triangle')
    return
  }
  if (type === 'archive') {
    sweep(2400, 320, 0.35, 0.14)
    tone(740, 0.24, 0.03, 0.032)
    tone(1109, 0.38, 0.11, 0.021)
    return
  }
  if (type === 'section') {
    sweep(200, 1450, 0.66, 0.09)
    tone(110, 0.48, 0.03, 0.029)
    return
  }
  if (type === 'eject') {
    sweep(1200, 250, 0.25, 0.24)
    tone(90, 0.16, 0, 0.099, 'triangle')
    tone(176, 0.11, 0.073, 0.055, 'triangle')
    tone(1100, 0.055, 0.12, 0.013, 'square')
    tone(122, 0.15, 0.19, 0.075, 'triangle')
    return
  }
  if (type === 'boot') {
    for (const [i, hz] of [329.63, 493.88, 659.25, 987.77].entries())
      tone(hz, 0.38, i * 0.068, 0.053, 'triangle')
    return
  }
  tone(128, 0.07, 0, 0.064, 'triangle')
  tone(1700, 0.026, 0.004, 0.009, 'square')
  if (type === 'switch') {
    tone(659.25, 0.13, 0.05, 0.042)
    tone(880, 0.22, 0.105, 0.04)
  }
}

if (!window.AudioContext) sound.hidden = true
sound.addEventListener('click', async () => {
  context ??= new AudioContext()
  if (context.state === 'suspended') await context.resume()
  enabled = !enabled
  sound.setAttribute('aria-pressed', String(enabled))
  sound.querySelector('b').textContent = enabled ? 'On' : 'Off'
  play('boot')
})
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-archive],.document')) return play('archive')
  if (e.target.closest('#tour,[data-model=token]')) return play('turn')
  if (!e.target.closest('#sound') && e.target.closest('button,a')) play('click')
})
let lastSection = 0
const sections = new IntersectionObserver(
  (entries) => {
    if (!enabled || document.querySelector('dialog[open],#screen iframe')) return
    if (entries.some((entry) => entry.isIntersecting) && performance.now() - lastSection > 1100) {
      lastSection = performance.now()
      play('section')
    }
  },
  { rootMargin: '0px 0px -24% 0px' },
)
document.querySelectorAll('.section, footer').forEach((section) => sections.observe(section))
