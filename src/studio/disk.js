import * as T from 'three'
import { box, mesh, texture, batch, pipe } from './geometry'

// The metal and the magnetic medium reflect two long softboxes and an amber rim.
function finish(magnetic = false) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { film: { value: magnetic ? 1 : 0 } },
    vertexShader: `
    varying vec3 N,E,P;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      N=normalMatrix*normal;
      E=-v.xyz; P=position;
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader: `
    varying vec3 N,E,P;
    uniform float film;
    float light(float v,float a,float b){
      return smoothstep(a-.065,a+.02,v)*(1.-smoothstep(b-.03,b+.14,v));
    }
    void main(){
      vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
      vec3 r=reflect(-normalize(E),n);
      float angle=atan(P.y,P.x);
      float brushed=fract(sin(floor(P.y*1241.)*81.131)*733.11);
      float arc=pow(abs(cos(angle*2.+r.y*2.-.3)),9.);
      float gradient=r.y+.52*r.x-.37*P.x-.125*P.y;
      float sheen=.24+.12*r.y+.1*r.z+.18*sin(gradient*9.);
      sheen+=light(gradient,-.62,-.39)*.42+light(gradient,-.06,.08)*.5+.38*light(r.x,.78,.86);
      sheen-=.18*light(gradient,-.25,-.105);
      vec3 silver=vec3(.91,.933,.959)*max(.055,sheen*.84+.10*brushed);
      silver+=vec3(.18,.055,.012)*light(r.x+.3*r.y,-.88,-.77);
      float ring=cos(length(P.xy)*610.);
      vec3 ink=vec3(.021,.018,.019)+vec3(.048,.052,.058)*sheen;
      ink+=arc*(vec3(.13,.124,.15)+.052*cos(vec3(0.,2.,4.)+r.x*5.+angle*6.));
      ink+=.012*ring+.19*pow(1.-abs(dot(n,normalize(E))),4.);
      gl_FragColor=vec4(mix(silver,ink,film),1.);
      #include <colorspace_fragment>
    }`,
  })
}

function slab(parent, mat, points, holes, z, depth, bevel = 0.004) {
  const shape = new T.Shape(points.map((p) => new T.Vector2(...p)))
  for (const [x, y, w, h] of holes) {
    const path = new T.Path()
    if (h === undefined) path.absarc(x, y, w, 0, Math.PI * 2, true)
    else {
      path.moveTo(x, y)
      path.lineTo(x + w, y)
      path.lineTo(x + w, y + h)
      path.lineTo(x, y + h)
      path.closePath()
    }
    shape.holes.push(path)
  }
  const g = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    curveSegments: 32,
    bevelThickness: bevel,
    bevelSize: bevel,
  })
  return mesh(parent, g, mat, 0, 0, z)
}

function sticker() {
  const map = texture(1200, 754, (c, w, h) => {
    c.fillStyle = '#eae6d6'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#171715'
    c.fillRect(0, 0, w, 133)
    c.fillStyle = '#ff581a'
    for (let i = 0; i < 5; i++) {
      c.beginPath()
      c.moveTo(57 + i * 35, 32)
      c.lineTo(84 + i * 35, 32)
      c.lineTo(64 + i * 35, 99)
      c.lineTo(37 + i * 35, 99)
      c.fill()
    }
    c.fillStyle = '#faf7e9'
    c.font = 'bold 46px monospace'
    c.fillText('NGA  /  PERSONAL ARCHIVE', 239, 82)
    c.fillText('1.44 MB', 959, 82)
    c.fillStyle = '#131312'
    c.font = '900 272px Anton, Arial'
    c.fillText('ARSIP', 39, 456)
    c.font = '400 295px Anton, Arial'
    c.textAlign = 'right'
    c.fillText('25', 1152, 456)
    c.textAlign = 'left'
    c.fillRect(45, 507, 1110, 6)
    c.font = 'bold 43px monospace'
    c.fillText('NAURA GHIFARI AZHAR', 45, 587)
    c.font = '34px monospace'
    c.fillText('SERTIFIKAT  +  APRESIASI', 46, 658)
    for (let i = 731; i < 1150; ) {
      const thick = 2 + Math.floor(4 * (1 + Math.sin(i * i)))
      c.fillRect(i, 553, thick, 103)
      i += thick + 4
    }
    c.fillStyle = '#ff5613'
    c.fillRect(0, 711, 1200, 43)
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.74 })
}
function surface(color) {
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.325 })
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 localPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPoint=position;')
    s.fragmentShader = 'varying vec3 localPoint;\n' + s.fragmentShader
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    float grad=smoothstep(-1.,1.,localPoint.y-localPoint.x*.56);
    float edges=smoothstep(.73,.79,abs(localPoint.x));
    diffuseColor.rgb*=(.875+.23*grain)*(.63+.45*grad+.16*edges);
    diffuseColor.g*=.77+.38*grad;`,
    )
  }
  return mat
}

