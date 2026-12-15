import { Ripples } from './ripples'
import { Fragment, useEffect, useRef } from 'react'
import type { Product } from './data'

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN')

export function Brand({ light }: { light?: boolean }) {
  const v = light ? '-light' : ''
  return <span className="brand-lockup"><img src={`logo-mark${v}.svg`} alt="" className="mark" /><img src={`logo-word${v}.svg`} alt="Doppler Coffee" className="word" /></span>
}

/** Full-bleed photo header used at the top of every inner page: the title rises word by word, the photo settles and drifts with scroll. */
export function PageHead({ img, alt, title, text, pos, children }: { img: string; alt: string; title: string; text?: string; pos?: string; children?: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const bg = el.querySelector<HTMLElement>('img.bg')!, copy = el.querySelector<HTMLElement>('.page-head-text')!
    let raf = 0
    const paint = () => { raf = 0; const y = Math.min(scrollY, el.offsetHeight); bg.style.translate = `0 ${(y * 0.28).toFixed(1)}px`; copy.style.translate = `0 ${(y * -0.12).toFixed(1)}px`; copy.style.opacity = String(Math.max(0, 1 - y / (el.offsetHeight * 0.8))) }
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint) }
    addEventListener('scroll', kick, { passive: true }); return () => { cancelAnimationFrame(raf); removeEventListener('scroll', kick) }
  }, [])
  return (
    <section className="page-head photo-bg" ref={ref}>
      <img className="bg" src={`img/${img}`} alt={alt} style={{ objectPosition: pos }} />
      <Ripples mode="pointer" color="rgba(246,241,234,.6)" hx={0.78} hy={0.45} width={1.5} className="hero-rings" />
      <div className="page-head-text">
        <h1 aria-label={title}>{title.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="rise" aria-hidden><span style={{ animationDelay: `${0.12 + i * 0.07}s` }}>{w}</span></span></Fragment>)}</h1>
        {text && <p className="fade-up">{text}</p>}
        {children}
      </div>
    </section>
  )
}

/** Sets the tab title and description per page (the live site renders these server-side). */
export function useMeta(title: string, description?: string) {
  useEffect(() => {
    document.title = title === 'Doppler Coffee' ? 'Doppler Coffee · C-Scheme, Jaipur' : `${title} · Doppler Coffee, Jaipur`
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  }, [title, description])
}

/** Product shots: the cup is the café's own cup, cut out of their photo; packs are studio renders of the launch packaging. */
export function packImage(p: Product, variant = ''): string {
  switch (p.id) {
    case 'house': return variant.startsWith('1 kg') ? 'beans-1kg.webp' : 'beans-250.webp'
    case 'cup': return variant.includes('Charcoal') ? 'cup-charcoal.webp' : 'cup-natural.webp'
    case 'tee': return 'tee.webp'
    case 'brookie': return variant.includes('8') ? 'brookie-8.webp' : 'brookie-4.webp'
    case 'granola': return 'granola.webp'
    case 'origin': return 'origin.webp'
    case 'coldbrew': return 'coldbrew.webp'
    case 'drip': return 'drip.webp'
    case 'tumbler': return variant.includes('Charcoal') ? 'tumbler-charcoal.webp' : 'tumbler-natural.webp'
    case 'tote': return 'tote.webp'
    case 'stickers': return 'stickers.webp'
    case 'matcha': return 'matcha.webp'
    default: return 'beans-250.webp'
  }
}
export function Pack({ p, small, variant }: { p: Product; small?: boolean; variant?: string }) {
  const s = small ? 56 : 440
  return <img className="pack-img" src={`img/shop/${packImage(p, variant)}`} width={s} height={s} alt={small ? '' : p.name} loading="lazy" draggable={false} />
}

export function Notice({ children }: { children: React.ReactNode }) {
  return <p className="preview-note">{children}</p>
}
