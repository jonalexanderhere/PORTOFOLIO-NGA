import { lanyard } from './lanyard'
import * as T from 'three'
import { box, mesh, pipe, print, batch, texture } from './geometry'

const mix = T.MathUtils.lerp
const curve = T.MathUtils.smootherstep
const tau = Math.PI * 2
function mount(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  if (parent) parent.add(g)
  g.position.set(x, y, z)
  g.rotation.order = 'YXZ'
  return g
}
function plate(group, m, w, h, d, x = 0, y = 0, z = 0, b = 0.02) {
  return box(group, m, [w, h, d], [x, y, z], b)
}
function cylinder(group, m, r, d, x, y, z) {
  const obj = mesh(group, new T.CylinderGeometry(r, r, d, 88), m, x, y, z)
  obj.rotation.x = Math.PI / 2
  return obj
}
function band(group, m, r, t, z, x = 0, y = 0) {
  return mesh(group, new T.TorusGeometry(r, t, 10, 96), m, x, y, z)
}
function surface(color, roughness = 0.52) {
  return new T.MeshStandardMaterial({ color, roughness })
}
function label(group, w, h, x, y, z, draw, res = 768) {
  const obj = print(group, [w, h], [x, y, z], draw, 0, res)
  obj.material.roughness = 0.48
  return obj
}
function screen(group, img, w, h, y, z) {
  const map = new T.Texture(img)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.needsUpdate = true
  return mesh(group, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), 0, y, z)
}
function barcode(ctx, x, y, w, h) {
  for (let i = 0; i < w; ) {
    const thick = 1 + Math.round(6 * Math.abs(Math.cos(i * 7)))
    ctx.fillRect(x + i, y, thick, h)
    i += thick + 2 + (i % 6)
  }
}
// A brushed, satin finish with two softboxes and a dark strip reflected across the bevel.
function alloy(color) {
  const map = texture(512, 512, (c, w, h) => {
    const gradient = c.createLinearGradient(12, 0, w, h * 0.29)
    const stops = [
      '#23201d',
      '#a1907b',
      '#fefefe',
      '#6b6666',
      '#302e2b',
      '#edebe3',
      '#ffffff',
      '#aaa8a4',
      '#565450',
      '#f7f1e9',
      '#242322',
    ]
    stops.forEach((v, i) => gradient.addColorStop(i / (stops.length - 1), v))
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < h; i++) {
      c.fillStyle = 'rgba(36,32,27,' + (0.046 + 0.046 * Math.sin(i * i)) + ')'
      c.fillRect(0, i, w, 1)
    }
  })
  return new T.MeshMatcapMaterial({ matcap: map, color })
}

