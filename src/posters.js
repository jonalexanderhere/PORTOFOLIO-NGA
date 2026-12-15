const posters = import.meta.glob('./posters/*.webp', { query: '?url', import: 'default', eager: true })

export function showPosters() {
  for (const el of document.querySelectorAll('.exhibit')) {
    const name = el.dataset.model
    const key = name === 'laptop' && el.closest('a').matches(':last-child') ? 'laptop2' : name
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    canvas.className = 'poster'
    canvas.style.backgroundImage = 'url("' + posters['./posters/' + key + '.webp'] + '")'
    el.querySelector('canvas')?.remove()
    el.append(canvas)
    if (name === 'token') el.disabled = true
    el.classList.add('live')
  }
}
