import { Fragment, useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { MENU, PRODUCTS, SPACES, DROPS, JOBS, COUPONS, ROUTES, type Product } from '../data'
import { useDB, update, reset, slotProblem, slotTaken, capacityOf, type DB, type Booking, type Order, type DropState, type Application, type Lead } from '../store'
import { istToday, addDays, niceDate } from '../pages/Reserve'
import { inr } from '../ui'

type Section = 'overview' | 'bookings' | 'orders' | 'menu' | 'products' | 'drops' | 'careers' | 'crm' | 'analytics'
const NAV: [Section, string][] = [['overview', 'Overview'], ['bookings', 'Reservations'], ['orders', 'Orders'], ['menu', 'Menu'], ['products', 'Products & stock'], ['drops', 'Drops'], ['careers', 'Careers'], ['crm', 'Customers & leads'], ['analytics', 'Analytics']]
const SITE = 'https://dopplercoffee.com'
const spaceName = (id: string) => SPACES.find((s) => s.id === id)?.name ?? id
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
const variantsOf = (p: Product): string[] => p.options.reduce<string[][]>((acc, o) => acc.flatMap((a) => o.values.map((v) => [...a, v])), [[]]).map((a) => a.join(' · '))
const Tag = ({ t, kind }: { t: string; kind?: string }) => <span className={'tag ' + (kind ?? t)}>{t}</span>

function useSection(): [Section, (s: Section) => void] {
  const read = () => (location.hash.replace('#', '') as Section) || 'overview'
  const [s, set] = useState<Section>(read)
  useEffect(() => { const on = () => set(read()); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  return [s, (x) => { location.hash = x }]
}

/* ---------- small chart: one series, one hue, value labels + hover ---------- */
function Bars({ rows, unit = '' }: { rows: [string, number][]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]))
  return (
    <ul className="bars" role="table">
      {rows.map(([k, v]) => (
        <li key={k} role="row" title={`${k}: ${v}${unit}`}>
          <span role="cell" className="bk">{k}</span>
          <span className="track"><i style={{ width: `${(v / max) * 100}%` }} /></span>
          <b role="cell">{v}{unit}</b>
        </li>
      ))}
    </ul>
  )
}

/* ---------- overview ---------- */
function Overview({ db, go }: { db: DB; go: (s: Section) => void }) {
  const today = istToday()
  const todays = db.bookings.filter((b) => b.date === today && b.status !== 'cancelled').sort((a, b) => a.slot.localeCompare(b.slot))
  const since = Date.now() - 30 * 864e5
  const revenue = db.orders.filter((o) => o.status !== 'refunded' && new Date(o.created).getTime() > since).reduce((s, o) => s + o.total, 0)
  const toPack = db.orders.filter((o) => o.status === 'paid' || o.status === 'packed')
  const low = PRODUCTS.flatMap((p) => variantsOf(p).map((v) => ({ p, v, n: db.stock[p.id + '|' + v] ?? 0 }))).filter((x) => x.n <= 3)
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i))
  const tiles: [string, string, Section][] = [
    ['Bookings today', `${todays.length} · ${todays.reduce((s, b) => s + b.guests, 0)} guests`, 'bookings'],
    ['Orders to fulfil', String(toPack.length), 'orders'],
    ['Revenue, 30 days', inr(revenue), 'orders'],
    ['New enquiries', String(db.leads.filter((l) => l.status === 'new').length), 'crm'],
    ['New applications', String(db.applications.filter((a) => a.status === 'new').length), 'careers'],
    ['Low or sold-out stock', String(low.length), 'products'],
  ]
  return (
    <>
      <div className="tiles">{tiles.map(([k, v, s]) => <button key={k} className="tile" onClick={() => go(s)}><span>{k}</span><b>{v}</b></button>)}</div>
      <div className="cols">
        <section className="card">
          <h2>Today’s bookings</h2>
          {todays.length === 0 ? <p className="muted">No bookings today.</p> : (
            <table><tbody>{todays.map((b) => <tr key={b.id}><td><b>{b.slot}</b></td><td>{spaceName(b.space)}</td><td>{b.guests} guests</td><td>{b.name}</td><td><Tag t={b.status} /></td></tr>)}</tbody></table>
          )}
        </section>
        <section className="card">
          <h2>Guests booked, next 7 days</h2>
          <Bars rows={week.map((d) => [niceDate(d), db.bookings.filter((b) => b.date === d && b.status !== 'cancelled').reduce((s, b) => s + b.guests, 0)])} />
        </section>
      </div>
      <div className="cols">
        <section className="card">
          <h2>Orders to fulfil</h2>
          {toPack.length === 0 ? <p className="muted">All caught up.</p> : <table><tbody>{toPack.map((o) => <tr key={o.id}><td><b>{o.id}</b></td><td>{o.name}</td><td>{o.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')}</td><td><Tag t={o.status} /></td></tr>)}</tbody></table>}
        </section>
        <section className="card">
          <h2>Stock to watch</h2>
          {low.length === 0 ? <p className="muted">Nothing low.</p> : <table><tbody>{low.map((x) => <tr key={x.p.id + x.v}><td>{x.p.name}</td><td>{x.v}</td><td><Tag t={x.n === 0 ? 'sold out' : `${x.n} left`} kind={x.n === 0 ? 'cancelled' : 'packed'} /></td></tr>)}</tbody></table>}
        </section>
      </div>
    </>
  )
}

/* ---------- reservations ---------- */
function QR({ url, label }: { url: string; label: string }) {
  const [src, set] = useState('')
  useEffect(() => { QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: '#2a211c', light: '#ffffff' } }).then(set) }, [url])
  return (
    <figure className="qr">
      {src && <img src={src} alt={`QR code for ${label}`} />}
      <figcaption><b>{label}</b><code>{url}</code>{src && <a href={src} download={label.toLowerCase().replace(/\W+/g, '-') + '.png'}>Download PNG</a>}</figcaption>
    </figure>
  )
}

