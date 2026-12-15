import { useEffect, useRef, useState } from 'react'
import { go } from './router'
import { TRACK } from './smooth'
const TOUCH = TRACK > 1

/**
 * The cold americano, up close. Scroll opens it from a window to full screen, settles on the
 * word DOPPLER in the condensation, then dives through the first "O". Inside the O is the
 * Cold Bar page, which grows from the letter until it fills the screen.
 */
const LINES: { t: string; at: number }[] = [
  { t: 'Look closer.', at: 0.12 },
  { t: 'Espresso, poured over ice.', at: 0.34 },
  { t: 'Now, through the rings.', at: 0.52 },
]
// Where the inside of the first O sits in the photo, as fractions of the image width/height.
export const O_SPOT = { x: 0.4215, y: 0.495, rx: 0.0135, ry: 0.0375 }
const IMG_RATIO = 2000 / 1333
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ease = (x: number) => x * x * (3 - 2 * x)

export function CoffeeZoom() {
  const stage = useRef<HTMLElement>(null)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    const el = stage.current!
    const img = el.querySelector<HTMLElement>('.cz-img')!, frame = el.querySelector<HTMLElement>('.cz-frame')!
    const ring = el.querySelector<HTMLElement>('.cz-ring')!
    const tag = el.querySelector<HTMLElement>('.cz-tag')!, portal = el.querySelector<HTMLElement>('.cz-portal')!
    const lines = Array.from(el.querySelectorAll<HTMLElement>('.cz-line'))
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const paint = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const W = innerWidth, H = innerHeight
      const enter = clamp((H - r.top) / H)
      const p = still ? 0.3 : clamp(-r.top / (r.height - H))
      // 1. open from a window
      const open = ease(clamp(enter * 0.55 + p / 0.22))
      const inset = (1 - open) * 20
      frame.style.clipPath = `inset(${inset}% ${inset * 1.3}% round ${((1 - open) * 32).toFixed(1)}px)`
      // where the O lands on screen with object-fit: cover
      const dw = Math.max(W, H * IMG_RATIO), dh = dw / IMG_RATIO
      const ox = (W - dw) / 2 + O_SPOT.x * dw, oy = (H - dh) / 2 + O_SPOT.y * dh
      // 2. settle on the word, 3. dive into the O (exponential so the speed feels even)
      const tall = W / H < 0.9
      const read = 1 + ease(clamp((p - 0.1) / 0.3)) * (tall ? 0.04 : 1.15)
      const dive = ease(clamp((p - 0.44) / 0.48))
      const s = read * Math.pow(tall ? 60 : 30, dive)
      img.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`
      img.style.transform = `scale(${(s * (1.06 - open * 0.06)).toFixed(4)})`
      img.style.filter = TOUCH ? '' : dive > 0.25 ? `blur(${(clamp((dive - 0.25) / 0.6) * 6).toFixed(1)}px)` : ''
      // the O turns into Doppler's tree-ring mark, rings rippling out from the letter
      const sc = s * (1.06 - open * 0.06)
      const rh = 0.092 * dw * sc, rw = rh * (690 / 760)
      const ringIn = ease(clamp((p - 0.3) / 0.16))
      ring.style.width = `${rw.toFixed(1)}px`; ring.style.height = `${rh.toFixed(1)}px`
      ring.style.transform = `translate(${(ox - 0.61 * rw).toFixed(1)}px, ${(oy - 0.5 * rh).toFixed(1)}px) rotate(${((1 - ringIn) * -24).toFixed(1)}deg)`
      ring.style.setProperty('--r', (ringIn * 115).toFixed(1))
      ring.style.opacity = (ringIn * 0.82).toFixed(3)
      ring.style.filter = TOUCH ? '' : dive > 0.25 ? `blur(${(clamp((dive - 0.25) / 0.6) * 5).toFixed(1)}px)` : ''
      // the page inside the O: same ellipse as the letter's hole, growing with the zoom
      const grow = 1 + Math.pow(dive, 3) * 2.5
      const rx = O_SPOT.rx * dw * s * grow, ry = O_SPOT.ry * dh * s * grow
      const full = rx > Math.hypot(W, H) && ry > Math.hypot(W, H)
      portal.style.clipPath = full ? 'none' : `ellipse(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${ox.toFixed(1)}px ${oy.toFixed(1)}px)`
      portal.style.opacity = clamp((dive - 0.02) / 0.1).toFixed(3)
      portal.style.setProperty('--reveal', clamp((dive - 0.55) / 0.35).toFixed(3))
      portal.classList.toggle('live', dive > 0.85)
      tag.classList.toggle('on', open > 0.9 && dive < 0.1)
      el.style.setProperty('--dim', (0.1 + 0.2 * ease(clamp((p - 0.12) / 0.3))).toFixed(3))
      lines.forEach((l, i) => {
        const c = LINES[i].at, d = Math.abs(p - c)
        l.style.opacity = clamp(1 - (d - 0.05) / 0.06).toFixed(3)
        l.style.transform = `translateY(${((p - c) * -140).toFixed(1)}px)`
      })
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint) }
    const loaded = img as HTMLImageElement
    if (!loaded.complete) loaded.addEventListener('load', kick, { once: true })
    paint(); addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick)
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', kick); removeEventListener('resize', kick) }
  }, [])
  const enter = (e: React.MouseEvent) => { e.preventDefault(); sessionStorage.setItem('doppler-dive', '1'); (window as unknown as { __noWave?: boolean }).__noWave = true; go('/bar') }
  return (
    <section className="cz-stage" ref={stage} hidden={missing} aria-label="An iced americano, up close">
      <div className="cz-pin">
        <div className="cz-frame">
          <img className="cz-img" src="img/iced-americano.jpg" srcSet="img/iced-americano-m.jpg 2000w, img/iced-americano.jpg 4000w" sizes="100vw" alt="An iced americano with Doppler written in the condensation on the glass" onError={() => setMissing(true)} />
          <i className="cz-dim" />
          <img className="cz-ring" src="ring-mark.svg" alt="" aria-hidden />
        </div>
        <span className="cz-tag"><b>Cold</b> Iced americano</span>
        {LINES.map((l) => <p className="cz-line" key={l.t}>{l.t}</p>)}
        <a className="cz-portal" href="#/bar" onClick={enter} aria-label="Open the bar menu">
          <span className="cz-portal-in">
            <small>Inside the glass</small>
            <span className="cz-portal-title">The <em>Bar.</em></span>
            <span className="cz-portal-sub">What’s pouring today, hot and cold.</span>
            <span className="btn light solid">Step inside <span aria-hidden>→</span></span>
          </span>
        </a>
      </div>
    </section>
  )
}
