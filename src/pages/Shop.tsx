import { useEffect, useState } from 'react'
import { PRODUCTS, COLLECTIONS, COUPONS, FREE_SHIP, shippingFor, variantKey, variantPrice, type Product } from '../data'
import { track, update, useDB, type DB, type Order } from '../store'
import { useBag, lineTotal } from '../bag'
import { go } from '../router'
import { inr, Pack, PageHead, useMeta, Notice } from '../ui'

const variantsOf = (p: Product): string[] => p.options.reduce<string[][]>((acc, o) => acc.flatMap((a) => o.values.map((v) => [...a, v])), [[]]).map((a) => a.join(' · '))
const stockOf = (db: DB, p: Product, v: string) => db.stock[p.id + '|' + v] ?? 0
const fromPrice = (p: Product) => Math.min(...variantsOf(p).map((v) => variantPrice(p, v)))
function StockTag({ n }: { n: number }) {
  return <span className={'stock ' + (n === 0 ? 'none' : n <= 5 ? 'low' : 'in')}>{n === 0 ? 'Sold out' : n <= 5 ? `Only ${n} left` : 'In stock'}</span>
}

export function Shop({ query }: { query: URLSearchParams }) {
  useMeta('Shop', 'Buy Doppler Coffee house espresso beans, cups, tees, brookies and granola online. Delivery across Jaipur and India.')
  const db = useDB()
  const c = query.get('c')
  const list = PRODUCTS.filter((p) => !c || p.collection === c)
  return (
    <>
      <PageHead img="espresso-sign.jpg" alt="The espresso bar with its machine and pour-over drippers" pos="50% 30%" title="Take Doppler home" text={`Beans, cold brew, cups, totes and bakes. Free delivery over ${inr(FREE_SHIP)}.`} />
      <section className="shop">
        <div className="tabs shop-tabs" role="tablist" aria-label="Collections">
          <a href="#/shop" role="tab" aria-selected={!c} className={!c ? 'on' : ''}>All</a>
          {COLLECTIONS.map((x) => <a key={x.key} href={`#/shop?c=${x.key}`} role="tab" aria-selected={c === x.key} className={c === x.key ? 'on' : ''}>{x.label}</a>)}
        </div>
        {c && <p className="coll-blurb">{COLLECTIONS.find((x) => x.key === c)?.blurb}</p>}
        <div className="products">
          {list.map((p) => {
            const total = variantsOf(p).reduce((s, v) => s + stockOf(db, p, v), 0)
            return (
              <a className="product" key={p.id} href={`#/shop/${p.id}`}>
                <div className="pack"><Pack p={p} /></div>
                <h3>{p.name}</h3>
                <p>{p.notes}</p>
                <div className="buy"><b>{p.options.some((o) => o.prices) ? 'From ' : ''}{inr(fromPrice(p))}</b><StockTag n={total} /></div>
              </a>
            )
          })}
        </div>
        <Notice>Private preview: products and prices are placeholders until Doppler confirms the launch catalogue. The live shop runs on Shopify.</Notice>
      </section>
    </>
  )
}

export function ProductPage({ id }: { id: string }) {
  const p = PRODUCTS.find((x) => x.id === id) ?? PRODUCTS[0]
  useMeta(p.name, `${p.name} from Doppler Coffee, Jaipur. ${p.notes}`)
  const db = useDB()
  const { add } = useBag()
  const [pick, setPick] = useState<Record<string, string>>({})
  const [qty, setQty] = useState(1)
  useEffect(() => { track('view_item', p.id); setPick({}); setQty(1) }, [p.id])
  const v = variantKey(p, pick)
  const n = stockOf(db, p, v)
  return (
    <section className="pdp">
      <a className="back" href="#/shop">← All products</a>
      <div className="pdp-grid">
        <div className="pdp-pack"><Pack p={p} variant={v} /></div>
        <div className="pdp-info">
          <span className="kicker">{COLLECTIONS.find((c) => c.key === p.collection)?.label}</span>
          <h1>{p.name}</h1>
          <p className="pdp-price">{inr(variantPrice(p, v))} <small>incl. GST</small></p>
          <p>{p.notes}</p>
          {p.options.map((o) => o.values.length > 1 && (
            <fieldset key={o.name} className="opts">
              <legend>{o.name}</legend>
              {o.values.map((val) => {
                const on = (pick[o.name] ?? o.values[0]) === val
                return <button key={val} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => { setPick({ ...pick, [o.name]: val }); setQty(1) }}>{val}</button>
              })}
            </fieldset>
          ))}
          <div className="pdp-buy">
            <span className="stepper"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="One less">−</button><b>{qty}</b><button onClick={() => setQty(Math.min(n || 1, qty + 1))} aria-label="One more">+</button></span>
            <button className="btn solid" disabled={n === 0} onClick={() => add(p.id, v, qty)}>{n === 0 ? 'Sold out' : 'Add to bag'}</button>
            <StockTag n={n} />
          </div>
          <ul className="pdp-details">{p.details.map((d) => <li key={d}>{d}</li>)}</ul>
          <p className="pdp-links"><a href="#/policies/shipping">Shipping</a> · <a href="#/policies/returns">Returns &amp; refunds</a></p>
        </div>
      </div>
    </section>
  )
}

