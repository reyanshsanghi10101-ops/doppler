// Builds public/menu.pdf: an A5 booklet that mirrors the menu book on the site,
// one page per section, each in that section's own look and colours.
// Run: node --experimental-strip-types t/menupdf.mjs   (needs the dist server on :4180 only for nothing; reads files directly)
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { MENU, DIET_LABEL, CAFE } = await import(path.join(root, 'src/data.ts'))

const LOOK = {
  brekkie: { look: 'polaroid' }, snacks: { look: 'receipt' }, bowls: { look: 'photo' }, breads: { look: 'type' },
  pizzette: { look: 'poster', bg: '#c4432a' }, me: { look: 'cols' }, we: { look: 'photo' }, soft: { look: 'poster', bg: '#56633f' },
  tubbies: { look: 'polaroid' }, counter: { look: 'receipt' }, bar: { look: 'type' }, addons: { look: 'cols' },
}
const PHOTO = {
  brekkie: ['chia-pour.jpg', 'Cream over a chia bowl'], snacks: ['chef-pass.jpg', ''], bowls: ['quinoa-bowl.jpg', ''],
  breads: ['chef-pass.jpg', ''], pizzette: ['pizzette.jpg', ''], me: ['thai-curry.jpg', ''], we: ['thai-curry.jpg', ''],
  soft: ['dua-lipa.jpg', 'The Dua Lipa'], tubbies: ['pancakes.jpg', 'Ragi pancakes'], counter: ['counter.jpg', ''],
  bar: ['espresso-sign.jpg', ''], addons: ['quinoa-bowl.jpg', ''],
}
const SHOWN = ['vegan', 'egg', 'gf', 'jain']
const assets = path.join(root, 'dist/assets')
const font = (re) => 'file://' + path.join(assets, fs.readdirSync(assets).find((f) => re.test(f)))
const img = (f) => 'file://' + path.join(root, 'public/img', f)
const esc = (t = '') => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const price = (p) => (p === undefined ? '' : typeof p === 'number' ? '₹' + p : '₹' + p)

const item = (it) => {
  const veg = !it.diet || !it.diet.includes('nv')
  const diets = (it.diet ?? []).filter((d) => SHOWN.includes(d)).map((d) => DIET_LABEL[d])
  return `<li><div class="row"><span class="dot ${veg ? 'veg' : 'nv'}"></span><h4>${esc(it.name)}</h4>${it.tag ? `<em class="tag">${esc(it.tag)}</em>` : ''}<span class="lead"></span><span class="price">${esc(price(it.price))}</span></div>
  <p>${diets.length ? `<b class="diet">${diets.join(' · ')}</b>` : ''}${esc(it.note)}</p></li>`
}

const section = (m, n) => {
  const { look, bg } = LOOK[m.key]
  const [ph, cap] = PHOTO[m.key]
  const num = String(n + 1).padStart(2, '0')
  const run = `<p class="run"><span>${esc(m.part)}</span><span>${num}</span></p>`
  const list = `<ul class="list">${m.items.map(item).join('')}</ul>`
  const title = `<h2 class="title">${esc(m.label)}</h2>`
  const blurb = `<p class="blurb">${esc(m.blurb)}</p>`
  const style = bg ? ` style="background:${bg}"` : ''
  let body = ''
  if (look === 'polaroid') body = `${run}<figure class="polaroid"><i class="tape"></i><img src="${img(ph)}">${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>${title}${blurb}${list}`
  if (look === 'receipt') body = `${run}<p class="rc-top">DOPPLER COFFEE · C-SCHEME<br>TABLE ___ · GUESTS ___</p>${title}${blurb}${list}<p class="rc-top rc-end">THANK YOU · COME BACK SOON</p>`
  if (look === 'photo') body = `<div class="photo"><img src="${img(ph)}"></div>${run}${title}${blurb}${list}`
  if (look === 'type') body = `<div class="vert">${esc(m.label)}</div>${run}${blurb}${list}`
  if (look === 'poster') body = `${run}<p class="num">${num}</p>${title}${blurb}${list}`
  if (look === 'cols') body = `${run}${title}${blurb}${list}`
  return `<section class="page look-${look}"${style}><div class="fit">${body}</div><p class="foot">Doppler Coffee · ${esc(m.label)}</p></section>`
}

