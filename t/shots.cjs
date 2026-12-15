const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const out = process.argv[2] || '/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/s';
  const vp = process.argv[3] === 'm' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const p = await b.newPage({ viewport: vp });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()) });
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html' + (process.argv[4]||''));
  await p.waitForTimeout(2500);
  await p.evaluate(() => document.documentElement.style.scrollBehavior='auto');
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  const n = +(process.argv[5]||8);
  for (let i = 0; i <= n; i++) {
    const y = Math.round((H - vp.height) * i / n);
    // scroll gradually so scroll-driven things update
    await p.evaluate(async (y) => { const s = scrollY; for (let k=1;k<=10;k++){ scrollTo(0, s + (y-s)*k/10); await new Promise(r=>requestAnimationFrame(r)); } }, y);
    await p.waitForTimeout(+(process.argv[6]||1500));
    await p.screenshot({ path: `${out}-${i}.png` });
  }
  console.log('H', H, 'errors', JSON.stringify(errs));
  await b.close();
})();
