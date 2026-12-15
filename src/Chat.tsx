import { useEffect, useRef, useState } from 'react'
import { CAFE, MENU, PRODUCTS, SPACES, FREE_SHIP, DROPS, JOBS, type MenuItem } from './data'
import { load, track, uid, update } from './store'
import { inr } from './ui'

/* A small rule-based helper. It only answers from the site's own data and
   hands anything else to the front-of-house team as an enquiry in the admin. */

type Msg = { from: 'bot' | 'me'; text: string; links?: [string, string][] }
const QUICK = ['Are you open now?', 'What should I order?', 'Where are you?', 'Book a table', 'Vegan options', 'Shipping']

const price = (p: MenuItem['price']) => (p === undefined ? '' : typeof p === 'number' ? inr(p) : '₹' + p)
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9₹ ]/g, ' ')
const has = (q: string, ...w: string[]) => w.some((x) => q.includes(x))

function openNow() {
  const h = Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }))
  return h >= 9 && h < 22
}

type Links = [string, string][]
type Intent = { id: string; keys: string[]; reply: (q: string) => { text: string; links?: Links } }
const TEAM: [string, string] = ['Ask the team', 'handoff']
const NOT_SURE = 'Sorry, I can’t answer that one here. Leave your name and number and someone from the team will get back to you.'

