import { scrub } from '../sequence'
const cameraTracks = {
  move: [0, 0.33],
  release: [0.17, 0.365],
  fly: [0.345, 0.615],
  stage: [0.69, 0.942],
  explode: [0.51, 0.69, 0.746, 0.94],
  dark: [0.357, 0.53],
  annotate: [0.57, 0.647, 0.751, 0.81],
  exit: [0.004, 0.165],
  arrive: [0.757, 0.924],
  rise: [0.367, 0.604],
  spin: [0.535, 0.935],
  drop: [0.395, 0.577],
}
import * as T from 'three'
import { disk } from './disk'
import { play } from '../audio'

const blend = T.MathUtils.lerp
const ramp = (x, lo, hi) => T.MathUtils.smootherstep(x, lo, hi)
export function scrollReel(container, scene, reduce, wake) {
  const root = container.closest('.sequence')
  if (!root) return null
  const pin = root.querySelector('.pin')
  const canvas = container.querySelector('canvas')
  const chapter = root.querySelector('.chapter')
  const home = root.querySelector('.home')
  const hero = root.querySelector('.intro')
  const legend = document.createElement('div')
  legend.className = 'legend mono'
  legend.setAttribute('aria-hidden', 'true')
  legend.innerHTML =
    '<svg width="100%" height="100%"><path/><path/><circle r="4"/><circle r="4"/></svg><div><b>01</b> Pelindung logam</div><div><b>02</b> Cakram magnetik</div>'
  pin.append(legend)
  const paths = legend.querySelectorAll('path')
  const dots = legend.querySelectorAll('circle')
  const endpoints = [new T.Vector3(), new T.Vector3()]
  const diskette = disk()
  const part = diskette.group
  part.visible = false
  scene.add(part)
  let target = 0,
    p = 0,
    drawn = -1,
    enabled = false,
    desktop = false,
    position,
    switched = false
  function scroll() {
    if (!enabled) return
    const r = root.getBoundingClientRect()
    target = T.MathUtils.clamp(-r.top / (root.offsetHeight - pin.offsetHeight), 0, 1)
    if (r.bottom <= 0 || r.top >= window.innerHeight) p = target
  }
  window.addEventListener('scroll', scroll, { passive: true })

  const about = document.getElementById('tentang')
  const openAbout = () => {
    if (location.hash !== '#tentang') history.pushState(null, '', '#tentang')
    about.focus({ preventScroll: true })
    about.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth' })
  }
  document.querySelector('#open-about').onclick = openAbout
  let controller
  function travel(event) {
    if (!enabled || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    controller?.abort()
    const trip = (controller = new AbortController())
    const stop = () => trip.abort()
    for (const name of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'pagehide', 'hashchange']) {
      window.addEventListener(name, stop, { passive: true, signal: trip.signal })
    }
    const start = performance.now()
    const from = target
    function update(now) {
      if (trip.signal.aborted) return
      if (!enabled || document.hidden || !root.classList.contains('motion')) return stop()
      const seconds = (now - start) / 1000
      const progress = blend(from, 0.7, ramp(seconds, 0, 2.1)) + 0.3 * ramp(seconds, 2.48, 3.56)
      const top = root.offsetTop + (root.offsetHeight - pin.offsetHeight) * progress
      window.scrollTo({ top, behavior: 'instant' })
      if (seconds < 4.03) return requestAnimationFrame(update)
      stop()
      openAbout()
    }
    requestAnimationFrame(update)
  }
  home.querySelector('.scroll').addEventListener('click', travel)
  function resize() {
    desktop = window.innerWidth > 700
    const available = window.innerHeight
    const allow = !reduce.matches && available >= 475 && (desktop || available >= innerWidth * 1.65)
    root.classList.toggle('motion', allow)
    enabled = allow && home.offsetHeight <= available + 5
    root.classList.toggle('motion', enabled)
    const bounds = pin.getBoundingClientRect()
    const stage = container.getBoundingClientRect()
    const w = enabled ? bounds.width : stage.width,
      h = enabled ? bounds.height : stage.height
    const x = enabled ? stage.left - bounds.left : 0,
      y = enabled ? stage.top - bounds.top : 0
    position = {
      w,
      h,
      x: w / 2 - (x + stage.width / 2),
      y: h / 2 - (y + stage.height / 2),
      ratio: h / stage.height,
    }
    if (enabled) {
      Object.assign(canvas.style, { left: -x + 'px', top: -y + 'px', width: w + 'px', height: h + 'px' })
      scroll()
    } else {
      canvas.removeAttribute('style')
      target = p = 0
    }
    return position
  }
  const point = new T.Vector3()
  const look = new T.Vector3()
  let yaw = 0,
    tilt = 0,
    drag
  const handle = document.createElement('button')
  handle.className = 'disk-handle mono'
  handle.textContent = '↔ Seret 360° · Ketuk untuk buka profil'
  let rotated = false
  handle.hidden = true
  pin.append(handle)
  handle.onpointerdown = (e) => {
    if (!e.isPrimary) return
    rotated = false
    drag = { x: e.clientX, y: e.clientY, yaw, tilt }
    handle.setPointerCapture(e.pointerId)
  }
  handle.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return
    if (!rotated && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return
    rotated = true
    yaw = drag.yaw + ((e.clientX - drag.x) * 8) / handle.clientWidth
    tilt = drag.tilt + ((e.clientY - drag.y) * 7) / handle.clientHeight
    wake()
  }
  handle.onlostpointercapture = () => {
    drag = null
  }
  function reset() {
    yaw = tilt = 0
    wake()
  }
  handle.onclick = (e) => {
    if (!rotated || !e.detail) openAbout()
  }
  handle.onkeydown = (e) => {
    if (e.key === 'Home') reset()
    else if (e.key === 'ArrowRight') yaw += 0.3
    else if (e.key === 'ArrowLeft') yaw -= 0.3
    else if (e.key === 'ArrowUp') tilt -= 0.3
    else if (e.key === 'ArrowDown') tilt += 0.3
    else return
    e.preventDefault()
    wake()
  }
  function frame(camera, model, origin, dt, manual) {
    if (!position) return 0
    p = enabled ? blend(p, target, 1 - Math.exp(-dt * 17)) : 0
    if (Math.abs(target - p) < 0.0006) p = target
    const { w, h, x, y, ratio } = position
    const { move, release, fly, stage, explode, dark, annotate, exit, arrive, rise, spin, drop } = scrub(
      p,
      cameraTracks,
    )
    const focus = move - stage + manual.zoom * (1 - move)
    if (enabled) {
      camera.setViewOffset(
        w,
        h,
        x * (1 - focus),
        y * (1 - focus) + (desktop ? 0 : h * 0.057 * (move - stage)),
        w,
        h,
      )
    } else if (camera.view?.enabled) camera.clearViewOffset()
    if (p !== drawn) {
      drawn = p
      root.style.setProperty('--exit', exit)
      root.style.setProperty('--black', dark)
      root.style.setProperty('--arrive', arrive)
      root.style.setProperty('--pct', p)
      root.style.setProperty('--annotate', annotate)
      const profile = p > 0.82
      chapter.inert = !profile
      chapter.setAttribute('aria-hidden', String(!profile))
      home.inert = p > 0.15
      handle.hidden = !profile
      hero.style.visibility = p > 0.2 ? 'hidden' : ''
      if (!switched && p > 0.245 && p < 0.4) play('eject')
      switched = p > 0.245
    }
    const delta = manual.angle - 0.285
    const angle = 0.285 + Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - move) - 0.42 * fly
    const pitch = blend(manual.pitch, 0.295, move) + 0.053 * release - 0.342 * fly
    const base = manual.distance * ratio
    const factor = Math.max(1, (1.15 * h) / w)
    const close = blend(9.5 * Math.max(1, (0.86 * h) / w), 7.5 * factor, release)
    const final = desktop ? Math.max(7.1, (10.25 * h) / w) : Math.max(11.2, (6.18 * h) / w)
    const mid = Math.max(7.6, (8.35 * h) / w)
    const d = blend(blend(base, close, move), blend(mid, final, stage), fly)
    part.position.set(0.618, 1.072 + rise * 2.5, 0.845 + release * 1.77 + fly * 1.37)
    part.visible = p > 0.158
    part.rotation.order = 'YXZ'
    part.rotation.x = -Math.PI * 0.5 + 0.5 * Math.PI * fly - 0.19 * fly + 0.32 * explode + 0.09 * stage
    part.rotation.x += tilt * stage
    part.rotation.y = fly * (-0.42 - 0.75 * explode) + yaw * stage
    part.rotation.z = fly * (-0.235 + 0.16 * explode)
    diskette.separate(explode, Math.PI * 4 * spin)
    // Keep the disk in the slot until clear. The lens follows it up to the exploded view.
    point.set(0.618, 1.365, 1.69 + release * 0.86)
    point.lerp(part.position, fly)
    look.copy(origin).lerp(point, move)
    model.visible = p < 0.575
    model.position.y = -5.6 * drop
    if (move) camera.up.set(0, 1, 0)
    camera.position
      .set(
        d * Math.sin(angle) * Math.cos(pitch),
        d * Math.sin(pitch),
        d * Math.cos(angle) * Math.cos(pitch),
      )
      .add(look)
    camera.lookAt(look)
    if (manual.zoom && enabled) {
      const z = manual.zoom * (1 - move)
      const width = Math.min(0.97 * w, 1.13 * h, 960)
      const distance = (3.06 * h) / (2 * width * Math.tan((camera.fov * Math.PI) / 360))
      point.set(0, 2.82, 1.48 + distance)
      camera.position.lerp(point, z)
      point.set(0, 2.82, 1.48)
      camera.up.set(0, 1, 0)
      camera.lookAt(look.lerp(point, z))
    }
    if (annotate > 0.004) {
      part.updateMatrixWorld()
      camera.updateMatrixWorld()
      endpoints[0].set(-0.23, 0.47 + 0.152 * explode, 0.054 + 1.12 * explode)
      endpoints[1].set(0.48, -0.32, 0.005)
      endpoints.forEach((v, i) => {
        v.applyMatrix4(part.matrixWorld).project(camera)
        const px = (v.x + 1) * w * 0.5,
          py = (1 - v.y) * h * 0.5
        const start = i ? w * 0.92 : w * 0.08
        const above = i ? h * 0.845 : h * 0.155
        const bend = i ? Math.max(px + 24, start - w * 0.14) : Math.min(px - 24, start + w * 0.14)
        dots[i].setAttribute('cx', px)
        dots[i].setAttribute('cy', py)
        paths[i].setAttribute('d', 'M' + start + ' ' + above + ' H' + bend + ' L' + px + ' ' + py)
      })
    }
    return p
  }
  return {
    reset,
    get dragging() {
      return !!drag
    },
    resize,
    frame,
    scroll,
    get active() {
      return enabled
    },
    get seeking() {
      return Math.abs(target - p) > 0.0005
    },
    get t() {
      return p
    },
  }
}
