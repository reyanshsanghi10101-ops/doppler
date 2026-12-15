import { useEffect, useRef, useState } from 'react'
import { MENU } from '../data'
import { O_SPOT } from '../CoffeeZoom'
import { useMeta } from '../ui'

const IMG_RATIO = 2000 / 1333
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const out = (x: number) => 1 - Math.pow(1 - x, 4)
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

/** Hero: if you arrived through the O on the home page, the camera pulls back out of the letter. */
function ColdHero() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current!
    const img = el.querySelector<HTMLElement>('.cold-img')!, veil = el.querySelector<HTMLElement>('.cold-veil')!
    const dived = sessionStorage.getItem('doppler-dive') === '1'
    sessionStorage.removeItem('doppler-dive')
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now(), dur = dived && !still ? 2800 : 1200
    let raf = 0
    const frame = (now: number) => {
      const W = el.clientWidth, H = el.clientHeight
      const dw = Math.max(W, H * IMG_RATIO), dh = dw / IMG_RATIO
      const ox = (W - dw) / 2 + O_SPOT.x * dw, oy = (H - dh) / 2 + O_SPOT.y * dh
      const k = still ? 1 : clamp((now - t0) / dur)
      const e = dived ? inOut(k) : out(k)
      const from = dived ? 30 : 1.12
      const s = Math.pow(from, 1 - e)
      img.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`
      img.style.transform = `scale(${s.toFixed(4)})`
      img.style.filter = dived && e < 0.6 ? `blur(${((1 - e / 0.6) * 6).toFixed(1)}px)` : ''
      if (dived) {
        const shrink = clamp(1 - e / 0.55)
        const grow = 1 + Math.pow(shrink, 3) * 2.5
        const rx = O_SPOT.rx * dw * s * grow, ry = O_SPOT.ry * dh * s * grow
        veil.style.clipPath = `ellipse(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${ox.toFixed(1)}px ${oy.toFixed(1)}px)`
        veil.style.opacity = clamp(shrink * 4).toFixed(3)
      } else veil.style.opacity = '0'
      el.style.setProperty('--in', clamp((k - (dived ? 0.45 : 0.2)) / 0.4).toFixed(3))
      if (k < 1) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const onScroll = () => el.style.setProperty('--y', String(Math.min(scrollY, innerHeight)))
    addEventListener('scroll', onScroll, { passive: true })
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', onScroll) }
  }, [])
  return (
    <header className="cold-hero" ref={ref}>
      <div className="cold-media">
        <img className="cold-img" src="img/iced-americano.jpg" srcSet="img/iced-americano-m.jpg 2000w, img/iced-americano.jpg 4000w" sizes="100vw" alt="An iced americano with Doppler written in the condensation on the glass" />
        <i className="cold-shade" />
        <i className="cold-veil" />
      </div>
      <div className="cold-copy">
        <p className="cold-kicker">Coffee &amp; Lab</p>
        <h1>The <em>Bar.</em></h1>
        <p className="cold-lede">Hot, iced and a little experimental. Here’s what’s pouring today.</p>
        <p className="cold-note">Photo is a placeholder until the café shoot.</p>
      </div>
      <a className="cold-down" href="#bar-board" onClick={(e) => { e.preventDefault(); document.getElementById('bar-board')?.scrollIntoView({ behavior: 'smooth' }) }} aria-label="Scroll to the bar board">↓</a>
    </header>
  )
}

type Drink = { name: string; style: 'HOT' | 'ICED' | 'LAB' | 'HOT+COLD'; group: 'hot' | 'cold' | 'lab'; price?: number; note: string; tag?: string }
const note = (key: string, name: string) => MENU.find((m) => m.key === key)?.items.find((i) => i.name.includes(name))
const DRINKS: Drink[] = [
  { name: 'The OG Doppler', style: 'HOT', group: 'hot', note: note('bar', 'OG')?.note ?? '', tag: 'Signature' },
  { name: 'Tiramisu Latte', style: 'HOT', group: 'hot', note: note('bar', 'Tiramisu')?.note ?? '' },
  { name: 'Slow Bar Pour-over', style: 'HOT', group: 'hot', note: note('bar', 'Pour-over')?.note ?? '' },
  { name: 'Iced Americano', style: 'ICED', group: 'cold', note: 'Espresso over ice and cold water. Clean, bright, no milk.' },
  { name: 'Iced Mocha', style: 'ICED', group: 'cold', note: note('bar', 'Iced Mocha')?.note ?? '' },
  { name: 'Matchaffogato', style: 'HOT+COLD', group: 'cold', price: note('soft', 'Matchaffogato')?.price as number | undefined, note: note('soft', 'Matchaffogato')?.note ?? '', tag: 'Fan fave' },
  { name: 'Matcha Latte', style: 'LAB', group: 'lab', note: note('bar', 'Matcha Latte')?.note ?? '', tag: 'Most talked about' },
  { name: 'Spirulina Cloud', style: 'LAB', group: 'lab', note: note('bar', 'Spirulina')?.note ?? '' },
]
const TABS = [['all', 'All'], ['hot', 'Hot'], ['cold', 'Cold'], ['lab', 'Lab']] as const
const W_NAME = 18, W_STYLE = 8, W_PRICE = 6
const GLYPHS = 'ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789+-₹'
const pad = (t: string, n: number) => t.toUpperCase().slice(0, n).padEnd(n, ' ')
const rowText = (d?: Drink) => d ? pad(d.name, W_NAME) + pad(d.style, W_STYLE) + pad(d.price ? `₹${d.price}` : 'AT BAR', W_PRICE) : ' '.repeat(W_NAME + W_STYLE + W_PRICE)

/** Jaipur time, for the clock on the board. */
function useJaipurClock() {
  const get = () => {
    const t = new Date(Date.now() + (330 + new Date().getTimezoneOffset()) * 60000)
    return { hh: t.getHours(), mm: t.getMinutes() }
  }
  const [t, set] = useState(get)
  useEffect(() => { const i = setInterval(() => set(get()), 15000); return () => clearInterval(i) }, [])
  return t
}

/** A split-flap board: every cell spins through letters and lands on the drink, row by row. */
function Board() {
  const ref = useRef<HTMLElement>(null)
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('all')
  const [open, setOpen] = useState<string | null>(null)
  const list = tab === 'all' ? DRINKS : DRINKS.filter((d) => d.group === tab)
  const rows = Array.from({ length: DRINKS.length }, (_, i) => list[i])
  const target = rows.map(rowText)
  const [shown, setShown] = useState(() => target.map((t) => ' '.repeat(t.length)))
  const [seen, setSeen] = useState(false)
  const { hh, mm } = useJaipurClock()
  const isOpen = hh >= 9 && hh < 22
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.3 })
    io.observe(ref.current!); return () => io.disconnect()
  }, [])
  const key = target.join('|')
  useEffect(() => {
    if (!seen) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(target); return }
    const t0 = performance.now()
    let raf = 0, last = 0
    const from = shown
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - last < 55) return
      last = now
      let done = true
      const next = target.map((row, r) => [...row].map((ch, c) => {
        const settle = 180 + r * 90 + c * 22 + ((r * 7 + c * 13) % 5) * 40
        if (now - t0 >= settle) return ch
        if (from[r][c] === ch && ch === ' ') return ch
        done = false
        return GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
      }).join(''))
      setShown(next)
      if (done) cancelAnimationFrame(raf)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, seen])
  const cells = (s: string, from: number, n: number) => [...s.slice(from, from + n)].map((ch, i) => <i key={i + ch} className={ch === ' ' ? 'sp' : ''}>{ch}</i>)
  return (
    <section className="bar-board" ref={ref} id="bar-board" aria-label="Drinks at the bar">
      <div className="bb-wrap">
        <div className="bb-head">
          <div>
            <p className="bb-kicker">Now pouring</p>
            <h2>The bar <em>board.</em></h2>
          </div>
          <div className="bb-tabs" role="tablist" aria-label="Filter drinks">
            {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setOpen(null) }}>{l}</button>)}
          </div>
        </div>
        <div className="bb-board">
          <div className="bb-top" aria-hidden>
            <span>Doppler · Coffee &amp; Lab</span>
            <span className={'bb-state ' + (isOpen ? 'open' : 'shut')}><b />{isOpen ? 'Bar open' : 'Bar closed'} · {String(hh).padStart(2, '0')}:{String(mm).padStart(2, '0')} IST</span>
          </div>
          <div className="bb-cols" aria-hidden><span className="c-name">Drink</span><span className="c-style">Style</span><span className="c-price">Price</span></div>
          <ul className="bb-rows">
            {rows.map((d, r) => (
              <li key={r} className={(d ? 'has' : 'empty') + (d && open === d.name ? ' open' : '')}>
                <button className="bb-row" disabled={!d} aria-expanded={d ? open === d.name : undefined} onClick={() => d && setOpen(open === d.name ? null : d.name)}>
                  {d && <span className="sr-only">{d.name}, {d.style.toLowerCase()}, {d.price ? `₹${d.price}` : 'price at the bar'}</span>}
                  <span className="f c-name" aria-hidden>{cells(shown[r], 0, W_NAME)}</span>
                  <span className="f c-style" aria-hidden>{cells(shown[r], W_NAME, W_STYLE)}</span>
                  <span className="f c-price" aria-hidden>{cells(shown[r], W_NAME + W_STYLE, W_PRICE)}</span>
                </button>
                {d && <div className="bb-note"><p>{d.tag && <span className="tag">{d.tag}</span>}{d.note}<span className="m-price">{d.style.toLowerCase()} · {d.price ? `₹${d.price}` : 'price at the bar'}</span></p></div>}
              </li>
            ))}
          </ul>
          <p className="bb-foot">Tap a drink for what’s in it. The full drinks list and prices are coming soon, so ask at the bar.</p>
        </div>
        <div className="cold-cta">
          <a className="btn light solid" href="#/reserve">Book a table</a>
          <a className="btn light" href="#/menu">See the food menu</a>
          <a className="btn light" href="#/">Back to home</a>
        </div>
      </div>
    </section>
  )
}

export function Cold() {
  useMeta('The Bar', 'What’s pouring at the Doppler Coffee bar in C-Scheme, Jaipur: hot, iced and coffee lab drinks.')
  return (
    <>
      <ColdHero />
      <Board />
    </>
  )
}
