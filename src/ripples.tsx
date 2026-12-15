import { useEffect, useRef } from 'react'
import { reducedMotion } from './hooks'

/**
 * Doppler rings: the tree-ring lines of the logo, sent out as waves from a moving source.
 * Each ring keeps the centre it was born at, so when the source moves the rings bunch up
 * in front of it and spread out behind it — the Doppler effect, drawn.
 *
 * mode "pointer": the source eases after the cursor (or finger), drifting on its own when idle.
 * mode "scroll":  the source sits in the box and is pushed by scroll speed.
 */
type Ring = { x: number; y: number; born: number; seed: number }

const TAU = Math.PI * 2
function wobble(a: number, seed: number) {
  // a few low harmonics, like the uneven growth of a tree ring
  return 1 + 0.035 * Math.sin(a * 3 + seed) + 0.022 * Math.sin(a * 5 + seed * 1.7) + 0.012 * Math.sin(a * 9 + seed * 2.3)
}

export function Ripples({ mode, color, hx = 0.72, hy = 0.42, speed = 70, every = 0.62, width = 1.4, className }: {
  mode: 'pointer' | 'scroll'; color: string; hx?: number; hy?: number; speed?: number; every?: number; width?: number; className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext('2d')!
    const still = reducedMotion()
    let w = 0, h = 0, dpr = 1
    const size = () => {
      const r = cv.getBoundingClientRect()
      dpr = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr)
    }
    size()
    const ro = new ResizeObserver(size); ro.observe(cv)

    const src = { x: w * hx, y: h * hy }
    const aim = { x: src.x, y: src.y }
    let touched = 0 // when the pointer last moved over us
    const rings: Ring[] = []
    let clock = 0, last = performance.now(), lastEmit = -every, seed = 0
    let lastScroll = scrollY, push = 0
    let visible = true

    const onMove = (e: PointerEvent) => {
      if (mode !== 'pointer') return
      const r = cv.getBoundingClientRect()
      if (e.clientY < r.top || e.clientY > r.bottom) return
      aim.x = e.clientX - r.left; aim.y = e.clientY - r.top; touched = clock
    }
    addEventListener('pointermove', onMove, { passive: true })
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { last = performance.now(); raf = requestAnimationFrame(frame) } })
    io.observe(cv)

    // start with the box already full of rings so it never looks empty
    for (let k = 0; k < 14; k++) rings.push({ x: src.x, y: src.y, born: -k * every, seed: (seed += 1.37) })

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.strokeStyle = color
      ctx.lineWidth = width
      const maxR = Math.hypot(w, h)
      for (const ring of rings) {
        const R = (clock - ring.born) * speed + 6
        if (R > maxR) continue
        const fade = Math.min(1, R / 40) * Math.max(0, 1 - R / (maxR * 0.85))
        if (fade <= 0.01) continue
        ctx.globalAlpha = fade
        ctx.beginPath()
        for (let i = 0; i <= 96; i++) {
          const a = (i / 96) * TAU, rr = R * wobble(a, ring.seed)
          const px = ring.x + Math.cos(a) * rr, py = ring.y + Math.sin(a) * rr * 0.96
          if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py)
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    let raf = 0
    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      clock += dt
      if (mode === 'pointer') {
        if (clock - touched > 2.5) { // idle: a slow figure-of-eight around home
          aim.x = w * hx + Math.sin(clock * 0.35) * w * 0.12
          aim.y = h * hy + Math.sin(clock * 0.7) * h * 0.08
        }
      } else {
        const v = scrollY - lastScroll; lastScroll = scrollY
        push += (Math.max(-60, Math.min(60, v)) - push) * 0.08
        aim.x = w * hx
        aim.y = h * hy + push * h * 0.012
      }
      const k = 1 - Math.exp(-dt * 2.2)
      src.x += (aim.x - src.x) * k; src.y += (aim.y - src.y) * k
      if (clock - lastEmit >= every) { lastEmit = clock; rings.push({ x: src.x, y: src.y, born: clock, seed: (seed += 1.37) }) }
      const maxR = Math.hypot(w, h)
      while (rings.length && (clock - rings[0].born) * speed > maxR) rings.shift()
      draw()
      if (visible) raf = requestAnimationFrame(frame)
    }
    if (still) { clock = 14 * every; draw() } else raf = requestAnimationFrame(frame)

    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', onMove) }
  }, [mode, color, hx, hy, speed, every, width])
  return <canvas ref={ref} className={'ripples ' + (className ?? '')} aria-hidden />
}

/** Route change: one wave rolls out from where you tapped and washes the old page away. */
export function useWaveTransition(key: string) {
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (reducedMotion()) return
    const w = window as unknown as { __noWave?: boolean }
    if (w.__noWave) { w.__noWave = false; return }
    const at = (window as unknown as { __tap?: [number, number] }).__tap ?? [innerWidth / 2, 90]
    const el = document.createElement('div')
    el.className = 'wave'
    el.style.setProperty('--x', at[0] + 'px'); el.style.setProperty('--y', at[1] + 'px')
    document.body.appendChild(el)
    const t = setTimeout(() => el.remove(), 1600)
    return () => { clearTimeout(t); el.remove() }
  }, [key])
  useEffect(() => {
    const on = (e: PointerEvent) => { (window as unknown as { __tap?: [number, number] }).__tap = [e.clientX, e.clientY] }
    addEventListener('pointerdown', on, { passive: true }); return () => removeEventListener('pointerdown', on)
  }, [])
}
