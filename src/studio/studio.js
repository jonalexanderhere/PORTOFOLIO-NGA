import * as T from 'three'
import { lights } from './materials'
import { computer } from './computer'
import { scrollReel } from './reel'
import { motion as reduce, orbit } from '../tour'

export function mountStudio(container, onChange) {
  const canvas = container.querySelector('canvas')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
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
  const reel = scrollReel(container, scene, reduce)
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
    entering = !reduce.matches
  let aim = 0,
    yaw = 0,
    lean = 0,
    tilt = 0,
    pointer = null,
    moved = false,
    mouseX = 0,
    mouseY = 0,
    parallaxX = 0,
    parallaxY = 0
  const look = new T.Vector3(0, 1.715, 1.21)
  let tourTime = 0,
    autoAngle = 0
  function takeControl() {
    yaw += autoAngle
    aim += autoAngle
    autoAngle = tourTime = 0
  }
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  const paint = (time) => {
    if (!visible) return
    const dt = lastFrame ? Math.max(0, Math.min(0.125, (time - lastFrame) / 1000)) : 0
    elapsed += dt
    lastFrame = time
    const easing = 1 - Math.exp(-dt * (pointer ? 25 : 7))
    yaw += (aim - yaw) * easing
    tilt += (lean - tilt) * easing
    const enter = entering && !reduce.matches ? Math.pow(Math.max(0, 1 - elapsed / 1.6), 3) : 0
    parallaxX += (mouseX - parallaxX) * easing
    parallaxY += (mouseY - parallaxY) * easing
    if (
      !reduce.matches &&
      !pointer &&
      !container.classList.contains('turned') &&
      !reel?.t &&
      document.querySelector('#boot').hidden
    )
      tourTime += dt
    autoAngle = reduce.matches ? 0 : orbit(tourTime, 10, 3.4)
    const movement = reduce.matches || pointer ? 0 : 0.082 * Math.sin(0.86 * elapsed) + parallaxX
    const angle = 0.546 + yaw + autoAngle + movement + enter * 0.23
    const pitch =
      0.282 + tilt + (reduce.matches ? 0 : 0.01 * Math.sin(elapsed * 0.91) + parallaxY + 0.032 * enter)
    const tight = Math.min(1, Math.abs(wrap(yaw + autoAngle)) * 1.15)
    const d = distance * (1 + 0.152 * tight + 0.48 * Math.max(0, pitch - 0.285) + 0.04 * enter)
    camera.position
      .set(d * Math.sin(angle) * Math.cos(pitch), d * Math.sin(pitch), d * Math.cos(angle) * Math.cos(pitch))
      .add(look)
    camera.lookAt(look)
    key.position.y = 0.214 - (reduce.matches ? 0 : Math.max(0, 0.057 - 0.26 * (elapsed - flash)))
    const progress =
      reel?.frame(camera, model, look, dt, elapsed, { angle, pitch, distance: d }, parallaxX, parallaxY) ?? 0
    const pose = progress > 0.15 ? (compact ? Math.round(progress * 40) : progress) : 0
    if (pose !== shadowPose || (!compact && progress >= 0.575)) {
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
      reduce.matches ||
      t - lastFrame >=
        (pointer || reel?.seeking || Math.abs(aim - yaw) > 0.01 ? (compact ? 26 : 12) : 1000 / 36)
    )
      paint(t)
    if (!reduce.matches || Math.abs(aim - yaw) > 0.0004 || Math.abs(lean - tilt) > 0.0004)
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
    takeControl()
    container.classList.remove('turned')
    aim = yaw - wrap(yaw)
    lean = 0
    wake()
  }
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || !visible || reduce.matches) return
      mouseX = pointer ? 0 : (e.clientX / window.innerWidth - 0.5) * 0.147
      mouseY = pointer ? 0 : (0.5 - e.clientY / window.innerHeight) * 0.063
    },
    { passive: true },
  )
  container.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return
    entering = false
    pointer = { x: e.clientX, y: e.clientY, angle: yaw + autoAngle, tilt }
    moved = false
    container.setPointerCapture(e.pointerId)
  })
  container.addEventListener('pointermove', (e) => {
    if (!pointer || !e.isPrimary) return
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y
    if (!moved && Math.hypot(dx, dy) > 5) {
      takeControl()
      moved = true
    }
    if (!moved) return
    container.classList.add('turned')
    aim = pointer.angle - (5.2 * dx) / container.clientWidth
    lean = T.MathUtils.clamp(pointer.tilt + (1.5 * dy) / container.clientHeight, -0.134, 0.36)
    wake()
  })
  container.addEventListener('pointerup', (e) => {
    if (!pointer || !e.isPrimary) return
    pointer = null
  })
  container.addEventListener('click', (e) => {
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
      takeControl()
      container.classList.add('turned')
      aim += e.key === 'ArrowRight' ? -0.35 : 0.35
      e.preventDefault()
      wake()
    }
    if (e.key === 'Home') {
      e.preventDefault()
      center()
    }
  })

  const resize = new ResizeObserver(size)
  resize.observe(container)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) {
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
    autoAngle = tourTime = 0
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
