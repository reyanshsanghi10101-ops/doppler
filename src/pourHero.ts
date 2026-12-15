import { makeFluid, type Fluid, type Splat } from './fluid'
import RINGS from './logoRings.json'

/**
 * Home hero: a latte pour over a real photo of a cup (WebGL).
 * The milk jug glides as it pours, so every ring of foam it pushes out is centred a little further
 * along: rings bunch up ahead of the pour and stretch out behind. That is the Doppler effect, and the
 * finished pour is the Doppler tree-ring mark, drawn from the logo file (src/logoRings.json).
 * The foam is painted into the photo's own crema, so it picks up the photo's light, and the crema
 * ripples (refracts) where the milk lands.
 */
export const PHOTO = {
  src: 'img/pour-cup.jpg',
  /** the coffee surface in the photo, as fractions of the photo's width and height (t/findcoffee.py) */
  coffee: { cx: 0.6945, cy: 0.4541, rx: 0.1139, ry: 0.2027 },
  aspect: 8000 / 4518,
}

type P = [number, number]
const polys = RINGS as P[][]
const BANDS = polys.length / 2
const centroid = (p: P[]) => { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1] } return [x / p.length, y / p.length] as P }
const centres = Array.from({ length: BANDS }, (_, j) => centroid(polys[j * 2]))
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (x: number) => 1 - Math.pow(1 - x, 2.4)
const START = (j: number) => (j / BANDS) * 0.82
/** coffee-local units (radius = 1) per logo unit (logo height = 1) */
const LOGO = 1.5

