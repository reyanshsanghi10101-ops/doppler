import { useEffect, useMemo, useRef, useState } from 'react'

/**
 * Torn & taped: close-ups of real plates, torn into strips and taped over the dish's name.
 * Scroll lays each plate down piece by piece, the photos develop on the paper like prints,
 * then the pieces slide away for the next; the cursor shifts the scraps at different depths.
 */
const DISHES: { img: string; top: string; bottom: string; name: string; price: string; note: string; bg: string; focus: string; close?: [number, number][]; lo?: boolean }[] = [
  { img: 'turkish-eggs.jpg', top: 'Turkish', bottom: 'Eggs', name: 'The Pink City Turkish Eggs', price: '₹550', note: 'Poached eggs on beetroot labneh, chilli oil and sourdough.', bg: '#b23a5c', focus: '50% 55%', lo: true },
  { img: 'pizzette.jpg', top: 'Pizz', bottom: 'ette', name: 'Pizzette, 8 inches', price: 'from ₹450', note: 'Confit tomato, buffalo mozzarella, basil. Five ways, till 10 pm.', bg: '#c4432a', focus: '50% 45%' },
  { img: 'espresso-sign.jpg', top: 'Espresso', bottom: 'Bar', name: 'The espresso bar', price: 'Pour-overs too', note: 'The machine, the drippers and the slow bar, a few steps from your table.', bg: '#3b4a52', focus: '50% 62%', close: [[0.38, 0.82], [0.3, 0.52]] },
  { img: 'dua-lipa.jpg', top: 'Dua', bottom: 'Lipa', name: 'Dolce Caprese, aka the Dua Lipa', price: '₹340', note: 'Vanilla soft serve, olive oil, flaky salt, basil, balsamic.', bg: '#56633f', focus: '50% 62%' },
  { img: 'pancakes.jpg', top: 'Ragi', bottom: 'Stack', name: 'Ragi Pancakes', price: '₹580', note: 'Cashew cream, tropical fruit, house granola. Stacked like your day.', bg: '#a36b14', focus: '50% 50%', lo: true },
  { img: 'thai-curry.jpg', top: 'Green', bottom: 'Curry', name: 'Thai Curry & Rice Bowl', price: '₹680', note: 'Chef’s green curry, vegetables, jasmine rice. Vegan and gluten free.', bg: '#3f5a3a', focus: '50% 50%' },
  { img: 'chia-pour.jpg', top: 'Chia', bottom: 'Pour', name: 'Chia Pudding & Fresh Fruit', price: '₹560', note: 'Chia, maple, coconut milk and cashew cream, poured at the table.', bg: '#2a211c', focus: '50% 70%', close: [[0.5, 0.6], [0.45, 0.4]] },
]
function rng(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }

/** A rough torn edge: a polygon that wanders around the piece's rectangle. */
function tornPath(r: () => number) {
  const pts: string[] = []
  const edge = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => {
    for (let i = 0; i < 14; i++) {
      const t = i / 14, j = (r() - 0.5) * 3.2 + (r() < 0.15 ? (r() - 0.5) * 5 : 0)
      pts.push(`${(x0 + (x1 - x0) * t + nx * j).toFixed(2)}% ${(y0 + (y1 - y0) * t + ny * j).toFixed(2)}%`)
    }
  }
  edge(2, 2, 98, 2, 0, 1); edge(98, 2, 98, 98, 1, 0); edge(98, 98, 2, 98, 0, 1); edge(2, 98, 2, 2, 1, 0)
  return `polygon(${pts.join(',')})`
}

type Piece = { l: number; t: number; w: number; h: number; rot: number; dx: number; dy: number; depth: number; clip: string; tape: number; zoom: number; fx?: number; fy?: number }