/* Basic questions, matched by keywords. Facts come from the site's data; anything we don't know goes to the team. */
const INTENTS: Intent[] = [
  { id: 'hi', keys: ['hi', 'hello', 'hey', 'hii', 'namaste', 'good morning', 'good evening', 'yo'], reply: () => ({ text: 'Hello! Ask me anything about Doppler: the menu, prices, hours, bookings, the shop or your order.' }) },
  { id: 'thanks', keys: ['thanks', 'thank you', 'thx', 'great', 'awesome', 'cool', 'ok', 'okay', 'bye'], reply: () => ({ text: 'Happy to help. See you at Doppler!' }) },
  { id: 'bot', keys: ['are you a bot', 'are you human', 'who are you', 'real person', 'robot'], reply: () => ({ text: 'I’m Doppler’s chat helper. I can answer the basics; for anything else I’ll pass your message to the team.', links: [TEAM] }) },
  { id: 'hours', keys: ['open', 'opening', 'hours', 'timing', 'timings', 'close', 'closing', 'closed', 'what time', 'today', 'sunday', 'monday', 'weekend', 'holiday', 'diwali', 'late', 'early', 'breakfast time'], reply: () => ({ text: `${openNow() ? 'Yes, we’re open right now.' : 'We’re closed right now.'} We’re open every day, 9 am to 10 pm, weekends included, and the full menu is served all day.` }) },
  { id: 'where', keys: ['where', 'address', 'location', 'located', 'directions', 'map', 'reach', 'how to come', 'near', 'landmark', 'c scheme', 'kamla marg'], reply: () => ({ text: `We’re at ${CAFE.address}, off Ashok Marg near St. Xavier’s School.`, links: [['Open in Maps', CAFE.maps]] }) },
  { id: 'cost', keys: ['cost', 'expensive', 'cheap', 'budget', 'for two', 'average', 'price range', 'how much', 'affordable', 'gst', 'tax'], reply: () => { const ps = MENU.filter((m) => m.key !== 'addons').flatMap((m) => m.items).map((it) => typeof it.price === 'number' ? it.price : Number(String(it.price ?? '').split('–')[0])).filter((n) => n >= 150).sort((a, b) => a - b); const lo = ps[Math.floor(ps.length * 0.1)], hi = ps[Math.floor(ps.length * 0.9)];  return { text: `About ${CAFE.cost}. Menu prices are in rupees and include GST. Most plates are ₹${lo}–₹${hi}.`, links: [['See the menu', '#/menu']] } } },
  { id: 'reco', keys: ['recommend', 'suggest', 'best', 'famous', 'popular', 'signature', 'must try', 'must order', 'special', 'what should i', 'what to order', 'favourite', 'favorite', 'bestseller'], reply: () => {
    const picks = MENU.flatMap((m) => m.items).filter((it) => it.tag)
    return { text: 'People come back for: ' + picks.slice(0, 7).map((it) => `${it.name} (${it.tag!.toLowerCase()})`).join(', ') + '.', links: [['Open the menu', '#/menu']] }
  } },
  { id: 'coffee', keys: ['coffee', 'espresso', 'latte', 'cappuccino', 'flat white', 'americano', 'cold brew', 'pour over', 'pourover', 'matcha', 'beans', 'roast', 'barista', 'decaf', 'chai', 'tea'], reply: (q) => {
    const bar = MENU.find((m) => m.key === 'bar')!
    const extra = has(q, 'decaf', 'chai', 'tea', 'cold brew', 'americano', 'cappuccino', 'flat white') ? ' The full drinks list is coming to the site soon, so ask the bar for anything not listed here.' : ''
    return { text: `From the bar: ${bar.items.map((it) => it.name).join(', ')}. ${bar.items[5]?.note ?? ''}${extra}`, links: [['Coffee & Lab menu', '#/menu']] }
  } },
  { id: 'milk', keys: ['oat milk', 'almond milk', 'soy milk', 'plant milk', 'lactose', 'non dairy', 'dairy free'], reply: () => ({ text: 'Dairy-free dishes are marked DF on the menu. For plant milk in your coffee, ask the bar what they have on the day.', links: [['Menu', '#/menu']] }) },
  { id: 'diet', keys: ['veg', 'vegetarian', 'vegan', 'jain', 'gluten', 'gf', 'eggless', 'egg free', 'allergy', 'allergic', 'nut', 'nuts', 'non veg', 'nonveg', 'chicken', 'pork', 'meat', 'healthy', 'keto', 'protein'], reply: (q) => {
    const d = has(q, 'jain') ? 'jain' : has(q, 'gluten', ' gf ') ? 'gf' : has(q, 'eggless', 'egg free') ? 'eggless' : has(q, 'non veg', 'nonveg', 'chicken', 'pork', 'meat') ? 'nv' : has(q, 'vegan') ? 'vegan' : has(q, 'nut') ? 'nuts' : 'vegan'
    const label: Record<string, string> = { jain: 'Jain', gf: 'gluten-free', eggless: 'eggless', nv: 'non-veg', vegan: 'vegan', nuts: 'contains-nuts' }
    const list = MENU.flatMap((m) => m.items).filter((it) => it.diet?.includes(d as never)).slice(0, 6)
    const live = load().menu
    const head = has(q, 'veg ', 'vegetarian') && d === 'vegan' ? 'Most of the menu is vegetarian. ' : ''
    return { text: head + (list.length ? `${label[d]} picks: ${list.map((it) => `${it.name} (${price(live[it.name]?.price ?? it.price) || 'ask'})`).join(', ')}.` : 'The kitchen can adapt a lot of dishes.') + ' Every dish is marked on the menu, and please tell us about allergies when you order.', links: [['Full menu', '#/menu']] }
  } },
  { id: 'dessert', keys: ['dessert', 'sweet', 'cake', 'brookie', 'ice cream', 'soft serve', 'tubbies', 'affogato'], reply: () => {
    const secs = MENU.filter((m) => ['soft', 'tubbies', 'counter'].includes(m.key))
    return { text: secs.map((m) => `${m.label}: ${m.items.slice(0, 3).map((it) => it.name).join(', ')}`).join('. ') + '.', links: [['See desserts', '#/menu']] }
  } },
  { id: 'seating', keys: ['seating', 'outdoor', 'indoor', 'courtyard', 'ac', 'air conditioned', 'sit', 'seats', 'garden', 'ambience', 'vibe', 'aesthetic'], reply: () => ({ text: `${CAFE.seating}: tables under the neem trees outside and a calm room inside. Walk-ins are welcome.`, links: [['Book a table', '#/reserve']] }) },
  { id: 'walkin', keys: ['walk in', 'walkin', 'need reservation', 'need to book', 'without booking', 'wait', 'waiting', 'crowded', 'busy', 'rush'], reply: () => ({ text: 'Walk-ins are always welcome. Weekends get busy, so if you want a sure table you can book one online; we hold it for 15 minutes.', links: [['Book a table', '#/reserve']] }) },
  { id: 'cancel', keys: ['cancel', 'change booking', 'reschedule', 'move my booking', 'modify'], reply: () => ({ text: 'You can move or cancel a booking yourself with your booking code.', links: [['Manage a booking', '#/reserve/manage']] }) },
  { id: 'book', keys: ['book', 'booking', 'reserve', 'reservation', 'table for', 'table', 'group', 'people', 'guests'], reply: () => ({ text: 'You can book: ' + SPACES.map((s) => `${s.name} (${s.id === 'courtyard' ? 'up to 8' : s.minGuests + '–' + s.capacity} guests)`).join(', ') + '. For a bigger group, ask the team.', links: [['Book a space', '#/reserve'], ['Manage a booking', '#/reserve/manage']] }) },
  { id: 'events', keys: ['birthday', 'party', 'event', 'events', 'celebrat', 'anniversary', 'screening', 'movie', 'film', 'watch party', 'offsite', 'meeting', 'private', 'chef s table', 'chefs table', 'lab', 'tasting', 'workshop'], reply: () => {
    const s = SPACES.filter((x) => x.mode === 'exclusive')
    return { text: s.map((x) => `${x.name}: ${x.blurb}`).join(' '), links: [['Book a space', '#/reserve'], ['What’s on', '#/drops']] }
  } },
  { id: 'delivery', keys: ['delivery', 'deliver', 'zomato', 'swiggy', 'takeaway', 'take away', 'parcel', 'home delivery'], reply: () => ({ text: 'For café food delivery, find Doppler Coffee on Zomato. Our online shop delivers beans, cups and tees across India, and brookies within Jaipur.', links: [['Online shop', '#/shop']] }) },
  { id: 'shop', keys: ['shop', 'buy', 'merch', 'tee', 't shirt', 'tshirt', 'cup', 'mug', 'granola', 'gift', 'products', 'sell', 'tote', 'bag', 'tumbler', 'sticker', 'cold brew bottle', 'drip bag', 'matcha tin'], reply: () => ({ text: 'In the shop: ' + PRODUCTS.map((p) => `${p.name} from ${inr(p.price)}`).join(', ') + '.', links: [['Go to the shop', '#/shop']] }) },
  { id: 'ship', keys: ['shipping', 'ship', 'courier', 'how long', 'when will', 'arrive', 'dispatch', 'pan india', 'outside jaipur'], reply: () => ({ text: `Shipping is free over ${inr(FREE_SHIP)}; otherwise ₹80 in Jaipur and ₹150 elsewhere in India. Jaipur orders arrive in 1–2 days, the rest of India in 3–6 working days. Brookies go to Jaipur only.`, links: [['Shipping policy', '#/policies/shipping']] }) },
  { id: 'track', keys: ['track', 'order status', 'where is my order', 'my order', 'order id', 'not received', 'late order'], reply: () => ({ text: 'You can check any order with its order number on the order status page. You’ll also get updates on email and WhatsApp.', links: [['Order status', '#/order']] }) },
  { id: 'returns', keys: ['return', 'refund', 'exchange', 'damaged', 'wrong item', 'broken'], reply: () => ({ text: 'Cups and tees can be returned unused within 7 days. Opened coffee and bakes can’t be returned, but if anything arrives damaged or wrong, tell us within 48 hours with a photo and we’ll replace or refund it. Refunds take 5–7 working days.', links: [['Returns policy', '#/policies/returns']] }) },
  { id: 'pay', keys: ['pay', 'payment', 'upi', 'card', 'gpay', 'paytm', 'phonepe', 'cash', 'cod', 'cash on delivery'], reply: () => ({ text: 'The online shop takes UPI (GPay, PhonePe, Paytm and others) and debit or credit cards. For paying at the café, ask the team at the counter.' }) },
  { id: 'coupon', keys: ['coupon', 'discount', 'offer', 'promo', 'code', 'deal', 'sale'], reply: () => ({ text: 'Use FIRSTBREW for ₹100 off shop orders over ₹800. Drops and offers are announced on Instagram first.', links: [['Shop', '#/shop'], ['Instagram', CAFE.instagram]] }) },
  { id: 'drops', keys: ['new', 'drops', 'whats new', 'what s new', 'upcoming', 'seasonal', 'limited', 'collab', 'this week'], reply: () => ({ text: 'Right now: ' + DROPS.map((d) => `${d.name} (${d.when.toLowerCase()})`).join(', ') + '.', links: [['See drops', '#/drops']] }) },
  { id: 'jobs', keys: ['job', 'jobs', 'career', 'hiring', 'vacancy', 'internship', 'work at', 'work with', 'apply'], reply: () => ({ text: 'Open roles: ' + JOBS.map((j) => j.title).join(', ') + '. You can apply on the careers page.', links: [['Careers', '#/careers']] }) },
  { id: 'contact', keys: ['contact', 'phone', 'number', 'call', 'email', 'mail', 'whatsapp', 'reach you', 'speak to', 'talk to', 'manager', 'owner', 'complain', 'complaint', 'feedback'], reply: () => ({ text: 'You can send a message on the contact page, or leave your name and number here and the team will call you back.', links: [['Contact page', '#/contact'], TEAM] }) },
  { id: 'insta', keys: ['instagram', 'insta', 'ig', 'social', 'reels'], reply: () => ({ text: `We’re ${CAFE.handle} on Instagram.`, links: [['Open Instagram', CAFE.instagram]] }) },
  { id: 'about', keys: ['about', 'story', 'what is doppler', 'about doppler', 'why doppler', 'name', 'meaning', 'concept', 'who owns', 'founded'], reply: () => ({ text: 'Doppler is about shifting perspectives on coffee and community: coffee, conversations and slow life under the neem trees in C-Scheme.', links: [['About us', '#/about']] }) },
  { id: 'menu', keys: ['menu', 'food', 'eat', 'dishes', 'items', 'serve', 'cuisine', 'lunch', 'dinner', 'breakfast', 'brunch', 'snacks', 'drinks'], reply: () => ({ text: `${CAFE.cuisines}, all day. Sections: ${MENU.map((m) => m.label).join(', ')}.`, links: [['Open the menu', '#/menu']] }) },
]

