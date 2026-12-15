import * as T from 'three'
import { lights } from './materials'
import { createModels } from './models'
import { motion as reduced, orbit } from '../tour'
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
    prev = 0,
    dirty = true,
    paused = false
  const schedule = () => {
    if (!request && !paused && !document.hidden) request = requestAnimationFrame(update)
  }
  function changed() {
    dirty = true
    schedule()
  }
  function update(time) {
    request = 0
    if (paused || document.querySelector('dialog[open]')) return
    const dragging = [...items.values()].some((item) => item.drag)
    if (time - prev < (dragging ? 14 : dirty ? 29 : 39) && !reduced.matches) return schedule()
    const dt = Math.min(0.09, (time - prev) / 1000)
    prev = time
    const ease = 1 - Math.exp(-dt * 10)
    let moving = false
    for (const item of items.values()) {
      if (!item.on || !item.model) continue
      const { el, canvas, ctx, model } = item
      if (!dirty && !item.moving && !item.invalid && reduced.matches) continue
      const oldW = canvas.width,
        oldH = canvas.height
      if (dirty || item.invalid) {
        const r = el.getBoundingClientRect()
        item.target = reduced.matches
          ? 0.54
          : T.MathUtils.clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1)
        // A scale of up to 2 keeps fine print legible on dense displays.
        const density = Math.min(
          window.devicePixelRatio * 1.35,
          compact ? 1.35 : 2,
          maxWidth / r.width,
          maxHeight / r.height,
        )
        if (!r.width || !r.height) continue
        const w = Math.max(1, Math.round(r.width * density)),
          h = Math.max(1, Math.round(r.height * density))
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w
          canvas.height = h
        }
      }
      const { width: w, height: h } = canvas
      item.moving = false
      for (const [key, goal] of [
        ['p', item.target],
        ['x', item.mx],
        ['y', item.my],
        ['hover', item.over],
      ]) {
        if (reduced.matches || item.invalid || Math.abs(item[key] - goal) < 0.00075) item[key] = goal
        else {
          item[key] += ease * (goal - item[key])
          item.moving = true
        }
      }
      if (item.spinning) {
        const phase = T.MathUtils.clamp((time - item.spinning) / 1420, 0, 1)
        if (phase === 1 || reduced.matches) item.spinning = 0
        else item.moving = true
      }
      if (!item.invalid && reduced.matches && w === oldW && h === oldH && !item.reset) continue
      item.reset = false
      if (item.moving || !reduced.matches) moving = true
      const { group, extent, width, pose } = model
      // Rebuild from the scroll pose each frame so the idle movement never accumulates.
      const t = reduced.matches ? 0 : time * 0.001 + item.phase
      const drift = Math.sin(t * 0.95)
      group.userData.clock = t
      group.position.set(0, 0, 0)
      pose(item.p, item.x, item.y, item.hover)
      if (!reduced.matches) {
        const kind = el.dataset.model
        const strength = 1 - item.hover * 0.77
        if (!item.drag && !item.spinning && time > item.spin.release) item.clock += dt
        const turn = orbit(item.clock, 7.6 + (item.phase % 1.7), 1.85)
        group.rotation.y += drift * strength * (kind === 'token' ? 0.44 : 0.23) + turn
        group.position.z -= Math.abs(Math.sin(turn)) * 0.95
        group.rotation.x += Math.sin(t * 1.21) * strength * 0.046
        group.rotation.z += Math.sin(t * 1.48) * strength * (kind === 'pass' ? 0.063 : 0.021)
        group.position.y += strength * Math.sin(t * 1.56) * (kind === 'pass' ? 0.035 : 0.11)
        // Return to the nearest full revolution after the drag coasts to a stop.
        const spin = item.spin
        if (!item.drag) {
          spin.target += spin.speed * dt
          spin.speed *= Math.exp(-dt * 5)
          if (time > spin.release) {
            const turn = Math.PI * 2
            spin.target = Math.round(spin.target / turn) * turn
            spin.tilt = 0
            spin.speed = 0
          }
        }
        const follow = 1 - Math.exp(-dt * (item.drag ? 30 : 6))
        spin.yaw += (spin.target - spin.yaw) * follow
        spin.pitch += (spin.tilt - spin.pitch) * follow
        group.rotation.y += spin.yaw
        group.rotation.x += spin.pitch
        group.position.z -= Math.abs(Math.sin(spin.yaw)) * 0.84 + Math.abs(spin.pitch) * 1.7
      }
      if (item.spinning)
        group.rotation.y +=
          Math.PI * 2 * (1 - (1 - T.MathUtils.clamp((time - item.spinning) / 1420, 0, 1)) ** 3)
      scene.add(group)
      camera.aspect = w / h
      camera.position.z =
        Math.max(extent, width / camera.aspect) / (2 * Math.tan((camera.fov * Math.PI) / 360))
      camera.updateProjectionMatrix()
      renderer.setViewport(0, 0, w, h)
      renderer.setScissor(0, 0, w, h)
      renderer.render(scene, camera)
      scene.remove(group)
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(renderer.domElement, 0, maxHeight - h, w, h, 0, 0, w, h)
      if (item.invalid) el.classList.add('live')
      item.invalid = false
    }
    dirty = false
    if (moving) schedule()
  }

  async function prepare(item) {
    const { el } = item
    const photos =
      el.dataset.model === 'folder'
        ? [...document.querySelectorAll('.picks img')]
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
    const item = { el, canvas, ctx, over: 0, hover: 0, x: 0, y: 0, mx: 0, my: 0, p: 0 }
    item.phase = items.size * 1.73
    item.clock = 0
    items.set(el, item)
    el.append(canvas)
    prefetch.observe(el)
    watch.observe(el)
    resize.observe(el)
    const region = el.closest('.project,.work') || el
    item.spin = { yaw: 0, pitch: 0, target: 0, tilt: 0, release: 0, speed: 0 }
    let suppressClick = false
    el.addEventListener('dragstart', (event) => event.preventDefault())
    el.addEventListener('pointerdown', (e) => {
      suppressClick = false
      if (!e.isPrimary || e.button !== 0 || reduced.matches) return
      const spin = item.spin
      const angle = orbit(item.clock, 7.6 + (item.phase % 1.7), 1.85)
      spin.yaw += angle
      spin.target += angle
      item.clock = 0
      spin.speed = 0
      item.drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        yaw: spin.yaw,
        pitch: spin.pitch,
        last: e.clientX,
        time: e.timeStamp,
      }
      el.setPointerCapture(e.pointerId)
    })
    el.addEventListener('pointermove', (e) => {
      const d = item.drag
      if (!d || d.id !== e.pointerId) return
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y
      if (!suppressClick && Math.hypot(dx, dy) < 7) return
      if (!suppressClick) play('turn')
      suppressClick = true
      el.classList.add('turning')
      const factor = 5.9 / el.clientWidth
      item.spin.target = d.yaw + dx * factor
      item.spin.tilt = T.MathUtils.clamp(d.pitch + (2 * dy) / el.clientHeight, -0.67, 0.67)
      item.spin.speed = T.MathUtils.clamp(
        ((e.clientX - d.last) * factor * 1000) / Math.max(12, e.timeStamp - d.time),
        -8,
        8,
      )
      d.last = e.clientX
      d.time = e.timeStamp
      schedule()
    })
    function release(e) {
      if (item.drag?.id !== e.pointerId) return
      if (e.timeStamp - item.drag.time > 80) item.spin.speed = 0
      item.spin.release = performance.now() + 950
      item.drag = null
      el.classList.remove('turning')
    }
    el.addEventListener('lostpointercapture', release)
    el.addEventListener('pointercancel', release)
    region.addEventListener(
      'click',
      (e) => {
        if (suppressClick && e.detail) {
          e.preventDefault()
          e.stopImmediatePropagation()
          suppressClick = false
        }
      },
      true,
    )
    function point(event) {
      if (reduced.matches || item.drag || event.pointerType === 'touch') return
      const b = region.getBoundingClientRect()
      item.mx = ((event.clientX - b.left) / b.width - 0.5) * 2
      item.my = ((event.clientY - b.top) / b.height - 0.5) * 2
      item.over = 1
      item.moving = true
      schedule()
    }
    function reset() {
      item.mx = item.my = item.over = 0
      item.moving = true
      schedule()
    }
    region.addEventListener('pointermove', point)
    region.addEventListener('pointerleave', reset)
    if (el.dataset.model === 'token') {
      el.disabled = reduced.matches
      el.addEventListener('click', () => {
        if (!item.spinning && !reduced.matches) {
          item.spinning = performance.now()
          item.moving = true
          schedule()
        }
      })
    }
    if (el.dataset.model === 'send') {
      const mail = document.querySelector('.email')
      mail.addEventListener('pointerenter', point)
      mail.addEventListener('pointerleave', reset)
    }
  }
  const modal = new MutationObserver(changed)
  for (const dialog of document.querySelectorAll('dialog'))
    modal.observe(dialog, { attributes: true, attributeFilter: ['open'] })
  resize.observe(document.body)
  document.addEventListener('visibilitychange', changed)
  window.addEventListener('scroll', changed, { passive: true })
  window.addEventListener('resize', changed)
  reduced.addEventListener('change', () => {
    for (const item of items.values()) {
      item.mx = item.my = item.over = 0
      item.reset = true
      item.clock = 0
      if (item.el.dataset.model === 'token') item.el.disabled = reduced.matches
    }
    changed()
  })
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    paused = true
  })
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    paused = false
    changed()
  })
}