export function createModels() {
  const ivory = surface(0xf7f2e4),
    coal = surface(0x262523),
    dark = surface(0x100f0d)
  const gray = surface(0x625f59),
    stone = surface(0xb9b2a7, 0.36),
    paper = surface(0xfffdf4)
  const orange = surface(0xff5211, 0.34),
    rust = surface(0xb52c05)
  const steel = alloy(0xffffff),
    gold = alloy(0xffc479)
  const ink = '#171614',
    red = '#ff510e',
    white = '#f7f3e7'

  function pass([image]) {
    const group = mount(),
      holder = mount(group, 0, -0.185)
    plate(holder, coal, 2.38, 3.24, 0.13, 0, 0, 0, 0.064)
    plate(holder, gray, 2.33, 3.19, 0.07, 0, 0, 0.058, 0.033)
    plate(holder, ivory, 2.26, 3.12, 0.054, 0, 0, 0.08, 0.025)
    label(holder, 2.19, 3.04, 0, 0, 0.109, (c, w, h) => {
      c.fillStyle = white
      c.fillRect(0, 0, w, h)
      c.drawImage(image, 0, 72, image.naturalWidth, image.naturalWidth * 0.93, 12, 104, w - 24, 685)
      c.fillStyle = ink
      c.font = 'italic 1000 64px Arial'
      c.fillText('NGA', 12, 76)
      c.fillStyle = red
      c.fillRect(172, 27, 17, 17)
      c.fillStyle = ink
      c.font = 'bold 31px monospace'
      c.fillText('INDONESIA', 576, 67)
      c.font = '80px Anton, sans-serif'
      c.fillText('NAURA GHIFARI AZHAR', 12, 897, w - 24)
      c.font = 'bold 30px monospace'
      c.fillText('CYBER ENTHUSIAST', 15, 951)
      barcode(c, 18, 989, 489, 60)
      c.fillStyle = red
      for (let i = 0; i < 5; i++) {
        c.save()
        c.translate(570 + i * 35, 989)
        c.transform(1, 0, -0.32, 1, 0, 0)
        c.fillRect(0, 0, 24, 60)
        c.restore()
      }
    })
    plate(holder, steel, 0.49, 0.35, 0.1, 0, 1.68, 0.085, 0.048)
    plate(holder, coal, 0.385, 0.28, 0.07, 0, 1.75, 0.13, 0.035)
    plate(holder, orange, 0.34, 0.345, 0.09, 0, 1.842, 0.158, 0.03)
    for (let i = 0; i < 6; i++) plate(holder, rust, 0.325, 0.009, 0.012, 0, 1.77 + i * 0.037, 0.202, 0)
    band(holder, steel, 0.214, 0.034, 0.138, 0, 2.112)
    band(holder, steel, 0.216, 0.022, 0.19, 0, 2.112)
    cylinder(holder, steel, 0.084, 0.06, 0, 1.722, 0.215)
    cylinder(holder, coal, 0.034, 0.064, 0, 1.722, 0.216)
    plate(holder, coal, 0.36, 0.24, 0.12, 0, 2.35, 0.16, 0.035)
    plate(holder, steel, 0.37, 0.055, 0.135, 0, 2.32, 0.16, 0.02)
    const back = label(holder, 2.16, 3, 0, 0, -0.067, (c, w, h) => {
      c.fillStyle = ink
      c.fillRect(0, 0, w, h)
      c.fillStyle = red
      c.fillRect(0, 0, w, 24)
      c.font = 'italic 900 162px Arial'
      c.fillText('NGA', 45, 212)
      c.fillStyle = white
      c.font = 'bold 44px monospace'
      c.fillText('FOUNDER', 45, 373)
      c.font = '36px monospace'
      c.fillText('PhoenixCySec', 45, 440)
      c.fillText('Inspira Tech', 45, 495)
      c.font = 'bold 44px monospace'
      c.fillText('MEMBER', 45, 627)
      c.font = '36px monospace'
      c.fillText('Lampung CySec', 45, 692)
      barcode(c, 45, 867, 665, 108)
    })
    back.rotation.y = Math.PI
    batch(holder)
    return {
      group,
      ...lanyard(group),
      extent: 5.76,
      width: 3.72,
      pose(p, x, y, hover, sway = 0) {
        group.rotation.set(0.065, 0.18, -0.132 + sway, 'YXZ')
        group.position.set(-sway * 0.6, -0.64, 0)
      },
    }
  }

  function token() {
    const group = mount()
    cylinder(group, steel, 1.415, 0.229, 0, 0, 0)
    for (let i = 0; i < 116; i++) {
      const a = (i * tau) / 116
      plate(
        group,
        steel,
        0.043,
        0.031,
        0.21,
        1.414 * Math.sin(a),
        1.414 * Math.cos(a),
        0,
        0.007,
      ).rotation.z = -a
    }
    for (const s of [-1, 1]) {
      cylinder(group, coal, 1.342, 0.026, 0, 0, s * 0.118)
      band(group, steel, 1.352, 0.049, s * 0.126)
      band(group, steel, 0.974, 0.023, s * 0.146)
      cylinder(group, orange, 0.947, 0.038, 0, 0, s * 0.138)
      const lettering = label(group, 2.67, 2.67, 0, 0, s * 0.139, (c, w, h) => {
        c.translate(w / 2, h / 2)
        c.fillStyle = white
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = 'bold 36px monospace'
        for (const [words, dir] of [
          ['NAURA GHIFARI AZHAR', 1],
          ['CYBER ENTHUSIAST', -1],
        ]) {
          ;[...words].forEach((char, i) => {
            c.save()
            c.rotate((i - (words.length - 1) / 2) * 0.131 * dir)
            c.fillText(char, 0, -dir * 335)
            c.restore()
          })
        }
        c.fillStyle = red
        for (const a of [-345, 321]) c.fillRect(a, -12, 24, 24)
      })
      if (s < 0) lettering.rotation.y = Math.PI
      const emblem = mount(group)
      if (s < 0) emblem.rotation.y = Math.PI
      const rows = [
        '0011111100',
        '0111111110',
        '1111111111',
        '1111111111',
        '1000110001',
        '1000110001',
        '1111001111',
        '0111111110',
        '0010110100',
        '0010110100',
      ]
      rows.forEach((row, j) =>
        [...row].forEach((cell, i) => {
          if (cell === '1')
            plate(emblem, coal, 0.136, 0.136, 0.067, (i - 4.5) * 0.133, (4.5 - j) * 0.133, 0.183, 0.006)
        }),
      )
    }
    batch(group)
    return {
      group,
      extent: 3.64,
      width: 3.65,
      pose(p, x, y) {
        group.rotation.set(
          -0.21 + y * 0.4,
          -2.95 + 2.56 * curve(p, 0.025, 0.47) + 1.5 * curve(p, 0.44, 0.93) + x * 0.8,
          0.19 - 0.41 * p,
          'YXZ',
        )
      },
    }
  }

  function folder(images) {
    const group = mount()
    plate(group, rust, 3.1, 2.02, 0.12, 0, 0, -0.28, 0.055)
    plate(group, rust, 1.24, 0.47, 0.107, -0.93, 0.999, -0.28, 0.05)
    plate(group, orange, 3.1, 0.135, 0.65, 0, -0.948, 0.0, 0.05)
    const sheets = images.map((img, i) => {
      const leaf = mount(group)
      plate(leaf, paper, 2.82, 1.85, 0.009, 0, 0.901, 0, 0.002)
      const ratio = img.naturalWidth / img.naturalHeight
      const h = Math.min(1.72, 2.68 / ratio)
      const thumbnail = document.createElement('canvas')
      thumbnail.width = Math.round(256 * Math.min(1, ratio))
      thumbnail.height = Math.round(thumbnail.width / ratio)
      thumbnail.getContext('2d').drawImage(img, 0, 0, thumbnail.width, thumbnail.height)
      screen(leaf, thumbnail, h * ratio, h, 0.902, 0.006)
      return leaf
    })
    const lid = mount(group, 0, -0.93, 0.28)
    plate(lid, orange, 3.12, 1.65, 0.086, 0, 0.8, 0, 0.042)
    label(lid, 1.6, 0.68, -0.55, 1.037, 0.046, (c, w, h) => {
      c.fillStyle = white
      c.fillRect(0, 0, w, h)
      c.fillStyle = ink
      c.font = '168px Anton, sans-serif'
      c.fillText('ARSIP   25', 26, 195)
      barcode(c, 27, 228, 702, 63)
    })
    for (let j = 0; j < 3; j++) plate(lid, rust, 2.98, 0.022, 0.009, 0, 0.092 + 0.053 * j, 0.044, 0.004)
    batch(lid)
    return {
      group,
      extent: 4.22,
      width: 4.48,
      pose(p, x, y, hover) {
        const open =
          curve(p, 0.09, 0.56) * (0.86 + 0.075 * Math.sin(group.userData.clock * 1.8)) + 0.14 * hover
        group.rotation.set(
          0.16 + 0.22 * open - 0.18 * y,
          -0.71 + 0.95 * p + 0.48 * x,
          -0.18 + 0.13 * p,
          'YXZ',
        )
        group.position.y = 0.04 - open * 0.43
        lid.rotation.x = 0.12 + 0.68 * open
        sheets.forEach((sheet, i) => {
          const fraction = i / (sheets.length - 1)
          sheet.position.set(
            (fraction - 0.5) * 0.56 * open,
            -0.9 + (1.12 - 0.76 * fraction) * open,
            -0.18 + 0.36 * fraction,
          )
          sheet.rotation.set(-0.16 + fraction * 0.36 * open, 0, (0.5 - fraction) * 0.87 * open)
        })
      },
    }
  }

  function laptop([image], el) {
    const group = mount()
    const sign = el.closest('a').matches(':first-child') ? 1 : el.closest('a').matches(':last-child') ? -1 : 0
    const deck = mount(group, 0, -0.69, -0.91)
    plate(deck, gray, 3.8, 0.119, 2.17, 0, -0.041, 1.025, 0.055)
    plate(deck, stone, 3.84, 0.085, 2.19, 0, 0.016, 1.025, 0.04)
    plate(deck, steel, 3.82, 0.038, 2.17, 0, 0.011, 1.025, 0.017)
    plate(deck, dark, 3.34, 0.026, 1.074, 0, 0.059, 0.746, 0.013)
    plate(deck, gray, 1.29, 0.018, 0.646, 0, 0.056, 1.693, 0.009)
    plate(deck, stone, 1.271, 0.018, 0.625, 0, 0.062, 1.693, 0.008)
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 16; col++) {
        const space = row === 5 && col === 5
        if (row === 5 && col > 5 && col < 11) continue
        const piece = plate(
          deck,
          row === 0 && col === 0 ? orange : coal,
          space ? 1.22 : 0.188,
          0.058,
          0.153,
          (col - 7.5 + (space ? 2.5 : 0)) * 0.205,
          0.084,
          0.31 + row * 0.174,
          0.018,
        )
        if (row < 5)
          plate(deck, stone, 0.033, 0.003, 0.012, piece.position.x, 0.114, piece.position.z, 0.001)
      }
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 22; i++)
        plate(deck, gray, 0.104, 0.006, 0.015, s * 1.79, 0.06, 0.27 + i * 0.045, 0)
      for (let i = 0; i < 3; i++)
        plate(deck, dark, 0.018, 0.045, 0.189, s * 1.898, -0.046, 0.22 + i * 0.33, 0.008)
    }
    plate(deck, coal, 2.74, 0.146, 0.154, 0, 0.092, 0.025, 0.058)
    batch(deck)
    const lid = mount(deck, 0, 0.137, -0.022)
    plate(lid, stone, 3.84, 1.976, 0.104, 0, 0.979, 0, 0.052)
    plate(lid, dark, 3.792, 1.933, 0.038, 0, 0.981, 0.05, 0.019)
    screen(lid, image, 3.63, (3.63 * image.naturalHeight) / image.naturalWidth, 1.02, 0.071)
    cylinder(lid, gray, 0.018, 0.016, 0, 1.897, 0.07)
    label(
      lid,
      0.44,
      0.058,
      0,
      0.112,
      0.072,
      (c, w, h) => {
        c.fillStyle = white
        c.font = 'bold 83px monospace'
        c.textAlign = 'center'
        c.fillText('N G A', w / 2, 80)
      },
      768,
    )
    return {
      group,
      extent: 3.81,
      width: 5.45,
      pose(p, x, y, hover) {
        const open = curve(p, 0.04, 0.405 + (sign < 0 ? 0.064 : 0))
        lid.rotation.x = 1.558 - open * 1.717 - 0.06 * hover
        group.rotation.set(
          0.224 - 0.083 * y + 0.148 * (1 - open),
          sign * (0.79 - 0.47 * open - 0.5 * (p - 0.49)) + 0.28 * x,
          -0.04 * sign * (1 - open),
          'YXZ',
        )
        group.position.set(0, -0.17 + 0.57 * (1 - open), 0.44 * hover)
      },
    }
  }

  function chip() {
    const group = mount(),
      base = mount(group),
      core = mount(group)
    plate(base, coal, 1.925, 1.925, 0.198, 0, 0, 0, 0.056)
    plate(base, dark, 1.68, 1.68, 0.086, 0, 0, 0.1, 0.035)
    for (let i = 0; i < 4; i++) {
      const side = mount(base)
      side.rotation.z = (i * Math.PI) / 2
      for (let j = 0; j < 16; j++) {
        const x = (j - 7.5) * 0.106
        plate(side, gold, 0.059, 0.207, 0.062, x, 1.033, 0, 0.012)
        plate(side, gold, 0.059, 0.069, 0.25, x, 1.102, -0.094, 0.014)
        plate(side, gold, 0.059, 0.193, 0.047, x, 1.184, -0.197, 0.014)
      }
      for (let j = 0; j < 10; j++)
        plate(side, steel, 0.051, 0.091, 0.035, (j - 4.5) * 0.117, 0.758, 0.147, 0.007)
    }
    plate(base, orange, 1.239, 1.239, 0.045, 0, 0, 0.149, 0.015)
    plate(core, steel, 1.435, 1.435, 0.116, 0, 0, 0.218, 0.055)
    plate(core, coal, 1.283, 1.283, 0.043, 0, 0, 0.274, 0.021)
    label(core, 1.2, 1.2, 0, 0, 0.301, (c, w, h) => {
      c.fillStyle = white
      c.font = 'bold 56px monospace'
      c.fillText('NGA  /  01', 58, 101)
      c.font = '202px Anton, sans-serif'
      c.fillText('SHA', 52, 368)
      c.fillStyle = red
      c.fillText('256', 52, 603)
      c.fillStyle = white
      barcode(c, 65, 658, 625, 56)
    })
    cylinder(base, orange, 0.062, 0.034, -0.823, 0.82, 0.108)
    batch(base)
    return {
      group,
      extent: 3.62,
      width: 4.2,
      pose(p, x, y, hover) {
        group.rotation.set(-0.53 + 0.32 * y, 0.77 - 0.96 * p + x * 0.44, -0.8 + 0.74 * p, 'YXZ')
        core.position.z =
          0.46 * (1 - curve(p, 0.06, 0.53)) + 0.31 * hover + 0.16 * Math.sin(group.userData.clock) ** 2
      },
    }
  }

  function cable() {
    const group = mount(),
      plug = mount(group)
    const plastic = surface(0xe3ddd1, 0.24)
    // Ethernet plug and strain relief. Its contact row faces the viewer.
    plate(plug, plastic, 1.75, 1.73, 0.956, 0, 0.366, 0, 0.093)
    plate(plug, gray, 1.539, 0.956, 0.08, 0, 0.683, 0.468, 0.026)
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.188
      plate(plug, dark, 0.14, 0.869, 0.095, x, 0.754, 0.482, 0.042)
      plate(plug, gold, 0.105, 0.815, 0.101, x, 0.806, 0.542, 0.041)
      plate(plug, steel, 0.102, 0.228, 0.104, x, 0.263, 0.506, 0.024)
    }
    plate(plug, coal, 1.3, 0.134, 0.029, 0, -0.022, 0.482, 0.012)
    plate(plug, plastic, 0.58, 1.337, 0.143, 0, 0.38, -0.691, 0.054).rotation.x = 0.28
    plate(plug, rust, 1.821, 0.12, 1.064, 0, -0.394, 0, 0.055)
    plate(plug, orange, 1.86, 0.586, 1.159, 0, -0.739, 0, 0.097)
    for (let i = 0; i < 5; i++) {
      plate(plug, orange, 1.6 - 0.175 * i, 0.171, 1.128 - i * 0.096, 0, -1.161 - i * 0.204, 0, 0.081)
    }
    pipe(
      plug,
      orange,
      [
        [0, -0.839, 0],
        [0, -2.04, 0],
        [-0.28, -2.79, 0],
        [0.041, -3.65, 0],
        [2, -4.25, 0],
      ],
      0.651,
      48,
    )
    label(plug, 1.422, 0.313, 0, -0.736, 0.584, (c, w, h) => {
      c.fillStyle = ink
      c.font = 'bold 130px monospace'
      c.textAlign = 'center'
      c.fillText('HTTPS://', w / 2, 128)
    })
    batch(plug)
    return {
      group,
      extent: 3.84,
      width: 5.23,
      pose(p, x, y, hover) {
        group.rotation.set(
          -0.2 + 0.39 * y,
          0.52 - 0.68 * p + 0.5 * x,
          -1.4 + 1.07 * p + 0.14 * hover,
          'YXZ',
        )
        group.position.set(0.64 - 0.52 * p, 0.38 - 0.46 * p + hover * 0.15, 0.18 * hover)
      },
    }
  }

  function send() {
    const group = mount(),
      lid = mount(group)
    plate(group, dark, 2.19, 0.495, 1.84, 0, -0.98, 0, 0.127)
    plate(group, stone, 2.231, 0.164, 1.88, 0, -0.75, 0, 0.074)
    plate(group, gray, 1.495, 0.32, 1.396, 0, -0.597, 0, 0.058)
    plate(group, coal, 1.15, 0.243, 1.08, 0, -0.38, 0, 0.047)
    plate(group, rust, 0.37, 0.48, 0.37, 0, -0.111, 0, 0.045)
    const spring = mount(group, 0, -0.41, 0)
    const points = Array.from({ length: 128 }, (_, i) => [
      0.36 * Math.cos((i * tau) / 22),
      i / 127,
      0.36 * Math.sin((i * tau) / 22),
    ])
    pipe(spring, steel, points, 0.07, 174)
    const cap = box(lid, orange, [2.64, 1.02, 2.31], [0, 0, 0], 0.163, 6)
    const positions = cap.geometry.attributes.position
    for (let i = 0; i < positions.count; i++) {
      const s = 1 - 0.174 * (positions.getY(i) + 0.51)
      positions.setX(i, positions.getX(i) * s)
      positions.setZ(i, positions.getZ(i) * s)
    }
    cap.geometry.computeVertexNormals()
    cap.geometry.computeVertexNormals()
    const printTop = label(lid, 1.89, 1.5, 0, 0.514, 0, (c, w, h) => {
      c.fillStyle = white
      c.font = 'bold 168px Arial'
      c.fillText('Send', 33, 193)
      c.lineWidth = 40
      c.strokeStyle = white
      c.beginPath()
      c.moveTo(694, 260)
      c.lineTo(694, 439)
      c.lineTo(266, 439)
      c.moveTo(389, 321)
      c.lineTo(257, 439)
      c.lineTo(389, 556)
      c.stroke()
    })
    printTop.rotation.x = -Math.PI / 2
    return {
      group,
      extent: 4.74,
      width: 4.55,
      pose(p, x, y, hover) {
        const lift =
          (1 - curve(p, 0.08, 0.5)) * 0.68 -
          0.386 * hover -
          0.24 * Math.sin(group.userData.clock * 1.15) ** 8 * (1 - hover)
        lid.position.y = 0.716 + lift
        spring.scale.y = 0.72 + lift
        group.rotation.set(
          0.86 + 0.28 * p + y * 0.176,
          -0.82 + 0.91 * p + 0.46 * x,
          -0.156 + 0.2 * p,
          'YXZ',
        )
        group.position.y = -0.114 - lift * 0.32
      },
    }
  }
  function cartridge([logo]) {
    const group = mount()
    const shell = mount(group)
    plate(shell, coal, 3.14, 3.17, 0.41, 0, 0, 0, 0.11)
    plate(shell, dark, 3.15, 3.1, 0.045, 0, 0, 0, 0.019)
    plate(shell, gray, 3, 2.87, 0.16, 0, 0.066, 0.16, 0.071)
    plate(shell, coal, 2.96, 2.83, 0.16, 0, 0.066, 0.183, 0.07)
    plate(shell, dark, 2.61, 2.03, 0.064, 0, 0.24, 0.244, 0.031)
    for (let i = 0; i < 8; i++) {
      for (const s of [-1, 1])
        plate(shell, gray, 0.23, 0.051, 0.081, s * 1.432, 1.265 - i * 0.097, 0.221, 0.023)
    }
    for (let j = 0; j < 4; j++) plate(shell, dark, 2.44, 0.056, 0.02, 0, -0.976 - 0.089 * j, 0.26, 0.009)
    const sticker = label(shell, 2.49, 1.92, 0, 0.24, 0.28, (c, w, h) => {
      c.fillStyle = white
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#06234d'
      c.fillRect(0, 0, w, 70)
      c.fillStyle = white
      c.font = 'bold 34px monospace'
      c.fillText('H  /  SECURITY ARCHIVE', 24, 48)
      c.drawImage(logo, 191, 38, 386, 352)
      c.fillStyle = ink
      c.font = 'italic 153px Anton, sans-serif'
      c.fillText('HUNTERS', 92, 478, w - 163)
      c.fillStyle = '#ec1325'
      c.fillRect(0, 516, w, 80)
      c.fillStyle = white
      c.font = 'bold 31px monospace'
      c.fillText('CTF    /    CSIRT    /    RESEARCH', 32, 563, w - 64)
    })
    sticker.material.roughness = 0.31
    for (const s of [-1, 1]) {
      cylinder(shell, steel, 0.068, 0.039, s * 1.326, -1.128, 0.263)
      plate(shell, dark, 0.078, 0.015, 0.009, s * 1.326, -1.128, 0.283, 0.004).rotation.z = 0.57
    }
    batch(shell)
    const board = mount(group)
    plate(board, dark, 2.52, 0.86, 0.139, 0, -1.537, 0, 0.045)
    for (let i = 0; i < 24; i++)
      plate(board, gold, 0.079, 0.396, 0.025, (i - 11.5) * 0.098, -1.73, 0.076, 0.009)
    batch(board)
    return {
      group,
      extent: 4.93,
      width: 5.01,
      pose(p, x, y, hover) {
        group.rotation.set(
          -0.18 + y * 0.32,
          -1.45 + 1.17 * curve(p, 0.02, 0.46) + 0.53 * x + 0.72 * (p - 0.49),
          -0.327 + 0.35 * p,
          'YXZ',
        )
        board.position.y = 0.374 * (1 - curve(p, 0.15, 0.58)) - 0.125 * hover
        group.position.y = 0.11
      },
    }
  }
  function tape() {
    const group = mount(),
      body = mount(group)
    plate(body, coal, 4.32, 2.76, 0.39, 0, 0, 0, 0.125)
    plate(body, gray, 4.33, 2.726, 0.046, 0, 0, 0, 0.02)
    plate(body, dark, 4.17, 2.137, 0.104, 0, 0.199, 0.172, 0.05)
    label(body, 3.98, 1.93, 0, 0.215, 0.227, (c, w, h) => {
      c.fillStyle = white
      c.fillRect(0, 0, w, h)
      c.fillStyle = ink
      c.font = 'italic 76px Anton, sans-serif'
      c.fillText('NAURA   FM', 26, 90)
      c.font = 'bold 65px monospace'
      c.fillText('A', 695, 86)
      c.fillRect(0, 114, w, 26)
      c.fillStyle = red
      c.fillRect(0, 143, w, 174)
      c.fillStyle = ink
      c.font = 'bold 27px monospace'
      c.fillText('STEREO    /    NGA       •       06 TRACKS', 23, h - 16, w - 52)
    })
    plate(body, coal, 2.82, 0.724, 0.127, 0, 0.017, 0.221, 0.06)
    plate(body, dark, 1.224, 0.49, 0.086, 0, 0.017, 0.26, 0.042)
    plate(body, gray, 1.032, 0.355, 0.023, 0, 0.017, 0.31, 0.01)
    for (let i = 0; i < 15; i++)
      plate(body, ivory, 0.02, i % 7 === 0 ? 0.168 : 0.076, 0.014, (i - 7) * 0.066, 0.017, 0.328, 0.006)
    plate(body, coal, 3.13, 0.519, 0.22, 0, -1.115, 0.201, 0.047)
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) cylinder(body, steel, 0.059, 0.029, 1.961 * s, j * 1.18, 0.226)
      cylinder(body, dark, 0.114, 0.037, 1.263 * s, -1.154, 0.31)
      cylinder(body, gray, 0.061, 0.042, 0.907 * s, -1.074, 0.31)
      cylinder(body, dark, 0.346, 0.058, s * 0.981, 0.016, 0.294)
    }
    batch(body)
    const wheels = [-1, 1].map((s) => {
      const wheel = mount(group, 0.981 * s, 0.016, 0.325)
      band(wheel, ivory, 0.22, 0.039, 0)
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6
        plate(
          wheel,
          ivory,
          0.072,
          0.089,
          0.049,
          0.181 * Math.sin(a),
          0.181 * Math.cos(a),
          0,
          0.012,
        ).rotation.z = -a
      }
      batch(wheel)
      return wheel
    })
    return {
      group,
      extent: 4.37,
      width: 5.61,
      pose(p, x, y, hover) {
        group.rotation.set(
          -0.15 + 0.26 * y,
          0.82 - 0.98 * curve(p, 0.06, 0.53) + x * 0.45,
          -0.32 + 0.44 * p,
          'YXZ',
        )
        group.position.z = hover * 0.41
        wheels.forEach((w) => (w.rotation.z = -p * 10 - hover * 3 - group.userData.clock * 0.75))
      },
    }
  }
  return { pass, token, folder, laptop, chip, cable, send, cartridge, tape }
}