function BookingForm({ db, initial, onDone }: { db: DB; initial?: Booking; onDone: () => void }) {
  const [space, setSpace] = useState(initial?.space ?? 'courtyard')
  const [date, setDate] = useState(initial?.date ?? istToday())
  const [slot, setSlot] = useState(initial?.slot ?? '')
  const [guests, setGuests] = useState(initial?.guests ?? 2)
  const [err, setErr] = useState('')
  const sp = SPACES.find((s) => s.id === space)!
  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    try {
      update((d) => {
        const why = slotProblem(d, sp, date, slot, guests, { staff: true, exceptId: initial?.id })
        if (why) throw new Error(why)
        if (initial) Object.assign(d.bookings.find((b) => b.id === initial.id)!, { space, date, slot, guests })
        else d.bookings.push({ id: 'BK-' + (4200 + d.bookings.length), space, date, slot, guests, name: String(f.get('name')), phone: String(f.get('phone')), email: String(f.get('email') ?? ''), notes: String(f.get('notes') ?? ''), status: 'confirmed', source: 'staff', created: new Date().toISOString(), marketing: false })
      })
      onDone()
    } catch (x) { setErr((x as Error).message) }
  }
  return (
    <form className="bform" onSubmit={save}>
      <label>Space<select value={space} onChange={(e) => { setSpace(e.target.value); setSlot('') }}>{SPACES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
      <label>Time<select value={slot} onChange={(e) => setSlot(e.target.value)} required><option value="">Pick</option>{sp.slots.map((s) => { const why = slotProblem(db, sp, date, s, guests, { staff: true, exceptId: initial?.id }); return <option key={s} value={s} disabled={!!why}>{s}{why ? ` · ${why}` : ''}</option> })}</select></label>
      <label>Guests<input type="number" min={1} max={sp.mode === 'covers' ? capacityOf(db, sp) : sp.capacity} value={guests} onChange={(e) => setGuests(+e.target.value)} /></label>
      {!initial && <><label>Name<input name="name" required /></label><label>Phone<input name="phone" required /></label><label>Email<input name="email" type="email" /></label><label>Notes<input name="notes" /></label></>}
      <div className="bform-actions"><button className="btn solid">{initial ? 'Save changes' : 'Add booking'}</button><button type="button" className="btn" onClick={onDone}>Cancel</button></div>
      {err && <p className="err">{err}</p>}
    </form>
  )
}

