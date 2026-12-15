import { useEffect, useRef, useState } from 'react'
import { CAFE, DROPS } from './data'
import { useWaveTransition } from './ripples'
import { Chat } from './Chat'
import { CupSpecs } from './CupSpecs'
import { CoffeeZoom } from './CoffeeZoom'
import { Torn } from './Torn'
import { startPour, noteAnchors, type Pour } from './pourHero'
import { reducedMotion } from './hooks'
import { useRoute } from './router'
import { scrollToY, TRACK } from './smooth'
import { BagProvider, BagDrawer, useBag } from './bag'
import { getConsent, setConsent, track, useDB } from './store'
import { Brand, useMeta } from './ui'
import { MenuPage } from './pages/Menu'
import { About } from './pages/About'
import { Reserve } from './pages/Reserve'
import { Shop, ProductPage, Checkout, OrderStatus } from './pages/Shop'
import { Drops } from './pages/Drops'
import { Careers } from './pages/Careers'
import { Contact, VisitPanel } from './pages/Contact'
import { Policy } from './pages/Policies'
import { Cold } from './pages/Cold'


/* ---------------- header ---------------- */
function useOpenNow() {
  const [open, setOpen] = useState(true)
  useEffect(() => {
    const check = () => {
      const h = Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }))
      setOpen(h >= 9 && h < 22)
    }
    check(); const t = setInterval(check, 60000); return () => clearInterval(t)
  }, [])
  return open
}

const NAV: [string, string][] = [['Home', ''], ['Menu', 'menu'], ['About', 'about'], ['Shop', 'shop'], ['Drops', 'drops'], ['Contact', 'contact']]

/** Back and forward inside the site. Kept in-page (location.replace), so it never steps out of the site or the preview frame. */
const trail = { list: [location.hash || '#/'], at: 0, moving: false }
function useTrail() {
  const [, bump] = useState(0)
  useEffect(() => {
    const on = () => {
      const h = location.hash || '#/'
      if (trail.moving) { trail.moving = false }
      else if (h === trail.list[trail.at - 1]) trail.at--
      else if (h === trail.list[trail.at + 1]) trail.at++
      else if (h !== trail.list[trail.at]) { trail.list = trail.list.slice(0, trail.at + 1).concat(h); trail.at++ }
      bump((n) => n + 1)
    }
    addEventListener('hashchange', on); return () => removeEventListener('hashchange', on)
  }, [])
  const step = (d: number) => {
    const i = trail.at + d
    if (i < 0 || i >= trail.list.length) return
    trail.at = i; trail.moving = true
    location.replace(trail.list[i])
  }
  return { back: () => step(-1), fwd: () => step(1), canBack: trail.at > 0, canFwd: trail.at < trail.list.length - 1 }
}
function BackFwd() {
  const t = useTrail()
  return (
    <div className="backfwd" role="group" aria-label="Page history">
      <button onClick={t.back} disabled={!t.canBack} aria-label="Go back" title="Back"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg></button>
      <button onClick={t.fwd} disabled={!t.canFwd} aria-label="Go forward" title="Forward"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg></button>
    </div>
  )
}

function Header({ page, overPhoto }: { page: string; overPhoto: boolean }) {
  const { lines, setOpen } = useBag()
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const count = lines.reduce((s, l) => s + l.qty, 0)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40)
    on(); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => setMenu(false), [page])
  const solid = scrolled || menu || !overPhoto
  return (
    <header className={'top' + (solid ? ' scrolled' : '') + (menu ? ' menu-on' : '')}>
      <div className="top-left">
        <a className="brand" href="#/" aria-label="Doppler Coffee, home"><Brand light={!solid} /></a>
        <BackFwd />
      </div>
      <nav className="links" aria-label="Main">{NAV.map(([t, h]) => <a key={h} href={'#/' + h} aria-current={page === h ? 'page' : undefined} onClick={(e) => { if (h === '' && page === '') { e.preventDefault(); scrollToY(0) } }}>{t}</a>)}</nav>
      <div className="actions">
        <a className="btn solid book-btn" href="#/reserve">Book a space</a>
        <button className="bag-btn" onClick={() => setOpen(true)} aria-label={`Bag, ${count} items`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 8h14l-1.2 12H6.2z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
          {count > 0 && <i>{count}</i>}
        </button>
        <button className="burger" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Open menu"><span /><span /></button>
      </div>
      <div className="sheet" onClick={() => setMenu(false)}>
        {NAV.map(([t, h]) => <a key={h} href={'#/' + h}>{t}</a>)}
        <a href="#/reserve">Book a space</a>
        <a href="#/careers">Careers</a>
        <p>{CAFE.address}<br />{CAFE.hours}</p>
      </div>
    </header>
  )
}

