import { scrollToY } from '../smooth'
import { useEffect, useMemo, useState } from 'react'
import { SPACES, BOOK_DAYS_AHEAD, type Space } from '../data'
import { slotProblem, slotTaken, capacityOf, track, update, useDB, type Booking, type Source } from '../store'
import { PageHead, useMeta, Notice } from '../ui'

export const istToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
export const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
export const niceDate = (iso: string, long = false) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-IN', { weekday: long ? 'long' : 'short', day: 'numeric', month: long ? 'long' : 'short', timeZone: 'UTC' })
const spaceById = (id: string) => SPACES.find((s) => s.id === id) ?? SPACES[0]

/** Date strip + slot grid. Reads the same availability the admin and the QR/WhatsApp links use. */
export function SlotPicker({ sp, guests, date, slot, onDate, onSlot, exceptId }: { sp: Space; guests: number; date: string; slot: string; onDate: (d: string) => void; onSlot: (s: string) => void; exceptId?: string }) {
  const db = useDB()
  const days = useMemo(() => Array.from({ length: BOOK_DAYS_AHEAD }, (_, i) => addDays(istToday(), i)), [])
  const dayOk = (d: string) => sp.slots.some((s) => !slotProblem(db, sp, d, s, guests, { exceptId }))
  return (
    <div className="picker">
      <div className="days" role="listbox" aria-label="Date">
        {days.map((d) => {
          const ok = dayOk(d)
          return (
            <button key={d} type="button" role="option" aria-selected={d === date} className={(d === date ? 'on ' : '') + (ok ? '' : 'off')} disabled={!ok} onClick={() => { onDate(d); onSlot('') }}>
              <small>{niceDate(d).split(' ')[0]}</small><b>{new Date(d + 'T12:00:00Z').getUTCDate()}</b><small>{niceDate(d).split(' ')[2]}</small>
            </button>
          )
        })}
      </div>
      {date && (
        <div className="slots" role="listbox" aria-label="Time">
          {sp.slots.map((s) => {
            const why = slotProblem(db, sp, date, s, guests, { exceptId })
            const left = sp.mode === 'covers' ? capacityOf(db, sp) - slotTaken(db, sp, date, s, exceptId).guests : null
            return (
              <button key={s} type="button" role="option" aria-selected={s === slot} className={s === slot ? 'on' : ''} disabled={!!why} onClick={() => onSlot(s)}>
                <b>{s}</b><small>{why ?? (left !== null && left < 10 ? `${left} seats left` : 'Available')}</small>
              </button>
            )
          })}
        </div>
      )}
      {db.blackout.includes(date) && <p className="err">Closed for bookings that day.</p>}
    </div>
  )
}

function Confirmed({ b }: { b: Booking }) {
  const sp = spaceById(b.space)
  return (
    <div className="confirm" role="status">
      <span className="kicker">Booking confirmed</span>
      <h2>See you {niceDate(b.date, true)}, {b.slot}.</h2>
      <dl>
        <div><dt>Booking</dt><dd>{b.id}</dd></div>
        <div><dt>Space</dt><dd>{sp.name}</dd></div>
        <div><dt>Guests</dt><dd>{b.guests}</dd></div>
        <div><dt>Name</dt><dd>{b.name}</dd></div>
      </dl>
      <p>A confirmation goes to your WhatsApp and email, with a reminder the day before. Need to change it? <a href={`#/reserve/manage?id=${b.id}`}>Manage your booking</a>.</p>
      <Notice>Private preview: no WhatsApp or email is sent. The booking does appear in the staff admin.</Notice>
    </div>
  )
}

