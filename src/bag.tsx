import { createContext, useContext, useEffect, useState } from 'react'
import { PRODUCTS, FREE_SHIP, variantPrice } from './data'
import { track } from './store'
import { go } from './router'
import { inr, Pack } from './ui'

export type Line = { id: string; variant: string; qty: number }
type Bag = { lines: Line[]; add: (id: string, variant: string, qty?: number) => void; set: (i: number, q: number) => void; clear: () => void; open: boolean; setOpen: (b: boolean) => void }
const BagCtx = createContext<Bag>(null!)
export const useBag = () => useContext(BagCtx)
export const lineTotal = (lines: Line[]) => lines.reduce((s, l) => s + variantPrice(PRODUCTS.find((p) => p.id === l.id)!, l.variant) * l.qty, 0)

const KEY = 'doppler-bag'
export function BagProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<Line[]>(() => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } })
  const [open, setOpen] = useState(false)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(lines)) } catch { /* ignore */ } }, [lines])
  const add = (id: string, variant: string, qty = 1) => {
    setLines((l) => (l.some((x) => x.id === id && x.variant === variant) ? l.map((x) => (x.id === id && x.variant === variant ? { ...x, qty: x.qty + qty } : x)) : [...l, { id, variant, qty }]))
    track('add_to_cart', id + ' · ' + variant)
    setOpen(true)
  }
  const set = (i: number, q: number) => setLines((l) => (q <= 0 ? l.filter((_, j) => j !== i) : l.map((x, j) => (j === i ? { ...x, qty: q } : x))))
  return <BagCtx.Provider value={{ lines, add, set, clear: () => setLines([]), open, setOpen }}>{children}</BagCtx.Provider>
}

export function BagDrawer() {
  const { lines, set, open, setOpen } = useBag()
  const total = lineTotal(lines)
  const left = Math.max(0, FREE_SHIP - total)
  return (
    <>
      <div className={'scrim' + (open ? ' on' : '')} onClick={() => setOpen(false)} />
      <aside data-lenis-prevent className={'bag' + (open ? ' on' : '')} aria-hidden={!open} aria-label="Your bag" inert={!open}>
        <header><h3>Your bag</h3><button className="x" onClick={() => setOpen(false)} aria-label="Close bag">Close</button></header>
        {lines.length === 0 ? (
          <p className="empty">Your bag is empty. Beans, cups and brookies are in the <a href="#/shop" onClick={() => setOpen(false)}>shop</a>.</p>
        ) : (
          <>
            <ul>
              {lines.map((l, i) => {
                const p = PRODUCTS.find((x) => x.id === l.id)!
                return (
                  <li key={l.id + l.variant}>
                    <Pack p={p} small variant={l.variant} />
                    <div><b>{p.name}</b><span>{l.variant} · {inr(variantPrice(p, l.variant))}</span></div>
                    <div className="qty"><button onClick={() => set(i, l.qty - 1)} aria-label="One less">−</button><span>{l.qty}</span><button onClick={() => set(i, l.qty + 1)} aria-label="One more">+</button></div>
                  </li>
                )
              })}
            </ul>
            <p className="ship">{left > 0 ? `Add ${inr(left)} more for free delivery.` : 'Free delivery is on us.'}</p>
            <div className="ship-bar"><i style={{ width: `${Math.min(100, (total / FREE_SHIP) * 100)}%` }} /></div>
            <div className="total"><span>Subtotal</span><b>{inr(total)}</b></div>
            <button className="btn solid wide" onClick={() => { setOpen(false); go('/checkout') }}>Check out</button>
          </>
        )}
      </aside>
    </>
  )
}