const couponDiscount = (db: DB, code: string, sub: number) => {
  const c = COUPONS.find((x) => x.code === code.trim().toUpperCase())
  if (!c || db.coupons[c.code] === false) return { ok: false, off: 0, msg: 'That code isn’t valid.' }
  if (c.min && sub < c.min) return { ok: false, off: 0, msg: `Needs an order over ${inr(c.min)}.` }
  return { ok: true, off: c.pct ? Math.round((sub * c.pct) / 100) : c.off ?? 0, msg: c.label, code: c.code }
}

export function Checkout() {
  useMeta('Checkout')
  const db = useDB()
  const { lines, clear } = useBag()
  const [code, setCode] = useState('')
  const [applied, setApplied] = useState('')
  const [pin, setPin] = useState('')
  const [pay, setPay] = useState<'upi' | 'card'>('upi')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (lines.length) track('begin_checkout', String(lines.length)) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const sub = lineTotal(lines)
  const disc = applied ? couponDiscount(db, applied, sub) : null
  const off = disc?.ok ? disc.off : 0
  const ship = lines.length ? shippingFor(sub - off, pin) : 0
  const total = sub - off + ship
  const brookieOut = lines.some((l) => l.id === 'brookie') && pin.length === 6 && !pin.startsWith('302')

  if (!lines.length) return <section className="checkout"><h1>Checkout</h1><p>Your bag is empty. <a href="#/shop">Go to the shop</a>.</p></section>

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (brookieOut) { setErr('Brookies deliver in Jaipur only. Remove them or use a Jaipur PIN.'); return }
    setBusy(true)
    setTimeout(() => { // stands in for the payment gateway round trip
      try {
        const order = update((d) => {
          for (const l of lines) {
            const k = l.id + '|' + l.variant
            if ((d.stock[k] ?? 0) < l.qty) throw new Error(`Sorry, only ${d.stock[k] ?? 0} left of ${PRODUCTS.find((p) => p.id === l.id)!.name} (${l.variant}).`)
          }
          lines.forEach((l) => { d.stock[l.id + '|' + l.variant] -= l.qty })
          const o: Order = {
            id: 'DC-' + (1031 + d.orders.length), lines: lines.map((l) => { const p = PRODUCTS.find((x) => x.id === l.id)!; return { id: l.id, variant: l.variant, qty: l.qty, price: variantPrice(p, l.variant), name: p.name } }),
            subtotal: sub, discount: off, shipping: ship, total, coupon: disc?.ok ? disc.code : undefined, pay,
            name: String(f.get('name')), phone: String(f.get('phone')), email: String(f.get('email')), address: String(f.get('address')), city: String(f.get('city')), pin,
            status: 'paid', created: new Date().toISOString(), marketing: f.get('marketing') === 'on',
          }
          d.orders.push(o)
          return o
        })
        track('purchase', String(order.total))
        clear()
        go(`/order/${order.id}?new=1`)
      } catch (x) { setErr((x as Error).message); setBusy(false) }
    }, 700)
  }

  return (
    <section className="checkout">
      <h1>Checkout</h1>
      <div className="co-grid">
        <form className="form-grid" onSubmit={submit} id="co">
          <h2 className="full">Contact</h2>
          <label>Name<input name="name" required autoComplete="name" /></label>
          <label>Phone<input name="phone" required type="tel" autoComplete="tel" /></label>
          <label className="full">Email<input name="email" required type="email" autoComplete="email" /></label>
          <h2 className="full">Delivery</h2>
          <label className="full">Address<input name="address" required autoComplete="street-address" /></label>
          <label>City<input name="city" required autoComplete="address-level2" defaultValue="Jaipur" /></label>
          <label>PIN code<input name="pin" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} autoComplete="postal-code" /></label>
          {brookieOut && <p className="err full">Brookies deliver in Jaipur only.</p>}
          <h2 className="full">Payment</h2>
          <div className="pay full" role="radiogroup" aria-label="Payment method">
            <label className={pay === 'upi' ? 'on' : ''}><input type="radio" name="pay" checked={pay === 'upi'} onChange={() => setPay('upi')} /> <b>UPI</b><span>GPay, PhonePe, Paytm or any UPI app</span></label>
            <label className={pay === 'card' ? 'on' : ''}><input type="radio" name="pay" checked={pay === 'card'} onChange={() => setPay('card')} /> <b>Card</b><span>Debit or credit card</span></label>
          </div>
          <label className="check full"><input type="checkbox" name="marketing" /> Email me about new beans and drops (optional).</label>
          {err && <p className="err full" role="alert">{err}</p>}
          <button className="btn solid wide full" disabled={busy}>{busy ? 'Confirming payment…' : `Pay ${inr(total)}`}</button>
          <Notice>Private preview: no payment is taken. On the live site this step hands over to the payment gateway, and the order and stock update only after the payment is verified.</Notice>
        </form>
        <aside className="summary">
          <h2>Your order</h2>
          <ul>{lines.map((l) => { const p = PRODUCTS.find((x) => x.id === l.id)!; return <li key={l.id + l.variant}><Pack p={p} small variant={l.variant} /><div><b>{p.name}</b><span>{l.variant} × {l.qty}</span></div><b>{inr(variantPrice(p, l.variant) * l.qty)}</b></li> })}</ul>
          <div className="coupon">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Discount code" aria-label="Discount code" />
            <button type="button" className="btn" onClick={() => setApplied(code)}>Apply</button>
          </div>
          {disc && <p className={disc.ok ? 'ok' : 'err'}>{disc.msg}</p>}
          <dl>
            <div><dt>Subtotal</dt><dd>{inr(sub)}</dd></div>
            {off > 0 && <div><dt>Discount</dt><dd>−{inr(off)}</dd></div>}
            <div><dt>Delivery</dt><dd>{ship === 0 ? 'Free' : pin.length < 6 ? 'From ₹80' : inr(ship)}</dd></div>
            <div className="grand"><dt>Total</dt><dd>{inr(total)}</dd></div>
          </dl>
          <p className="hint-sm">Prices include GST. Try the code SLOWLIFE10.</p>
        </aside>
      </div>
    </section>
  )
}