export function disk() {
  const group = new T.Group()
  const orange = surface(0xff510b),
    lip = surface(0xec3c04),
    recess = surface(0x8a1b04)
  const black = surface(0x151515),
    metal = finish(),
    magnetic = finish(true)
  const sub = () => {
    const g = new T.Group()
    group.add(g)
    return g
  }
  const front = sub(),
    back = sub(),
    gate = sub(),
    media = sub(),
    screws = sub(),
    inner = sub()
  const outline = [
    [-0.78, -0.784],
    [-0.75, -0.821],
    [0.754, -0.821],
    [0.78, -0.795],
    [0.78, 0.695],
    [0.663, 0.819],
    [-0.747, 0.819],
    [-0.78, 0.793],
  ]
  const holes = [
    [-0.715, -0.765, 0.133, 0.127],
    [0.584, -0.765, 0.131, 0.127],
    [-0.082, 0.308, 0.164, 0.45],
  ]
  slab(front, orange, outline, holes, 0.013, 0.018)
  slab(back, lip, outline, [...holes, [0, 0, 0.278]], -0.032, 0.016)
  const rim = surface(0xbb330b)
  for (const side of [-1, 1]) {
    box(front, rim, [0.025, 1.416, 0.03], [side * 0.764, -0.022, -0.001], 0.004, 1)
    box(front, rim, [1.4, 0.026, 0.03], [0, side * 0.801, -0.001], 0.005, 1)
    box(back, recess, [0.65, 0.013, 0.008], [side * 0.345, -0.007, -0.011], 0.003, 1)
    for (const sign of [-1, 1]) {
      const post = mesh(
        back,
        new T.CylinderGeometry(0.032, 0.032, 0.036, 22),
        orange,
        0.59 * side,
        sign === 1 ? 0.68 : -0.55,
        0,
      )
      post.rotation.x = Math.PI / 2
      const pin = mesh(
        back,
        new T.CylinderGeometry(0.014, 0.014, 0.037, 20),
        recess,
        0.59 * side,
        sign === 1 ? 0.68 : -0.55,
        0.001,
      )
      pin.rotation.x = Math.PI / 2
    }
  }
  // Moulded ridges, write-protect tab and shutter tracks.
  for (const side of [-1, 1]) {
    box(front, lip, [0.021, 1.17, 0.007], [side * 0.742, 0.016, 0.036], 0.003, 1)
    for (let i = 0; i < 10; i++) {
      box(front, lip, [0.112, 0.009, 0.006], [0.662 * side, -0.5 + 0.018 * i, 0.036], 0.002, 1)
    }
    box(front, recess, [0.016, 0.3, 0.008], [0.541 * side, -0.654, 0.035], 0.003)
    for (let j = 0; j < 3; j++) {
      box(back, lip, [0.015, 1.205, 0.009], [side * (0.657 + j * 0.037), 0.04, -0.036], 0.003)
    }
  }
  box(back, black, [0.152, 0.103, 0.022], [-0.65, -0.717, -0.003], 0.006)
  box(back, black, [0.109, 0.061, 0.017], [-0.65, -0.725, 0.014], 0.004)
  box(front, recess, [1.073, 0.898, 0.008], [0, -0.361, 0.035], 0.004)
  box(front, orange, [1.066, 0.886, 0.01], [0, -0.36, 0.038], 0.005)
  mesh(front, new T.PlaneGeometry(1.045, 0.657), sticker(), 0, -0.315, 0.045)
  box(front, recess, [1.048, 0.586, 0.003], [-0.006, 0.515, 0.036], 0.001)
  box(front, lip, [1.039, 0.581, 0.003], [-0.006, 0.515, 0.038], 0.001)
  box(front, black, [0.159, 0.449, 0.001], [0, 0.536, 0.041])
  box(front, recess, [1.075, 0.025, 0.009], [-0.01, 0.188, 0.034], 0.003)
  slab(
    front,
    lip,
    [
      [-0.691, 0.593],
      [-0.602, 0.593],
      [-0.646, 0.677],
    ],
    [],
    0.037,
    0.003,
  )
  const hd = texture(200, 120, (c) => {
    c.fillStyle = '#721700'
    c.font = 'bold italic 97px Arial'
    c.fillText('HD', 21, 95)
  })
  mesh(
    front,
    new T.PlaneGeometry(0.201, 0.121),
    new T.MeshStandardMaterial({ map: hd, transparent: true }),
    0.632,
    0.447,
    0.04,
  )
  const shutter = [
    [-0.426, 0.264],
    [-0.413, 0.244],
    [0.393, 0.244],
    [0.418, 0.271],
    [0.418, 0.827],
    [-0.426, 0.827],
  ]
  slab(gate, metal, shutter, [[0.119, 0.301, 0.177, 0.464]], 0.047, 0.007, 0.003)
  box(gate, metal, [0.844, 0.011, 0.103], [-0.004, 0.828, 0], 0.003)
  slab(gate, metal, shutter, [[0.119, 0.301, 0.177, 0.464]], -0.055, 0.006, 0.003)
  box(front, black, [0.213, 0.498, 0.002], [0.2, 0.539, 0.042], 0.001)
  box(front, recess, [0.185, 0.46, 0.002], [0.205, 0.531, 0.043], 0.001)
  for (let i = 0; i < 5; i++)
    box(gate, metal, [0.14, 0.006, 0.003], [-0.282, 0.312 + i * 0.019, 0.057], 0.001, 1)

  const ring = (g, mat, outer, inner, z) => {
    const item = mesh(g, new T.RingGeometry(inner, outer, 120), mat, 0, 0, z)
    return item
  }
  ring(back, lip, 0.73, 0.71, -0.009)
  ring(back, recess, 0.704, 0.698, -0.009)
  ring(media, magnetic, 0.724, 0.2, 0.001)
  ring(
    inner,
    new T.MeshStandardMaterial({ color: 0xc8c2ae, side: T.DoubleSide, roughness: 0.89 }),
    0.698,
    0.308,
    -0.008,
  )
  ring(media, metal, 0.242, 0.197, 0.003)
  const hub = mesh(media, new T.CylinderGeometry(0.217, 0.217, 0.024, 84), metal, 0, 0, -0.016)
  hub.rotation.x = Math.PI / 2
  box(media, black, [0.064, 0.056, 0.041], [0, 0, -0.013], 0.006)
  box(media, black, [0.072, 0.048, 0.039], [0.1, -0.095, -0.013], 0.005).rotation.z = 0.4
  for (let s of [-1, 1])
    for (let t of [-1, 1]) {
      const x = 0.59 * s,
        y = t > 0.1 ? 0.68 : -0.55
      const fastener = mesh(screws, new T.CylinderGeometry(0.027, 0.027, 0.028, 16), metal, x, y, -0.032)
      fastener.rotation.x = Math.PI / 2
      for (let r = 0; r < 2; r++)
        box(screws, black, [0.035, 0.008, 0.003], [x, y, -0.047]).rotation.z = 0.3 + (r * Math.PI) / 2
      const head = mesh(screws, new T.CylinderGeometry(0.011, 0.011, 0.057, 12), metal, x, y, 0.002)
      head.rotation.x = Math.PI / 2
    }
  pipe(
    back,
    metal,
    [
      [-0.54, 0.741, -0.01],
      [-0.59, 0.777, -0.01],
      [-0.26, 0.779, -0.01],
      [0.04, 0.793, -0.01],
    ],
    0.008,
    28,
  )
  batch(front)
  batch(back)
  group.traverse((obj) => {
    if (obj.isMesh && !obj.material.transparent) {
      obj.castShadow = true
      if (obj.material.isMeshStandardMaterial) obj.receiveShadow = true
    }
  })
  function separate(k, spin) {
    front.position.z = 0.58 * k
    back.position.z = -0.56 * k
    gate.position.set(-0.084 * k, 0.152 * k, 1.12 * k)
    inner.position.z = -0.256 * k
    screws.position.z = -0.974 * k
    media.rotation.z = spin
  }
  return { group, separate }
}