/* ---------------- home ---------------- */
const CHAPTERS: { kicker: string; a: string; b: string; text: string }[] = [
  { kicker: 'Doppler Coffee · C-Scheme, Jaipur', a: 'Shift your', b: 'perspective.', text: 'Watch the pour. The jug keeps moving, so every ring of milk bunches up ahead of it and stretches out behind. That’s the Doppler effect, in a latte.' },
  { kicker: 'One ring at a time', a: 'Everything', b: 'slows down.', text: 'Keep scrolling and the pour finishes the way the bar does it: slowly.' },
  { kicker: 'The mark it leaves', a: 'G-21,', b: 'Kamla Marg.', text: 'Every pour ends in our mark. C-Scheme, Jaipur. Open every day, 9 am to 10 pm. Walk-ins welcome.' },
]
/** The Doppler effect, on type: letters bunch up ahead of the motion and stretch out behind it. */
const Shift = ({ text }: { text: string }) => <span className="dop"><span className="sr-only">{text}</span>{[...text].map((ch, i) => <i key={i} aria-hidden>{ch === ' ' ? ' ' : ch}</i>)}</span>

/** The milk jug: spout position in the cut-out, and its width as a share of the coffee's diameter. */
const JUG = { src: 'img/pour-jug.webp', empty: 'img/pour-jug-empty.webp', spout: [0.493, 0.985] as [number, number], width: 0.62, aspect: 720 / 1158 }

