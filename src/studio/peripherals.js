import * as T from 'three'
import { mesh, box, texture } from './geometry'

const rows = [
  ['ESC', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '−', '+', ['DELETE', 2]],
  [['TAB', 1.5], 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', ['/', 1.5]],
  [['CAPS', 1.78], 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", ['RETURN', 2.22]],
  [['SHIFT', 2.24], 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '?', ['SHIFT', 1.76], '↑'],
  [['CTRL', 1.25], ['ALT', 1.25], ['◆', 1.25], ['', 6.25], '◆', 'ALT', '←', '↓', '→'],
]

export function keyboard(parent, m) {
  const frame = new T.Group()
  parent.add(frame)
  frame.position.set(-0.18, 0.19, 3.106)
  frame.rotation.order = 'YXZ'
  frame.rotation.y = 0.07
  frame.rotation.x = 0.071
  box(frame, m.groove, [4.568, 0.143, 1.44], [0, -0.083, 0], 0.038)
  box(frame, m.bone, [4.658, 0.196, 1.526], [0, 0.015, 0], 0.061)
  box(frame, m.cream, [4.635, 0.07, 1.513], [0, 0.104, 0], 0.032)
  box(frame, m.shadow, [4.37, 0.013, 1.384], [0, 0.14, 0.004], 0.006)
  box(frame, m.soot, [4.32, 0.017, 1.349], [0, 0.141, 0.004], 0.008)

  const legends = []
  const unit = 0.285
  let enter
  rows.forEach((line, row) => {
    let u = 0
    for (const item of line) {
      const [name, size] = typeof item === 'string' ? [item, 1] : item
      const x = (u + size / 2 - 7.5) * unit,
        z = (row - 2) * 0.267
      const mat = ['ESC', 'RETURN'].includes(name)
        ? m.orange
        : (size > 1 && name !== '') || (row === 4 && name) || name === '↑'
          ? m.grey
          : m.key
      const keycap = box(frame, mat, [unit * size - 0.015, 0.167, 0.247], [x, 0.214, z], 0.031, 2)
      const a = keycap.geometry.attributes.position
      for (let i = 0; i < a.count; i++) {
        const s = (a.getY(i) + 0.08) * 0.71
        a.setX(i, a.getX(i) * (1 - s / size))
        a.setZ(i, a.getZ(i) * (1 - s))
      }
      if (name === 'RETURN') {
        enter = keycap
        enter.userData.interactive = true
      }
      legends.push({ name, x, z, mat })
      u += size
    }
  })
  const map = texture(1800, 575, (c, w, h) => {
    for (const { name, x, z, mat } of legends) {
      c.fillStyle = mat === m.orange ? '#fff4db' : '#282722'
      c.font = 'bold ' + (name.length > 2 ? 22 : 33) + 'px Arial'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(name, w / 2 + (x * w) / 4.43, h / 2 + (z * h) / 1.417)
    }
  })
  const panel = mesh(
    frame,
    new T.PlaneGeometry(4.43, 1.417),
    new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false }),
    0,
    0.299,
    0,
  )
  panel.rotation.x = -Math.PI / 2
  return enter
}

export function mouse(parent, m) {
  const base = new T.Group()
  parent.add(base)
  base.position.set(2.778, 0, 2.217)
  base.rotation.y = -0.17
  box(base, m.dark, [0.793, 0.129, 1.19], [0, 0.075, 0], 0.06)
  box(base, m.bone, [0.835, 0.184, 1.249], [0, 0.157, 0], 0.089, 4)
  box(base, m.shadow, [0.813, 0.105, 1.21], [0, 0.228, 0], 0.052)
  box(base, m.cream, [0.825, 0.245, 0.857], [0, 0.302, 0.198], 0.12, 5).rotation.x = 0.105
  box(base, m.cream, [0.808, 0.134, 0.603], [0, 0.287, -0.314], 0.064, 4)
  box(base, m.shadow, [0.643, 0.07, 0.349], [0, 0.354, -0.357], 0.033)
  box(base, m.lip, [0.612, 0.086, 0.32], [0, 0.365, -0.355], 0.038)
}
