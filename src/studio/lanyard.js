import * as T from 'three'
import { mesh, texture } from './geometry'

// Woven ribbon. Its lower end is constrained to the metal ring in world space,
// while the two upper ends remain fixed beyond the top of the portrait.
export function lanyard(card) {
  const rig = new T.Group()
  rig.add(card)
  const woven = texture(128, 512, (c, w, h) => {
    c.fillStyle = '#1e2228'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 4) {
      c.fillStyle = '#ffffff15'
      c.fillRect(0, y, w, 1)
    }
    for (const x of [5, w - 9]) {
      c.fillStyle = '#ef652e'
      c.fillRect(x, 0, 4, h)
      c.fillStyle = '#ffddba'
      for (let y = 0; y < h; y += 12) c.fillRect(x, y, 2, 7)
    }
    c.translate(64, 256)
    c.rotate(-Math.PI / 2)
    c.fillStyle = '#f8f0de'
    c.font = 'italic 900 88px Arial'
    c.fillText('NGA', -180, 32)
    c.fillStyle = '#ff6327'
    c.transform(1, 0, -0.3, 1, 0, 0)
    for (let i = 0; i < 4; i++) c.fillRect(60 + i * 34, -31, 21, 62)
  })
  woven.wrapT = T.RepeatWrapping
  const material = new T.MeshStandardMaterial({ map: woven, side: T.DoubleSide, roughness: 0.88 })
  const origin = new T.Vector3(),
    point = new T.Vector3(),
    tangent = new T.Vector3()
  const across = new T.Vector3(),
    normal = new T.Vector3()
  function ribbon(sign) {
    const steps = 32
    const geo = new T.PlaneGeometry(1, 1, 2, steps)
    const { position, uv } = geo.attributes
    const tape = mesh(rig, geo, material, 0, 0, 0)
    tape.castShadow = tape.receiveShadow = true
    tape.frustumCulled = false
    const path = new T.CubicBezierCurve3()
    path.v3.set(sign * 1.18, 3.95, -0.21)
    return function bend(sway) {
      path.v0.copy(origin).addScaledVector(across.set(sign, 0, sign * 0.32), 0.044)
      path.v1.copy(path.v0)
      path.v1.y += 0.5
      path.v1.z += 0.09
      path.v2.set(sign * 0.74 + sway, 2.67, sign * 0.24)
      path.updateArcLengths()
      const repeats = path.getLength() / 1.31
      for (let j = 0; j <= steps; j++) {
        const t = j / steps
        path.getPoint(t, point)
        path.getTangent(t, tangent)
        across.set(tangent.y, -tangent.x, 0).normalize()
        across.applyAxisAngle(tangent, sign * (0.8 * Math.exp(-12 * t) + 0.34 * Math.sin(t * 6)))
        normal.crossVectors(across, tangent).normalize()
        for (let k = 0; k < 3; k++) {
          const i = j * 3 + k,
            x = (k - 1) * 0.165,
            z = k === 1 ? 0.016 : 0
          position.setXYZ(
            i,
            point.x + x * across.x + z * normal.x,
            point.y + x * across.y + z * normal.y,
            point.z + x * across.z + z * normal.z,
          )
          uv.setXY(i, k * 0.5, 0.23 + t * repeats)
        }
      }
      position.needsUpdate = uv.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
  const left = ribbon(-1),
    right = ribbon(1)
  return {
    rig,
    tension(sway) {
      card.updateMatrix()
      origin.set(0, 2.12, 0.16).applyMatrix4(card.matrix)
      left(sway)
      right(sway)
    },
  }
}
