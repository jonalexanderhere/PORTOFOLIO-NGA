import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const object = new T.Mesh(geometry, material)
  object.position.set(x, y, z)
  parent.add(object)
  return object
}

export function box(parent, mat, size, position, radius = 0, segments = 2) {
  const geo = radius ? new RoundedBoxGeometry(...size, segments, radius) : new T.BoxGeometry(...size)
  return mesh(parent, geo, mat, ...position)
}

export function pipe(parent, mat, points, diameter, steps = 90) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  return mesh(parent, new T.TubeGeometry(path, steps, diameter / 2, 12, false), mat)
}

export function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  draw(ctx, w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export function print(parent, size, pos, painter, angle = 0, width = 512) {
  const [w, h] = size
  const map = texture(width, Math.round((h / w) * width), painter)
  const material = new T.MeshStandardMaterial({ map, transparent: true, roughness: 0.62, depthWrite: false })
  const label = mesh(parent, new T.PlaneGeometry(w, h), material, ...pos)
  label.rotation.y = angle
  return label
}

// Join matching rounded profiles to form the shell, the moulded screen surround and the glass.
export function profile(points, segments = 12) {
  const vertices = [],
    faces = [],
    uvs = []
  const n = 4 * (segments + 1)
  const [w0, h0] = points[0]
  for (let j = 0; j < points.length; j++) {
    const [w, h, r, z, x0 = 0, y0 = 0] = points[j]
    for (let corner = 0; corner < 4; corner++) {
      const sx = corner === 0 || corner === 3 ? 1 : -1
      const sy = corner < 2 ? 1 : -1
      for (let k = 0; k <= segments; k++) {
        const a = ((corner + k / segments) * Math.PI) / 2
        const x = sx * (w / 2 - r) + r * Math.cos(a) + x0
        const y = sy * (h / 2 - r) + r * Math.sin(a) + y0
        vertices.push(x, y, z)
        uvs.push(x / w0 + 0.5, y / h0 + 0.5)
        if (j > 0) {
          const i = corner * (segments + 1) + k
          const A = (j - 1) * n + i,
            B = (j - 1) * n + ((i + 1) % n)
          faces.push(A, B, A + n, B, B + n, A + n)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// Static parts of the computer travel together, so batch by material for mobile GPUs.
export function batch(parent) {
  parent.updateWorldMatrix(true, true)
  const transform = parent.matrixWorld.clone().invert()
  const groups = new Map()
  parent.traverse((part) => {
    if (!part.isMesh || part.material.transparent || part.userData.interactive) return
    const items = groups.get(part.material) || []
    items.push(part)
    groups.set(part.material, items)
  })
  for (const [mat, items] of groups) {
    if (items.length < 2) continue
    const geometries = items.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
      return g.applyMatrix4(new T.Matrix4().multiplyMatrices(transform, o.matrixWorld))
    })
    const geo = mergeGeometries(geometries)
    if (!geo) continue
    for (const o of items) o.removeFromParent()
    for (const g of geometries) g.dispose()
    mesh(parent, geo, mat)
  }
}
