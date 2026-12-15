import { useEffect, useRef, useState } from 'react'

export function useInView<T extends HTMLElement>(margin = '200px') {
  const ref = useRef<T>(null)
  const [inView, set] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(([e]) => set(e.isIntersecting), { rootMargin: margin })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [margin])
  return [ref, inView] as const
}

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
