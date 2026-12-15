/*
 * A small stable-fluids solver (Stam 1999) on the GPU, for the coffee's surface.
 * Same scheme as Pavel Dobryakov's WebGL Fluid Simulation (MIT,
 * github.com/PavelDoGreat/WebGL-Fluid-Simulation): advect, vorticity, divergence,
 * Jacobi pressure, gradient subtract. Here the domain is the cup: a disc, with the
 * walls holding the liquid in.
 *
 * Coordinates are "sim uv" (0..1 across the coffee's diameter), the same mapping the hero
 * shader uses (uv = q * .5 + .5 for coffee-local q). Velocity is in sim uv per second.
 * Dye is milk that has gone under the crema: it swirls, spreads and slowly sinks away.
 */

export type Splat = { x: number; y: number; vx: number; vy: number; dye: number; r: number }
export type Fluid = {
  /** advance the liquid by dt seconds, adding the splats first */
  step(dt: number, splats: Splat[]): void
  /** bind velocity and dye for sampling on two texture units */
  bind(velUnit: number, dyeUnit: number): void
  destroy(): void
}

const VS = `precision highp float;
attribute vec2 a; uniform vec2 tx;
varying vec2 vUv, vL, vR, vT, vB;
void main(){ vUv = a * .5 + .5; vL = vUv - vec2(tx.x, 0.); vR = vUv + vec2(tx.x, 0.); vT = vUv + vec2(0., tx.y); vB = vUv - vec2(0., tx.y); gl_Position = vec4(a, 0., 1.); }`
const HEAD = `precision highp float; varying vec2 vUv, vL, vR, vT, vB;
float cup(vec2 p){ return 1. - smoothstep(.96, .99, length(p * 2. - 1.)); }
`
const ADVECT = HEAD + `uniform sampler2D uVel, uSrc; uniform float dt, diss;
void main(){ vec2 c = vUv - dt * texture2D(uVel, vUv).xy; gl_FragColor = diss * texture2D(uSrc, c) * cup(vUv); }`
const SPLAT = HEAD + `uniform sampler2D uSrc; uniform vec2 pt; uniform vec3 val; uniform float r;
void main(){ vec2 d = vUv - pt; gl_FragColor = texture2D(uSrc, vUv) + vec4(val * exp(-dot(d, d) / r), 0.) * cup(vUv); }`
const CURL = HEAD + `uniform sampler2D uVel;
void main(){ float c = texture2D(uVel, vR).y - texture2D(uVel, vL).y - texture2D(uVel, vT).x + texture2D(uVel, vB).x; gl_FragColor = vec4(.5 * c, 0., 0., 1.); }`
const VORT = HEAD + `uniform sampler2D uVel, uCurl; uniform float k, dt;
void main(){
  float L = texture2D(uCurl, vL).x, R = texture2D(uCurl, vR).x, T = texture2D(uCurl, vT).x, B = texture2D(uCurl, vB).x, C = texture2D(uCurl, vUv).x;
  vec2 f = .5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); f /= length(f) + 1e-4; f *= k * C; f.y *= -1.;
  gl_FragColor = vec4((texture2D(uVel, vUv).xy + f * dt) * cup(vUv), 0., 1.); }`
const DIV = HEAD + `uniform sampler2D uVel;
void main(){ float d = .5 * (texture2D(uVel, vR).x - texture2D(uVel, vL).x + texture2D(uVel, vT).y - texture2D(uVel, vB).y); gl_FragColor = vec4(d, 0., 0., 1.); }`
const PRESS = HEAD + `uniform sampler2D uP, uDiv;
void main(){ float p = texture2D(uP, vL).x + texture2D(uP, vR).x + texture2D(uP, vT).x + texture2D(uP, vB).x; gl_FragColor = vec4(.25 * (p - texture2D(uDiv, vUv).x), 0., 0., 1.); }`
const GRAD = HEAD + `uniform sampler2D uP, uVel;
void main(){ vec2 g = .5 * vec2(texture2D(uP, vR).x - texture2D(uP, vL).x, texture2D(uP, vT).x - texture2D(uP, vB).x);
  gl_FragColor = vec4((texture2D(uVel, vUv).xy - g) * cup(vUv), 0., 1.); }`
const SCALE = HEAD + `uniform sampler2D uSrc; uniform float s; void main(){ gl_FragColor = texture2D(uSrc, vUv) * s; }`