function BookFlow({ query }: { query: URLSearchParams }) {
  const source = (['qr', 'whatsapp'].includes(query.get('src') ?? '') ? query.get('src') : 'web') as Source
  const [spaceId, setSpace] = useState(query.get('space') ?? 'courtyard')
  const sp = spaceById(spaceId)
  const [guests, setGuests] = useState(Math.max(2, sp.minGuests))
  const [date, setDate] = useState('')
  const [slot, setSlot] = useState('')
  const [err, setErr] = useState('')
  const [done, setDone] = useState<Booking | null>(null)
  const [started, setStarted] = useState(false)
  useEffect(() => { if (slot && !started) { setStarted(true); track('booking_start', sp.id + ' · ' + source) } }, [slot, started, sp.id, source])
  useEffect(() => { setGuests((g) => Math.min(Math.max(g, sp.minGuests), sp.mode === 'covers' ? 8 : sp.capacity)); setSlot('') }, [sp])

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (f.get('website')) return // honeypot
    try {
      const b = update((db) => {
        const why = slotProblem(db, sp, date, slot, guests)
        if (why) throw new Error(why === 'Already booked' || why === 'Full' ? 'Someone just took that slot. Pick another time.' : why)
        const b: Booking = {
          id: 'BK-' + (4200 + db.bookings.length), space: sp.id, date, slot, guests, name: String(f.get('name')), phone: String(f.get('phone')), email: String(f.get('email')),
          notes: String(f.get('notes') ?? ''), status: 'confirmed', source, created: new Date().toISOString(), marketing: f.get('marketing') === 'on',
        }
        db.bookings.push(b)
        return b
      })
      track('booking_complete', sp.id + ' · ' + source)
      setDone(b)
      scrollToY(document.querySelector('.reserve')!.getBoundingClientRect().top + window.scrollY - 90)
    } catch (x) { setErr((x as Error).message); setSlot('') }
  }

  if (done) return <Confirmed b={done} />
  const maxG = sp.mode === 'covers' ? 8 : sp.capacity
  return (
    <>
      {source !== 'web' && <p className="src-chip">{source === 'qr' ? 'Booking from the table QR code' : 'Booking from WhatsApp'}. Same live availability as the website.</p>}
      <h2 className="step"><i>1</i> Choose a space</h2>
      <div className="spaces">
        {SPACES.map((s) => (
          <button key={s.id} type="button" className={'space-card' + (s.id === spaceId ? ' on' : '')} aria-pressed={s.id === spaceId} onClick={() => setSpace(s.id)}>
            <img src={`img/${s.img}`} alt={s.alt} loading="lazy" />
            <b>{s.name}</b>
            <span>{s.blurb}</span>
            <small>{s.mode === 'covers' ? `Up to 8 guests · ${s.duration} min` : `${s.minGuests}–${s.capacity} guests · ${s.duration / 60} hrs, private`}</small>
          </button>
        ))}
      </div>
      <h2 className="step"><i>2</i> Pick a date and time</h2>
      <label className="guests">Guests
        <span className="stepper">
          <button type="button" onClick={() => { setGuests((g) => Math.max(sp.minGuests, g - 1)); setSlot('') }} aria-label="Fewer guests">−</button>
          <b>{guests}</b>
          <button type="button" onClick={() => { setGuests((g) => Math.min(maxG, g + 1)); setSlot('') }} aria-label="More guests">+</button>
        </span>
      </label>
      <SlotPicker sp={sp} guests={guests} date={date} slot={slot} onDate={(d) => { setDate(d); setErr('') }} onSlot={(s) => { setSlot(s); setErr('') }} />
      {err && <p className="err" role="alert">{err}</p>}
      <h2 className="step"><i>3</i> Your details</h2>
      <form className="form-grid" onSubmit={submit}>
        <label>Name<input name="name" required autoComplete="name" /></label>
        <label>Phone (WhatsApp)<input name="phone" required type="tel" autoComplete="tel" pattern="[0-9 +]{10,15}" /></label>
        <label className="full">Email<input name="email" required type="email" autoComplete="email" /></label>
        <label className="full">Notes<textarea name="notes" rows={2} placeholder="Birthday, high chair, allergies…" /></label>
        <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden />
        <div className="full conds"><b>Booking conditions</b><ul>{sp.conditions.map((c) => <li key={c}>{c}</li>)}</ul></div>
        <label className="check full"><input type="checkbox" required /> I agree to the booking conditions.</label>
        <label className="check full"><input type="checkbox" name="marketing" /> Send me Doppler news and drops (optional).</label>
        <button className="btn solid wide full" disabled={!slot}>{slot ? `Book ${sp.name.toLowerCase()} · ${niceDate(date)} · ${slot}` : 'Pick a date and time first'}</button>
      </form>
    </>
  )
}

