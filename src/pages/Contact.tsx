import { useEffect, useState } from 'react'
import { CAFE, FAQ, ROUTES } from '../data'
import { track, update, uid, type Lead } from '../store'
import { PageHead, useMeta, Notice } from '../ui'

function Map() {
  return (
    <a className="map" href={CAFE.maps} target="_blank" rel="noreferrer" aria-label="Open Doppler Coffee in Google Maps">
      <svg viewBox="150 0 500 520" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map of C-Scheme showing Doppler on Kamla Marg, near Ashok Marg, Bhagwandas Road and St. Xavier’s School">
        <rect x="0" y="0" width="800" height="520" fill="#ddd1bd" />
        <path d="M520 150 L640 175 L610 300 L585 330 L500 300 Z" fill="#b9c29d" />
        <g stroke="#efe6d6" strokeWidth="9" fill="none" strokeLinecap="round">
          <path d="M0 160 L300 330" /><path d="M120 0 L330 520" /><path d="M300 60 L180 520" /><path d="M420 120 L380 520" />
          <path d="M0 380 L240 300" /><path d="M560 330 L800 400" /><path d="M690 120 L640 520" /><path d="M330 330 L470 340" />
        </g>
        <g fill="#ddd1bd" stroke="#efe6d6" strokeWidth="9"><circle cx="370" cy="70" r="18" /><circle cx="255" cy="200" r="20" /></g>
        <g stroke="#fbf6ee" strokeWidth="16" fill="none" strokeLinecap="round"><path d="M300 40 L800 175" /><path d="M545 0 L440 520" /><path d="M0 330 L200 60" /></g>
        <path d="M440 85 Q390 150 350 230 T300 430" stroke="#7a4b2e" strokeWidth="5" fill="none" />
        <g fill="#6b5a4b" fontFamily="Bricolage Grotesque Variable" fontSize="14" fontWeight="600">
          <text transform="translate(452 82) rotate(15)">Ashok Marg</text>
          <text transform="translate(472 470) rotate(-78)">Bhagwandas Road</text>
          <text transform="translate(150 262) rotate(-53)">Sardar Patel Road</text>
          <text x="500" y="236" fill="#4f5a38">St. Xavier’s</text>
          <text x="500" y="252" fill="#4f5a38">School</text>
          <text transform="translate(318 372) rotate(-62)" fill="#7a4b2e">Kamla Marg</text>
        </g>
        <circle cx="372" cy="186" r="30" fill="#7a4b2e" opacity=".15" />
        <image href="logo.svg" x="352" y="166" width="40" height="40" />
        <g fontFamily="Bricolage Grotesque Variable" fontWeight="700"><rect x="320" y="118" width="104" height="30" rx="15" fill="#2a211c" /><text x="372" y="138" textAnchor="middle" fill="#f2eadd" fontSize="15">Doppler</text></g>
      </svg>
      <span className="map-cta">Open in Google Maps</span>
    </a>
  )
}

export function WhatsAppButton() {
  const [note, setNote] = useState(false)
  return (
    <>
      <button className="btn" onClick={() => { track('whatsapp_click'); setNote(true) }}>WhatsApp us</button>
      {note && <p className="preview-note full-row">Private preview: Doppler’s WhatsApp Business number goes here once it’s set up. Booking links sent on WhatsApp open the same booking page.</p>}
    </>
  )
}

export function VisitPanel({ heading = 'h2' }: { heading?: 'h1' | 'h2' }) {
  const H = heading
  return (
    <section className="visit photo-bg" id="visit">
      <img className="bg" src="img/exterior.jpg" alt="The brick building under trees, with garden tables" loading="lazy" style={{ objectPosition: '50% 60%' }} />
      <div className="visit-panel">
        <div className="visit-info">
          <H>Visit us</H>
          <dl>
            <div><dt>Address</dt><dd>{CAFE.address}</dd></div>
            <div><dt>Hours</dt><dd>{CAFE.hours}</dd></div>
            <div><dt>Getting here</dt><dd>Off Ashok Marg, a short walk from Bhagwandas Road and St. Xavier’s School.</dd></div>
            <div><dt>Good to know</dt><dd>Walk-ins welcome. {CAFE.seating}. Around {CAFE.cost}.</dd></div>
          </dl>
          <div className="visit-cta">
            <a className="btn solid" href={CAFE.maps} target="_blank" rel="noreferrer">Get directions</a>
            <a className="btn" href="#/reserve">Book a space</a>
            <a className="btn" href={CAFE.instagram} target="_blank" rel="noreferrer">Instagram</a>
          </div>
        </div>
        <Map />
      </div>
    </section>
  )
}