function Bookings({ db }: { db: DB }) {
  const [date, setDate] = useState(istToday())
  const [all, setAll] = useState(false)
  const [space, setSpace] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [newBlackout, setNB] = useState('')
  const list = db.bookings.filter((b) => (all ? b.date >= istToday() : b.date === date) && (!space || b.space === space)).sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot))
  const setStatus = (id: string, s: Booking['status']) => update((d) => { d.bookings.find((b) => b.id === id)!.status = s })
  return (
    <>
      <div className="toolbar">
        <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setAll(false) }} aria-label="Date" />
        <label className="chk"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> All upcoming</label>
        <select value={space} onChange={(e) => setSpace(e.target.value)} aria-label="Space"><option value="">All spaces</option>{SPACES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <span className="grow" />
        <button className="btn solid" onClick={() => setAdding(true)}>New booking</button>
      </div>
      {adding && <section className="card"><h2>New booking (staff, phone or walk-in)</h2><BookingForm db={db} onDone={() => setAdding(false)} /></section>}
      {!all && (
        <section className="card slots-grid">
          <h2>Availability, {niceDate(date, true)}</h2>
          <table><thead><tr><th>Space</th>{['09:00', '11:00', '12:00', '13:00', '15:00', '16:00', '17:00', '19:00', '19:30', '20:00', '21:00'].map((s) => <th key={s}>{s}</th>)}</tr></thead>
            <tbody>{SPACES.map((sp) => <tr key={sp.id}><th>{sp.name}</th>{['09:00', '11:00', '12:00', '13:00', '15:00', '16:00', '17:00', '19:00', '19:30', '20:00', '21:00'].map((s) => {
              if (!sp.slots.includes(s)) return <td key={s} className="na" />
              const t = slotTaken(db, sp, date, s)
              const why = slotProblem(db, sp, date, s, 1, { staff: true })
              return <td key={s} className={why ? 'full' : t.count ? 'part' : 'free'} title={why ?? ''}>{sp.mode === 'covers' ? `${t.guests}/${capacityOf(db, sp)}` : t.count ? 'Booked' : why ? '–' : 'Free'}</td>
            })}</tr>)}</tbody></table>
        </section>
      )}
      <section className="card">
        <h2>{list.length} booking{list.length === 1 ? '' : 's'}</h2>
        <div className="scroll"><table className="list">
          <thead><tr><th>When</th><th>Space</th><th>Guests</th><th>Guest</th><th>Source</th><th>Status</th><th /></tr></thead>
          <tbody>{list.map((b) => editing === b.id ? (
            <tr key={b.id}><td colSpan={7}><BookingForm db={db} initial={b} onDone={() => setEditing(null)} /></td></tr>
          ) : (
            <tr key={b.id} className={b.status === 'cancelled' ? 'dim' : ''}>
              <td><b>{niceDate(b.date)}</b> {b.slot}<small>{b.id}</small></td><td>{spaceName(b.space)}</td><td>{b.guests}</td>
              <td>{b.name}<small>{b.phone}{b.notes && ` · ${b.notes}`}</small></td><td><Tag t={b.source} kind="src" /></td><td><Tag t={b.status} /></td>
              <td className="acts">{b.status === 'confirmed' && <><button onClick={() => setStatus(b.id, 'seated')}>Seated</button><button onClick={() => setEditing(b.id)}>Amend</button><button onClick={() => setStatus(b.id, 'no-show')}>No-show</button><button onClick={() => setStatus(b.id, 'cancelled')}>Cancel</button></>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
      <div className="cols">
        <section className="card">
          <h2>Rules</h2>
          <table><thead><tr><th>Space</th><th>Capacity</th><th>Length</th><th>Notice</th></tr></thead>
            <tbody>{SPACES.map((sp) => <tr key={sp.id}><td>{sp.name}<small>{sp.mode === 'covers' ? 'Seats per slot' : 'Private, one group per slot'}</small></td>
              <td><input className="num" type="number" min={1} value={capacityOf(db, sp)} onChange={(e) => update((d) => { d.capacity[sp.id] = Math.max(1, +e.target.value) })} /></td>
              <td>{sp.duration} min</td><td>{sp.leadHours} h</td></tr>)}</tbody></table>
          <h3>Blackout dates</h3>
          <div className="chips">{db.blackout.sort().map((d) => <span key={d} className="chip">{niceDate(d)} <button aria-label={`Remove ${d}`} onClick={() => update((x) => { x.blackout = x.blackout.filter((y) => y !== d) })}>×</button></span>)}</div>
          <div className="toolbar"><input type="date" value={newBlackout} onChange={(e) => setNB(e.target.value)} aria-label="Blackout date" /><button className="btn" disabled={!newBlackout} onClick={() => { update((x) => { if (!x.blackout.includes(newBlackout)) x.blackout.push(newBlackout) }); setNB('') }}>Close this date</button></div>
        </section>
        <section className="card">
          <h2>Booking links</h2>
          <p className="muted">All three open the same booking page and the same availability. The tag shows where a booking came from.</p>
          <div className="qrs">
            <QR url={`${SITE}/#/reserve?src=qr`} label="Table QR code" />
            <QR url={`${SITE}/#/reserve?src=whatsapp`} label="WhatsApp booking link" />
          </div>
          <p className="muted">Website: <code>{SITE}/#/reserve</code>. Codes point to dopplercoffee.com, so they work once the site is live there.</p>
        </section>
      </div>
    </>
  )
}

/* ---------- orders ---------- */
const OSTEPS: Order['status'][] = ['paid', 'packed', 'shipped', 'delivered']
function Orders({ db }: { db: DB }) {
  const [confirm, setConfirm] = useState('')
  const [filter, setFilter] = useState('')
  const list = [...db.orders].reverse().filter((o) => !filter || o.status === filter)
  const refund = (o: Order) => update((d) => {
    const x = d.orders.find((y) => y.id === o.id)!; x.status = 'refunded'
    x.lines.forEach((l) => { d.stock[l.id + '|' + l.variant] = (d.stock[l.id + '|' + l.variant] ?? 0) + l.qty })
  })
  return (
    <>
      <div className="toolbar"><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Status"><option value="">All orders</option>{[...OSTEPS, 'refunded'].map((s) => <option key={s}>{s}</option>)}</select></div>
      <section className="card"><div className="scroll"><table className="list">
        <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th /></tr></thead>
        <tbody>{list.map((o) => (
          <tr key={o.id} className={o.status === 'refunded' ? 'dim' : ''}>
            <td><b>{o.id}</b><small>{when(o.created)}</small></td>
            <td>{o.name}<small>{o.city} {o.pin} · {o.phone}</small></td>
            <td>{o.lines.map((l) => <div key={l.id + l.variant}>{l.qty}× {l.name} <small className="inline">{l.variant}</small></div>)}</td>
            <td><b>{inr(o.total)}</b><small>{o.pay.toUpperCase()}{o.coupon ? ` · ${o.coupon}` : ''}{o.shipping ? ` · ship ${inr(o.shipping)}` : ''}</small></td>
            <td>{o.status === 'refunded' ? <Tag t="refunded" /> : <select value={o.status} onChange={(e) => update((d) => { d.orders.find((x) => x.id === o.id)!.status = e.target.value as Order['status'] })}>{OSTEPS.map((s) => <option key={s}>{s}</option>)}</select>}</td>
            <td className="acts">{o.status !== 'refunded' && (confirm === o.id ? <><button className="danger" onClick={() => { refund(o); setConfirm('') }}>Confirm refund {inr(o.total)}</button><button onClick={() => setConfirm('')}>Keep</button></> : <button onClick={() => setConfirm(o.id)}>Refund</button>)}</td>
          </tr>
        ))}</tbody>
      </table></div></section>
      <p className="muted">Refunds put the items back in stock. On the live site, orders, refunds and shipping labels run through Shopify and the payment gateway.</p>
    </>
  )
}

/* ---------- menu ---------- */
function MenuEditor({ db }: { db: DB }) {
  const [open, setOpen] = useState(MENU[0].key)
  const out = Object.values(db.menu).filter((x) => x.available === false).length
  return (
    <>
      <p className="muted">Changes show on the menu page straight away. {out} item{out === 1 ? '' : 's'} marked sold out.</p>
      {MENU.map((m) => (
        <section className="card menu-sec" key={m.key}>
          <button className="sec-head" onClick={() => setOpen(open === m.key ? ('' as typeof open) : m.key)} aria-expanded={open === m.key}><h2>{m.label}</h2><span>{m.items.length} items {open === m.key ? '−' : '+'}</span></button>
          {open === m.key && (
            <table className="list"><thead><tr><th>Item</th><th>Printed price</th><th>Price now</th><th>Available</th></tr></thead>
              <tbody>{m.items.map((it) => {
                const o = db.menu[it.name] ?? { available: true }
                return (
                  <tr key={it.name} className={o.available ? '' : 'dim'}>
                    <td>{it.name}</td><td>{it.price !== undefined ? '₹' + it.price : '—'}</td>
                    <td><input className="price-in" defaultValue={o.price !== undefined ? String(o.price) : ''} placeholder={it.price !== undefined ? String(it.price) : 'Add price'} onBlur={(e) => { const v = e.target.value.trim(); update((d) => { const cur = d.menu[it.name] ?? { available: true }; d.menu[it.name] = { ...cur, price: v === '' ? undefined : /^\d+$/.test(v) ? +v : v } }) }} aria-label={`Price for ${it.name}`} /></td>
                    <td><label className="switch"><input type="checkbox" checked={o.available} onChange={(e) => update((d) => { d.menu[it.name] = { ...(d.menu[it.name] ?? {}), available: e.target.checked } })} /><span>{o.available ? 'On' : 'Sold out'}</span></label></td>
                  </tr>
                )
              })}</tbody></table>
          )}
        </section>
      ))}
    </>
  )
}

/* ---------- products ---------- */
function Products({ db }: { db: DB }) {
  const used = (code: string) => db.orders.filter((o) => o.coupon === code).length
  return (
    <>
      <div className="cols">
        {PRODUCTS.map((p) => (
          <section className="card" key={p.id}>
            <h2>{p.name}</h2>
            <table className="list"><thead><tr><th>Variant</th><th>Price</th><th>Stock</th></tr></thead>
              <tbody>{variantsOf(p).map((v) => { const k = p.id + '|' + v; const n = db.stock[k] ?? 0; return (
                <tr key={v}><td>{v}</td><td>{inr(p.options.flatMap((o) => (o.prices ? v.split(' · ').map((x) => o.prices![x]) : [])).find((x) => x !== undefined) ?? p.price)}</td>
                  <td><input className="num" type="number" min={0} value={n} onChange={(e) => update((d) => { d.stock[k] = Math.max(0, +e.target.value) })} aria-label={`Stock for ${p.name} ${v}`} /> {n === 0 ? <Tag t="sold out" kind="cancelled" /> : n <= 3 ? <Tag t="low" kind="packed" /> : null}</td></tr>
              ) })}</tbody></table>
          </section>
        ))}
        <section className="card">
          <h2>Discount codes</h2>
          <table className="list"><thead><tr><th>Code</th><th>Offer</th><th>Used</th><th>Active</th></tr></thead>
            <tbody>{COUPONS.map((c) => <tr key={c.code}><td><code>{c.code}</code></td><td>{c.label}</td><td>{used(c.code)}</td><td><label className="switch"><input type="checkbox" checked={db.coupons[c.code] !== false} onChange={(e) => update((d) => { d.coupons[c.code] = e.target.checked })} /><span>{db.coupons[c.code] !== false ? 'On' : 'Off'}</span></label></td></tr>)}</tbody></table>
        </section>
      </div>
      <p className="muted">On the live site, products, prices, GST and stock live in Shopify. Here they’re a stand-in so the flow can be tested end to end.</p>
    </>
  )
}

/* ---------- drops ---------- */
function Drops({ db }: { db: DB }) {
  const alerts = (n: string) => db.leads.filter((l) => l.kind === 'drop-alert' && l.message.endsWith(n)).length
  return (
    <section className="card"><table className="list">
      <thead><tr><th>Drop</th><th>Type</th><th>Shows as</th><th>Waiting for alerts</th></tr></thead>
      <tbody>{DROPS.map((d) => <tr key={d.name}><td><b>{d.name}</b><small>{d.when}</small></td><td>{d.kind}</td>
        <td><select value={db.drops[d.name] ?? 'live'} onChange={(e) => update((x) => { x.drops[d.name] = e.target.value as DropState })}>{(['live', 'upcoming', 'sold-out', 'hidden'] as DropState[]).map((s) => <option key={s} value={s}>{s === 'live' ? 'On now' : s === 'upcoming' ? 'Coming soon (notify me)' : s === 'sold-out' ? 'Sold out' : 'Hidden'}</option>)}</select></td>
        <td>{alerts(d.name)}</td></tr>)}</tbody>
    </table></section>
  )
}

/* ---------- careers ---------- */
function Careers({ db }: { db: DB }) {
  const [open, setOpen] = useState('')
  return (
    <>
      <section className="card"><h2>Openings</h2>
        <table className="list"><tbody>{JOBS.map((j) => <tr key={j.id}><td><b>{j.title}</b><small>{j.type}</small></td><td>{db.applications.filter((a) => a.job === j.id).length} applications</td>
          <td><label className="switch"><input type="checkbox" checked={db.jobsOpen[j.id] !== false} onChange={(e) => update((d) => { d.jobsOpen[j.id] = e.target.checked })} /><span>{db.jobsOpen[j.id] !== false ? 'Listed' : 'Hidden'}</span></label></td></tr>)}</tbody></table>
      </section>
      <section className="card"><h2>Applications</h2>
        <table className="list"><thead><tr><th>Applicant</th><th>Role</th><th>Received</th><th>Status</th></tr></thead>
          <tbody>{[...db.applications].reverse().map((a) => (<Fragment key={a.id}>
            <tr onClick={() => setOpen(open === a.id ? '' : a.id)} className="clickable"><td><b>{a.name}</b><small>{a.email} · {a.phone}</small></td><td>{JOBS.find((j) => j.id === a.job)?.title}</td><td>{when(a.created)}</td>
              <td onClick={(e) => e.stopPropagation()}><select value={a.status} onChange={(e) => update((d) => { d.applications.find((x) => x.id === a.id)!.status = e.target.value as Application['status'] })}>{['new', 'shortlisted', 'interview', 'closed'].map((s) => <option key={s}>{s}</option>)}</select></td></tr>
            {open === a.id && <tr className="detail"><td colSpan={4}><b>Experience:</b> {a.experience}<br /><b>Availability:</b> {a.availability}{a.link && <><br /><b>Link:</b> {a.link}</>}{a.note && <><br /><b>Note:</b> {a.note}</>}</td></tr>}
          </Fragment>))}</tbody></table>
        <p className="muted">Only the hiring team sees applications. They’re deleted after 6 months.</p>
      </section>
    </>
  )
}

/* ---------- CRM ---------- */
type Contact = { name: string; email: string; phone: string; sources: Set<string>; bookings: number; orders: number; spend: number; enquiries: number; marketing: boolean; last: string }
function contacts(db: DB): Contact[] {
  const m = new Map<string, Contact>()
  const get = (email: string, name: string, phone: string, at: string) => {
    const k = (email || phone).toLowerCase()
    const c = m.get(k) ?? { name, email, phone, sources: new Set(), bookings: 0, orders: 0, spend: 0, enquiries: 0, marketing: false, last: at }
    if (at > c.last) c.last = at
    if (!c.name && name) c.name = name
    m.set(k, c); return c
  }
  db.bookings.forEach((b) => { const c = get(b.email, b.name, b.phone, b.created); c.bookings++; c.sources.add('booking · ' + b.source); c.marketing ||= b.marketing })
  db.orders.forEach((o) => { const c = get(o.email, o.name, o.phone, o.created); c.orders++; c.spend += o.status === 'refunded' ? 0 : o.total; c.sources.add('shop'); c.marketing ||= o.marketing })
  db.leads.forEach((l) => { const c = get(l.email, l.name, l.phone, l.created); c.enquiries++; c.sources.add(l.kind === 'drop-alert' ? 'drop alert' : 'enquiry · ' + l.kind); c.marketing ||= l.marketing })
  return [...m.values()].sort((a, b) => b.last.localeCompare(a.last))
}
const csv = (rows: (string | number | boolean)[][]) => rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
const download = (name: string, text: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; a.click() }

function CRM({ db }: { db: DB }) {
  const [tab, setTab] = useState<'leads' | 'contacts'>('leads')
  const [consentOnly, setCO] = useState(false)
  const [owner, setOwner] = useState('')
  const people = useMemo(() => contacts(db).filter((c) => !consentOnly || c.marketing), [db, consentOnly])
  const leads = [...db.leads].reverse().filter((l) => !owner || l.owner === owner)
  return (
    <>
      <div className="toolbar">
        <div className="seg"><button className={tab === 'leads' ? 'on' : ''} onClick={() => setTab('leads')}>Enquiries ({db.leads.length})</button><button className={tab === 'contacts' ? 'on' : ''} onClick={() => setTab('contacts')}>All customers ({contacts(db).length})</button></div>
        {tab === 'leads' ? <select value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Owner"><option value="">Every team</option>{[...ROUTES.map((r) => r.owner), 'Marketing'].map((o) => <option key={o}>{o}</option>)}</select>
          : <label className="chk"><input type="checkbox" checked={consentOnly} onChange={(e) => setCO(e.target.checked)} /> Marketing consent only</label>}
        <span className="grow" />
        {tab === 'contacts'
          ? <button className="btn" onClick={() => download('doppler-customers.csv', csv([['Name', 'Email', 'Phone', 'Sources', 'Bookings', 'Orders', 'Spend', 'Enquiries', 'Marketing consent', 'Last seen'], ...people.map((c) => [c.name, c.email, c.phone, [...c.sources].join('; '), c.bookings, c.orders, c.spend, c.enquiries, c.marketing ? 'yes' : 'no', c.last])]))}>Export CSV</button>
          : <button className="btn" onClick={() => download('doppler-enquiries.csv', csv([['ID', 'Route', 'Owner', 'Name', 'Email', 'Phone', 'Message', 'Source', 'Marketing consent', 'Status', 'Received'], ...leads.map((l) => [l.id, l.kind, l.owner, l.name, l.email, l.phone, l.message, l.source, l.marketing ? 'yes' : 'no', l.status, l.created])]))}>Export CSV</button>}
      </div>
      <section className="card"><div className="scroll">
        {tab === 'leads' ? (
          <table className="list"><thead><tr><th>From</th><th>Route → owner</th><th>Message</th><th>Consent</th><th>Status</th></tr></thead>
            <tbody>{leads.map((l) => <tr key={l.id}><td><b>{l.name || l.email}</b><small>{l.email}{l.phone && ` · ${l.phone}`} · {when(l.created)}</small></td><td><Tag t={l.kind} kind="src" /><small>{l.owner}</small></td><td className="msg">{l.message}</td><td>{l.marketing ? 'Yes' : 'No'}</td>
              <td><select value={l.status} onChange={(e) => update((d) => { d.leads.find((x) => x.id === l.id)!.status = e.target.value as Lead['status'] })}>{['new', 'replied', 'closed'].map((s) => <option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table>
        ) : (
          <table className="list"><thead><tr><th>Customer</th><th>Sources</th><th>Bookings</th><th>Orders</th><th>Spend</th><th>Marketing</th></tr></thead>
            <tbody>{people.map((c) => <tr key={c.email + c.phone}><td><b>{c.name}</b><small>{c.email} · {c.phone}</small></td><td>{[...c.sources].map((s) => <Tag key={s} t={s} kind="src" />)}</td><td>{c.bookings}</td><td>{c.orders}</td><td>{c.spend ? inr(c.spend) : '—'}</td><td>{c.marketing ? <Tag t="opted in" kind="confirmed" /> : <span className="muted">No</span>}</td></tr>)}</tbody></table>
        )}
      </div></section>
      <p className="muted">Marketing consent is stored separately from the booking, order or enquiry it came with. On the live site these records sync to the CRM with the same source tags.</p>
    </>
  )
}

/* ---------- analytics ---------- */
function Analytics({ db }: { db: DB }) {
  const since = Date.now() - 30 * 864e5
  const ev = db.events.filter((e) => new Date(e.at).getTime() > since)
  const n = (k: string) => ev.filter((e) => e.name === k).length
  const labels: [string, string][] = [['page_view', 'Page views'], ['view_menu', 'Menu views'], ['view_item', 'Product views'], ['add_to_cart', 'Add to bag'], ['begin_checkout', 'Checkout started'], ['purchase', 'Purchases'], ['booking_start', 'Booking started'], ['booking_complete', 'Booking completed'], ['enquiry_submit', 'Enquiries'], ['careers_apply', 'Job applications'], ['whatsapp_click', 'WhatsApp clicks'], ['drop_notify', 'Drop alerts']]
  const src = (s: string) => db.bookings.filter((b) => b.source === s && new Date(b.created).getTime() > since).length
  return (
    <>
      <div className="cols">
        <section className="card"><h2>Tracked events, last 30 days</h2><Bars rows={labels.map(([k, l]) => [l, n(k)])} /></section>
        <div>
          <section className="card"><h2>Shop funnel</h2><Bars rows={[['Product views', n('view_item')], ['Add to bag', n('add_to_cart')], ['Checkout', n('begin_checkout')], ['Purchase', n('purchase')]]} /></section>
          <section className="card"><h2>Bookings by source</h2><Bars rows={[['Website', src('web')], ['Table QR', src('qr')], ['WhatsApp', src('whatsapp')], ['Staff', src('staff')]]} /></section>
        </div>
      </div>
      <p className="muted">Events are only counted after a visitor accepts analytics cookies. On the live site they go to GA4 through Tag Manager, and a monthly dashboard covers traffic, search, revenue and reservations.</p>
    </>
  )
}

export default function Admin() {
  const db = useDB()
  const [s, go] = useSection()
  const [nav, setNav] = useState(false)
  useEffect(() => { document.title = `${NAV.find((n) => n[0] === s)?.[1]} · Doppler admin`; setNav(false) }, [s])
  const badge: Partial<Record<Section, number>> = {
    bookings: db.bookings.filter((b) => b.date === istToday() && b.status === 'confirmed').length,
    orders: db.orders.filter((o) => o.status === 'paid').length,
    crm: db.leads.filter((l) => l.status === 'new').length,
    careers: db.applications.filter((a) => a.status === 'new').length,
  }
  return (
    <div className={'admin' + (nav ? ' nav-on' : '')}>
      <aside className="side">
        <a className="side-brand" href="index.html"><img src="logo-mark.svg" alt="" /><span>Doppler<small>Staff admin</small></span></a>
        <nav>{NAV.map(([k, l]) => <a key={k} href={'#' + k} aria-current={s === k ? 'page' : undefined}>{l}{badge[k] ? <i>{badge[k]}</i> : null}</a>)}</nav>
        <div className="side-foot">
          <a href="index.html">← View the website</a>
          <button onClick={() => { if (confirm('Reset all preview data to the sample set?')) reset() }}>Reset preview data</button>
        </div>
      </aside>
      <main>
        <header className="bar">
          <button className="burger" onClick={() => setNav(!nav)} aria-label="Menu">☰</button>
          <h1>{NAV.find((n) => n[0] === s)?.[1]}</h1>
          <span className="pill">Private preview · sample data</span>
        </header>
        <div className="content">
          {s === 'overview' && <Overview db={db} go={go} />}
          {s === 'bookings' && <Bookings db={db} />}
          {s === 'orders' && <Orders db={db} />}
          {s === 'menu' && <MenuEditor db={db} />}
          {s === 'products' && <Products db={db} />}
          {s === 'drops' && <Drops db={db} />}
          {s === 'careers' && <Careers db={db} />}
          {s === 'crm' && <CRM db={db} />}
          {s === 'analytics' && <Analytics db={db} />}
        </div>
      </main>
    </div>
  )
}
