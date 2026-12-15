import { motion } from '../tour'
import { getImage } from '../archive'
import * as T from 'three'
import { lights } from './materials'
import { createModels } from './models'
import { play } from '../audio'

// Render just the visible objects into a shared drawing buffer. Each section keeps
// its last frame in the document, so the browser can scroll it natively.
export function mountExhibits() {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  const compact = matchMedia('(max-width: 760px), (pointer: coarse)').matches
  const maxWidth = compact ? 680 : 1060
  const maxHeight = compact ? 640 : 760
  renderer.setSize(maxWidth, maxHeight, false)
  renderer.setScissorTest(true)
  renderer.shadowMap.enabled = !compact
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  lights(scene)
  const camera = new T.PerspectiveCamera(17, 1, 0.1, 65)
  const models = createModels()
  const items = new Map()
  let request = 0,
    paused = false
  function schedule() {
    if (!request && !paused && !document.hidden) request = requestAnimationFrame(update)
  }
  function changed() {
    for (const item of items.values()) item.invalid = true
    schedule()
  }
  function update() {
    request = 0
    if (paused || document.querySelector('dialog[open]')) return
    // Scrub only visible, untouched objects. Quantize poses to cap GPU work on phones.
    if (!motion.matches)
      for (const item of items.values()) {
        if (!item.on || item.manual || !item.model) continue
        const r = item.el.getBoundingClientRect()
        const distance = Math.min(innerHeight * 0.62, Math.max(innerHeight * 0.32, r.height * 1.15))
        const steps = compact ? 32 : 90
        const entry = Math.round(steps * T.MathUtils.smoothstep(innerHeight - r.top, 0, distance)) / steps
        if (entry === item.entry) continue
        item.entry = entry
        item.invalid = true
      }
    for (const item of items.values()) {
      if (!item.on || !item.model || !item.invalid) continue
      const { el, canvas, ctx, model, yaw, pitch } = item
      const { clientWidth: widthPx, clientHeight: heightPx } = el
      if (!widthPx || !heightPx) continue
      const density = Math.min(
        devicePixelRatio * 1.35,
        compact ? 1.35 : 2,
        maxWidth / widthPx,
        maxHeight / heightPx,
      )
      const w = Math.round(widthPx * density),
        h = Math.round(heightPx * density)
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
      const { group, extent, width, pose } = model
      group.userData.clock = 0
      group.position.set(0, 0, 0)
      const entry = motion.matches ? 1 : (item.entry ?? 1)
      const sway = model.tension ? 0.39 * Math.sin(entry * Math.PI * 2) * (1 - entry) : 0
      pose(0.54 * entry, 0, 0, 0, sway)
      group.rotation.y += yaw
      group.rotation.x += pitch
      group.position.z -= Math.abs(Math.sin(yaw)) * 0.84 + Math.abs(Math.sin(pitch)) * 1.7
      model.tension?.(sway)
      const subject = model.rig || group
      scene.add(subject)
      camera.aspect = w / h
      camera.position.z =
        Math.max(extent, width / camera.aspect) / (2 * Math.tan((camera.fov * Math.PI) / 360))
      camera.updateProjectionMatrix()
      renderer.setViewport(0, 0, w, h)
      renderer.setScissor(0, 0, w, h)
      renderer.render(scene, camera)
      scene.remove(subject)
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(renderer.domElement, 0, maxHeight - h, w, h, 0, 0, w, h)
      el.classList.add('live')
      item.invalid = false
    }
  }

  async function prepare(item) {
    const { el } = item
    const photos =
      el.dataset.model === 'folder'
        ? Array.from({ length: 25 }, (_, id) => {
            const img = new Image()
            img.src = getImage(id)
            return img
          })
        : [...el.querySelectorAll('img')]
    try {
      await Promise.all(
        photos.map((image) => {
          image.loading = 'eager'
          return image.decode()
        }),
      )
      const model = models[el.dataset.model](photos, el)
      model.group.traverse((obj) => {
        if (obj.isMesh && obj.material.isMeshStandardMaterial && !obj.material.transparent) {
          obj.castShadow = obj.receiveShadow = true
        }
      })
      item.model = model
      item.invalid = true
      changed()
    } catch (error) {
      item.canvas.remove()
      console.warn('Ilustrasi statis', error)
    }
  }
  const prefetch = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          prefetch.unobserve(e.target)
          prepare(items.get(e.target))
        }
    },
    { rootMargin: '240px 0px' },
  )
  const watch = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const item = items.get(e.target)
      item.on = e.isIntersecting
      if (item.on) item.invalid = true
    }
    changed()
  })
  const resize = new ResizeObserver(changed)
  for (const el of document.querySelectorAll('.exhibit')) {
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    const ctx = canvas.getContext('2d')
    const item = { el, canvas, ctx, yaw: 0, pitch: 0 }
    items.set(el, item)
    el.append(canvas)
    prefetch.observe(el)
    watch.observe(el)
    resize.observe(el)
    const region = el.closest('.project,.work') || el
    if (!region.matches('button,a')) region.tabIndex = 0
    region.setAttribute('aria-describedby', 'turn-help')
    let dragged = false
    function turn(yaw, pitch) {
      item.manual = !!(yaw || pitch)
      item.yaw = yaw
      item.pitch = pitch
      item.invalid = true
      schedule()
    }
    region.addEventListener('dragstart', (e) => e.preventDefault())
    region.addEventListener(
      'pointerdown',
      () => {
        dragged = false
      },
      true,
    )
    el.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return
      item.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: item.yaw, pitch: item.pitch }
      el.setPointerCapture(e.pointerId)
    })
    el.addEventListener('pointermove', (e) => {
      const d = item.drag
      if (!d || e.pointerId !== d.id) return
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y
      if (!dragged && Math.hypot(dx, dy) < 5) return
      if (!dragged) play('turn')
      dragged = true
      el.classList.add('turning')
      turn(d.yaw + (dx * 8) / el.clientWidth, d.pitch + (dy * 7) / el.clientHeight)
    })
    el.addEventListener('lostpointercapture', () => {
      item.drag = null
      el.classList.remove('turning')
    })
    region.addEventListener(
      'click',
      (e) => {
        if (dragged && e.detail) {
          e.preventDefault()
          e.stopImmediatePropagation()
          dragged = false
        }
      },
      true,
    )
    region.addEventListener('keydown', (e) => {
      const step = Math.PI / 12
      if (e.key === 'Home') turn(0, 0)
      else if (e.key === 'ArrowRight') turn(item.yaw + step, item.pitch)
      else if (e.key === 'ArrowLeft') turn(item.yaw - step, item.pitch)
      else if (e.key === 'ArrowUp') turn(item.yaw, item.pitch - step)
      else if (e.key === 'ArrowDown') turn(item.yaw, item.pitch + step)
      else return
      e.preventDefault()
    })
    if (el.dataset.model === 'token') el.onclick = () => turn(item.yaw + Math.PI, item.pitch)
    el.addEventListener('reset-angle', () => turn(0, 0))
  }
  window.addEventListener(
    'scroll',
    () => {
      if (!motion.matches) schedule()
    },
    { passive: true },
  )
  motion.addEventListener('change', changed)
  const modal = new MutationObserver(changed)
  for (const dialog of document.querySelectorAll('dialog'))
    modal.observe(dialog, { attributes: true, attributeFilter: ['open'] })
  resize.observe(document.body)
  document.addEventListener('visibilitychange', changed)
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    paused = true
  })
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    paused = false
    changed()
  })
}
