import { useState } from 'react'
import { JOBS } from '../data'
import { track, update, uid, useDB } from '../store'
import { PageHead, useMeta, Notice } from '../ui'

export function Careers() {
  useMeta('Careers', 'Work at Doppler Coffee in C-Scheme, Jaipur. Open roles for baristas, line cooks and floor hosts.')
  const db = useDB()
  const open = JOBS.filter((j) => db.jobsOpen[j.id] !== false)
  const [job, setJob] = useState('')
  const [done, setDone] = useState(false)
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (f.get('website')) return
    update((d) => { d.applications.push({ id: uid('AP'), job: String(f.get('job')), name: String(f.get('name')), email: String(f.get('email')), phone: String(f.get('phone')), experience: String(f.get('experience')), availability: String(f.get('availability')), link: String(f.get('link') ?? ''), note: String(f.get('note') ?? ''), created: new Date().toISOString(), status: 'new' }) })
    track('careers_apply', String(f.get('job'))); setDone(true)
  }
  return (
    <>
      <PageHead img="chef-pass.jpg" alt="The chef plating at the kitchen pass" title="Join us" text="We’re a small team that likes good coffee, good food and looking after people." />
      <section className="careers">
        <div className="jobs">
          <h2>Open roles</h2>
          {open.length === 0 && <p>No openings right now. Send us a note on the contact page and we’ll keep it on file.</p>}
          {open.map((j) => (
            <article key={j.id} className="job">
              <div><h3>{j.title}</h3><span className="kind">{j.type} · C-Scheme, Jaipur</span></div>
              <p>{j.text}</p>
              <ul>{j.want.map((w) => <li key={w}>{w}</li>)}</ul>
              <a className="btn" href="#apply" onClick={(e) => { e.preventDefault(); setJob(j.id); document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' }) }}>Apply for {j.title.toLowerCase()}</a>
            </article>
          ))}
        </div>
        <div className="apply" id="apply">
          <h2>Apply</h2>
          {done ? <p className="ok" role="status">Thanks. Your application is with the hiring team and they’ll reply within a week.</p> : (
            <form className="form-grid" onSubmit={submit}>
              <label className="full">Role<select name="job" required value={job} onChange={(e) => setJob(e.target.value)}><option value="" disabled>Choose a role</option>{open.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</select></label>
              <label>Name<input name="name" required autoComplete="name" /></label>
              <label>Phone<input name="phone" required type="tel" autoComplete="tel" /></label>
              <label className="full">Email<input name="email" required type="email" autoComplete="email" /></label>
              <label className="full">Experience<textarea name="experience" required rows={3} placeholder="Where you’ve worked and for how long" /></label>
              <label>Availability<select name="availability" required defaultValue=""><option value="" disabled>Choose</option><option>Full time</option><option>Part time</option><option>Weekends only</option></select></label>
              <label>CV or portfolio link<input name="link" type="url" placeholder="Optional" /></label>
              <label className="full">Anything else<textarea name="note" rows={2} /></label>
              <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden />
              <label className="check full"><input type="checkbox" required /> Doppler may keep my application for 6 months to consider me for roles. Only the hiring team can see it.</label>
              <button className="btn solid wide full">Send application</button>
            </form>
          )}
          <Notice>Private preview: applications go to the staff admin only.</Notice>
        </div>
      </section>
    </>
  )
}
