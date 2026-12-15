import './scroll.css'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
if (!reduced.matches && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.remove('waiting')
          io.unobserve(e.target)
        }
      }
    },
    { rootMargin: '0px 0px 5% 0px' },
  )
  const items = document.querySelectorAll(
    '.section .eyebrow, .portrait, .bio .paragraph, .education, .bio .focus, .highlights > div, .recognition, .work-cover, .work-title, .project-info, .picks > *',
  )
  for (const element of items) {
    if (element.getBoundingClientRect().top < innerHeight) continue
    if (element.matches('.picks > *,.highlights > div'))
      element.style.setProperty(
        '--lag',
        Array.from(element.parentElement.children).indexOf(element) * 0.085 + 's',
      )
    element.classList.add('anim-in', 'waiting')
    io.observe(element)
  }
}
if (matchMedia('(hover:hover)').matches) {
  for (const card of document.querySelectorAll('.work')) {
    card.onpointermove = (e) => {
      if (reduced.matches) return
      const b = card.getBoundingClientRect()
      card.style.setProperty('--rx', (0.5 - (e.clientY - b.top) / b.height) * 6 + 'deg')
      card.style.setProperty('--ry', ((e.clientX - b.left) / b.width - 0.5) * 7 + 'deg')
    }
    card.onpointerleave = () => {
      card.style.removeProperty('--rx')
      card.style.removeProperty('--ry')
    }
  }
}