/** Home hero: a latte pour over a real cup. The moving pour makes Doppler rings; the finished pour is the logo. */
function Hero() {
  const openNow = useOpenNow()
  const stage = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const jug = useRef<HTMLDivElement>(null), milk = useRef<HTMLImageElement>(null)
  const ahead = useRef<HTMLSpanElement>(null), behind = useRef<HTMLSpanElement>(null)
  const [step, setStep] = useState(0)
  const [noGL, setNoGL] = useState(false)
  useEffect(() => {
    const el = stage.current!
    const still = reducedMotion()
    let pour: Pour | null = null, p = 0, ps = -1, raf = 0, dead = false, on = true
    const t0 = performance.now()
    let last = t0
    // only animate while the hero is on screen
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && pour && !raf) { last = performance.now(); raf = requestAnimationFrame(tick) } })
    io.observe(el)
    const read = () => {
      const r = el.getBoundingClientRect()
      p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)))
      setStep(p < 0.3 ? 0 : p < 0.62 ? 1 : 2)
      pour?.setZoom(Math.min(1, Math.max(0, (p - 0.6) / 0.25)))
    }
    const tick = (now: number) => {
      raf = 0
      if (!pour || !on) return
      raf = requestAnimationFrame(tick)
      // ease towards the scroll position, so a fast thumb-flick still plays as a pour, not a jump
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      ps = ps < 0 ? p : ps + (p - ps) * Math.min(1, dt * (TRACK > 1 ? 2.5 : 4))
      // the first rings pour on their own; scrolling finishes the logo
      const intro = Math.min(0.22, (now - t0) / 1000 / 30)
      const t = still ? 1 : Math.max(intro, Math.min(1, ps / 0.66))
      pour.setPour(t)
      // the jug rides with the pour, then lifts away
      const j = jug.current
      if (j) {
        const lift = still ? 1 : Math.min(1, Math.max(0, (t - 0.86) / 0.14))
        const [sx, sy] = pour.pourScreen(), [rx] = pour.coffeeSize()
        const jw = rx * 2 * JUG.width, jh = jw / JUG.aspect
        // the jug is held above the cup, so the spout sits a little short of where the milk lands,
        // with a small barista's wiggle side to side
        const s = now / 1000, gap = rx * 0.2 * (1 - lift)
        const wig = still ? 0 : Math.sin(s * 5.3) * rx * 0.012 + Math.sin(s * 8.9) * rx * 0.005
        const x = sx - JUG.spout[0] * jw + wig, y = sy - gap - JUG.spout[1] * jh - lift * innerHeight * 0.55
        pour.setLift(lift); pour.setSpout(x + JUG.spout[0] * jw, y + JUG.spout[1] * jh)
        const rot = -8 + lift * 10 + (still ? 0 : Math.sin(s * 5.3 + 0.6) * 1.2)
        // the jug tips further as it empties (seen from above: the handle rises towards you),
        // and the milk inside drains back towards the spout
        const tip = (6 + t * 22) * (1 - lift)
        j.style.width = jw + 'px'; j.style.height = jh + 'px'
        j.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) perspective(${(jh * 2.2).toFixed(0)}px) rotateX(${(-tip).toFixed(2)}deg) scale(${(1 + lift * 0.12).toFixed(3)})`
        const m = milk.current
        if (m) {
          const left = still ? 0.2 : 1 - Math.min(1, t / 0.9) * 0.88
          const r = 10 + left * 58
          m.style.setProperty('--mr', r.toFixed(1) + '%')
        }
        j.style.opacity = (1 - Math.max(0, lift - 0.4) / 0.6).toFixed(3)
        j.style.setProperty('--sh', (26 + lift * 52).toFixed(0) + 'px')
      }
      const show = !still && t > 0.32 && t < 0.97
      const [a, b] = noteAnchors()
      for (const [ref, q, i] of [[ahead, a, 0], [behind, b, 1]] as const) {
        const e = ref.current; if (!e) continue
        const [x, y] = pour.toScreen(q)
        e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${i ? '-100%' : '0'}, -50%)`
        e.style.opacity = show ? '1' : '0'
      }
    }
    startPour(canvas.current!, still).then((l) => {
      if (dead) { l?.destroy(); return }
      if (!l) { setNoGL(true); return }
      pour = l; read(); raf = requestAnimationFrame(tick)
    })
    read(); addEventListener('scroll', read, { passive: true }); addEventListener('resize', read)
    return () => { dead = true; io.disconnect(); cancelAnimationFrame(raf); pour?.destroy(); removeEventListener('scroll', read); removeEventListener('resize', read) }
  }, [])
  return (
    <section className={'dc-stage' + (noGL ? ' no-gl' : '')} ref={stage} id="top">
      <div className="dc-pin">
        <canvas ref={canvas} className="dc-canvas" aria-hidden />
        <div ref={jug} className="dc-jug" aria-hidden>
          <img src={JUG.empty} alt="" draggable={false} />
          <img ref={milk} className="milk" src={JUG.src} alt="" draggable={false} />
        </div>
        <span className="dc-label ahead" ref={ahead} aria-hidden>bunched up, <b>higher pitch</b></span>
        <span className="dc-label behind" ref={behind} aria-hidden>stretched out, <b>lower pitch</b></span>
        {CHAPTERS.map((c, i) => (
          <div className={'chapter' + (i === step ? ' on' : '')} key={c.a} aria-hidden={i !== step}>
            <span className="kicker"><b>{String(i + 1).padStart(2, '0')}</b>{c.kicker}</span>
            {i === 0 ? <h1><Shift text={c.a} /> <em>{c.b}</em></h1> : <p className="big"><Shift text={c.a} /> <em>{c.b}</em></p>}
            <p className="lede">{c.text}</p>
            {i === 2 && <div className="hero-cta"><a className="btn solid" href="#/reserve">Book a space</a><a className="btn" href="#/menu">See the menu</a></div>}
          </div>
        ))}
        <p className={'status' + (openNow ? ' open' : '')}><i />{openNow ? 'Open now' : 'Closed now'} · 9 am to 10 pm</p>
        <p className="dc-note">Photos are placeholders until the café shoot.</p>
        <ol className="dots" aria-hidden>{CHAPTERS.map((c, i) => <li key={c.a} className={i === step ? 'on' : ''} />)}</ol>
      </div>
    </section>
  )
}