const STEPS: Order['status'][] = ['paid', 'packed', 'shipped', 'delivered']
export function OrderStatus({ id }: { id?: string }) {
  useMeta('Order status')
  const db = useDB()
  const [q, setQ] = useState(id ?? '')
  const [email, setEmail] = useState('')
  const [shown, setShown] = useState(location.hash.includes('new=1') ? id ?? '' : '')
  const isNew = location.hash.includes('new=1')
  const o = db.orders.find((x) => x.id === shown && (isNew || x.email.toLowerCase() === email.trim().toLowerCase()))
  if (!o) {
    return (
      <section className="checkout narrow">
        <h1>Order status</h1>
        <form className="form-grid" onSubmit={(e) => { e.preventDefault(); setShown(q.trim().toUpperCase()) }}>
          <label>Order number<input value={q} onChange={(e) => setQ(e.target.value)} required placeholder="DC-1031" /></label>
          <label>Email<input value={email} onChange={(e) => setEmail(e.target.value)} required type="email" /></label>
          <button className="btn solid wide full">Track order</button>
          {shown && <p className="err full">No order matches that number and email.</p>}
          <p className="full hint-sm">Try DC-1033 with guest2@example.com from the sample data.</p>
        </form>
      </section>
    )
  }
  const at = STEPS.indexOf(o.status)
  return (
    <section className="checkout narrow">
      {isNew && <p className="kicker">Thank you, {o.name.split(' ')[0]}</p>}
      <h1>Order {o.id}</h1>
      <p className="sub">{isNew ? 'Payment received. A confirmation is on its way to your email and WhatsApp.' : `Placed ${new Date(o.created).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}.`}</p>
      {o.status === 'refunded' ? <p className="err">This order was refunded to your original payment method.</p> : (
        <ol className="track">{STEPS.map((s, i) => <li key={s} className={i <= at ? 'done' : ''}><i />{s[0].toUpperCase() + s.slice(1)}</li>)}</ol>
      )}
      <ul className="o-lines">{o.lines.map((l) => <li key={l.id + l.variant}><span>{l.name} · {l.variant} × {l.qty}</span><b>{inr(l.price * l.qty)}</b></li>)}</ul>
      <dl className="o-sum">
        {o.discount > 0 && <div><dt>Discount{o.coupon ? ` (${o.coupon})` : ''}</dt><dd>−{inr(o.discount)}</dd></div>}
        <div><dt>Delivery</dt><dd>{o.shipping ? inr(o.shipping) : 'Free'}</dd></div>
        <div className="grand"><dt>Paid by {o.pay === 'upi' ? 'UPI' : 'card'}</dt><dd>{inr(o.total)}</dd></div>
      </dl>
      {isNew && <Notice>Private preview: nothing was charged or sent. The order shows up in the staff admin, where you can move it through packed and shipped.</Notice>}
      <a className="btn" href="#/shop">Keep shopping</a>
    </section>
  )
}