/** The plate torn into five pieces and taped back slightly out of line, plus two close-up scraps. */
function layout(seed: number, close?: [number, number][], lo = false): Piece[] {
  const r = rng(seed * 97 + 13)
  const base: Omit<Piece, 'rot' | 'dx' | 'dy' | 'depth' | 'clip' | 'tape'>[] = [
    { l: 0, t: 0, w: 56, h: 50, zoom: 1 }, { l: 54, t: 0, w: 46, h: 58, zoom: 1 },
    { l: 0, t: 48, w: 38, h: 52, zoom: 1 }, { l: 36, t: 50, w: 34, h: 50, zoom: 1 }, { l: 68, t: 56, w: 32, h: 44, zoom: 1 },
    { l: -14, t: 58, w: 30, h: 34, zoom: lo ? 1.5 : 2.4, fx: close?.[0][0] ?? 0.48, fy: close?.[0][1] ?? 0.5 }, { l: 80, t: -8, w: 28, h: 30, zoom: lo ? 1.7 : 2.8, fx: close?.[1][0] ?? 0.55, fy: close?.[1][1] ?? 0.42 },
  ]
  return base.map((b) => ({
    ...b, rot: (r() - 0.5) * (b.zoom > 1 ? 14 : 5), dx: (r() - 0.5) * 14, dy: (r() - 0.5) * 12, depth: b.zoom > 1 ? 30 + r() * 20 : 4 + r() * 14, clip: tornPath(r), tape: r(),
  })).map((p, i) => (i === 0 ? { ...p, tape: 0.9 } : p))
}

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ease = (x: number) => x * x * (3 - 2 * x)

/**
 * The plates, one at a time and at your pace: swipe, tap the plate or use the arrows (and it moves on by
 * itself, slowly, while you watch). Each plate is laid down piece by piece and develops like a print;
 * the old one slides away first. Scrolling just passes the section, so nothing races by.
 */
