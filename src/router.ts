import { useEffect, useState } from 'react'

/** Hash routes (#/shop/house) so the preview works as static files. The live site uses real URLs. */
export type Route = { path: string[]; query: URLSearchParams }
const parse = (): Route => {
  const h = window.location.hash.replace(/^#\/?/, '')
  const [p, q = ''] = h.split('?')
  return { path: p.split('/').filter(Boolean), query: new URLSearchParams(q) }
}
export function useRoute() {
  const [r, set] = useState(parse)
  useEffect(() => {
    const on = () => set(parse())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return r
}
export const go = (to: string) => { window.location.hash = to.startsWith('#') ? to : '#' + to }
