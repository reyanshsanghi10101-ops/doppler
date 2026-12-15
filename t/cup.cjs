const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html?' + process.argv[2]);
  await p.evaluate(() => document.documentElement.style.scrollBehavior='auto');
  await p.evaluate((y) => scrollTo(0, y), +(process.argv[4]||800));
  await p.waitForTimeout(+(process.argv[5]||4000));
  await p.screenshot({ path: process.argv[3] });
  await b.close();
})();
