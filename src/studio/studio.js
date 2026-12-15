import * as T from 'three'
import { lights } from './materials'
import { computer } from './computer'
import { scrollReel } from './reel'
import { motion as reduce } from '../tour'

export function mountStudio(container, onChange) {
  const canvas = container.querySelector('canvas')
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  const scene = new T.Scene()
  const compact = matchMedia('(max-width: 760px), (pointer: coarse)').matches
  const camera = new T.PerspectiveCamera(22, 1, 0.1, 80)
  lights(scene)
  if (compact) {
    for (const light of scene.children) if (light.castShadow) light.shadow.mapSize.set(512, 512)
  }
  const { model, key, display } = computer()
  model.traverse((o) => {
    if (o.isMesh && o.material.isMeshStandardMaterial) {
      o.castShadow = !o.material.transparent
      o.receiveShadow = true
    }
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.shadowMap.type = T.PCFShadowMap
  scene.add(model)
  let zoom = 0,
    destination = 0
  const terminal = document.querySelector('#terminal')
  const reel = scrollReel(container, scene, reduce, wake)
  let shadowPose = 0
  let missedFrames = 0,
    economy = false

  let distance,
    elapsed = 0,
    lastFrame = 0,
    raf,
    visible = true,
    flash = -1
  let sizeKey = '',
    yaw = 0,
    tilt = 0,
    pointer = null,
    moved = false
  const look = new T.Vector3(0, 1.715, 1.21)
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  const paint = (time) => {
    if (!visible) return
    const dt = lastFrame ? Math.max(0, Math.min(0.125, (time - lastFrame) / 1000)) : 0
    elapsed += dt
    lastFrame = time
    const angle = 0.546 + yaw
    const pitch = 0.282 + tilt
    const tight = Math.min(1, Math.abs(wrap(yaw)) * 1.15)
    const d = distance * (1 + 0.152 * tight + 0.23 * Math.abs(Math.sin(tilt)))
    camera.up.set(0, Math.cos(pitch) < 0 ? -1 : 1, 0)
    camera.position
      .set(
        d * Math.sin(angle) * Math.cos(pitch),
        d * Math.sin(pitch),
        d * Math.cos(angle) * Math.cos(pitch),
      )
      .add(look)
    camera.lookAt(look)
    key.position.y = 0.214 - (reduce.matches ? 0 : Math.max(0, 0.057 - 0.26 * (elapsed - flash)))
    zoom = reduce.matches ? 0 : T.MathUtils.damp(zoom, destination, 8, dt)
    if (Math.abs(zoom - destination) < 0.001) zoom = destination
    display.showMenu(zoom > 0.46, elapsed)
    const progress =
      reel?.frame(camera, model, look, dt, {
        angle,
        pitch,
        distance: d,
        zoom: T.MathUtils.smoothstep(zoom, 0, 1),
      }) ?? 0
    const pose = progress > 0.15 ? (compact ? Math.round(progress * 40) : progress) : 0
    if (pose !== shadowPose || reel?.dragging) {
      shadowPose = pose
      renderer.shadowMap.needsUpdate = true
    }
    if (!reduce.matches && model.visible) display.refresh(elapsed, false, progress)
    renderer.render(scene, camera)
  }
  function animate(t) {
    if (!visible) return
    // Lower the pixel budget once if a touch device repeatedly misses the
    // frame budget during interaction. Avoid resizing on each scroll event.
    if (compact && !economy && lastFrame && (pointer || reel?.seeking)) {
      const interval = t - lastFrame
      if (interval > 54 && interval < 250) missedFrames++
      else if (interval >= 26) missedFrames = Math.max(0, missedFrames - 0.25)
      if (missedFrames >= 3) {
        economy = true
        size()
      }
    }
    if (
      !model.visible ||
      reduce.matches ||
      t - lastFrame >= (pointer || reel?.seeking ? (compact ? 26 : 12) : 1000 / 36)
    )
      paint(t)
    if (!reduce.matches && (model.visible || reel?.seeking || reel?.dragging))
      raf = requestAnimationFrame(animate)
    else raf = null
  }
  function wake() {
    if (!raf && visible) raf = requestAnimationFrame(animate)
  }
  function size() {
    const { width: w, height: h } = container.getBoundingClientRect()
    const viewport = reel?.resize() || { w, h }
    const ratio = Math.min(
      devicePixelRatio,
      economy ? 0.95 : compact ? 1.25 : 1.75,
      (economy ? 840 : compact ? 1080 : 1720) / Math.max(viewport.w, viewport.h),
    )
    const key = [w, h, viewport.w, viewport.h, ratio, reel?.active].join(':')
    if (!w || !h || sizeKey === key || !visible) return
    sizeKey = key
    renderer.setDrawingBufferSize(viewport.w, viewport.h, ratio)
    camera.aspect = w / h
    distance = Math.max(6.45, 8.16 / camera.aspect) / (2 * Math.tan((camera.fov * Math.PI) / 360))
    camera.updateProjectionMatrix()
    paint(performance.now())
  }
  function change() {
    if (reel?.t > 0.14) return
    flash = elapsed
    onChange(display.change(elapsed, reduce.matches))
    paint(performance.now())
    wake()
  }
  const center = () => {
    container.classList.remove('turned')
    yaw = tilt = 0
    wake()
  }
  document.querySelector('#tour').onclick = () => {
    center()
    reel?.reset()
    document.querySelectorAll('.exhibit').forEach((el) => el.dispatchEvent(new Event('reset-angle')))
  }
  window.addEventListener('scroll', wake, { passive: true })
  container.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return
    pointer = { x: e.clientX, y: e.clientY, angle: yaw, tilt }
    moved = false
    container.setPointerCapture(e.pointerId)
  })
  container.addEventListener('pointermove', (e) => {
    if (!pointer || !e.isPrimary) return
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y
    if (!moved && Math.hypot(dx, dy) > 5) {
      moved = true
    }
    if (!moved) return
    container.classList.add('turned')
    yaw = pointer.angle - (8 * dx) / container.clientWidth
    tilt = pointer.tilt + (7 * dy) / container.clientHeight
    wake()
  })
  container.addEventListener('pointerup', (e) => {
    if (!pointer || !e.isPrimary) return
    pointer = null
  })
  container.addEventListener('click', (e) => {
    if (!moved && e.detail) {
      const rect = canvas.getBoundingClientRect()
      const ray = new T.Raycaster()
      ray.setFromCamera(
        new T.Vector2(
          (2 * (e.clientX - rect.left)) / rect.width - 1,
          1 - (2 * (e.clientY - rect.top)) / rect.height,
        ),
        camera,
      )
      if (ray.intersectObject(model, true)[0]?.object === display.tube) {
        document.querySelector('.home .os-launch').click()
        return
      }
    }
    if (!moved || e.detail === 0) change()
    moved = false
  })
  container.addEventListener('lostpointercapture', () => {
    pointer = null
  })
  container.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      change()
      return
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      container.classList.add('turned')
      yaw += e.key === 'ArrowRight' ? -0.35 : 0.35
      e.preventDefault()
      wake()
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      container.classList.add('turned')
      tilt += e.key === 'ArrowUp' ? -0.3 : 0.3
      wake()
    }
    if (e.key === 'Home') {
      e.preventDefault()
      center()
    }
  })

  terminal.addEventListener('camera', (e) => {
    destination = e.detail ? 1 : 0
    if (!visible || reduce.matches) zoom = destination = 0
    wake()
  })
  const resize = new ResizeObserver(size)
  resize.observe(container)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) {
      if (!terminal.open) zoom = destination = 0
      lastFrame = 0
      size()
      wake()
    } else {
      cancelAnimationFrame(raf)
      raf = null
    }
  })
  visibility.observe(container)
  window.addEventListener('resize', size, { passive: true })
  reduce.addEventListener('change', () => {
    sizeKey = ''
    size()
    wake()
  })
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    cancelAnimationFrame(raf)
    raf = null
    container.classList.remove('ready')
    container.closest('.sequence')?.classList.remove('motion')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    sizeKey = ''
    renderer.shadowMap.needsUpdate = true
    size()
    wake()
    container.classList.add('ready')
  })
  size()
  container.classList.add('ready')
  wake()
  return { change, center }
}
