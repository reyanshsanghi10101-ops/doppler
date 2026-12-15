import { CAFE } from '../data'
import { useMeta, Notice } from '../ui'

const P: Record<string, { title: string; body: [string, string][] }> = {
  shipping: { title: 'Shipping', body: [
    ['Where we ship', 'Coffee, cups and tees ship across India. Brookies and other bakes deliver in Jaipur only, because they’re baked the morning they go out.'],
    ['Cost', 'Free on orders over ₹1,500. Otherwise ₹80 in Jaipur and ₹150 elsewhere in India.'],
    ['When', 'Jaipur orders arrive in 1–2 days. Elsewhere, 3–6 working days. Beans are roasted to order and ship within 3 days.'],
    ['Tracking', 'You’ll get updates on email and WhatsApp, and can check any time on the order status page.'],
  ] },
  returns: { title: 'Returns & refunds', body: [
    ['Food and coffee', 'Because they’re perishable, we can’t take back opened coffee or bakes. If something arrives damaged or wrong, tell us within 48 hours with a photo and we’ll replace or refund it.'],
    ['Cups and tees', 'Unused items can be returned within 7 days of delivery. We cover return shipping if we made a mistake.'],
    ['Refunds', 'Refunds go back to your original payment method (UPI or card) within 5–7 working days of approval.'],
    ['How', 'Use the contact form with your order number.'],
  ] },
  privacy: { title: 'Privacy', body: [
    ['What we collect', 'Only what we need: your name, phone and email for bookings and orders, your delivery address for orders, and what you write in forms.'],
    ['Marketing is separate', 'We only send news and drops if you tick the separate marketing box. You can unsubscribe at any time, and it never affects a booking or order.'],
    ['Analytics', 'With your OK on the cookie banner, we count page views and clicks to improve the site. Without it, only essential storage for your bag and bookings is used.'],
    ['Who sees it', 'The Doppler team, and the services that run bookings, payments and email. Job applications are visible to the hiring team only.'],
    ['How long', 'Booking and order records are kept as the law requires. Job applications are deleted after 6 months. Ask us to see, export or delete your data through the contact form.'],
  ] },
  terms: { title: 'Terms', body: [
    ['Bookings', 'Bookings are held for 15 minutes. Private rooms need the notice shown on the booking page. Please cancel or move a booking if your plans change.'],
    ['Prices', 'Menu and shop prices are in rupees and include GST. Prices and availability can change.'],
    ['Orders', 'An order is confirmed once payment is verified. If an item is out of stock after payment, we’ll refund it in full.'],
    ['Contact', CAFE.address + '.'],
  ] },
}

export function Policy({ slug }: { slug: string }) {
  const p = P[slug] ?? P.privacy
  useMeta(p.title)
  return (
    <section className="policy">
      <nav className="policy-nav" aria-label="Policies">{Object.entries(P).map(([k, v]) => <a key={k} href={`#/policies/${k}`} aria-current={k === slug ? 'page' : undefined}>{v.title}</a>)}</nav>
      <h1>{p.title}</h1>
      <Notice>Draft for Doppler’s review. Final wording needs Doppler’s sign-off and, where it matters, legal review.</Notice>
      {p.body.map(([h, t]) => <div key={h}><h2>{h}</h2><p>{t}</p></div>)}
    </section>
  )
}
