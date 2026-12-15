import { scrollToY } from '../smooth'
import { useCallback, useEffect, useRef, useState } from 'react'
import { MENU, DIET_LABEL, type MenuKey, type Diet, type MenuItem } from '../data'
import { track, useDB, type DB } from '../store'
import { inr, useMeta } from '../ui'

const MENU_PHOTO: Record<MenuKey, [string, string]> = {
  brekkie: ['chia-pour.jpg', 'Cream poured over a chia bowl at the steel bar'],
  snacks: ['chef-pass.jpg', 'The chef plating at the kitchen pass'],
  bowls: ['quinoa-bowl.jpg', 'A quinoa bowl with greens and citrus'],
  breads: ['chef-pass.jpg', 'The chef plating at the kitchen pass'],
  pizzette: ['pizzette.jpg', 'A pizzetta at table 22'],
  me: ['thai-curry.jpg', 'Thai curry and a plate from the kitchen, from above'],
  we: ['thai-curry.jpg', 'Thai curry and a plate from the kitchen, from above'],
  soft: ['dua-lipa.jpg', 'The Dua Lipa soft serve on a steel tray with an olive oil can'],
  tubbies: ['pancakes.jpg', 'Ragi pancakes with fruit and granola'],
  counter: ['counter.jpg', 'The counter, with the team behind it'],
  bar: ['espresso-sign.jpg', 'The espresso bar'],
  addons: ['quinoa-bowl.jpg', 'A quinoa bowl with greens and citrus'],
}
const DIET_SHOWN: Diet[] = ['vegan', 'egg', 'gf', 'jain']
const priceText = (p: MenuItem['price']) => (p === undefined ? '' : typeof p === 'number' ? inr(p) : '₹' + p)
/** Staff edits in the admin override the printed menu. */
export const liveItem = (db: DB, it: MenuItem) => {
  const o = db.menu[it.name]
  return { ...it, price: o?.price ?? it.price, available: o?.available ?? true }
}

type Look = 'polaroid' | 'receipt' | 'photo' | 'type' | 'poster' | 'cols'
/** how many dishes fit on a page in each layout, so nothing has to scroll inside the book */
const CAP: Record<Look, number> = { photo: 3, polaroid: 4, poster: 4, receipt: 5, type: 5, cols: 6 }
/** Every spread in the book gets its own layout, like a menu someone made by hand. */
const LOOK: Record<MenuKey, { look: Look; bg?: string }> = {
  brekkie: { look: 'polaroid' }, snacks: { look: 'receipt' }, bowls: { look: 'photo' }, breads: { look: 'type' },
  pizzette: { look: 'poster', bg: '#c4432a' }, me: { look: 'cols' }, we: { look: 'photo' }, soft: { look: 'poster', bg: '#56633f' },
  tubbies: { look: 'polaroid' }, counter: { look: 'receipt' }, bar: { look: 'type' }, addons: { look: 'cols' },
}

function Item({ it }: { it: ReturnType<typeof liveItem> }) {
  const veg = !it.diet || !it.diet.includes('nv')
  const diets = (it.diet ?? []).filter((d) => DIET_SHOWN.includes(d)).map((d) => DIET_LABEL[d])
  return (
    <li className={it.available ? '' : 'out'}>
      <div className="row">
        <span className={'dot ' + (veg ? 'veg' : 'nv')} title={veg ? 'Vegetarian' : 'Non-vegetarian'} />
        <h4>{it.name}</h4>
        {!it.available ? <em className="tag sold">Sold out today</em> : it.tag && <em className="tag">{it.tag}</em>}
        <span className="lead" />
        <span className="price">{priceText(it.price)}</span>
      </div>
      <p title={it.note}>{diets.length > 0 && <b className="diet-inline">{diets.join(' · ')}</b>}{it.note}</p>
    </li>
  )
}