/** Where the milk lands at pour time t, in logo units. */
export function pourAt(t: number): P {
  const f = clamp(t / START(BANDS - 1)) * (BANDS - 1)
  const j = Math.min(BANDS - 2, Math.floor(f)), k = f - j
  const a = centres[j], b = centres[j + 1]
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
}

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`
const FRAG = `precision highp float;
uniform sampler2D uPhoto, uFoam;
uniform vec2 uRes; uniform float uDpr, uT, uAmp;
uniform vec4 uMap;   // screen px -> photo uv: uv = uMap.xy + px * uMap.zw
uniform vec4 uCof;   // coffee centre and radii, in photo uv
uniform vec2 uPour;  // pour point, coffee-local (-1..1)
uniform vec2 uSpout, uLand; // the falling stream, screen px (top-left origin)
uniform float uFlow, uMix, uSw; // stream strength, how much milk is in the cup, stream width px
uniform sampler2D uVel, uDye; uniform float uFluid; // the liquid simulation (fluid.ts), in coffee space
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
float foam(vec2 q){ return texture2D(uFoam, q * .5 + .5).r; }
// microfoam edges are never machine-clean: wobble the lookup a little
vec2 wob(vec2 q){ return q + (vec2(vnoise(q * 7.), vnoise(q * 7. + 17.)) - .5) * .022 + (vec2(vnoise(q * 30.), vnoise(q * 30. + 5.)) - .5) * .003; }
void main(){
  vec2 px = gl_FragCoord.xy / uDpr; px.y = uRes.y - px.y;
  vec2 uv = uMap.xy + px * uMap.zw;
  vec2 q = (uv - uCof.xy) / uCof.zw;
  float d = length(q);
  float inside = 1. - smoothstep(.965, 1., d);
  // ripples where the milk lands: bend the photo's crema like a lens
  vec2 dv = q - uPour; float dd = length(dv) + 1e-4;
  float wave = cos(dd * 70. - uT * 11.) * exp(-dd * 4.) * smoothstep(0., .04, dd) * uAmp;
  // the liquid itself: how the surface is moving here, and how much milk has gone under
  vec2 sp = q * .5 + .5;
  vec2 vel = texture2D(uVel, sp).xy * uFluid * inside;
  float md = texture2D(uDye, sp).r * uFluid * inside;
  vec2 duv = (dv / dd * wave * .012 + vel * .03) * uCof.zw * inside;
  vec3 photo = texture2D(uPhoto, uv + duv).rgb;
  // the stream of milk falling from the spout: a lit cylinder that narrows as it falls
  vec2 sa = uLand - uSpout; float sl = max(length(sa), 1.);
  float sh = clamp(dot(px - uSpout, sa) / (sl * sl), 0., 1.);
  vec2 sn = vec2(-sa.y, sa.x) / sl;
  float wig = sin(uT * 23. + sh * 9.) * .18 + sin(uT * 37. - sh * 15.) * .1;
  float sw = uSw * mix(1., .62, sh) * (.92 + .08 * sin(uT * 31. + sh * 20.));
  float sx = (dot(px - uSpout, sn) - wig * uSw * sh) / max(sw, .01);
  float stream = (1. - smoothstep(.75, 1.05, abs(sx))) * step(0., dot(px - uSpout, sa)) * step(dot(px - uSpout, sa), sl * sl * 1.02) * uFlow;
  vec3 scol = vec3(.97, .95, .91) * (.72 + .28 * sqrt(max(0., 1. - sx * sx))) + .22 * exp(-pow((sx + .38) * 5., 2.));
  if (inside <= 0.) { gl_FragColor = vec4(mix(photo, scol, stream), 1.); return; }
  // milk sinking under the crema slowly lightens the whole cup
  float mixAmt = uMix * (.55 + .45 * smoothstep(.95, .2, d));
  photo = mix(photo, photo * vec3(1.2, 1.13, 1.04) + vec3(.07, .05, .025), mixAmt * .55);
  // milk just under the surface shows through as a caramel swirl; fresh milk at the pour is nearly white
  float pl = dot(photo, vec3(.3, .59, .11));
  photo = mix(photo, mix(photo, vec3(.8, .6, .42) * (.75 + pl * .6), .75), smoothstep(.04, 1.1, md) * .8);
  photo = mix(photo, vec3(.95, .91, .85) * (.86 + pl * .3), smoothstep(1., 3.6, md) * .9);
  // the logo's rings ride on the moving liquid
  vec2 qw = wob(q) - vel * .14;
  float f = foam(qw);
  // foam lighting: a raised surface lit from the upper left, plus the photo's own light falloff
  vec2 e = vec2(.006, 0.);
  vec2 g = vec2(foam(qw + e.xy) - foam(qw - e.xy), foam(qw + e.yx) - foam(qw - e.yx));
  float lit = clamp(1. + dot(g, normalize(vec2(1., 1.))) * 1.6, .7, 1.25);
  float lum = dot(photo, vec3(.3, .59, .11));
  float shade = clamp(.78 + lum * 1.1, .82, 1.12);
  float grain = (hash(floor(q * 900.)) - .5) * .035;
  vec3 milk = vec3(.965, .925, .86) * shade * lit + grain;
  // where foam thins out it is tinted by the crema underneath, like a real pour
  vec3 edge = mix(photo * 1.45, vec3(.82, .62, .42), .5);
  vec3 foamCol = mix(edge, milk, smoothstep(.3, .62, f));
  // milk pushes the crema ahead of it: a darker, denser rim just outside every white line
  float rim = smoothstep(.015, .09, f) * (1. - smoothstep(.12, .3, f));
  vec3 base = photo * (1. - rim * .2);
  vec3 col = mix(base, foamCol, smoothstep(.1, .38, f) * inside);
  // glossy microfoam: a soft sheen on the lit side of each line
  col += vec3(.06) * smoothstep(.45, .9, f) * max(0., dot(g, normalize(vec2(1., 1.)))) * 6.;
  // keep the photo's specular glints on top
  col += max(photo - .62, 0.) * .8 * f;
  // the ripple catches light
  col += vec3(1.) * max(wave, 0.) * .06 * inside;
  gl_FragColor = vec4(mix(col, scol, stream), 1.);
}`

export type Pour = {
  setPour(t: number): void
  setLift(l: number): void
  /** where the jug's spout is on screen (px); the stream falls from here */
  setSpout(x: number, y: number): void
  setZoom(z: number): void
  /** coffee-local point (-1..1) to screen px */
  toScreen(q: P): P
  /** screen-px radius of the coffee (x, y) */
  coffeeSize(): P
  pourScreen(): P
  pour(): number
  destroy(): void
}

export async function startPour(canvas: HTMLCanvasElement, still: boolean): Promise<Pour | null> {
  const ctx = canvas.getContext('webgl', { antialias: false })
  if (!ctx) return null
  const gl: WebGLRenderingContext = ctx
  const small = innerWidth < 700
  const img = new Image(); img.src = small ? PHOTO.src.replace('.jpg', '-sm.jpg') : PHOTO.src
  try { await img.decode() } catch { return null }
  const sh = (t: number, src: string) => { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s }
  const prog = gl.createProgram()!
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const U = (n: string) => gl.getUniformLocation(prog, n)
  const u = { res: U('uRes'), dpr: U('uDpr'), t: U('uT'), amp: U('uAmp'), map: U('uMap'), cof: U('uCof'), pour: U('uPour'), spout: U('uSpout'), land: U('uLand'), flow: U('uFlow'), mix: U('uMix'), sw: U('uSw') }
  const mkTex = (unit: number, src: TexImageSource, mip: boolean) => {
    const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    return t
  }
  // the photo: power-of-two copy so it can mipmap (it is drawn smaller than it is on phones)
  const PS = !small && (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) >= 4096 ? 4096 : 2048
  const pc = document.createElement('canvas'); pc.width = PS; pc.height = PS
  pc.getContext('2d')!.drawImage(img, 0, 0, PS, PS)
  mkTex(0, pc, true); gl.generateMipmap(gl.TEXTURE_2D)
  const FS = small ? 512 : 1024
  const foam = document.createElement('canvas'); foam.width = foam.height = FS
  const fx = foam.getContext('2d')!
  const foamTex = mkTex(1, foam, false)
  gl.uniform1i(U('uPhoto'), 0); gl.uniform1i(U('uFoam'), 1)

  let spout: P = [-1e4, -1e4], flow = 0
  let pour = still ? 1 : 0, drawn = -1, lift = still ? 1 : 0, zoom = still ? 1 : 0, zoomTo = zoom
  // logo units -> foam canvas px. The logo's own y runs down, like the canvas.
  const toPx = (p: P): P => [FS / 2 + p[0] * LOGO * FS / 2, FS / 2 + p[1] * LOGO * FS / 2]
  const drawFoam = () => {
    if (Math.abs(drawn - pour) < (small ? 0.004 : 0.0005) && !(pour >= 1 && drawn < 1)) return
    drawn = pour
    fx.globalCompositeOperation = 'source-over'; fx.filter = 'none'
    fx.fillStyle = '#000'; fx.fillRect(0, 0, FS, FS)
    const flowing = pour > 0.002 && pour < 0.9
    if (flowing && !fluid) { // the white base that spreads under the stream (the liquid simulation does this when it runs)
      const [x, y] = toPx(pourAt(pour)), r = FS * 0.06
      const g = fx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      fx.fillStyle = g; fx.beginPath(); fx.arc(x, y, r, 0, 7); fx.fill()
    }
    for (let j = 0; j < BANDS; j++) {
      const s = ease(clamp((pour - START(j)) / (1 - START(j))))
      if (s <= 0) continue
      const c = centres[j], path = new Path2D()
      for (const poly of [polys[j * 2], polys[j * 2 + 1]]) {
        poly.forEach((q, i) => { const [x, y] = toPx([c[0] + (q[0] - c[0]) * s, c[1] + (q[1] - c[1]) * s]); if (i) path.lineTo(x, y); else path.moveTo(x, y) })
        path.closePath()
      }
      fx.filter = `blur(${(FS / 1024) * 7}px)`; fx.fillStyle = `rgba(255,255,255,${clamp(s * 2.5)})`; fx.fill(path, 'evenodd')
      // fresh milk lands as a white blob; the next pour dives through its middle and opens it into a ring
      const next = j < BANDS - 1 ? START(j + 1) : 0.9
      const blob = clamp(s * 3) * (1 - clamp((pour - next) / 0.05))
      if (blob > 0.01) {
        const inner = new Path2D()
        polys[j * 2 + 1].forEach((q, i) => { const [x, y] = toPx([c[0] + (q[0] - c[0]) * s, c[1] + (q[1] - c[1]) * s]); if (i) inner.lineTo(x, y); else inner.moveTo(x, y) })
        inner.closePath(); fx.fillStyle = `rgba(255,255,255,${(blob * 0.92).toFixed(3)})`; fx.fill(inner)
      }
      fx.lineJoin = 'round'; fx.lineWidth = (FS / 1024) * 7; fx.strokeStyle = `rgba(255,255,255,${clamp(s * 2.5) * 0.9})`; fx.stroke(path)
    }
    fx.filter = 'none'
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, foamTex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foam)
  }

  let w = 0, h = 0, dpr = 1
  // photo placement: cover the screen, coffee at a set spot, zooming in on it at the end
  const layout = () => {
    const wide = w / h >= 0.9
    const iw = PHOTO.aspect, ih = 1 // photo in "height" units
    const cover = Math.max(w / iw, h / ih) // px per photo-height unit
    const coffeeH = PHOTO.coffee.ry * 2 // coffee diameter in photo heights
    const want = (wide ? 0.62 : 0.5) * h // coffee diameter on screen at full zoom
    const sc = cover * (wide ? 1.08 : 1.05) * Math.pow(Math.max(1, want / (coffeeH * cover * 1.08)), zoom)
    const target: P = wide ? [w * (0.66 - 0.04 * zoom), h * 0.5] : [w * 0.5, h * (0.36 - 0.02 * zoom)]
    // photo coords (x in heights, y in heights) of the coffee centre
    const ccx = PHOTO.coffee.cx * iw, ccy = PHOTO.coffee.cy
    let ox = target[0] - ccx * sc, oy = target[1] - ccy * sc // screen px of the photo's top-left
    ox = Math.min(0, Math.max(w - iw * sc, ox)); oy = Math.min(0, Math.max(h - ih * sc, oy))
    return { sc, ox, oy, iw }
  }
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1 : 1.75) // phones: a full-screen shader at 3x is too much
    w = canvas.clientWidth; h = canvas.clientHeight
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
    gl.viewport(0, 0, canvas.width, canvas.height); kick()
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas)
  const t0 = performance.now()
  // real liquid in the cup: the stream pushes the surface, the jug's wiggle swirls it, milk goes under and sinks
  const fluid: Fluid | null = still ? null : makeFluid(gl, small ? 128 : 192, small ? 14 : 22, buf!)
  gl.useProgram(prog); gl.uniform1i(U('uVel'), 2); gl.uniform1i(U('uDye'), 3)
  let live = 0, prevP: P | null = null
  let raf = 0, visible = true, last = t0, amp = 0
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick() }); io.observe(canvas)
  function frame(now: number) {
    raf = 0
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    zoom += (zoomTo - zoom) * Math.min(1, dt * 6)
    drawFoam()
    const flowing = pour > 0.002 && pour < 0.9
    amp += ((flowing ? 1 : 0) - amp) * Math.min(1, dt * 2.5)
    flow += ((flowing && lift < 0.05 ? 1 : 0) - flow) * Math.min(1, dt * 7)
    const pp0 = pourAt(pour), q0: P = [pp0[0] * LOGO, pp0[1] * LOGO]
    if (fluid) {
      live = flow > 0.05 ? 4 : Math.max(0, live - dt)
      if (live > 0 && dt > 0) {
        const splats: Splat[] = []
        if (flow > 0.05) {
          const sx = q0[0] * 0.5 + 0.5, sy = q0[1] * 0.5 + 0.5, t = (now - t0) / 1000
          let mx = 0, my = 0
          if (prevP) { mx = clamp((q0[0] - prevP[0]) / dt * 0.5, -1.2, 1.2); my = clamp((q0[1] - prevP[1]) / dt * 0.5, -1.2, 1.2) }
          const ml = Math.hypot(mx, my), nx = ml > 0.01 ? -my / ml : 1, ny = ml > 0.01 ? mx / ml : 0
          const wig = Math.sin(t * 5.3) * 0.45 + Math.sin(t * 8.9) * 0.15
          splats.push({ x: sx, y: sy, vx: mx * 0.7 + nx * wig, vy: my * 0.7 + ny * wig, dye: 1.6 * dt * 60 * 0.05 * flow, r: 0.0011 })
          // the stream plunges and wells back up: a ring of small outward pushes around it
          for (let k = 0; k < 5; k++) {
            const a = t * 2.1 + (k / 5) * Math.PI * 2, rr = 0.028
            splats.push({ x: sx + Math.cos(a) * rr, y: sy + Math.sin(a) * rr, vx: Math.cos(a) * 0.22 * flow, vy: Math.sin(a) * 0.22 * flow, dye: 0, r: 0.0005 })
          }
        }
        prevP = q0
        fluid.step(dt, splats)
        gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
        gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(prog)
      }
      fluid.bind(2, 3)
    }
    gl.uniform1f(U('uFluid'), fluid ? 1 : 0)
    const L = layout()
    gl.uniform2f(u.res, w, h); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.t, (now - t0) / 1000); gl.uniform1f(u.amp, amp)
    // uv = (px - o) / sc / [iw, 1]
    gl.uniform4f(u.map, -L.ox / (L.sc * L.iw), -L.oy / L.sc, 1 / (L.sc * L.iw), 1 / L.sc)
    gl.uniform4f(u.cof, PHOTO.coffee.cx, PHOTO.coffee.cy, PHOTO.coffee.rx, PHOTO.coffee.ry)
    const pp = pourAt(pour); gl.uniform2f(u.pour, pp[0] * LOGO, pp[1] * LOGO)
    const land = toScreen([pp[0] * LOGO, pp[1] * LOGO]), cw = PHOTO.coffee.rx * L.iw * L.sc
    gl.uniform2f(u.spout, spout[0], spout[1]); gl.uniform2f(u.land, land[0], land[1])
    gl.uniform1f(u.flow, still ? 0 : flow); gl.uniform1f(u.mix, clamp(pour / 0.85)); gl.uniform1f(u.sw, Math.max(1.5, cw * 0.034))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (visible && !still && (amp > 0.002 || flow > 0.002 || live > 0 || Math.abs(zoomTo - zoom) > 0.0005)) raf = requestAnimationFrame(frame)
  }
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame) }
  resize()
  const toScreen = (q: P): P => {
    const L = layout()
    const ux = PHOTO.coffee.cx + q[0] * PHOTO.coffee.rx, uy = PHOTO.coffee.cy + q[1] * PHOTO.coffee.ry
    return [L.ox + ux * L.iw * L.sc, L.oy + uy * L.sc]
  }
  return {
    setPour(t) { t = clamp(t); if (Math.abs(t - pour) > 1e-5) { pour = t; kick() } },
    setLift(l) { lift = clamp(l) },
    setSpout(x, y) { spout = [x, y] },
    setZoom(z) { z = clamp(z); if (z !== zoomTo) { zoomTo = z; kick() } },
    toScreen,
    coffeeSize() { const L = layout(); return [PHOTO.coffee.rx * L.iw * L.sc, PHOTO.coffee.ry * L.sc] },
    pourScreen() { const p = pourAt(pour); return toScreen([p[0] * LOGO, p[1] * LOGO]) },
    pour: () => pour + lift * 0,
    destroy() { cancelAnimationFrame(raf); fluid?.destroy(); ro.disconnect(); io.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}

/** Screen positions for the two Doppler notes: the bunched-up edge and the stretched-out edge of the outer ring. */
export function noteAnchors(): [P, P] {
  const o = polys[0]; let r = o[0], l = o[0]
  for (const q of o) { if (q[0] > r[0]) r = q; if (q[0] < l[0]) l = q }
  return [[r[0] * LOGO, centres[0][1] * LOGO], [l[0] * LOGO, centres[0][1] * LOGO]]
}