function Intro() {
  const facts: [string, string][] = [['Hours', '9 am to 10 pm, every day'], ['Average cost', CAFE.cost], ['Kitchen', CAFE.cuisines], ['Seating', CAFE.seating]]
  return (
    <section className="intro-band">
      <figure className="intro-photo"><img src="img/window-nook.jpg" alt="A window seat looking onto the courtyard plants" loading="lazy" /></figure>
      <div className="intro-copy">
        <h2>Pull up a chair. Stay a while.</h2>
        <p>Doppler is a slow coffee house in a brick building under the neem trees. Single-origin espresso from the bar, pour-overs from the slow bar, and food from morning till late.</p>
        <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </div>
    </section>
  )
}

function Paths() {
  const items: [string, string, string, string, string][] = [
    ['#/menu', 'pizzette.jpg', 'The menu', 'All-day food, coffee and soft serve, with prices.', 'A pizzetta at table 22'],
    ['#/reserve', 'screening.jpg', 'Book a space', 'A courtyard table, the screening room, the coffee lab or Chef’s Table.', 'The screening room'],
    ['#/shop', 'espresso-sign.jpg', 'Shop', 'House beans, cups, tees and brookies, delivered.', 'The espresso bar with its machine and pour-over drippers'],
    ['#/drops', 'coffee-lab.jpg', 'Drops', 'Launches, collabs and nights at the coffee lab.', 'A coffee lab night'],
  ]
  return (
    <section className="paths" aria-label="Where to next">
      {items.map(([href, img, t, d, alt]) => (
        <a className="path photo-bg" href={href} key={href}>
          <img className="bg" src={`img/${img}`} alt={alt} loading="lazy" />
          <span><b>{t}</b><em>{d}</em></span>
          <i aria-hidden>→</i>
        </a>
      ))}
    </section>
  )
}

const SPACE: { img: string; alt: string; title: string; text: string; pos?: string }[] = [
  { img: 'window-nook.jpg', alt: 'A window seat looking onto the courtyard plants', title: 'The courtyard nook', text: 'A floor cushion, a window and a banana plant. The best seat for reading.', pos: '50% 55%' },
  { img: 'espresso-bar.jpg', alt: 'The espresso bar under its timber and glass roof', title: 'Under the glass roof', text: 'Daylight, neem leaves overhead and a curved bar in the middle of it all.', pos: '50% 45%' },
  { img: 'curtains.jpg', alt: 'Linen curtains framing tables of people talking', title: 'Long afternoons', text: 'Linen curtains, soft light and room to talk.', pos: '50% 40%' },
  { img: 'cane-chair.jpg', alt: 'A quiet room with a cane chair and a small window', title: 'Quiet corners', text: 'Lime-plaster walls and cane chairs for a slower kind of hour.', pos: '50% 60%' },
]
export function Space() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    // as each photo slides over the one before, the one underneath sinks back a little
    const el = ref.current; if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const figs = Array.from(el.querySelectorAll<HTMLElement>('.stack'))
    let raf = 0
    const paint = () => {
      raf = 0
      figs.forEach((f, i) => {
        const next = figs[i + 1]; if (!next) return
        const t = Math.min(1, Math.max(0, 1 - next.getBoundingClientRect().top / innerHeight))
        f.style.setProperty('--sink', t.toFixed(3))
      })
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint) }
    paint(); addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick)
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', kick); removeEventListener('resize', kick) }
  }, [])
  return (
    <section className="space" aria-label="The space" ref={ref}>
      {SPACE.map((s, i) => (
        <figure className="stack photo-bg" key={s.img} style={{ zIndex: i + 1 }}>
          <img className="bg" src={`img/${s.img}`} alt={s.alt} loading="lazy" style={{ objectPosition: s.pos }} />
          <figcaption>
            {i === 0 && <span className="kicker">The space</span>}
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </figcaption>
        </figure>
      ))}
    </section>
  )
}

