import * as T from 'three'
import { mesh, texture } from './geometry'

export function plastic(color, roughness = 0.55) {
  const m = new T.MeshStandardMaterial({ color, roughness })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 worldPoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n worldPoint=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 worldPoint;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float grain=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec3 p = worldPoint;
      float height=p.y;
      float casing=1.0-smoothstep(1.69,2.2,abs(p.z));
      float side=smoothstep(1.57,1.85,abs(p.x))*casing;
      float seam=exp(-abs(p.z-.9)*13.0);
      float foot=(.54+.46*smoothstep(.0,.74,height));
      float shade=mix(1.0,.79+.21*smoothstep(.65,4.1,height),casing);
      shade*=mix(1.,.87+.13*smoothstep(-1.0,1.8,1.0-p.x),casing);
      shade*=1.0-.30*seam*side;
      shade*=1.0-.55*exp(-abs(p.y-.347)*16.0)*casing;
      diffuseColor.rgb *= foot*shade*(1.0 + (grain-.5)*.09);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.885,.944,1.), side*.76);
      `,
      )
  }
  return m
}

export function materials() {
  return {
    cream: plastic(0xe9e5d8),
    lip: plastic(0xd4cdbd),
    shadow: plastic(0x736c61),
    bone: plastic(0xc4beae),
    shell: plastic(0xc6c2b7),
    key: plastic(0xe7e2d7),
    grey: plastic(0x918d83),
    dark: plastic(0x393735),
    groove: plastic(0x585449),
    black: plastic(0x12100e),
    soot: plastic(0x252421, 0.74),
    orange: plastic(0xff5515, 0.44),
    lamp: new T.MeshBasicMaterial({ color: 0xff7025 }),
    steel: new T.MeshStandardMaterial({ color: 0xb5ada1, roughness: 0.42, metalness: 0.5 }),
  }
}

export function lights(scene) {
  scene.add(new T.HemisphereLight(0xecf2ff, 0xfff5dd, 1.06))
  for (const [x, y, z, intensity, tint] of [
    [-4, 6, 4.75, 2.53, 0xfffaf0],
    [-2, 3, -4, 0.64, 0xfffcf6],
    [4, 2, 2, 0.21, 0xf5f6ff],
  ]) {
    const light = new T.DirectionalLight(tint, intensity)
    light.position.set(x, y, z)
    if (intensity > 2) {
      light.castShadow = true
      Object.assign(light.shadow.camera, { near: 0.1, far: 18, left: -5, right: 5, top: 6, bottom: -4.5 })
      light.shadow.mapSize.set(1024, 1024)
      light.shadow.normalBias = 0.007
      light.shadow.radius = 3.3
      light.shadow.bias = -0.00048
      light.shadow.intensity = 0.76
    }
    scene.add(light)
  }
}

// Several layers of light falloff give contact at the feet and a broad studio shadow.
// The texture is baked just once in the object's floor coordinates.
export function ground(parent, cables) {
  const scale = 110
  const map = texture(14 * scale, 14 * scale, (ctx) => {
    ctx.translate(7 * scale, 6 * scale)
    ctx.scale(scale, scale)
    const shade = (x, z, w, d, r, blur, opacity, rot = 0) => {
      ctx.save()
      ctx.translate(x, z)
      ctx.rotate(rot)
      ctx.filter = 'blur(' + Math.round(scale * blur) + 'px)'
      ctx.fillStyle = 'rgba(39,31,20,' + opacity + ')'
      ctx.beginPath()
      ctx.roundRect(-w / 2, -d / 2, w, d, r)
      ctx.fill()
      ctx.restore()
    }
    shade(0.5, -0.18, 5.1, 4.4, 1, 0.85, 0.26)
    shade(0.57, -0.12, 4.42, 3.36, 0.42, 0.36, 0.28)
    shade(0.17, 0.04, 3.82, 3.15, 0.28, 0.18, 0.44)
    shade(0, 0.1, 3.52, 2.86, 0.17, 0.06, 0.75)
    shade(-0.07, 3.04, 4.7, 1.66, 0.26, 0.24, 0.29, -0.07)
    shade(-0.15, 3.1, 4.7, 1.59, 0.19, 0.08, 0.53, -0.07)
    shade(-0.18, 3.12, 4.58, 1.5, 0.14, 0.035, 0.76, -0.07)
    shade(2.92, 2.14, 1.1, 1.46, 0.4, 0.19, 0.26, 0.17)
    shade(2.81, 2.19, 0.85, 1.28, 0.32, 0.065, 0.56, 0.17)
    shade(2.78, 2.22, 0.76, 1.19, 0.27, 0.025, 0.8, 0.17)
    for (const cable of cables) {
      const path = cable.geometry.parameters.path.getPoints(150)
      for (const [spread, width, alpha] of [
        [0.065, 0.13, 0.25],
        [0.023, 0.071, 0.46],
      ]) {
        ctx.filter = 'blur(' + Math.round(scale * spread) + 'px)'
        ctx.lineWidth = width
        ctx.strokeStyle = 'rgba(30,25,15,' + alpha + ')'
        ctx.beginPath()
        for (const p of path) {
          if (p.y > 0.18) ctx.moveTo(p.x, p.z)
          else ctx.lineTo(p.x + 0.03, p.z + 0.007)
        }
        ctx.stroke()
      }
    }
  })
  const floor = mesh(
    parent,
    new T.PlaneGeometry(14, 14),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    0,
    -0.005,
    1,
  )
  floor.rotation.x = -Math.PI / 2
  floor.renderOrder = -1
}
