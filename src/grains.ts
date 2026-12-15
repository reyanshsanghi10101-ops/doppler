/**
 * Grains: a few thousand coffee-ground particles drawn with WebGL.
 * They form a shape, scatter from the cursor and drift back, and flow from one shape
 * to the next as `morph` goes 0 → shapes.length - 1 (driven by scroll).
 */
export type Shape = Float32Array // xy pairs in -1..1

const SAMPLE = 420
function sampler(draw: (x: CanvasRenderingContext2D, s: number) => void | Promise<void>) {
  return async (n: number, seed: number): Promise<Shape> => {
    const c = document.createElement('canvas'); c.width = c.height = SAMPLE
    const x = c.getContext('2d', { willReadFrequently: true })!
    x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineCap = 'round'; x.lineJoin = 'round'
    await draw(x, SAMPLE)
    const d = x.getImageData(0, 0, SAMPLE, SAMPLE).data
    const pts: number[] = []
    for (let y = 0; y < SAMPLE; y++) for (let i = 0; i < SAMPLE; i++) if (d[(y * SAMPLE + i) * 4 + 3] > 128) pts.push(i, y)
    const out = new Float32Array(n * 2)
    let s = seed
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const m = pts.length / 2
    for (let k = 0; k < n; k++) {
      const j = Math.floor(rnd() * m) * 2
      out[k * 2] = ((pts[j] + rnd()) / SAMPLE) * 2 - 1
      out[k * 2 + 1] = ((pts[j + 1] + rnd()) / SAMPLE) * 2 - 1
    }
    return out
  }
}

const loadImg = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })

/** The Doppler tree-ring mark, from the real logo file. */
export const logoShape = sampler(async (x, S) => {
  const img = await loadImg('logo-mark.svg')
  const h = S * 0.92, w = (img.width / img.height) * h
  x.drawImage(img, (S - w) / 2, (S - h) / 2 + S * 0.03, w, h)
  x.clearRect(0, S * 0.93, S, S) // the two tiny ticks under the mark
})

/** A roasted bean with its crease. */
export const beanShape = sampler((x, S) => {
  x.save(); x.translate(S / 2, S / 2); x.rotate(-0.42)
  x.beginPath(); x.ellipse(0, 0, S * 0.27, S * 0.4, 0, 0, Math.PI * 2); x.fill()
  x.globalCompositeOperation = 'destination-out'; x.lineWidth = S * 0.045
  x.beginPath(); x.moveTo(0, -S * 0.34); x.bezierCurveTo(S * 0.11, -S * 0.12, -S * 0.11, S * 0.12, 0, S * 0.34); x.stroke()
  x.restore()
})

/** A cup on its saucer with three threads of steam. */
export const cupShape = sampler((x, S) => {
  const u = S / 100
  x.beginPath() // cup body
  x.moveTo(22 * u, 46 * u); x.lineTo(70 * u, 46 * u); x.bezierCurveTo(70 * u, 66 * u, 62 * u, 78 * u, 46 * u, 78 * u); x.bezierCurveTo(30 * u, 78 * u, 22 * u, 66 * u, 22 * u, 46 * u); x.fill()
  x.lineWidth = 6 * u; x.beginPath(); x.ellipse(74 * u, 57 * u, 7 * u, 8 * u, 0, -Math.PI / 2, Math.PI / 2); x.stroke() // handle
  x.beginPath(); x.ellipse(46 * u, 82 * u, 36 * u, 4.5 * u, 0, 0, Math.PI * 2); x.fill() // saucer
  x.lineWidth = 3.2 * u
  for (const dx of [-11, 0, 11]) { // steam
    x.beginPath(); x.moveTo((46 + dx) * u, 40 * u)
    x.bezierCurveTo((40 + dx) * u, 32 * u, (52 + dx) * u, 26 * u, (46 + dx) * u, 18 * u); x.bezierCurveTo((42 + dx) * u, 13 * u, (48 + dx) * u, 10 * u, (46 + dx) * u, 6 * u); x.stroke()
  }
})

/** A map pin over two ripples: here, on Kamla Marg. */
export const pinShape = sampler((x, S) => {
  const u = S / 100
  x.beginPath(); x.arc(50 * u, 34 * u, 22 * u, Math.PI * 0.82, Math.PI * 2.18); x.lineTo(50 * u, 76 * u); x.closePath(); x.fill()
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(50 * u, 34 * u, 8.5 * u, 0, Math.PI * 2); x.fill()
  x.globalCompositeOperation = 'source-over'; x.lineWidth = 2.6 * u
  x.beginPath(); x.ellipse(50 * u, 80 * u, 22 * u, 5 * u, 0, 0, Math.PI * 2); x.stroke()
  x.beginPath(); x.ellipse(50 * u, 81 * u, 38 * u, 9 * u, 0, 0, Math.PI * 2); x.stroke()
})

const VS = `attribute vec2 p; attribute vec3 c; attribute float s; uniform vec2 res; uniform float dpr; varying vec3 vc;
void main(){ vc = c; gl_Position = vec4(p / res * 2. - 1., 0., 1.); gl_Position.y *= -1.; gl_PointSize = s * dpr; }`
const FS = `precision mediump float; varying vec3 vc;
void main(){ vec2 q = gl_PointCoord - .5; float d = length(q); if (d > .5) discard; gl_FragColor = vec4(vc, smoothstep(.5, .3, d)); }`

