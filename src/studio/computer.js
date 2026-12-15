import * as T from 'three'
import { box, mesh, print, profile, pipe, batch } from './geometry'
import { materials, ground } from './materials'
import { crt } from './display'
import { keyboard, mouse } from './peripherals'

export function computer() {
  const all = new T.Group()
  const shell = new T.Group()
  all.add(shell)
  const m = materials()
  const y = 2.42,
    screenY = 2.82,
    offset = screenY - y
  const shape = (mat, rings) => mesh(shell, profile(rings), mat, 0, y, 0)
  const ring = (w, h, r, z) => [w, h, r, z, 0, offset]

  // Tapered die, seam and the front moulding.
  shape(m.shell, [
    [0.01, 0.01, 0.004, -1.624],
    [3.05, 3.42, 0.12, -1.624],
    [3.18, 3.55, 0.18, -1.613],
    [3.25, 3.62, 0.195, -1.574],
    [3.29, 3.66, 0.21, -1.506],
    [3.8, 4.11, 0.19, 0.64],
    [3.8, 4.11, 0.19, 0.84],
    [3.796, 4.106, 0.19, 0.864],
    [3.775, 4.085, 0.18, 0.881],
    [3.73, 4.04, 0.18, 0.89],
  ])
  box(shell, m.shell, [3, 3.35, 0.1], [0, y, -1.575], 0.048)
  box(shell, m.groove, [3.74, 4.05, 0.12], [0, y, 0.89], 0.05)
  shape(m.cream, [
    [3.75, 4.06, 0.18, 0.91],
    [3.792, 4.102, 0.19, 0.927],
    [3.8, 4.11, 0.19, 0.95],
    [3.8, 4.11, 0.19, 1.53],
    [3.795, 4.105, 0.19, 1.57],
    [3.77, 4.08, 0.19, 1.62],
    [3.718, 4.028, 0.18, 1.652],
    [3.652, 3.962, 0.164, 1.67],
    [3.58, 3.89, 0.16, 1.674],
    ring(3.342, 2.697, 0.253, 1.674),
    ring(3.295, 2.65, 0.24, 1.67),
    ring(3.26, 2.615, 0.23, 1.658),
    ring(3.21, 2.56, 0.22, 1.637),
  ])
  shape(m.bone, [
    ring(3.21, 2.56, 0.22, 1.637),
    ring(3.026, 2.35, 0.214, 1.528),
    ring(2.994, 2.318, 0.21, 1.52),
  ])
  shape(m.groove, [ring(2.994, 2.318, 0.21, 1.52), ring(2.968, 2.292, 0.205, 1.503)])
  shape(m.soot, [
    ring(2.968, 2.292, 0.205, 1.503),
    ring(2.895, 2.227, 0.2, 1.486),
    ring(2.866, 2.198, 0.21, 1.463),
    ring(2.866, 2.198, 0.21, 1.265),
    ring(0.01, 0.01, 0.003, 1.255),
  ])
  const display = crt(shell, screenY)
  // Drive bay, spring-loaded eject button and activity light.
  box(shell, m.lip, [1.784, 0.175, 0.037], [0.618, 1.067, 1.67], 0.018)
  box(shell, m.groove, [1.76, 0.156, 0.046], [0.618, 1.07, 1.67], 0.022)
  box(shell, m.black, [1.735, 0.103, 0.039], [0.618, 1.072, 1.682], 0.017)
  box(shell, m.soot, [1.552, 0.023, 0.032], [0.61, 1.054, 1.69], 0.009)
  box(shell, m.shadow, [0.28, 0.09, 0.025], [1.345, 0.838, 1.672], 0.01)
  box(shell, m.bone, [0.24, 0.076, 0.053], [1.344, 0.841, 1.685], 0.016)
  box(shell, m.dark, [0.14, 0.059, 0.017], [0.925, 0.84, 1.677], 0.008)
  box(shell, m.lamp, [0.109, 0.036, 0.02], [0.925, 0.84, 1.68], 0.009)
  box(shell, m.shadow, [0.57, 0.482, 0.024], [-1.28, 1.01, 1.678], 0.012)
  box(shell, m.lip, [0.546, 0.456, 0.027], [-1.28, 1.014, 1.68], 0.012)
  print(shell, [0.473, 0.368], [-1.28, 1.014, 1.695], (c, w, h) => {
    c.fillStyle = '#201f1d'
    c.translate(w * 0.5, h * 0.334)
    c.rotate(0.04)
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4)
      c.fillRect(-22, -21, 44, 117)
    }
    c.resetTransform()
    c.font = '900 111px Arial'
    c.textAlign = 'center'
    c.fillText('NGA', w / 2, h * 0.98)
  })
  print(shell, [0.5, 0.118], [-0.618, 0.834, 1.677], (c, w, h) => {
    c.fillStyle = '#4d493f'
    c.font = 'bold 96px monospace'
    c.fillText('SYS–01', 5, h * 0.8)
  })

  // The recessed underside, feet and front grille.
  box(shell, m.groove, [3.42, 0.28, 2.82], [0, 0.344, 0.055], 0.097)
  box(shell, m.bone, [3.35, 0.54, 2.1], [0, 0.472, -0.445], 0.12)
  box(shell, m.bone, [3.45, 0.31, 3.016], [0, 0.204, 0.021], 0.082)
  box(shell, m.soot, [3.35, 0.1, 2.87], [0, 0.05, 0.03], 0.045)
  for (let i = 0; i < 30; i++) {
    box(shell, m.cream, [0.051, 0.169, 0.018], [-1.39 + i * 0.079, 0.187, 1.532], 0.008, 1)
    box(shell, m.dark, [0.043, 0.158, 0.019], [-1.393 + i * 0.079, 0.191, 1.536], 0.007, 1)
  }
  box(shell, m.shadow, [0.271, 0.139, 0.016], [1.285, 0.205, 1.534], 0.006)
  box(shell, m.orange, [0.244, 0.124, 0.039], [1.285, 0.21, 1.55], 0.014)

  // Cooling channels recessed into the sloping walls.
  for (const side of [-1, 1]) {
    const panel = new T.Group()
    shell.add(panel)
    panel.rotation.y = side * (Math.PI / 2 + 0.1183)
    panel.position.set(side * 1.824, y, 0)
    for (let i = 0; i < 16; i++) {
      const x = side * (0.08 + i * 0.082)
      box(panel, m.lip, [0.056, 0.573, 0.016], [x, 1.398, 0.001], 0.007, 1)
      box(panel, m.groove, [0.051, 0.556, 0.02], [x, 1.405, 0.002], 0.009, 1)
      box(panel, m.soot, [0.035, 0.542, 0.026], [x + 0.005, 1.411, 0.002], 0.011, 1)
    }
    for (let i = 0; i < 18; i++) {
      const x = side * (-0.199 + i * 0.092)
      box(panel, m.lip, [0.065, 0.28, 0.018], [x, -1.466, 0.001], 0.008, 1)
      box(panel, m.dark, [0.054, 0.265, 0.024], [x, -1.459, 0.001], 0.008, 1)
    }
    for (const v of [1, -1]) {
      const screw = mesh(
        panel,
        new T.CylinderGeometry(0.048, 0.048, 0.017, 18),
        m.groove,
        -side * 0.425,
        v * 1.67,
        0.001,
      )
      screw.rotation.x = Math.PI / 2
      const head = mesh(
        panel,
        new T.CylinderGeometry(0.032, 0.032, 0.023, 18),
        m.steel,
        -side * 0.425,
        v * 1.67,
        0.001,
      )
      head.rotation.x = Math.PI / 2
      box(panel, m.dark, [0.041, 0.011, 0.018], [-side * 0.425, v * 1.67, 0.009]).rotation.z = 0.84
    }
    // Individual serial plate
    const label = print(panel, [1.071, 0.504], [0.472 * side, -0.741, 0.006], (c, w, h) => {
      c.fillStyle = '#e0dece'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#22211e'
      c.fillRect(24, 19, 464, 44)
      c.fillStyle = '#eeede7'
      c.font = 'bold 28px monospace'
      c.fillText('NGA   /   PERSONAL SYSTEM', 39, 51)
      c.fillStyle = '#111'
      for (let x = 26; x < 484; x += 5) {
        const width = 1 + Math.floor((Math.sin(x * x) + 1) * 3)
        c.fillRect(x, 90, width, 92)
        x += width
      }
      c.font = '23px monospace'
      c.fillText('SN   00-148-NA    A01     220V', 26, 219)
    })
    label.rotation.z = -0.013
    if (side === 1) {
      const sticker = print(panel, [1.1, 0.45], [0.463, -0.15, 0.008], (c, w, h) => {
        c.fillStyle = '#ff5b11'
        c.fillRect(0, 0, w, h)
        c.lineWidth = 8
        c.strokeStyle = '#171510'
        c.beginPath()
        c.moveTo(96, 34)
        c.lineTo(168, 166)
        c.lineTo(26, 166)
        c.closePath()
        c.stroke()
        c.fillStyle = '#171510'
        c.font = '900 88px Arial'
        c.fillText('!', 82, 145)
        c.font = '900 52px Arial'
        c.fillText('CAUTION', 206, 78)
        c.fillRect(207, 91, 270, 5)
        c.font = 'bold 25px monospace'
        c.fillText('HIGH VOLTAGE', 206, 130)
        c.fillText('DO NOT OPEN', 206, 161)
      })
      sticker.rotation.z = 0.018
    }
  }
  const top = new T.Group()
  shell.add(top)
  top.rotation.x = -Math.atan(0.225 / 2.146)
  top.position.set(0, 4.408, 0)
  for (let i = 0; i < 27; i++) {
    const x = (i - 13) * 0.095
    box(top, m.cream, [0.062, 0.015, 0.655], [x, 0.002, -0.722], 0.007, 1)
    box(top, m.groove, [0.055, 0.019, 0.644], [x, 0.003, -0.727], 0.007, 1)
  }
  box(top, m.bone, [1.295, 0.022, 0.286], [0, 0.005, 0.13], 0.01)
  box(top, m.shadow, [1.25, 0.027, 0.256], [0, 0.009, 0.13], 0.012)
  box(top, m.dark, [1.17, 0.028, 0.186], [0, 0.012, 0.128], 0.01)

  // Back service panel and sockets are visible even when the computer is turned all the way around.
  box(shell, m.groove, [2.72, 0.798, 0.02], [0, 1.321, -1.631], 0.009)
  box(shell, m.bone, [2.68, 0.757, 0.025], [0, 1.321, -1.636], 0.011)
  for (let i = -1; i < 2; i++) {
    box(shell, m.dark, [0.572, 0.262, 0.048], [i * 0.8, 1.34, -1.65], 0.021)
    box(shell, m.steel, [0.494, 0.193, 0.051], [i * 0.8, 1.34, -1.662], 0.019)
    box(shell, m.soot, [0.439, 0.157, 0.055], [i * 0.8, 1.34, -1.67], 0.019)
  }
  for (let i = 0; i < 11; i++) {
    box(shell, m.groove, [2.387, 0.041, 0.019], [0, 2.368 + i * 0.098, -1.628], 0.009, 1)
  }
  box(shell, m.cream, [2.25, 0.274, 0.027], [0, 3.792, -1.63], 0.01)
  box(shell, m.dark, [2.134, 0.216, 0.029], [0, 3.79, -1.638], 0.01)

  const key = keyboard(shell, m)
  mouse(shell, m)
  const cables = [
    pipe(
      shell,
      m.soot,
      [
        [1.45, 0.17, 0.98],
        [2.32, 0.046, 0.39],
        [3.12, 0.042, -0.14],
        [3.594, 0.042, 0.08],
        [3.683, 0.042, 0.54],
        [3.14, 0.053, 1.049],
        [2.92, 0.177, 1.67],
      ],
      0.066,
    ),
    pipe(
      shell,
      m.soot,
      [
        [-0.927, 0.233, 2.464],
        [-1.22, 0.046, 2.06],
        [-2.06, 0.047, 2.03],
        [-2.596, 0.05, 1.644],
        [-2.66, 0.05, 0.967],
        [-2.42, 0.057, 0.34],
        [-2.43, 0.066, -0.244],
        [-1.31, 0.149, -1.18],
      ],
      0.084,
    ),
  ]
  ground(all, cables)
  batch(shell)
  return { model: all, display, key }
}
