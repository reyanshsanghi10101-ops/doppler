const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  for (const m of [false,true]) {
    const vp = m ? {width:390,height:844} : {width:1440,height:900};
    const p = await b.newPage({ viewport: vp });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', c=>{ if(c.type()==='warning'||c.type()==='error') errs.push(c.text()) });
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(3500);
    await p.screenshot({ path: S+`dc-${m?'m':'d'}-0.jpg`, quality:60 });
    await p.waitForTimeout(2500);
    await p.screenshot({ path: S+`dc-${m?'m':'d'}-1.jpg`, quality:60 });
    const h = await p.evaluate(()=>document.querySelector('.dc-stage').offsetHeight);
    let k=2; for (const t of [0.5, 0.8, 1.0]) { await p.evaluate(y=>scrollTo(0,y), Math.round(t*(h-vp.height))); await p.waitForTimeout(2200); await p.screenshot({ path: S+`dc-${m?'m':'d'}-${k++}.jpg`, quality:60 }); }
    console.log(m?'m':'d', errs.slice(0,5));
  }
  await b.close();
})();
