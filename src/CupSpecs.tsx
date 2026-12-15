import { useEffect, useRef } from 'react'
import type { Cup3D } from './cup3d'

/**
 * The cup, called out: the real stoneware cup, cut out of the cafe's own photo, tumbles in over
 * giant drifting type, lands upright, and leader lines draw out to what's in it. All driven by scroll.
 */
const NOTES: { t: string; d: string; x: number; y: number; side: 'l' | 'r'; at: number }[] = [
  { t: 'Hand-thrown stoneware', d: 'Speckled clay, a little different every time.', x: 0.3, y: 0.32, side: 'l', at: 0.34 },
  { t: 'Lettered by hand', d: 'Every cup carries a line from the team.', x: 0.62, y: 0.5, side: 'r', at: 0.44 },
  { t: 'From the bar', d: 'Espresso, and pour-overs from the slow bar.', x: 0.36, y: 0.72, side: 'l', at: 0.54 },
  { t: 'Every day', d: '9 am to 10 pm. Stay as long as you like.', x: 0.66, y: 0.86, side: 'r', at: 0.64 },
]
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ease = (x: number) => 1 - Math.pow(1 - x, 3)

export function CupSpecs() {
  const stage = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = stage.current!
    const cup = el.querySelector<HTMLElement>('.cs-cup')!
    const canvas = el.querySelector<HTMLCanvasElement>('.cs-3d')!
    let c3: Cup3D | null = null, dead = false, mx = 0
    // the 3D cup loads only when the section is near
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || c3) return
      io.disconnect()
      import('./cup3d').then(({ startCup }) => startCup(canvas)).then((c) => { if (dead) return c.destroy(); c3 = c; el.classList.add('has-3d'); paint() }).catch(() => { /* keep the photo */ })
    }, { rootMargin: '600px 0px' })
    io.observe(el)
    const words = Array.from(el.querySelectorAll<HTMLElement>('.cs-giant span'))
    const notes = Array.from(el.querySelectorAll<HTMLElement>('.cs-note'))
    const end = el.querySelector<HTMLElement>('.cs-end')!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const paint = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const p = still ? 0.8 : clamp(-r.top / (r.height - innerHeight))
      // tumble in (0 → .35), rest, then lift a little at the end
      // the fall starts while the section is still coming up the screen, so there's never an empty frame
      const pin = r.height - innerHeight
      const a = still ? 1 : ease(clamp((innerHeight * 0.75 - r.top) / (innerHeight * 0.75 + pin * 0.28)))
      const rot = (1 - a) * -62 + Math.sin(a * Math.PI) * 9
      const x = (1 - a) * 38, y = (1 - a) * -70 - clamp((p - 0.85) / 0.15) * 8
      if (c3) {
        // in 3D: it spins as it falls and lands with the lettering facing you
        canvas.style.transform = `translate(${x.toFixed(2)}vw, ${y.toFixed(2)}vh) scale(${(0.7 + a * 0.3).toFixed(3)})`
        const spin = (1 - a) * Math.PI * 2.5 + (p > 0.28 ? Math.sin((p - 0.28) * 9) * 0.25 * (1 - clamp((p - 0.32) / 0.1)) : 0) + mx * 0.35 + clamp((p - 0.86) / 0.14) * Math.PI * 2
        c3.set({ spin, tiltX: (1 - a) * 0.9 + 0.12, tiltZ: (1 - a) * -1.2 + Math.sin(a * Math.PI) * 0.15 })
      } else cup.style.transform = `translate(${x.toFixed(2)}vw, ${y.toFixed(2)}vh) rotate(${rot.toFixed(2)}deg) scale(${(0.7 + a * 0.3).toFixed(3)})`
      cup.style.setProperty('--shadow', a.toFixed(3)); canvas.style.setProperty('--shadow', a.toFixed(3))
      words.forEach((w, i) => (w.style.transform = `translateX(${((i % 2 ? 1 : -1) * (p * 30 - 10)).toFixed(2)}vw)`))
      notes.forEach((n, i) => n.style.setProperty('--d', ease(clamp((p - NOTES[i].at) / 0.12)).toFixed(3)))
      el.style.setProperty('--list', ease(clamp((p - 0.34) / 0.3)).toFixed(3))
      end.style.setProperty('--d', ease(clamp((p - 0.84) / 0.1)).toFixed(3))
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint) }
    const move = (e: PointerEvent) => { mx = (e.clientX / innerWidth) * 2 - 1; kick() }
    paint(); addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); el.addEventListener('pointermove', move)
    return () => { dead = true; io.disconnect(); c3?.destroy(); cancelAnimationFrame(raf); removeEventListener('scroll', kick); removeEventListener('resize', kick); el.removeEventListener('pointermove', move) }
  }, [])
  return (
    <section className="cs-stage" ref={stage} aria-label="The cup">
      <div className="cs-pin">
        <p className="cs-giant" aria-hidden><span>Hand</span><span>thrown</span><span>stoneware</span></p>
        <div className="cs-frame">
          <canvas className="cs-3d" aria-hidden />
          <img className="cs-cup" src="img/cup-cut.webp" alt="Doppler’s speckled stoneware cup" />
          {NOTES.map((n) => (
            <div key={n.t} className={'cs-note ' + n.side} style={{ ['--x' as string]: n.x, ['--y' as string]: n.y }}>
              <i className="dot" /><i className="line" />
              <div><b>{n.t}</b><span>{n.d}</span></div>
            </div>
          ))}
        </div>
        <ul className="cs-list">{NOTES.map((n, i) => <li key={n.t} style={{ ['--i' as string]: i }}><b>{n.t}</b><span>{n.d}</span></li>)}</ul>
        <div className="cs-end"><span className="kicker">The cup</span><p>Slow is the point.</p><a className="btn solid" href="#/menu">Coffee &amp; Lab menu</a></div>
      </div>
    </section>
  )
}
