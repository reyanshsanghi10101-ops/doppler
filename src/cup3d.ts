import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import PROFILE from './cupProfile.json'

/**
 * Doppler's stoneware cup in 3D. The shape is traced from the café's own photo of the cup and the
 * photo itself is unwrapped onto it, so the lettering and speckles are the real ones.
 */
export type Cup3D = { set: (s: { spin: number; tiltX: number; tiltZ: number }) => void; destroy: () => void }

export async function startCup(canvas: HTMLCanvasElement): Promise<Cup3D> {
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !touch, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  const scene = new THREE.Scene()
  const pm = new THREE.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.75
  const key = new THREE.DirectionalLight(0xfff1e0, 2.2); key.position.set(-2, 3, 4); scene.add(key)
  const rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(3, 1.5, -2); scene.add(rim)

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20)
  camera.position.set(0, 0.62, 3.5); camera.lookAt(0, 0.5, 0)

  const map = await new THREE.TextureLoader().loadAsync('img/cup-tex.jpg')
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = THREE.RepeatWrapping

  const prof = PROFILE as [number, number][]
  const outerPts = [new THREE.Vector2(0.0001, 0), ...prof.map(([r, h]) => new THREE.Vector2(Math.max(0.0001, r), h))]
  const top = prof[prof.length - 1][0]
  const outer = new THREE.LatheGeometry(outerPts, 160)
  // uv.v from the lathe follows point index; the photo runs top→bottom, so flip it
  const uv = outer.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i))
  const glaze = new THREE.MeshPhysicalMaterial({ map, roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.2 })
  const cup = new THREE.Group()
  const body = new THREE.Mesh(outer, glaze); body.rotation.y = Math.PI
  cup.add(body)
  // rim and inside, in the same clay
  const t = 0.035
  const inner: THREE.Vector2[] = [new THREE.Vector2(top, 1), new THREE.Vector2(top - t * 0.5, 1.012), new THREE.Vector2(top - t, 1)]
  for (let i = prof.length - 2; i >= 6; i -= 2) { const [r, h] = prof[i]; inner.push(new THREE.Vector2(Math.max(0.02, r - t), Math.max(0.07, h))) }
  inner.push(new THREE.Vector2(0.0001, 0.07))
  const clay = new THREE.MeshStandardMaterial({ color: 0xc8906c, roughness: 0.6, side: THREE.DoubleSide })
  cup.add(new THREE.Mesh(new THREE.LatheGeometry(inner, 160), clay))
  // a flat white inside: crema with a little latte swirl
  const c = document.createElement('canvas'); c.width = c.height = 512
  const x = c.getContext('2d')!
  const g = x.createRadialGradient(256, 256, 20, 256, 256, 256)
  g.addColorStop(0, '#e9d3b4'); g.addColorStop(0.45, '#c79363'); g.addColorStop(0.8, '#8a5530'); g.addColorStop(1, '#5c3519')
  x.fillStyle = g; x.fillRect(0, 0, 512, 512)
  x.strokeStyle = 'rgba(245,230,205,.85)'; x.lineCap = 'round'
  for (let k = 0; k < 6; k++) { x.lineWidth = 26 - k * 3; x.beginPath(); x.ellipse(256, 300 - k * 26, 120 - k * 16, 60 - k * 7, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke() }
  x.lineWidth = 8; x.beginPath(); x.moveTo(256, 120); x.lineTo(256, 360); x.stroke()
  const crema = new THREE.CanvasTexture(c); crema.colorSpace = THREE.SRGBColorSpace
  const fillH = 0.84
  let rf = top - t
  for (const [r, h] of prof) if (h <= fillH) rf = r - t
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(rf * 0.99, 96), new THREE.MeshPhysicalMaterial({ map: crema, roughness: 0.35, clearcoat: 0.6 }))
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = fillH; cup.add(coffee)
  cup.position.y = 0
  const pivot = new THREE.Group(); pivot.add(cup); cup.position.y = -0.5; pivot.position.y = 0.5
  scene.add(pivot)

  let raf = 0, state = { spin: 0, tiltX: 0, tiltZ: 0 }, cur = { ...state }
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false); camera.aspect = w / h
    // keep the cup filling the frame vertically
    camera.fov = 24 * Math.max(1, 0.93 / camera.aspect); camera.updateProjectionMatrix()
  }
  const frame = () => {
    raf = 0
    cur.spin += (state.spin - cur.spin) * 0.15; cur.tiltX += (state.tiltX - cur.tiltX) * 0.15; cur.tiltZ += (state.tiltZ - cur.tiltZ) * 0.15
    pivot.rotation.set(cur.tiltX, cur.spin, cur.tiltZ)
    renderer.render(scene, camera)
    if (Math.abs(state.spin - cur.spin) + Math.abs(state.tiltX - cur.tiltX) + Math.abs(state.tiltZ - cur.tiltZ) > 0.0005) raf = requestAnimationFrame(frame)
  }
  const ro = new ResizeObserver(() => { size(); if (!raf) raf = requestAnimationFrame(frame) }); ro.observe(canvas)
  size(); frame()
  return {
    set(s) { state = s; if (!raf) raf = requestAnimationFrame(frame) },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); pm.dispose() },
  }
}