function SectionPage({ m, n, db, items: list, cont }: { m: (typeof MENU)[number]; n: number; db: DB; items: MenuItem[]; cont: boolean }) {
  const { look: base, bg: baseBg } = LOOK[m.key]
  const look = cont ? 'cont' : base, bg = cont ? undefined : baseBg
  const [img, alt] = MENU_PHOTO[m.key]
  const items = <ul>{list.map((it) => <Item key={it.name} it={liveItem(db, it)} />)}</ul>
  const head = <header className="pg-run"><span>{m.part}</span><span>{String(n).padStart(2, '0')}</span></header>
  return (
    <div className={'pg look-' + look} style={bg ? { background: bg } : undefined}>
      {head}
      {look === 'photo' && <figure className="pg-photo"><img src={`img/${img}`} alt={alt} loading="lazy" /></figure>}
      {look === 'polaroid' && <figure className="pg-polaroid"><img src={`img/${img}`} alt={alt} loading="lazy" /><figcaption>{m.blurb}</figcaption><i className="tape" /></figure>}
      {look === 'type' && <p className="pg-vert" aria-hidden>{m.label}</p>}
      {look === 'receipt' && <p className="pg-receipt-top">DOPPLER COFFEE · KAMLA MARG<br />ORDER #{String(1000 + n * 37)} · TABLE {n + 11}</p>}
      {look === 'poster' && <p className="pg-num" aria-hidden>{String(n).padStart(2, '0')}</p>}
      <h2 className="pg-title">{m.label}{cont && <small>, continued</small>}</h2>
      {look !== 'polaroid' && !cont && <p className="blurb">{m.blurb}</p>}
      <div className="menu-list">{items}</div>
      {m.key === 'bar' && !cont && <p className="aside">The full drinks list with prices is coming from the bar team. Ask what’s on the slow bar today.</p>}
      {look === 'receipt' && <p className="pg-receipt-end">THANK YOU · SLOW DOWN · COME BACK</p>}
    </div>
  )
}

function Cover() {
  return (
    <div className="pg pg-cover">
      <img src="logo-full-light.svg" alt="Doppler Coffee" />
      <h1>Menu</h1>
      <p>Served all day, 9 am to 10 pm.<br />Prices in rupees, inclusive of taxes.</p>
      <span className="pg-hint">Scroll to turn the pages</span>
    </div>
  )
}
function Inside() {
  return (
    <div className="pg pg-inside">
      <p className="pg-run"><span>Before you order</span><span /></p>
      <h2 className="pg-title">Hello.</h2>
      <p>The kitchen is open all day, 9 am to 10 pm. Tell us about allergies when you order and the kitchen will look after you.</p>
      <p className="legend"><span className="dot veg" /> Vegetarian <span className="dot nv" /> Non-vegetarian</p>
      <ol className="pg-contents">{MENU.map((m, i) => <li key={m.key}><span>{m.label}</span><i /><b>{String(i + 1).padStart(2, '0')}</b></li>)}</ol>
    </div>
  )
}
function Back() {
  return (
    <div className="pg pg-cover pg-backcover">
      <img src="logo-mark-light.svg" alt="" />
      <p>G-21, Kamla Marg, C-Scheme, Jaipur<br />Every day, 9 am to 10 pm</p>
      <div className="be-space" aria-hidden />
    </div>
  )
}

type Dl = { save: (r: { filename: string; data: Blob }) => Promise<unknown> } | null
let dlNs: Promise<Dl> | null = null
const getDownloads = (): Promise<Dl> => {
  const c = (window as unknown as { claude?: { use: (n: string) => Promise<Dl> } }).claude
  if (!c?.use) return Promise.resolve(null)
  dlNs ??= c.use('downloads').catch(() => null)
  return dlNs
}
/** Saves menu.pdf: through the preview's download prompt when there is one, otherwise as a normal browser download. */
async function downloadMenu(say: (t: string) => void) {
  track('menu_pdf')
  const name = 'Doppler-Coffee-Menu.pdf'
  try {
    const dl = await Promise.race([getDownloads(), new Promise<Dl>((r) => setTimeout(() => r(null), 1500))])
    if (dl) {
      const blob = await (await fetch('menu.pdf')).blob()
      await dl.save({ filename: name, data: blob })
      say('Menu saved.')
      return
    }
  } catch (e) {
    const code = (e as { code?: string }).code
    if (code === 'declined') { say('Download cancelled.'); return }
  }
  const a = document.createElement('a')
  a.href = 'menu.pdf'; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  say('Downloading the menu…')
}

const N = 7 // vertical strips per page, so a turning page can curl
const W = Array.from({ length: N }, (_, i) => Math.pow(i / (N - 1), 1.7))
const WSUM = W.reduce((a, b) => a + b, 0)

/** One sheet: N hinged strips, each showing its slice of the front page and the matching slice of the back. */
function Sheet({ front, back, k }: { front: React.ReactNode; back: React.ReactNode; k: number }) {
  const strip = (i: number): React.ReactNode => (
    <div className="strip" data-i={i} style={i === 0 ? { left: 0, width: `${100 / N}%` } : { left: '100%', width: '100%' }}>
      <div className="sf"><div className="pgw" style={{ left: `calc(${-i} * (100% - 1px))` }}>{front}<i className="under" /></div><i className="shade" /></div>
      <div className="sb"><div className="pgw" style={{ left: `calc(${-(N - 1 - i)} * (100% - 1px))` }}>{back}<i className="under" /></div><i className="shade" /></div>
      {i < N - 1 && strip(i + 1)}
    </div>
  )
  return <div className="leaf" data-k={k}>{strip(0)}</div>
}

const ease = (t: number) => { const x = Math.min(1, Math.max(0, (t - 0.14) / 0.72)); return x * x * (3 - 2 * x) }

export function MenuPage() {
  useMeta('Menu', 'The Doppler Coffee menu with prices: all-day brekkie, bowls, pizzette, soft serve, bakes and coffee. C-Scheme, Jaipur.')
  const db = useDB()
  const [single, setSingle] = useState(() => innerWidth < 860)
  useEffect(() => { const on = () => setSingle(innerWidth < 860); addEventListener('resize', on); return () => removeEventListener('resize', on) }, [])
  // pages: cover, inside cover, the sections (long ones carry over), back cover
  const sectionStart: number[] = []
  const pages: React.ReactNode[] = [<Cover />, <Inside />]
  MENU.forEach((m, i) => {
    const cap = CAP[LOOK[m.key].look]
    sectionStart.push(pages.length)
    // split long sections evenly so a "continued" page never holds a lonely item
    const n = m.items.length, count = n <= cap ? 1 : 1 + Math.ceil((n - cap) / 6)
    const first = Math.min(cap, Math.ceil(n / count)), rest = count > 1 ? Math.ceil((n - first) / (count - 1)) : 0
    for (let a = 0, pg = 0; a < n; pg++) {
      const take = pg === 0 ? first : rest
      pages.push(<SectionPage key={m.key + a} m={m} n={i + 1} db={db} items={m.items.slice(a, a + take)} cont={a > 0} />)
      a += take
    }
  })
  pages.push(<Back />)
  const leaves: [React.ReactNode, React.ReactNode][] = single
    ? pages.map((p) => [p, <div className="pg pg-blank" />])
    : Array.from({ length: Math.ceil(pages.length / 2) }, (_, k) => [pages[k * 2], pages[k * 2 + 1] ?? <div className="pg pg-blank" />])
  const max = leaves.length - 1
  const sec = useRef<HTMLElement>(null)
  const book = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0) // the leaf count the reader is resting on, for chips and analytics
  const endRef = useRef<HTMLDivElement>(null)
  const [dlMsg, setDlMsg] = useState('')
  useEffect(() => { getDownloads() }, [])
  // the back cover is drawn in turning strips, so its buttons live in a flat layer placed over it
  useEffect(() => {
    if (at < max) return
    const place = () => {
      const end = endRef.current, desk = end?.parentElement
      if (!end || !desk) return
      const rs = Array.from(book.current!.querySelectorAll('.pg-backcover')).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 2)
      if (!rs.length) return
      const d = desk.getBoundingClientRect()
      const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top)), rr = Math.max(...rs.map((r) => r.right)), b = Math.max(...rs.map((r) => r.bottom))
      Object.assign(end.style, { left: `${l - d.left}px`, top: `${t - d.top}px`, width: `${rr - l}px`, height: `${b - t}px` })
    }
    const id = setTimeout(place, 500)
    addEventListener('resize', place)
    return () => { clearTimeout(id); removeEventListener('resize', place) }
  }, [at, max])

  // scroll → how far through the book we are; the pages are driven directly, outside React
  useEffect(() => {
    const el = sec.current!, bk = book.current!
    const leafEls = Array.from(bk.querySelectorAll<HTMLElement>(':scope > .leaf'))
    const strips = leafEls.map((l) => Array.from(l.querySelectorAll<HTMLElement>('.strip')))
    const shades = leafEls.map((l) => Array.from(l.querySelectorAll<HTMLElement>('.shade')))
    const unders = leafEls.map((l) => ({ f: Array.from(l.querySelectorAll<HTMLElement>('.sf > .under')), b: Array.from(l.querySelectorAll<HTMLElement>('.sb > .under')) }))
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let T = 0, target = 0, raf = 0, lastAt = -1
    const read = () => {
      const r = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)))
      target = p * max
    }
    const paint = () => {
      T += (target - T) * (still ? 1 : 0.14)
      if (Math.abs(target - T) < 0.0005) T = target
      const pw = bk.offsetWidth / (single ? 1 : 2)
      bk.style.setProperty('--open', Math.min(1, Math.max(0, (T - 0.55) / 0.4)).toFixed(3))
      if (!single) bk.style.transform = `translateX(${-pw / 2 * (1 - Math.min(1, ease(T)))}px)`
      leafEls.forEach((leaf, k) => {
        const p = ease(T - k)
        const turning = p > 0 && p < 1
        leaf.style.zIndex = String(turning ? leafEls.length + 5 : p >= 1 ? k + 1 : leafEls.length - k)
        leaf.style.visibility = Math.abs(T - k) < 2.2 || (k === 0) ? 'visible' : 'hidden'
        const curl = Math.sin(Math.PI * p) * (single ? 55 : 75) // the free edge leads, the spine follows
        let total = 0
        strips[k].forEach((st, i) => {
          const a = (i === 0 ? -180 * p : 0) - curl * (W[i] / WSUM) * (i === 0 ? 1 : 1.9)
          total += a
          st.style.transform = `rotateY(${a.toFixed(2)}deg)`
          // light from above-left: a strip facing away from it darkens
          const dark = (1 - Math.abs(Math.cos((total * Math.PI) / 180))) * 0.42 + (turning ? 0.04 : 0)
          const sh = shades[k]; sh[i * 2].style.opacity = dark.toFixed(3); sh[i * 2 + 1].style.opacity = dark.toFixed(3)
        })
        if (single) leaf.style.opacity = p > 0.6 ? String(Math.max(0, 1 - (p - 0.6) / 0.3)) : '1'
        // the sheet in the air casts a shadow on the pages under it
        const prev = ease(T - (k - 1)), next = ease(T - (k + 1))
        const onFront = Math.sin(Math.PI * prev) * 0.5, onBack = Math.sin(Math.PI * next) * 0.5
        unders[k].f.forEach((u) => (u.style.opacity = onFront.toFixed(3)))
        unders[k].b.forEach((u) => (u.style.opacity = onBack.toFixed(3)))
      })
      const now = Math.round(T)
      if (now !== lastAt) { lastAt = now; setAt(now) }
      if (T !== target) raf = requestAnimationFrame(paint)
      else raf = 0
    }
    const onScroll = () => { read(); if (!raf) raf = requestAnimationFrame(paint) }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll)
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll) }
  }, [single, max, leaves.length])

  const go = useCallback((t: number) => {
    const el = sec.current!
    const top = el.getBoundingClientRect().top + scrollY
    scrollToY(top + (Math.max(0, Math.min(max, t)) / max) * (el.offsetHeight - innerHeight))
  }, [max])
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(at + 1); if (e.key === 'ArrowLeft') go(at - 1) }
    addEventListener('keydown', on); return () => removeEventListener('keydown', on)
  }, [at, go])
  // which section is open
  const firstPage = single ? at : at * 2 - 1
  let secIdx = -1
  sectionStart.forEach((p, i) => { if (firstPage >= p - (single ? 0 : 1)) secIdx = i })
  useEffect(() => { if (secIdx >= 0) track('view_menu', MENU[secIdx].key) }, [secIdx])
  const toSection = (i: number) => go(single ? sectionStart[i] : Math.floor((sectionStart[i] + 1) / 2))

  return (
    <>
      <section className="book-scroll" ref={sec} id="menu" style={{ height: `calc(${max} * 62svh * var(--track, 1) + 100svh)` }}>
        <div className="book-desk">
          <div className={'mbook' + (single ? ' single' : '')} ref={book}>
            {leaves.map(([front, back], k) => <Sheet key={k + (single ? 's' : 'd')} k={k} front={front} back={back} />)}
          </div>
          <div className={'book-end' + (at >= max ? ' on' : '')} ref={endRef}>
            <div className="be-btns">
              <button className="btn light solid" onClick={() => downloadMenu(setDlMsg)} tabIndex={at >= max ? 0 : -1}>Download the menu (PDF)</button>
              <a className="btn light" href="#/reserve" tabIndex={at >= max ? 0 : -1}>Book a space</a>
              <p className="be-msg" role="status">{dlMsg}</p>
            </div>
          </div>
          <nav className="book-nav" aria-label="Menu sections">
            <button className="arrow" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous page">←</button>
            <div className="chips">{MENU.map((m, i) => <button key={m.key} className={i === secIdx ? 'on' : ''} onClick={() => toSection(i)}>{m.label}</button>)}</div>
            <button className="arrow" onClick={() => go(at + 1)} disabled={at >= max} aria-label="Next page">→</button>
          </nav>
        </div>
      </section>
      {/* print-only: the whole menu on paper, for “Download PDF” */}
      <div className="print-menu" aria-hidden>
        <img src="logo-full.svg" alt="" className="print-logo" />
        <p className="print-meta">G-21 Kamla Marg, C-Scheme, Jaipur · Every day, 9 am to 10 pm · Prices in ₹, inclusive of taxes</p>
        {MENU.map((m) => (
          <section key={m.key}>
            <h2>{m.label}</h2>
            <ul>{m.items.map((it) => { const l = liveItem(db, it); return <li key={it.name}><b>{it.name}{l.available ? '' : ' (sold out today)'}</b><span>{priceText(l.price)}</span><p>{it.note}</p></li> })}</ul>
          </section>
        ))}
      </div>
    </>
  )
}
