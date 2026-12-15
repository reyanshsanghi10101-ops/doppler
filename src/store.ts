/**
 * Demo data layer shared by the customer site and the admin dashboard.
 * In the preview it lives in localStorage so a booking made on the site shows
 * up in the admin straight away. On the live build these calls map to
 * Shopify (orders, stock), the booking app (one slot inventory) and the CRM.
 */
import { useEffect, useState } from 'react'
import type { Space } from './data'

export type Source = 'web' | 'qr' | 'whatsapp' | 'staff'
export type Booking = {
  id: string; space: string; date: string; slot: string; guests: number
  name: string; phone: string; email: string; notes: string
  status: 'confirmed' | 'cancelled' | 'seated' | 'no-show'; source: Source; created: string; marketing: boolean
}
export type OrderLine = { id: string; variant: string; qty: number; price: number; name: string }
export type Order = {
  id: string; lines: OrderLine[]; subtotal: number; discount: number; shipping: number; total: number
  coupon?: string; pay: 'upi' | 'card'; name: string; phone: string; email: string; address: string; city: string; pin: string
  status: 'paid' | 'packed' | 'shipped' | 'delivered' | 'refunded'; created: string; marketing: boolean
}
export type Lead = {
  id: string; kind: 'general' | 'events' | 'partnerships' | 'careers' | 'drop-alert'; name: string; email: string; phone: string
  message: string; owner: string; source: Source; marketing: boolean; created: string; status: 'new' | 'replied' | 'closed'
}
export type Application = {
  id: string; job: string; name: string; email: string; phone: string; experience: string; availability: string
  link: string; note: string; created: string; status: 'new' | 'shortlisted' | 'interview' | 'closed'
}
export type TrackEvent = { name: string; at: string; detail?: string }
export type DropState = 'upcoming' | 'live' | 'sold-out' | 'hidden'

export type DB = {
  bookings: Booking[]
  orders: Order[]
  leads: Lead[]
  applications: Application[]
  events: TrackEvent[]
  menu: Record<string, { price?: number | string; available: boolean }> // overrides by item name
  stock: Record<string, number> // by product id + variant
  drops: Record<string, DropState>
  blackout: string[] // ISO dates closed to bookings
  capacity: Record<string, number> // per space override
  jobsOpen: Record<string, boolean>
  coupons: Record<string, boolean> // code -> active
}

const KEY = 'doppler-preview-v2'
const empty = (): DB => ({ bookings: [], orders: [], leads: [], applications: [], events: [], menu: {}, stock: {}, drops: {}, blackout: [], capacity: {}, jobsOpen: {}, coupons: {} })

/** Stock for products added after launch, merged into older saved data too. */
const NEW_STOCK: Record<string, number> = {
  'origin|Whole bean': 10, 'origin|Filter grind': 6, 'origin|AeroPress grind': 4, 'coldbrew|1 bottle': 14, 'coldbrew|3 bottles': 5, 'drip|10 bags': 20,
  'tumbler|Natural': 9, 'tumbler|Charcoal': 6, 'tote|One size': 15, 'stickers|Pack of 5': 40, 'matcha|30 g': 8,
}
export function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const db = { ...empty(), ...JSON.parse(raw) } as DB; db.stock = { ...NEW_STOCK, ...db.stock }; return db }
  } catch { /* private mode: fall back to memory */ }
  if (memory) return memory
  const db = seed()
  save(db)
  return db
}
let memory: DB | null = null
export function save(db: DB) {
  memory = db
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('doppler-db'))
}
/** Runs fn on a fresh copy and saves it. If fn throws, nothing is saved. */
export function update<T>(fn: (db: DB) => T): T {
  memory = null // always re-read, so two tabs can't double-book the same slot
  const next = structuredClone(load())
  const out = fn(next)
  save(next)
  return out
}
export function reset() { save(seed()) }

export function useDB(): DB {
  const [db, set] = useState<DB>(() => memory ?? load())
  useEffect(() => {
    const on = () => set(memory ?? load())
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) { memory = null; set(load()) } }
    window.addEventListener('doppler-db', on)
    window.addEventListener('storage', onStorage)
    return () => { window.removeEventListener('doppler-db', on); window.removeEventListener('storage', onStorage) }
  }, [])
  return db
}

