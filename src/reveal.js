import './scroll.css'
import { cascade } from './sequence'
import { motion } from './tour'

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      const newcomers = entries.filter((item) => item.isIntersecting).map((item) => item.target)
      for (const target of newcomers) observer.unobserve(target)
      if (!motion.matches) cascade(newcomers, 45)
    },
    { rootMargin: '0px 0px 2% 0px' },
  )
  document
    .querySelectorAll(
      '.section .eyebrow,.section .profile,.bio .paragraph,.affiliations div,.education,.focus li,.highlights > div,.recognition li,.work-cover,.work-title,.project-info,.picks > *,.records details,#tracks li,.socials a,.section .side .exhibit',
    )
    .forEach((el) => observer.observe(el))
  document.querySelectorAll('.records details').forEach((el) =>
    el.addEventListener('toggle', () => {
      if (el.open) cascade(el.querySelectorAll('dl > div,li'), 35)
    }),
  )
}
