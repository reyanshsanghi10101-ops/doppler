import { useState } from 'react'
import { DROPS, PRODUCTS, type Drop } from '../data'
import { track, update, uid, useDB } from '../store'
import { PageHead, Pack, useMeta } from '../ui'

function Notify({ d }: { d: Drop }) {
  const [sent, setSent] = useState(false)
  if (sent) return <p className="ok" role="status">You’re on the list. We’ll email you when it lands.</p>
  return (
    <form className="notify" onSubmit={(e) => {
      e.preventDefault()
      const f = new FormData(e.currentTarget)
      if (f.get('website')) return
      update((db) => { db.leads.push({ id: uid('LD'), kind: 'drop-alert', name: '', email: String(f.get('email')), phone: '', message: 'Notify me: ' + d.name, owner: 'Marketing', source: 'web', marketing: true, created: new Date().toISOString(), status: 'new' }) })
      track('drop_notify', d.name); setSent(true)
    }}>
      <input name="email" type="email" required placeholder="Your email" aria-label="Your email" />
      <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden />
      <button className="btn solid">Notify me</button>
      <label className="check"><input type="checkbox" required /> Email me about this drop and other Doppler news. Unsubscribe anytime.</label>
    </form>
  )
}

export function Drops() {
  useMeta('Drops', 'Launches, limited coffees, merch, collaborations and special nights at Doppler Coffee, Jaipur.')
  const db = useDB()
  const list = DROPS.map((d) => ({ d, state: db.drops[d.name] ?? 'live' })).filter((x) => x.state !== 'hidden')
  return (
    <>
      <PageHead img="coffee-lab.jpg" alt="Notes, a chalkboard menu and a staff t-shirt from a coffee lab night" title="Drops" text="Launches, limited coffees, collaborations and nights you have to be there for." />
      <section className="drops">
        {list.map(({ d, state }) => {
          const p = d.product ? PRODUCTS.find((x) => x.id === d.product) : undefined
          return (
            <article className={'drop ' + state} key={d.name}>
              <div className="drop-media">{d.img ? <img src={`img/${d.img}`} alt="" loading="lazy" /> : p && <div className="pack"><Pack p={p} /></div>}</div>
              <div className="drop-body">
                <p className="drop-meta"><span className="kind">{d.kind}</span><span className={'state ' + state}>{state === 'live' ? 'On now' : state === 'upcoming' ? 'Coming soon' : 'Sold out'}</span></p>
                <h2>{d.name}</h2>
                <p className="when">{d.when}</p>
                <p>{d.text}</p>
                {state === 'live' && d.space && <a className="btn solid" href={`#/reserve?space=${d.space}`}>Book a seat</a>}
                {state === 'live' && p && <a className="btn solid" href={`#/shop/${p.id}`}>Shop the drop</a>}
                {state === 'live' && !d.space && !p && <a className="btn" href="#/menu">See it on the menu</a>}
                {state !== 'live' && <Notify d={d} />}
              </div>
            </article>
          )
        })}
      </section>
    </>
  )
}
