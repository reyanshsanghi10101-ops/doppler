import Lenis from 'lenis'

/* One scroll feel for the whole site: eased wheel scrolling on desktop, native touch on phones. */
let lenis: Lenis | null = null

/** Touch screens: scroll-driven scenes run on a longer track (matches --track in styles.css). */
export const TRACK = typeof matchMedia !== 'undefined' && matchMedia('(hover: none) and (pointer: coarse)').matches ? 1.5 : 1

export function initSmooth() {
  // phones keep their own native momentum scrolling: Lenis would only add work on every frame there
  if (lenis || matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(hover: none) and (pointer: coarse)').matches) return
  document.documentElement.style.scrollBehavior = 'auto'
  lenis = new Lenis({ duration: 1.5, easing: (t) => 1 - Math.pow(1 - t, 4), wheelMultiplier: 0.55, touchMultiplier: 1, syncTouch: false })
  const raf = (t: number) => { lenis!.raf(t); requestAnimationFrame(raf) }
  requestAnimationFrame(raf)
}

/** Scroll the page to y. Smooth by default; immediate for route changes. */
export function scrollToY(y: number, smooth = true) {
  if (lenis) lenis.scrollTo(y, { immediate: !smooth, duration: smooth ? 1.4 : 0, force: true })
  else window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' })
}