export const uid = (prefix: string) => prefix + '-' + Math.random().toString(36).slice(2, 7).toUpperCase()

/* ---------- one availability source for site, QR, WhatsApp and staff ---------- */
export const slotTime = (date: string, slot: string) => new Date(`${date}T${slot}:00+05:30`)
export const capacityOf = (db: DB, sp: Space) => db.capacity[sp.id] ?? sp.capacity
export function slotTaken(db: DB, sp: Space, date: string, slot: string, exceptId?: string) {
  const live = db.bookings.filter((b) => b.space === sp.id && b.date === date && b.slot === slot && b.status !== 'cancelled' && b.id !== exceptId)
  return { guests: live.reduce((s, b) => s + b.guests, 0), count: live.length }
}
/** Returns null when the slot can take this booking, or the reason it can't. */
export function slotProblem(db: DB, sp: Space, date: string, slot: string, guests: number, opts: { exceptId?: string; staff?: boolean } = {}): string | null {
  if (db.blackout.includes(date)) return 'Closed for bookings that day'
  const day = new Date(date + 'T12:00:00+05:30').getUTCDay()
  if (sp.days && !sp.days.includes(day)) return 'Not on this day'
  if (!opts.staff && slotTime(date, slot).getTime() - Date.now() < sp.leadHours * 3600e3) return sp.leadHours <= 1 ? 'Too soon to book' : `Needs ${sp.leadHours} hours’ notice`
  const cap = capacityOf(db, sp)
  const t = slotTaken(db, sp, date, slot, opts.exceptId)
  if (sp.mode === 'exclusive') { if (t.count > 0) return 'Already booked'; if (guests > cap) return `Fits up to ${cap}` }
  else if (t.guests + guests > cap) return cap - t.guests <= 0 ? 'Full' : `Only ${cap - t.guests} seats left`
  return null
}

/* ---------- consent + analytics ---------- */
const CONSENT = 'doppler-consent'
export const getConsent = (): 'all' | 'essential' | null => {
  try { return localStorage.getItem(CONSENT) as 'all' | 'essential' | null } catch { return null }
}
export const setConsent = (v: 'all' | 'essential') => { try { localStorage.setItem(CONSENT, v) } catch { /* ignore */ } }

declare global { interface Window { dataLayer?: unknown[] } }
/** Event names follow the RFP's measurement list. Nothing personal is ever sent. */
export function track(name: string, detail?: string) {
  if (getConsent() !== 'all') return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event: name, detail })
  update((db) => { db.events.push({ name, at: new Date().toISOString(), detail }); if (db.events.length > 2000) db.events.splice(0, 500) })
}