function EnquiryForm() {
  const [route, setRoute] = useState<(typeof ROUTES)[number]['id']>('general')
  const [sent, setSent] = useState('')
  const r = ROUTES.find((x) => x.id === route)!
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (f.get('website')) { setSent(r.owner); return } // honeypot: look successful, store nothing
    const lead: Lead = { id: uid('LD'), kind: route, name: String(f.get('name')), email: String(f.get('email')), phone: String(f.get('phone') ?? ''), message: String(f.get('message')), owner: r.owner, source: 'web', marketing: f.get('marketing') === 'on', created: new Date().toISOString(), status: 'new' }
    update((d) => { d.leads.push(lead) })
    track('enquiry_submit', route); setSent(r.owner)
  }
  if (sent) return <p className="ok big" role="status">Thanks. Your message is with {sent.toLowerCase()} and they’ll reply within two working days.</p>
  return (
    <form className="form-grid" onSubmit={submit}>
      <fieldset className="full routes">
        <legend>What’s it about?</legend>
        {ROUTES.map((x) => <button key={x.id} type="button" className={x.id === route ? 'on' : ''} aria-pressed={x.id === route} onClick={() => setRoute(x.id)}>{x.label}</button>)}
      </fieldset>
      <p className="full goes">Goes to: <b>{r.owner}</b>{route === 'careers' && <> · Applying for a job? Use the <a href="#/careers">careers page</a>.</>}</p>
      <label>Name<input name="name" required autoComplete="name" /></label>
      <label>Phone<input name="phone" type="tel" autoComplete="tel" placeholder="Optional" /></label>
      <label className="full">Email<input name="email" required type="email" autoComplete="email" /></label>
      <label className="full">Message<textarea name="message" required rows={4} placeholder={route === 'events' ? 'Date, number of guests and what you have in mind' : route === 'partnerships' ? 'Who you are and the idea' : ''} /></label>
      <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden />
      <label className="check full"><input type="checkbox" name="marketing" /> Also send me Doppler news and drops (optional, separate from this enquiry).</label>
      <button className="btn solid wide full">Send</button>
    </form>
  )
}

export function Contact() {
  useMeta('Contact & collaborate', 'Contact Doppler Coffee, G-21 Kamla Marg, C-Scheme, Jaipur. Hours, directions, events, partnerships and FAQs.')
  useEffect(() => {
    const s = document.createElement('script')
    s.type = 'application/ld+json'; s.id = 'faq-ld'
    s.text = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
    document.head.appendChild(s)
    return () => s.remove()
  }, [])
  return (
    <>
      <PageHead img="exterior.jpg" alt="The brick building under trees, with garden tables" pos="50% 60%" title="Contact & collaborate" text="Questions, events, collabs or just directions. We read everything." />
      <section className="contact">
        <div className="contact-form">
          <h2>Send a message</h2>
          <EnquiryForm />
          <Notice>Private preview: messages go to the staff admin, routed to the team named above.</Notice>
        </div>
        <aside className="contact-side">
          <h2>Elsewhere</h2>
          <dl>
            <div><dt>Instagram</dt><dd><a href={CAFE.instagram} target="_blank" rel="noreferrer">{CAFE.handle}</a></dd></div>
            <div><dt>Address</dt><dd>{CAFE.address}</dd></div>
            <div><dt>Hours</dt><dd>{CAFE.hours}</dd></div>
          </dl>
          <div className="visit-cta"><WhatsAppButton /><a className="btn" href={CAFE.maps} target="_blank" rel="noreferrer">Directions</a></div>
        </aside>
      </section>
      <VisitPanel />
      <section className="faq">
        <h2>Questions</h2>
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </section>
    </>
  )
}