function answer(raw: string): Msg {
  const q = ' ' + norm(raw).replace(/\s+/g, ' ').trim() + ' '
  const live = load().menu
  const itemPrice = (it: MenuItem) => price(live[it.name]?.price ?? it.price)
  // a dish by name beats a general topic
  const INTENT_WORDS = new Set(INTENTS.flatMap((i) => i.keys.filter((k) => !k.includes(' '))))
  const words = q.split(' ').filter((w) => w.length > 3 && !INTENT_WORDS.has(w) && !['what', 'have', 'much', 'does', 'price', 'there', 'your', 'with', 'about', 'how', 'menu', 'coffee', 'cost', 'tell', 'doppler', 'order', 'serve', 'want'].includes(w))
  const score = (it: MenuItem) => words.filter((w) => norm(it.name).includes(w)).length
  const hits = MENU.flatMap((m) => m.items).filter((it) => score(it) > 0).sort((a, b) => score(b) - score(a))
  const ALIAS: Record<string, string> = { pizza: 'pizzette', pizzas: 'pizzette', sandwich: 'breads', sandwiches: 'breads', burger: 'breads', toast: 'breads', salad: 'bowls', salads: 'bowls', bowl: 'bowls', breakfast: 'brekkie', brekkie: 'brekkie', eggs: 'brekkie', sharing: 'we', share: 'we', mains: 'me', main: 'me', fries: 'snacks', starters: 'snacks', snack: 'snacks', bakes: 'counter', bakery: 'counter', addons: 'addons', extras: 'addons' }
  const alias = Object.keys(ALIAS).find((k) => q.includes(' ' + k + ' '))
  const sec = MENU.find((m) => q.includes(' ' + norm(m.label).trim() + ' ') || (alias && ALIAS[alias] === m.key))
  if (sec) return { from: 'bot', text: `${sec.label}: ${sec.items.slice(0, 6).map((it) => `${it.name} ${itemPrice(it)}`).join(' · ')}${sec.items.length > 6 ? ' and more' : ''}.`, links: [['Open the menu', '#/menu']] }
  // score every intent; longer phrases count more
  let best: Intent | null = null, top = 0
  for (const it of INTENTS) {
    const sc = it.keys.reduce((n, k) => n + (q.includes(' ' + k + ' ') || (k.length > 4 && q.includes(k)) ? k.split(' ').length + (k.length > 5 ? 0.5 : 0) : 0), 0)
    if (sc > top) { top = sc; best = it }
  }
  if (hits.length && score(hits[0]) >= Math.max(1, top - 0.5)) return { from: 'bot', text: hits.slice(0, 3).map((it) => `${it.name}: ${itemPrice(it) || 'ask at the bar'}. ${it.note}`).join('\n'), links: [['Open the menu', '#/menu']] }
  if (best) { const r = best.reply(q); return { from: 'bot', ...r } }
  if (hits.length) return { from: 'bot', text: hits.slice(0, 3).map((it) => `${it.name}: ${itemPrice(it) || 'ask at the bar'}. ${it.note}`).join('\n'), links: [['Open the menu', '#/menu']] }
  return { from: 'bot', text: NOT_SURE, links: [TEAM] }
}