export function Birds() {
  return (
    <section className="birds" aria-label="Listen to the birds, not the news">
      <figure><img src="img/birds-cup.jpg" alt="A handmade Doppler cup that reads: listen to the birds, not the news" loading="lazy" /></figure>
      <div className="birds-text">
        <blockquote>Listen to the birds, not the&nbsp;news.</blockquote>
        <p>Written by hand on one of our cups. It’s the best description of an afternoon here: phone face down, coffee warm, the courtyard doing its thing.</p>
      </div>
    </section>
  )
}

function NowOn() {
  const db = useDB()
  const live = DROPS.filter((d) => (db.drops[d.name] ?? 'live') === 'live').slice(0, 3)
  if (!live.length) return null
  return (
    <section className="now-on">
      <div className="now-head"><h2>Now on</h2><a className="btn" href="#/drops">All drops</a></div>
      <ul>
        {live.map((d) => (
          <li key={d.name}><a href="#/drops"><span className="kind">{d.kind}</span><b>{d.name}</b><em>{d.when}</em></a></li>
        ))}
      </ul>
    </section>
  )
}

function Home() {
  useMeta('Doppler Coffee', 'Doppler Coffee, G-21 Kamla Marg, C-Scheme, Jaipur. Specialty coffee, an all-day kitchen and a courtyard. Open every day, 9 am to 10 pm.')
  return (
    <>
      <Hero />
      <Intro />
      <CoffeeZoom />
      <CupSpecs />
      <Torn />
      <Space />
      <Paths />
      <NowOn />
      <VisitPanel />
    </>
  )
}

/* ---------------- phone action bar ---------------- */
function PhoneBar({ page }: { page: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const on = () => { const st = document.querySelector<HTMLElement>('.dc-stage'); setShow(window.scrollY > (st ? st.offsetHeight - window.innerHeight * 0.4 : window.innerHeight * 0.6)) }
    on(); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on)
  }, [])
  const off = ['reserve', 'checkout', 'order', 'careers', 'contact', 'menu'].includes(page)
  useEffect(() => { document.body.classList.toggle('has-mcta', !off && show); return () => document.body.classList.remove('has-mcta') }, [off, show])
  useEffect(() => { document.body.classList.toggle('mcta-page', !off); return () => document.body.classList.remove('mcta-page') }, [off])
  if (off) return null
  return (
    <nav className={'m-cta' + (show ? '' : ' hide')} aria-label="Quick actions">
      {page === 'menu' ? <a className="btn" href="#/shop">Shop</a> : <a className="btn" href="#/menu">Menu</a>}
      <a className="btn solid" href="#/reserve">Book a space</a>
      <button className="m-chat" onClick={() => window.dispatchEvent(new Event('doppler-chat'))} aria-label="Chat with us">
        <svg viewBox="0 0 24 24" aria-hidden><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A2.5 2.5 0 0 1 3 13.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
      </button>
    </nav>
  )
}

/* ---------------- scroll progress ---------------- */
function ScrollLine() {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    const paint = () => { raf = 0; const max = document.documentElement.scrollHeight - innerHeight; bar.current?.style.setProperty('transform', `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`) }
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint) }
    paint(); addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick)
    return () => { removeEventListener('scroll', kick); removeEventListener('resize', kick) }
  }, [])
  return <div className="scroll-line" ref={bar} aria-hidden />
}

