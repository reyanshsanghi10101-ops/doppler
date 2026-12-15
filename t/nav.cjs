const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch();
  for (const w of [390, 1024, 1440]) {
    const p = await b.newPage({ viewport: { width: w, height: 800 } });
    const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(1200);
    await p.screenshot({ path: S+`nav-${w}-a.png`, clip:{x:0,y:0,width:w,height:80} });
    await p.goto('http://localhost:4180/index.html#/about'); await p.waitForTimeout(800);
    await p.evaluate(()=>scrollTo(0,600)); await p.waitForTimeout(500);
    await p.screenshot({ path: S+`nav-${w}-b.png`, clip:{x:0,y:0,width:w,height:80} });
    if (w===1440) {
      await p.click('.links a[href="#/menu"]'); await p.waitForTimeout(600);
      await p.click('.links a[href="#/shop"]'); await p.waitForTimeout(600);
      await p.click('.backfwd button[aria-label="Go back"]'); await p.waitForTimeout(600);
      const h1 = await p.evaluate(()=>location.hash);
      await p.click('.backfwd button[aria-label="Go back"]'); await p.waitForTimeout(600);
      const h2 = await p.evaluate(()=>location.hash);
      await p.click('.backfwd button[aria-label="Go forward"]'); await p.waitForTimeout(600);
      const h3 = await p.evaluate(()=>location.hash);
      await p.click('.links a[href="#/"]'); await p.waitForTimeout(600);
      console.log('back', h1, 'back', h2, 'fwd', h3, 'home', await p.evaluate(()=>location.hash), 'homeTab', await p.$('.home-tab'));
    }
    console.log(w, errs);
  }
  await b.close();
})();