/* ---------- seed so the admin has something to show ---------- */
const iso = (d: Date) => d.toISOString().slice(0, 10)
function seed(): DB {
  const db = empty()
  const today = new Date()
  const day = (n: number) => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d) }
  const ago = (h: number) => new Date(Date.now() - h * 3600e3).toISOString()
  const people = [
    ['Aanya Sharma', '98290 11223'], ['Rohan Mehta', '98281 33445'], ['Ishita Jain', '97720 55667'], ['Kabir Singh', '99280 77889'],
    ['Meera Agarwal', '94140 99001'], ['Arjun Rathore', '98870 12121'], ['Sana Khan', '96360 34343'], ['Vivek Gupta', '98292 56565'],
  ]
  const plan: [number, string, string, number, Source][] = [
    [0, 'courtyard', '13:00', 4, 'web'], [0, 'courtyard', '19:00', 2, 'qr'], [0, 'screening', '19:30', 10, 'whatsapp'],
    [1, 'courtyard', '11:00', 3, 'web'], [1, 'lab', '17:00', 2, 'web'], [((5 - today.getDay() + 7) % 7) || 7, 'chefs-table', '20:00', 6, 'whatsapp'],
    [3, 'courtyard', '09:00', 2, 'qr'], [4, 'screening', '16:00', 8, 'web'],
  ]
  plan.forEach(([d, space, slot, guests, source], i) => {
    const [name, phone] = people[i]
    db.bookings.push({
      id: 'BK-' + (4120 + i), space, date: day(d), slot, guests, name, phone, email: name.split(' ')[0].toLowerCase() + '@example.com',
      notes: i === 2 ? 'Birthday, bringing a cake' : '', status: 'confirmed', source, created: ago(30 + i * 7), marketing: i % 2 === 0,
    })
  })
  const orderPlan: [string, string, number, number, Order['status'], number][] = [
    ['house', '250 g · Whole bean', 650, 2, 'paid', 3], ['brookie', 'Box of 4', 480, 1, 'packed', 20], ['granola', '300 g', 450, 2, 'shipped', 44],
    ['cup', 'Natural', 1150, 1, 'delivered', 96], ['house', '1 kg · Espresso grind', 2200, 1, 'delivered', 130],
  ]
  orderPlan.forEach(([id, variant, price, qty, status, h], i) => {
    const sub = price * qty
    const shipping = sub >= 1500 ? 0 : 80
    db.orders.push({
      id: 'DC-' + (1031 + i), lines: [{ id, variant, qty, price, name: { house: 'House espresso beans', brookie: 'Brookie box', granola: 'House granola', cup: 'Doppler cup' }[id]! }],
      subtotal: sub, discount: 0, shipping, total: sub + shipping, pay: i % 2 ? 'card' : 'upi', name: people[7 - i][0], phone: people[7 - i][1],
      email: 'guest' + i + '@example.com', address: 'C-Scheme', city: 'Jaipur', pin: '302001', status, created: ago(h), marketing: i % 2 === 1,
    })
  })
  db.leads.push(
    { id: 'LD-201', kind: 'events', name: 'Nidhi Poddar', email: 'nidhi@example.com', phone: '98290 40404', message: 'Book launch for 30 people in February, screening room?', owner: 'Events team', source: 'web', marketing: true, created: ago(18), status: 'new' },
    { id: 'LD-202', kind: 'partnerships', name: 'Blue Tokai Roasters', email: 'partners@example.com', phone: '', message: 'Guest roast collab for the slow bar.', owner: 'Partnerships', source: 'web', marketing: false, created: ago(52), status: 'replied' },
    { id: 'LD-203', kind: 'drop-alert', name: 'Tanvi', email: 'tanvi@example.com', phone: '', message: 'Notify me: Winter blend', owner: 'Marketing', source: 'qr', marketing: true, created: ago(5), status: 'new' },
  )
  db.applications.push(
    { id: 'AP-11', job: 'barista', name: 'Yash Verma', email: 'yash@example.com', phone: '97840 12345', experience: '2 years, specialty bar in Pune', availability: 'Full time, from Jan', link: '', note: 'Latte art and pour-over.', created: ago(26), status: 'shortlisted' },
    { id: 'AP-12', job: 'line-cook', name: 'Farhan Ali', email: 'farhan@example.com', phone: '99500 54321', experience: '3 years, all-day kitchen', availability: 'Full time', link: '', note: '', created: ago(9), status: 'new' },
  )
  db.menu['Truffle & Parmesan Fries'] = { available: false }
  db.coupons = { SLOWLIFE10: true, FIRSTBREW: true }
  db.jobsOpen = { barista: true, 'line-cook': true, 'floor-host': true }
  db.stock = { 'house|250 g · Whole bean': 24, 'house|250 g · Espresso grind': 12, 'house|250 g · Filter grind': 9, 'house|1 kg · Whole bean': 4, 'house|1 kg · Espresso grind': 2, 'house|1 kg · Filter grind': 0, 'granola|300 g': 18, 'brookie|Box of 4': 6, 'brookie|Box of 8': 3, 'cup|Natural': 7, 'cup|Charcoal': 0, 'tee|S': 4, 'tee|M': 8, 'tee|L': 5, 'tee|XL': 0, ...NEW_STOCK }
  const names = ['Doppler Coffee lab · beta night', 'Chef’s Table', 'Winter blend', 'Doppler tee', 'Tiny Dessert Co Tubbies']
  names.forEach((n, i) => { db.drops[n] = (['live', 'live', 'upcoming', 'live', 'live'] as DropState[])[i] })
  const d = new Date(today); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); db.blackout = [iso(d)]
  for (let i = 0; i < 60; i++) db.events.push({ name: ['page_view', 'view_menu', 'view_item', 'add_to_cart', 'begin_checkout', 'purchase', 'booking_start', 'booking_complete', 'whatsapp_click', 'enquiry_submit'][i % 10], at: ago(i * 3) })
  return db
}
