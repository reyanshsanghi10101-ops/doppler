const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch();
  for (const m of [false,true]) {
    const vp = m ? {width:390,height:844} : {width:1440,height:900};
    const p = await b.newPage({ viewport: vp });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html#/bar'); await p.waitForTimeout(1500);
    await p.evaluate(()=>document.getElementById('bar-board').scrollIntoView()); await p.waitForTimeout(350);
    await p.screenshot({ path: S+`bar-${m?'m':'d'}-0.jpg`, quality:60 });
    await p.waitForTimeout(2200);
    await p.screenshot({ path: S+`bar-${m?'m':'d'}-1.jpg`, quality:60 });
    await p.click('.bb-tabs button:has-text("Cold")'); await p.waitForTimeout(2200);
    await p.click('.bb-rows li.has .bb-row'); await p.waitForTimeout(600);
    await p.screenshot({ path: S+`bar-${m?'m':'d'}-2.jpg`, quality:60 });
    console.log(m?'m':'d', errs);
  }
  await b.close();
})();
