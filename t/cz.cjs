const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch();
  for (const m of [false,true]) {
    const vp = m ? {width:390,height:844} : {width:1440,height:900};
    const p = await b.newPage({ viewport: vp });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(1200);
    const [top,h] = await p.evaluate(()=>{const e=document.querySelector('.cz-stage');return [e.getBoundingClientRect().top+scrollY,e.offsetHeight]});
    const ts=[-0.5,0,0.14,0.3,0.46,0.62,0.78,0.97]; let k=0;
    for (const t of ts) {
      const y = t<0 ? top + t*vp.height : top + t*(h-vp.height);
      await p.evaluate(y=>{window.scrollTo(0,y)}, Math.round(y)); await p.waitForTimeout(900);
      await p.screenshot({ path: S+`cz-${m?'m':'d'}-${k++}.jpg`, quality:60 });
    }
    console.log(m, h/vp.height, errs);
  }
  await b.close();
})();