const HOLD = 9000 // ms a plate stays before the next one comes in by itself
const LAY = 2600, LEAVE = 1100 // ms to lay down and develop, and to slide away
export function Torn() {
  const [i, setI] = useState(0)
  const stage = useRef<HTMLElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const ctl = useRef<{ go: (k: number, user?: boolean) => void }>({ go: () => {} })
  const d = DISHES[i]
  const pieces = useMemo(() => layout(i + 1, d.close, d.lo), [i, d.close, d.lo])
  useEffect(() => { // preload the neighbours so a plate never waits for its photo
    [i + 1, i - 1].forEach((k) => { const im = new Image(); im.src = `img/${DISHES[(k + DISHES.length) % DISHES.length].img}` })
  }, [i])
  useEffect(() => {
    const pn = pin.current!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, mx = 0, my = 0, tx = 0, ty = 0, cur = 0
    let enter = performance.now(), leave = 0, next = -1, seen = false, quietUntil = 0
    const bar = () => pn.style.setProperty('--hold', '0')
    const go = (k: number, user = false) => {
      k = (k + DISHES.length) % DISHES.length
      if (k === cur || next >= 0) return
      if (user) quietUntil = performance.now() + 20000 // someone is browsing: don't move on under them
      next = k; leave = performance.now(); bar(); kick()
    }
    ctl.current.go = go
    const paint = () => {
      raf = 0
      const now = performance.now()
      mx += (tx - mx) * 0.12; my += (ty - my) * 0.12
      if (next >= 0 && (still || now - leave > LEAVE + 60)) { cur = next; next = -1; setI(cur); enter = now }
      const out = next >= 0 && !still ? clamp((now - leave) / LEAVE) : 0
      const lay = still || !seen ? (still ? 1 : 0) : clamp((now - enter) / LAY)
      pn.querySelectorAll<HTMLElement>('.scrap').forEach((sc, n) => {
        const dx = +sc.dataset.dx!, dy = +sc.dataset.dy!, rot = +sc.dataset.rot!, depth = +sc.dataset.depth!
        const inn = still ? 1 : ease(clamp((lay - n * 0.06) / 0.5))
        const dev = still ? 1 : ease(clamp((lay - 0.3 - n * 0.05) / 0.55)) // the print develops on the paper
        const o = ease(clamp((out - n * 0.04) / 0.76))
        const a = 1 - inn
        const x = dx + o * dx * 2 + mx * depth
        const y = dy + a * 36 + o * 70 + my * depth
        const rr = rot * (1 + a * 1.5 + o * 0.8) + mx * 1.2
        sc.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rr.toFixed(2)}deg) scale(${(1 + a * 0.04 - o * 0.03).toFixed(3)})`
        sc.style.opacity = String((inn * (1 - o)).toFixed(3))
        const im = sc.querySelector('img'); if (im) im.style.opacity = dev.toFixed(3)
      })
      // the progress line fills while a plate is held; then the next one comes in
      const held = seen && next < 0 && lay >= 1 && now > quietUntil ? clamp((now - enter - LAY) / HOLD) : 0
      pn.style.setProperty('--hold', held.toFixed(3))
      if (held >= 1 && !still) go(cur + 1)
      const busy = next >= 0 || lay < 1 || Math.abs(tx - mx) > 0.002 || Math.abs(ty - my) > 0.002
      if (seen && (busy || !still)) raf = requestAnimationFrame(paint)
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint) }
    // start (and keep the clock running) only while the plates are on screen
    const io = new IntersectionObserver(([e]) => {
      const was = seen; seen = e.isIntersecting && e.intersectionRatio > 0.5
      if (seen && !was) { if (lay0()) enter = performance.now(); kick() }
      if (!seen) { cancelAnimationFrame(raf); raf = 0 }
    }, { threshold: [0, 0.5, 0.75] })
    let first = true
    const lay0 = () => { const f = first; first = false; return f }
    io.observe(pn)
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const r = pn.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width) * 2 - 1; ty = ((e.clientY - r.top) / r.height) * 2 - 1; kick() }
    // swipe left / right on phones; vertical scrolling stays native
    let sx = 0, sy = 0, st = 0
    const down = (e: TouchEvent) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = performance.now() }
    const up = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4 && performance.now() - st < 800) go(cur + (dx < 0 ? 1 : -1), true)
    }
    pn.addEventListener('pointermove', move); pn.addEventListener('touchstart', down, { passive: true }); pn.addEventListener('touchend', up, { passive: true })
    paint()
    return () => { cancelAnimationFrame(raf); io.disconnect(); pn.removeEventListener('pointermove', move); pn.removeEventListener('touchstart', down); pn.removeEventListener('touchend', up) }
  }, [])
  const go = (k: number) => ctl.current.go(k, true)
  return (
    <section className="torn-stage" ref={stage} aria-label="Signature plates" aria-roledescription="carousel">
      <div className="torn" ref={pin} style={{ background: d.bg }}>
        <h2 className="torn-name" aria-hidden key={'n' + i}><span>{d.top}</span><span>{d.bottom}</span></h2>
        <button className="collage" key={i} onClick={() => go(i + 1)} aria-label={`${d.name}. Show the next plate`}>
          {pieces.map((p, k) => (
            <span key={k} className="scrap" data-dx={p.dx} data-dy={p.dy} data-rot={p.rot} data-depth={p.depth} style={{
              left: `${p.l}%`, top: `${p.t}%`, width: `${p.w}%`, height: `${p.h}%`, opacity: 0, ['--k' as string]: k,
            }}>
              <span className="paper" style={{ clipPath: p.clip }}>
                {p.zoom === 1
                  ? <img src={`img/${d.img}`} alt="" draggable={false} style={{ left: `${(-p.l / p.w) * 100}%`, top: `${(-p.t / p.h) * 100}%`, width: `${(100 / p.w) * 100}%`, height: `${(100 / p.h) * 100}%`, objectPosition: d.focus }} />
                  : <img src={`img/${d.img}`} alt="" draggable={false} className="close" style={{ width: `${p.zoom * 100}%`, height: `${p.zoom * 100}%`, left: `${-(p.zoom - 1) * 100 * (p.fx ?? 0.5)}%`, top: `${-(p.zoom - 1) * 100 * (p.fy ?? 0.5)}%`, objectPosition: d.focus }} />}
              </span>
              {p.tape > 0.45 && <i className="tape" style={{ left: `${10 + p.tape * 50}%`, transform: `rotate(${(p.tape - 0.5) * 30}deg)` }} />}
              {k === 0 && <i className="tape b" />}
            </span>
          ))}
        </button>
        <div className="torn-info" key={'i' + i} aria-live="polite">
          <b>{d.name}</b><span>{d.price}</span><p>{d.note}</p>
        </div>
        <div className="torn-nav">
          <span>{String(i + 1).padStart(2, '0')} / {String(DISHES.length).padStart(2, '0')}</span>
          <button onClick={() => go(i - 1)} aria-label="Previous plate">←</button>
          <button onClick={() => go(i + 1)} aria-label="Next plate">→</button>
          <a className="btn light" href="#/menu">Full menu</a>
        </div>
        <p className="torn-hint" aria-hidden>Swipe for the next plate</p>
        <div className="torn-bar" aria-hidden>{DISHES.map((x, k) => <i key={x.img} className={k === i ? 'on' : k < i ? 'done' : ''} />)}</div>
      </div>
    </section>
  )
}