export function Chat() {
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(() => { try { return !sessionStorage.getItem('doppler-chat-seen') } catch { return true } })
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'bot', text: 'Hi, welcome to Doppler! Type any question below, like “do you have vegan food?” or “how long does shipping take?”' }])
  const [text, setText] = useState('')
  const [handoff, setHandoff] = useState<null | { name: string; phone: string; done: boolean }>(null)
  const log = useRef<HTMLDivElement>(null)
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' }) }, [msgs, handoff, open])

  useEffect(() => { document.body.classList.toggle('chat-open', open) }, [open])
  useEffect(() => { const t = () => toggle(); window.addEventListener('doppler-chat', t); return () => window.removeEventListener('doppler-chat', t) }, [])
  const toggle = () => { setOpen((o) => !o); setUnread(false); try { sessionStorage.setItem('doppler-chat-seen', '1') } catch { /* ignore */ } }
  const ask = (t: string) => {
    if (!t.trim()) return
    track('chat_question', t.slice(0, 60))
    if (/^(ask the team|talk to (the )?team)$/i.test(t.trim()) || /\b(call me( back)?|talk to a (human|person))\b/i.test(t)) { setMsgs((m) => [...m, { from: 'me', text: t }, { from: 'bot', text: 'Sure. Leave your name and number and the team will get back to you.' }]); setHandoff({ name: '', phone: '', done: false }); return }
    setMsgs((m) => [...m, { from: 'me', text: t }, answer(t)])
    setText('')
  }
  const send = (e: React.FormEvent) => { e.preventDefault(); ask(text); setText('') }
  const submitLead = (e: React.FormEvent) => {
    e.preventDefault(); if (!handoff) return
    const last = [...msgs].reverse().find((m) => m.from === 'me')?.text ?? ''
    update((db) => db.leads.push({ id: uid('ENQ'), kind: 'general', name: handoff.name, email: '', phone: handoff.phone, message: 'From the chat: ' + last, owner: 'Front of house', source: 'web', marketing: false, created: new Date().toISOString(), status: 'new' }))
    track('chat_handoff')
    setHandoff({ ...handoff, done: true })
    setMsgs((m) => [...m, { from: 'bot', text: `Thanks, ${handoff.name.split(' ')[0]}. The team has your message and will call you back during opening hours.` }])
  }

  return (
    <div className={'chat' + (open ? ' open' : '')}>
      {open && (
        <section className="chat-panel" role="dialog" aria-label="Chat with Doppler">
          <header><img src="logo-mark.svg" alt="" /><div><b>Doppler Coffee</b><span><i className={openNow() ? 'on' : ''} />{openNow() ? 'Open now · usually replies in minutes' : 'Closed now · we reply from 9 am'}</span></div><button onClick={toggle} aria-label="Close chat">×</button></header>
          <div className="chat-log" ref={log} aria-live="polite" data-lenis-prevent>
            {msgs.map((m, i) => (
              <div key={i} className={'bubble ' + m.from}>
                {m.text.split('\n').map((l, k) => <p key={k}>{l}</p>)}
                {m.links && <div className="bubble-links">{m.links.map(([t, h]) => h === 'handoff' ? <button key={t} onClick={() => ask('Talk to the team')}>{t}</button> : <a key={t} href={h} target={h.startsWith('http') ? '_blank' : undefined} rel="noreferrer" onClick={() => !h.startsWith('http') && setOpen(false)}>{t} →</a>)}</div>}
              </div>
            ))}
            {handoff && !handoff.done && (
              <form className="bubble bot lead" onSubmit={submitLead}>
                <input required placeholder="Your name" value={handoff.name} onChange={(e) => setHandoff({ ...handoff, name: e.target.value })} aria-label="Your name" />
                <input required placeholder="Phone number" inputMode="tel" pattern="[0-9+ ]{10,15}" value={handoff.phone} onChange={(e) => setHandoff({ ...handoff, phone: e.target.value })} aria-label="Phone number" />
                <button className="btn solid">Send to the team</button>
              </form>
            )}
          </div>
          <div className="chat-quick">{QUICK.map((qq) => <button key={qq} onClick={() => ask(qq)}>{qq}</button>)}</div>
          <form className="chat-input" onSubmit={send}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your question…" autoFocus enterKeyHint="send" autoComplete="off" aria-label="Your message" />
            <button aria-label="Send">↑</button>
          </form>
        </section>
      )}
      <button className="chat-fab" onClick={toggle} aria-label={open ? 'Close chat' : 'Chat with us'}>
        {open ? <span aria-hidden>×</span> : <svg viewBox="0 0 24 24" aria-hidden><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A2.5 2.5 0 0 1 3 13.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>}
        {unread && !open && <i className="chat-badge">1</i>}
      </button>
    </div>
  )
}
