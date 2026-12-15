import * as T from 'three'
import { mesh } from './geometry'

// The faceplate is part of a shallow paraboloid. The pixel mask is applied in tube space.
export function crt(parent, centerY) {
  const glass = new T.PlaneGeometry(3.06, 2.38, 54, 44)
  const pos = glass.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setZ(i, 0.173 - 0.048 * x * x - 0.049 * y * y)
  }
  glass.computeVertexNormals()
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 592
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  const shader = new T.ShaderMaterial({
    uniforms: { phosphor: { value: map }, time: { value: 0 }, burst: { value: 0 } },
    vertexShader: `
      varying vec2 st;
      varying vec3 vEye, n;
      void main(){
        st=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        vEye=-p.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D phosphor;
      uniform float time,burst;
      varying vec2 st;
      varying vec3 vEye, n;
      float hash(vec2 p) {
        vec3 a=fract(vec3(p.xyx)*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec2 p=st*2.-1.;
        float rr=dot(p,p);
        float row=floor(st.y*28.);
        vec2 v=.5+p*(.48+.035*rr);
        v.x+=burst*.095*(hash(vec2(row,floor(time*28.)))-.5);
        float value=texture2D(phosphor,clamp(v,.001,.999)).r;
        float scan = 1.0-.25*(.5+.5*cos(v.y*950.));
        scan=mix(scan, .87, smoothstep(.003,.01,fwidth(v.y)));
        float roll=.94+.06*sin(st.y*9.-time*3.);
        vec3 color=vec3(.008,.009,.008);
        color+=vec3(.052,.008,.0006)*exp(-rr*2.6)*roll;
        color+=vec3(1.48,.153,.009)*pow(value,1.35)*scan*roll;
        color+=vec3(.09,.08,.018)*pow(value,5.)*scan;
        vec3 r=reflect(-normalize(vEye),normalize(n));
        float refl=smoothstep(-.14,.33,r.y-.29*r.x);
        float line=p.y-.225*p.x+.72*(r.y+.32);
        float window=smoothstep(.78,1.4,line)*smoothstep(.08,.96,-p.x);
        color+=vec3(.095,.102,.107)*window;
        color+=vec3(.037,.044,.05)*smoothstep(.76,.86,line)*smoothstep(.18,1.,-p.x);
        color+=vec3(.026,.027,.029)*smoothstep(.42,.89,line);
        color+=vec3(.041)*exp(-pow(abs(p.x+.92)*18.,2.))*smoothstep(.18,.98,line);
        color+=vec3(.021)*exp(-pow(abs(p.y-.92)*24.,2.))*smoothstep(.21,.8,-p.x);
        color+=vec3(.045,.048,.047)*refl;
        color+=vec3(.055)*smoothstep(.32,.67,r.y)*smoothstep(.38,.55,r.x);
        color+=.016*exp(-pow(abs(r.y-.31)*12.,2.))*smoothstep(.24,.95,r.x);
        color*=1.-.64*smoothstep(.46,2.,rr);
        color+=vec3(.003)*(hash(gl_FragCoord.xy+mod(time,7.))-.46);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
  const tube = mesh(parent, glass, shader, 0, centerY, 1.385)
  tube.userData.interactive = true

  function skull(t) {
    const pixels = [
      '.....#########.....',
      '...#############...',
      '..###############..',
      '.#################.',
      '.#################.',
      '###################',
      '###################',
      '###################',
      '###....#####....###',
      '##......###......##',
      '##......###......##',
      '##......###......##',
      '.##....##.##....##.',
      '.#######...#######.',
      '..######...######..',
      '.....#########.....',
      '.....##.###.##.....',
      '.....##.###.##.....',
      '.....##.###.##.....',
    ]
    const blink = t % 5.6 > 5.45
    ctx.save()
    ctx.translate(384 - 9.5 * 17, 292 - 9.5 * 17 + Math.floor(5 * Math.sin(t * 1.65)))
    ctx.beginPath()
    for (let y = 0; y < pixels.length; y++) {
      for (let x = 0; x < 19; x++) {
        if ((blink && y > 7 && y < 13 && y !== 10 && x > 1 && x < 17) || pixels[y][x] === '#')
          ctx.rect(x * 17, y * 17, 17, 17)
      }
    }
    ctx.fill()
    ctx.restore()
  }

  function globe(t) {
    const coords = (a, b) => {
      const x = 174 * Math.cos(b) * Math.cos(a),
        y = 174 * Math.sin(b),
        z = 174 * Math.cos(b) * Math.sin(a)
      return [384 + x * 0.94 - y * 0.33, 296 + x * 0.33 + y * 0.94 - z * 0.15]
    }
    ctx.lineWidth = 4
    ctx.beginPath()
    for (let i = 0; i < 12; i++) {
      for (let k = 0; k <= 80; k++) {
        const u = (k * Math.PI) / 40
        const a = coords((i * Math.PI) / 12 + t * 0.56, u)
        k ? ctx.lineTo(...a) : ctx.moveTo(...a)
      }
      for (let k = 0; k <= 80; k++) {
        const b = coords((k * Math.PI) / 40, ((i - 6) * Math.PI) / 12)
        k ? ctx.lineTo(...b) : ctx.moveTo(...b)
      }
    }
    ctx.stroke()
  }

  let menu = false
  let mode = 0,
    last = -5,
    changed = -2,
    lastPattern = null
  function refresh(t, force = false, progress = 0) {
    shader.uniforms.time.value = t
    shader.uniforms.burst.value = Math.max(0, 1 - (t - changed) * 3.4)
    const reading = progress > 0.074
    if (!force && t - last < (reading ? 0.018 : mode === 1 ? 0.045 : 0.09)) return
    last = t
    const pattern = reading
      ? 'load' + Math.floor(progress * 98)
      : mode === 0
        ? [Math.floor(5 * Math.sin(t * 1.65)), t % 5.6 > 5.45].join()
        : mode === 1
          ? t
          : t % 1 < 0.6
    if (!force && pattern === lastPattern) return
    lastPattern = pattern
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, 768, 592)
    ctx.fillStyle = ctx.strokeStyle = '#fff'
    ctx.shadowBlur = 25
    ctx.shadowColor = '#aaa'
    if (menu) {
      ctx.shadowBlur = 0
      map.needsUpdate = true
      return
    }
    if (reading) {
      const loaded = Math.min(16, Math.ceil((progress - 0.074) * 98))
      ctx.font = 'bold 56px monospace'
      ctx.fillText('> PROFIL.NGA', 150, 256)
      ctx.lineWidth = 4
      ctx.strokeRect(152, 318, 452, 75)
      for (let n = 0; n < loaded; n++) ctx.fillRect(160 + 27.4 * n, 326, 23, 59)
    } else if (mode === 0) skull(t)
    else if (mode === 1) globe(t)
    else if (mode === 2) {
      ctx.font = 'bold 87px monospace'
      ctx.fillText('> HALO,', 118, 247)
      ctx.fillText('  DUNIA' + (t % 1 < 0.6 ? '_' : ''), 118, 350)
    }
    ctx.shadowBlur = 0
    map.needsUpdate = true
  }
  function change(t, reduce) {
    mode = (mode + 1) % 3
    changed = reduce ? -2 : t
    refresh(t, true)
    return ['Tengkorak piksel', 'Globe digital', 'Halo, dunia'][mode]
  }
  refresh(0)
  return {
    refresh,
    change,
    tube,
    showMenu(open, t) {
      if (menu === open) return
      menu = open
      refresh(t, true)
    },
  }
}