function Manage({ query }: { query: URLSearchParams }) {
  const db = useDB()
  const [id, setId] = useState(query.get('id') ?? '')
  const [phone, setPhone] = useState('')
  const [found, setFound] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [moving, setMoving] = useState(false)
  const [date, setDate] = useState('')
  const [slot, setSlot] = useState('')
  const b = db.bookings.find((x) => x.id === found)
  const look = (e: React.FormEvent) => {
    e.preventDefault()
    const hit = db.bookings.find((x) => x.id.toUpperCase() === id.trim().toUpperCase() && x.phone.replace(/\D/g, '').endsWith(phone.replace(/\D/g, '').slice(-4)))
    setFound(hit?.id ?? null); setMsg(hit ? '' : 'We couldn’t find that booking. Check the booking number and phone.')
  }
  if (!b) {
    return (
      <form className="form-grid lookup" onSubmit={look}>
        <label>Booking number<input value={id} onChange={(e) => setId(e.target.value)} required placeholder="BK-4120" /></label>
        <label>Last 4 digits of phone<input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="numeric" maxLength={4} /></label>
        <button className="btn solid wide full">Find my booking</button>
        {msg && <p className="err full">{msg}</p>}
        <p className="full hint-sm">Try BK-4120 with 1223 from the sample data.</p>
      </form>
    )
  }
  const sp = spaceById(b.space)
  const cancel = () => { update((d) => { d.bookings.find((x) => x.id === b.id)!.status = 'cancelled' }); track('booking_cancel', sp.id); setMsg('Cancelled. The slot is free for someone else now.') }
  const move = () => {
    try {
      update((d) => {
        const why = slotProblem(d, sp, date, slot, b.guests, { exceptId: b.id })
        if (why) throw new Error(why)
        const x = d.bookings.find((x) => x.id === b.id)!; x.date = date; x.slot = slot
      })
      track('booking_reschedule', sp.id); setMoving(false); setMsg(`Moved to ${niceDate(date, true)}, ${slot}.`)
    } catch (x) { setMsg((x as Error).message) }
  }
  return (
    <div className="confirm">
      <span className="kicker">{b.status === 'cancelled' ? 'Cancelled' : 'Your booking'}</span>
      <h2>{sp.name}, {niceDate(b.date, true)}, {b.slot}</h2>
      <dl><div><dt>Booking</dt><dd>{b.id}</dd></div><div><dt>Guests</dt><dd>{b.guests}</dd></div><div><dt>Name</dt><dd>{b.name}</dd></div><div><dt>Status</dt><dd>{b.status}</dd></div></dl>
      {msg && <p className="ok" role="status">{msg}</p>}
      {b.status === 'confirmed' && !moving && (
        <div className="row-btns"><button className="btn solid" onClick={() => { setMoving(true); setDate(''); setSlot('') }}>Reschedule</button><button className="btn" onClick={cancel}>Cancel booking</button></div>
      )}
      {moving && (
        <>
          <SlotPicker sp={sp} guests={b.guests} date={date} slot={slot} onDate={setDate} onSlot={setSlot} exceptId={b.id} />
          <div className="row-btns"><button className="btn solid" disabled={!slot} onClick={move}>Move booking</button><button className="btn" onClick={() => setMoving(false)}>Keep it as is</button></div>
        </>
      )}
    </div>
  )
}

export function Reserve({ manage, query }: { manage: boolean; query: URLSearchParams }) {
  useMeta(manage ? 'Manage a booking' : 'Book a space', 'Book a courtyard table, the screening room, the coffee lab or Chef’s Table at Doppler Coffee, C-Scheme, Jaipur.')
  return (
    <>
      {!manage && <PageHead img="sign.jpg" alt="The Doppler Coffee sign among neem trees on Kamla Marg" pos="50% 72%" title="Book a space" text="Walk-ins are always welcome. Book to hold a table, or to take over one of the rooms." />}
      <section className={'reserve' + (manage ? ' manage' : '')}>
        {manage ? (<><h1>Manage a booking</h1><p className="sub">Cancel or move a booking. The slot opens up for others straight away.</p><Manage query={query} /></>) : <BookFlow query={query} />}
      </section>
    </>
  )
}