const contents = MENU.map((m, i) => `<li><span>${esc(m.label)}</span><i></i><b>${String(i + 1).padStart(2, '0')}</b></li>`).join('')
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:B;src:url(${font(/^bricolage-grotesque-latin-opsz/)})}
@font-face{font-family:B;src:url(${font(/^bricolage-grotesque-latin-ext-opsz/)});unicode-range:U+0100-024F,U+20B9}
@font-face{font-family:N;src:url(${font(/^newsreader-latin-opsz-normal/)})}
@font-face{font-family:N;font-style:italic;src:url(${font(/^newsreader-latin-opsz-italic/)})}
@page{size:A5;margin:0}
*{box-sizing:border-box;margin:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:N,Georgia,serif;color:#2a211c}
.page{position:relative;width:148mm;height:210mm;overflow:hidden;break-after:page;background:#efe9e0;padding:12mm 11mm 13mm;--fs:1}
.fit{font-size:calc(9.4pt * var(--fs))}
.foot{position:absolute;left:11mm;right:11mm;bottom:6mm;font:500 6.5pt B;letter-spacing:.08em;text-transform:uppercase;opacity:.5}
.run{display:flex;justify-content:space-between;font:600 6.8pt B;letter-spacing:.14em;text-transform:uppercase;opacity:.7;margin-bottom:5mm}
.title{font:800 26pt/.95 B;letter-spacing:-.8pt;margin-bottom:2.5mm}
.blurb{font-style:italic;font-size:1.02em;line-height:1.35;opacity:.85;margin-bottom:5mm;max-width:95mm}
.list{list-style:none;padding:0}
.list li{padding:2.1mm 0;border-bottom:.5pt solid rgba(42,33,28,.18);break-inside:avoid}
.row{display:flex;align-items:baseline;gap:1.8mm}
.row h4{font:700 1.06em/1.2 B;letter-spacing:-.1pt}
.lead{flex:1;border-bottom:.8pt dotted rgba(42,33,28,.45);transform:translateY(-1mm);min-width:4mm}
.price{font:700 1.02em B;white-space:nowrap}
.dot{flex:none;width:2.3mm;height:2.3mm;border:.6pt solid #3d7a2f;position:relative;top:.2mm}
.dot::after{content:'';position:absolute;inset:.45mm;border-radius:50%;background:#3d7a2f}
.dot.nv{border-color:#a8321e}.dot.nv::after{background:#a8321e}
.tag{font:600 6.2pt/1 B;font-style:normal;letter-spacing:.04em;text-transform:uppercase;padding:.9mm 1.6mm;border-radius:9pt;background:#2a211c;color:#f3ede4;white-space:nowrap;position:relative;top:-.4mm}
.list p{font-size:.88em;line-height:1.36;margin:1mm 0 0 4.1mm;opacity:.82}
.diet{font:600 .86em B;margin-right:1.5mm;color:#56633f}
/* cover + back */
.cover{background:#2a211c;color:#f3ede4;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;
 background-image:repeating-radial-gradient(circle at 50% 44%,transparent 0 9mm,rgba(243,237,228,.06) 9.2mm 9.6mm)}
.cover img{width:62mm}.cover h1{font:800 44pt/.9 B;letter-spacing:-2pt;margin:10mm 0 3mm}.cover h1 em{font:italic 400 44pt N;letter-spacing:-.5pt}
.cover p{font-size:10pt;opacity:.8;line-height:1.5}
.inside .title{font-size:34pt}
.contents{list-style:none;padding:0;margin-top:6mm}
.contents li{display:flex;align-items:baseline;gap:2mm;font:600 11pt B;padding:1.8mm 0}
.contents i{flex:1;border-bottom:.8pt dotted rgba(42,33,28,.4)}
.legend{display:flex;gap:6mm;align-items:center;font:500 8.5pt B;margin-top:4mm}
.legend span{display:inline-flex;align-items:center;gap:1.6mm}
/* polaroid */
.look-polaroid{background:#dfd6c9}
.polaroid{float:right;width:44mm;margin:-1mm -1mm 3mm 5mm;background:#fff;padding:2.2mm 2.2mm 3mm;transform:rotate(3deg);box-shadow:0 2mm 4mm rgba(40,28,18,.25);position:relative}
.polaroid img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
.polaroid figcaption{font:italic 8pt N;margin-top:2mm;color:#4b3f36}
.tape{position:absolute;top:-3mm;left:30%;width:18mm;height:6mm;background:rgba(230,219,196,.9);transform:rotate(-6deg)}
/* receipt */
.look-receipt{background:#fbf8f2;font-family:'DejaVu Sans Mono',monospace}
.look-receipt .title{font:700 17pt 'DejaVu Sans Mono',monospace;text-transform:uppercase;text-align:center;letter-spacing:0}
.look-receipt .blurb{text-align:center;margin-left:auto;margin-right:auto}
.rc-top{font:500 7pt/1.7 'DejaVu Sans Mono',monospace;text-align:center;border-top:1.2pt dashed #9c8b78;border-bottom:1.2pt dashed #9c8b78;padding:2mm 0;margin-bottom:5mm;letter-spacing:.08em}
.rc-end{margin:6mm 0 0}
.look-receipt .row h4,.look-receipt .price{font:700 .95em 'DejaVu Sans Mono',monospace}
.look-receipt .list li{border-bottom:.8pt dashed #c9bba8}
.look-receipt .dot{display:none}.look-receipt .list p{margin-left:0}
/* photo */
.look-photo{padding-top:0}
.photo{margin:0 -11mm 5mm;height:62mm}
.photo img{width:100%;height:100%;object-fit:cover;display:block;clip-path:polygon(0 0,100% 0,100% 92%,94% 96%,86% 91%,77% 97%,66% 93%,55% 98%,44% 92%,33% 97%,22% 93%,12% 98%,0 94%)}
/* type */
.look-type{background:#dfd6c9;padding-left:30mm}
.vert{position:absolute;left:6mm;top:12mm;bottom:12mm;writing-mode:vertical-rl;transform:rotate(180deg);font:800 40pt/1 B;letter-spacing:-1.5pt;color:#7a4b2e;text-align:center;white-space:nowrap}
/* poster */
.look-poster{color:#f6f1ea}
.look-poster .num{font:800 70pt/.8 B;letter-spacing:-4pt;margin:0 0 2mm -1mm}
.look-poster .title{text-transform:uppercase;font-size:30pt}
.look-poster .list li{border-color:rgba(246,241,234,.25)}
.look-poster .lead{border-color:rgba(246,241,234,.45)}
.look-poster .tag{background:#f6f1ea;color:#2a211c}
.look-poster .dot{border-color:#f6f1ea}.look-poster .dot::after{background:#f6f1ea}
.look-poster .diet{color:#f6f1ea}
/* cols */
.look-cols .title{font-size:30pt;border-bottom:2.4pt solid #2a211c;padding-bottom:2.5mm}
.look-cols .list{columns:2;column-gap:6mm}
/* back cover */
.back{background:#2a211c;color:#f3ede4;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:5mm}
.back img{width:24mm}.back p{font-size:10pt;line-height:1.6;opacity:.85}
.back .small{font:500 7.5pt/1.5 B;opacity:.6;max-width:90mm}
</style></head><body>
<section class="page cover"><img src="file://${path.join(root, 'public/logo-full-light.svg')}"><h1>The <em>menu.</em></h1><p>${esc(CAFE.address)}<br>${esc(CAFE.hours)}</p></section>
<section class="page inside" style="background:#dfd6c9"><div class="fit"><p class="run"><span>Before you order</span><span></span></p><h2 class="title">Hello.</h2><p class="blurb">The kitchen is open all day, 9 am to 10 pm. Tell us about allergies when you order and the kitchen will look after you.</p>
<p class="legend"><span><i class="dot"></i> Vegetarian</span><span><i class="dot nv"></i> Non-vegetarian</span></p><ol class="contents">${contents}</ol></div></section>
${MENU.map(section).join('')}
<section class="page back"><img src="file://${path.join(root, 'public/logo-mark-light.svg')}"><p>${esc(CAFE.address)}<br>${esc(CAFE.hours)}<br>${esc(CAFE.handle)}</p><p class="small">Prices in ₹, inclusive of taxes. Drinks list with prices coming soon. Ask about today’s specials at the counter.</p></section>
</body></html>`

const tmp = path.join(root, 't/menu-print.html')
fs.writeFileSync(tmp, html)
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 560, height: 794 } })
await p.goto('file://' + tmp)
await p.evaluate(() => document.fonts.ready)
await p.waitForTimeout(400)
// shrink any page whose content runs past its bottom margin
const fixed = await p.evaluate(() => {
  const out = []
  for (const pg of document.querySelectorAll('.page')) {
    const fit = pg.querySelector('.fit'); if (!fit) continue
    let fs = 1
    const limit = () => pg.getBoundingClientRect().bottom - 13 * 3.78
    while (fit.getBoundingClientRect().bottom > limit() && fs > 0.7) { fs -= 0.03; pg.style.setProperty('--fs', fs.toFixed(2)) }
    out.push(fs.toFixed(2))
  }
  return out
})
await p.pdf({ path: path.join(root, 'public/menu.pdf'), format: 'A5', printBackground: true, preferCSSPageSize: true })
console.log('pages', MENU.length + 3, 'scale', fixed.join(' '))
await b.close()