export function makeFluid(gl: WebGLRenderingContext, N: number, iters: number, buffer: WebGLBuffer): Fluid | null {
  const hf = gl.getExtension('OES_texture_half_float'), lin = gl.getExtension('OES_texture_half_float_linear')
  if (!hf || !lin) return null
  const TYPE = hf.HALF_FLOAT_OES
  const compile = (fs: string) => {
    const mk = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); return o }
    const p = gl.createProgram()!
    gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs))
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null
    const cache: Record<string, WebGLUniformLocation | null> = {}
    return { p, u: (n: string) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) }
  }
  const P = { advect: compile(ADVECT), splat: compile(SPLAT), curl: compile(CURL), vort: compile(VORT), div: compile(DIV), press: compile(PRESS), grad: compile(GRAD), scale: compile(SCALE) }
  if (Object.values(P).some((x) => !x)) return null
  type Prog = NonNullable<typeof P.advect>
  const fbo = () => {
    const tex = gl.createTexture()!; gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, TYPE, null)
    const fb = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
    return { tex, fb }
  }
  const pair = () => { let a = fbo(), b = fbo(); return { get read() { return a }, get write() { return b }, swap() { const t = a; a = b; b = t } } }
  const vel = pair(), dye = pair(), pres = pair(), div = fbo(), curl = fbo()
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  if (!ok) return null

  let unit = 0
  const use = (pr: Prog) => { gl.useProgram(pr.p); gl.uniform2f(pr.u('tx'), 1 / N, 1 / N); unit = 0 }
  const tex = (pr: Prog, name: string, t: WebGLTexture) => { const k = 4 + unit++; gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u(name), k) }
  const draw = (target: { fb: WebGLFramebuffer }) => { gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb); gl.drawArrays(gl.TRIANGLES, 0, 3) }

  return {
    step(dt, splats) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
      gl.viewport(0, 0, N, N); gl.disable(gl.BLEND)
      for (const s of splats) {
        use(P.splat!); gl.uniform2f(P.splat!.u('pt'), s.x, s.y); gl.uniform1f(P.splat!.u('r'), s.r)
        gl.uniform3f(P.splat!.u('val'), s.vx, s.vy, 0); tex(P.splat!, 'uSrc', vel.read.tex); draw(vel.write); vel.swap()
        if (s.dye > 0) { use(P.splat!); gl.uniform3f(P.splat!.u('val'), s.dye, 0, 0); tex(P.splat!, 'uSrc', dye.read.tex); draw(dye.write); dye.swap() }
      }
      use(P.curl!); tex(P.curl!, 'uVel', vel.read.tex); draw(curl)
      use(P.vort!); gl.uniform1f(P.vort!.u('k'), 9); gl.uniform1f(P.vort!.u('dt'), dt); tex(P.vort!, 'uVel', vel.read.tex); tex(P.vort!, 'uCurl', curl.tex); draw(vel.write); vel.swap()
      use(P.div!); tex(P.div!, 'uVel', vel.read.tex); draw(div)
      use(P.scale!); gl.uniform1f(P.scale!.u('s'), 0.8); tex(P.scale!, 'uSrc', pres.read.tex); draw(pres.write); pres.swap()
      for (let i = 0; i < iters; i++) { use(P.press!); tex(P.press!, 'uP', pres.read.tex); tex(P.press!, 'uDiv', div.tex); draw(pres.write); pres.swap() }
      use(P.grad!); tex(P.grad!, 'uP', pres.read.tex); tex(P.grad!, 'uVel', vel.read.tex); draw(vel.write); vel.swap()
      // velocity settles quickly (the crema is viscous); milk sinks away over several seconds
      use(P.advect!); gl.uniform1f(P.advect!.u('dt'), dt); gl.uniform1f(P.advect!.u('diss'), Math.pow(0.35, dt)); tex(P.advect!, 'uVel', vel.read.tex); tex(P.advect!, 'uSrc', vel.read.tex); draw(vel.write); vel.swap()
      use(P.advect!); gl.uniform1f(P.advect!.u('dt'), dt); gl.uniform1f(P.advect!.u('diss'), Math.pow(0.82, dt)); tex(P.advect!, 'uVel', vel.read.tex); tex(P.advect!, 'uSrc', dye.read.tex); draw(dye.write); dye.swap()
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    },
    bind(vu, du) {
      gl.activeTexture(gl.TEXTURE0 + vu); gl.bindTexture(gl.TEXTURE_2D, vel.read.tex)
      gl.activeTexture(gl.TEXTURE0 + du); gl.bindTexture(gl.TEXTURE_2D, dye.read.tex)
    },
    destroy() { for (const t of [vel.read, vel.write, dye.read, dye.write, pres.read, pres.write, div, curl]) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb) } },
  }
}