/* ---------------- footer + consent ---------------- */
function Footer({ onCookies }: { onCookies: () => void }) {
  return (
    <footer>
      <div className="foot-brand"><img src="logo-full.svg" alt="Doppler Coffee" /><p>{CAFE.tagline}</p></div>
      <div className="foot-cols">
        <nav aria-label="Visit">
          <b>Visit</b><a href="#/menu">Menu</a><a href="#/reserve">Book a space</a><a href="#/about">About</a><a href="#/contact">Contact</a>
        </nav>
        <nav aria-label="Shop">
          <b>Shop</b><a href="#/shop">All products</a><a href="#/drops">Drops</a><a href="#/order">Order status</a><a href="#/reserve/manage">Manage a booking</a>
        </nav>
        <nav aria-label="Doppler">
          <b>Doppler</b><a href="#/careers">Careers</a><a href={CAFE.instagram} target="_blank" rel="noreferrer">Instagram</a><a href="admin.html">Staff admin</a><a href="phone.html">Phone preview</a>
        </nav>
        <nav aria-label="Policies">
          <b>Policies</b><a href="#/policies/shipping">Shipping</a><a href="#/policies/returns">Returns &amp; refunds</a><a href="#/policies/privacy">Privacy</a><a href="#/policies/terms">Terms</a>
          <button className="linkish" onClick={onCookies}>Cookie settings</button>
        </nav>
      </div>
      <p className="fine">{CAFE.address} · © {new Date().getFullYear()} Doppler Coffee · Private preview</p>
    </footer>
  )
}

function Consent({ show, done }: { show: boolean; done: () => void }) {
  if (!show) return null
  const pick = (v: 'all' | 'essential') => { setConsent(v); done(); if (v === 'all') track('page_view', location.hash || '#/') }
  return (
    <div className="consent" role="dialog" aria-label="Cookie choices">
      <p><b>Cookies.</b> We use essential cookies to run the bag and bookings. With your OK we also count visits and clicks to improve the site. Nothing is sold. <a href="#/policies/privacy">Privacy</a></p>
      <div><button className="btn solid" onClick={() => pick('all')}>Accept all</button><button className="btn" onClick={() => pick('essential')}>Essential only</button></div>
    </div>
  )
}

/* ---------------- app ---------------- */
const OVER_PHOTO = new Set(['', 'about', 'reserve', 'shop', 'drops', 'careers', 'contact'])

export default function App() {
  const { path, query } = useRoute()
  const [a = '', b] = path
  const [askConsent, setAsk] = useState(() => getConsent() === null && !location.search.includes('phone=1'))
  const key = path.join('/')
  useEffect(() => { scrollToY(0, false); track('page_view', '#/' + key) }, [key])
  useWaveTransition(key)
  let page: React.ReactNode
  switch (a) {
    case '': page = <Home />; break
    case 'menu': page = <MenuPage />; break
    case 'bar': case 'cold': page = <Cold />; break
    case 'about': page = <About />; break
    case 'reserve': page = <Reserve manage={b === 'manage'} query={query} />; break
    case 'shop': page = b ? <ProductPage id={b} /> : <Shop query={query} />; break
    case 'checkout': page = <Checkout />; break
    case 'order': page = <OrderStatus id={b} />; break
    case 'drops': page = <Drops />; break
    case 'careers': page = <Careers />; break
    case 'contact': page = <Contact />; break
    case 'policies': page = <Policy slug={b ?? 'privacy'} />; break
    default: page = <Home />
  }
  const over = OVER_PHOTO.has(a) && !(a === 'shop' && b) && !(a === 'reserve' && b)
  return (
    <BagProvider>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
      <Header page={a} overPhoto={over} />
      <main id="main" tabIndex={-1} className={over ? '' : 'plain'}>{page}</main>
      <Footer onCookies={() => setAsk(true)} />
      <PhoneBar page={a} />
      <ScrollLine />
      <BagDrawer />
      <Chat />
      <Consent show={askConsent} done={() => setAsk(false)} />
    </BagProvider>
  )
}
