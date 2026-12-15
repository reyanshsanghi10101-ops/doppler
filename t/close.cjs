const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html?cupt=' + process.argv[2]);
  await p.waitForTimeout(1500);
  await p.evaluate(() => { document.documentElement.style.scrollBehavior='auto'; const r = document.querySelector('.intro-cup').getBoundingClientRect(); scrollTo(0, r.top + scrollY + r.height/2 - innerHeight/2) });
  await p.waitForTimeout(3000);
  const r = await p.evaluate(() => { const r = document.querySelector('.intro-cup').getBoundingClientRect(); return { x: r.x, y: r.y - 80, width: r.width, height: r.height + 100 } });
  await p.screenshot({ path: process.argv[3], clip: r });
  await b.close();
})();