export type Grains = { destroy(): void; set(o: { morph?: number; cx?: number; cy?: number; scale?: number }): void }

export async function startGrains(canvas: HTMLCanvasElement, shapes: Shape[], n: number, still: boolean): Promise<Grains> {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: false, alpha: true })!
  const sh = (t: number, src: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, src); gl.compileShader(o); return o }
  const prog = gl.createProgram()!
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog)
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

  // particle state
  const pos = new Float32Array(n * 2), vel = new Float32Array(n * 2), col = new Float32Array(n * 3), size = new Float32Array(n), delay = new Float32Array(n)
  // espresso, walnut, crema and a little cream: coffee grounds catch the light unevenly
  const pal = [[0.165, 0.13, 0.11], [0.48, 0.29, 0.18], [0.66, 0.45, 0.28], [0.95, 0.92, 0.87]]
  let s = 99; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < n; i++) {
    const r = rnd(), c = pal[r < 0.5 ? 0 : r < 0.78 ? 1 : r < 0.93 ? 2 : 3]
    col.set(c, i * 3); size[i] = 1.6 + rnd() * rnd() * 3.4; delay[i] = rnd()
    pos[i * 2] = rnd() * innerWidth; pos[i * 2 + 1] = rnd() * innerHeight
  }
  const buf = (data: Float32Array, name: string, k: number, dyn = false) => {
    const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, k, gl.FLOAT, false, 0, 0); return b
  }
  const posBuf = buf(pos, 'p', 2, true); buf(col, 'c', 3); buf(size, 's', 1)
  const uRes = gl.getUniformLocation(prog, 'res'), uDpr = gl.getUniformLocation(prog, 'dpr')

  const opt = { morph: 0, cx: 0.5, cy: 0.5, scale: 0.3 }
  let w = 0, h = 0, dpr = 1
  const size_ = () => {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height)
  }
  size_(); const ro = new ResizeObserver(size_); ro.observe(canvas)

  const mouse = { x: -9999, y: -9999, vx: 0, vy: 0 }
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
    if (mouse.x > -9000) { mouse.vx = x - mouse.x; mouse.vy = y - mouse.y }
    mouse.x = x; mouse.y = y
  }
  const onLeave = () => { mouse.x = mouse.y = -9999 }
  addEventListener('pointermove', onMove, { passive: true }); document.addEventListener('pointerleave', onLeave)

  let visible = true, raf = 0, t = 0, last = performance.now()
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) } })
  io.observe(canvas)

  function frame(now: number) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now; t += dt
    const S = Math.min(w, h) * opt.scale, cx = w * opt.cx, cy = h * opt.cy
    const m = Math.max(0, Math.min(shapes.length - 1, opt.morph))
    const a = Math.min(shapes.length - 2, Math.floor(m)), f = m - a
    const A = shapes[a], B = shapes[a + 1]
    const R = Math.max(90, S * 0.55), R2 = R * R
    const sp = Math.min(40, Math.hypot(mouse.vx, mouse.vy)); mouse.vx *= 0.9; mouse.vy *= 0.9
    for (let i = 0; i < n; i++) {
      // each grain leaves a little earlier or later, so the change flows instead of snapping
      let g = (f - delay[i] * 0.35) / 0.65; g = g < 0 ? 0 : g > 1 ? 1 : g; g = g * g * (3 - 2 * g)
      const i2 = i * 2
      let tx = cx + (A[i2] + (B[i2] - A[i2]) * g) * S
      let ty = cy + (A[i2 + 1] + (B[i2 + 1] - A[i2 + 1]) * g) * S
      if (!still) { // breathing, and an arc in the middle of a morph
        const k = Math.sin(g * Math.PI)
        tx += Math.sin(t * 0.9 + i) * 0.8 + k * Math.sin(i * 1.7) * S * 0.25
        ty += Math.cos(t * 0.7 + i * 1.3) * 0.8 + k * Math.cos(i * 2.3) * S * 0.25
      }
      let vx = vel[i2], vy = vel[i2 + 1], px = pos[i2], py = pos[i2 + 1]
      vx += (tx - px) * 0.012; vy += (ty - py) * 0.012
      const dx = px - mouse.x, dy = py - mouse.y, d2 = dx * dx + dy * dy
      if (d2 < R2 && !still) { // a breath across the grounds: stronger when the cursor moves fast
        const d = Math.sqrt(d2) + 0.001, push = (1 - d / R) * (1.2 + sp * 0.12)
        vx += (dx / d) * push + mouse.vx * 0.015 * (1 - d / R); vy += (dy / d) * push + mouse.vy * 0.015 * (1 - d / R)
      }
      vx *= 0.9; vy *= 0.9
      pos[i2] = px + vx; pos[i2 + 1] = py + vy; vel[i2] = vx; vel[i2 + 1] = vy
    }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(uRes, w, h); gl.uniform1f(uDpr, dpr)
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos)
    gl.drawArrays(gl.POINTS, 0, n)
    if (visible) raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  return {
    set(o) { Object.assign(opt, o) },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', onMove); document.removeEventListener('pointerleave', onLeave) },
  }
}
